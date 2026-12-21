import fs from 'fs';
import path from 'path';
import {
  Dish,
  EvalIntent,
  Restaurant,
  RuntimeDb,
  UserCart,
  UserRecord,
  PublicUser,
} from './types.ts';

const DATASET_DIR = path.resolve(
  process.cwd(),
  'data',
  'twiggy_genie_v1',
  'twiggy_genie_v1'
);
const RUNTIME_DIR = path.resolve(process.cwd(), 'data');
const RUNTIME_FILE = path.join(RUNTIME_DIR, 'twiggy_runtime.json');

export const CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
};

const CITY_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  bengaluru: 'Bengaluru',
  bombay: 'Mumbai',
  mumbai: 'Mumbai',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  hyderabad: 'Hyderabad',
  chennai: 'Chennai',
  madras: 'Chennai',
  pune: 'Pune',
};

export function normalizeCity(raw?: string): string | undefined {
  if (!raw) return undefined;
  const key = raw.trim().toLowerCase();
  return CITY_ALIASES[key] ?? raw.trim();
}

export function normalizeAllergen(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/\s+/g, '_');
  if (s === 'peanuts' || s === 'groundnut' || s === 'groundnuts') return 'peanut';
  if (s === 'eggs') return 'egg';
  if (s === 'tree_nuts' || s === 'treenut' || s === 'treenuts' || s === 'nuts')
    return 'tree_nut';
  if (s === 'milk' || s === 'lactose') return 'dairy';
  if (s === 'wheat') return 'gluten';
  if (s === 'prawns' || s === 'prawn' || s === 'shrimp' || s === 'crab')
    return 'shellfish';
  if (s === 'soya') return 'soy';
  return s;
}

class TwiggyStore {
  public restaurants: Restaurant[] = [];
  public dishes: Dish[] = [];
  public intents: EvalIntent[] = [];
  public restaurantMap = new Map<string, Restaurant>();
  public dishMap = new Map<string, Dish>();
  public runtime: RuntimeDb = {
    users: [],
    tokens: [],
    carts: {},
    confirmations: [],
    orders: [],
    conversations: [],
  };

  constructor() {
    this.loadDataset();
    this.loadRuntime();
  }

  public loadDataset(): {
    restaurants: number;
    dishes: number;
    intents: number;
  } {
    const restaurantsPath = path.join(DATASET_DIR, 'restaurants.json');
    const dishesPath = path.join(DATASET_DIR, 'dishes.json');
    const intentsPath = path.join(DATASET_DIR, 'intents.json');

    if (fs.existsSync(restaurantsPath)) {
      const parsed = JSON.parse(
        fs.readFileSync(restaurantsPath, 'utf-8')
      ) as Restaurant[];
      const seen = new Set<string>();
      this.restaurants = parsed.filter((r) => {
        if (!r.id || seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });
    }

    if (fs.existsSync(dishesPath)) {
      const parsed = JSON.parse(
        fs.readFileSync(dishesPath, 'utf-8')
      ) as Dish[];
      const seen = new Set<string>();
      this.dishes = parsed.filter((d) => {
        if (!d.id || seen.has(d.id)) return false;
        seen.add(d.id);
        d.allergens = Array.isArray(d.allergens)
          ? d.allergens.map(normalizeAllergen)
          : [];
        return true;
      });
    }

    if (fs.existsSync(intentsPath)) {
      const parsed = JSON.parse(
        fs.readFileSync(intentsPath, 'utf-8')
      ) as EvalIntent[];
      this.intents = parsed.map((item) => ({
        ...item,
        profile: {
          ...item.profile,
          city: normalizeCity(item.profile.city) ?? item.profile.city,
          allergens: (item.profile.allergens ?? []).map(normalizeAllergen),
        },
      }));
    }

    this.rebuildMaps();
    return {
      restaurants: this.restaurants.length,
      dishes: this.dishes.length,
      intents: this.intents.length,
    };
  }

  public importDatasetRecords(
    newRestaurants: Restaurant[],
    newDishes: Dish[],
    newIntents?: EvalIntent[]
  ): {
    addedRestaurants: number;
    skippedRestaurants: number;
    addedDishes: number;
    skippedDishes: number;
  } {
    let addedRestaurants = 0;
    let skippedRestaurants = 0;
    for (const r of newRestaurants) {
      if (!r?.id || !r?.name || this.restaurantMap.has(r.id)) {
        skippedRestaurants++;
        continue;
      }
      this.restaurants.push(r);
      this.restaurantMap.set(r.id, r);
      addedRestaurants++;
    }

    let addedDishes = 0;
    let skippedDishes = 0;
    for (const d of newDishes) {
      if (
        !d?.id ||
        !d?.restaurant_id ||
        typeof d.price !== 'number' ||
        this.dishMap.has(d.id)
      ) {
        skippedDishes++;
        continue;
      }
      const normalized: Dish = {
        ...d,
        allergens: Array.isArray(d.allergens)
          ? d.allergens.map(normalizeAllergen)
          : [],
      };
      this.dishes.push(normalized);
      this.dishMap.set(normalized.id, normalized);
      addedDishes++;
    }

    if (Array.isArray(newIntents) && newIntents.length > 0) {
      this.intents = newIntents;
    }

    return {
      addedRestaurants,
      skippedRestaurants,
      addedDishes,
      skippedDishes,
    };
  }

  private rebuildMaps() {
    this.restaurantMap.clear();
    for (const r of this.restaurants) this.restaurantMap.set(r.id, r);
    this.dishMap.clear();
    for (const d of this.dishes) this.dishMap.set(d.id, d);
  }

  private loadRuntime() {
    try {
      if (fs.existsSync(RUNTIME_FILE)) {
        const raw = fs.readFileSync(RUNTIME_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<RuntimeDb>;
        this.runtime = {
          users: parsed.users ?? [],
          tokens: parsed.tokens ?? [],
          carts: parsed.carts ?? {},
          confirmations: parsed.confirmations ?? [],
          orders: parsed.orders ?? [],
          conversations: parsed.conversations ?? [],
        };
      }
    } catch {
      // Keep clean default runtime state if file is unreadable
    }
  }

  public saveRuntime() {
    try {
      fs.mkdirSync(RUNTIME_DIR, { recursive: true });
      const tmp = `${RUNTIME_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.runtime, null, 2), 'utf-8');
      fs.renameSync(tmp, RUNTIME_FILE);
    } catch {
      // Ignore write failures in read-only sandboxes
    }
  }

  public getUserCart(userId: string): UserCart {
    if (!this.runtime.carts[userId]) {
      this.runtime.carts[userId] = {
        user_id: userId,
        restaurant_id: null,
        items: [],
        updated_at: new Date().toISOString(),
      };
    }
    return this.runtime.carts[userId];
  }

  public toPublicUser(user: UserRecord): PublicUser {
    const { password_hash: _omit, ...pub } = user;
    return pub;
  }
}

export const db = new TwiggyStore();
