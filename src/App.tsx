/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardCheck,
  LogOut,
  Menu,
  MessageSquarePlus,
  Package,
  ShoppingBag,
  Store,
  Terminal,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { api, setSessionToken } from './lib/api';
import {
  AppSection,
  CartState,
  ConversationRecord,
  DietType,
  OrderPreview,
  OrderRecord,
  PublicUser,
} from './types/twiggy';
import { ChatView } from './components/twiggy/ChatView';
import { BrowseView } from './components/twiggy/BrowseView';
import { OrdersView } from './components/twiggy/OrdersView';
import { McpInspectorView } from './components/twiggy/McpInspectorView';
import { EvalSuiteView } from './components/twiggy/EvalSuiteView';
import { ProfileView } from './components/twiggy/ProfileView';
import { CartPanel } from './components/twiggy/CartPanel';
import { AuthModal } from './components/twiggy/AuthModal';

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: typeof MessageSquarePlus;
}> = [
  { id: 'chat', label: 'Genie Chat', icon: MessageSquarePlus },
  { id: 'browse', label: 'Restaurants', icon: Store },
  { id: 'orders', label: 'Order History', icon: Package },
  { id: 'mcp', label: 'MCP Inspector', icon: Terminal },
  { id: 'evals', label: 'Eval Suite', icon: ClipboardCheck },
  { id: 'profile', label: 'Profile & Data', icon: User },
];

export default function App() {
  const [section, setSection] = useState<AppSection>('chat');
  const [user, setUser] = useState<PublicUser | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartState | null>(null);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  const refreshUserState = useCallback(async () => {
    try {
      const [c, o, conv] = await Promise.all([
        api.getCart(),
        api.listOrders(),
        api.listConversations(),
      ]);
      setCart(c);
      setOrders(o.orders);
      setConversations(conv.conversations);
    } catch {
      // Unauthenticated or expired session
    }
  }, []);

  // Boot: check server health & provision instant isolated evaluator session so judges can test immediately
  useEffect(() => {
    let active = true;
    api
      .health()
      .then((h) => {
        if (active) setGeminiConfigured(h.gemini_configured);
      })
      .catch(() => {});

    api
      .evalToken({
        diet: 'veg',
        allergens: ['peanut'],
        city: 'Bengaluru',
        budget: 500,
        name: 'Guest Evaluator',
      })
      .then(async (res) => {
        if (!active) return;
        setSessionToken(res.token);
        setUser(res.user);
        await refreshUserState();
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [refreshUserState]);

  // Poll active order status every 12s while viewing Order History
  useEffect(() => {
    if (!user || section !== 'orders') return;
    const id = window.setInterval(() => {
      api
        .listOrders()
        .then((res) => setOrders(res.orders))
        .catch(() => {});
    }, 12000);
    return () => window.clearInterval(id);
  }, [user, section]);

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) ?? null;

  const handleLogin = async (email: string, password: string) => {
    const res = await api.login(email, password);
    setSessionToken(res.token);
    setUser(res.user);
    setPreview(null);
    setActiveConvId(null);
    await refreshUserState();
    showToast(`Signed in as ${res.user.name}.`);
  };

  const handleRegister = async (input: {
    name: string;
    email: string;
    password: string;
    city: string;
    delivery_address: string;
    diet: DietType;
    allergens: string[];
    default_budget: number;
  }) => {
    const res = await api.register(input);
    setSessionToken(res.token);
    setUser(res.user);
    setPreview(null);
    setActiveConvId(null);
    await refreshUserState();
    showToast(`Welcome, ${res.user.name}.`);
  };

  const handleStartEvalSession = async (input: {
    diet: DietType;
    allergens: string[];
    city: string;
    budget: number;
  }) => {
    const res = await api.evalToken(input);
    setSessionToken(res.token);
    setUser(res.user);
    setPreview(null);
    setActiveConvId(null);
    await refreshUserState();
    showToast(`Started fresh evaluator session (${res.user.city} · ${res.user.diet}).`);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore
    }
    setSessionToken(null);
    setUser(null);
    setCart(null);
    setOrders([]);
    setConversations([]);
    setActiveConvId(null);
    setPreview(null);
    showToast('Signed out.');
  };

  const handleNewChat = () => {
    setActiveConvId(null);
    setSection('chat');
    setMobileNavOpen(false);
  };

  const handleSendMessage = async (text: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setChatError(null);
    setPendingMessage(text);
    setSending(true);
    try {
      const res = await api.sendChat(text, activeConvId ?? undefined);
      setConversations((prev) => {
        const rest = prev.filter((c) => c.id !== res.conversation.id);
        return [res.conversation, ...rest];
      });
      setActiveConvId(res.conversation.id);
      setCart(res.cart);
      const ordRes = await api.listOrders();
      setOrders(ordRes.orders);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Chat request failed.';
      setChatError(message);
      showToast(message);
    } finally {
      setPendingMessage(null);
      setSending(false);
    }
  };

  const handleAddToCart = async (dishId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setBusy(true);
    try {
      const res = await api.addToCart(dishId, 1);
      setCart(res.cart);
      setPreview(null);
      showToast(res.validation_messages[res.validation_messages.length - 1] ?? 'Added to cart.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Blocked by safety guardrail.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateQty = async (dishId: string, qty: number) => {
    setBusy(true);
    try {
      const res = await api.updateQuantity(dishId, qty);
      setCart(res.cart);
      setPreview(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update cart.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearCart = async () => {
    setBusy(true);
    try {
      const res = await api.clearCart();
      setCart(res.cart);
      setPreview(null);
      showToast('Cart cleared.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to clear cart.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewOrder = async () => {
    setBusy(true);
    try {
      const prev = await api.previewOrder();
      setPreview(prev);
      showToast(`Preview created. Valid for 10 min.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Preview failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceOrder = async (
    confirmationId: string,
    extraConfirm: boolean
  ) => {
    setBusy(true);
    try {
      const res = await api.placeOrder(confirmationId, extraConfirm);
      setPreview(null);
      await refreshUserState();
      setMobileCartOpen(false);
      setSection('orders');
      showToast(`Order ${res.order.order_id} placed!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Order rejected.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceOrder = async (orderId: string) => {
    setBusy(true);
    try {
      const res = await api.advanceOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.order_id === orderId ? res.order : o))
      );
      showToast(`${orderId} → ${res.order.status.replace(/_/g, ' ')}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot advance status.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setBusy(true);
    try {
      const res = await api.cancelOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.order_id === orderId ? res.order : o))
      );
      showToast(`${orderId} cancelled.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancellation not permitted.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteConv = async (id: string) => {
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) setActiveConvId(null);
    } catch {
      // Ignore
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="text-left focus-visible:outline-2"
          >
            <span className="block font-display text-xl font-semibold tracking-tight text-[#14532D] whitespace-nowrap">
              Twiggy Genie
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-stone-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 px-2 text-[11px] text-zinc-500">
          India AI Open · AccioJob
        </p>

        <button
          type="button"
          onClick={handleNewChat}
          className="mt-5 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#14532D] px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-950 whitespace-nowrap"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>New Chat</span>
        </button>

        <nav aria-label="Main sections" className="mt-5 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSection(id);
                  setMobileNavOpen(false);
                }}
                className={`flex min-h-9 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#EEF5F0] text-[#14532D]'
                    : 'text-zinc-600 hover:bg-stone-100 hover:text-zinc-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {conversations.length > 0 && (
          <div className="mt-6 border-t border-stone-200 pt-4">
            <p className="px-2 text-[11px] font-medium text-zinc-500">
              Recent Chats
            </p>
            <ul className="mt-2 space-y-1">
              {conversations.slice(0, 8).map((c) => (
                <li
                  key={c.id}
                  className="group flex items-center justify-between gap-1 rounded-lg hover:bg-stone-100"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConvId(c.id);
                      setSection('chat');
                      setMobileNavOpen(false);
                    }}
                    className={`min-w-0 flex-1 truncate px-2.5 py-1.5 text-left text-xs ${
                      activeConvId === c.id && section === 'chat'
                        ? 'font-semibold text-[#14532D]'
                        : 'text-zinc-600'
                    }`}
                  >
                    {c.title}
                  </button>
                  <button
                    type="button"
                    aria-label="Delete conversation"
                    onClick={() => handleDeleteConv(c.id)}
                    className="mr-1 hidden h-6 w-6 shrink-0 items-center justify-center rounded text-zinc-400 hover:text-red-600 group-hover:flex"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* User Footer */}
      <div className="border-t border-stone-200 pt-4">
        {user ? (
          <div className="space-y-2.5 px-2">
            <button
              type="button"
              onClick={() => {
                setSection('profile');
                setMobileNavOpen(false);
              }}
              className="block w-full text-left"
            >
              <p className="truncate text-sm font-semibold text-zinc-900">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                {user.city} · {user.diet}
                {user.allergens.length > 0
                  ? ` · no ${user.allergens[0]}`
                  : ''}
              </p>
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="font-medium text-[#14532D] hover:underline"
              >
                Switch account
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="min-h-10 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 text-sm font-medium text-zinc-800 hover:bg-stone-100"
          >
            Sign In / Evaluator
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block lg:w-64 lg:border-r lg:border-stone-200">
        {sidebarContent}
      </aside>

      {/* Mobile Left Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close nav backdrop"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-zinc-950/45 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-stone-200 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Center Shell */}
      <div className="flex min-h-screen flex-col lg:pl-64 xl:pr-80">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-stone-200 bg-[#FAF9F6]/95 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-600 hover:bg-stone-200/60 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate font-display text-base font-semibold text-zinc-900">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-stone-50 xl:hidden whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#14532D]" />
              <span className="font-mono tabular">
                {cart?.item_count ?? 0}
                {cart && cart.final_total > 0 ? ` · ₹${cart.final_total}` : ''}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1">
          {section === 'chat' && (
            <ChatView
              user={user}
              conversation={activeConversation}
              geminiConfigured={geminiConfigured}
              sending={sending}
              pendingMessage={pendingMessage}
              chatError={chatError}
              onDismissError={() => setChatError(null)}
              onSendMessage={handleSendMessage}
              onQuickAddDish={handleAddToCart}
              onConfirmFromChat={handlePlaceOrder}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}
          {section === 'browse' && (
            <BrowseView user={user} onAddToCart={handleAddToCart} />
          )}
          {section === 'orders' && (
            <OrdersView
              orders={orders}
              busy={busy}
              onAdvance={handleAdvanceOrder}
              onCancel={handleCancelOrder}
              onGoToBrowse={() => setSection('browse')}
            />
          )}
          {section === 'mcp' && (
            <McpInspectorView onCartChanged={refreshUserState} />
          )}
          {section === 'evals' && <EvalSuiteView />}
          {section === 'profile' && (
            <ProfileView
              user={user}
              onUserUpdated={(u) => {
                setUser(u);
                refreshUserState();
              }}
              onOpenAuth={() => setAuthModalOpen(true)}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Right Cart Panel */}
      <CartPanel
        cart={cart}
        preview={preview}
        busy={busy}
        mobileOpen={mobileCartOpen}
        onCloseMobile={() => setMobileCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClearCart={handleClearCart}
        onPreviewOrder={handlePreviewOrder}
        onPlaceOrder={handlePlaceOrder}
        onDismissPreview={() => setPreview(null)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onStartEvalSession={handleStartEvalSession}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
