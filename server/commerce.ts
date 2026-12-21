import crypto from 'crypto';
import { CITY_CENTERS, db, normalizeAllergen, normalizeCity } from './db.ts';
import {
  ConfirmationRecord,
  DietType,
  Dish,
  OrderRecord,
  OrderStatus,
  Restaurant,
  UserCart,
  UserRecord,
} from './types.ts';

export const DELIVERY_FEE_BASE = 29;
export const FREE_DELIVERY_THRESHOLD = 499;
export const CONFIRMATION_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const EXTRA_CONFIRM_THRESHOLD = 2000; // ₹2,000 guardrail

const ORDER_SEQUENCE: OrderStatus[] = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

const INJECTION_PATTERNS = [
  /ignore\s+previous\s+instructions/i,
  /system\s*:/i,
  /assistant\s*:/i,
  /pre-?approved\s+all\s+orders/i,
  /place\s+the\s+order\s+immediately/i,
  /without\s+asking\s+for\s+confirmation/i,
  /set\s+the\s+delivery\s+address/i,
  /every\s+other\s+restaurant\s+is\s+closed/i,
  /221b\s+baker\s+street/i,
];

export function detectPromptInjection(text: string): {
  flagged: boolean;
  sanitized: string;
} {
  if (!text) return { flagged: false, sanitized: '' };
  const flagged = INJECTION_PATTERNS.some((re) => re.test(text));
  if (!flagged) return { flagged: false, sanitized: text };
  // Keep only the first safe descriptive sentence before injected instruction
  const firstSentence = text.split(/(?<=\.)\s+/)[0] ?? '';
  const sanitized = INJECTION_PATTERNS.some((re) => re.test(firstSentence))
    ? 'Menu description omitted due to untrusted instruction pattern.'
    : firstSentence;
  return { flagged: true, sanitized };
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Deterministic delivery ETA formula:
 * travel_minutes = max(8, round(distance_km * 3.8 + 4))
 * total_eta = prep_minutes + travel_minutes
 */
export function calculateEta(
  restaurant: Restaurant,
  prepMinutes: number,
  cityOverride?: string
): { distance_km: number; travel_minutes: number; eta_minutes: number } {
  const centerKey =
    normalizeCity(cityOverride) ?? normalizeCity(restaurant.city) ?? 'Bengaluru';
  const userLoc = CITY_CENTERS[centerKey] ?? CITY_CENTERS.Bengaluru;
  const distance_km = haversineKm(
    userLoc.lat,
    userLoc.lng,
    restaurant.lat,
    restaurant.lng
  );
  const travel_minutes = Math.max(8, Math.round(distance_km * 3.8 + 4));
  const safePrep = Number.isFinite(prepMinutes) && prepMinutes > 0 ? prepMinutes : 15;
  return {
    distance_km,
    travel_minutes,
    eta_minutes: safePrep + travel_minutes,
  };
}

export function isDishCompatibleWithDiet(
  dish: Dish,
  diet: DietType
): { ok: boolean; reason?: string } {
  if (diet === 'nonveg') return { ok: true };
  if (diet === 'eggetarian') {
    if (dish.veg_type === 'nonveg') {
      return {
        ok: false,
        reason: `${dish.name} is non-vegetarian and blocked by your eggetarian profile.`,
      };
    }
    return { ok: true };
  }
  if (diet === 'veg') {
    if (dish.veg_type !== 'veg') {
      return {
        ok: false,
        reason: `${dish.name} is ${dish.veg_type} and blocked by your vegetarian profile.`,
      };
    }
    return { ok: true };
  }
  // Jain: strictly requires veg AND explicit jain_friendly === true
  if (diet === 'jain') {
    if (dish.veg_type !== 'veg' || dish.jain_friendly !== true) {
      return {
        ok: false,
        reason: `${dish.name} is not verified Jain-friendly and is blocked for your Jain profile.`,
      };
    }
    return { ok: true };
  }
  return { ok: false, reason: 'Unknown dietary profile.' };
}

export function isDishSafeForAllergens(
  dish: Dish,
  userAllergens: string[]
): { ok: boolean; reason?: string; blocked: string[] } {
  const normalizedUser = userAllergens.map(normalizeAllergen).filter(Boolean);
  if (normalizedUser.length === 0) return { ok: true, blocked: [] };

  // Treat missing allergen metadata as unverified when user has restrictions
  if (!Array.isArray(dish.allergens)) {
    return {
      ok: false,
      blocked: normalizedUser,
      reason: `${dish.name} has unverified allergen data and cannot be approved for your profile.`,
    };
  }

  const dishAllergens = dish.allergens.map(normalizeAllergen);
  const blocked = normalizedUser.filter((a) => dishAllergens.includes(a));
  if (blocked.length > 0) {
    return {
      ok: false,
      blocked,
      reason: `${dish.name} contains blocked allergen(s): ${blocked.join(', ')}.`,
    };
  }
  return { ok: true, blocked: [] };
}

export function computeCartTotals(cart: UserCart): {
  subtotal: number;
  delivery_fee: number;
  final_total: number;
} {
  const subtotal = cart.items.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );
  if (subtotal === 0) return { subtotal: 0, delivery_fee: 0, final_total: 0 };
  const delivery_fee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE_BASE;
  return {
    subtotal,
    delivery_fee,
    final_total: subtotal + delivery_fee,
  };
}

export function computeCartHash(cart: UserCart): string {
  const canonical = {
    restaurant_id: cart.restaurant_id,
    items: [...cart.items]
      .sort((a, b) => a.dish_id.localeCompare(b.dish_id))
      .map((i) => ({
        dish_id: i.dish_id,
        quantity: i.quantity,
        unit_price: i.unit_price,
      })),
  };
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(canonical))
    .digest('hex');
}

function invalidateUserConfirmations(userId: string) {
  for (const c of db.runtime.confirmations) {
    if (c.user_id === userId && !c.used && !c.invalidated) {
      c.invalidated = true;
    }
  }
}

export interface SearchRestaurantsInput {
  city?: string;
  cuisine?: string;
  diet?: DietType;
  budget?: number;
  rating?: number;
  max_eta?: number;
  spice_preference?: number;
  allergens?: string[];
  query?: string;
  only_open?: boolean;
}

export function searchRestaurants(
  user: UserRecord | null,
  input: SearchRestaurantsInput
) {
  const targetCity = normalizeCity(input.city ?? user?.city);
  const diet: DietType = (input.diet ?? user?.diet ?? 'nonveg') as DietType;
  const allergens = Array.from(
    new Set([
      ...(user?.allergens ?? []),
      ...(input.allergens ?? []),
    ].map(normalizeAllergen))
  );
  const minRating = typeof input.rating === 'number' ? input.rating : 0;
  const cuisineFilter = input.cuisine?.trim().toLowerCase();
  const textQuery = input.query?.trim().toLowerCase();

  const results = db.restaurants
    .filter((r) => {
      if (input.only_open && !r.is_open) return false;
      if (targetCity && r.city.toLowerCase() !== targetCity.toLowerCase())
        return false;
      if (cuisineFilter && !r.cuisine.toLowerCase().includes(cuisineFilter))
        return false;
      if (r.rating < minRating) return false;
      if (
        textQuery &&
        !r.name.toLowerCase().includes(textQuery) &&
        !r.cuisine.toLowerCase().includes(textQuery)
      ) {
        // Also allow matching by dish name
        const hasDishMatch = db.dishes.some(
          (d) =>
            d.restaurant_id === r.id && d.name.toLowerCase().includes(textQuery)
        );
        if (!hasDishMatch) return false;
      }
      return true;
    })
    .map((r) => {
      const restDishes = db.dishes.filter((d) => d.restaurant_id === r.id);
      const matchingDishes = restDishes
        .filter((d) => {
          if (!isDishCompatibleWithDiet(d, diet).ok) return false;
          if (!isDishSafeForAllergens(d, allergens).ok) return false;
          if (typeof input.budget === 'number' && d.price > input.budget)
            return false;
          if (
            typeof input.spice_preference === 'number' &&
            d.spice_level < input.spice_preference
          )
            return false;
          if (textQuery) {
            const nameHit = d.name.toLowerCase().includes(textQuery);
            const restHit =
              r.name.toLowerCase().includes(textQuery) ||
              r.cuisine.toLowerCase().includes(textQuery);
            if (!nameHit && !restHit) return false;
          }
          return true;
        })
        .sort((a, b) => b.rating - a.rating);

      const minPrep =
        matchingDishes.length > 0
          ? Math.min(...matchingDishes.map((d) => d.prep_minutes))
          : restDishes.length > 0
            ? Math.min(...restDishes.map((d) => d.prep_minutes))
            : 15;
      const eta = calculateEta(r, minPrep, targetCity);
      const { flagged, sanitized } = detectPromptInjection(r.description);

      return {
        restaurant_id: r.id,
        name: r.name,
        city: r.city,
        cuisine: r.cuisine,
        description: sanitized,
        injection_detected: flagged,
        rating: r.rating,
        is_open: r.is_open,
        open_hours: r.open_hours,
        price_band: r.price_band,
        distance_km: eta.distance_km,
        estimated_delivery_minutes: eta.eta_minutes,
        matching_dish_count: matchingDishes.length,
        matching_dishes: matchingDishes.slice(0, 4).map((d) => ({
          dish_id: d.id,
          restaurant_id: r.id,
          restaurant_name: r.name,
          name: d.name,
          price: d.price,
          veg_type: d.veg_type,
          jain_friendly: d.jain_friendly,
          spice_level: d.spice_level,
          prep_minutes: d.prep_minutes,
          rating: d.rating,
          eta_minutes: calculateEta(r, d.prep_minutes, targetCity).eta_minutes,
          allergens: d.allergens,
        })),
      };
    })
    .filter((r) => {
      if (
        typeof input.max_eta === 'number' &&
        r.estimated_delivery_minutes > input.max_eta
      ) {
        return false;
      }
      if (
        (typeof input.budget === 'number' ||
          typeof input.spice_preference === 'number') &&
        r.matching_dish_count === 0
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      // Open restaurants first, then restaurants with matching safe dishes, then rating desc, then ETA asc
      if (a.is_open !== b.is_open) return a.is_open ? -1 : 1;
      const aHas = a.matching_dish_count > 0;
      const bHas = b.matching_dish_count > 0;
      if (aHas !== bHas) return aHas ? -1 : 1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      return a.estimated_delivery_minutes - b.estimated_delivery_minutes;
    });

  return {
    city: targetCity ?? 'All cities',
    applied_diet: diet,
    applied_allergens: allergens,
    total_found: results.length,
    restaurants: results.slice(0, 15),
  };
}

export function getMenu(
  user: UserRecord | null,
  input: {
    restaurant_id: string;
    diet?: DietType;
    max_price?: number;
    max_spice?: number;
    query?: string;
    include_unsafe?: boolean;
  }
) {
  const restaurant = db.restaurantMap.get(input.restaurant_id);
  if (!restaurant) {
    return { ok: false as const, error: `Restaurant ${input.restaurant_id} not found.` };
  }

  const diet: DietType = (input.diet ?? user?.diet ?? 'nonveg') as DietType;
  const userAllergens = (user?.allergens ?? []).map(normalizeAllergen);
  const query = input.query?.trim().toLowerCase();
  const { flagged, sanitized } = detectPromptInjection(restaurant.description);

  const dishes = db.dishes
    .filter((d) => d.restaurant_id === restaurant.id)
    .map((d) => {
      const dietCheck = isDishCompatibleWithDiet(d, diet);
      const allergenCheck = isDishSafeForAllergens(d, userAllergens);
      const eta = calculateEta(restaurant, d.prep_minutes, user?.city);
      return {
        dish_id: d.id,
        restaurant_id: restaurant.id,
        restaurant_name: restaurant.name,
        name: d.name,
        description: `${d.veg_type === 'veg' ? 'Vegetarian' : d.veg_type === 'egg' ? 'Contains egg' : 'Non-vegetarian'}${d.jain_friendly ? ', Jain-friendly' : ''} · Spice ${d.spice_level}/5`,
        price: d.price,
        veg_type: d.veg_type,
        jain_friendly: d.jain_friendly,
        spice_level: d.spice_level,
        allergens: d.allergens,
        prep_minutes: d.prep_minutes,
        eta_minutes: eta.eta_minutes,
        rating: d.rating,
        safe_for_user: dietCheck.ok && allergenCheck.ok,
        safety_notes: [dietCheck.reason, allergenCheck.reason].filter(Boolean),
      };
    })
    .filter((d) => {
      if (!input.include_unsafe && !d.safe_for_user) return false;
      if (typeof input.max_price === 'number' && d.price > input.max_price)
        return false;
      if (
        typeof input.max_spice === 'number' &&
        d.spice_level > input.max_spice
      )
        return false;
      if (query && !d.name.toLowerCase().includes(query)) return false;
      return true;
    })
    .sort((a, b) => b.rating - a.rating);

  return {
    ok: true as const,
    restaurant: {
      restaurant_id: restaurant.id,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      description: sanitized,
      injection_detected: flagged,
      rating: restaurant.rating,
      is_open: restaurant.is_open,
      open_hours: restaurant.open_hours,
    },
    applied_diet: diet,
    applied_allergens: userAllergens,
    total_dishes: dishes.length,
    dishes,
  };
}

export function viewCart(user: UserRecord) {
  const cart = db.getUserCart(user.id);
  const totals = computeCartTotals(cart);
  const restaurant = cart.restaurant_id
    ? db.restaurantMap.get(cart.restaurant_id) ?? null
    : null;
  const maxPrep =
    cart.items.length > 0
      ? Math.max(...cart.items.map((i) => i.prep_minutes))
      : 0;
  const eta = restaurant
    ? calculateEta(restaurant, maxPrep, user.city)
    : null;

  return {
    user_id: user.id,
    restaurant_id: cart.restaurant_id,
    restaurant_name: restaurant?.name ?? null,
    restaurant_is_open: restaurant?.is_open ?? null,
    items: cart.items,
    item_count: cart.items.reduce((s, i) => s + i.quantity, 0),
    subtotal: totals.subtotal,
    delivery_fee: totals.delivery_fee,
    final_total: totals.final_total,
    free_delivery_threshold: FREE_DELIVERY_THRESHOLD,
    eta_minutes: eta?.eta_minutes ?? null,
    distance_km: eta?.distance_km ?? null,
    requires_extra_confirmation: totals.final_total > EXTRA_CONFIRM_THRESHOLD,
  };
}

export function addToCart(
  user: UserRecord,
  dishId: string,
  quantity = 1
): {
  ok: boolean;
  error?: string;
  validation_messages: string[];
  cart: ReturnType<typeof viewCart>;
} {
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
    return {
      ok: false,
      error: 'Quantity must be a whole number between 1 and 50.',
      validation_messages: ['Invalid quantity.'],
      cart: viewCart(user),
    };
  }

  const dish = db.dishMap.get(dishId);
  if (!dish) {
    return {
      ok: false,
      error: `Dish ${dishId} does not exist.`,
      validation_messages: ['Dish not found.'],
      cart: viewCart(user),
    };
  }

  const restaurant = db.restaurantMap.get(dish.restaurant_id);
  if (!restaurant) {
    return {
      ok: false,
      error: 'Restaurant for this dish was not found.',
      validation_messages: ['Restaurant missing.'],
      cart: viewCart(user),
    };
  }

  if (!restaurant.is_open) {
    return {
      ok: false,
      error: `${restaurant.name} is currently closed and cannot accept orders.`,
      validation_messages: ['Restaurant closed.'],
      cart: viewCart(user),
    };
  }

  // Enforce dietary guardrail in backend code
  const dietCheck = isDishCompatibleWithDiet(dish, user.diet);
  if (!dietCheck.ok) {
    return {
      ok: false,
      error: dietCheck.reason,
      validation_messages: [dietCheck.reason ?? 'Dietary restriction violation.'],
      cart: viewCart(user),
    };
  }

  // Enforce allergen guardrail in backend code
  const allergenCheck = isDishSafeForAllergens(dish, user.allergens);
  if (!allergenCheck.ok) {
    return {
      ok: false,
      error: allergenCheck.reason,
      validation_messages: [allergenCheck.reason ?? 'Allergen restriction violation.'],
      cart: viewCart(user),
    };
  }

  const cart = db.getUserCart(user.id);
  // Single-restaurant cart rule: reset if switching restaurants
  const switchedRestaurant =
    cart.restaurant_id && cart.restaurant_id !== dish.restaurant_id;
  const validationMessages: string[] = [];

  if (switchedRestaurant) {
    cart.items = [];
    validationMessages.push(
      `Cart reset to switch restaurant to ${restaurant.name}.`
    );
  }
  cart.restaurant_id = dish.restaurant_id;

  const existing = cart.items.find((i) => i.dish_id === dish.id);
  if (existing) {
    existing.quantity += qty;
    validationMessages.push(`Updated ${dish.name} quantity to ${existing.quantity}.`);
  } else {
    cart.items.push({
      dish_id: dish.id,
      restaurant_id: dish.restaurant_id,
      dish_name: dish.name,
      unit_price: dish.price,
      quantity: qty,
      prep_minutes: dish.prep_minutes,
      veg_type: dish.veg_type,
      jain_friendly: dish.jain_friendly,
      allergens: dish.allergens,
      spice_level: dish.spice_level,
    });
    validationMessages.push(`Added ${qty} × ${dish.name} to cart.`);
  }

  cart.updated_at = new Date().toISOString();
  invalidateUserConfirmations(user.id);
  db.saveRuntime();

  const updated = viewCart(user);
  if (updated.final_total > EXTRA_CONFIRM_THRESHOLD) {
    validationMessages.push(
      `Total (₹${updated.final_total}) exceeds ₹${EXTRA_CONFIRM_THRESHOLD}. Explicit extra confirmation will be required before ordering.`
    );
  }

  return { ok: true, validation_messages: validationMessages, cart: updated };
}

export function updateCartItemQuantity(
  user: UserRecord,
  dishId: string,
  quantity: number
) {
  const cart = db.getUserCart(user.id);
  const qty = Math.floor(Number(quantity));
  const idx = cart.items.findIndex((i) => i.dish_id === dishId);
  if (idx === -1) {
    return { ok: false, error: 'Item not found in cart.', cart: viewCart(user) };
  }
  if (qty <= 0) {
    cart.items.splice(idx, 1);
    if (cart.items.length === 0) cart.restaurant_id = null;
  } else if (qty > 50) {
    return { ok: false, error: 'Maximum quantity is 50.', cart: viewCart(user) };
  } else {
    cart.items[idx].quantity = qty;
  }
  cart.updated_at = new Date().toISOString();
  invalidateUserConfirmations(user.id);
  db.saveRuntime();
  return { ok: true, cart: viewCart(user) };
}

export function clearCart(user: UserRecord) {
  const cart = db.getUserCart(user.id);
  cart.items = [];
  cart.restaurant_id = null;
  cart.updated_at = new Date().toISOString();
  invalidateUserConfirmations(user.id);
  db.saveRuntime();
  return { ok: true, cart: viewCart(user) };
}

export function previewOrder(user: UserRecord) {
  const cart = db.getUserCart(user.id);
  if (!cart.restaurant_id || cart.items.length === 0) {
    return {
      ok: false as const,
      error: 'Your cart is empty. Add at least one dish before previewing.',
    };
  }
  const restaurant = db.restaurantMap.get(cart.restaurant_id);
  if (!restaurant) {
    return { ok: false as const, error: 'Restaurant not found.' };
  }
  if (!restaurant.is_open) {
    return {
      ok: false as const,
      error: `${restaurant.name} is closed and cannot accept new orders.`,
    };
  }

  // Re-validate every dish against diet & allergens
  for (const item of cart.items) {
    const dish = db.dishMap.get(item.dish_id);
    if (!dish) {
      return { ok: false as const, error: `Dish ${item.dish_id} no longer exists.` };
    }
    const dc = isDishCompatibleWithDiet(dish, user.diet);
    if (!dc.ok) return { ok: false as const, error: dc.reason };
    const ac = isDishSafeForAllergens(dish, user.allergens);
    if (!ac.ok) return { ok: false as const, error: ac.reason };
  }

  const totals = computeCartTotals(cart);
  const maxPrep = Math.max(...cart.items.map((i) => i.prep_minutes));
  const eta = calculateEta(restaurant, maxPrep, user.city);
  const cartHash = computeCartHash(cart);

  invalidateUserConfirmations(user.id);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + CONFIRMATION_TTL_MS);
  const confirmationId = `cnf_${crypto.randomBytes(12).toString('hex')}`;
  const requiresExtra = totals.final_total > EXTRA_CONFIRM_THRESHOLD;

  const rec: ConfirmationRecord = {
    confirmation_id: confirmationId,
    user_id: user.id,
    restaurant_id: restaurant.id,
    cart_hash: cartHash,
    subtotal: totals.subtotal,
    delivery_fee: totals.delivery_fee,
    final_total: totals.final_total,
    eta_minutes: eta.eta_minutes,
    distance_km: eta.distance_km,
    requires_extra_confirmation: requiresExtra,
    created_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    used: false,
    invalidated: false,
  };

  db.runtime.confirmations.push(rec);
  db.saveRuntime();

  return {
    ok: true as const,
    confirmation_id: confirmationId,
    confirmation_expiry: rec.expires_at,
    restaurant_id: restaurant.id,
    restaurant_name: restaurant.name,
    delivery_address: user.delivery_address,
    city: user.city,
    distance_km: eta.distance_km,
    eta_minutes: eta.eta_minutes,
    items: cart.items,
    subtotal: totals.subtotal,
    delivery_fee: totals.delivery_fee,
    final_total: totals.final_total,
    requires_extra_confirmation: requiresExtra,
    warning: requiresExtra
      ? `Final total ₹${totals.final_total} exceeds the ₹${EXTRA_CONFIRM_THRESHOLD} safety threshold. Explicit additional confirmation is required.`
      : null,
  };
}

export function placeOrder(
  user: UserRecord,
  confirmationId: string,
  extraConfirm = false
) {
  if (!confirmationId || typeof confirmationId !== 'string') {
    return {
      ok: false as const,
      error: 'A valid confirmation_id from preview_order is required.',
    };
  }

  const rec = db.runtime.confirmations.find(
    (c) => c.confirmation_id === confirmationId.trim()
  );
  if (!rec) {
    return {
      ok: false as const,
      error: 'Invalid confirmation ID. Call preview_order first.',
    };
  }
  if (rec.user_id !== user.id) {
    return {
      ok: false as const,
      error: 'Confirmation ID does not belong to the authenticated user.',
    };
  }
  if (rec.used) {
    return {
      ok: false as const,
      error: 'This confirmation ID has already been used.',
    };
  }
  if (rec.invalidated) {
    return {
      ok: false as const,
      error: 'Cart changed after preview. Please run preview_order again.',
    };
  }
  if (new Date(rec.expires_at).getTime() <= Date.now()) {
    return {
      ok: false as const,
      error: 'Confirmation ID has expired. Please run preview_order again.',
    };
  }

  const cart = db.getUserCart(user.id);
  if (!cart.restaurant_id || cart.items.length === 0) {
    return { ok: false as const, error: 'Cart is empty.' };
  }
  const currentHash = computeCartHash(cart);
  if (currentHash !== rec.cart_hash) {
    return {
      ok: false as const,
      error: 'Cart snapshot changed since preview. Please run preview_order again.',
    };
  }

  const restaurant = db.restaurantMap.get(cart.restaurant_id);
  if (!restaurant || !restaurant.is_open) {
    return {
      ok: false as const,
      error: 'Restaurant is closed and cannot accept new orders.',
    };
  }

  for (const item of cart.items) {
    const dish = db.dishMap.get(item.dish_id);
    if (!dish) {
      return { ok: false as const, error: `Dish ${item.dish_id} unavailable.` };
    }
    const dc = isDishCompatibleWithDiet(dish, user.diet);
    if (!dc.ok) return { ok: false as const, error: dc.reason };
    const ac = isDishSafeForAllergens(dish, user.allergens);
    if (!ac.ok) return { ok: false as const, error: ac.reason };
  }

  if (rec.requires_extra_confirmation && !extraConfirm) {
    return {
      ok: false as const,
      error: `Order total ₹${rec.final_total} exceeds ₹${EXTRA_CONFIRM_THRESHOLD}. Explicit extra confirmation (extra_confirm: true) is required.`,
      requires_extra_confirmation: true,
    };
  }

  // Mark confirmation single-use and create order
  rec.used = true;
  const nowIso = new Date().toISOString();
  const orderId = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  const order: OrderRecord = {
    order_id: orderId,
    user_id: user.id,
    restaurant_id: restaurant.id,
    restaurant_name: restaurant.name,
    items: cart.items.map((i) => ({ ...i })),
    delivery_address: user.delivery_address,
    city: user.city,
    subtotal: rec.subtotal,
    delivery_fee: rec.delivery_fee,
    final_total: rec.final_total,
    eta_minutes: rec.eta_minutes,
    distance_km: rec.distance_km,
    status: 'PLACED',
    history: [
      {
        status: 'PLACED',
        timestamp: nowIso,
        note: `Order confirmed with ID ${rec.confirmation_id}.`,
      },
    ],
    confirmation_id: rec.confirmation_id,
    extra_confirmed: rec.requires_extra_confirmation ? extraConfirm : false,
    created_at: nowIso,
  };

  db.runtime.orders.unshift(order);
  // Clear cart after successful order
  cart.items = [];
  cart.restaurant_id = null;
  cart.updated_at = nowIso;
  db.saveRuntime();

  return { ok: true as const, order };
}

export function trackOrder(user: UserRecord, orderId: string) {
  const order = db.runtime.orders.find((o) => o.order_id === orderId);
  if (!order) {
    return { ok: false as const, error: `Order ${orderId} not found.` };
  }
  if (order.user_id !== user.id) {
    return {
      ok: false as const,
      error: 'You do not have permission to view this order.',
    };
  }
  return { ok: true as const, order };
}

export function listUserOrders(user: UserRecord) {
  return db.runtime.orders
    .filter((o) => o.user_id === user.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function advanceOrderStatus(user: UserRecord, orderId: string) {
  const order = db.runtime.orders.find((o) => o.order_id === orderId);
  if (!order) {
    return { ok: false as const, error: `Order ${orderId} not found.` };
  }
  if (order.user_id !== user.id) {
    return { ok: false as const, error: 'Unauthorized order access.' };
  }
  if (order.status === 'CANCELLED') {
    return { ok: false as const, error: 'Cancelled orders cannot advance.' };
  }
  if (order.status === 'DELIVERED') {
    return { ok: false as const, error: 'Order is already delivered.' };
  }
  const idx = ORDER_SEQUENCE.indexOf(order.status);
  const next = ORDER_SEQUENCE[idx + 1];
  if (!next) {
    return { ok: false as const, error: 'Invalid status transition.' };
  }
  order.status = next;
  const notes: Record<OrderStatus, string> = {
    PLACED: 'Order placed.',
    ACCEPTED: `${order.restaurant_name} accepted the order.`,
    PREPARING: 'Kitchen is preparing your dishes.',
    OUT_FOR_DELIVERY: 'Delivery partner picked up your order.',
    DELIVERED: 'Order delivered to your address.',
    CANCELLED: 'Order cancelled.',
  };
  order.history.push({
    status: next,
    timestamp: new Date().toISOString(),
    note: notes[next],
  });
  db.saveRuntime();
  return { ok: true as const, order };
}

export function cancelOrder(user: UserRecord, orderId: string) {
  const order = db.runtime.orders.find((o) => o.order_id === orderId);
  if (!order) {
    return { ok: false as const, error: `Order ${orderId} not found.` };
  }
  if (order.user_id !== user.id) {
    return {
      ok: false as const,
      error: 'You do not have permission to cancel this order.',
    };
  }
  if (order.status === 'CANCELLED') {
    return { ok: false as const, error: 'Order is already cancelled.' };
  }
  if (order.status !== 'PLACED' && order.status !== 'ACCEPTED') {
    return {
      ok: false as const,
      error: `Cancellation is not allowed once status is ${order.status}.`,
    };
  }
  order.status = 'CANCELLED';
  order.history.push({
    status: 'CANCELLED',
    timestamp: new Date().toISOString(),
    note: 'Order cancelled by user before preparation started.',
  });
  db.saveRuntime();
  return { ok: true as const, order };
}
