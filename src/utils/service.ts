import type {
  CartItem,
  DeliveryOrder,
  DiningTable,
  KotTicket,
  MenuCategory,
  ServiceType,
} from '../types/pos';
import { round2 } from './billing';

export const CAPTAIN_ROSTER = ['Rohan K.', 'Meera N.', 'Devansh S.', 'Sana P.'];

export function createInitialTables(): DiningTable[] {
  const now = Date.now();
  return [
    {
      id: 'tbl-1',
      code: 'T1',
      zone: 'Neon Reef Lounge',
      seats: 4,
      status: 'Running',
      guestCount: 3,
      captainName: 'Rohan K.',
      seatedAt: new Date(now - 24 * 60_000).toISOString(),
      customerName: 'Vikramaditya Joshi',
      customerPhone: '9820551102',
      kotNumbers: ['KOT-04'],
      items: [
        {
          key: 'pomfret-tandoori::Regular::Coastal Spice',
          itemId: 'pomfret-tandoori',
          shortcode: 'F01',
          name: 'Neon Tandoori Pomfret',
          category: 'Tandoor & Grill',
          portion: 'Regular',
          spice: 'Coastal Spice',
          unitPrice: 680,
          quantity: 1,
        },
        {
          key: 'yellowfin-crudo::Regular::Mild',
          itemId: 'yellowfin-crudo',
          shortcode: 'R01',
          name: 'Yuzu Yellowfin Tuna Crudo',
          category: 'Raw & Crudo',
          portion: 'Regular',
          spice: 'Mild',
          unitPrice: 620,
          quantity: 1,
        },
        {
          key: 'electric-lagoon::Regular::Mild',
          itemId: 'electric-lagoon',
          shortcode: 'D02',
          name: 'Electric Blue Lagoon Tiki',
          category: 'Neon Tiki Bar',
          portion: 'Regular',
          spice: 'Mild',
          unitPrice: 240,
          quantity: 2,
        },
      ],
    },
    {
      id: 'tbl-2',
      code: 'T2',
      zone: 'Neon Reef Lounge',
      seats: 2,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Rohan K.',
      items: [],
      kotNumbers: [],
    },
    {
      id: 'tbl-3',
      code: 'T3',
      zone: 'Neon Reef Lounge',
      seats: 6,
      status: 'Billed',
      guestCount: 5,
      captainName: 'Meera N.',
      seatedAt: new Date(now - 54 * 60_000).toISOString(),
      customerName: 'Ananya Kapoor',
      customerPhone: '9819442211',
      kotNumbers: ['KOT-02', 'KOT-05'],
      billNumber: 'FB-2026-1004',
      items: [
        {
          key: 'lobster-thermidor::Regular::Coastal Spice',
          itemId: 'lobster-thermidor',
          shortcode: 'G03',
          name: 'Flame-Kissed Reef Lobster',
          category: 'Tandoor & Grill',
          portion: 'Regular',
          spice: 'Coastal Spice',
          unitPrice: 1290,
          quantity: 1,
        },
        {
          key: 'butter-garlic-prawns::Regular::Mild',
          itemId: 'butter-garlic-prawns',
          shortcode: 'P02',
          name: 'Electric Butter Garlic Prawns',
          category: 'Tandoor & Grill',
          portion: 'Regular',
          spice: 'Mild',
          unitPrice: 560,
          quantity: 2,
        },
      ],
    },
    {
      id: 'tbl-4',
      code: 'T4',
      zone: 'Neon Reef Lounge',
      seats: 4,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Meera N.',
      items: [],
      kotNumbers: [],
    },
    {
      id: 'tbl-5',
      code: 'B1',
      zone: 'Oyster Bar Counter',
      seats: 2,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Sana P.',
      items: [],
      kotNumbers: [],
    },
    {
      id: 'tbl-6',
      code: 'B2',
      zone: 'Oyster Bar Counter',
      seats: 2,
      status: 'Running',
      guestCount: 2,
      captainName: 'Sana P.',
      seatedAt: new Date(now - 14 * 60_000).toISOString(),
      customerName: 'Rhea Nair',
      customerPhone: '9833109944',
      kotNumbers: ['KOT-06'],
      items: [
        {
          key: 'oyster-shooters::Regular::Mild',
          itemId: 'oyster-shooters',
          shortcode: 'R03',
          name: 'Chilled Rock Oysters (Half Dozen)',
          category: 'Raw & Crudo',
          portion: 'Regular',
          spice: 'Mild',
          unitPrice: 740,
          quantity: 1,
        },
        {
          key: 'sunset-citrus-fizz::Regular::Mild',
          itemId: 'sunset-citrus-fizz',
          shortcode: 'D01',
          name: 'Golden Sunset Citrus Cooler',
          category: 'Neon Tiki Bar',
          portion: 'Regular',
          spice: 'Mild',
          unitPrice: 220,
          quantity: 2,
        },
      ],
    },
    {
      id: 'tbl-7',
      code: 'B3',
      zone: 'Oyster Bar Counter',
      seats: 2,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Sana P.',
      items: [],
      kotNumbers: [],
    },
    {
      id: 'tbl-8',
      code: 'D1',
      zone: 'Coastal Deck',
      seats: 4,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Devansh S.',
      items: [],
      kotNumbers: [],
    },
    {
      id: 'tbl-9',
      code: 'D2',
      zone: 'Coastal Deck',
      seats: 6,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Devansh S.',
      items: [],
      kotNumbers: [],
    },
    {
      id: 'tbl-10',
      code: 'D3',
      zone: 'Coastal Deck',
      seats: 8,
      status: 'Vacant',
      guestCount: 0,
      captainName: 'Devansh S.',
      items: [],
      kotNumbers: [],
    },
  ];
}

export function createInitialKots(orders: DeliveryOrder[], tables: DiningTable[]): KotTicket[] {
  const kots: KotTicket[] = [];

  for (const order of orders) {
    if (order.status === 'Delivered' || order.status === 'Cancelled') continue;
    kots.push({
      id: `kot-ord-${order.id}`,
      kotNumber: order.kotNumber,
      billNumber: order.billNumber,
      orderId: order.id,
      tableCode: order.tableCode,
      serviceType: order.serviceType ?? 'Delivery',
      customerName: order.customer.name,
      captainOrRider: order.captainName || order.customer.riderName,
      createdAt: order.createdAt,
      status:
        order.status === 'Incoming'
          ? 'Queued'
          : order.status === 'Preparing'
            ? 'Cooking'
            : 'Ready',
      items: order.items.map((item) => ({
        key: item.key,
        shortcode: item.shortcode,
        name: item.name,
        category: item.category,
        portion: item.portion,
        spice: item.spice,
        quantity: item.quantity,
        note: item.note,
        ready: order.status === 'Out for Delivery',
      })),
    });
  }

  for (const table of tables) {
    if (table.status !== 'Running' || table.items.length === 0) continue;
    const latestKot = table.kotNumbers[table.kotNumbers.length - 1] ?? 'KOT-07';
    kots.push({
      id: `kot-tbl-${table.id}-${latestKot}`,
      kotNumber: latestKot,
      tableCode: table.code,
      serviceType: 'Dine-In',
      customerName: table.customerName || `Table ${table.code} Guests`,
      captainOrRider: table.captainName,
      createdAt: table.seatedAt || new Date().toISOString(),
      status: 'Cooking',
      items: table.items.map((item) => ({
        key: item.key,
        shortcode: item.shortcode,
        name: item.name,
        category: item.category,
        portion: item.portion,
        spice: item.spice,
        quantity: item.quantity,
        note: item.note,
        ready: false,
      })),
    });
  }

  return kots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function mergeTableItems(existing: CartItem[], incoming: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of existing) {
    map.set(item.key, { ...item });
  }
  for (const item of incoming) {
    const prev = map.get(item.key);
    if (prev) {
      map.set(item.key, { ...prev, quantity: prev.quantity + item.quantity });
    } else {
      map.set(item.key, { ...item });
    }
  }
  return Array.from(map.values()).filter((i) => i.quantity > 0);
}

export function transferTableSession(
  tables: DiningTable[],
  fromTableId: string,
  toTableId: string
): DiningTable[] {
  const source = tables.find((t) => t.id === fromTableId);
  const target = tables.find((t) => t.id === toTableId);
  if (!source || !target || source.id === target.id || source.status === 'Vacant' || target.status !== 'Vacant') {
    return tables;
  }

  return tables.map((table) => {
    if (table.id === source.id) {
      return {
        ...table,
        status: 'Vacant',
        guestCount: 0,
        seatedAt: undefined,
        customerName: undefined,
        customerPhone: undefined,
        items: [],
        kotNumbers: [],
        billNumber: undefined,
      };
    }
    if (table.id === target.id) {
      return {
        ...table,
        status: source.status,
        guestCount: source.guestCount,
        captainName: source.captainName,
        seatedAt: source.seatedAt,
        customerName: source.customerName,
        customerPhone: source.customerPhone,
        items: source.items,
        kotNumbers: source.kotNumbers,
        billNumber: source.billNumber,
      };
    }
    return table;
  });
}

export function generateNextKotNumber(kots: KotTicket[], orders: DeliveryOrder[]): string {
  let maxSeq = 0;
  for (const k of kots) {
    const m = k.kotNumber.match(/(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  for (const o of orders) {
    const m = o.kotNumber.match(/(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
  }
  return `KOT-${String(maxSeq + 1).padStart(2, '0')}`;
}

export function getKitchenStation(category: MenuCategory): 'Tandoor & Grill' | 'Raw Bar' | 'Fry & Curry' | 'Tiki Bar' {
  switch (category) {
    case 'Tandoor & Grill':
      return 'Tandoor & Grill';
    case 'Raw & Crudo':
      return 'Raw Bar';
    case 'Neon Tiki Bar':
      return 'Tiki Bar';
    default:
      return 'Fry & Curry';
  }
}

export interface ZReportSummary {
  totalBills: number;
  cancelledBills: number;
  grossRevenue: number;
  totalDiscounts: number;
  totalGst: number;
  totalServiceCharge: number;
  paidAmount: number;
  unpaidAmount: number;
  byServiceType: Record<ServiceType, { count: number; revenue: number }>;
  byPaymentMethod: Record<string, { count: number; revenue: number }>;
}

export function computeZReportSummary(orders: DeliveryOrder[]): ZReportSummary {
  const byServiceType: Record<ServiceType, { count: number; revenue: number }> = {
    'Dine-In': { count: 0, revenue: 0 },
    Delivery: { count: 0, revenue: 0 },
    Takeaway: { count: 0, revenue: 0 },
  };

  const byPaymentMethod: Record<string, { count: number; revenue: number }> = {
    'UPI on WhatsApp': { count: 0, revenue: 0 },
    'Cash on Delivery': { count: 0, revenue: 0 },
    'Card on Delivery': { count: 0, revenue: 0 },
  };

  let totalBills = 0;
  let cancelledBills = 0;
  let grossRevenue = 0;
  let totalDiscounts = 0;
  let totalGst = 0;
  let totalServiceCharge = 0;
  let paidAmount = 0;
  let unpaidAmount = 0;

  for (const order of orders) {
    if (order.status === 'Cancelled') {
      cancelledBills += 1;
      continue;
    }

    totalBills += 1;
    grossRevenue += order.bill.grandTotal;
    totalDiscounts += order.bill.discountAmount;
    totalGst += order.bill.totalTax;
    totalServiceCharge += order.bill.serviceCharge ?? 0;

    if (order.paymentStatus === 'Paid') {
      paidAmount += order.bill.grandTotal;
    } else {
      unpaidAmount += order.bill.grandTotal;
    }

    const svc: ServiceType = order.serviceType ?? 'Delivery';
    byServiceType[svc].count += 1;
    byServiceType[svc].revenue = round2(byServiceType[svc].revenue + order.bill.grandTotal);

    if (!byPaymentMethod[order.paymentMethod]) {
      byPaymentMethod[order.paymentMethod] = { count: 0, revenue: 0 };
    }
    byPaymentMethod[order.paymentMethod].count += 1;
    byPaymentMethod[order.paymentMethod].revenue = round2(
      byPaymentMethod[order.paymentMethod].revenue + order.bill.grandTotal
    );
  }

  return {
    totalBills,
    cancelledBills,
    grossRevenue: round2(grossRevenue),
    totalDiscounts: round2(totalDiscounts),
    totalGst: round2(totalGst),
    totalServiceCharge: round2(totalServiceCharge),
    paidAmount: round2(paidAmount),
    unpaidAmount: round2(unpaidAmount),
    byServiceType,
    byPaymentMethod,
  };
}
