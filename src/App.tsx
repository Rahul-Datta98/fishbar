import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, MessageCircle, ShoppingBag } from 'lucide-react';
import type {
  CartItem,
  DeliveryCustomer,
  DeliveryOrder,
  DiningTable,
  KotStatus,
  KotTicket,
  MenuItem,
  PaymentMethod,
  PaymentStatus,
  PortionSize,
  ServiceType,
  SpiceLevel,
  StoreSettings,
} from './types/pos';
import { SEAFOOD_MENU, createSeedOrders } from './data/menu';
import {
  DEFAULT_STORE_SETTINGS,
  buildWhatsAppUrl,
  calculateOrderTotals,
  formatINR,
  generateNextOrderIdentifiers,
} from './utils/billing';
import {
  createInitialKots,
  createInitialTables,
  generateNextKotNumber,
  mergeTableItems,
  transferTableSession,
} from './utils/service';
import { TopNav, type AppView } from './components/TopNav';
import { HeroSection } from './components/HeroSection';
import { ReferenceStorefrontSections } from './components/ReferenceStorefrontSections';
import { CartDrawer } from './components/CartDrawer';
import { WhatsAppBillModal } from './components/WhatsAppBillModal';
import { PetpoojaPosConsole, type PosTab } from './components/PetpoojaPosConsole';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { ChalkboardFrame } from './components/ChalkboardFrame';

const STORAGE_ORDERS_KEY = 'fishbar_pos_orders_v1';
const STORAGE_SETTINGS_KEY = 'fishbar_pos_settings_v1';
const STORAGE_CART_KEY = 'fishbar_customer_cart_v1';
const STORAGE_SERVICE_KEY = 'fishbar_petpooja_service_v1';

interface ServiceStatePayload {
  tables: DiningTable[];
  kots: KotTicket[];
  unavailableItemIds: string[];
}

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [activeSection, setActiveSection] = useState<'main' | 'fish' | 'about' | 'contact'>('main');
  const [posTab, setPosTab] = useState<PosTab>('tables');
  const [unlockedPhone, setUnlockedPhone] = useState<string | null>(null);

  const [settings, setSettings] = useState<StoreSettings>(() =>
    loadStoredJson<StoreSettings>(STORAGE_SETTINGS_KEY, DEFAULT_STORE_SETTINGS)
  );
  const [orders, setOrders] = useState<DeliveryOrder[]>(() => {
    const stored = loadStoredJson<DeliveryOrder[] | null>(STORAGE_ORDERS_KEY, null);
    return stored && stored.length > 0 ? stored : createSeedOrders();
  });
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadStoredJson<CartItem[]>(STORAGE_CART_KEY, [])
  );

  const initialService = useMemo(() => {
    const stored = loadStoredJson<ServiceStatePayload | null>(STORAGE_SERVICE_KEY, null);
    if (stored && Array.isArray(stored.tables) && stored.tables.length > 0) {
      return stored;
    }
    const tables = createInitialTables();
    const seedOrders = createSeedOrders();
    return {
      tables,
      kots: createInitialKots(seedOrders, tables),
      unavailableItemIds: [] as string[],
    };
  }, []);

  const [tables, setTables] = useState<DiningTable[]>(initialService.tables);
  const [kots, setKots] = useState<KotTicket[]>(initialService.kots);
  const [unavailableItemIds, setUnavailableItemIds] = useState<string[]>(
    initialService.unavailableItemIds
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [activeBillModal, setActiveBillModal] = useState<{
    order: DeliveryOrder;
    audience: 'kitchen' | 'customer';
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Scroll-spy for storefront navigation links (#main, #fish, #about, #contact)
  useEffect(() => {
    if (activeView !== 'storefront') return;
    const sectionIds: Array<'main' | 'fish' | 'about' | 'contact'> = [
      'main',
      'fish',
      'about',
      'contact',
    ];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const id = visible[0].target.id as 'main' | 'fish' | 'about' | 'contact';
          setActiveSection(id);
        }
      },
      { rootMargin: '-28% 0px -48% 0px', threshold: [0.1, 0.25, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeView]);

  const syncServiceStateToServer = (next: ServiceStatePayload) => {
    try {
      window.localStorage.setItem(STORAGE_SERVICE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    fetch('/api/service-state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    }).catch(() => {});
  };

  useEffect(() => {
    let cancelled = false;
    async function hydrateFromServer() {
      try {
        const [ordersRes, settingsRes, serviceRes] = await Promise.all([
          fetch('/api/orders'),
          fetch('/api/settings'),
          fetch('/api/service-state'),
        ]);
        if (!cancelled && ordersRes.ok) {
          const data = (await ordersRes.json()) as { orders?: DeliveryOrder[] };
          if (Array.isArray(data.orders) && data.orders.length > 0) {
            setOrders(data.orders);
          } else {
            const initialOrders = createSeedOrders();
            const bootRes = await fetch('/api/orders/bootstrap', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orders: initialOrders }),
            });
            if (!cancelled && bootRes.ok) {
              const bootData = (await bootRes.json()) as { orders?: DeliveryOrder[] };
              if (Array.isArray(bootData.orders) && bootData.orders.length > 0) {
                setOrders(bootData.orders);
              }
            }
          }
        }
        if (!cancelled && settingsRes.ok) {
          const data = (await settingsRes.json()) as { settings?: StoreSettings };
          if (data.settings && data.settings.whatsappNumber) {
            setSettings(data.settings);
          }
        }
        if (!cancelled && serviceRes.ok) {
          const data = (await serviceRes.json()) as { serviceState?: ServiceStatePayload | null };
          if (data.serviceState && Array.isArray(data.serviceState.tables)) {
            setTables(data.serviceState.tables);
            setKots(Array.isArray(data.serviceState.kots) ? data.serviceState.kots : []);
            setUnavailableItemIds(
              Array.isArray(data.serviceState.unavailableItemIds)
                ? data.serviceState.unavailableItemIds
                : []
            );
          }
        }
      } catch {
        // Offline or static preview fallback uses localStorage seamlessly
      }
    }
    hydrateFromServer();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota issues
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  const cartSummary = useMemo(
    () =>
      calculateOrderTotals(cart, settings, {
        discountPercent: unlockedPhone ? 20 : 0,
      }),
    [cart, settings, unlockedPhone]
  );

  const liveOrderCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'Incoming' ||
          o.status === 'Preparing' ||
          o.status === 'Out for Delivery'
      ).length,
    [orders]
  );

  const handleNavigateSection = (sectionId: 'main' | 'fish' | 'about' | 'contact') => {
    setActiveView('storefront');
    setActiveSection(sectionId);
    window.setTimeout(() => {
      if (sectionId === 'main') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  const handleAddToCart = (
    item: MenuItem,
    portion: PortionSize,
    spice: SpiceLevel,
    note?: string
  ) => {
    if (unavailableItemIds.includes(item.id)) return;
    const unitPrice = portion === 'Jumbo' ? item.price + item.jumboDelta : item.price;
    const key = `${item.id}::${portion}::${spice}${note ? `::${note}` : ''}`;

    setCart((prev) => {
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
          portion,
          spice,
          unitPrice,
          quantity: 1,
          note,
        },
      ];
    });
    showToast(`Added ${item.name} (${portion}) to your WhatsApp Bag`);
  };

  const handleUpdateCartQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const handleReorderItems = (pastItems: CartItem[]) => {
    const availableItems = pastItems.filter((item) => !unavailableItemIds.includes(item.itemId));
    if (availableItems.length === 0) {
      showToast('Items from that order are currently sold out today');
      return;
    }

    setCart((prev) => {
      const next = [...prev];
      for (const incoming of availableItems) {
        const idx = next.findIndex((c) => c.key === incoming.key);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + incoming.quantity };
        } else {
          next.push({ ...incoming });
        }
      }
      return next;
    });

    const totalCount = availableItems.reduce((sum, i) => sum + i.quantity, 0);
    showToast(`Reordered ${totalCount} ${totalCount === 1 ? 'dish' : 'dishes'} into your WhatsApp Bag`);
    setCartOpen(true);
  };

  const persistNewOrder = (newOrder: DeliveryOrder, createKdsTicket = true) => {
    setOrders((prev) => [newOrder, ...prev]);
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder),
    }).catch(() => {});

    if (createKdsTicket) {
      const newKot: KotTicket = {
        id: `kot-${Date.now()}`,
        kotNumber: newOrder.kotNumber,
        billNumber: newOrder.billNumber,
        orderId: newOrder.id,
        tableCode: newOrder.tableCode,
        serviceType: newOrder.serviceType ?? 'Delivery',
        customerName: newOrder.customer.name,
        captainOrRider: newOrder.captainName || newOrder.customer.riderName,
        createdAt: newOrder.createdAt,
        status: newOrder.status === 'Incoming' ? 'Queued' : 'Cooking',
        items: newOrder.items.map((item) => ({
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
      };
      const nextKots = [newKot, ...kots];
      setKots(nextKots);
      syncServiceStateToServer({ tables, kots: nextKots, unavailableItemIds });
    }
  };

  const handleCustomerPlaceOrder = (payload: {
    customer: DeliveryCustomer;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    discountPercent: number;
  }) => {
    const { billNumber, kotNumber } = generateNextOrderIdentifiers(orders);
    const nowIso = new Date().toISOString();
    const bill = calculateOrderTotals(cart, settings, {
      serviceType: 'Delivery',
      discountPercent: payload.discountPercent,
    });

    const newOrder: DeliveryOrder = {
      id: `ord-${Date.now()}`,
      billNumber,
      kotNumber,
      createdAt: nowIso,
      updatedAt: nowIso,
      source: 'Customer WhatsApp',
      serviceType: 'Delivery',
      status: 'Incoming',
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'Unpaid',
      promoCode: payload.promoCode,
      customer: payload.customer,
      items: cart,
      bill,
      whatsappSentCount: 0,
    };

    persistNewOrder(newOrder, true);
    setCart([]);
    setCartOpen(false);
    setActiveBillModal({ order: newOrder, audience: 'kitchen' });
  };

  const handleCreatePosOrder = (payload: {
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
  }): DeliveryOrder => {
    const { billNumber, kotNumber } = generateNextOrderIdentifiers(orders);
    const nowIso = new Date().toISOString();
    const bill = calculateOrderTotals(payload.items, settings, {
      serviceType: payload.serviceType,
      discountPercent: payload.discountPercent,
      waiveDeliveryFee: payload.waiveDeliveryFee,
      serviceChargePercent:
        payload.serviceType === 'Dine-In' && payload.includeServiceCharge !== false ? 5 : 0,
    });

    const newOrder: DeliveryOrder = {
      id: `pos-${Date.now()}`,
      billNumber,
      kotNumber,
      createdAt: nowIso,
      updatedAt: nowIso,
      source: 'Petpooja POS',
      serviceType: payload.serviceType,
      tableCode: payload.tableCode,
      captainName: payload.captainName,
      status: payload.serviceType === 'Dine-In' && payload.paymentStatus === 'Paid' ? 'Delivered' : 'Preparing',
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentStatus,
      customer: payload.customer,
      items: payload.items,
      bill,
      whatsappSentCount: 0,
    };

    persistNewOrder(newOrder, true);
    return newOrder;
  };

  const handleFireKotToTable = (payload: {
    tableId: string;
    items: CartItem[];
    guestCount: number;
    captainName: string;
    customerName?: string;
    customerPhone?: string;
  }) => {
    const target = tables.find((t) => t.id === payload.tableId);
    if (!target || payload.items.length === 0) return;

    const nextKotNumber = generateNextKotNumber(kots, orders);
    const nowIso = new Date().toISOString();

    const nextTables = tables.map((table) => {
      if (table.id !== payload.tableId) return table;
      return {
        ...table,
        status: 'Running' as const,
        guestCount: payload.guestCount,
        captainName: payload.captainName,
        seatedAt: table.seatedAt ?? nowIso,
        customerName: payload.customerName ?? table.customerName ?? `Table ${table.code} Guests`,
        customerPhone: payload.customerPhone ?? table.customerPhone,
        items: mergeTableItems(table.items, payload.items),
        kotNumbers: [...table.kotNumbers, nextKotNumber],
      };
    });

    const newKot: KotTicket = {
      id: `kot-tbl-${Date.now()}`,
      kotNumber: nextKotNumber,
      tableCode: target.code,
      serviceType: 'Dine-In',
      customerName: payload.customerName || target.customerName || `Table ${target.code} Guests`,
      captainOrRider: payload.captainName,
      createdAt: nowIso,
      status: 'Cooking',
      items: payload.items.map((item) => ({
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
    };

    const nextKots = [newKot, ...kots];
    setTables(nextTables);
    setKots(nextKots);
    syncServiceStateToServer({ tables: nextTables, kots: nextKots, unavailableItemIds });
  };

  const handleUpdateTableMeta = (
    tableId: string,
    patch: Partial<
      Pick<DiningTable, 'guestCount' | 'captainName' | 'customerName' | 'customerPhone' | 'status'>
    >
  ) => {
    const nextTables = tables.map((table) =>
      table.id === tableId ? { ...table, ...patch } : table
    );
    setTables(nextTables);
    syncServiceStateToServer({ tables: nextTables, kots, unavailableItemIds });
  };

  const handleTransferTable = (fromTableId: string, toTableId: string) => {
    const nextTables = transferTableSession(tables, fromTableId, toTableId);
    setTables(nextTables);
    syncServiceStateToServer({ tables: nextTables, kots, unavailableItemIds });
  };

  const handleSettleTable = (payload: {
    tableId: string;
    paymentMethod: PaymentMethod;
    includeServiceCharge: boolean;
    discountPercent: number;
    customerName?: string;
    customerPhone?: string;
  }) => {
    const table = tables.find((t) => t.id === payload.tableId);
    if (!table || table.items.length === 0) return;

    const { billNumber, kotNumber } = generateNextOrderIdentifiers(orders);
    const nowIso = new Date().toISOString();
    const bill = calculateOrderTotals(table.items, settings, {
      serviceType: 'Dine-In',
      serviceChargePercent: payload.includeServiceCharge ? 5 : 0,
      discountPercent: payload.discountPercent,
    });

    const settledOrder: DeliveryOrder = {
      id: `dine-${Date.now()}`,
      billNumber: table.billNumber ?? billNumber,
      kotNumber: table.kotNumbers[table.kotNumbers.length - 1] ?? kotNumber,
      createdAt: table.seatedAt ?? nowIso,
      updatedAt: nowIso,
      source: 'Petpooja POS',
      serviceType: 'Dine-In',
      tableCode: table.code,
      captainName: table.captainName,
      status: 'Delivered',
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'Paid',
      customer: {
        name: payload.customerName || table.customerName || `Table ${table.code} Guests`,
        phone: payload.customerPhone || table.customerPhone || settings.whatsappNumber,
        address: `Dine-In · Table ${table.code} (${table.zone})`,
      },
      items: table.items,
      bill,
      whatsappSentCount: 0,
    };

    const nextTables = tables.map((t) =>
      t.id === table.id
        ? {
            ...t,
            status: 'Vacant' as const,
            guestCount: 0,
            seatedAt: undefined,
            customerName: undefined,
            customerPhone: undefined,
            items: [],
            kotNumbers: [],
            billNumber: undefined,
          }
        : t
    );

    const nextKots = kots.map((k) =>
      k.tableCode === table.code && k.status !== 'Served'
        ? { ...k, status: 'Served' as const, billNumber: settledOrder.billNumber }
        : k
    );

    persistNewOrder(settledOrder, false);
    setTables(nextTables);
    setKots(nextKots);
    syncServiceStateToServer({ tables: nextTables, kots: nextKots, unavailableItemIds });
    setActiveBillModal({ order: settledOrder, audience: 'customer' });
  };

  const handleToggleKotItemReady = (kotId: string, itemKey: string) => {
    const nextKots = kots.map((kot) => {
      if (kot.id !== kotId) return kot;
      const items = kot.items.map((item) =>
        item.key === itemKey ? { ...item, ready: !item.ready } : item
      );
      return { ...kot, items };
    });
    setKots(nextKots);
    syncServiceStateToServer({ tables, kots: nextKots, unavailableItemIds });
  };

  const handleUpdateKotStatus = (kotId: string, status: KotStatus) => {
    const targetKot = kots.find((k) => k.id === kotId);
    const nextKots = kots.map((kot) =>
      kot.id === kotId
        ? {
            ...kot,
            status,
            items:
              status === 'Ready' || status === 'Served'
                ? kot.items.map((i) => ({ ...i, ready: true }))
                : kot.items,
          }
        : kot
    );
    setKots(nextKots);
    syncServiceStateToServer({ tables, kots: nextKots, unavailableItemIds });

    if (targetKot?.orderId && status === 'Cooking') {
      handleUpdateOrder(targetKot.orderId, { status: 'Preparing' });
    } else if (targetKot?.orderId && status === 'Ready') {
      handleUpdateOrder(targetKot.orderId, { status: 'Out for Delivery' });
    }
  };

  const handleToggleItemAvailability = (itemId: string) => {
    const nextUnavailable = unavailableItemIds.includes(itemId)
      ? unavailableItemIds.filter((id) => id !== itemId)
      : [...unavailableItemIds, itemId];
    setUnavailableItemIds(nextUnavailable);
    syncServiceStateToServer({ tables, kots, unavailableItemIds: nextUnavailable });
  };

  const handleUpdateOrder = (
    orderId: string,
    patch: Partial<Pick<DeliveryOrder, 'status' | 'paymentStatus' | 'whatsappSentCount'>> & {
      riderName?: string;
    }
  ) => {
    const updatedAt = new Date().toISOString();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const nextCustomer =
          patch.riderName !== undefined
            ? { ...order.customer, riderName: patch.riderName }
            : order.customer;
        return {
          ...order,
          status: patch.status ?? order.status,
          paymentStatus: patch.paymentStatus ?? order.paymentStatus,
          whatsappSentCount: patch.whatsappSentCount ?? order.whatsappSentCount,
          customer: nextCustomer,
          updatedAt,
        };
      })
    );

    fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).catch(() => {});
  };

  const handleSaveSettings = (next: StoreSettings) => {
    setSettings(next);
    fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    }).catch(() => {});
  };

  const directWhatsAppUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.restaurantName}! I'd like to check today's fresh catch for 1-hour delivery.`
  );

  return (
    <div className="relative min-h-screen bg-[#08090B] text-zinc-100 chalkboard-bg flex flex-col overflow-x-clip">
      {/* Exact reference torn white chalk/plaster outer side edges & stone grain */}
      {activeView === 'storefront' && <ChalkboardFrame />}

      <TopNav
        activeView={activeView}
        activeSection={activeSection}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === 'pos') setPosTab('tables');
        }}
        onNavigateSection={handleNavigateSection}
        onOpenTracker={() => setTrackerOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        cartItemCount={cartSummary.itemCount}
        cartTotal={cartSummary.grandTotal}
        liveOrderCount={liveOrderCount}
      />

      <main className="flex-1">
        {activeView === 'storefront' ? (
          <>
            <HeroSection
              settings={settings}
              unlockedPhone={unlockedPhone}
              onUnlockDiscount={(phone) => setUnlockedPhone(phone)}
              onOpenCart={() => setCartOpen(true)}
            />

            <ReferenceStorefrontSections
              items={SEAFOOD_MENU}
              cart={cart}
              unavailableItemIds={unavailableItemIds}
              settings={settings}
              unlockedPhone={unlockedPhone}
              onUnlockDiscount={(phone) => setUnlockedPhone(phone)}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateCartQuantity}
              onOpenCart={() => setCartOpen(true)}
              onOpenPos={() => {
                setActiveView('pos');
                setPosTab('tables');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenTracker={() => setTrackerOpen(true)}
              onNavigateSection={handleNavigateSection}
            />
          </>
        ) : (
          <>
            <PetpoojaPosConsole
              menu={SEAFOOD_MENU}
              orders={orders}
              tables={tables}
              kots={kots}
              unavailableItemIds={unavailableItemIds}
              settings={settings}
              activeTab={posTab}
              onTabChange={setPosTab}
              onCreatePosOrder={handleCreatePosOrder}
              onFireKotToTable={handleFireKotToTable}
              onUpdateTableMeta={handleUpdateTableMeta}
              onTransferTable={handleTransferTable}
              onSettleTable={handleSettleTable}
              onToggleKotItemReady={handleToggleKotItemReady}
              onUpdateKotStatus={handleUpdateKotStatus}
              onToggleItemAvailability={handleToggleItemAvailability}
              onUpdateOrder={handleUpdateOrder}
              onInspectBill={(order, audience = 'customer') =>
                setActiveBillModal({ order, audience })
              }
              onSaveSettings={handleSaveSettings}
            />

            <footer className="border-t border-white/[0.07] bg-[#07080A]">
              <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 text-xs text-zinc-400">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/aistudio/Glossy_Fish_Bar_Seafood_Emblem_9fdbedc9.png"
                    alt="Fish Bar"
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 object-contain"
                  />
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      {settings.restaurantName} · Petpooja Service POS
                    </p>
                    <p>{settings.storeAddress}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <span className="font-mono">GSTIN: {settings.gstin}</span>
                  <a
                    href={directWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#A3E635] hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Kitchen WhatsApp</span>
                  </a>
                </div>
              </div>
            </footer>
          </>
        )}
      </main>

      {/* Modals & Drawers */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        settings={settings}
        initialPhone={unlockedPhone}
        autoPromoCode={unlockedPhone ? 'FISH20' : null}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handleCustomerPlaceOrder}
      />

      <WhatsAppBillModal
        order={activeBillModal?.order ?? null}
        settings={settings}
        defaultAudience={activeBillModal?.audience ?? 'kitchen'}
        onClose={() => setActiveBillModal(null)}
        onMarkWhatsAppSent={(orderId) => {
          const found = orders.find((o) => o.id === orderId);
          if (found) {
            handleUpdateOrder(orderId, {
              whatsappSentCount: found.whatsappSentCount + 1,
            });
          }
        }}
      />

      <OrderTrackerModal
        open={trackerOpen}
        orders={orders}
        initialPhone={unlockedPhone}
        onClose={() => setTrackerOpen(false)}
        onInspectBill={(order) => setActiveBillModal({ order, audience: 'customer' })}
        onReorderItems={handleReorderItems}
      />

      {/* Non-blocking Add-to-Bag Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="fixed right-4 top-20 sm:top-24 z-50 flex items-center gap-2.5 rounded-full border border-[#84CC16]/50 bg-[#101410]/95 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_14px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A3E635]" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Floating Bottom WhatsApp Order Bag Bar */}
      <AnimatePresence>
        {activeView === 'storefront' &&
          cartSummary.itemCount > 0 &&
          !cartOpen &&
          !activeBillModal &&
          !trackerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-xl px-4 pointer-events-none"
            >
              <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-full border border-[#84CC16]/55 bg-[#0D100D]/95 p-2 pl-5 shadow-[0_18px_50px_rgba(0,0,0,0.85),0_0_28px_rgba(132,204,22,0.18)] backdrop-blur-xl">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#84CC16]/18 text-[#A3E635]">
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {cartSummary.itemCount} {cartSummary.itemCount === 1 ? 'dish' : 'dishes'} ·{' '}
                      <span className="font-mono tabular-nums text-[#A3E635]">
                        {formatINR(cartSummary.grandTotal)}
                      </span>
                    </p>
                    <p className="text-[10px] text-zinc-400 truncate">
                      {unlockedPhone
                        ? '20% FISH20 discount applied · 1-hr delivery'
                        : 'Includes GST & cold-chain 1-hr delivery'}
                    </p>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setCartOpen(true)}
                  className="neon-btn-sheen lime-pill-btn inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 sm:px-5 py-2 text-xs font-extrabold text-[#090A0C] cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Checkout on WhatsApp</span>
                </motion.button>
              </div>
            </motion.div>
          )}
      </AnimatePresence>
    </div>
  );
}
