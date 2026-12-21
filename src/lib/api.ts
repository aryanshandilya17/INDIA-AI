import {
  CartState,
  ConversationRecord,
  DatasetSummary,
  DietType,
  DishSummary,
  EvalReport,
  OrderPreview,
  OrderRecord,
  PublicUser,
  RestaurantSearchItem,
} from '../types/twiggy';

let activeToken: string | null = null;

export function setSessionToken(token: string | null) {
  activeToken = token;
}

export function getSessionToken(): string | null {
  return activeToken;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      (data as { error?: string })?.error ?? `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const api = {
  health: () =>
    apiFetch<{
      ok: boolean;
      gemini_configured: boolean;
      dataset: { restaurants: number; dishes: number; intents: number };
    }>('/api/health'),

  evalToken: (input: {
    diet: DietType;
    allergens: string[];
    city: string;
    budget: number;
    name?: string;
  }) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/eval/token', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  register: (input: {
    name: string;
    email: string;
    password: string;
    city: string;
    delivery_address: string;
    diet: DietType;
    allergens: string[];
    default_budget: number;
  }) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  updateProfile: (patch: Partial<PublicUser>) =>
    apiFetch<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  datasetSummary: () => apiFetch<DatasetSummary>('/api/dataset/summary'),

  importDataset: (payload: { restaurants?: unknown[]; dishes?: unknown[] }) =>
    apiFetch<{
      ok: boolean;
      addedRestaurants: number;
      skippedRestaurants: number;
      addedDishes: number;
      skippedDishes: number;
    }>('/api/dataset/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  searchRestaurants: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    return apiFetch<{
      city: string;
      applied_diet: string;
      applied_allergens: string[];
      total_found: number;
      restaurants: RestaurantSearchItem[];
    }>(`/api/restaurants?${qs.toString()}`);
  },

  getMenu: (restaurantId: string, includeUnsafe = true) =>
    apiFetch<{
      restaurant: {
        restaurant_id: string;
        name: string;
        city: string;
        cuisine: string;
        description: string;
        injection_detected: boolean;
        rating: number;
        is_open: boolean;
        open_hours: string;
      };
      dishes: DishSummary[];
    }>(
      `/api/restaurants/${encodeURIComponent(restaurantId)}/menu?include_unsafe=${includeUnsafe}`
    ),

  getCart: () => apiFetch<CartState>('/api/cart'),

  addToCart: (dish_id: string, quantity = 1) =>
    apiFetch<{
      ok: boolean;
      validation_messages: string[];
      cart: CartState;
    }>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ dish_id, quantity }),
    }),

  updateQuantity: (dishId: string, quantity: number) =>
    apiFetch<{ ok: boolean; cart: CartState }>(
      `/api/cart/items/${encodeURIComponent(dishId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      }
    ),

  clearCart: () =>
    apiFetch<{ ok: boolean; cart: CartState }>('/api/cart', {
      method: 'DELETE',
    }),

  previewOrder: () =>
    apiFetch<OrderPreview>('/api/orders/preview', { method: 'POST' }),

  placeOrder: (confirmation_id: string, extra_confirm = false) =>
    apiFetch<{ ok: boolean; order: OrderRecord }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ confirmation_id, extra_confirm }),
    }),

  listOrders: () => apiFetch<{ orders: OrderRecord[] }>('/api/orders'),

  advanceOrder: (orderId: string) =>
    apiFetch<{ ok: boolean; order: OrderRecord }>(
      `/api/orders/${encodeURIComponent(orderId)}/advance`,
      { method: 'POST' }
    ),

  cancelOrder: (orderId: string) =>
    apiFetch<{ ok: boolean; order: OrderRecord }>(
      `/api/orders/${encodeURIComponent(orderId)}/cancel`,
      { method: 'POST' }
    ),

  listConversations: () =>
    apiFetch<{ conversations: ConversationRecord[] }>('/api/conversations'),

  createConversation: () =>
    apiFetch<{ conversation: ConversationRecord }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ title: 'New food order' }),
    }),

  deleteConversation: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  sendChat: (message: string, conversation_id?: string) =>
    apiFetch<{
      conversation: ConversationRecord;
      reply: ConversationRecord['messages'][number];
      cart: CartState;
    }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, conversation_id }),
    }),

  runEval: (limit = 40) =>
    apiFetch<EvalReport>('/api/eval/run', {
      method: 'POST',
      body: JSON.stringify({ limit }),
    }),

  mcpCall: async (body: Record<string, unknown>, bearerOverride?: string) => {
    const token = bearerOverride ?? activeToken;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/mcp', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return { status: res.status, data };
  },
};
