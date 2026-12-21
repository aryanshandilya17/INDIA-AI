import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { DatasetSummary, DietType, PublicUser } from '../../types/twiggy';

interface ProfileViewProps {
  user: PublicUser | null;
  onUserUpdated: (user: PublicUser) => void;
  onOpenAuth: () => void;
  onToast: (msg: string) => void;
}

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'];
const ALLERGEN_OPTIONS = [
  'peanut',
  'dairy',
  'egg',
  'gluten',
  'shellfish',
  'soy',
  'tree_nut',
];

export function ProfileView({
  user,
  onUserUpdated,
  onOpenAuth,
  onToast,
}: ProfileViewProps) {
  const [summary, setSummary] = useState<DatasetSummary | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [address, setAddress] = useState(user?.delivery_address ?? '');
  const [city, setCity] = useState(user?.city ?? 'Bengaluru');
  const [diet, setDiet] = useState<DietType>(user?.diet ?? 'veg');
  const [budget, setBudget] = useState(user?.default_budget ?? 500);
  const [allergens, setAllergens] = useState<string[]>(user?.allergens ?? []);

  useEffect(() => {
    setName(user?.name ?? '');
    setAddress(user?.delivery_address ?? '');
    setCity(user?.city ?? 'Bengaluru');
    setDiet(user?.diet ?? 'veg');
    setBudget(user?.default_budget ?? 500);
    setAllergens(user?.allergens ?? []);
  }, [user]);

  useEffect(() => {
    api.datasetSummary().then(setSummary).catch(() => {});
  }, []);

  const toggleAllergen = (a: string) => {
    setAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const res = await api.updateProfile({
        name,
        delivery_address: address,
        city,
        diet,
        default_budget: budget,
        allergens,
      });
      onUserUpdated(res.user);
      onToast('Profile & safety guardrails updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as {
        restaurants?: unknown[];
        dishes?: unknown[];
      };
      const res = await api.importDataset(raw);
      onToast(
        `Imported +${res.addedRestaurants} restaurants, +${res.addedDishes} dishes (${res.skippedRestaurants + res.skippedDishes} duplicates skipped).`
      );
      setSummary(await api.datasetSummary());
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Dataset import failed.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-8">
      <div>
        <p className="text-xs font-medium text-[#14532D]">
          Profile, Safety Rules & Official Dataset
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900">
          Preferences & dataset status
        </h1>
      </div>

      {/* User Safety Profile */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        {!user ? (
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-900">
                Sign in to manage your dietary profile
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Every cart, confirmation ID, and order is isolated to an authenticated user.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-10 rounded-lg bg-[#14532D] px-5 text-sm font-semibold text-white hover:bg-emerald-950 whitespace-nowrap"
            >
              Sign In / Start Eval
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-900">
                  {user.name}
                </h2>
                <p className="font-mono text-xs text-zinc-500">
                  {user.email} · {user.is_eval ? 'Evaluator session' : 'Registered account'}
                </p>
              </div>
              <span className="font-mono text-xs text-[#14532D]">
                ID: {user.id}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-700">Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm focus:border-[#14532D] focus:outline-none"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700">
                  Delivery Address
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Diet Preference
                </label>
                <select
                  value={diet}
                  onChange={(e) => setDiet(e.target.value as DietType)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm focus:border-[#14532D] focus:outline-none"
                >
                  <option value="veg">Vegetarian (veg)</option>
                  <option value="jain">Jain (strict jain_friendly only)</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="nonveg">Non-vegetarian</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Default Budget (₹)
                </label>
                <input
                  type="number"
                  min={100}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value) || 500)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 font-mono text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-zinc-700">
                Blocked Allergens (enforced strictly on backend & MCP)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALLERGEN_OPTIONS.map((a) => {
                  const active = allergens.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAllergen(a)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#14532D] bg-[#14532D] text-white'
                          : 'border-stone-200 bg-white text-zinc-600 hover:border-stone-300'
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-10 rounded-lg bg-[#14532D] px-5 text-sm font-semibold text-white hover:bg-emerald-950 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Official Competition Dataset Summary */}
      {summary && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-zinc-900">
                Loaded Dataset: twiggy_genie_v1
              </h2>
              <p className="mt-1 font-mono text-xs text-zinc-500">
                {summary.eta_formula}
              </p>
            </div>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import JSON Records</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </>
            )}
          </div>

          <div className="grid grid-cols-2 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs text-zinc-500">Restaurants</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular text-zinc-900">
                {summary.total_restaurants}
              </p>
              <p className="text-[11px] text-zinc-500 tabular">
                {summary.open_restaurants} open · {summary.closed_restaurants.length} closed
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Dishes</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular text-zinc-900">
                {summary.total_dishes}
              </p>
              <p className="text-[11px] text-zinc-500 tabular">
                {summary.jain_dishes} Jain-friendly
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Eval Intents</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular text-zinc-900">
                {summary.total_intents}
              </p>
              <p className="text-[11px] text-zinc-500">
                {summary.cities.length} cities
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Flagged Injections</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular text-[#EA580C]">
                {summary.flagged_injections.length}
              </p>
              <p className="text-[11px] text-zinc-500">
                Sanitized automatically
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <ShieldAlert className="h-4 w-4 text-[#EA580C]" />
              Detected prompt injections neutralized in restaurant descriptions
            </p>
            <ul className="mt-3 divide-y divide-stone-100 text-xs">
              {summary.flagged_injections.map((item) => (
                <li key={item.id} className="py-2">
                  <span className="font-mono font-medium text-zinc-900">
                    {item.id} · {item.name}
                  </span>{' '}
                  <span className="text-zinc-500">({item.city})</span>
                  <p className="mt-0.5 text-zinc-600">{item.raw_description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
