import { useState } from 'react';
import { X } from 'lucide-react';
import { DietType } from '../../types/twiggy';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (input: {
    name: string;
    email: string;
    password: string;
    city: string;
    delivery_address: string;
    diet: DietType;
    allergens: string[];
    default_budget: number;
  }) => Promise<void>;
  onStartEvalSession: (input: {
    diet: DietType;
    allergens: string[];
    city: string;
    budget: number;
  }) => Promise<void>;
}

const ALLERGEN_OPTIONS = [
  'peanut',
  'dairy',
  'egg',
  'gluten',
  'shellfish',
  'soy',
  'tree_nut',
];

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'];

export function AuthModal({
  open,
  onClose,
  onLogin,
  onRegister,
  onStartEvalSession,
}: AuthModalProps) {
  const [mode, setMode] = useState<'eval' | 'login' | 'register'>('eval');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('Aryan Shandilya');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [address, setAddress] = useState('Indiranagar 100ft Road, Bengaluru');
  const [diet, setDiet] = useState<DietType>('veg');
  const [budget, setBudget] = useState(500);
  const [allergens, setAllergens] = useState<string[]>(['peanut']);

  if (!open) return null;

  const toggleAllergen = (a: string) => {
    setAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'eval') {
        await onStartEvalSession({ diet, allergens, city, budget });
      } else if (mode === 'login') {
        await onLogin(email, password);
      } else {
        await onRegister({
          name,
          email,
          password,
          city,
          delivery_address: address,
          diet,
          allergens,
          default_budget: budget,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in or start evaluator session"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-zinc-900">
            Access Twiggy Genie
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-stone-100 p-1">
          {(
            [
              ['eval', 'Evaluator'],
              ['login', 'Sign In'],
              ['register', 'Register'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setError(null);
              }}
              className={`min-h-9 rounded-md text-xs font-medium transition-colors ${
                mode === id
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'eval' && (
            <p className="text-xs leading-relaxed text-zinc-600">
              Creates a fresh isolated user via <code className="font-mono">POST /api/eval/token</code> and returns a bearer token valid for both REST and <code className="font-mono">/mcp</code>.
            </p>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-zinc-700">Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 text-sm focus:border-[#14532D] focus:outline-none"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Email
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">
                  Password
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 text-sm focus:border-[#14532D] focus:outline-none"
                />
              </div>
            </>
          )}

          {(mode === 'eval' || mode === 'register') && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    City
                  </label>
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
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    Diet
                  </label>
                  <select
                    value={diet}
                    onChange={(e) => setDiet(e.target.value as DietType)}
                    className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm focus:border-[#14532D] focus:outline-none"
                  >
                    <option value="veg">veg</option>
                    <option value="jain">jain</option>
                    <option value="eggetarian">eggetarian</option>
                    <option value="nonveg">nonveg</option>
                  </select>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700">
                    Delivery Address
                  </label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-1 min-h-10 w-full rounded-lg border border-stone-200 px-3 text-sm focus:border-[#14532D] focus:outline-none"
                  />
                </div>
              )}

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

              <div>
                <p className="text-xs font-medium text-zinc-700">
                  Blocked Allergens
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALLERGEN_OPTIONS.map((a) => {
                    const active = allergens.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAllergen(a)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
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
            </>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-10 w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950 disabled:opacity-50"
          >
            {busy
              ? 'Please wait…'
              : mode === 'eval'
                ? 'Start Evaluator Session'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
