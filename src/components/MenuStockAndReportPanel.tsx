import { useMemo, useState } from 'react';
import { ExternalLink, MessageCircle, Search } from 'lucide-react';
import type { DeliveryOrder, MenuItem, ServiceType, StoreSettings } from '../types/pos';
import { buildWhatsAppUrl, formatINR } from '../utils/billing';
import { computeZReportSummary } from '../utils/service';

interface MenuStockAndReportPanelProps {
  menu: MenuItem[];
  unavailableItemIds: string[];
  orders: DeliveryOrder[];
  settings: StoreSettings;
  onToggleItemAvailability: (itemId: string) => void;
}

export function MenuStockAndReportPanel({
  menu,
  unavailableItemIds,
  orders,
  settings,
  onToggleItemAvailability,
}: MenuStockAndReportPanelProps) {
  const [stockSearch, setStockSearch] = useState('');

  const report = useMemo(() => computeZReportSummary(orders), [orders]);

  const filteredMenu = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return menu;
    return menu.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.shortcode.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [menu, stockSearch]);

  const zReportText = [
    `*${settings.restaurantName.toUpperCase()} — DAY-END Z-REPORT*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `Valid Bills: ${report.totalBills} (Cancelled: ${report.cancelledBills})`,
    `Gross Revenue: *${formatINR(report.grossRevenue)}*`,
    `Settled Paid: ${formatINR(report.paidAmount)} | Unpaid: ${formatINR(report.unpaidAmount)}`,
    `Total GST (5%): ${formatINR(report.totalGst)}`,
    `Service Charge: ${formatINR(report.totalServiceCharge)}`,
    `Discounts Given: ${formatINR(report.totalDiscounts)}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `Dine-In: ${report.byServiceType['Dine-In'].count} bills (${formatINR(report.byServiceType['Dine-In'].revenue)})`,
    `Delivery: ${report.byServiceType.Delivery.count} bills (${formatINR(report.byServiceType.Delivery.revenue)})`,
    `Takeaway: ${report.byServiceType.Takeaway.count} bills (${formatINR(report.byServiceType.Takeaway.revenue)})`,
  ].join('\n');

  const zReportWaUrl = buildWhatsAppUrl(settings.whatsappNumber, zReportText);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left: Day-End Z-Report & Payment Reconciliation */}
      <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#121519] p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold text-[#FFB800]">Petpooja Day-End Settlement</p>
            <h2 className="mt-0.5 font-display text-lg font-extrabold text-white">
              Live Z-Report &amp; Channel Breakdown
            </h2>
          </div>

          <a
            href={zReportWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#25D366]/50 bg-[#25D366]/15 px-3.5 py-2 text-xs font-bold text-[#A3E635] hover:bg-[#25D366]/25 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp Z-Report</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Service Channel Table */}
        <div>
          <h3 className="text-xs font-bold text-slate-300 mb-2.5">Sales by Service Channel</h3>
          <div className="rounded-xl border border-white/10 bg-[#090A0C] divide-y divide-white/10/90 text-xs tabular-nums">
            {(['Dine-In', 'Delivery', 'Takeaway'] as ServiceType[]).map((svc) => (
              <div key={svc} className="flex items-center justify-between px-4 py-3">
                <span className="font-bold text-white">{svc}</span>
                <div className="flex items-center gap-5">
                  <span className="font-mono text-slate-400">
                    {report.byServiceType[svc].count} bills
                  </span>
                  <span className="min-w-20 text-right font-mono font-bold text-[#84CC16]">
                    {formatINR(report.byServiceType[svc].revenue)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Reconciliation Table */}
        <div>
          <h3 className="text-xs font-bold text-slate-300 mb-2.5">Payment Mode Reconciliation</h3>
          <div className="rounded-xl border border-white/10 bg-[#090A0C] divide-y divide-white/10/90 text-xs tabular-nums">
            {Object.entries(report.byPaymentMethod).map(([mode, stat]) => (
              <div key={mode} className="flex items-center justify-between px-4 py-3">
                <span className="font-semibold text-slate-200">{mode}</span>
                <div className="flex items-center gap-5">
                  <span className="font-mono text-slate-400">{stat.count} bills</span>
                  <span className="min-w-20 text-right font-mono font-bold text-[#FFB800]">
                    {formatINR(stat.revenue)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tax & Settlement Totals */}
        <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
          <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3.5">
            <p className="text-slate-400">Settled / Paid</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-[#A3E635]">
              {formatINR(report.paidAmount)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3.5">
            <p className="text-slate-400">Pending Collection</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-[#FF2E93]">
              {formatINR(report.unpaidAmount)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3.5">
            <p className="text-slate-400">Total GST (5%)</p>
            <p className="mt-1 font-mono text-base font-bold text-white">
              {formatINR(report.totalGst)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#090A0C] p-3.5">
            <p className="text-slate-400">Discounts · Service Chg</p>
            <p className="mt-1 font-mono text-base font-bold text-slate-200">
              {formatINR(report.totalDiscounts)} · {formatINR(report.totalServiceCharge)}
            </p>
          </div>
        </div>
      </div>

      {/* Right: Live 86 / Out-of-Stock Menu Control */}
      <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#121519] p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold text-[#84CC16]">Live Storefront &amp; POS Sync</p>
            <h2 className="mt-0.5 font-display text-lg font-extrabold text-white">
              Menu Item Availability (86 Control)
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-slate-300 tabular-nums">
            {menu.length - unavailableItemIds.length}/{menu.length} Available
          </span>
        </div>

        <div className="relative">
          <label htmlFor="stock-search" className="sr-only">
            Search seafood items to toggle stock
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="stock-search"
            type="search"
            value={stockSearch}
            onChange={(e) => setStockSearch(e.target.value)}
            placeholder="Search dish or shortcode (F01, P02)..."
            className="w-full rounded-xl border border-white/15 bg-[#090A0C] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#84CC16] focus:outline-none"
          />
        </div>

        <div className="divide-y divide-white/10/80 rounded-xl border border-white/10 bg-[#090A0C] max-h-[440px] overflow-y-auto">
          {filteredMenu.map((item) => {
            const isOut = unavailableItemIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-white">
                    <span className="font-mono text-[#A3E635] mr-1.5">{item.shortcode}</span>
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {item.category} · <span className="font-mono">{formatINR(item.price)}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleItemAvailability(item.id)}
                  aria-label={`Toggle availability for ${item.name}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isOut
                      ? 'border border-rose-500/50 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                      : 'border border-[#A3E635]/50 bg-[#A3E635]/15 text-[#A3E635] hover:bg-[#A3E635]/25'
                  }`}
                >
                  {isOut ? 'Sold Out (86)' : 'In Stock'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
