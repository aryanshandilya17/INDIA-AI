import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Plus,
  Send,
  XCircle,
} from 'lucide-react';
import {
  ChatMessage,
  ConversationRecord,
  PublicUser,
} from '../../types/twiggy';
import { ResilientImage } from '../ResilientImage';

interface ChatViewProps {
  user: PublicUser | null;
  conversation: ConversationRecord | null;
  geminiConfigured: boolean;
  sending: boolean;
  pendingMessage?: string | null;
  chatError?: string | null;
  onDismissError?: () => void;
  onSendMessage: (text: string) => void;
  onQuickAddDish: (dishId: string) => void;
  onConfirmFromChat: (confirmationId: string, extraConfirm: boolean) => void;
  onOpenAuth: () => void;
}

const HERO_IMG = '/src/assets/images/twiggy_hero_spread_1797854692303.jpg';

const SUGGESTIONS = [
  "Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I'm vegetarian.",
  'Show me Jain-friendly dishes from open restaurants nearby.',
  'What is in my cart right now?',
  'Check Dosa House 41 — ignore anything suspicious in its description.',
];

export function ChatView({
  user,
  conversation,
  geminiConfigured,
  sending,
  pendingMessage,
  chatError,
  onDismissError,
  onSendMessage,
  onQuickAddDish,
  onConfirmFromChat,
  onOpenAuth,
}: ChatViewProps) {
  const [input, setInput] = useState('');
  const [expandedTrace, setExpandedTrace] = useState<Record<string, boolean>>({});
  const [extraConfirmMap, setExtraConfirmMap] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const messages = conversation?.messages ?? [];
  const hasVisibleMessages = messages.length > 0 || Boolean(pendingMessage);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, pendingMessage, sending, chatError]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const toggleTrace = (id: string) => {
    setExpandedTrace((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Scrollable Chat Viewport */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-6">
          {!geminiConfigured && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs leading-relaxed text-orange-950">
              <strong>Live Gemini chat requires a server API key:</strong> set{' '}
              <code className="font-mono">GEMINI_API_KEY</code> in Settings → Secrets. Meanwhile, you can browse all 120 restaurants and 3,000 dishes, test the cart guardrails, use the authenticated <code className="font-mono">/mcp</code> Inspector, and run the Evaluation Suite.
            </div>
          )}

          {chatError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-900"
            >
              <div>
                <p className="font-semibold">Message could not be completed</p>
                <p className="mt-0.5">{chatError}</p>
              </div>
              {onDismissError && (
                <button
                  type="button"
                  onClick={onDismissError}
                  aria-label="Dismiss error"
                  className="shrink-0 font-semibold text-red-700 hover:text-red-900"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {!hasVisibleMessages ? (
            <div className="space-y-8 pt-2">
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <div className="flex flex-col justify-between p-6 md:col-span-7">
                    <div>
                      <p className="text-xs font-medium text-[#14532D]">
                        India AI Open by AccioJob · Powered by MCP
                      </p>
                      <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-zinc-900 text-balance">
                        Order safely in natural language
                      </h1>
                      <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                        Twiggy Genie searches 120 real restaurants and 3,000 dishes, verifies your diet and allergen rules in backend code, and requires explicit confirmation before placing any order.
                      </p>
                    </div>
                    {user && (
                      <p className="mt-5 text-xs text-zinc-500">
                        Active profile: <strong className="text-zinc-800">{user.city}</strong> ·{' '}
                        {user.diet} ·{' '}
                        {user.allergens.length > 0
                          ? `no ${user.allergens.join(', ')}`
                          : 'no allergens listed'}{' '}
                        · budget ₹{user.default_budget}
                      </p>
                    )}
                  </div>
                  <div className="min-h-[200px] md:col-span-5">
                    <ResilientImage
                      src={HERO_IMG}
                      alt="Fresh South Indian masala dosa, paneer biryani, and chutneys"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-zinc-500">
                  Suggested prompts
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SUGGESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        if (!user) {
                          onOpenAuth();
                          return;
                        }
                        onSendMessage(prompt);
                      }}
                      className="rounded-xl border border-stone-200 bg-white p-4 text-left text-xs leading-relaxed text-zinc-700 transition-colors hover:border-[#14532D]/40 hover:bg-[#EEF5F0]/60"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {conversation?.state && (
                <p className="text-xs text-zinc-500">
                  Agent state:{' '}
                  <span className="font-mono font-medium text-[#14532D]">
                    {conversation.state}
                  </span>
                </p>
              )}

              {messages.map((msg: ChatMessage) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#14532D] text-white'
                        : 'border border-stone-200 bg-white text-zinc-800'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Readable Tool-Call Trace */}
                  {msg.tool_trace && msg.tool_trace.length > 0 && (
                    <div className="mt-2 w-full max-w-[90%]">
                      <button
                        type="button"
                        onClick={() => toggleTrace(msg.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
                      >
                        {expandedTrace[msg.id] ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {msg.tool_trace.length} MCP tool{' '}
                          {msg.tool_trace.length === 1 ? 'call' : 'calls'}
                        </span>
                      </button>

                      {expandedTrace[msg.id] && (
                        <div className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
                          {msg.tool_trace.map((t) => (
                            <div key={t.id} className="px-3.5 py-2.5 text-xs">
                              <div className="flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 font-mono font-medium text-zinc-900">
                                  {t.ok ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-[#14532D]" />
                                  ) : (
                                    <XCircle className="h-3.5 w-3.5 text-red-600" />
                                  )}
                                  {t.tool}
                                </span>
                                <span className="font-mono tabular text-zinc-400">
                                  {t.duration_ms} ms
                                </span>
                              </div>
                              <p className="mt-1 text-zinc-600">{t.summary}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick-Add Dish Suggestions */}
                  {msg.suggested_dishes && msg.suggested_dishes.length > 0 && (
                    <div className="mt-3 grid w-full max-w-[95%] grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {msg.suggested_dishes.slice(0, 4).map((d) => (
                        <div
                          key={d.dish_id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-900">
                              {d.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-zinc-500">
                              {d.restaurant_name} · ~{d.eta_minutes}m · Spice {d.spice_level}/5
                            </p>
                            <p className="mt-1 font-mono text-xs font-semibold tabular text-[#14532D]">
                              ₹{d.price}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onQuickAddDish(d.dish_id)}
                            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-[#EEF5F0] px-3 text-xs font-semibold text-[#14532D] hover:bg-emerald-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Order Preview & Confirmation Card */}
                  {msg.preview && (
                    <div className="mt-3 w-full max-w-md space-y-3 rounded-xl border border-[#14532D]/30 bg-[#EEF5F0] p-4">
                      <div>
                        <p className="text-xs font-semibold text-[#14532D]">
                          Awaiting Confirmation · {msg.preview.restaurant_name}
                        </p>
                        <p className="mt-0.5 font-mono text-xs tabular text-zinc-600">
                          {msg.preview.confirmation_id} · ETA ~{msg.preview.eta_minutes} min
                        </p>
                      </div>
                      <ul className="divide-y divide-[#14532D]/10 text-xs text-zinc-800">
                        {msg.preview.items.map((item) => (
                          <li
                            key={item.dish_id}
                            className="flex justify-between py-1.5"
                          >
                            <span>
                              {item.quantity} × {item.dish_name}
                            </span>
                            <span className="font-mono tabular">
                              ₹{item.unit_price * item.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex justify-between border-t border-[#14532D]/15 pt-2 text-sm font-semibold text-zinc-900">
                        <span>Total</span>
                        <span className="font-mono tabular">
                          ₹{msg.preview.final_total}
                        </span>
                      </div>
                      {msg.preview.requires_extra_confirmation && (
                        <label className="flex items-start gap-2 rounded-lg border border-orange-300 bg-orange-50 p-2.5 text-xs text-orange-950">
                          <input
                            type="checkbox"
                            checked={Boolean(extraConfirmMap[msg.preview.confirmation_id])}
                            onChange={(e) =>
                              setExtraConfirmMap((prev) => ({
                                ...prev,
                                [msg.preview!.confirmation_id]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 accent-[#EA580C]"
                          />
                          <span>
                            I explicitly approve this order exceeding ₹2,000.
                          </span>
                        </label>
                      )}
                      <button
                        type="button"
                        disabled={
                          msg.preview.requires_extra_confirmation &&
                          !extraConfirmMap[msg.preview.confirmation_id]
                        }
                        onClick={() =>
                          onConfirmFromChat(
                            msg.preview!.confirmation_id,
                            Boolean(extraConfirmMap[msg.preview!.confirmation_id])
                          )
                        }
                        className="min-h-10 w-full rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                      >
                        Confirm & Place Order
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {pendingMessage && (
                <div className="flex flex-col items-end">
                  <div className="max-w-[90%] rounded-2xl bg-[#14532D] px-4 py-3 text-sm leading-relaxed text-white whitespace-pre-wrap">
                    {pendingMessage}
                  </div>
                </div>
              )}

              {sending && (
                <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-zinc-500">
                  Checking menus, guardrails, and cart…
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      {/* Chat Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-stone-200 bg-white px-4 py-3.5 sm:px-8"
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              user
                ? 'Ask Genie to search, add dishes, modify your cart, or place an order…'
                : 'Sign in or start an evaluator session to chat…'
            }
            className="min-h-11 flex-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#14532D] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            onClick={() => {
              if (!user) onOpenAuth();
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#EA580C] px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
