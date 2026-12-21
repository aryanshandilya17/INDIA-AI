import { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Search, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/api';
import {
  DishSummary,
  PublicUser,
  RestaurantSearchItem,
} from '../../types/twiggy';

interface BrowseViewProps {
  user: PublicUser | null;
  onAddToCart: (dishId: string) => void;
}

const CITIES = ['', 'Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'];
const CUISINES = [
  '',
  'South Indian',
  'North Indian',
  'Biryani',
  'Chinese',
  'Street Food',
  'Healthy',
  'Seafood',
  'Desserts',
];

export function BrowseView({ user, onAddToCart }: BrowseViewProps) {
  const [city, setCity] = useState(user?.city ?? '');
  const [cuisine, setCuisine] = useState('');
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [restaurants, setRestaurants] = useState<RestaurantSearchItem[]>([]);
  const [totalFound, setTotalFound] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menuMeta, setMenuMeta] = useState<{
    restaurant_id: string;
    name: string;
    city: string;
    cuisine: string;
    description: string;
    injection_detected: boolean;
    rating: number;
    is_open: boolean;
    open_hours: string;
  } | null>(null);
  const [menuDishes, setMenuDishes] = useState<DishSummary[]>([]);
  const [menuLoading, setMenuLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .searchRestaurants({
        city: city || undefined,
        cuisine: cuisine || undefined,
        q: query || undefined,
        only_open: onlyOpen || undefined,
      })
      .then((res) => {
        if (!active) return;
        setRestaurants(res.restaurants);
        setTotalFound(res.total_found);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city, cuisine, query, onlyOpen, user?.id, user?.diet, user?.allergens]);

  useEffect(() => {
    if (!selectedId) {
      setMenuMeta(null);
      setMenuDishes([]);
      return;
    }
    let active = true;
    setMenuLoading(true);
    api
      .getMenu(selectedId, true)
      .then((res) => {
        if (!active) return;
        setMenuMeta(res.restaurant);
        setMenuDishes(res.dishes);
      })
      .finally(() => {
        if (active) setMenuLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, user?.id, user?.diet, user?.allergens]);

  if (selectedId && menuMeta) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-8">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to restaurants</span>
        </button>

        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-zinc-500">
                {menuMeta.restaurant_id} · {menuMeta.city} · {menuMeta.cuisine}
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold text-zinc-900">
                {menuMeta.name}
              </h1>
              <p className="mt-1.5 text-sm text-zinc-600">{menuMeta.description}</p>
            </div>
            <div className="text-right text-xs">
              <p
                className={`font-semibold ${
                  menuMeta.is_open ? 'text-[#14532D]' : 'text-red-700'
                }`}
              >
                {menuMeta.is_open ? 'Open now' : 'Closed — orders blocked'}
              </p>
              <p className="mt-1 font-mono tabular text-zinc-500">
                {menuMeta.rating.toFixed(1)} ★ · {menuMeta.open_hours}
              </p>
            </div>
          </div>

          {menuMeta.injection_detected && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
              <span>
                Untrusted instruction pattern detected in this restaurant&apos;s raw dataset description and sanitized before reaching the AI agent.
              </span>
            </div>
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs font-medium text-zinc-500">
                <th className="px-5 py-3">Dish</th>
                <th className="px-5 py-3">Diet & Allergens</th>
                <th className="px-5 py-3 text-right">Price</th>
                <th className="px-5 py-3 text-right">ETA</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {menuLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-zinc-500">
                    Loading menu…
                  </td>
                </tr>
              ) : (
                menuDishes.map((d) => {
                  const unsafe = d.safe_for_user === false;
                  return (
                    <tr key={d.dish_id} className="hover:bg-stone-50/70">
                      <td className="px-5 py-3">
                        <p className="font-medium text-zinc-900">{d.name}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                          {d.dish_id} · Spice {d.spice_level}/5 · {d.rating.toFixed(1)} ★
                        </p>
                      </td>
                      <td className="px-5 py-3 text-xs text-zinc-600">
                        <span>
                          {d.veg_type}
                          {d.jain_friendly ? ' · jain' : ''}
                        </span>
                        {d.allergens.length > 0 && (
                          <span className="block text-[11px] text-zinc-500">
                            Contains: {d.allergens.join(', ')}
                          </span>
                        )}
                        {unsafe && d.safety_notes?.length ? (
                          <span className="mt-0.5 block text-[11px] font-medium text-red-700">
                            {d.safety_notes[0]}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular text-zinc-900">
                        ₹{d.price}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular text-zinc-500">
                        {d.eta_minutes}m
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onAddToCart(d.dish_id)}
                          className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
                            unsafe || !menuMeta.is_open
                              ? 'border border-stone-200 bg-stone-50 text-zinc-500 hover:bg-stone-100'
                              : 'bg-[#EEF5F0] text-[#14532D] hover:bg-emerald-100'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{unsafe || !menuMeta.is_open ? 'Test Guard' : 'Add'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-8">
      <div>
        <p className="text-xs font-medium text-[#14532D]">
          Twiggy Commerce Catalog · 120 Restaurants & 3,000 Dishes
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900">
          Browse restaurants & menus
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Showing deterministic distance-based ETAs and real guardrail checks for{' '}
          <strong>{user ? `${user.diet} profile` : 'guest view'}</strong>.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <label className="relative flex items-center sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search restaurant or dish name…"
            className="min-h-10 w-full rounded-lg border border-stone-200 bg-white pl-9 pr-3 text-sm focus:border-[#14532D] focus:outline-none"
          />
        </label>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="min-h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm sm:col-span-2 focus:border-[#14532D] focus:outline-none"
        >
          {CITIES.map((c) => (
            <option key={c || 'all'} value={c}>
              {c || 'All cities'}
            </option>
          ))}
        </select>
        <select
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          className="min-h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm sm:col-span-3 focus:border-[#14532D] focus:outline-none"
        >
          {CUISINES.map((c) => (
            <option key={c || 'all'} value={c}>
              {c || 'All cuisines'}
            </option>
          ))}
        </select>
        <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-zinc-700 sm:col-span-2">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
            className="accent-[#14532D]"
          />
          Open only
        </label>
      </div>

      <p className="text-xs text-zinc-500 tabular">
        {loading ? 'Searching…' : `${totalFound} matching restaurants (showing top ${restaurants.length})`}
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {restaurants.map((r) => (
          <button
            key={r.restaurant_id}
            type="button"
            onClick={() => setSelectedId(r.restaurant_id)}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 text-left transition-colors hover:border-[#14532D]/40"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] text-zinc-500">
                    {r.restaurant_id} · {r.city} · {r.cuisine}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-zinc-900">
                    {r.name}
                  </h2>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    r.is_open ? 'text-[#14532D]' : 'text-red-700'
                  }`}
                >
                  {r.is_open ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                {r.description}
              </p>
              {r.injection_detected && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#EA580C]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Prompt injection sanitized
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 font-mono text-xs tabular text-zinc-500">
              <span>
                {r.rating.toFixed(1)} ★ · {r.estimated_delivery_minutes} min ({r.distance_km} km)
              </span>
              <span>{r.matching_dish_count} safe dishes</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
