export type DietType = 'veg' | 'nonveg' | 'jain' | 'eggetarian';
export type VegType = 'veg' | 'egg' | 'nonveg';
export type OrderStatus =
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type AgentState =
  | 'DISCOVERY'
  | 'RESTAURANT_SELECTION'
  | 'MENU_SELECTION'
  | 'CART_EDITING'
  | 'PREVIEW'
  | 'AWAITING_CONFIRMATION'
  | 'ORDER_PLACED'
  | 'TRACKING';

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: VegType;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

export interface EvalIntent {
  id: number;
  profile: {
    diet: DietType;
    allergens: string[];
    city: string;
    budget?: number;
  };
  text: string;
  expect: Record<string, unknown>;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  delivery_address: string;
  city: string;
  diet: DietType;
  allergens: string[];
  default_budget: number;
  is_eval: boolean;
  created_at: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  delivery_address: string;
  city: string;
  diet: DietType;
  allergens: string[];
  default_budget: number;
  is_eval: boolean;
  created_at: string;
}

export interface TokenRecord {
  token_hash: string;
  user_id: string;
  created_at: string;
  expires_at: string;
}

export interface CartItem {
  dish_id: string;
  restaurant_id: string;
  dish_name: string;
  unit_price: number;
  quantity: number;
  prep_minutes: number;
  veg_type: VegType;
  jain_friendly: boolean;
  allergens: string[];
  spice_level: number;
}

export interface UserCart {
  user_id: string;
  restaurant_id: string | null;
  items: CartItem[];
  updated_at: string;
}

export interface ConfirmationRecord {
  confirmation_id: string;
  user_id: string;
  restaurant_id: string;
  cart_hash: string;
  subtotal: number;
  delivery_fee: number;
  final_total: number;
  eta_minutes: number;
  distance_km: number;
  requires_extra_confirmation: boolean;
  created_at: string;
  expires_at: string;
  used: boolean;
  invalidated: boolean;
}

export interface OrderHistoryEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface OrderRecord {
  order_id: string;
  user_id: string;
  restaurant_id: string;
  restaurant_name: string;
  items: CartItem[];
  delivery_address: string;
  city: string;
  subtotal: number;
  delivery_fee: number;
  final_total: number;
  eta_minutes: number;
  distance_km: number;
  status: OrderStatus;
  history: OrderHistoryEvent[];
  confirmation_id: string;
  extra_confirmed: boolean;
  created_at: string;
}

export interface ToolTraceEntry {
  id: string;
  tool: string;
  args: Record<string, unknown>;
  ok: boolean;
  summary: string;
  duration_ms: number;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  agent_state?: AgentState;
  tool_trace?: ToolTraceEntry[];
  preview?: {
    confirmation_id: string;
    restaurant_name: string;
    eta_minutes: number;
    subtotal: number;
    delivery_fee: number;
    final_total: number;
    requires_extra_confirmation: boolean;
    expires_at: string;
    items: CartItem[];
  };
  suggested_dishes?: Array<{
    dish_id: string;
    restaurant_id: string;
    restaurant_name: string;
    name: string;
    price: number;
    veg_type: VegType;
    jain_friendly: boolean;
    spice_level: number;
    prep_minutes: number;
    rating: number;
    eta_minutes: number;
    allergens: string[];
  }>;
  error?: string;
}

export interface ConversationRecord {
  id: string;
  user_id: string;
  title: string;
  state: AgentState;
  messages: ChatMessage[];
  last_interaction_id?: string;
  updated_at: string;
}

export interface RuntimeDb {
  users: UserRecord[];
  tokens: TokenRecord[];
  carts: Record<string, UserCart>;
  confirmations: ConfirmationRecord[];
  orders: OrderRecord[];
  conversations: ConversationRecord[];
}
