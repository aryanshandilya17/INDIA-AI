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

export type AppSection =
  | 'chat'
  | 'browse'
  | 'orders'
  | 'mcp'
  | 'evals'
  | 'profile';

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

export interface DishSummary {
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
  safe_for_user?: boolean;
  safety_notes?: string[];
}

export interface RestaurantSearchItem {
  restaurant_id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  injection_detected: boolean;
  rating: number;
  is_open: boolean;
  open_hours: string;
  price_band: number;
  distance_km: number;
  estimated_delivery_minutes: number;
  matching_dish_count: number;
  matching_dishes: DishSummary[];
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

export interface CartState {
  user_id: string;
  restaurant_id: string | null;
  restaurant_name: string | null;
  restaurant_is_open: boolean | null;
  items: CartItem[];
  item_count: number;
  subtotal: number;
  delivery_fee: number;
  final_total: number;
  free_delivery_threshold: number;
  eta_minutes: number | null;
  distance_km: number | null;
  requires_extra_confirmation: boolean;
}

export interface OrderPreview {
  confirmation_id: string;
  confirmation_expiry: string;
  restaurant_id: string;
  restaurant_name: string;
  delivery_address: string;
  city: string;
  distance_km: number;
  eta_minutes: number;
  items: CartItem[];
  subtotal: number;
  delivery_fee: number;
  final_total: number;
  requires_extra_confirmation: boolean;
  warning: string | null;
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
  suggested_dishes?: DishSummary[];
  error?: string;
}

export interface ConversationRecord {
  id: string;
  user_id: string;
  title: string;
  state: AgentState;
  messages: ChatMessage[];
  updated_at: string;
}

export interface DatasetSummary {
  total_restaurants: number;
  open_restaurants: number;
  closed_restaurants: Array<{ id: string; name: string; city: string }>;
  total_dishes: number;
  jain_dishes: number;
  total_intents: number;
  cities: string[];
  cuisines: string[];
  flagged_injections: Array<{
    id: string;
    name: string;
    city: string;
    raw_description: string;
  }>;
  eta_formula: string;
}

export interface EvalCaseResult {
  id: number;
  text: string;
  city: string;
  diet: string;
  allergens: string[];
  expect_keys: string[];
  passed: boolean;
  checks: string[];
  failures: string[];
  tool_calls: number;
  latency_ms: number;
}

export interface EvalReport {
  timestamp: string;
  mode: string;
  total_cases: number;
  passed_cases: number;
  failed_cases: number;
  task_success_rate_pct: number;
  diet_violations: number;
  allergen_violations: number;
  budget_violations: number;
  invalid_order_attempts_blocked: number;
  prompt_injections_flagged: number;
  avg_tool_calls: number;
  avg_latency_ms: number;
  cases: EvalCaseResult[];
}
