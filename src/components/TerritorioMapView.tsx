import React, { useState } from 'react';
import { ARGENTINA_PROVINCES } from '../data/argentina2027';
import type { MesaFiscal, ProvinceData, Puntero } from '../types/campaign';
import { ArgentinaMapSvg, type MapLayer } from './ArgentinaMapSvg';
import { TerritorialLeafletMap } from './TerritorialLeafletMap';

interface TerritorioMapViewProps {
  selectedProvince: ProvinceData;
  onSelectProvince: (id: string) => void;
  mesas: MesaFiscal[];
  punteros: Puntero[];
  isOnline: boolean;
}

export const TerritorioMapView: React.FC<TerritorioMapViewProps> = ({
  selectedProvince,
  onSelectProvince,
  mesas,
  punteros,
  isOnline,
}) => {
  const [layer, setLayer] = useState<MapLayer>('coverage');

  const mesaCoverageByProv: Record<string, number> = {};
  const punterosCountByProv: Record<string, number> = {};
  ARGENTINA_PROVINCES.forEach((p) => {
    const pm = mesas.filter((m) => m.provinceId === p.id);
    const cov = pm.filter((m) => m.status !== 'Sin Fiscal').length;
    mesaCoverageByProv[p.id] = pm.length > 0 ? Math.round((cov / pm.length) * 100) : 0;
    punterosCountByProv[p.id] = punteros.filter((pt) => pt.provinceId === p.id).length;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Georreferenciación Territorial · {selectedProvince.region}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Mapas de Territorio, Circuitos y Escuelas — {selectedProvince.name}
          </h1>
        </div>
        <select
          value={selectedProvince.id}
          onChange={(e) => onSelectProvince(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-medium"
        >
          {ARGENTINA_PROVINCES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Selector Nacional (24)
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                { id: 'coverage', label: 'Fiscales' },
                { id: 'intent', label: 'Intención' },
                { id: 'calendar', label: 'Calendario' },
                { id: 'sentiment', label: 'Humor' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLayer(l.id)}
                className={`min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                  layer === l.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <ArgentinaMapSvg
            provinces={ARGENTINA_PROVINCES}
            selectedProvinceId={selectedProvince.id}
            onSelectProvince={onSelectProvince}
            layer={layer}
            mesaCoverageByProv={mesaCoverageByProv}
            punterosCountByProv={punterosCountByProv}
          />
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Mapa Interactivo de Distritos Clave y Escuelas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Círculos grandes = Distritos prioritarios · Puntos = Escuelas (Verde cubierta, Rojo sin fiscal)
              </p>
            </div>
          </div>
          <TerritorialLeafletMap
            province={selectedProvince}
            mesas={mesas}
            punteros={punteros}
            isOnline={isOnline}
          />
        </div>
      </div>
    </div>
  );
};
