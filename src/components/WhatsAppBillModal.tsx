import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, MessageCircle, Printer, X } from 'lucide-react';
import type { DeliveryOrder, StoreSettings } from '../types/pos';
import {
  buildWhatsAppUrl,
  formatINR,
  formatWhatsAppInvoiceMessage,
  formatWhatsAppStatusUpdate,
} from '../utils/billing';

interface WhatsAppBillModalProps {
  order: DeliveryOrder | null;
  settings: StoreSettings;
  defaultAudience?: 'kitchen' | 'customer';
  onClose: () => void;
  onMarkWhatsAppSent?: (orderId: string) => void;
}

export function WhatsAppBillModal({
  order,
  settings,
  defaultAudience = 'kitchen',
  onClose,
  onMarkWhatsAppSent,
}: WhatsAppBillModalProps) {
  const [audience, setAudience] = useState<'kitchen' | 'customer'>(defaultAudience);
  const [messageMode, setMessageMode] = useState<'invoice' | 'status'>('invoice');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setAudience(defaultAudience);
    setMessageMode('invoice');
    setCopied(false);
  }, [order?.id, defaultAudience]);

  if (!order) return null;

  const messageText =
    messageMode === 'invoice'
      ? formatWhatsAppInvoiceMessage(order, settings)
      : formatWhatsAppStatusUpdate(order, settings);

  const targetPhone =
    audience === 'kitchen' ? settings.whatsappNumber : order.customer.phone;

  const waUrl = buildWhatsAppUrl(targetPhone, messageText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-bill-modal-title"
          initial={{ opacity: 0, scale: 0.94, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 14 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="my-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#84CC16]/35 bg-[#101215] shadow-[0_28px_80px_rgba(0,0,0,0.88)]"
        >
          {/* Modal Top Bar */}
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <p className="font-mono text-xs font-bold text-[#A3E635]">
                Order Confirmed · {order.billNumber} · {order.kotNumber}
              </p>
              <h2 id="wa-bill-modal-title" className="mt-0.5 font-display text-xl font-extrabold text-white">
                Petpooja Delivery Bill &amp; WhatsApp Dispatch
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close delivery bill modal"
              className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10 max-h-[82vh] overflow-y-auto">
            {/* Left: Genuine 80mm Thermal Receipt + KOT Preview */}
            <div className="lg:col-span-6 p-6 bg-[#090A0C]">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-zinc-300">Thermal Tax Invoice &amp; KOT</p>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#14171B] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#84CC16]/60 hover:text-white transition-colors cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Thermal Bill</span>
                </button>
              </div>

              <div
                id="thermal-receipt-printable"
                className="mx-auto max-w-sm rounded-xl bg-[#FAF8F2] p-5 font-mono text-[11px] leading-relaxed text-slate-900 shadow-lg"
              >
                <div className="text-center border-b border-dashed border-slate-400 pb-3">
                  <img
                    src="/assets/aistudio/Glossy_Fish_Bar_Seafood_Emblem_9fdbedc9.png"
                    alt="Fish Bar Receipt Emblem"
                    referrerPolicy="no-referrer"
                    className="mx-auto h-12 w-12 object-contain"
                  />
                  <p className="mt-1 text-sm font-extrabold tracking-tight uppercase">
                    {settings.restaurantName}
                  </p>
                  <p className="text-[10px] text-slate-600">{settings.storeAddress}</p>
                  <p className="text-[10px] text-slate-600">
                    GSTIN: {settings.gstin} · FSSAI: {settings.fssai}
                  </p>
                </div>

                <div className="border-b border-dashed border-slate-400 py-2.5 space-y-0.5">
                  <div className="flex justify-between font-bold">
                    <span>BILL: {order.billNumber}</span>
                    <span>{order.kotNumber}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-700">
                    <span>{formattedDate}</span>
                    <span>
                      {(order.serviceType ?? 'Delivery').toUpperCase()}
                      {order.tableCode ? ` · ${order.tableCode}` : ''}
                    </span>
                  </div>
                  <p className="pt-1 font-bold">Guest: {order.customer.name}</p>
                  {order.customer.phone && <p className="text-[10px]">Ph: {order.customer.phone}</p>}
                  {(order.serviceType ?? 'Delivery') === 'Delivery' && (
                    <p className="text-[10px]">Addr: {order.customer.address}</p>
                  )}
                  {order.captainName && (
                    <p className="text-[10px]">Captain: {order.captainName}</p>
                  )}
                  {order.customer.riderName && (
                    <p className="text-[10px]">Rider: {order.customer.riderName}</p>
                  )}
                </div>

                <table className="w-full border-b border-dashed border-slate-400 py-2 text-[11px] tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-300 text-left text-[10px]">
                      <th className="py-1 font-bold">Item</th>
                      <th className="py-1 text-center font-bold">Qty</th>
                      <th className="py-1 text-right font-bold">Amt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.key} className="align-top">
                        <td className="py-1 pr-2">
                          <span className="font-semibold">{item.name}</span>
                          <span className="block text-[9px] text-slate-600">
                            {item.shortcode} · {item.portion} · {item.spice}
                          </span>
                        </td>
                        <td className="py-1 text-center">{item.quantity}</td>
                        <td className="py-1 text-right font-semibold">
                          {formatINR(item.unitPrice * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="space-y-1 border-b border-dashed border-slate-400 py-2.5 tabular-nums">
                  <div className="flex justify-between">
                    <span>Sub Total</span>
                    <span>{formatINR(order.bill.subtotal)}</span>
                  </div>
                  {order.bill.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount {order.promoCode ? `(${order.promoCode})` : ''}</span>
                      <span>-{formatINR(order.bill.discountAmount)}</span>
                    </div>
                  )}
                  {order.bill.serviceCharge > 0 && (
                    <div className="flex justify-between">
                      <span>Service Charge (5%)</span>
                      <span>{formatINR(order.bill.serviceCharge)}</span>
                    </div>
                  )}
                  {order.bill.packagingFee > 0 && (
                    <div className="flex justify-between">
                      <span>Packaging</span>
                      <span>{formatINR(order.bill.packagingFee)}</span>
                    </div>
                  )}
                  {(order.serviceType ?? 'Delivery') === 'Delivery' && (
                    <div className="flex justify-between">
                      <span>Delivery Charge</span>
                      <span>{order.bill.isFreeDelivery ? 'FREE' : formatINR(order.bill.deliveryFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[10px] text-slate-700">
                    <span>CGST @ 2.5%</span>
                    <span>{formatINR(order.bill.cgstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-700">
                    <span>SGST @ 2.5%</span>
                    <span>{formatINR(order.bill.sgstAmount)}</span>
                  </div>
                  {order.bill.roundOff !== 0 && (
                    <div className="flex justify-between text-[10px] text-slate-700">
                      <span>Round Off</span>
                      <span>
                        {order.bill.roundOff > 0 ? '+' : ''}
                        {order.bill.roundOff.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-2.5 text-sm font-extrabold tabular-nums">
                  <span>GRAND TOTAL</span>
                  <span>{formatINR(order.bill.grandTotal)}</span>
                </div>

                <div className="mt-2.5 border-t border-dashed border-slate-400 pt-2 text-center text-[10px] text-slate-700">
                  <p>
                    Mode: {order.paymentMethod} ({order.paymentStatus})
                  </p>
                  {order.paymentMethod === 'UPI on WhatsApp' && (
                    <p className="font-bold text-slate-900">UPI: {settings.upiId}</p>
                  )}
                  <p className="mt-1">Thank you for ordering fresh from {settings.restaurantName}!</p>
                </div>
              </div>
            </div>

            {/* Right: WhatsApp Message Preview & Direct Send Controls */}
            <div className="lg:col-span-6 flex flex-col justify-between p-6 space-y-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-white/10 bg-[#090A0C] p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setAudience('kitchen')}
                      className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
                        audience === 'kitchen'
                          ? 'bg-[#84CC16] text-[#090A0C]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Send to Fish Bar Kitchen
                    </button>
                    <button
                      type="button"
                      onClick={() => setAudience('customer')}
                      className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
                        audience === 'customer'
                          ? 'bg-[#A3E635] text-[#090A0C]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Send Bill to Customer
                    </button>
                  </div>

                  <div className="inline-flex rounded-xl border border-white/10 bg-[#090A0C] p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setMessageMode('invoice')}
                      className={`rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer ${
                        messageMode === 'invoice'
                          ? 'bg-[#FFB800] text-[#090A0C]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Full GST Bill
                    </button>
                    <button
                      type="button"
                      onClick={() => setMessageMode('status')}
                      className={`rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer ${
                        messageMode === 'status'
                          ? 'bg-[#FF2E93] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Status Ping
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-[#071A15] p-4">
                  <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2 text-xs">
                    <span className="font-bold text-[#A3E635]">
                      WhatsApp Target: +{targetPhone.replace(/\D/g, '')}
                    </span>
                    <span className="text-slate-400">
                      {audience === 'kitchen' ? 'Restaurant Kitchen Desk' : order.customer.name}
                    </span>
                  </div>
                  <pre className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-emerald-50/95">
                    {messageText}
                  </pre>
                </div>
              </div>

              <div className="space-y-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onMarkWhatsAppSent?.(order.id)}
                  className="neon-btn-sheen flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#25D366] to-[#A3E635] px-5 py-3.5 text-sm font-extrabold text-[#090A0C] shadow-[0_0_26px_rgba(37,211,102,0.35)] transition-transform duration-150 hover:scale-[1.01]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>
                    Open in WhatsApp ({audience === 'kitchen' ? 'Kitchen' : order.customer.name})
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                </a>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1A1E24] px-4 py-2.5 text-xs font-bold text-white hover:border-[#84CC16]/60 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-[#A3E635]" />
                        <span>Copied WhatsApp Bill</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#84CC16]" />
                        <span>Copy Bill Message</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-white/10 bg-[#090A0C] px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
