export type MenuCategory =
  | 'Raw & Crudo'
  | 'Tandoor & Grill'
  | 'Crispy Fry Bar'
  | 'Coastal Curries'
  | 'Neon Tiki Bar';

export type SpiceLevel = 'Mild' | 'Coastal Spice' | 'Fiery Neon';

export type PortionSize = 'Regular' | 'Jumbo';

export type ServiceType = 'Dine-In' | 'Delivery' | 'Takeaway';

export type TableZone = 'Neon Reef Lounge' | 'Oyster Bar Counter' | 'Coastal Deck';

export type TableStatus = 'Vacant' | 'Running' | 'Billed';

export type KotStatus = 'Queued' | 'Cooking' | 'Ready' | 'Served';

export type ArtworkKind =
  | 'pomfret'
  | 'prawns'
  | 'calamari'
  | 'tuna'
  | 'crab'
  | 'lobster'
  | 'salmon'
  | 'surmai'
  | 'oysters'
  | 'mussels'
  | 'tiki_citrus'
  | 'tiki_blue'
  | 'tiki_berry';

export interface MenuItem {
  id: string;
  shortcode: string; // Petpooja-style quick POS code (e.g., F01, P02)
  name: string;
  category: MenuCategory;
  description: string;
  price: number; // Regular price in INR
  jumboDelta: number; // Extra charge for Jumbo portion (0 if single size)
  weightLabel: string;
  spiceLevel: SpiceLevel;
  accentColor: 'cyan' | 'amber' | 'pink' | 'emerald';
  artwork: ArtworkKind;
  isChefSpecial?: boolean;
  isCatchOfDay?: boolean;
  prepMinutes: number;
}

export interface CartItem {
  key: string; // itemId::portion::spice
  itemId: string;
  shortcode: string;
  name: string;
  category: MenuCategory;
  portion: PortionSize;
  spice: SpiceLevel;
  unitPrice: number;
  quantity: number;
  note?: string;
}

export type PaymentMethod = 'UPI on WhatsApp' | 'Cash on Delivery' | 'Card on Delivery';

export type PaymentStatus = 'Unpaid' | 'Paid';

export type OrderStatus =
  | 'Incoming'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type OrderSource = 'Customer WhatsApp' | 'Petpooja POS';

export interface DeliveryCustomer {
  name: string;
  phone: string;
  address: string;
  landmark?: string;
  riderName?: string;
  instructions?: string;
}

export interface StoreSettings {
  restaurantName: string;
  tagline: string;
  whatsappNumber: string; // E.164 digits without + (e.g. 919820451190)
  upiId: string;
  gstin: string;
  fssai: string;
  storeAddress: string;
  deliveryFee: number;
  freeDeliveryAbove: number;
  packagingPerOrder: number;
  gstRatePercent: number; // Default 5% (2.5% CGST + 2.5% SGST)
}

export interface BillBreakdown {
  itemCount: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  packagingFee: number;
  deliveryFee: number;
  serviceCharge: number;
  isFreeDelivery: boolean;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  totalTax: number;
  rawTotal: number;
  roundOff: number;
  grandTotal: number;
}

export interface DeliveryOrder {
  id: string;
  billNumber: string; // e.g., FB-2026-1001
  kotNumber: string; // e.g., KOT-01
  createdAt: string; // ISO string
  updatedAt: string;
  source: OrderSource;
  serviceType?: ServiceType; // Defaults to 'Delivery' when omitted
  tableCode?: string; // e.g., T1 when serviceType === 'Dine-In'
  captainName?: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  promoCode?: string;
  customer: DeliveryCustomer;
  items: CartItem[];
  bill: BillBreakdown;
  whatsappSentCount: number;
}

export interface DiningTable {
  id: string;
  code: string; // T1..T10
  zone: TableZone;
  seats: number;
  status: TableStatus;
  guestCount: number;
  captainName: string;
  seatedAt?: string;
  customerName?: string;
  customerPhone?: string;
  items: CartItem[];
  kotNumbers: string[];
  billNumber?: string;
}

export interface KotTicketItem {
  key: string;
  shortcode: string;
  name: string;
  category: MenuCategory;
  portion: PortionSize;
  spice: SpiceLevel;
  quantity: number;
  note?: string;
  ready: boolean;
}

export interface KotTicket {
  id: string;
  kotNumber: string;
  billNumber?: string;
  orderId?: string;
  tableCode?: string;
  serviceType: ServiceType;
  customerName: string;
  captainOrRider?: string;
  createdAt: string;
  status: KotStatus;
  items: KotTicketItem[];
}
