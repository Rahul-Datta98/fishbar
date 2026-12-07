import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STORE_SETTINGS,
  buildWhatsAppUrl,
  calculateOrderTotals,
  evaluatePromoCode,
  formatWhatsAppInvoiceMessage,
  formatWhatsAppStatusUpdate,
  generateNextOrderIdentifiers,
  getCustomerOrderHistory,
  getNextOrderStatus,
  normalizeIndianPhoneLast10,
  sanitizePhoneDigits,
  validateDeliveryDetails,
} from './billing';
import type { CartItem, DeliveryOrder } from '../types/pos';

const sampleItems: CartItem[] = [
  {
    key: 'pomfret::Regular::Coastal Spice',
    itemId: 'pomfret',
    shortcode: 'F01',
    name: 'Neon Tandoori Pomfret',
    category: 'Tandoor & Grill',
    portion: 'Regular',
    spice: 'Coastal Spice',
    unitPrice: 680,
    quantity: 1,
  },
  {
    key: 'prawns::Regular::Fiery Neon',
    itemId: 'prawns',
    shortcode: 'P02',
    name: 'Electric Butter Garlic Prawns',
    category: 'Tandoor & Grill',
    portion: 'Regular',
    spice: 'Fiery Neon',
    unitPrice: 540,
    quantity: 1,
  },
];

test('calculateOrderTotals computes free delivery, packaging, CGST/SGST, and rounded grand total', () => {
  // Subtotal = 1220 (>= 999 free delivery)
  // Packaging = 35 -> Taxable = 1255
  // CGST 2.5% = 31.38, SGST 2.5% = 31.38 -> Total tax = 62.76
  // Raw total = 1317.76 -> Grand total = 1318, roundOff = +0.24
  const bill = calculateOrderTotals(sampleItems, DEFAULT_STORE_SETTINGS);
  assert.equal(bill.itemCount, 2);
  assert.equal(bill.subtotal, 1220);
  assert.equal(bill.isFreeDelivery, true);
  assert.equal(bill.deliveryFee, 0);
  assert.equal(bill.packagingFee, 35);
  assert.equal(bill.cgstAmount, 31.38);
  assert.equal(bill.sgstAmount, 31.38);
  assert.equal(bill.grandTotal, 1318);
  assert.equal(bill.roundOff, 0.24);
});

test('calculateOrderTotals applies delivery fee below threshold and promo discount', () => {
  const singleItem = [sampleItems[1]]; // 540
  const promo = evaluatePromoCode('neon10', 540);
  assert.equal(promo.valid, true);
  assert.equal(promo.percent, 10);

  const bill = calculateOrderTotals(singleItem, DEFAULT_STORE_SETTINGS, {
    discountPercent: promo.percent,
  });
  // Subtotal = 540, 10% discount = 54 -> discounted = 486
  // Packaging = 35 -> taxable = 521 -> CGST 13.03 + SGST 13.03 = 26.06
  // Delivery = 49 (below 999)
  // Raw = 521 + 26.06 + 49 = 596.06 -> Grand Total = 596
  assert.equal(bill.discountAmount, 54);
  assert.equal(bill.isFreeDelivery, false);
  assert.equal(bill.deliveryFee, 49);
  assert.equal(bill.grandTotal, 596);
});

test('validateDeliveryDetails catches missing required fields and passes valid details', () => {
  const bad = validateDeliveryDetails({ name: 'A', phone: '123', address: 'Short' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.address);

  const good = validateDeliveryDetails({
    name: 'Rohan Mehta',
    phone: '9820112233',
    address: '402 Sea Breeze Apt, Carter Road, Bandra West',
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('WhatsApp formatting and URL builder sanitize Indian 10-digit numbers and include GST invoice lines', () => {
  assert.equal(sanitizePhoneDigits('98201-12233'), '919820112233');
  assert.equal(sanitizePhoneDigits('+91 98201 12233'), '919820112233');

  const bill = calculateOrderTotals(sampleItems, DEFAULT_STORE_SETTINGS);
  const order: DeliveryOrder = {
    id: 'ord-1',
    billNumber: 'FB-2026-1005',
    kotNumber: 'KOT-05',
    createdAt: '2026-12-06T12:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
    source: 'Customer WhatsApp',
    status: 'Out for Delivery',
    paymentMethod: 'UPI on WhatsApp',
    paymentStatus: 'Unpaid',
    customer: {
      name: 'Rohan Mehta',
      phone: '9820112233',
      address: '402 Sea Breeze Apt, Bandra West',
      riderName: 'Arjun',
    },
    items: sampleItems,
    bill,
    whatsappSentCount: 0,
  };

  const invoiceText = formatWhatsAppInvoiceMessage(order, DEFAULT_STORE_SETTINGS);
  assert.match(invoiceText, /FB-2026-1005/);
  assert.match(invoiceText, /KOT-05/);
  assert.match(invoiceText, /Neon Tandoori Pomfret/);
  assert.match(invoiceText, /GRAND TOTAL:/);
  assert.match(invoiceText, /fishbar\.coastal@okaxis/);

  const statusText = formatWhatsAppStatusUpdate(order, DEFAULT_STORE_SETTINGS);
  assert.match(statusText, /OUT FOR DELIVERY/);
  assert.match(statusText, /Arjun/);

  const url = buildWhatsAppUrl('9820112233', invoiceText);
  assert.ok(url.startsWith('https://wa.me/919820112233?text='));
});

test('order status progression and sequential invoice numbering work deterministically', () => {
  assert.equal(getNextOrderStatus('Incoming'), 'Preparing');
  assert.equal(getNextOrderStatus('Preparing'), 'Out for Delivery');
  assert.equal(getNextOrderStatus('Out for Delivery'), 'Delivered');
  assert.equal(getNextOrderStatus('Delivered'), null);
  assert.equal(getNextOrderStatus('Cancelled'), null);

  const ids = generateNextOrderIdentifiers([
    {
      id: '1',
      billNumber: 'FB-2026-1003',
      kotNumber: 'KOT-03',
      createdAt: '',
      updatedAt: '',
      source: 'Petpooja POS',
      status: 'Preparing',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Unpaid',
      customer: { name: 'Test', phone: '9820112233', address: '123 Ocean Lane' },
      items: [],
      bill: calculateOrderTotals([], DEFAULT_STORE_SETTINGS),
      whatsappSentCount: 0,
    },
  ]);

  assert.equal(ids.billNumber, 'FB-2026-1004');
  assert.equal(ids.kotNumber, 'KOT-04');
});

test('getCustomerOrderHistory normalizes phone formats, sorts newest first, excludes cancelled spend, and finds favorite dish', () => {
  assert.equal(normalizeIndianPhoneLast10('+91 98204-11890'), '9820411890');
  assert.equal(normalizeIndianPhoneLast10('09820411890'), '9820411890');

  const bill1 = calculateOrderTotals([sampleItems[0]], DEFAULT_STORE_SETTINGS);
  const bill2 = calculateOrderTotals(sampleItems, DEFAULT_STORE_SETTINGS);

  const historyOrders: DeliveryOrder[] = [
    {
      id: 'h1',
      billNumber: 'FB-2026-0991',
      kotNumber: 'KOT-01',
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:40:00.000Z',
      source: 'Customer WhatsApp',
      status: 'Delivered',
      paymentMethod: 'UPI on WhatsApp',
      paymentStatus: 'Paid',
      customer: { name: 'Aarav Kulkarni', phone: '9820411890', address: 'Pali Hill' },
      items: [sampleItems[0]],
      bill: bill1,
      whatsappSentCount: 1,
    },
    {
      id: 'h2',
      billNumber: 'FB-2026-1003',
      kotNumber: 'KOT-03',
      createdAt: '2026-12-06T12:00:00.000Z',
      updatedAt: '2026-12-06T12:05:00.000Z',
      source: 'Customer WhatsApp',
      status: 'Incoming',
      paymentMethod: 'UPI on WhatsApp',
      paymentStatus: 'Unpaid',
      customer: { name: 'Aarav Kulkarni', phone: '+91 98204 11890', address: 'Pali Hill' },
      items: sampleItems,
      bill: bill2,
      whatsappSentCount: 1,
    },
    {
      id: 'h3',
      billNumber: 'FB-2026-0995',
      kotNumber: 'KOT-02',
      createdAt: '2026-12-03T12:00:00.000Z',
      updatedAt: '2026-12-03T12:10:00.000Z',
      source: 'Customer WhatsApp',
      status: 'Cancelled',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Unpaid',
      customer: { name: 'Aarav Kulkarni', phone: '9820411890', address: 'Pali Hill' },
      items: [sampleItems[1]],
      bill: bill1,
      whatsappSentCount: 0,
    },
    {
      id: 'other',
      billNumber: 'FB-2026-1002',
      kotNumber: 'KOT-04',
      createdAt: '2026-12-05T12:00:00.000Z',
      updatedAt: '2026-12-05T12:30:00.000Z',
      source: 'Petpooja POS',
      status: 'Delivered',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Paid',
      customer: { name: 'Neha Deshmukh', phone: '9819204455', address: 'Khar West' },
      items: [sampleItems[1]],
      bill: bill1,
      whatsappSentCount: 1,
    },
  ];

  const summary = getCustomerOrderHistory(historyOrders, '91-98204-11890');
  assert.equal(summary.customerName, 'Aarav Kulkarni');
  assert.equal(summary.orders.length, 3);
  assert.equal(summary.orders[0].billNumber, 'FB-2026-1003');
  assert.equal(summary.orders[2].billNumber, 'FB-2026-0991');
  assert.equal(summary.deliveredCount, 1);
  assert.equal(summary.activeCount, 1);
  assert.equal(summary.totalSpent, bill1.grandTotal + bill2.grandTotal);
  assert.equal(summary.favoriteDish, 'Neon Tandoori Pomfret');

  const shortPhone = getCustomerOrderHistory(historyOrders, '98204');
  assert.equal(shortPhone.orders.length, 0);
});
