import { ArrowRight, XCircle } from 'lucide-react';
import { OrderRecord, OrderStatus } from '../../types/twiggy';

interface OrdersViewProps {
  orders: OrderRecord[];
  busy: boolean;
  onAdvance: (orderId: string) => void;
  onCancel: (orderId: string) => void;
  onGoToBrowse: () => void;
}

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'PLACED', label: 'Placed' },
  { status: 'ACCEPTED', label: 'Accepted' },
  { status: 'PREPARING', label: 'Preparing' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

export function OrdersView({
  orders,
  busy,
  onAdvance,
  onCancel,
  onGoToBrowse,
}: OrdersViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-8">
      <div>
        <p className="text-xs font-medium text-[#14532D]">
          Order History & Live Lifecycle Simulator
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-zinc-900">
          Track your orders
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Real backend state transitions: PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED. Cancellation is allowed only before preparation begins.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-zinc-900">No orders yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Add items from Genie Chat or the menu browser, preview your order, and confirm to track it live.
          </p>
          <button
            type="button"
            onClick={onGoToBrowse}
            className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[#14532D] px-5 text-sm font-semibold text-white hover:bg-emerald-950"
          >
            Browse Restaurants
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const isCancelled = order.status === 'CANCELLED';
            const isDelivered = order.status === 'DELIVERED';
            const canCancel =
              order.status === 'PLACED' || order.status === 'ACCEPTED';
            const stepIndex = STEPS.findIndex((s) => s.status === order.status);

            return (
              <article
                key={order.order_id}
                className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs tabular text-zinc-500">
                      {order.order_id} · Confirmed ({order.confirmation_id.slice(0, 12)}…)
                    </p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-zinc-900">
                      {order.restaurant_name}
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {order.delivery_address} · ETA ~{order.eta_minutes} min ({order.distance_km} km)
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-xs font-semibold ${
                        isCancelled
                          ? 'text-red-700'
                          : isDelivered
                            ? 'text-[#14532D]'
                            : 'text-[#EA580C]'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular text-zinc-900">
                      ₹{order.final_total}
                    </p>
                  </div>
                </div>

                {/* Progress Steps */}
                {!isCancelled && (
                  <div className="grid grid-cols-5 gap-2">
                    {STEPS.map((s, idx) => {
                      const done = idx <= stepIndex;
                      return (
                        <div key={s.status} className="space-y-1.5">
                          <div
                            className={`h-1.5 w-full rounded-full ${
                              done ? 'bg-[#14532D]' : 'bg-stone-200'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-medium ${
                              done ? 'text-zinc-900' : 'text-zinc-400'
                            }`}
                          >
                            {s.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Items */}
                <ul className="divide-y divide-stone-100 border-t border-stone-100 text-xs text-zinc-700">
                  {order.items.map((item) => (
                    <li
                      key={item.dish_id}
                      className="flex justify-between py-2"
                    >
                      <span>
                        {item.quantity} × {item.dish_name}
                      </span>
                      <span className="font-mono tabular text-zinc-900">
                        ₹{item.unit_price * item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Simulator Controls */}
                <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-4">
                  {!isCancelled && !isDelivered && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onAdvance(order.order_id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#14532D] px-4 text-xs font-semibold text-white hover:bg-emerald-950 disabled:opacity-50"
                    >
                      <span>Advance Status</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {canCancel && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onCancel(order.order_id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-4 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Cancel Order</span>
                    </button>
                  )}
                  <span className="ml-auto font-mono text-[11px] tabular text-zinc-400">
                    {order.history.length} status event(s)
                  </span>
                </div>

                {/* History Timeline */}
                <details className="text-xs text-zinc-600">
                  <summary className="cursor-pointer font-medium text-zinc-700 hover:text-zinc-900">
                    View status history
                  </summary>
                  <ul className="mt-2 space-y-1.5 pl-1">
                    {order.history.map((h, i) => (
                      <li key={i} className="flex justify-between gap-4">
                        <span>
                          <strong className="font-mono text-[11px] text-zinc-800">
                            {h.status}
                          </strong>{' '}
                          — {h.note}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular text-zinc-400">
                          {new Date(h.timestamp).toLocaleTimeString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
