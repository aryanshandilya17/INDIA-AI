import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartState, OrderPreview } from '../../types/twiggy';
import { ResilientImage } from '../ResilientImage';

interface CartPanelProps {
  cart: CartState | null;
  preview: OrderPreview | null;
  busy: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onUpdateQty: (dishId: string, qty: number) => void;
  onClearCart: () => void;
  onPreviewOrder: () => void;
  onPlaceOrder: (confirmationId: string, extraConfirm: boolean) => void;
  onDismissPreview: () => void;
}

const DISH_IMG_VEG = '/src/assets/images/twiggy_dish_veg_1797854690971.jpg';
const DISH_IMG_SOUTH = '/src/assets/images/twiggy_dish_south_1797854693734.jpg';

export function CartPanel({
  cart,
  preview,
  busy,
  mobileOpen,
  onCloseMobile,
  onUpdateQty,
  onClearCart,
  onPreviewOrder,
  onPlaceOrder,
  onDismissPreview,
}: CartPanelProps) {
  const [extraChecked, setExtraChecked] = useState(false);

  const items = cart?.items ?? [];

  const panelBody = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-stone-200 px-5">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="h-4 w-4 text-[#14532D]" />
          <h2 className="font-display text-base font-semibold text-zinc-900">
            Your Cart
          </h2>
          {cart && cart.item_count > 0 && (
            <span className="font-mono text-xs tabular text-zinc-500">
              · {cart.item_count}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {items.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={onClearCart}
              aria-label="Clear cart"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-stone-100 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close cart panel"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-stone-100 xl:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF5F0] text-[#14532D]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-medium text-zinc-900">
              Cart is empty
            </p>
            <p className="mt-1 max-w-[22ch] text-xs leading-relaxed text-zinc-500">
              Ask Genie to find something tasty or add dishes from the menu browser.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="border-b border-stone-200 pb-3">
              <p className="text-sm font-semibold text-zinc-900">
                {cart?.restaurant_name}
              </p>
              <p className="mt-0.5 font-mono text-xs tabular text-zinc-500">
                {cart?.eta_minutes ? `ETA ~${cart.eta_minutes} min` : 'ETA pending'}
                {cart?.distance_km ? ` · ${cart.distance_km} km` : ''}
              </p>
            </div>

            <div className="divide-y divide-stone-100">
              {items.map((item, idx) => (
                <div key={item.dish_id} className="flex items-start gap-3 py-3">
                  <ResilientImage
                    src={idx % 2 === 0 ? DISH_IMG_SOUTH : DISH_IMG_VEG}
                    alt={item.dish_name}
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug text-zinc-900">
                      {item.dish_name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {item.veg_type === 'veg'
                        ? 'Veg'
                        : item.veg_type === 'egg'
                          ? 'Egg'
                          : 'Non-veg'}
                      {item.jain_friendly ? ' · Jain' : ''} · Spice {item.spice_level}/5
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-stone-200 bg-[#FAF9F6]">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateQty(item.dish_id, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.dish_name}`}
                          className="flex h-7 w-7 items-center justify-center text-zinc-600 hover:text-zinc-900 disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-6 text-center font-mono text-xs font-medium tabular text-zinc-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateQty(item.dish_id, item.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${item.dish_name}`}
                          className="flex h-7 w-7 items-center justify-center text-zinc-600 hover:text-zinc-900 disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-medium tabular text-zinc-900">
                        ₹{item.unit_price * item.quantity}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Active Server Confirmation Preview */}
            {preview && (
              <div className="space-y-3 rounded-xl border border-[#14532D]/25 bg-[#EEF5F0] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#14532D]">
                      Order Preview Ready
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] tabular text-zinc-600">
                      ID: {preview.confirmation_id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissPreview}
                    aria-label="Dismiss order preview"
                    className="text-zinc-500 hover:text-zinc-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-zinc-700">
                  Delivering to <strong>{preview.delivery_address}</strong> in ~
                  {preview.eta_minutes} min ({preview.distance_km} km).
                </p>

                {preview.requires_extra_confirmation && (
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-orange-300 bg-orange-50 p-2.5 text-xs text-orange-950">
                    <input
                      type="checkbox"
                      checked={extraChecked}
                      onChange={(e) => setExtraChecked(e.target.checked)}
                      className="mt-0.5 accent-[#EA580C]"
                    />
                    <span>
                      Total exceeds ₹2,000 (₹{preview.final_total}). I explicitly confirm placing this high-value order.
                    </span>
                  </label>
                )}

                <button
                  type="button"
                  disabled={
                    busy || (preview.requires_extra_confirmation && !extraChecked)
                  }
                  onClick={() => {
                    onPlaceOrder(preview.confirmation_id, extraChecked);
                    setExtraChecked(false);
                  }}
                  className="min-h-10 w-full rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50"
                >
                  Confirm & Place Order · ₹{preview.final_total}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Cart Totals & Preview Action */}
      {items.length > 0 && cart && (
        <div className="space-y-3 border-t border-stone-200 bg-[#FAF9F6] p-5">
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between text-zinc-600">
              <dt>Subtotal</dt>
              <dd className="font-mono tabular text-zinc-900">₹{cart.subtotal}</dd>
            </div>
            <div className="flex justify-between text-zinc-600">
              <dt>Delivery fee</dt>
              <dd className="font-mono tabular text-zinc-900">
                {cart.delivery_fee === 0 ? 'Free' : `₹${cart.delivery_fee}`}
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-semibold text-zinc-900">
              <dt>Total</dt>
              <dd className="font-mono tabular">₹{cart.final_total}</dd>
            </div>
          </dl>

          {cart.requires_extra_confirmation && !preview && (
            <p className="text-[11px] font-medium text-orange-800">
              Orders above ₹2,000 require extra confirmation after preview.
            </p>
          )}

          {!preview && (
            <button
              type="button"
              disabled={busy}
              onClick={onPreviewOrder}
              className="min-h-10 w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-950 disabled:opacity-50"
            >
              Preview Order
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden xl:fixed xl:inset-y-0 xl:right-0 xl:z-20 xl:block xl:w-80 xl:border-l xl:border-stone-200">
        {panelBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex justify-end xl:hidden">
          <button
            type="button"
            aria-label="Close cart backdrop"
            onClick={onCloseMobile}
            className="flex-1 bg-zinc-950/45 backdrop-blur-[1px]"
          />
          <aside className="w-80 max-w-[90vw] border-l border-stone-200 shadow-2xl">
            {panelBody}
          </aside>
        </div>
      )}
    </>
  );
}
