import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  MessageCircle,
  Plus,
  ReceiptText,
  Users,
} from 'lucide-react';
import type {
  DiningTable,
  MenuItem,
  PaymentMethod,
  StoreSettings,
  TableZone,
} from '../types/pos';
import { calculateOrderTotals, formatINR } from '../utils/billing';
import { CAPTAIN_ROSTER } from '../utils/service';

interface TableServiceBoardProps {
  tables: DiningTable[];
  menu: MenuItem[];
  unavailableItemIds: string[];
  settings: StoreSettings;
  onStartPunchForTable: (tableId: string) => void;
  onQuickFireKotToTable: (payload: {
    tableId: string;
    item: MenuItem;
    guestCount: number;
    captainName: string;
    customerName?: string;
    customerPhone?: string;
  }) => void;
  onUpdateTableMeta: (
    tableId: string,
    patch: Partial<Pick<DiningTable, 'guestCount' | 'captainName' | 'customerName' | 'customerPhone' | 'status'>>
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
}

const ZONES: Array<'All' | TableZone> = [
  'All',
  'Neon Reef Lounge',
  'Oyster Bar Counter',
  'Coastal Deck',
];

function getMinutesSince(iso?: string): number {
  if (!iso) return 0;
  return Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
}

export function TableServiceBoard({
  tables,
  menu,
  unavailableItemIds,
  settings,
  onStartPunchForTable,
  onQuickFireKotToTable,
  onUpdateTableMeta,
  onTransferTable,
  onSettleTable,
}: TableServiceBoardProps) {
  const [zoneFilter, setZoneFilter] = useState<'All' | TableZone>('All');
  const [selectedTableId, setSelectedTableId] = useState<string>(tables[0]?.id ?? 'tbl-1');
  const [transferTargetId, setTransferTargetId] = useState<string>('');
  const [settlePayment, setSettlePayment] = useState<PaymentMethod>('UPI on WhatsApp');
  const [includeServiceCharge, setIncludeServiceCharge] = useState(true);
  const [settleDiscount, setSettleDiscount] = useState(0);
  const [quickPickItemId, setQuickPickItemId] = useState<string>(menu[0]?.id ?? '');

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? tables[0],
    [tables, selectedTableId]
  );

  const visibleTables = useMemo(
    () => (zoneFilter === 'All' ? tables : tables.filter((t) => t.zone === zoneFilter)),
    [tables, zoneFilter]
  );

  const vacantTables = useMemo(
    () => tables.filter((t) => t.status === 'Vacant' && t.id !== selectedTable?.id),
    [tables, selectedTable?.id]
  );

  const counts = useMemo(
    () => ({
      vacant: tables.filter((t) => t.status === 'Vacant').length,
      running: tables.filter((t) => t.status === 'Running').length,
      billed: tables.filter((t) => t.status === 'Billed').length,
    }),
    [tables]
  );

  const selectedBill = useMemo(() => {
    if (!selectedTable) return null;
    return calculateOrderTotals(selectedTable.items, settings, {
      serviceType: 'Dine-In',
      serviceChargePercent: includeServiceCharge ? 5 : 0,
      discountPercent: settleDiscount,
    });
  }, [selectedTable, settings, includeServiceCharge, settleDiscount]);

  const availableMenu = useMemo(
    () => menu.filter((m) => !unavailableItemIds.includes(m.id)),
    [menu, unavailableItemIds]
  );

  const handleQuickAddDish = () => {
    if (!selectedTable) return;
    const dish = availableMenu.find((m) => m.id === quickPickItemId) ?? availableMenu[0];
    if (!dish) return;
    onQuickFireKotToTable({
      tableId: selectedTable.id,
      item: dish,
      guestCount: selectedTable.guestCount || Math.min(2, selectedTable.seats),
      captainName: selectedTable.captainName,
      customerName: selectedTable.customerName,
      customerPhone: selectedTable.customerPhone,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left: Petpooja Interactive Floor Plan */}
      <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#121519] p-5 space-y-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-white">
              Dine-In Floor Plan &amp; Captain Tables
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              {counts.vacant} Vacant · {counts.running} Running KOT · {counts.billed} Printed Bill
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ZONES.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoneFilter(z)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  zoneFilter === z
                    ? 'bg-[#84CC16] text-[#090A0C]'
                    : 'border border-white/10 bg-[#090A0C] text-slate-300 hover:text-white'
                }`}
              >
                {z === 'All' ? 'All Zones' : z}
              </button>
            ))}
          </div>
        </div>

        {/* Table Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          {visibleTables.map((table) => {
            const bill = calculateOrderTotals(table.items, settings, {
              serviceType: 'Dine-In',
              serviceChargePercent: 5,
            });
            const isSelected = selectedTable?.id === table.id;
            const statusClasses =
              table.status === 'Running'
                ? 'border-[#84CC16]/60 bg-[#141E12]/90'
                : table.status === 'Billed'
                  ? 'border-[#FFB800]/65 bg-[#231909]/80'
                  : 'border-white/10 bg-[#0D0F12] hover:border-slate-600';

            return (
              <button
                key={table.id}
                type="button"
                onClick={() => {
                  setSelectedTableId(table.id);
                  setTransferTargetId('');
                  setSettleDiscount(0);
                }}
                aria-label={`Select Table ${table.code} (${table.status})`}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${statusClasses} ${
                  isSelected ? 'ring-2 ring-[#84CC16] shadow-[0_0_24px_rgba(0,255,135,0.18)]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-xl font-extrabold text-white">{table.code}</p>
                    <p className="text-[11px] text-slate-400">{table.zone}</p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      table.status === 'Running'
                        ? 'text-[#84CC16]'
                        : table.status === 'Billed'
                          ? 'text-[#FFB800]'
                          : 'text-slate-400'
                    }`}
                  >
                    {table.status}
                  </span>
                </div>

                <div className="mt-4 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      <span className="tabular-nums">
                        {table.status === 'Vacant'
                          ? `${table.seats} seats`
                          : `${table.guestCount}/${table.seats} guests`}
                      </span>
                    </span>
                    {table.seatedAt && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {getMinutesSince(table.seatedAt)}m
                      </span>
                    )}
                  </div>

                  {table.status !== 'Vacant' ? (
                    <div className="flex items-center justify-between border-t border-white/10 pt-2">
                      <span className="font-mono text-[11px] text-slate-300">
                        {table.kotNumbers.length} KOT
                      </span>
                      <span className="font-mono tabular-nums text-sm font-extrabold text-[#FFB800]">
                        {formatINR(bill.grandTotal)}
                      </span>
                    </div>
                  ) : (
                    <p className="border-t border-white/10/90 pt-2 text-[11px] text-slate-400">
                      Captain: {table.captainName}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Selected Table Captain Service & Settlement Panel */}
      {selectedTable && selectedBill && (
        <div className="lg:col-span-5 rounded-2xl border border-[#84CC16]/25 bg-[#121519] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3.5">
            <div>
              <p className="font-mono text-xs font-bold text-[#84CC16]">
                Table {selectedTable.code} · {selectedTable.zone} · {selectedTable.status}
              </p>
              <h3 className="mt-0.5 font-display text-xl font-extrabold text-white">
                {selectedTable.customerName || `Table ${selectedTable.code} Service Desk`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onStartPunchForTable(selectedTable.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#84CC16] px-3.5 py-2 text-xs font-extrabold text-[#090A0C] hover:bg-[#A3E635] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Punch Order on {selectedTable.code}</span>
            </button>
          </div>

          {/* Guest & Captain Metadata */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="tbl-guest-name" className="block font-semibold text-slate-300">
                Diner Name
              </label>
              <input
                id="tbl-guest-name"
                type="text"
                value={selectedTable.customerName ?? ''}
                onChange={(e) =>
                  onUpdateTableMeta(selectedTable.id, { customerName: e.target.value })
                }
                placeholder={`Table ${selectedTable.code} Guest`}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tbl-guest-phone" className="block font-semibold text-slate-300">
                WhatsApp (for e-Bill)
              </label>
              <input
                id="tbl-guest-phone"
                type="tel"
                value={selectedTable.customerPhone ?? ''}
                onChange={(e) =>
                  onUpdateTableMeta(selectedTable.id, { customerPhone: e.target.value })
                }
                placeholder="9820XXXXXX"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 font-mono text-xs text-white placeholder:font-sans placeholder:text-slate-500 focus:border-[#84CC16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tbl-captain" className="block font-semibold text-slate-300">
                Assigned Captain
              </label>
              <select
                id="tbl-captain"
                value={selectedTable.captainName}
                onChange={(e) =>
                  onUpdateTableMeta(selectedTable.id, { captainName: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 text-xs text-white focus:border-[#84CC16] focus:outline-none"
              >
                {CAPTAIN_ROSTER.map((cap) => (
                  <option key={cap} value={cap}>
                    {cap}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tbl-covers" className="block font-semibold text-slate-300">
                Guests / Covers (Max {selectedTable.seats})
              </label>
              <input
                id="tbl-covers"
                type="number"
                min={1}
                max={selectedTable.seats + 2}
                value={selectedTable.guestCount || 2}
                onChange={(e) =>
                  onUpdateTableMeta(selectedTable.id, {
                    guestCount: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 font-mono text-xs text-white focus:border-[#84CC16] focus:outline-none"
              />
            </div>
          </div>

          {/* Instant Captain Quick-Fire KOT Bar */}
          <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3 space-y-2">
            <label htmlFor="quick-fire-dish" className="block text-xs font-semibold text-[#A3E635]">
              Captain Express KOT Punch
            </label>
            <div className="flex gap-2">
              <select
                id="quick-fire-dish"
                value={quickPickItemId}
                onChange={(e) => setQuickPickItemId(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#121519] px-2.5 py-2 text-xs text-white focus:border-[#84CC16] focus:outline-none"
              >
                {availableMenu.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.shortcode} — {m.name} ({formatINR(m.price)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleQuickAddDish}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF2E93] px-3 py-2 text-xs font-bold text-white hover:bg-pink-500 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ChefHat className="h-3.5 w-3.5" />
                <span>Fire KOT</span>
              </button>
            </div>
          </div>

          {/* Running KOT Items List */}
          {selectedTable.items.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#090A0C] p-5 text-center">
              <p className="text-sm font-bold text-white">Table {selectedTable.code} is Vacant</p>
              <p className="mt-1 text-xs text-slate-400">
                Use Captain Express KOT Punch above or open Quick Billing POS to seat guests and
                start a running order.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-b border-white/10 pb-1.5">
                  <span>Active KOTs: {selectedTable.kotNumbers.join(', ')}</span>
                  <span>{selectedBill.itemCount} items</span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs">
                  {selectedTable.items.map((item) => (
                    <div key={item.key} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-200">
                        <span className="font-mono text-[#A3E635] mr-1.5">{item.quantity}×</span>
                        {item.name}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#FFB800]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transfer Table Row */}
              {vacantTables.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <select
                    aria-label={`Shift Table ${selectedTable.code} to vacant table`}
                    value={transferTargetId}
                    onChange={(e) => setTransferTargetId(e.target.value)}
                    className="flex-1 rounded-lg border border-white/15 bg-[#090A0C] px-3 py-2 text-xs text-white focus:border-[#84CC16] focus:outline-none"
                  >
                    <option value="">Shift table to vacant table...</option>
                    {vacantTables.map((vt) => (
                      <option key={vt.id} value={vt.id}>
                        {vt.code} ({vt.zone} · {vt.seats} seats)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!transferTargetId}
                    onClick={() => {
                      if (!transferTargetId) return;
                      onTransferTable(selectedTable.id, transferTargetId);
                      setSelectedTableId(transferTargetId);
                      setTransferTargetId('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1A1E24] px-3 py-2 font-bold text-slate-200 hover:border-[#84CC16]/60 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>Shift</span>
                  </button>
                </div>
              )}

              {/* Settlement Controls */}
              <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3.5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(['UPI on WhatsApp', 'Cash on Delivery', 'Card on Delivery'] as PaymentMethod[]).map(
                      (mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSettlePayment(mode)}
                          className={`rounded-lg px-2.5 py-1.5 font-bold cursor-pointer ${
                            settlePayment === mode
                              ? 'bg-[#A3E635] text-[#090A0C]'
                              : 'bg-[#121519] text-slate-300 border border-white/10'
                          }`}
                        >
                          {mode.replace(' on Delivery', '').replace(' on WhatsApp', ' / WA')}
                        </button>
                      )
                    )}
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeServiceCharge}
                      onChange={(e) => setIncludeServiceCharge(e.target.checked)}
                      className="accent-[#84CC16]"
                    />
                    <span>5% Service Chg</span>
                  </label>
                </div>

                <div className="space-y-1 tabular-nums border-t border-white/10 pt-2">
                  <div className="flex justify-between text-slate-300">
                    <span>Food Subtotal</span>
                    <span className="font-mono">{formatINR(selectedBill.subtotal)}</span>
                  </div>
                  {selectedBill.serviceCharge > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Service Charge (5%)</span>
                      <span className="font-mono">{formatINR(selectedBill.serviceCharge)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>GST (5%: CGST + SGST)</span>
                    <span className="font-mono">{formatINR(selectedBill.totalTax)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-white pt-1">
                    <span>Table Grand Total</span>
                    <span className="font-mono text-[#FFB800]">
                      {formatINR(selectedBill.grandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateTableMeta(selectedTable.id, { status: 'Billed' })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FFB800]/50 bg-[#FFB800]/12 px-3 py-2.5 text-xs font-bold text-[#FFB800] hover:bg-[#FFB800]/20 cursor-pointer"
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  <span>Mark Bill Printed</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSettleTable({
                      tableId: selectedTable.id,
                      paymentMethod: settlePayment,
                      includeServiceCharge,
                      discountPercent: settleDiscount,
                      customerName: selectedTable.customerName,
                      customerPhone: selectedTable.customerPhone,
                    })
                  }
                  className="neon-btn-sheen inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25D366] to-[#84CC16] px-3 py-2.5 text-xs font-extrabold text-[#090A0C] shadow-[0_0_20px_rgba(0,229,255,0.25)] hover:brightness-105 cursor-pointer"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Settle &amp; WhatsApp Bill</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
