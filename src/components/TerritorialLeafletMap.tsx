import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { MesaFiscal, ProvinceData, Puntero } from '../types/campaign';

interface TerritorialLeafletMapProps {
  province: ProvinceData;
  mesas: MesaFiscal[];
  punteros: Puntero[];
  isOnline: boolean;
  onSelectMesa?: (mesa: MesaFiscal) => void;
}

export const TerritorialLeafletMap: React.FC<TerritorialLeafletMapProps> = ({
  province,
  mesas,
  punteros,
  isOnline,
  onSelectMesa,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [province.lat, province.lng],
      zoom: province.id === 'caba' ? 12 : 7,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    const zoom = province.id === 'caba' ? 12 : province.id === 'pba' ? 7 : 7;
    map.setView([province.lat, province.lng], zoom, { animate: true });
    group.clearLayers();

    // Key electoral districts markers
    province.keyDistricts.forEach((d) => {
      const color =
        d.priority === 'Alta' ? '#DC2626' : d.priority === 'Media' ? '#D97706' : '#0284C7';
      const circle = L.circleMarker([d.lat, d.lng], {
        radius: 10,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.25,
      });
      circle.bindPopup(
        `<div style="font-family:sans-serif;min-width:180px;">
          <strong style="font-size:13px;">${d.name}</strong><br/>
          <span style="font-size:12px;color:#475569;">Prioridad: ${d.priority}</span><br/>
          <span style="font-size:12px;font-family:monospace;">${d.mesas.toLocaleString('es-AR')} mesas · ${d.electores.toLocaleString('es-AR')} electores</span>
        </div>`
      );
      circle.addTo(group);
    });

    // Mesas / Schools markers
    mesas
      .filter((m) => m.provinceId === province.id)
      .forEach((m) => {
        const isCovered = m.status !== 'Sin Fiscal' && m.status !== 'Incidencia';
        const color = m.status === 'Sin Fiscal' ? '#DC2626' : isCovered ? '#16A34A' : '#D97706';
        const marker = L.circleMarker([m.lat, m.lng], {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        });
        const cleanPhone = m.fiscalPhone.replace(/[^\d]/g, '');
        const waLink = cleanPhone ? `https://wa.me/${cleanPhone}` : '';
        marker.bindPopup(
          `<div style="font-family:sans-serif;min-width:200px;">
            <div style="font-size:11px;color:#64748B;">Mesa ${m.mesaNumber} · ${m.status}</div>
            <strong style="font-size:13px;">${m.escuela}</strong><br/>
            <span style="font-size:12px;color:#475569;">${m.escuelaAddress}</span><br/>
            <div style="margin-top:6px;font-size:12px;">
              ${m.fiscalName ? `Fiscal: <strong>${m.fiscalName}</strong>` : '<strong style="color:#DC2626;">Sin fiscal asignado</strong>'}
            </div>
            ${
              waLink
                ? `<a href="${waLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;padding:4px 8px;background:#0369A1;color:#fff;border-radius:6px;text-decoration:none;font-size:11px;">WhatsApp Fiscal</a>`
                : ''
            }
          </div>`
        );
        marker.on('click', () => {
          onSelectMesa?.(m);
        });
        marker.addTo(group);
      });
  }, [province, mesas, punteros, onSelectMesa]);

  const provMesas = mesas.filter((m) => m.provinceId === province.id);
  const provPunteros = punteros.filter((p) => p.provinceId === province.id);

  return (
    <div className="space-y-3">
      <div className="relative w-full h-[340px] sm:h-[400px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
        <div ref={containerRef} className="w-full h-full" />
        {!isOnline && (
          <div className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium shadow">
            Modo Offline · Tiles cacheados / Vista táctica local
          </div>
        )}
      </div>

      {/* Offline-guaranteed tactical breakdown of key districts & schools */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {province.keyDistricts.map((d) => {
          const districtPunteros = provPunteros.filter((p) => p.district === d.name).length;
          const districtMesas = provMesas.filter((m) => m.district === d.name);
          const covered = districtMesas.filter((m) => m.status !== 'Sin Fiscal').length;
          return (
            <div
              key={d.name}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {d.name}
                </span>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    d.priority === 'Alta'
                      ? 'text-red-600 dark:text-red-400'
                      : d.priority === 'Media'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {d.priority}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>{d.mesas.toLocaleString('es-AR')} mesas</span>
                <span aria-hidden="true">·</span>
                <span>{districtPunteros} punteros</span>
                <span aria-hidden="true">·</span>
                <span>{covered}/{districtMesas.length} escuelas test</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
