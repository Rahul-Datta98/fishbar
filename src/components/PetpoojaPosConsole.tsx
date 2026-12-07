import { useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChefHat,
  ExternalLink,
  Flame,
  LayoutGrid,
  MessageCircle,
  Minus,
  Plus,
  ReceiptText,
  Save,
  Search,
  Settings,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react';
import type {
  CartItem,
  DeliveryCustomer,
  DeliveryOrder,
  DiningTable,
  KotStatus,
  KotTicket,
  MenuCategory,
  MenuItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ServiceType,
  StoreSettings,
} from '../types/pos';
import { MENU_CATEGORIES } from '../data/menu';
import {
  buildWhatsAppUrl,
  calculateOrderTotals,
  formatINR,
  formatWhatsAppStatusUpdate,
  getNextOrderStatus,
  validateDeliveryDetails,
} from '../utils/billing';
import { CAPTAIN_ROSTER } from '../utils/service';
import { TableServiceBoard } from './TableServiceBoard';
import { KitchenDisplayBoard } from './KitchenDisplayBoard';
import { MenuStockAndReportPanel } from './MenuStockAndReportPanel';

export type PosTab = 'tables' | 'billing' | 'kds' | 'queue' | 'reports' | 'settings';

interface PetpoojaPosConsoleProps {
  menu: MenuItem[];
  orders: DeliveryOrder[];
  tables: DiningTable[];
  kots: KotTicket[];
  unavailableItemIds: string[];
  settings: StoreSettings;
  activeTab: PosTab;
  onTabChange: (tab: PosTab) => void;
  onCreatePosOrder: (payload: {
    items: CartItem[];
    serviceType: ServiceType;
    tableCode?: string;
    captainName?: string;
    customer: DeliveryCustomer;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    discountPercent: number;
    waiveDeliveryFee: boolean;
    includeServiceCharge?: boolean;
  }) => DeliveryOrder;
  onFireKotToTable: (payload: {
    tableId: string;
    items: CartItem[];
    guestCount: number;
    captainName: string;
    customerName?: string;
    customerPhone?: string;
  }) => void;
  onUpdateTableMeta: (
    tableId: string,
    patch: Partial<
      Pick<DiningTable, 'guestCount' | 'captainName' | 'customerName' | 'customerPhone' | 'status'>
    >
  ) => void;
  onTransferTable: (fromTableId: string, toTableId: string) => void;
  onSettleTable: (payload: {
    tableId: string;
    paymentMethod: PaymentMethod;
    includeServiceCharge: boolean;
    discountPercent: number;
    customerName?: string;
    customerPhone?: string;
  }) => void;
  onToggleKotItemReady: (kotId: string, itemKey: string) => void;
  onUpdateKotStatus: (kotId: string, status: KotStatus) => void;
  onToggleItemAvailability: (itemId: string) => void;
  onUpdateOrder: (
    orderId: string,
    patch: Partial<Pick<DeliveryOrder, 'status' | 'paymentStatus' | 'whatsappSentCount'>> & {
      riderName?: string;
    }
  ) => void;
  onInspectBill: (order: DeliveryOrder, audience?: 'kitchen' | 'customer') => void;
  onSaveSettings: (next: StoreSettings) => void;
}

const STATUS_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'Incoming',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const NEXT_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  Incoming: 'Accept & Fire KOT',
  Preparing: 'Dispatch / Ready',
  'Out for Delivery': 'Mark Completed',
};

export function PetpoojaPosConsole({
  menu,
  orders,
  tables,
  kots,
  unavailableItemIds,
  settings,
  activeTab,
  onTabChange,
  onCreatePosOrder,
  onFireKotToTable,
  onUpdateTableMeta,
  onTransferTable,
  onSettleTable,
  onToggleKotItemReady,
  onUpdateKotStatus,
  onToggleItemAvailability,
  onUpdateOrder,
  onInspectBill,
  onSaveSettings,
}: PetpoojaPosConsoleProps) {
  const setActiveTab = onTabChange;

  // Quick Billing POS Register State (supports Dine-In, Delivery, Takeaway)
  const [posServiceMode, setPosServiceMode] = useState<ServiceType>('Delivery');
  const [selectedTableId, setSelectedTableId] = useState<string>(tables[0]?.id ?? 'tbl-1');
  const [selectedCaptain, setSelectedCaptain] = useState<string>(CAPTAIN_ROSTER[0]);
  const [guestCount, setGuestCount] = useState<number>(2);
  const [includeServiceCharge, setIncludeServiceCharge] = useState<boolean>(true);
  const [posCategory, setPosCategory] = useState<'All' | MenuCategory>('All');
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custLandmark, setCustLandmark] = useState('');
  const [riderName, setRiderName] = useState('Arjun P.');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [waiveDeliveryFee, setWaiveDeliveryFee] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI on WhatsApp');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Unpaid');
  const [posErrors, setPosErrors] = useState<
    Partial<Record<keyof DeliveryCustomer, string>> & { cart?: string }
  >({});
  const [kotToast, setKotToast] = useState<string | null>(null);

  // Live Order Queue State
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [serviceFilter, setServiceFilter] = useState<'All' | ServiceType>('All');
  const [queueSearch, setQueueSearch] = useState('');

  // Store Settings Draft
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState(false);

  // Daily POS Service Metrics
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const grossSales = validOrders.reduce((sum, o) => sum + o.bill.grandTotal, 0);
    const gstCollected = validOrders.reduce((sum, o) => sum + o.bill.totalTax, 0);
    const runningTables = tables.filter((t) => t.status !== 'Vacant').length;
    const activeKots = kots.filter((k) => k.status !== 'Served').length;
    const activeOrdersCount = orders.filter(
      (o) => o.status === 'Incoming' || o.status === 'Preparing' || o.status === 'Out for Delivery'
    ).length;

    return {
      orderCount: validOrders.length,
      grossSales,
      gstCollected,
      runningTables,
      activeKots,
      activeOrdersCount,
    };
  }, [orders, tables, kots]);

  const filteredMenu = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return menu.filter((item) => {
      if (posCategory !== 'All' && item.category !== posCategory) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.shortcode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menu, posCategory, posSearch]);

  const posBill = useMemo(
    () =>
      calculateOrderTotals(posCart, settings, {
        serviceType: posServiceMode,
        discountPercent,
        waiveDeliveryFee,
        serviceChargePercent: posServiceMode === 'Dine-In' && includeServiceCharge ? 5 : 0,
      }),
    [posCart, settings, posServiceMode, discountPercent, waiveDeliveryFee, includeServiceCharge]
  );

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      const svc: ServiceType = order.serviceType ?? 'Delivery';
      if (serviceFilter !== 'All' && svc !== serviceFilter) return false;
      if (
        q &&
        !order.billNumber.toLowerCase().includes(q) &&
        !order.kotNumber.toLowerCase().includes(q) &&
        !order.customer.name.toLowerCase().includes(q) &&
        !order.customer.phone.includes(q) &&
        !(order.tableCode ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, statusFilter, serviceFilter, queueSearch]);

  const handleStartPunchForTable = (tableId: string) => {
    const tbl = tables.find((t) => t.id === tableId);
    setSelectedTableId(tableId);
    setPosServiceMode('Dine-In');
    if (tbl) {
      setSelectedCaptain(tbl.captainName);
      setGuestCount(tbl.guestCount || Math.min(2, tbl.seats));
      setCustName(tbl.customerName ?? '');
      setCustPhone(tbl.customerPhone ?? '');
    }
    setPosErrors({});
    setActiveTab('billing');
  };

  const handleTapMenuItem = (item: MenuItem) => {
    if (unavailableItemIds.includes(item.id)) return;
    const key = `${item.id}::Regular::${item.spiceLevel}`;
    setPosCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          itemId: item.id,
          shortcode: item.shortcode,
          name: item.name,
          category: item.category,
          portion: 'Regular',
          spice: item.spiceLevel,
          unitPrice: item.price,
          quantity: 1,
        },
      ];
    });
    if (posErrors.cart) {
      setPosErrors((prev) => ({ ...prev, cart: undefined }));
    }
  };

  const handlePosQty = (key: string, delta: number) => {
    setPosCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleFireTableKotFromPos = () => {
    if (posCart.length === 0) {
      setPosErrors({ cart: 'Tap at least one seafood item to fire a kitchen KOT.' });
      return;
    }
    const targetTable = tables.find((t) => t.id === selectedTableId);
    if (!targetTable) return;

    onFireKotToTable({
      tableId: targetTable.id,
      items: posCart,
      guestCount,
      captainName: selectedCaptain,
      customerName: custName.trim() || undefined,
      customerPhone: custPhone.trim() || undefined,
    });

    setPosCart([]);
    setPosErrors({});
    setKotToast(`KOT fired to Kitchen KDS for Table ${targetTable.code}!`);
    window.setTimeout(() => setKotToast(null), 3200);
  };

  const handleGenerateBill = (e: FormEvent) => {
    e.preventDefault();
    if (posCart.length === 0) {
      setPosErrors({ cart: 'Tap at least one seafood item to generate a bill.' });
      return;
    }

    const activeTable = tables.find((t) => t.id === selectedTableId);

    if (posServiceMode === 'Delivery') {
      const customer: DeliveryCustomer = {
        name: custName.trim(),
        phone: custPhone.trim(),
        address: custAddress.trim(),
        landmark: custLandmark.trim() || undefined,
        riderName: riderName.trim() || undefined,
      };
      const validation = validateDeliveryDetails(customer);
      if (!validation.valid) {
        setPosErrors(validation.errors);
        return;
      }

      setPosErrors({});
      const created = onCreatePosOrder({
        items: posCart,
        serviceType: 'Delivery',
        customer,
        paymentMethod,
        paymentStatus,
        discountPercent,
        waiveDeliveryFee,
      });

      setPosCart([]);
      setCustName('');
      setCustPhone('');
      setCustAddress('');
      setCustLandmark('');
      setDiscountPercent(0);
      setWaiveDeliveryFee(false);
      onInspectBill(created, 'customer');
      return;
    }

    if (posServiceMode === 'Takeaway') {
      const errors: Partial<Record<keyof DeliveryCustomer, string>> = {};
      if (custName.trim().length < 2) errors.name = 'Enter guest name for takeaway token.';
      if (custPhone.replace(/\D/g, '').length < 10)
        errors.phone = 'Enter 10-digit WhatsApp number for takeaway bill.';
      if (Object.keys(errors).length > 0) {
        setPosErrors(errors);
        return;
      }

      setPosErrors({});
      const created = onCreatePosOrder({
        items: posCart,
        serviceType: 'Takeaway',
        customer: {
          name: custName.trim(),
          phone: custPhone.trim(),
          address: 'Counter Takeaway Pickup',
        },
        paymentMethod,
        paymentStatus,
        discountPercent,
        waiveDeliveryFee: true,
      });

      setPosCart([]);
      setCustName('');
      setCustPhone('');
      setDiscountPercent(0);
      onInspectBill(created, 'customer');
      return;
    }

    // Dine-In Immediate Bill & KOT
    setPosErrors({});
    const created = onCreatePosOrder({
      items: posCart,
      serviceType: 'Dine-In',
      tableCode: activeTable?.code ?? 'T1',
      captainName: selectedCaptain,
      customer: {
        name: custName.trim() || `Table ${activeTable?.code ?? 'T1'} Guests`,
        phone: custPhone.trim() || settings.whatsappNumber,
        address: `Dine-In · Table ${activeTable?.code ?? 'T1'}`,
      },
      paymentMethod,
      paymentStatus,
      discountPercent,
      waiveDeliveryFee: true,
      includeServiceCharge,
    });

    setPosCart([]);
    setCustName('');
    setCustPhone('');
    setDiscountPercent(0);
    onInspectBill(created, 'customer');
  };

  const handleSettingsSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings(draftSettings);
    setSettingsSavedMsg(true);
    window.setTimeout(() => setSettingsSavedMsg(false), 2500);
  };

  const selectedTableObj = tables.find((t) => t.id === selectedTableId);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header & 6-Tab Petpooja Service Navigation */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#84CC16]">
              Petpooja-Style Full Restaurant Service Suite
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Fish Bar POS, Floor Service &amp; Kitchen KDS
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Dine-In Tables · Live KDS · Delivery &amp; Takeaway · WhatsApp Billing
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Petpooja Service System Sections"
          className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-white/10 bg-[#121519] p-1.5"
        >
          <button
            role="tab"
            aria-selected={activeTab === 'tables'}
            type="button"
            onClick={() => setActiveTab('tables')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'tables'
                ? 'bg-[#A3E635] text-[#090A0C]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Tables &amp; Dine-In ({metrics.runningTables}/{tables.length})</span>
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'billing'}
            type="button"
            onClick={() => setActiveTab('billing')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'billing'
                ? 'bg-[#84CC16] text-[#090A0C]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" />
            <span>Quick Billing POS</span>
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'kds'}
            type="button"
            onClick={() => setActiveTab('kds')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'kds'
                ? 'bg-[#FF2E93] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Kitchen KDS ({metrics.activeKots})</span>
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'queue'}
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-[#FFB800] text-[#090A0C]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ChefHat className="h-3.5 w-3.5" />
            <span>Order Queue ({metrics.activeOrdersCount})</span>
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'reports'}
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-[#84CC16] text-[#090A0C]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Menu &amp; Z-Report</span>
          </button>

          <button
            role="tab"
            aria-selected={activeTab === 'settings'}
            type="button"
            onClick={() => {
              setDraftSettings(settings);
              setActiveTab('settings');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-slate-200 text-[#090A0C]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Live Daily Service KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#121519] p-4">
          <p className="text-xs text-slate-400">Running Tables</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-extrabold text-[#A3E635]">
            {metrics.runningTables} / {tables.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Lounge, Oyster Bar &amp; Deck</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121519] p-4">
          <p className="text-xs text-slate-400">Active Kitchen KOTs</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-extrabold text-[#FF2E93]">
            {metrics.activeKots}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Dine-In, Delivery &amp; Takeaway</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121519] p-4">
          <p className="text-xs text-slate-400">Gross Service Sales</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-extrabold text-[#84CC16]">
            {formatINR(metrics.grossSales)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">{metrics.orderCount} total bills</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#121519] p-4">
          <p className="text-xs text-slate-400">GST Collected (5%)</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-extrabold text-[#FFB800]">
            {formatINR(metrics.gstCollected)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">2.5% CGST + 2.5% SGST</p>
        </div>
      </div>

      {/* TAB 1: TABLES & DINE-IN FLOOR PLAN */}
      {activeTab === 'tables' && (
        <TableServiceBoard
          tables={tables}
          menu={menu}
          unavailableItemIds={unavailableItemIds}
          settings={settings}
          onStartPunchForTable={handleStartPunchForTable}
          onQuickFireKotToTable={({ tableId, item, guestCount: gc, captainName, customerName, customerPhone }) =>
            onFireKotToTable({
              tableId,
              items: [
                {
                  key: `${item.id}::Regular::${item.spiceLevel}`,
                  itemId: item.id,
                  shortcode: item.shortcode,
                  name: item.name,
                  category: item.category,
                  portion: 'Regular',
                  spice: item.spiceLevel,
                  unitPrice: item.price,
                  quantity: 1,
                },
              ],
              guestCount: gc,
              captainName,
              customerName,
              customerPhone,
            })
          }
          onUpdateTableMeta={onUpdateTableMeta}
          onTransferTable={onTransferTable}
          onSettleTable={onSettleTable}
        />
      )}

      {/* TAB 2: QUICK BILLING POS REGISTER (DINE-IN / DELIVERY / TAKEAWAY) */}
      {activeTab === 'billing' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Petpooja Shortcode Tap Register */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#121519] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <label htmlFor="pos-item-search" className="sr-only">
                  Search POS items by name or shortcode
                </label>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="pos-item-search"
                  type="search"
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  placeholder="Type shortcode (F01, P02, K01) or dish name..."
                  className="w-full rounded-xl border border-white/15 bg-[#090A0C] py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#84CC16] focus:outline-none"
                />
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                Tap tile to punch into KOT
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['All', ...MENU_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPosCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    posCategory === cat
                      ? 'bg-[#84CC16]/20 text-[#84CC16] border border-[#84CC16]/50'
                      : 'bg-[#090A0C] text-slate-300 border border-white/10 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pr-1">
              {filteredMenu.map((item) => {
                const inPosCart = posCart.find((c) => c.itemId === item.id);
                const isSoldOut = unavailableItemIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isSoldOut}
                    onClick={() => handleTapMenuItem(item)}
                    className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-150 ${
                      isSoldOut
                        ? 'border-white/10 bg-[#090A0C] opacity-45 cursor-not-allowed'
                        : inPosCart
                          ? 'border-[#A3E635]/70 bg-[#A3E635]/10 hover:-translate-y-0.5 cursor-pointer'
                          : 'border-white/10 bg-[#0D0F12] hover:border-[#84CC16]/60 hover:bg-[#181C21] hover:-translate-y-0.5 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#84CC16]">
                        {item.shortcode}
                      </span>
                      {isSoldOut ? (
                        <span className="text-[10px] font-bold text-rose-400">86 Sold Out</span>
                      ) : (
                        inPosCart && (
                          <span className="font-mono tabular-nums text-xs font-extrabold text-[#A3E635]">
                            ×{inPosCart.quantity}
                          </span>
                        )
                      )}
                    </div>
                    <p className="mt-2 text-sm font-bold text-white leading-snug line-clamp-2">
                      {item.name}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums font-bold text-[#FFB800]">
                        {formatINR(item.price)}
                      </span>
                      <span className="text-slate-400">{item.weightLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Multi-Mode Petpooja Bill & KOT Register */}
          <form
            onSubmit={handleGenerateBill}
            noValidate
            className="lg:col-span-5 rounded-2xl border border-[#84CC16]/25 bg-[#121519] p-5 space-y-4"
          >
            {/* 3-Mode Service Switcher */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#090A0C] p-1 text-xs font-bold">
              {(['Dine-In', 'Delivery', 'Takeaway'] as ServiceType[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setPosServiceMode(mode);
                    setPosErrors({});
                  }}
                  className={`rounded-lg py-2 transition-colors cursor-pointer ${
                    posServiceMode === mode
                      ? mode === 'Dine-In'
                        ? 'bg-[#A3E635] text-[#090A0C]'
                        : mode === 'Takeaway'
                          ? 'bg-[#FFB800] text-[#090A0C]'
                          : 'bg-[#84CC16] text-[#090A0C]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  {posServiceMode === 'Dine-In'
                    ? `Dine-In Service (${selectedTableObj?.code ?? 'T1'})`
                    : posServiceMode === 'Takeaway'
                      ? 'Takeaway Counter Token'
                      : 'New WhatsApp Delivery Bill'}
                </h2>
                <p className="text-xs text-slate-400">
                  {posServiceMode === 'Dine-In'
                    ? 'Fire running KOT to table or settle immediately'
                    : 'Auto-generates sequential Invoice # & Kitchen KOT'}
                </p>
              </div>
              {posCart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPosCart([])}
                  className="text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Clear Bill
                </button>
              )}
            </div>

            {kotToast && (
              <div className="rounded-xl border border-[#A3E635]/40 bg-[#A3E635]/12 px-3.5 py-2.5 text-xs font-bold text-[#A3E635]">
                {kotToast}
              </div>
            )}

            {/* Mode-Specific Fields */}
            {posServiceMode === 'Dine-In' && (
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label htmlFor="pos-table-select" className="block font-semibold text-slate-300">
                    Table *
                  </label>
                  <select
                    id="pos-table-select"
                    value={selectedTableId}
                    onChange={(e) => setSelectedTableId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-2.5 py-2 font-mono text-xs text-white focus:border-[#84CC16] focus:outline-none"
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} ({t.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pos-captain-select" className="block font-semibold text-slate-300">
                    Captain
                  </label>
                  <select
                    id="pos-captain-select"
                    value={selectedCaptain}
                    onChange={(e) => setSelectedCaptain(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-2.5 py-2 text-xs text-white focus:border-[#84CC16] focus:outline-none"
                  >
                    {CAPTAIN_ROSTER.map((cap) => (
                      <option key={cap} value={cap}>
                        {cap}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pos-guest-count" className="block font-semibold text-slate-300">
                    Guests
                  </label>
                  <input
                    id="pos-guest-count"
                    type="number"
                    min={1}
                    max={12}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-2.5 py-2 font-mono text-xs text-white focus:border-[#84CC16] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Customer / Guest Fields */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pos-cust-name" className="block text-xs font-semibold text-slate-300">
                  {posServiceMode === 'Dine-In' ? 'Guest Name (optional)' : 'Customer Name *'}
                </label>
                <input
                  id="pos-cust-name"
                  type="text"
                  value={custName}
                  onChange={(e) => {
                    setCustName(e.target.value);
                    if (posErrors.name) setPosErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder={posServiceMode === 'Dine-In' ? 'Walk-in guest' : 'Customer full name'}
                  className={`mt-1 w-full rounded-lg border bg-[#090A0C] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                    posErrors.name ? 'border-rose-500' : 'border-white/15 focus:border-[#84CC16]'
                  }`}
                />
                {posErrors.name && (
                  <p role="alert" className="mt-1 text-xs text-rose-400">
                    {posErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="pos-cust-phone" className="block text-xs font-semibold text-slate-300">
                  {posServiceMode === 'Dine-In' ? 'WhatsApp (e-Bill)' : 'WhatsApp Number *'}
                </label>
                <input
                  id="pos-cust-phone"
                  type="tel"
                  value={custPhone}
                  onChange={(e) => {
                    setCustPhone(e.target.value);
                    if (posErrors.phone) setPosErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="9820XXXXXX"
                  className={`mt-1 w-full rounded-lg border bg-[#090A0C] px-3 py-2 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:outline-none ${
                    posErrors.phone ? 'border-rose-500' : 'border-white/15 focus:border-[#84CC16]'
                  }`}
                />
                {posErrors.phone && (
                  <p role="alert" className="mt-1 text-xs text-rose-400">
                    {posErrors.phone}
                  </p>
                )}
              </div>
            </div>

            {posServiceMode === 'Delivery' && (
              <>
                <div>
                  <label
                    htmlFor="pos-cust-address"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Delivery Address *
                  </label>
                  <input
                    id="pos-cust-address"
                    type="text"
                    value={custAddress}
                    onChange={(e) => {
                      setCustAddress(e.target.value);
                      if (posErrors.address) setPosErrors((p) => ({ ...p, address: undefined }));
                    }}
                    placeholder="Flat, Tower, Street, Bandra West"
                    className={`mt-1 w-full rounded-lg border bg-[#090A0C] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                      posErrors.address
                        ? 'border-rose-500'
                        : 'border-white/15 focus:border-[#84CC16]'
                    }`}
                  />
                  {posErrors.address && (
                    <p role="alert" className="mt-1 text-xs text-rose-400">
                      {posErrors.address}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pos-rider" className="block text-xs font-semibold text-slate-300">
                      Assign Rider
                    </label>
                    <input
                      id="pos-rider"
                      type="text"
                      value={riderName}
                      onChange={(e) => setRiderName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 text-xs text-white focus:border-[#84CC16] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pos-landmark"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      Landmark
                    </label>
                    <input
                      id="pos-landmark"
                      type="text"
                      value={custLandmark}
                      onChange={(e) => setCustLandmark(e.target.value)}
                      placeholder="Optional"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#84CC16] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Punched Items Table */}
            <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3">
              {posCart.length === 0 ? (
                <p className="py-5 text-center text-xs text-slate-400">
                  Tap seafood items on the left to punch into this {posServiceMode} KOT.
                </p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {posCart.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 text-xs border-b border-white/10/80 pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-white">
                          <span className="font-mono text-[#A3E635] mr-1.5">{item.shortcode}</span>
                          {item.name}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handlePosQty(item.key, -1)}
                          aria-label={`Decrease POS quantity of ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-5 text-center font-mono tabular-nums font-bold text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePosQty(item.key, 1)}
                          aria-label={`Increase POS quantity of ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="min-w-14 text-right font-mono tabular-nums font-bold text-[#FFB800]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePosQty(item.key, -item.quantity)}
                        aria-label={`Remove ${item.name} from POS bill`}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {posErrors.cart && (
                <p role="alert" className="mt-2 text-center text-xs text-rose-400">
                  {posErrors.cart}
                </p>
              )}
            </div>

            {/* Discount & Payment Controls */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="font-semibold text-slate-300">POS Discount %</p>
                <div className="mt-1.5 flex gap-1">
                  {[0, 5, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPercent(pct)}
                      className={`flex-1 rounded-lg py-1.5 font-mono font-bold transition-colors cursor-pointer ${
                        discountPercent === pct
                          ? 'bg-[#FFB800] text-[#090A0C]'
                          : 'bg-[#090A0C] text-slate-300 border border-white/10'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-300">Payment State</p>
                <div className="mt-1.5 flex gap-1">
                  {(['Unpaid', 'Paid'] as PaymentStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPaymentStatus(st)}
                      className={`flex-1 rounded-lg py-1.5 font-bold transition-colors cursor-pointer ${
                        paymentStatus === st
                          ? st === 'Paid'
                            ? 'bg-[#A3E635] text-[#090A0C]'
                            : 'bg-[#FF2E93] text-white'
                          : 'bg-[#090A0C] text-slate-300 border border-white/10'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                {(['UPI on WhatsApp', 'Cash on Delivery'] as PaymentMethod[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMethod(mode)}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                      paymentMethod === mode
                        ? 'bg-[#84CC16]/20 text-[#84CC16] border border-[#84CC16]/50'
                        : 'bg-[#090A0C] text-slate-400 border border-white/10'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              {posServiceMode === 'Delivery' && (
                <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waiveDeliveryFee}
                    onChange={(e) => setWaiveDeliveryFee(e.target.checked)}
                    className="rounded border-slate-600 accent-[#A3E635]"
                  />
                  <span>Free Delivery</span>
                </label>
              )}
              {posServiceMode === 'Dine-In' && (
                <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeServiceCharge}
                    onChange={(e) => setIncludeServiceCharge(e.target.checked)}
                    className="rounded border-slate-600 accent-[#84CC16]"
                  />
                  <span>5% Service Chg</span>
                </label>
              )}
            </div>

            {/* Live Bill Summary */}
            <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3.5 space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal ({posBill.itemCount} items)</span>
                <span className="font-mono">{formatINR(posBill.subtotal)}</span>
              </div>
              {posBill.discountAmount > 0 && (
                <div className="flex justify-between text-[#A3E635]">
                  <span>Discount ({posBill.discountPercent}%)</span>
                  <span className="font-mono">-{formatINR(posBill.discountAmount)}</span>
                </div>
              )}
              {posBill.serviceCharge > 0 && (
                <div className="flex justify-between text-slate-400">
                  <span>Service Charge (5%)</span>
                  <span className="font-mono">{formatINR(posBill.serviceCharge)}</span>
                </div>
              )}
              {posServiceMode !== 'Dine-In' && (
                <div className="flex justify-between text-slate-400">
                  <span>
                    {posServiceMode === 'Takeaway' ? 'Packaging' : 'Packaging + Delivery'}
                  </span>
                  <span className="font-mono">
                    {posServiceMode === 'Takeaway'
                      ? formatINR(posBill.packagingFee)
                      : `${formatINR(posBill.packagingFee)} + ${posBill.isFreeDelivery ? 'FREE' : formatINR(posBill.deliveryFee)}`}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>GST (5%: CGST + SGST)</span>
                <span className="font-mono">{formatINR(posBill.totalTax)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-extrabold text-white">
                <span>Grand Total</span>
                <span className="font-mono text-[#FFB800]">{formatINR(posBill.grandTotal)}</span>
              </div>
            </div>

            {posServiceMode === 'Dine-In' ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleFireTableKotFromPos}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF2E93] px-4 py-3 text-xs font-extrabold text-white shadow-[0_0_20px_rgba(255,46,147,0.3)] hover:bg-pink-500 transition-colors cursor-pointer"
                >
                  <ChefHat className="h-4 w-4 shrink-0" />
                  <span>Fire KOT to {selectedTableObj?.code ?? 'Table'}</span>
                </button>
                <button
                  type="submit"
                  className="neon-btn-sheen inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#84CC16] to-[#A3E635] px-4 py-3 text-xs font-extrabold text-[#090A0C] hover:brightness-105 transition-all cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>Instant Table Bill</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="neon-btn-sheen flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#84CC16] via-[#00FF87] to-[#25D366] px-5 py-3 text-sm font-extrabold text-[#090A0C] shadow-[0_0_24px_rgba(0,229,255,0.3)] hover:brightness-105 transition-all cursor-pointer"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>Generate Bill &amp; Send via WhatsApp</span>
              </button>
            )}
          </form>
        </div>
      )}

      {/* TAB 3: KITCHEN DISPLAY SYSTEM (KDS) */}
      {activeTab === 'kds' && (
        <KitchenDisplayBoard
          kots={kots}
          onToggleKotItemReady={onToggleKotItemReady}
          onUpdateKotStatus={onUpdateKotStatus}
        />
      )}

      {/* TAB 4: LIVE ORDER QUEUE (ALL CHANNELS) */}
      {activeTab === 'queue' && (
        <div id="pos-live-queue" className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {STATUS_FILTERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#84CC16] text-[#090A0C]'
                        : 'border border-white/10 bg-[#121519] text-slate-300 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#121519] p-0.5 text-xs font-bold">
                {(['All', 'Dine-In', 'Delivery', 'Takeaway'] as const).map((svc) => (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => setServiceFilter(svc)}
                    className={`rounded-md px-2.5 py-1 cursor-pointer ${
                      serviceFilter === svc
                        ? 'bg-[#FF2E93] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {svc}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full lg:w-64">
              <label htmlFor="queue-search" className="sr-only">
                Search live orders
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="queue-search"
                type="search"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Search bill #, KOT, table, phone..."
                className="w-full rounded-xl border border-white/15 bg-[#121519] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#84CC16] focus:outline-none"
              />
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#121519] py-12 text-center">
              <p className="font-display text-lg font-bold text-white">No orders in this queue</p>
              <p className="mt-1 text-xs text-slate-400">
                Create a Dine-In, Delivery, or Takeaway bill or clear your status filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredQueue.map((order) => {
                const nextStatus = getNextOrderStatus(order.status);
                const statusWaUrl = buildWhatsAppUrl(
                  order.customer.phone,
                  formatWhatsAppStatusUpdate(order, settings)
                );
                const svc = order.serviceType ?? 'Delivery';

                return (
                  <article
                    key={order.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#121519] p-5 space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#84CC16]">
                            {order.billNumber} · {order.kotNumber} · {svc}
                            {order.tableCode ? ` (${order.tableCode})` : ''}
                          </p>
                          <h3 className="mt-1 font-display text-lg font-bold text-white">
                            {order.customer.name}
                          </h3>
                          <p className="text-xs text-slate-300 font-mono">
                            {order.customer.phone}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-mono tabular-nums text-lg font-extrabold text-[#FFB800]">
                            {formatINR(order.bill.grandTotal)}
                          </p>
                          <p
                            className={`text-xs font-bold ${
                              order.status === 'Delivered'
                                ? 'text-[#A3E635]'
                                : order.status === 'Cancelled'
                                  ? 'text-rose-400'
                                  : order.status === 'Out for Delivery'
                                    ? 'text-[#84CC16]'
                                    : 'text-[#FFB800]'
                            }`}
                          >
                            {order.status}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-slate-500">{svc}:</span> {order.customer.address}
                        {order.customer.landmark ? ` (${order.customer.landmark})` : ''}
                      </p>

                      {/* KOT Item Summary */}
                      <div className="rounded-xl border border-white/10/90 bg-[#0D0F12] p-3 space-y-1 text-xs">
                        {order.items.map((item) => (
                          <div key={item.key} className="flex justify-between gap-2">
                            <span className="text-slate-200">
                              <span className="font-mono text-[#A3E635] mr-1.5">
                                {item.quantity}×
                              </span>
                              {item.name} ({item.portion})
                            </span>
                            <span className="font-mono tabular-nums text-slate-400">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Controls Bar */}
                    <div className="space-y-2.5 border-t border-white/10 pt-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Truck className="h-3.5 w-3.5 text-[#84CC16]" />
                          <span>
                            {order.captainName
                              ? `Captain: ${order.captainName}`
                              : `Rider: ${order.customer.riderName || 'Unassigned'}`}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOrder(order.id, {
                              paymentStatus: order.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid',
                            })
                          }
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                            order.paymentStatus === 'Paid'
                              ? 'bg-[#A3E635]/15 text-[#A3E635] border border-[#A3E635]/40'
                              : 'bg-amber-400/15 text-[#FFB800] border border-amber-400/40'
                          }`}
                        >
                          {order.paymentMethod} · {order.paymentStatus}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {nextStatus && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrder(order.id, { status: nextStatus })}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#84CC16] px-3.5 py-2 text-xs font-extrabold text-[#090A0C] hover:bg-[#A3E635] transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{NEXT_ACTION_LABEL[order.status]}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onInspectBill(order, 'customer')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#1A1E24] px-3 py-2 text-xs font-bold text-white hover:border-[#84CC16]/60 cursor-pointer"
                        >
                          <ReceiptText className="h-3.5 w-3.5 text-[#FFB800]" />
                          <span>Bill / KOT</span>
                        </button>

                        <a
                          href={statusWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            onUpdateOrder(order.id, {
                              whatsappSentCount: order.whatsappSentCount + 1,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#25D366]/50 bg-[#25D366]/15 px-3 py-2 text-xs font-bold text-[#A3E635] hover:bg-[#25D366]/25 transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp Update</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>

                        {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrder(order.id, { status: 'Cancelled' })}
                            aria-label={`Cancel order ${order.billNumber}`}
                            className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MENU 86 STOCK CONTROL & DAY-END Z-REPORT */}
      {activeTab === 'reports' && (
        <MenuStockAndReportPanel
          menu={menu}
          unavailableItemIds={unavailableItemIds}
          orders={orders}
          settings={settings}
          onToggleItemAvailability={onToggleItemAvailability}
        />
      )}

      {/* TAB 6: WHATSAPP & BILLING SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSettingsSubmit}
          className="max-w-3xl rounded-2xl border border-white/10 bg-[#121519] p-6 space-y-5"
        >
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              WhatsApp Delivery &amp; Tax Invoice Configuration
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Changes immediately update all generated WhatsApp links, UPI payment lines, and GST
              receipts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-wa-num" className="block text-xs font-semibold text-slate-300">
                Restaurant WhatsApp Number (with country code)
              </label>
              <input
                id="set-wa-num"
                type="text"
                value={draftSettings.whatsappNumber}
                onChange={(e) =>
                  setDraftSettings((s) => ({ ...s, whatsappNumber: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-upi-id" className="block text-xs font-semibold text-slate-300">
                UPI ID for WhatsApp Bills
              </label>
              <input
                id="set-upi-id"
                type="text"
                value={draftSettings.upiId}
                onChange={(e) => setDraftSettings((s) => ({ ...s, upiId: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-gstin" className="block text-xs font-semibold text-slate-300">
                GSTIN
              </label>
              <input
                id="set-gstin"
                type="text"
                value={draftSettings.gstin}
                onChange={(e) => setDraftSettings((s) => ({ ...s, gstin: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-fssai" className="block text-xs font-semibold text-slate-300">
                FSSAI License No.
              </label>
              <input
                id="set-fssai"
                type="text"
                value={draftSettings.fssai}
                onChange={(e) => setDraftSettings((s) => ({ ...s, fssai: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-del-fee" className="block text-xs font-semibold text-slate-300">
                Standard Delivery Fee (₹)
              </label>
              <input
                id="set-del-fee"
                type="number"
                min={0}
                value={draftSettings.deliveryFee}
                onChange={(e) =>
                  setDraftSettings((s) => ({
                    ...s,
                    deliveryFee: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-free-above"
                className="block text-xs font-semibold text-slate-300"
              >
                Free Delivery Above (₹)
              </label>
              <input
                id="set-free-above"
                type="number"
                min={0}
                value={draftSettings.freeDeliveryAbove}
                onChange={(e) =>
                  setDraftSettings((s) => ({
                    ...s,
                    freeDeliveryAbove: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-addr" className="block text-xs font-semibold text-slate-300">
              Kitchen Store Address (printed on Thermal Bill)
            </label>
            <input
              id="set-addr"
              type="text"
              value={draftSettings.storeAddress}
              onChange={(e) => setDraftSettings((s) => ({ ...s, storeAddress: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090A0C] px-3.5 py-2.5 text-sm text-white focus:border-[#84CC16] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#84CC16] px-5 py-2.5 text-sm font-extrabold text-[#090A0C] hover:bg-[#A3E635] transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Save WhatsApp POS Settings</span>
            </button>
            {settingsSavedMsg && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A3E635]">
                <CheckCircle2 className="h-4 w-4" />
                Settings saved!
              </span>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
