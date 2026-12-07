import type {
  BillBreakdown,
  CartItem,
  DeliveryCustomer,
  DeliveryOrder,
  OrderStatus,
  ServiceType,
  StoreSettings,
} from '../types/pos';

export const PROMO_CODES: Record<string, { percent: number; minSubtotal: number; label: string }> = {
  NEON10: { percent: 10, minSubtotal: 500, label: '10% off orders ₹500+' },
  FRESH15: { percent: 15, minSubtotal: 1200, label: '15% off orders ₹1,200+' },
  CATCH20: { percent: 20, minSubtotal: 2000, label: '20% off seafood feasts ₹2,000+' },
  FISH20: { percent: 20, minSubtotal: 0, label: '20% off store phone request' },
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  restaurantName: 'Fish Bar',
  tagline: 'Fresh Catch • Neon Coastal Kitchen',
  whatsappNumber: '919820451190',
  upiId: 'fishbar.coastal@okaxis',
  gstin: '27AABCF9142K1Z8',
  fssai: '11524089001428',
  storeAddress: 'Pier 14, Carter Road Promenade, Bandra West, Mumbai 400050',
  deliveryFee: 49,
  freeDeliveryAbove: 999,
  packagingPerOrder: 35,
  gstRatePercent: 5,
};

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function evaluatePromoCode(
  code: string | undefined,
  subtotal: number
): { valid: boolean; percent: number; normalizedCode?: string; message: string } {
  const cleaned = (code ?? '').trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, percent: 0, message: '' };
  }
  const promo = PROMO_CODES[cleaned];
  if (!promo) {
    return {
      valid: false,
      percent: 0,
      message: 'Unknown promo code. Try NEON10 or FRESH15.',
    };
  }
  if (subtotal < promo.minSubtotal) {
    return {
      valid: false,
      percent: 0,
      message: `Add ${formatINR(promo.minSubtotal - subtotal)} more to unlock ${cleaned}.`,
    };
  }
  return {
    valid: true,
    percent: promo.percent,
    normalizedCode: cleaned,
    message: `${cleaned} applied (${promo.percent}% off)!`,
  };
}

export interface CalculateBillOptions {
  serviceType?: ServiceType;
  discountPercent?: number;
  flatDiscount?: number;
  waiveDeliveryFee?: boolean;
  customDeliveryFee?: number;
  customPackagingFee?: number;
  serviceChargePercent?: number;
}

export function calculateOrderTotals(
  items: CartItem[],
  settings: StoreSettings = DEFAULT_STORE_SETTINGS,
  options: CalculateBillOptions = {}
): BillBreakdown {
  const serviceType: ServiceType = options.serviceType ?? 'Delivery';
  const itemCount = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const subtotal = round2(
    items.reduce((sum, item) => sum + item.unitPrice * Math.max(0, item.quantity), 0)
  );

  if (itemCount === 0 || subtotal <= 0) {
    return {
      itemCount: 0,
      subtotal: 0,
      discountPercent: 0,
      discountAmount: 0,
      packagingFee: 0,
      deliveryFee: 0,
      serviceCharge: 0,
      isFreeDelivery: serviceType !== 'Delivery',
      taxableAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      totalTax: 0,
      rawTotal: 0,
      roundOff: 0,
      grandTotal: 0,
    };
  }

  const discountPercent = Math.min(50, Math.max(0, options.discountPercent ?? 0));
  const percentDiscount = round2((subtotal * discountPercent) / 100);
  const flatDiscount = Math.max(0, options.flatDiscount ?? 0);
  const discountAmount = round2(Math.min(subtotal, percentDiscount + flatDiscount));

  const discountedSubtotal = round2(Math.max(0, subtotal - discountAmount));

  // Dine-In has no packaging or delivery charge; Takeaway has packaging only; Delivery has both
  const packagingFee =
    serviceType === 'Dine-In'
      ? 0
      : round2(
          options.customPackagingFee !== undefined
            ? Math.max(0, options.customPackagingFee)
            : settings.packagingPerOrder
        );

  const isFreeDelivery =
    serviceType !== 'Delivery' ||
    Boolean(options.waiveDeliveryFee) ||
    discountedSubtotal >= settings.freeDeliveryAbove;

  const deliveryFee = isFreeDelivery
    ? 0
    : round2(
        options.customDeliveryFee !== undefined
          ? Math.max(0, options.customDeliveryFee)
          : settings.deliveryFee
      );

  const serviceChargePercent =
    serviceType === 'Dine-In' ? Math.min(15, Math.max(0, options.serviceChargePercent ?? 5)) : 0;
  const serviceCharge = round2((discountedSubtotal * serviceChargePercent) / 100);

  // Indian restaurant GST (5% = 2.5% CGST + 2.5% SGST) applies to food + packaging + service charge
  const taxableAmount = round2(discountedSubtotal + packagingFee + serviceCharge);
  const halfRate = settings.gstRatePercent / 2 / 100;
  const cgstAmount = round2(taxableAmount * halfRate);
  const sgstAmount = round2(taxableAmount * halfRate);
  const totalTax = round2(cgstAmount + sgstAmount);

  const rawTotal = round2(taxableAmount + totalTax + deliveryFee);
  const grandTotal = Math.round(rawTotal);
  const roundOff = round2(grandTotal - rawTotal);

  return {
    itemCount,
    subtotal,
    discountPercent,
    discountAmount,
    packagingFee,
    deliveryFee,
    serviceCharge,
    isFreeDelivery,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    totalTax,
    rawTotal,
    roundOff,
    grandTotal,
  };
}

export interface DeliveryValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof DeliveryCustomer, string>>;
}

export function sanitizePhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function validateDeliveryDetails(customer: DeliveryCustomer): DeliveryValidationResult {
  const errors: Partial<Record<keyof DeliveryCustomer, string>> = {};
  const trimmedName = customer.name.trim();
  const phoneDigits = customer.phone.replace(/\D/g, '');
  const trimmedAddress = customer.address.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Enter the customer full name (at least 2 characters).';
  }

  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = 'Enter a valid 10-digit WhatsApp mobile number.';
  }

  if (trimmedAddress.length < 8) {
    errors.address = 'Enter complete delivery address with flat/building & street.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanDigits = sanitizePhoneDigits(phone);
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsAppInvoiceMessage(
  order: DeliveryOrder,
  settings: StoreSettings = DEFAULT_STORE_SETTINGS
): string {
  const divider = '━━━━━━━━━━━━━━━━━━━━';
  const itemLines = order.items.map((item, idx) => {
    const portionSuffix = item.portion === 'Jumbo' ? ' [Jumbo]' : '';
    const lineTotal = round2(item.unitPrice * item.quantity);
    const noteLine = item.note ? `\n   Note: ${item.note}` : '';
    return `${idx + 1}. ${item.name}${portionSuffix} (${item.spice}) x${item.quantity} = ${formatINR(lineTotal)}${noteLine}`;
  });

  const serviceType: ServiceType = order.serviceType ?? 'Delivery';
  const serviceHeader =
    serviceType === 'Dine-In'
      ? `DINE-IN BILL${order.tableCode ? ` (TABLE ${order.tableCode})` : ''}`
      : serviceType === 'Takeaway'
        ? 'TAKEAWAY COUNTER BILL'
        : 'FRESH SEAFOOD DELIVERY BILL';

  const billLines = [
    `Subtotal: ${formatINR(order.bill.subtotal)}`,
    order.bill.discountAmount > 0
      ? `Discount${order.promoCode ? ` (${order.promoCode})` : ''}: -${formatINR(order.bill.discountAmount)}`
      : null,
    order.bill.serviceCharge > 0 ? `Service Charge: ${formatINR(order.bill.serviceCharge)}` : null,
    order.bill.packagingFee > 0 ? `Packaging: ${formatINR(order.bill.packagingFee)}` : null,
    serviceType === 'Delivery'
      ? `Delivery: ${order.bill.isFreeDelivery ? 'FREE' : formatINR(order.bill.deliveryFee)}`
      : null,
    `CGST (2.5%): ${formatINR(order.bill.cgstAmount)}`,
    `SGST (2.5%): ${formatINR(order.bill.sgstAmount)}`,
    order.bill.roundOff !== 0
      ? `Round Off: ${order.bill.roundOff > 0 ? '+' : ''}${order.bill.roundOff.toFixed(2)}`
      : null,
  ].filter(Boolean);

  const upiBlock =
    order.paymentMethod === 'UPI on WhatsApp'
      ? `\nUPI ID: ${settings.upiId}\n(Reply with payment screenshot to confirm fast settlement)`
      : '';

  return [
    `*${settings.restaurantName.toUpperCase()} — ${serviceHeader}*`,
    divider,
    `Bill No: *${order.billNumber}*  |  *${order.kotNumber}*`,
    `Mode: ${serviceType}${order.tableCode ? ` (${order.tableCode})` : ''}  |  Payment: ${order.paymentMethod} (${order.paymentStatus})`,
    divider,
    `*Guest:* ${order.customer.name}`,
    order.customer.phone ? `*Phone:* ${order.customer.phone}` : null,
    serviceType === 'Delivery'
      ? `*Address:* ${order.customer.address}${order.customer.landmark ? `, Near ${order.customer.landmark}` : ''}`
      : order.captainName
        ? `*Captain:* ${order.captainName}`
        : null,
    order.customer.instructions ? `*Instructions:* ${order.customer.instructions}` : null,
    divider,
    `*ITEMS (${order.bill.itemCount}):*`,
    ...itemLines,
    divider,
    ...billLines,
    `*GRAND TOTAL: ${formatINR(order.bill.grandTotal)}*`,
    divider,
    `GSTIN: ${settings.gstin} | FSSAI: ${settings.fssai}`,
    upiBlock || null,
    `Thank you for dining fresh with ${settings.restaurantName}!`,
  ]
    .filter((line): line is string => Boolean(line))
    .join('\n');
}

export function formatWhatsAppStatusUpdate(
  order: DeliveryOrder,
  settings: StoreSettings = DEFAULT_STORE_SETTINGS
): string {
  const statusMessages: Record<OrderStatus, string> = {
    Incoming: `We received your fresh seafood order *${order.billNumber}* (${order.kotNumber}). Confirming with the kitchen now!`,
    Preparing: `Good news ${order.customer.name}! Our chefs are firing up your order *${order.billNumber}* (${order.kotNumber}). Fresh catch incoming!`,
    'Out for Delivery': `Your *${settings.restaurantName}* order *${order.billNumber}* is OUT FOR DELIVERY${order.customer.riderName ? ` with rider *${order.customer.riderName}*` : ''}! Total payable: *${formatINR(order.bill.grandTotal)}* (${order.paymentMethod} - ${order.paymentStatus}).`,
    Delivered: `Order *${order.billNumber}* has been delivered! Thanks for dining with *${settings.restaurantName}*. Reply anytime for your next seafood craving!`,
    Cancelled: `Your *${settings.restaurantName}* order *${order.billNumber}* has been cancelled. Reply here if you need assistance or want to re-order.`,
  };

  return [
    `*${settings.restaurantName.toUpperCase()} — ORDER UPDATE*`,
    statusMessages[order.status],
    `Address: ${order.customer.address}`,
  ].join('\n');
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'Incoming',
  'Preparing',
  'Out for Delivery',
  'Delivered',
];

export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
  const idx = ORDER_STATUS_FLOW.indexOf(current);
  if (idx === -1 || idx >= ORDER_STATUS_FLOW.length - 1) {
    return null;
  }
  return ORDER_STATUS_FLOW[idx + 1];
}

export function generateNextOrderIdentifiers(existingOrders: DeliveryOrder[]): {
  billNumber: string;
  kotNumber: string;
} {
  let maxBillSeq = 1000;
  let maxKotSeq = 0;

  for (const order of existingOrders) {
    const billMatch = order.billNumber.match(/(\d+)$/);
    if (billMatch) {
      maxBillSeq = Math.max(maxBillSeq, Number(billMatch[1]));
    }
    const kotMatch = order.kotNumber.match(/(\d+)$/);
    if (kotMatch) {
      maxKotSeq = Math.max(maxKotSeq, Number(kotMatch[1]));
    }
  }

  return {
    billNumber: `FB-2026-${maxBillSeq + 1}`,
    kotNumber: `KOT-${String(maxKotSeq + 1).padStart(2, '0')}`,
  };
}

export function normalizeIndianPhoneLast10(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export interface CustomerOrderHistorySummary {
  normalizedPhone: string;
  customerName: string | null;
  orders: DeliveryOrder[];
  totalSpent: number;
  deliveredCount: number;
  activeCount: number;
  favoriteDish: string | null;
}

export function getCustomerOrderHistory(
  orders: DeliveryOrder[],
  rawPhone: string
): CustomerOrderHistorySummary {
  const normalizedPhone = normalizeIndianPhoneLast10(rawPhone);
  if (normalizedPhone.length < 10) {
    return {
      normalizedPhone,
      customerName: null,
      orders: [],
      totalSpent: 0,
      deliveredCount: 0,
      activeCount: 0,
      favoriteDish: null,
    };
  }

  const matched = orders
    .filter((o) => normalizeIndianPhoneLast10(o.customer.phone) === normalizedPhone)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  let totalSpent = 0;
  let deliveredCount = 0;
  let activeCount = 0;
  const dishFrequency = new Map<string, number>();

  for (const order of matched) {
    if (order.status !== 'Cancelled') {
      totalSpent = round2(totalSpent + order.bill.grandTotal);
    }
    if (order.status === 'Delivered') {
      deliveredCount += 1;
    } else if (order.status !== 'Cancelled') {
      activeCount += 1;
    }
    for (const item of order.items) {
      dishFrequency.set(item.name, (dishFrequency.get(item.name) ?? 0) + item.quantity);
    }
  }

  let favoriteDish: string | null = null;
  let maxQty = 0;
  for (const [name, qty] of dishFrequency.entries()) {
    if (qty > maxQty) {
      maxQty = qty;
      favoriteDish = name;
    }
  }

  return {
    normalizedPhone,
    customerName: matched[0]?.customer.name ?? null,
    orders: matched,
    totalSpent,
    deliveredCount,
    activeCount,
    favoriteDish,
  };
}
