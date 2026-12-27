import { useEffect, useState } from 'react';
import { Check, Clock, Ban, RefreshCw, MapPin, Radio, Receipt } from 'lucide-react';
import { api, getAuthToken } from '../api';
import type { OrderRecord } from '../types';

interface OrdersViewProps {
  orders: OrderRecord[];
  selectedOrderId?: string | null;
  onSelectOrder: (id: string) => void;
  onOrdersUpdated: (orders: OrderRecord[]) => void;
}

const STEPS = [
  { key: 'PLACED', label: 'Placed' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'OUT_FOR_DELIVERY', label: 'On the way' },
  { key: 'DELIVERED', label: 'Delivered' },
] as const;

export function OrdersView({ orders, selectedOrderId, onSelectOrder, onOrdersUpdated }: OrdersViewProps) {
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);

  const resolvedId = selectedOrderId || orders[0]?.id || null;

  useEffect(() => {
    const found = orders.find((o) => o.id === resolvedId) ?? orders[0] ?? null;
    setActiveOrder(found);
  }, [resolvedId, orders]);

  // Real Server-Sent Events subscription for live simulated order updates
  useEffect(() => {
    if (!resolvedId) {
      setStreamConnected(false);
      return;
    }
    const token = getAuthToken();
    if (!token) {
      setStreamConnected(false);
      return;
    }

    const es = new EventSource(`/api/orders/${encodeURIComponent(resolvedId)}/stream?token=${encodeURIComponent(token)}`);
    es.onopen = () => setStreamConnected(true);
    es.onmessage = (event) => {
      try {
        const updated = JSON.parse(event.data) as OrderRecord;
        setActiveOrder(updated);
        onOrdersUpdated(orders.map((o) => (o.id === updated.id ? updated : o)));
      } catch {
        // ignore malformed chunk
      }
    };
    es.onerror = () => {
      setStreamConnected(false);
      es.close();
    };
    return () => {
      setStreamConnected(false);
      es.close();
    };
  }, [resolvedId]);

  const handleCancel = async (orderId: string) => {
    setError(null);
    setBusy(true);
    try {
      const updated = await api.cancelOrder(orderId, 'Cancelled from order tracking view');
      setActiveOrder(updated);
      const list = await api.listOrders();
      onOrdersUpdated(list.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel order.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    const list = await api.listOrders();
    onOrdersUpdated(list.orders);
  };

  const currentStepIndex = activeOrder
    ? STEPS.findIndex((s) => s.key === activeOrder.status)
    : -1;

  const progressPct =
    currentStepIndex <= 0
      ? 0
      : Math.min(100, Math.round((currentStepIndex / (STEPS.length - 1)) * 100));

  return (
    <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-8 space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#B49FFF] mb-1.5">Live tracking</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FF] tracking-tight">
            Orders & timeline
          </h1>
          <p className="text-sm text-[#A6B2D1] mt-1.5">
            Real-time SSE stream. Delivery movement and ETA values are simulated estimates, not GPS tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {resolvedId && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#A6B2D1]">
              <Radio className={`w-3.5 h-3.5 ${streamConnected ? 'text-[#7BE0A8] animate-pulse' : 'text-[#7683A6]'}`} />
              <span>{streamConnected ? 'Live stream active' : 'Stream paused'}</span>
            </span>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B0F1E] border border-[#243059] hover:border-[#B49FFF]/60 text-xs font-medium text-[#DCE2F5] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FF716A]/12 border border-[#FF716A]/35 text-sm text-[#FFC7C4]">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="surface-card rounded-3xl p-14 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#10172E] border border-[#243059] flex items-center justify-center mx-auto">
            <Clock className="w-6 h-6 text-[#B49FFF]" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#F5F7FF]">No orders placed yet</h2>
          <p className="text-sm text-[#A6B2D1] max-w-md mx-auto">
            Add allergen-checked dishes to your cart, preview your single-use confirmation ID, and place your first order.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Order List */}
          <div className="lg:col-span-4 space-y-3">
            {orders.map((ord) => {
              const selected = activeOrder?.id === ord.id;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => onSelectOrder(ord.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#121A35] border-[#B49FFF]/60 shadow-[0_12px_32px_-16px_rgba(124,92,255,0.5)]'
                      : 'bg-[#0B0F1E]/90 border-[#1E2849] hover:border-[#344272]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-mono text-[#B49FFF]">{ord.id}</span>
                    <span
                      className={
                        ord.status === 'CANCELLED'
                          ? 'text-[#FF938D] font-medium'
                          : ord.status === 'DELIVERED'
                            ? 'text-[#7BE0A8] font-medium'
                            : 'text-[#FCD34D] font-medium'
                      }
                    >
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="font-display text-base font-semibold text-[#F5F7FF] truncate">{ord.restaurantName}</p>
                  <p className="text-xs text-[#7683A6] tabular-nums mt-1">
                    {ord.items.reduce((s, i) => s + i.quantity, 0)} item(s) · ₹{ord.total} · {ord.city}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Order Tracking Card */}
          {activeOrder && (
            <div className="lg:col-span-8 surface-card rounded-3xl p-6 sm:p-8 space-y-7">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#1E2849]">
                <div className="space-y-1">
                  <p className="text-xs text-[#A6B2D1]">
                    Order <span className="font-mono text-[#D5C9FF]">{activeOrder.id}</span> · Simulated lifecycle
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
                    {activeOrder.restaurantName}
                  </h2>
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#7683A6]">
                    <MapPin className="w-3.5 h-3.5 text-[#B49FFF]" />
                    <span>
                      Deliver to {activeOrder.deliveryAddress}, {activeOrder.city}
                    </span>
                  </p>
                </div>

                {activeOrder.canCancel && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleCancel(activeOrder.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#FF716A]/45 text-[#FFC7C4] hover:bg-[#FF716A]/12 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Cancel order</span>
                  </button>
                )}
              </div>

              {/* Visual Progress Rail */}
              {activeOrder.status === 'CANCELLED' ? (
                <div className="p-4 rounded-2xl bg-[#FF716A]/10 border border-[#FF716A]/35 text-sm text-[#FFC7C4]">
                  This order was cancelled. {activeOrder.cancelReason ? `Reason: ${activeOrder.cancelReason}` : ''}
                </div>
              ) : (
                <div className="py-2">
                  <div className="relative">
                    {/* Connecting rail */}
                    <div className="hidden sm:block absolute top-4 left-6 right-6 h-0.5 bg-[#1E2849]">
                      <div
                        className="h-full bg-gradient-to-r from-[#7C5CFF] via-[#B49FFF] to-[#FF716A] transition-all duration-700"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative">
                      {STEPS.map((step, idx) => {
                        const completed = currentStepIndex > idx || (idx === STEPS.length - 1 && currentStepIndex === idx);
                        const isCurrent = currentStepIndex === idx && idx < STEPS.length - 1;
                        return (
                          <div key={step.key} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs font-semibold transition-all shrink-0 ${
                                completed
                                  ? 'bg-[#7C5CFF] border-[#B49FFF] text-white shadow-[0_0_16px_rgba(124,92,255,0.5)]'
                                  : isCurrent
                                    ? 'bg-[#121A35] border-[#FF938D] text-[#FF938D] shadow-[0_0_20px_rgba(255,113,106,0.45)] animate-pulse'
                                    : 'bg-[#060913] border-[#243059] text-[#7683A6]'
                              }`}
                            >
                              {completed ? <Check className="w-4 h-4" /> : idx + 1}
                            </div>
                            <span
                              className={`text-xs font-medium ${
                                completed || isCurrent ? 'text-[#F5F7FF]' : 'text-[#7683A6]'
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Items Receipt & Timeline Log */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#1E2849]">
                <div className="rounded-2xl bg-[#060913]/75 border border-[#1E2849] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FF]">
                    <Receipt className="w-4 h-4 text-[#B49FFF]" />
                    <span>Order receipt</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {activeOrder.items.map((item, i) => (
                      <div key={i} className="flex justify-between gap-2 pb-2 border-b border-[#1A2242]">
                        <span className="text-[#DCE2F5]">
                          {item.quantity}x {item.dishName}
                        </span>
                        <span className="font-mono text-[#F5F7FF] tabular-nums">₹{item.lineTotal}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-[#A6B2D1] pt-1">
                      <span>Subtotal</span>
                      <span className="tabular-nums">₹{activeOrder.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-[#A6B2D1]">
                      <span>Delivery + Taxes</span>
                      <span className="tabular-nums">₹{activeOrder.deliveryFee + activeOrder.taxes}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-[#F5F7FF] pt-2.5 border-t border-[#1E2849]">
                      <span>Total paid</span>
                      <span className="font-mono tabular-nums">₹{activeOrder.total}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#060913]/75 border border-[#1E2849] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FF]">
                    <Clock className="w-4 h-4 text-[#FF938D]" />
                    <span>Status timeline (simulated)</span>
                  </div>
                  <div className="space-y-3 text-xs max-h-56 overflow-y-auto pr-1">
                    {activeOrder.statusHistory.map((h, i) => (
                      <div key={i} className="pb-2.5 border-b border-[#1A2242] last:border-b-0 last:pb-0">
                        <div className="flex justify-between gap-2 mb-0.5">
                          <span className="font-semibold text-[#D5C9FF]">{h.status.replace(/_/g, ' ')}</span>
                          <span className="font-mono text-[#7683A6] tabular-nums">{h.timestamp}</span>
                        </div>
                        <p className="text-[#A6B2D1] leading-relaxed">{h.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
