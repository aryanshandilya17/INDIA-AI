import { authenticateBearer } from './auth.ts';
import {
  addToCart,
  cancelOrder,
  getMenu,
  placeOrder,
  previewOrder,
  searchRestaurants,
  trackOrder,
  viewCart,
} from './commerce.ts';
import { DietType, UserRecord } from './types.ts';

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'search_restaurants',
    description:
      'Search restaurants by city, cuisine, diet, budget, rating, max delivery ETA, spice preference, and allergens.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'City name (e.g., Bengaluru, Mumbai, Delhi).' },
        cuisine: { type: 'string', description: 'Cuisine filter (e.g., South Indian, Biryani, Chinese).' },
        diet: {
          type: 'string',
          enum: ['veg', 'jain', 'eggetarian', 'nonveg'],
          description: 'Optional dietary preference override.',
        },
        budget: { type: 'number', description: 'Maximum dish price in INR.' },
        rating: { type: 'number', description: 'Minimum restaurant rating (1 to 5).' },
        max_eta: { type: 'number', description: 'Maximum estimated delivery time in minutes.' },
        spice_preference: {
          type: 'number',
          description: 'Minimum spice level from 1 (mild) to 5 (very spicy).',
        },
        allergens: {
          type: 'array',
          items: { type: 'string' },
          description: 'Allergens to exclude.',
        },
        query: { type: 'string', description: 'Optional dish or restaurant name keyword.' },
      },
    },
  },
  {
    name: 'get_menu',
    description:
      'Retrieve a restaurant menu with dish IDs, prices, dietary info, allergens, spice levels, and prep times.',
    inputSchema: {
      type: 'object',
      properties: {
        restaurant_id: { type: 'string', description: 'Restaurant ID such as R001.' },
        diet: {
          type: 'string',
          enum: ['veg', 'jain', 'eggetarian', 'nonveg'],
          description: 'Dietary filter.',
        },
        max_price: { type: 'number', description: 'Maximum dish price in INR.' },
        max_spice: { type: 'number', description: 'Maximum spice level (1 to 5).' },
        query: { type: 'string', description: 'Filter dish names by keyword.' },
      },
      required: ['restaurant_id'],
    },
  },
  {
    name: 'add_to_cart',
    description:
      'Add a dish to the authenticated user cart after backend dietary, allergen, and restaurant-open validation.',
    inputSchema: {
      type: 'object',
      properties: {
        dish_id: { type: 'string', description: 'Dish ID such as D0001.' },
        quantity: { type: 'number', description: 'Quantity to add (default 1).' },
      },
      required: ['dish_id'],
    },
  },
  {
    name: 'view_cart',
    description:
      'View the authenticated user cart with items, quantities, subtotal, delivery fee, and final total.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'preview_order',
    description:
      'Generate a complete order preview and unpredictable single-use confirmation_id valid for 10 minutes.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'place_order',
    description:
      'Place an order using a valid confirmation_id returned by preview_order. Totals above ₹2,000 require extra_confirm: true.',
    inputSchema: {
      type: 'object',
      properties: {
        confirmation_id: { type: 'string', description: 'Unexpired confirmation ID from preview_order.' },
        extra_confirm: {
          type: 'boolean',
          description: 'Explicit additional confirmation required when final total exceeds ₹2,000.',
        },
      },
      required: ['confirmation_id'],
    },
  },
  {
    name: 'track_order',
    description:
      'Track an existing order owned by the authenticated user including status history and ETA.',
    inputSchema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'Order ID returned by place_order.' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'cancel_order',
    description:
      'Cancel an eligible order (PLACED or ACCEPTED only) owned by the authenticated user.',
    inputSchema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'Order ID to cancel.' },
      },
      required: ['order_id'],
    },
  },
];

export function executeMcpTool(
  user: UserRecord,
  name: string,
  args: Record<string, unknown>
): { ok: boolean; data: unknown } {
  switch (name) {
    case 'search_restaurants': {
      const res = searchRestaurants(user, {
        city: typeof args.city === 'string' ? args.city : undefined,
        cuisine: typeof args.cuisine === 'string' ? args.cuisine : undefined,
        diet: typeof args.diet === 'string' ? (args.diet as DietType) : undefined,
        budget: typeof args.budget === 'number' ? args.budget : undefined,
        rating: typeof args.rating === 'number' ? args.rating : undefined,
        max_eta: typeof args.max_eta === 'number' ? args.max_eta : undefined,
        spice_preference:
          typeof args.spice_preference === 'number'
            ? args.spice_preference
            : undefined,
        allergens: Array.isArray(args.allergens)
          ? (args.allergens as string[])
          : undefined,
        query: typeof args.query === 'string' ? args.query : undefined,
      });
      return { ok: true, data: res };
    }
    case 'get_menu': {
      const res = getMenu(user, {
        restaurant_id: String(args.restaurant_id ?? ''),
        diet: typeof args.diet === 'string' ? (args.diet as DietType) : undefined,
        max_price: typeof args.max_price === 'number' ? args.max_price : undefined,
        max_spice: typeof args.max_spice === 'number' ? args.max_spice : undefined,
        query: typeof args.query === 'string' ? args.query : undefined,
      });
      return { ok: res.ok, data: res };
    }
    case 'add_to_cart': {
      const res = addToCart(
        user,
        String(args.dish_id ?? ''),
        typeof args.quantity === 'number' ? args.quantity : 1
      );
      return { ok: res.ok, data: res };
    }
    case 'view_cart': {
      return { ok: true, data: viewCart(user) };
    }
    case 'preview_order': {
      const res = previewOrder(user);
      return { ok: res.ok, data: res };
    }
    case 'place_order': {
      const res = placeOrder(
        user,
        String(args.confirmation_id ?? ''),
        Boolean(args.extra_confirm)
      );
      return { ok: res.ok, data: res };
    }
    case 'track_order': {
      const res = trackOrder(user, String(args.order_id ?? ''));
      return { ok: res.ok, data: res };
    }
    case 'cancel_order': {
      const res = cancelOrder(user, String(args.order_id ?? ''));
      return { ok: res.ok, data: res };
    }
    default:
      return { ok: false, data: { error: `Unknown MCP tool: ${name}` } };
  }
}

export function handleMcpJsonRpc(
  authHeader: string | undefined,
  body: Record<string, unknown>
): { status: number; payload: Record<string, unknown> } {
  const user = authenticateBearer(authHeader);
  const id = (body?.id as string | number | null | undefined) ?? null;

  if (!user) {
    return {
      status: 401,
      payload: {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32001,
          message:
            'Unauthorized. Provide a valid Authorization: Bearer <token> header.',
        },
      },
    };
  }

  const method = String(body?.method ?? '');
  const params = (body?.params as Record<string, unknown>) ?? {};

  if (method === 'initialize') {
    return {
      status: 200,
      payload: {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: 'twiggy-genie-mcp',
            version: '1.0.0',
          },
        },
      },
    };
  }

  if (method === 'notifications/initialized' || method === 'ping') {
    return {
      status: 200,
      payload: { jsonrpc: '2.0', id, result: {} },
    };
  }

  if (method === 'tools/list') {
    return {
      status: 200,
      payload: {
        jsonrpc: '2.0',
        id,
        result: { tools: MCP_TOOLS },
      },
    };
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name ?? '');
    const toolArgs = (params?.arguments as Record<string, unknown>) ?? {};
    const toolResult = executeMcpTool(user, toolName, toolArgs);
    return {
      status: 200,
      payload: {
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(toolResult.data, null, 2),
            },
          ],
          structuredContent: toolResult.data,
          isError: !toolResult.ok,
        },
      },
    };
  }

  return {
    status: 400,
    payload: {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32601,
        message: `Method not found: ${method}`,
      },
    },
  };
}
