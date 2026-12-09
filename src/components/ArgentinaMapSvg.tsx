import React from 'react';
import type { ProvinceData } from '../types/campaign';

export type MapLayer = 'coverage' | 'intent' | 'calendar' | 'sentiment';

interface ArgentinaMapSvgProps {
  provinces: ProvinceData[];
  selectedProvinceId: string;
  onSelectProvince: (id: string) => void;
  layer: MapLayer;
  mesaCoverageByProv: Record<string, number>;
  punterosCountByProv: Record<string, number>;
}

// Geographically ordered cartogram coordinates (col, row) preserving exact Argentine north-to-south & west-to-east topology
// so all 24 jurisdictions (including CABA, Tucumán, and Tierra del Fuego) have >= 44px touch hitboxes!
const ARGENTINA_GRID: Array<{ id: string; col: number; row: number; spanCol?: number; spanRow?: number }> = [
  // Row 0 (Norte)
  { id: 'juj', col: 1, row: 0 },
  { id: 'sal', col: 2, row: 0 },
  { id: 'for', col: 3, row: 0 },
  // Row 1
  { id: 'cat', col: 1, row: 1 },
  { id: 'tuc', col: 2, row: 1 },
  { id: 'cha', col: 3, row: 1 },
  { id: 'mis', col: 4, row: 1 },
  // Row 2
  { id: 'lr', col: 1, row: 2 },
  { id: 'sde', col: 2, row: 2 },
  { id: 'cor', col: 3, row: 2 },
  // Row 3
  { id: 'sj', col: 0, row: 3 },
  { id: 'cba', col: 1, row: 3 },
  { id: 'sf', col: 2, row: 3 },
  { id: 'er', col: 3, row: 3 },
  // Row 4
  { id: 'mza', col: 0, row: 4 },
  { id: 'sl', col: 1, row: 4 },
  { id: 'pba', col: 2, row: 4 },
  { id: 'caba', col: 3, row: 4 },
  // Row 5
  { id: 'nqn', col: 0, row: 5 },
  { id: 'lp', col: 1, row: 5 },
  { id: 'rn', col: 2, row: 5 },
  // Row 6
  { id: 'chb', col: 1, row: 6 },
  // Row 7
  { id: 'sc', col: 1, row: 7 },
  // Row 8
  { id: 'tdf', col: 1, row: 8 },
];

export const ArgentinaMapSvg: React.FC<ArgentinaMapSvgProps> = ({
  provinces,
  selectedProvinceId,
  onSelectProvince,
  layer,
  mesaCoverageByProv,
  punterosCountByProv,
}) => {
  const provMap = new Map(provinces.map((p) => [p.id, p]));

  const getTileStyle = (prov: ProvinceData, isSelected: boolean) => {
    if (isSelected) {
      return 'bg-sky-700 text-white border-sky-900 dark:bg-sky-600 dark:border-sky-300 shadow-sm';
    }
    if (layer === 'calendar') {
      return prov.isDesdoblada
        ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
    }
    if (layer === 'sentiment') {
      const s = prov.sentimentScore;
      if (s >= 18) return 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800';
      if (s >= 13) return 'bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800';
      return 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800';
    }
    if (layer === 'coverage') {
      const cov = mesaCoverageByProv[prov.id] ?? 0;
      if (cov >= 80) return 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800';
      if (cov >= 40) return 'bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800';
      return 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700';
    }
    // intent
    const intent = prov.baselineIntentPct;
    if (intent >= 34) return 'bg-sky-100 text-sky-950 border-sky-300 hover:bg-sky-200 dark:bg-sky-900/50 dark:text-sky-100 dark:border-sky-700';
    if (intent >= 32) return 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-200 dark:border-sky-800';
    return 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
  };

  const getTileMetric = (prov: ProvinceData) => {
    if (layer === 'calendar') return prov.isDesdoblada ? 'Desdobl.' : 'Oct 27';
    if (layer === 'sentiment') return `+${prov.sentimentScore}`;
    if (layer === 'coverage') {
      const punteros = punterosCountByProv[prov.id] ?? 0;
      const cov = mesaCoverageByProv[prov.id] ?? 0;
      return `${cov}% · ${punteros}p`;
    }
    return `${prov.baselineIntentPct.toFixed(1)}%`;
  };

  return (
    <div className="w-full">
      <div
        className="grid grid-cols-5 gap-1.5 sm:gap-2 max-w-md mx-auto select-none"
        role="group"
        aria-label="Mapa interactivo de las 24 jurisdicciones de Argentina"
      >
        {ARGENTINA_GRID.map((cell) => {
          const prov = provMap.get(cell.id);
          if (!prov) return null;
          const isSelected = prov.id === selectedProvinceId;
          return (
            <button
              key={prov.id}
              type="button"
              onClick={() => onSelectProvince(prov.id)}
              style={{
                gridColumnStart: cell.col + 1,
                gridRowStart: cell.row + 1,
              }}
              title={`${prov.name} — ${prov.calendar2027}`}
              className={`min-h-[46px] px-1.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${getTileStyle(
                prov,
                isSelected
              )}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold tracking-tight leading-none">{prov.code}</span>
                {prov.renewsNationalSenate2027 && (
                  <span
                    className={`text-[9px] font-mono leading-none ${
                      isSelected ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                    title="Renueva Senado Nacional en 2027"
                  >
                    SN
                  </span>
                )}
              </div>
              <div
                className={`mt-1 text-[10px] font-mono tabular-nums leading-none truncate ${
                  isSelected ? 'text-sky-100' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {getTileMetric(prov)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>SN = Renueva Senadores Nacionales 2027 (8 distritos)</span>
        <span className="font-mono tabular-nums">24 Jurisdicciones</span>
      </div>
    </div>
  );
};
