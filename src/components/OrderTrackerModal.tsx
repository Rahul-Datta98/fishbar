import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarClock,
  CheckCircle2,
  History,
  Phone,
  ReceiptText,
  RotateCcw,
  Search,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import type { CartItem, DeliveryOrder } from '../types/pos';
import {
  ORDER_STATUS_FLOW,
  formatINR,
  getCustomerOrderHistory,
  normalizeIndianPhoneLast10,
} from '../utils/billing';

interface OrderTrackerModalProps {
  open: boolean;
  orders: DeliveryOrder[];
  initialPhone?: string | null;
  onClose: () => void;
  onInspectBill: (order: DeliveryOrder) => void;
  onReorderItems?: (items: CartItem[]) => void;
}

type TrackerTab = 'live' | 'history';

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recent order';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getStatusBadgeClasses(status: DeliveryOrder['status']): string {
  switch (status) {
    case 'Delivered':
      return 'border-[#84CC16]/45 bg-[#84CC16]/15 text-[#A3E635]';
    case 'Out for Delivery':
      return 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300';
    case 'Preparing':
      return 'border-amber-400/45 bg-amber-500/15 text-amber-300';
    case 'Cancelled':
      return 'border-rose-500/45 bg-rose-500/15 text-rose-300';
    default:
      return 'border-white/20 bg-white/10 text-zinc-200';
  }
}

export function OrderTrackerModal({
  open,
  orders,
  initialPhone,
  onClose,
  onInspectBill,
  onReorderItems,
}: OrderTrackerModalProps) {
  const [activeTab, setActiveTab] = useState<TrackerTab>('live');
  const [query, setQuery] = useState('');

  // Returning customer phone lookup state for 'View History'
  const [historyPhoneInput, setHistoryPhoneInput] = useState(initialPhone ?? '');
  const [submittedHistoryPhone, setSubmittedHistoryPhone] = useState(
    initialPhone && normalizeIndianPhoneLast10(initialPhone).length === 10 ? initialPhone : ''
  );
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialPhone && !historyPhoneInput) {
      setHistoryPhoneInput(initialPhone);
      if (normalizeIndianPhoneLast10(initialPhone).length === 10) {
        setSubmittedHistoryPhone(initialPhone);
      }
    }
  }, [open, initialPhone, historyPhoneInput]);

  const matchingOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders.slice(0, 5);
    return orders.filter(
      (o) =>
        o.billNumber.toLowerCase().includes(q) ||
        o.kotNumber.toLowerCase().includes(q) ||
        o.customer.phone.replace(/\D/g, '').includes(q.replace(/\D/g, '') || q) ||
        o.customer.name.toLowerCase().includes(q)
    );
  }, [orders, query]);

  const historySummary = useMemo(
    () => getCustomerOrderHistory(orders, submittedHistoryPhone),
    [orders, submittedHistoryPhone]
  );

  // Sample returning customer phones available in order list (for 1-tap lookup)
  const returningCustomerPhones = useMemo(() => {
    const counts = new Map<string, { phone: string; name: string; count: number }>();
    for (const order of orders) {
      const norm = normalizeIndianPhoneLast10(order.customer.phone);
      if (norm.length < 10) continue;
      const existing = counts.get(norm);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(norm, { phone: norm, name: order.customer.name, count: 1 });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [orders]);

  const handleHistoryLookup = (e: FormEvent) => {
    e.preventDefault();
    const digits = normalizeIndianPhoneLast10(historyPhoneInput);
    if (digits.length < 10) {
      setHistoryError('Enter a valid 10-digit WhatsApp mobile number to view your order history.');
      return;
    }
    setHistoryError(null);
    setSubmittedHistoryPhone(digits);
  };

  const handleJumpToHistoryForPhone = (phone: string) => {
    const norm = normalizeIndianPhoneLast10(phone);
    setHistoryPhoneInput(norm);
    setSubmittedHistoryPhone(norm);
    setHistoryError(null);
    setActiveTab('history');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-tracker-title"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#84CC16]/35 bg-[#101215] shadow-[0_24px_70px_rgba(0,0,0,0.88)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <h2 id="order-tracker-title" className="font-display text-xl font-extrabold text-white">
                  Track Delivery &amp; Order History
                </h2>
                <p className="text-xs text-zinc-400">
                  Live order status by Bill/KOT or returning customer history by phone number
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close track bill modal"
                className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Segmented Mode Switch: Live Tracker vs View History */}
            <div className="border-b border-white/10 bg-[#0C0E11] px-6 py-3">
              <div
                role="tablist"
                aria-label="Order Tracker Sections"
                className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#15181C] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'live'}
                  onClick={() => setActiveTab('live')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'live'
                      ? 'bg-[#84CC16] text-[#090A0C] shadow-[0_0_14px_rgba(132,204,22,0.3)]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" />
                  <span>Live Order Tracker</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'history'}
                  onClick={() => setActiveTab('history')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-[#84CC16] text-[#090A0C] shadow-[0_0_14px_rgba(132,204,22,0.3)]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>View History</span>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[72vh] overflow-y-auto">
              {activeTab === 'live' ? (
                <>
                  <div className="relative">
                    <label htmlFor="tracker-search" className="sr-only">
                      Search bill number or WhatsApp phone
                    </label>
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="tracker-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Try FB-2026-1003 or 9820411890..."
                      className="w-full rounded-xl border border-white/15 bg-[#15181C] py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#84CC16] focus:outline-none"
                    />
                  </div>

                  {matchingOrders.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-[#15181C] p-8 text-center">
                      <p className="text-sm font-bold text-white">No matching delivery orders found</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Double-check your Bill number (e.g. FB-2026-1003) or switch to View History.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {matchingOrders.map((order) => {
                        const activeStep = ORDER_STATUS_FLOW.indexOf(order.status);
                        return (
                          <div
                            key={order.id}
                            className="rounded-xl border border-white/10 bg-[#15181C] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-mono text-xs font-bold text-[#84CC16]">
                                  {order.billNumber} · {order.kotNumber}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                                  <span>{order.customer.name}</span>
                                  <span className="font-mono text-xs text-zinc-300">
                                    {order.customer.phone}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToHistoryForPhone(order.customer.phone)}
                                    className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-[#A3E635] hover:border-[#84CC16]/60 hover:bg-[#84CC16]/12 transition-colors cursor-pointer"
                                  >
                                    <History className="h-3 w-3" />
                                    <span>View History</span>
                                  </button>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-mono tabular-nums text-base font-extrabold text-[#A3E635]">
                                  {formatINR(order.bill.grandTotal)}
                                </p>
                                <p className="text-xs font-semibold text-zinc-300">
                                  {order.status} · {order.paymentStatus}
                                </p>
                              </div>
                            </div>

                            {order.status !== 'Cancelled' && (
                              <div className="grid grid-cols-4 gap-2 pt-1">
                                {ORDER_STATUS_FLOW.map((step, idx) => {
                                  const done = idx <= activeStep;
                                  return (
                                    <div key={step}>
                                      <div
                                        className={`h-1.5 rounded-full ${
                                          done
                                            ? 'bg-gradient-to-r from-[#65A30D] to-[#A3E635]'
                                            : 'bg-zinc-800'
                                        }`}
                                      />
                                      <p
                                        className={`mt-1 text-[10px] font-semibold ${
                                          done ? 'text-[#A3E635]' : 'text-zinc-500'
                                        }`}
                                      >
                                        {step}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-zinc-400">
                              <span className="inline-flex items-center gap-1.5">
                                <Truck className="h-3.5 w-3.5 text-[#84CC16]" />
                                <span>
                                  {order.customer.riderName
                                    ? `Rider: ${order.customer.riderName}`
                                    : 'Assigning coastal rider'}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onInspectBill(order);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#84CC16]/45 bg-[#84CC16]/12 px-3 py-1.5 text-xs font-bold text-[#A3E635] hover:bg-[#84CC16]/25 cursor-pointer"
                              >
                                <ReceiptText className="h-3.5 w-3.5" />
                                <span>View GST Bill &amp; WhatsApp</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* ========================================================= */
                /* RETURNING CUSTOMER 'VIEW HISTORY' SECTION (BY PHONE)      */
                /* ========================================================= */
                <div className="space-y-5">
                  <form onSubmit={handleHistoryLookup} noValidate className="space-y-2.5">
                    <label
                      htmlFor="history-phone-input"
                      className="block text-xs font-semibold text-zinc-300"
                    >
                      Returning Customer Phone Lookup
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                        <input
                          id="history-phone-input"
                          type="tel"
                          value={historyPhoneInput}
                          onChange={(e) => {
                            setHistoryPhoneInput(e.target.value);
                            if (historyError) setHistoryError(null);
                          }}
                          placeholder="Enter 10-digit mobile (e.g. 9820411890)"
                          className="w-full rounded-xl border border-white/15 bg-[#15181C] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#84CC16] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="neon-btn-sheen lime-pill-btn shrink-0 rounded-xl px-5 py-2.5 text-xs font-extrabold text-[#090A0C] cursor-pointer"
                      >
                        Find My Orders
                      </button>
                    </div>

                    {historyError && (
                      <p role="alert" className="text-xs font-medium text-rose-400">
                        {historyError}
                      </p>
                    )}

                    {returningCustomerPhones.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-zinc-400">
                        <span>Quick demo lookup:</span>
                        {returningCustomerPhones.map((entry) => (
                          <button
                            key={entry.phone}
                            type="button"
                            onClick={() => handleJumpToHistoryForPhone(entry.phone)}
                            className={`rounded-full border px-2.5 py-0.5 font-mono transition-colors cursor-pointer ${
                              submittedHistoryPhone === entry.phone
                                ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#A3E635]'
                                : 'border-white/12 bg-[#15181C] text-zinc-300 hover:border-white/30 hover:text-white'
                            }`}
                          >
                            {entry.phone} ({entry.count})
                          </button>
                        ))}
                      </div>
                    )}
                  </form>

                  {!submittedHistoryPhone ? (
                    <div className="rounded-xl border border-dashed border-white/15 bg-[#15181C]/70 p-8 text-center">
                      <History className="mx-auto h-8 w-8 text-[#84CC16]/80" />
                      <p className="mt-3 text-sm font-bold text-white">
                        See all your previous Fish Bar orders
                      </p>
                      <p className="mt-1 text-xs text-zinc-400 max-w-sm mx-auto">
                        Enter the WhatsApp mobile number you ordered with to view past GST bills,
                        check lifetime orders, or reorder your favorite coastal catch in one tap.
                      </p>
                    </div>
                  ) : historySummary.orders.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-[#15181C] p-8 text-center">
                      <p className="text-sm font-bold text-white">
                        No previous orders found for {historySummary.normalizedPhone}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Check the 10-digit WhatsApp number or place your first fresh seafood order!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Returning Customer Summary Card */}
                      <div className="rounded-xl border border-[#84CC16]/40 bg-gradient-to-br from-[#141A12] to-[#121518] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A3E635]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Returning Coastal Guest</span>
                            </p>
                            <h3 className="mt-1 font-display text-lg font-extrabold text-white">
                              {historySummary.customerName}
                            </h3>
                            <p className="font-mono text-xs text-zinc-400">
                              +91 {historySummary.normalizedPhone}
                            </p>
                          </div>

                          <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="rounded-lg border border-white/10 bg-black/35 px-3 py-2">
                              <p className="font-mono tabular-nums text-sm font-extrabold text-white">
                                {historySummary.orders.length}
                              </p>
                              <p className="text-[10px] text-zinc-400">Orders</p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/35 px-3 py-2">
                              <p className="font-mono tabular-nums text-sm font-extrabold text-[#A3E635]">
                                {formatINR(historySummary.totalSpent)}
                              </p>
                              <p className="text-[10px] text-zinc-400">Total Spent</p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/35 px-3 py-2">
                              <p className="font-mono tabular-nums text-sm font-extrabold text-white">
                                {historySummary.deliveredCount}
                              </p>
                              <p className="text-[10px] text-zinc-400">Delivered</p>
                            </div>
                          </div>
                        </div>

                        {historySummary.favoriteDish && (
                          <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5 text-xs text-zinc-300">
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                            <span>
                              Most ordered catch:{' '}
                              <strong className="text-white">{historySummary.favoriteDish}</strong>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Chronological Order History List */}
                      <div className="space-y-3">
                        {historySummary.orders.map((order) => (
                          <div
                            key={order.id}
                            className="rounded-xl border border-white/10 bg-[#15181C] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-[#84CC16]">
                                    {order.billNumber}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClasses(order.status)}`}
                                  >
                                    {order.status}
                                  </span>
                                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                                    {order.serviceType ?? 'Delivery'}
                                  </span>
                                </div>
                                <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                                  <CalendarClock className="h-3.5 w-3.5 text-zinc-500" />
                                  <span>{formatOrderDate(order.createdAt)}</span>
                                  <span>·</span>
                                  <span>
                                    {order.paymentMethod} ({order.paymentStatus})
                                  </span>
                                </p>
                              </div>

                              <p className="font-mono tabular-nums text-base font-extrabold text-[#A3E635]">
                                {formatINR(order.bill.grandTotal)}
                              </p>
                            </div>

                            {/* Itemized Dishes from Past Order */}
                            <ul className="space-y-1 rounded-lg border border-white/[0.06] bg-[#0D1013] px-3 py-2 text-xs text-zinc-300">
                              {order.items.map((item) => (
                                <li
                                  key={item.key}
                                  className="flex items-center justify-between gap-2"
                                >
                                  <span className="truncate">
                                    <span className="font-mono font-bold text-[#A3E635]">
                                      {item.quantity}x
                                    </span>{' '}
                                    {item.name}{' '}
                                    <span className="text-zinc-500">
                                      ({item.portion} · {item.spice})
                                    </span>
                                  </span>
                                  <span className="font-mono tabular-nums text-zinc-400 shrink-0">
                                    {formatINR(item.unitPrice * item.quantity)}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {/* Reorder & Invoice Actions */}
                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                              {onReorderItems && order.items.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onReorderItems(order.items);
                                    onClose();
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#84CC16] px-3 py-1.5 text-xs font-extrabold text-[#090A0C] hover:bg-[#A3E635] transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Reorder to Bag</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onInspectBill(order);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#84CC16]/45 bg-[#84CC16]/12 px-3 py-1.5 text-xs font-bold text-[#A3E635] hover:bg-[#84CC16]/25 transition-colors cursor-pointer"
                              >
                                <ReceiptText className="h-3.5 w-3.5" />
                                <span>View GST Bill</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
