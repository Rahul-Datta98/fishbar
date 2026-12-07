import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeZReportSummary,
  createInitialTables,
  generateNextKotNumber,
  mergeTableItems,
  transferTableSession,
} from './service';
import { DEFAULT_STORE_SETTINGS, calculateOrderTotals } from './billing';
import type { CartItem, DeliveryOrder } from '../types/pos';

const sampleItem: CartItem = {
  key: 'pomfret::Regular::Coastal Spice',
  itemId: 'pomfret',
  shortcode: 'F01',
  name: 'Neon Tandoori Pomfret',
  category: 'Tandoor & Grill',
  portion: 'Regular',
  spice: 'Coastal Spice',
  unitPrice: 680,
  quantity: 1,
};

test('Dine-In and Takeaway billing rules apply zero delivery and proper service/packaging fees', () => {
  const dineIn = calculateOrderTotals([sampleItem], DEFAULT_STORE_SETTINGS, {
    serviceType: 'Dine-In',
    serviceChargePercent: 5,
  });
  // Subtotal 680, packaging 0, delivery 0, service charge 5% = 34, taxable = 714
  // GST 5% of 714 = 35.70 -> raw 749.70 -> grandTotal 750
  assert.equal(dineIn.packagingFee, 0);
  assert.equal(dineIn.deliveryFee, 0);
  assert.equal(dineIn.serviceCharge, 34);
  assert.equal(dineIn.totalTax, 35.7);
  assert.equal(dineIn.grandTotal, 750);

  const takeaway = calculateOrderTotals([sampleItem], DEFAULT_STORE_SETTINGS, {
    serviceType: 'Takeaway',
  });
  // Subtotal 680, packaging 35, delivery 0, serviceCharge 0, taxable 715
  // GST 5% = 17.88 + 17.88 = 35.76 -> raw 750.76 -> grandTotal 751
  assert.equal(takeaway.packagingFee, 35);
  assert.equal(takeaway.deliveryFee, 0);
  assert.equal(takeaway.serviceCharge, 0);
  assert.equal(takeaway.grandTotal, 751);
});

test('mergeTableItems increments existing item quantities and appends new items', () => {
  const merged = mergeTableItems([sampleItem], [
    sampleItem,
    { ...sampleItem, key: 'prawns::Regular::Mild', itemId: 'prawns', shortcode: 'P02', name: 'Prawns', unitPrice: 560, quantity: 2 },
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].quantity, 2);
  assert.equal(merged[1].quantity, 2);
});

test('transferTableSession shifts running table session to vacant destination table', () => {
  const tables = createInitialTables();
  const shifted = transferTableSession(tables, 'tbl-1', 'tbl-4');
  const oldTable = shifted.find((t) => t.id === 'tbl-1')!;
  const newTable = shifted.find((t) => t.id === 'tbl-4')!;

  assert.equal(oldTable.status, 'Vacant');
  assert.equal(oldTable.items.length, 0);
  assert.equal(newTable.status, 'Running');
  assert.equal(newTable.customerName, 'Vikramaditya Joshi');
  assert.ok(newTable.items.length > 0);
});

test('computeZReportSummary breaks down Dine-In, Delivery, and Takeaway revenue and excludes cancelled orders', () => {
  const dineInBill = calculateOrderTotals([sampleItem], DEFAULT_STORE_SETTINGS, {
    serviceType: 'Dine-In',
  });
  const deliveryBill = calculateOrderTotals([sampleItem], DEFAULT_STORE_SETTINGS, {
    serviceType: 'Delivery',
  });

  const orders: DeliveryOrder[] = [
    {
      id: 'o1',
      billNumber: 'FB-2026-1010',
      kotNumber: 'KOT-10',
      createdAt: '',
      updatedAt: '',
      source: 'Petpooja POS',
      serviceType: 'Dine-In',
      tableCode: 'T1',
      status: 'Delivered',
      paymentMethod: 'UPI on WhatsApp',
      paymentStatus: 'Paid',
      customer: { name: 'Guest 1', phone: '9820111111', address: 'Table T1' },
      items: [sampleItem],
      bill: dineInBill,
      whatsappSentCount: 1,
    },
    {
      id: 'o2',
      billNumber: 'FB-2026-1011',
      kotNumber: 'KOT-11',
      createdAt: '',
      updatedAt: '',
      source: 'Customer WhatsApp',
      serviceType: 'Delivery',
      status: 'Preparing',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Unpaid',
      customer: { name: 'Guest 2', phone: '9820222222', address: 'Carter Road' },
      items: [sampleItem],
      bill: deliveryBill,
      whatsappSentCount: 0,
    },
    {
      id: 'o3',
      billNumber: 'FB-2026-1012',
      kotNumber: 'KOT-12',
      createdAt: '',
      updatedAt: '',
      source: 'Petpooja POS',
      serviceType: 'Takeaway',
      status: 'Cancelled',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Unpaid',
      customer: { name: 'Cancelled', phone: '9820333333', address: 'Counter' },
      items: [sampleItem],
      bill: deliveryBill,
      whatsappSentCount: 0,
    },
  ];

  const report = computeZReportSummary(orders);
  assert.equal(report.totalBills, 2);
  assert.equal(report.cancelledBills, 1);
  assert.equal(report.byServiceType['Dine-In'].count, 1);
  assert.equal(report.byServiceType.Delivery.count, 1);
  assert.equal(report.paidAmount, dineInBill.grandTotal);
  assert.equal(report.unpaidAmount, deliveryBill.grandTotal);
  assert.equal(generateNextKotNumber([], orders), 'KOT-13');
});
