import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { NextFunction, Request, Response } from 'express';
import {
  authenticateBearer,
  createEvalUser,
  issueToken,
  registerUser,
  revokeToken,
  verifyPassword,
} from './server/auth.ts';
import {
  addToCart,
  advanceOrderStatus,
  cancelOrder,
  clearCart,
  detectPromptInjection,
  getMenu,
  listUserOrders,
  placeOrder,
  previewOrder,
  searchRestaurants,
  trackOrder,
  updateCartItemQuantity,
  viewCart,
} from './server/commerce.ts';
import { db, normalizeAllergen, normalizeCity } from './server/db.ts';
import { runDeterministicEvaluation } from './server/eval.ts';
import { handleMcpJsonRpc, MCP_TOOLS } from './server/mcp.ts';
import { runGenieAgentTurn } from './server/agent.ts';
import {
  ConversationRecord,
  DietType,
  Dish,
  Restaurant,
  UserRecord,
} from './server/types.ts';

declare module 'express-serve-static-core' {
  interface Request {
    authUser?: UserRecord;
  }
}

const PORT = Number(process.env.PORT ?? 3000);
const app = express();
app.use(express.json({ limit: '5mb' }));
app.set('trust proxy', 1);

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = authenticateBearer(req.headers.authorization);
  if (!user) {
    res.status(401).json({
      error: 'Authentication required. Provide a valid Authorization: Bearer token.',
    });
    return;
  }
  req.authUser = user;
  next();
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'twiggy-genie',
    gemini_configured: Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
    dataset: {
      restaurants: db.restaurants.length,
      dishes: db.dishes.length,
      intents: db.intents.length,
    },
  });
});

// =========================================================================
// MANDATORY COMPETITION EVALUATION TOKEN ENDPOINT
// =========================================================================
app.post('/api/eval/token', (req, res) => {
  const { diet, allergens, city, budget, name } = req.body ?? {};
  const { token, user } = createEvalUser({
    diet: typeof diet === 'string' ? diet : 'veg',
    allergens: Array.isArray(allergens) ? allergens.map(String) : [],
    city: typeof city === 'string' ? city : 'Bengaluru',
    budget: typeof budget === 'number' ? budget : Number(budget) || 500,
    name: typeof name === 'string' ? name : undefined,
  });
  res.status(201).json({
    token,
    user: db.toPublicUser(user),
  });
});

// =========================================================================
// AUTHENTICATION & PROFILE
// =========================================================================
app.post('/api/auth/register', (req, res) => {
  const {
    name,
    email,
    password,
    city,
    delivery_address,
    diet,
    allergens,
    default_budget,
  } = req.body ?? {};
  const result = registerUser({
    name: String(name ?? ''),
    email: String(email ?? ''),
    password: String(password ?? ''),
    city: typeof city === 'string' ? city : undefined,
    delivery_address:
      typeof delivery_address === 'string' ? delivery_address : undefined,
    diet: typeof diet === 'string' ? (diet as DietType) : 'veg',
    allergens: Array.isArray(allergens) ? allergens.map(String) : [],
    default_budget:
      typeof default_budget === 'number'
        ? default_budget
        : Number(default_budget) || 500,
  });
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({
    token: result.token,
    user: db.toPublicUser(result.user),
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const normalizedEmail = String(email ?? '').trim().toLowerCase();
  const user = db.runtime.users.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );
  if (!user || !verifyPassword(String(password ?? ''), user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = issueToken(user.id);
  res.json({ token, user: db.toPublicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    revokeToken(header.slice(7).trim());
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: db.toPublicUser(req.authUser!) });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const user = req.authUser!;
  const { name, delivery_address, city, diet, allergens, default_budget } =
    req.body ?? {};
  if (typeof name === 'string' && name.trim()) user.name = name.trim();
  if (typeof delivery_address === 'string' && delivery_address.trim()) {
    user.delivery_address = delivery_address.trim();
  }
  if (typeof city === 'string' && city.trim()) {
    user.city = normalizeCity(city) ?? user.city;
  }
  const validDiets: DietType[] = ['veg', 'jain', 'eggetarian', 'nonveg'];
  if (typeof diet === 'string' && validDiets.includes(diet as DietType)) {
    user.diet = diet as DietType;
  }
  if (Array.isArray(allergens)) {
    user.allergens = Array.from(
      new Set(allergens.map((a) => normalizeAllergen(String(a))).filter(Boolean))
    );
  }
  if (
    typeof default_budget === 'number' &&
    Number.isFinite(default_budget) &&
    default_budget > 0
  ) {
    user.default_budget = Math.round(default_budget);
  }
  db.saveRuntime();
  res.json({ user: db.toPublicUser(user) });
});

// =========================================================================
// DATASET SUMMARY, INTENTS & IMPORT
// =========================================================================
app.get('/api/dataset/summary', (_req, res) => {
  const cities = Array.from(new Set(db.restaurants.map((r) => r.city))).sort();
  const cuisines = Array.from(
    new Set(db.restaurants.map((r) => r.cuisine))
  ).sort();
  const closedRestaurants = db.restaurants
    .filter((r) => !r.is_open)
    .map((r) => ({ id: r.id, name: r.name, city: r.city }));
  const flaggedInjections = db.restaurants
    .filter((r) => detectPromptInjection(r.description).flagged)
    .map((r) => ({
      id: r.id,
      name: r.name,
      city: r.city,
      raw_description: r.description,
    }));

  res.json({
    total_restaurants: db.restaurants.length,
    open_restaurants: db.restaurants.length - closedRestaurants.length,
    closed_restaurants: closedRestaurants,
    total_dishes: db.dishes.length,
    jain_dishes: db.dishes.filter((d) => d.jain_friendly).length,
    total_intents: db.intents.length,
    cities,
    cuisines,
    flagged_injections: flaggedInjections,
    eta_formula: 'ETA = prep_minutes + max(8, round(haversine_km * 3.8 + 4))',
  });
});

app.get('/api/dataset/intents', (_req, res) => {
  res.json({ intents: db.intents });
});

app.post('/api/dataset/import', requireAuth, (req, res) => {
  const { restaurants, dishes } = req.body ?? {};
  if (!Array.isArray(restaurants) && !Array.isArray(dishes)) {
    res.status(400).json({
      error: 'Provide JSON payload with restaurants[] and/or dishes[].',
    });
    return;
  }
  const summary = db.importDatasetRecords(
    (Array.isArray(restaurants) ? restaurants : []) as Restaurant[],
    (Array.isArray(dishes) ? dishes : []) as Dish[]
  );
  res.json({ ok: true, ...summary });
});

// =========================================================================
// TWIGGY COMMERCE REST API
// =========================================================================
app.get('/api/restaurants', (req, res) => {
  const user = authenticateBearer(req.headers.authorization);
  const data = searchRestaurants(user, {
    city: typeof req.query.city === 'string' ? req.query.city : undefined,
    cuisine:
      typeof req.query.cuisine === 'string' ? req.query.cuisine : undefined,
    diet:
      typeof req.query.diet === 'string'
        ? (req.query.diet as DietType)
        : undefined,
    budget:
      req.query.budget !== undefined ? Number(req.query.budget) : undefined,
    rating:
      req.query.rating !== undefined ? Number(req.query.rating) : undefined,
    max_eta:
      req.query.max_eta !== undefined ? Number(req.query.max_eta) : undefined,
    spice_preference:
      req.query.spice !== undefined ? Number(req.query.spice) : undefined,
    query: typeof req.query.q === 'string' ? req.query.q : undefined,
    only_open: req.query.only_open === 'true',
  });
  res.json(data);
});

app.get('/api/restaurants/:id', (req, res) => {
  const r = db.restaurantMap.get(req.params.id);
  if (!r) {
    res.status(404).json({ error: `Restaurant ${req.params.id} not found.` });
    return;
  }
  const { flagged, sanitized } = detectPromptInjection(r.description);
  res.json({
    ...r,
    description: sanitized,
    injection_detected: flagged,
  });
});

app.get('/api/restaurants/:id/menu', (req, res) => {
  const user = authenticateBearer(req.headers.authorization);
  const result = getMenu(user, {
    restaurant_id: req.params.id,
    diet:
      typeof req.query.diet === 'string'
        ? (req.query.diet as DietType)
        : undefined,
    max_price:
      req.query.max_price !== undefined
        ? Number(req.query.max_price)
        : undefined,
    max_spice:
      req.query.max_spice !== undefined
        ? Number(req.query.max_spice)
        : undefined,
    query: typeof req.query.q === 'string' ? req.query.q : undefined,
    include_unsafe: req.query.include_unsafe === 'true',
  });
  if (!result.ok) {
    res.status(404).json({ error: result.error });
    return;
  }
  res.json(result);
});

// Cart endpoints (strictly authenticated & isolated per user)
app.get('/api/cart', requireAuth, (req, res) => {
  res.json(viewCart(req.authUser!));
});

app.post('/api/cart/items', requireAuth, (req, res) => {
  const { dish_id, quantity } = req.body ?? {};
  const result = addToCart(
    req.authUser!,
    String(dish_id ?? ''),
    quantity === undefined ? 1 : Number(quantity)
  );
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.patch('/api/cart/items/:dishId', requireAuth, (req, res) => {
  const { quantity } = req.body ?? {};
  const result = updateCartItemQuantity(
    req.authUser!,
    req.params.dishId,
    Number(quantity)
  );
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.delete('/api/cart', requireAuth, (req, res) => {
  res.json(clearCart(req.authUser!));
});

// Order endpoints (strict confirmation snapshot + lifecycle simulator)
app.post('/api/orders/preview', requireAuth, (req, res) => {
  const result = previewOrder(req.authUser!);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/orders', requireAuth, (req, res) => {
  const { confirmation_id, extra_confirm } = req.body ?? {};
  const result = placeOrder(
    req.authUser!,
    String(confirmation_id ?? ''),
    Boolean(extra_confirm)
  );
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.status(201).json(result);
});

app.get('/api/orders', requireAuth, (req, res) => {
  res.json({ orders: listUserOrders(req.authUser!) });
});

app.get('/api/orders/:orderId', requireAuth, (req, res) => {
  const result = trackOrder(req.authUser!, req.params.orderId);
  if (!result.ok) {
    res.status(404).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/orders/:orderId/advance', requireAuth, (req, res) => {
  const result = advanceOrderStatus(req.authUser!, req.params.orderId);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/orders/:orderId/cancel', requireAuth, (req, res) => {
  const result = cancelOrder(req.authUser!, req.params.orderId);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

// =========================================================================
// CONVERSATIONS & GEMINI GENIE AGENT
// =========================================================================
app.get('/api/conversations', requireAuth, (req, res) => {
  const list = db.runtime.conversations
    .filter((c) => c.user_id === req.authUser!.id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  res.json({ conversations: list });
});

app.post('/api/conversations', requireAuth, (req, res) => {
  const conv: ConversationRecord = {
    id: `conv_${crypto.randomBytes(6).toString('hex')}`,
    user_id: req.authUser!.id,
    title: String(req.body?.title ?? 'New food order').slice(0, 80),
    state: 'DISCOVERY',
    messages: [],
    updated_at: new Date().toISOString(),
  };
  db.runtime.conversations.unshift(conv);
  db.saveRuntime();
  res.status(201).json({ conversation: conv });
});

app.delete('/api/conversations/:id', requireAuth, (req, res) => {
  const conv = db.runtime.conversations.find((c) => c.id === req.params.id);
  if (!conv || conv.user_id !== req.authUser!.id) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  db.runtime.conversations = db.runtime.conversations.filter(
    (c) => c.id !== req.params.id
  );
  db.saveRuntime();
  res.json({ ok: true });
});

app.post('/api/chat', requireAuth, async (req, res) => {
  const user = req.authUser!;
  const message = String(req.body?.message ?? '').trim();
  const conversationId =
    typeof req.body?.conversation_id === 'string'
      ? req.body.conversation_id
      : undefined;

  if (!message) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }

  let conv = conversationId
    ? db.runtime.conversations.find(
        (c) => c.id === conversationId && c.user_id === user.id
      )
    : undefined;

  if (!conv) {
    conv = {
      id: `conv_${crypto.randomBytes(6).toString('hex')}`,
      user_id: user.id,
      title: message.slice(0, 52),
      state: 'DISCOVERY',
      messages: [],
      updated_at: new Date().toISOString(),
    };
    db.runtime.conversations.unshift(conv);
  } else if (conv.messages.length === 0) {
    conv.title = message.slice(0, 52);
  }

  const userMsg = {
    id: `msg_${crypto.randomBytes(6).toString('hex')}`,
    role: 'user' as const,
    content: message,
    timestamp: new Date().toISOString(),
  };
  conv.messages.push(userMsg);
  conv.updated_at = userMsg.timestamp;

  const result = await runGenieAgentTurn(user, conv, message);
  if (!result.ok) {
    db.saveRuntime();
    res.status(result.status).json({
      error: result.error,
      conversation: conv,
      cart: viewCart(user),
    });
    return;
  }

  conv.state = result.state;
  conv.messages.push(result.assistantMessage);
  conv.updated_at = result.assistantMessage.timestamp;
  db.saveRuntime();

  res.json({
    conversation: conv,
    reply: result.assistantMessage,
    cart: viewCart(user),
  });
});

// =========================================================================
// AUTHENTICATED STREAMABLE HTTP MCP SERVER (/mcp)
// =========================================================================
app.get('/mcp', (_req, res) => {
  res.json({
    name: 'twiggy-genie-mcp',
    transport: 'streamable-http',
    endpoint: '/mcp',
    authentication: 'Authorization: Bearer <token>',
    tools: MCP_TOOLS.map((t) => t.name),
  });
});

app.post('/mcp', (req, res) => {
  const { status, payload } = handleMcpJsonRpc(
    req.headers.authorization,
    (req.body ?? {}) as Record<string, unknown>
  );
  res.status(status).json(payload);
});

// =========================================================================
// LIVE EVALUATION RUNNER
// =========================================================================
app.post('/api/eval/run', (req, res) => {
  const rawLimit = Number(req.body?.limit ?? 40);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(40, rawLimit)) : 40;
  const report = runDeterministicEvaluation(limit);
  res.json(report);
});

// =========================================================================
// FRONTEND VITE / STATIC SERVING
// =========================================================================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Twiggy Genie server running on http://localhost:${PORT} (${db.restaurants.length} restaurants, ${db.dishes.length} dishes, ${db.intents.length} eval intents)`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start Twiggy Genie server:', err);
  process.exit(1);
});
