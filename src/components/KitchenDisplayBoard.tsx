import { useMemo, useState } from 'react';
import { Check, CheckCircle2, ChefHat, Clock, Flame } from 'lucide-react';
import type { KotStatus, KotTicket } from '../types/pos';
import { getKitchenStation } from '../utils/service';

interface KitchenDisplayBoardProps {
  kots: KotTicket[];
  onToggleKotItemReady: (kotId: string, itemKey: string) => void;
  onUpdateKotStatus: (kotId: string, status: KotStatus) => void;
}

type StationFilter = 'All Stations' | 'Tandoor & Grill' | 'Raw Bar' | 'Fry & Curry' | 'Tiki Bar';

const STATIONS: StationFilter[] = [
  'All Stations',
  'Tandoor & Grill',
  'Raw Bar',
  'Fry & Curry',
  'Tiki Bar',
];

function elapsedMinutes(iso: string): number {
  return Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
}

export function KitchenDisplayBoard({
  kots,
  onToggleKotItemReady,
  onUpdateKotStatus,
}: KitchenDisplayBoardProps) {
  const [station, setStation] = useState<StationFilter>('All Stations');
  const [showServed, setShowServed] = useState(false);

  const visibleKots = useMemo(() => {
    return kots.filter((kot) => {
      if (!showServed && kot.status === 'Served') return false;
      if (showServed && kot.status !== 'Served') return false;
      if (station === 'All Stations') return true;
      return kot.items.some((item) => getKitchenStation(item.category) === station);
    });
  }, [kots, station, showServed]);

  const activeCount = kots.filter((k) => k.status !== 'Served').length;
  const servedCount = kots.filter((k) => k.status === 'Served').length;

  return (
    <div className="space-y-5">
      {/* KDS Station Filter Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStation(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                station === st
                  ? 'bg-[#FF2E93] text-white'
                  : 'border border-white/10 bg-[#121519] text-slate-300 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-[#121519] p-1 text-xs font-bold self-start">
          <button
            type="button"
            onClick={() => setShowServed(false)}
            className={`rounded-lg px-3 py-1.5 cursor-pointer ${
              !showServed ? 'bg-[#84CC16] text-[#090A0C]' : 'text-slate-300 hover:text-white'
            }`}
          >
            Active Kitchen ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setShowServed(true)}
            className={`rounded-lg px-3 py-1.5 cursor-pointer ${
              showServed ? 'bg-[#A3E635] text-[#090A0C]' : 'text-slate-300 hover:text-white'
            }`}
          >
            Bumped / Served ({servedCount})
          </button>
        </div>
      </div>

      {visibleKots.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121519] py-14 text-center">
          <ChefHat className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 font-display text-lg font-bold text-white">
            {showServed ? 'No bumped KOT tickets yet' : 'Kitchen rail is clear'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            New Dine-In, Delivery, and Takeaway KOTs appear here immediately when fired.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleKots.map((kot) => {
            const mins = elapsedMinutes(kot.createdAt);
            const urgent = mins >= 18 && kot.status !== 'Ready' && kot.status !== 'Served';
            const readyCount = kot.items.filter((i) => i.ready).length;

            return (
              <article
                key={kot.id}
                className={`flex flex-col justify-between rounded-2xl border bg-[#121519] overflow-hidden ${
                  kot.status === 'Ready'
                    ? 'border-[#A3E635]/60'
                    : urgent
                      ? 'border-[#FF2E93]/70'
                      : 'border-white/10'
                }`}
              >
                {/* Ticket Top Strip */}
                <div className="flex items-start justify-between gap-2 border-b border-white/10 bg-[#0C0E11] px-4 py-3">
                  <div>
                    <p className="font-mono text-xs font-extrabold text-[#84CC16]">
                      {kot.kotNumber} · {kot.serviceType}
                      {kot.tableCode ? ` (${kot.tableCode})` : ''}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-white">{kot.customerName}</p>
                    {kot.captainOrRider && (
                      <p className="text-[11px] text-slate-400">Staff: {kot.captainOrRider}</p>
                    )}
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                        urgent ? 'text-[#FF2E93]' : 'text-[#FFB800]'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {mins}m
                    </span>
                    <p
                      className={`mt-0.5 text-[11px] font-bold ${
                        kot.status === 'Ready'
                          ? 'text-[#A3E635]'
                          : kot.status === 'Cooking'
                            ? 'text-[#84CC16]'
                            : kot.status === 'Served'
                              ? 'text-slate-400'
                              : 'text-[#FFB800]'
                      }`}
                    >
                      {kot.status}
                    </p>
                  </div>
                </div>

                {/* Dish Checklist */}
                <div className="flex-1 p-4 space-y-2">
                  {kot.items.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onToggleKotItemReady(kot.id, item.key)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        item.ready
                          ? 'border-[#A3E635]/40 bg-[#A3E635]/10 text-slate-300'
                          : 'border-white/10 bg-[#0D0F12] text-white hover:border-white/15'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          item.ready
                            ? 'border-[#A3E635] bg-[#A3E635] text-[#090A0C]'
                            : 'border-slate-600'
                        }`}
                      >
                        {item.ready && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-bold ${item.ready ? 'line-through opacity-75' : ''}`}>
                          <span className="font-mono text-[#FFB800] mr-1.5">{item.quantity}×</span>
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {item.shortcode} · {item.portion} · {item.spice}
                          {item.spice === 'Fiery Neon' && (
                            <Flame className="inline ml-1 h-3 w-3 text-[#FF2E93]" />
                          )}
                        </p>
                        {item.note && (
                          <p className="mt-0.5 text-[11px] text-amber-300">Note: {item.note}</p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Ticket Footer Action */}
                <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    Plated {readyCount}/{kot.items.length}
                  </span>

                  {kot.status === 'Queued' && (
                    <button
                      type="button"
                      onClick={() => onUpdateKotStatus(kot.id, 'Cooking')}
                      className="rounded-lg bg-[#FFB800] px-3 py-1.5 text-xs font-extrabold text-[#090A0C] hover:brightness-110 cursor-pointer"
                    >
                      Start Fire
                    </button>
                  )}
                  {kot.status === 'Cooking' && (
                    <button
                      type="button"
                      onClick={() => onUpdateKotStatus(kot.id, 'Ready')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#A3E635] px-3 py-1.5 text-xs font-extrabold text-[#090A0C] hover:brightness-110 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Mark Ready to Serve</span>
                    </button>
                  )}
                  {kot.status === 'Ready' && (
                    <button
                      type="button"
                      onClick={() => onUpdateKotStatus(kot.id, 'Served')}
                      className="rounded-lg bg-[#84CC16] px-3 py-1.5 text-xs font-extrabold text-[#090A0C] hover:bg-[#A3E635] cursor-pointer"
                    >
                      Bump Ticket
                    </button>
                  )}
                  {kot.status === 'Served' && (
                    <span className="text-xs font-semibold text-[#A3E635]">Completed</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
