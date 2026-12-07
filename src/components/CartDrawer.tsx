import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  DeliveryCustomer,
  PaymentMethod,
  StoreSettings,
} from '../types/pos';
import {
  calculateOrderTotals,
  evaluatePromoCode,
  formatINR,
  validateDeliveryDetails,
} from '../utils/billing';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  settings: StoreSettings;
  initialPhone?: string | null;
  autoPromoCode?: string | null;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onPlaceOrder: (payload: {
    customer: DeliveryCustomer;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    discountPercent: number;
  }) => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = [
  'UPI on WhatsApp',
  'Cash on Delivery',
  'Card on Delivery',
];

export function CartDrawer({
  open,
  onClose,
  cart,
  settings,
  initialPhone,
  autoPromoCode,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
}: CartDrawerProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(initialPhone ?? '');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI on WhatsApp');
  const [promoInput, setPromoInput] = useState(autoPromoCode ?? '');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | undefined>(
    autoPromoCode ?? undefined
  );
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof DeliveryCustomer, string>>>({});

  useEffect(() => {
    if (initialPhone && !phone) {
      setPhone(initialPhone);
    }
  }, [initialPhone, phone]);

  useEffect(() => {
    if (autoPromoCode && !appliedPromoCode) {
      setPromoInput(autoPromoCode);
      setAppliedPromoCode(autoPromoCode);
      setPromoFeedback({ ok: true, text: `${autoPromoCode} applied (20% off)!` });
    }
  }, [autoPromoCode, appliedPromoCode]);

  const rawSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const activePromo = appliedPromoCode
    ? evaluatePromoCode(appliedPromoCode, rawSubtotal)
    : { valid: false, percent: 0, message: '' };

  const bill = calculateOrderTotals(cart, settings, {
    discountPercent: activePromo.valid ? activePromo.percent : 0,
  });

  const amountToFreeDelivery = Math.max(
    0,
    settings.freeDeliveryAbove - (bill.subtotal - bill.discountAmount)
  );
  const freeDeliveryProgress = Math.min(
    100,
    settings.freeDeliveryAbove > 0
      ? ((bill.subtotal - bill.discountAmount) / settings.freeDeliveryAbove) * 100
      : 100
  );

  const handleApplyPromo = () => {
    const result = evaluatePromoCode(promoInput, rawSubtotal);
    if (result.valid && result.normalizedCode) {
      setAppliedPromoCode(result.normalizedCode);
      setPromoFeedback({ ok: true, text: result.message });
    } else {
      setAppliedPromoCode(undefined);
      setPromoFeedback({ ok: false, text: result.message || 'Enter NEON10, FRESH15, or FISH20.' });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const customer: DeliveryCustomer = {
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      landmark: landmark.trim() || undefined,
      instructions: instructions.trim() || undefined,
    };

    const validation = validateDeliveryDetails(customer);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    onPlaceOrder({
      customer,
      paymentMethod,
      promoCode: activePromo.valid ? appliedPromoCode : undefined,
      discountPercent: activePromo.valid ? activePromo.percent : 0,
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/78 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-heading"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-[#84CC16]/25 bg-[#0C0E11] shadow-[-24px_0_70px_rgba(0,0,0,0.9)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <h2 id="cart-drawer-heading" className="font-display text-xl font-extrabold text-white">
                  WhatsApp Delivery Bag
                </h2>
                <p className="text-xs text-zinc-400">
                  1-hour fresh fish delivery · Instant Petpooja GST bill
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close order bag"
                className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#84CC16]/35 bg-[#84CC16]/12 text-[#A3E635]">
                  <ShoppingBag className="h-8 w-8" />
                </div>
                <p className="mt-4 font-script text-4xl text-white">
                  Your seafood bag is empty
                </p>
                <p className="mt-2 max-w-xs text-xs sm:text-sm text-zinc-400">
                  Pick from our delicacies carousel or fresh fish menu to generate an instant
                  WhatsApp delivery bill.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="lime-pill-btn mt-6 rounded-full px-7 py-2.5 text-sm font-bold text-[#090A0C] transition-transform hover:scale-[1.03] cursor-pointer"
                >
                  Browse Fresh Fish
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  {/* Free Delivery Meter */}
                  <div className="rounded-xl border border-white/10 bg-[#13161A] p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-zinc-200">
                        <Truck className="h-4 w-4 text-[#84CC16]" />
                        {bill.isFreeDelivery
                          ? 'Free 1-hour coastal delivery unlocked!'
                          : `Add ${formatINR(amountToFreeDelivery)} more for free delivery`}
                      </span>
                      <span className="font-mono tabular-nums text-[#A3E635]">
                        {Math.round(freeDeliveryProgress)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#65A30D] to-[#A3E635] transition-all duration-300"
                        style={{ width: `${freeDeliveryProgress}%` }}
                      />
                    </div>
                  </div>

                  {/* Cart Items */}
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#13161A] p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs text-zinc-400">
                            <span className="font-mono text-[#84CC16]">{item.shortcode}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.portion}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.spice}</span>
                          </div>
                          <p className="mt-0.5 truncate text-sm font-bold text-white">{item.name}</p>
                          {item.note && (
                            <p className="mt-0.5 text-xs text-amber-300/90">Note: {item.note}</p>
                          )}
                          <p className="mt-1 font-mono tabular-nums text-xs font-semibold text-[#A3E635]">
                            {formatINR(item.unitPrice)} × {item.quantity} ={' '}
                            {formatINR(item.unitPrice * item.quantity)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="inline-flex items-center rounded-full border border-white/15 bg-[#0A0C0E]">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, -1)}
                              aria-label={`Decrease quantity of ${item.name} in bag`}
                              className="flex h-8 w-8 items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-6 text-center font-mono tabular-nums text-xs font-bold text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, 1)}
                              aria-label={`Increase quantity of ${item.name} in bag`}
                              className="flex h-8 w-8 items-center justify-center text-[#A3E635] hover:text-white cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label={`Remove ${item.name} from bag`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code Bar */}
                  <div className="rounded-xl border border-white/10 bg-[#13161A] p-4">
                    <label htmlFor="promo-code-input" className="block text-xs font-semibold text-zinc-300">
                      Promo Code (Try FISH20, NEON10, or FRESH15)
                    </label>
                    <div className="mt-2 flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                        <input
                          id="promo-code-input"
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="Enter FISH20"
                          className="w-full rounded-lg border border-white/15 bg-[#0A0C0E] py-2 pl-9 pr-3 font-mono text-sm uppercase text-white placeholder:normal-case placeholder:text-zinc-500 focus:border-[#84CC16] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="rounded-lg border border-[#84CC16]/60 bg-[#84CC16]/12 px-4 py-2 text-xs font-bold text-[#A3E635] hover:bg-[#84CC16]/25 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoFeedback && (
                      <p
                        className={`mt-2 inline-flex items-center gap-1.5 text-xs font-medium ${
                          promoFeedback.ok ? 'text-[#A3E635]' : 'text-amber-400'
                        }`}
                      >
                        {promoFeedback.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
                        <span>{promoFeedback.text}</span>
                      </p>
                    )}
                  </div>

                  {/* Delivery Customer Details */}
                  <div className="space-y-3.5 border-t border-white/10 pt-5">
                    <h3 className="font-display text-base font-bold text-white">
                      Delivery Details (WhatsApp Billing)
                    </h3>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="cust-name" className="block text-xs font-semibold text-zinc-300">
                          Full Name *
                        </label>
                        <input
                          id="cust-name"
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                          }}
                          placeholder="e.g. Rohan Mehta"
                          className={`mt-1.5 w-full rounded-xl border bg-[#13161A] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none ${
                            errors.name
                              ? 'border-rose-500 focus:border-rose-400'
                              : 'border-white/15 focus:border-[#84CC16]'
                          }`}
                        />
                        {errors.name && (
                          <p role="alert" className="mt-1 text-xs text-rose-400">
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="cust-phone" className="block text-xs font-semibold text-zinc-300">
                          WhatsApp Mobile *
                        </label>
                        <input
                          id="cust-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          placeholder="10-digit WhatsApp number"
                          className={`mt-1.5 w-full rounded-xl border bg-[#13161A] px-3.5 py-2.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-zinc-500 focus:outline-none ${
                            errors.phone
                              ? 'border-rose-500 focus:border-rose-400'
                              : 'border-white/15 focus:border-[#84CC16]'
                          }`}
                        />
                        {errors.phone && (
                          <p role="alert" className="mt-1 text-xs text-rose-400">
                            {errors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="cust-address" className="block text-xs font-semibold text-zinc-300">
                        Complete Delivery Address *
                      </label>
                      <textarea
                        id="cust-address"
                        rows={2}
                        value={address}
                        onChange={(e) => {
                          setAddress(e.target.value);
                          if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                        }}
                        placeholder="Flat / Floor, Building Name, Road & Locality"
                        className={`mt-1.5 w-full rounded-xl border bg-[#13161A] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none ${
                          errors.address
                            ? 'border-rose-500 focus:border-rose-400'
                            : 'border-white/15 focus:border-[#84CC16]'
                        }`}
                      />
                      {errors.address && (
                        <p role="alert" className="mt-1 text-xs text-rose-400">
                          {errors.address}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="cust-landmark" className="block text-xs font-semibold text-zinc-300">
                          Landmark (optional)
                        </label>
                        <input
                          id="cust-landmark"
                          type="text"
                          value={landmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          placeholder="Near Pali Hill circle"
                          className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#13161A] px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#84CC16] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="cust-instructions" className="block text-xs font-semibold text-zinc-300">
                          Delivery Note (optional)
                        </label>
                        <input
                          id="cust-instructions"
                          type="text"
                          value={instructions}
                          onChange={(e) => setInstructions(e.target.value)}
                          placeholder="Call on WhatsApp at gate"
                          className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#13161A] px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#84CC16] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-300">Payment Mode</p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {PAYMENT_OPTIONS.map((method) => {
                          const active = paymentMethod === method;
                          return (
                            <button
                              key={method}
                              type="button"
                              onClick={() => setPaymentMethod(method)}
                              className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#A3E635]'
                                  : 'border-white/10 bg-[#13161A] text-zinc-300 hover:border-white/25'
                              }`}
                            >
                              {method}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Live Petpooja Tax Bill Breakdown */}
                  <div className="rounded-xl border border-white/10 bg-[#13161A] p-4 space-y-2 text-xs">
                    <p className="font-display text-sm font-bold text-white">Delivery Tax Bill Summary</p>
                    <div className="flex justify-between text-zinc-300">
                      <span>Item Subtotal ({bill.itemCount} items)</span>
                      <span className="font-mono tabular-nums">{formatINR(bill.subtotal)}</span>
                    </div>
                    {bill.discountAmount > 0 && (
                      <div className="flex justify-between text-[#A3E635]">
                        <span>Promo Discount ({appliedPromoCode})</span>
                        <span className="font-mono tabular-nums">-{formatINR(bill.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-zinc-300">
                      <span>Thermal Leak-Proof Packaging</span>
                      <span className="font-mono tabular-nums">{formatINR(bill.packagingFee)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-300">
                      <span>1-Hour Coastal Delivery</span>
                      <span className="font-mono tabular-nums">
                        {bill.isFreeDelivery ? (
                          <span className="text-[#A3E635] font-bold">FREE</span>
                        ) : (
                          formatINR(bill.deliveryFee)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>CGST (2.5%) + SGST (2.5%)</span>
                      <span className="font-mono tabular-nums">{formatINR(bill.totalTax)}</span>
                    </div>
                    {bill.roundOff !== 0 && (
                      <div className="flex justify-between text-zinc-400">
                        <span>Round Off</span>
                        <span className="font-mono tabular-nums">
                          {bill.roundOff > 0 ? '+' : ''}
                          {bill.roundOff.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-extrabold text-white">
                      <span>Grand Total Payable</span>
                      <span className="font-mono tabular-nums text-base text-[#A3E635]">
                        {formatINR(bill.grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sticky Checkout Action Footer */}
                <div className="border-t border-white/10 bg-[#090A0C] px-6 py-4">
                  <button
                    type="submit"
                    className="neon-btn-sheen lime-pill-btn flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-extrabold text-[#090A0C] transition-transform duration-150 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>Place Order &amp; Send on WhatsApp — {formatINR(bill.grandTotal)}</span>
                  </button>
                </div>
              </form>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
