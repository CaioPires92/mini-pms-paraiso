import React, { useState, useMemo, useRef, useLayoutEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Calendar, LogIn, LogOut } from 'lucide-react';
import { usePms } from '../context/PmsContext';
import {
  getTodaySaoPaulo,
  generateDateRange,
  addDays,
  getWeekdayShortBR,
  getDayNumber,
  getMonthShortBR,
  calculateDailyCount,
  formatDateBR,
  getDayOffset,
} from '../lib/dateUtils';
import { Accommodation } from '../types';
import { formatCurrencyBRL } from '../lib/currencyUtils';

type ViewPeriodDays = 7 | 15 | 30 | 60;

// Largura mínima de cada dia: abaixo disso o mapa rola para o lado.
const MIN_COL: Record<ViewPeriodDays, number> = { 7: 90, 15: 56, 30: 36, 60: 34 };
const MAX_COL = 160;
const ROW_H = 34; // altura de cada chalé (px)

/** Mede a largura do elemento para as colunas ocuparem a tela inteira. */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Sábado ou domingo, para sombrear a coluna. */
function isWeekend(dStr: string) {
  const [y, m, d] = dStr.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return wd === 0 || wd === 6;
}

export const OccupancyMapView: React.FC = () => {
  const { accommodations, reservations, openReservationDetails, openNewReservationModal } = usePms();

  const today = getTodaySaoPaulo();
  const [viewDays, setViewDays] = useState<ViewPeriodDays>(30);
  // Começa ontem, para "hoje" aparecer com contexto
  const [startDate, setStartDate] = useState<string>(() => addDays(today, -1));
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const [gridRef, gridWidth] = useElementWidth<HTMLDivElement>();

  const dateRange = useMemo(() => generateDateRange(startDate, viewDays), [startDate, viewDays]);

  // Coluna do nome: estreita no celular
  const labelW = gridWidth && gridWidth < 640 ? 112 : 176;
  const fitted = gridWidth ? Math.floor((gridWidth - labelW) / viewDays) : MIN_COL[viewDays];
  const colWidth = Math.min(MAX_COL, Math.max(MIN_COL[viewDays], fitted));
  const totalGridWidth = dateRange.length * colWidth;
  const compact = colWidth < 52;

  const shiftBy = viewDays >= 30 ? 15 : viewDays === 15 ? 7 : 3;
  const handlePrev = () => setStartDate((prev) => addDays(prev, -shiftBy));
  const handleNext = () => setStartDate((prev) => addDays(prev, shiftBy));
  const handleToday = () => setStartDate(addDays(today, -1));

  const activeAccs = useMemo(() => accommodations.filter((a) => a.ativo), [accommodations]);
  const activeIds = useMemo(() => new Set(activeAccs.map((a) => a.id)), [activeAccs]);
  const liveReservations = useMemo(
    () => reservations.filter((r) => r.status !== 'Cancelada' && activeIds.has(r.accommodation_id)),
    [reservations, activeIds]
  );

  // Grupos por tipo, na ordem em que os chalés já estão
  const groups = useMemo(() => {
    const out: { tipo: string; accs: Accommodation[] }[] = [];
    for (const acc of activeAccs) {
      const tipo = acc.tipo?.trim() || 'Outros';
      const g = out.find((x) => x.tipo === tipo);
      if (g) g.accs.push(acc);
      else out.push({ tipo, accs: [acc] });
    }
    return out;
  }, [activeAccs]);

  // Chalés ocupados em cada noite visível
  const occupiedByDay = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    for (const d of dateRange) map[d] = new Set();
    for (const r of liveReservations) {
      for (const d of dateRange) {
        if (r.check_in <= d && r.check_out > d) map[d].add(r.accommodation_id);
      }
    }
    return map;
  }, [dateRange, liveReservations]);

  const totalUnits = activeAccs.length;
  const freeOf = (d: string, accs: Accommodation[]) => accs.filter((a) => !occupiedByDay[d]?.has(a.id)).length;

  const dayBg = (d: string) => (d === today ? 'bg-amber-50' : isWeekend(d) ? 'bg-stone-100/60' : '');

  return (
    <div className="space-y-3">
      {/* Barra de controles compacta */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-full bg-white p-0.5 ring-1 ring-stone-200">
          <button
            onClick={handlePrev}
            className="rounded-full p-1.5 text-stone-700 transition hover:bg-stone-100"
            title="Voltar período"
            aria-label="Voltar período"
          >
            <ChevronLeft className="h-4 w-4 stroke-[3]" />
          </button>
          <button
            onClick={handleToday}
            className="rounded-full bg-emerald-900 px-3 py-1 text-xs font-bold text-amber-300 transition hover:bg-emerald-700"
          >
            Hoje
          </button>
          <button
            onClick={handleNext}
            className="rounded-full p-1.5 text-stone-700 transition hover:bg-stone-100"
            title="Avançar período"
            aria-label="Avançar período"
          >
            <ChevronRight className="h-4 w-4 stroke-[3]" />
          </button>
        </div>

        <label className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs ring-1 ring-stone-200">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-emerald-800" />
          <span className="font-semibold text-stone-500">A partir de</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => e.target.value && setStartDate(e.target.value)}
            className="cursor-pointer border-none bg-transparent text-xs font-bold text-emerald-900 focus:outline-none"
          />
        </label>

        <div className="flex items-center rounded-full bg-white p-0.5 ring-1 ring-stone-200">
          {([7, 15, 30, 60] as ViewPeriodDays[]).map((days) => (
            <button
              key={days}
              onClick={() => setViewDays(days)}
              className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                viewDays === days ? 'bg-emerald-900 text-amber-300' : 'text-stone-600 hover:text-emerald-900'
              }`}
            >
              {days} dias
            </button>
          ))}
        </div>

        <div className="ml-auto hidden items-center gap-3 text-[11px] font-semibold text-stone-600 md:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-800" /> Hospedado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-300 ring-1 ring-amber-500" /> Chega hoje
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Sai hoje
          </span>
        </div>
      </div>

      {/* Mapa */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_4px_16px_rgba(12,34,16,0.05)]">
        <div ref={gridRef} className="relative overflow-x-auto">
          <div className="flex min-w-max flex-col">
            {/* Cabeçalho dos dias */}
            <div className="flex select-none border-b border-stone-200 bg-stone-50">
              <div
                style={{ width: labelW }}
                className="sticky left-0 z-30 flex shrink-0 items-end border-r border-stone-200 bg-stone-50 px-3 pb-1.5"
              >
                <span className="text-xs font-bold text-emerald-900">
                  {totalUnits} chalés
                </span>
              </div>
              <div className="flex shrink-0" style={{ width: totalGridWidth }}>
                {dateRange.map((d) => {
                  const isT = d === today;
                  const occ = occupiedByDay[d]?.size ?? 0;
                  const pct = totalUnits ? Math.round((occ / totalUnits) * 100) : 0;
                  return (
                    <div
                      key={d}
                      style={{ width: colWidth }}
                      title={`${formatDateBR(d)}: ${occ} de ${totalUnits} ocupados, ${totalUnits - occ} livres`}
                      className={`flex shrink-0 flex-col items-center border-r border-stone-200 px-0.5 py-1 leading-none ${
                        isT ? 'bg-emerald-900 text-amber-300' : isWeekend(d) ? 'bg-stone-100' : ''
                      }`}
                    >
                      <span className={`text-[9px] font-bold uppercase ${isT ? 'text-stone-100' : 'text-stone-500'}`}>
                        {getWeekdayShortBR(d).slice(0, 3)}
                      </span>
                      <span className={`mt-0.5 text-sm font-extrabold tabular-nums ${isT ? '' : 'text-emerald-900'}`}>
                        {getDayNumber(d)}
                      </span>
                      {!compact && (
                        <span className={`text-[9px] font-bold ${isT ? 'text-stone-100' : 'text-stone-500'}`}>
                          {getMonthShortBR(d)}
                        </span>
                      )}
                      <span
                        className={`mt-1 rounded px-1 py-px text-[9px] font-bold tabular-nums ${
                          isT
                            ? 'bg-amber-300 text-emerald-900'
                            : pct >= 100
                            ? 'bg-rose-100 text-rose-700'
                            : pct >= 70
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {groups.map((group) => {
              const isCollapsed = !!collapsed[group.tipo];
              return (
                <React.Fragment key={group.tipo}>
                  {/* Linha do tipo: vagas por noite */}
                  <div className="flex border-b border-stone-200 bg-stone-100">
                    <button
                      type="button"
                      onClick={() => setCollapsed((c) => ({ ...c, [group.tipo]: !c[group.tipo] }))}
                      style={{ width: labelW }}
                      className="sticky left-0 z-20 flex shrink-0 items-center justify-between gap-1 border-r border-stone-200 bg-stone-100 px-3 py-1.5 text-left"
                      aria-expanded={!isCollapsed}
                    >
                      <span title={group.tipo} className="line-clamp-2 text-[11px] font-extrabold leading-tight text-emerald-900">
                        {group.tipo}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-stone-500 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                      />
                    </button>
                    <div className="flex shrink-0" style={{ width: totalGridWidth }}>
                      {dateRange.map((d) => {
                        const free = freeOf(d, group.accs);
                        return (
                          <div
                            key={d}
                            style={{ width: colWidth }}
                            title={`${group.tipo}, ${formatDateBR(d)}: ${free} de ${group.accs.length} livres`}
                            className={`grid shrink-0 place-items-center border-r border-stone-200 py-1 ${
                              d === today ? 'bg-amber-100/70' : ''
                            }`}
                          >
                            <span
                              className={`min-w-[18px] rounded border px-1 text-center text-[10px] font-bold tabular-nums leading-4 ${
                                free === 0
                                  ? 'border-rose-300 bg-rose-50 text-rose-600'
                                  : 'border-emerald-300 bg-white text-emerald-700'
                              }`}
                            >
                              {free}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {!isCollapsed &&
                    group.accs.map((acc) => {
                      const accRes = liveReservations.filter((r) => r.accommodation_id === acc.id);
                      const occupiedToday = accRes.some((r) => r.check_in <= today && r.check_out > today);
                      return (
                        <div key={acc.id} className="flex border-b border-stone-200 last:border-b-0">
                          <div
                            style={{ width: labelW, height: ROW_H }}
                            className="sticky left-0 z-20 flex shrink-0 items-center gap-2 border-r border-stone-200 bg-white px-3"
                            title={occupiedToday ? 'Ocupado hoje' : 'Livre hoje'}
                          >
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${occupiedToday ? 'bg-amber-400' : 'bg-emerald-400'}`}
                            />
                            <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-stone-800 sm:text-xs">{acc.nome}</span>
                          </div>

                          <div className="relative flex shrink-0" style={{ width: totalGridWidth, height: ROW_H }}>
                            {dateRange.map((d) => (
                              <button
                                type="button"
                                key={d}
                                style={{ width: colWidth }}
                                className={`h-full shrink-0 border-r border-stone-200/70 transition-colors hover:bg-emerald-50 ${dayBg(d)}`}
                                onClick={() =>
                                  openNewReservationModal({
                                    accommodation_id: acc.id,
                                    check_in: d,
                                    check_out: addDays(d, 1),
                                  })
                                }
                                title={`Reservar ${acc.nome} a partir de ${formatDateBR(d)}`}
                                aria-label={`Reservar ${acc.nome} a partir de ${formatDateBR(d)}`}
                              />
                            ))}

                            {/* Reservas: entram às 14h (meio do dia) e saem às 12h (meio do dia) */}
                            {accRes.map((res) => {
                              const totalCols = dateRange.length;
                              const inOffset = getDayOffset(res.check_in, dateRange[0]);
                              const outOffset = getDayOffset(res.check_out, dateRange[0]);
                              const startU = inOffset < 0 ? 0 : inOffset + 0.5;
                              const endU = outOffset >= totalCols ? totalCols : outOffset + 0.5;
                              if (endU <= 0 || startU >= totalCols || endU <= startU) return null;

                              const leftPx = startU * colWidth + 1;
                              const widthPx = Math.max((endU - startU) * colWidth - 2, 14);
                              const inToday = res.check_in === today;
                              const outToday = res.check_out === today;
                              const theme = inToday
                                ? 'bg-amber-300 text-emerald-900 hover:bg-amber-200'
                                : outToday
                                ? 'bg-indigo-500 text-white hover:bg-indigo-600'
                                : 'bg-emerald-800 text-stone-50 hover:bg-emerald-700';
                              const nights = calculateDailyCount(res.check_in, res.check_out);

                              return (
                                <button
                                  type="button"
                                  key={res.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openReservationDetails(res);
                                  }}
                                  style={{ left: leftPx, width: widthPx, top: 4, bottom: 4 }}
                                  className={`absolute z-10 flex items-center gap-1 overflow-hidden rounded-md px-1.5 text-left text-[11px] font-semibold leading-none shadow-sm transition-colors ${theme} ${
                                    inOffset < 0 ? 'rounded-l-none' : ''
                                  } ${outOffset >= totalCols ? 'rounded-r-none' : ''}`}
                                  title={`${res.guest_name}\nEntrada: ${formatDateBR(res.check_in)} às 14h\nSaída: ${formatDateBR(res.check_out)} às 12h\nDiárias: ${nights}\nValor: ${formatCurrencyBRL(res.total_value)}`}
                                >
                                  {inToday && widthPx > 40 && <LogIn className="h-3 w-3 shrink-0" />}
                                  {outToday && widthPx > 40 && <LogOut className="h-3 w-3 shrink-0" />}
                                  <span className="truncate">{res.guest_name}</span>
                                  {widthPx > 110 && (
                                    <span className="ml-auto shrink-0 rounded bg-black/15 px-1 py-0.5 text-[9px] tabular-nums">
                                      {nights}d
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-stone-500 sm:hidden">Arraste para o lado para ver mais dias.</p>
    </div>
  );
};
