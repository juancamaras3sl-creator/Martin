import React, { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  ExternalLink,
  MapPin,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { ARGENTINA_PROVINCES, CANDIDACY_CATEGORIES } from '../data/argentina2027';
import type {
  AppSection,
  CandidacyCategory,
  CandidateProfile,
  MesaFiscal,
  ProvinceData,
  Puntero,
  RelevamientoEntry,
} from '../types/campaign';
import { ArgentinaMapSvg, type MapLayer } from './ArgentinaMapSvg';

interface DashboardViewProps {
  profile: CandidateProfile;
  selectedProvince: ProvinceData;
  onSelectProvince: (id: string) => void;
  selectedCategory: CandidacyCategory;
  onSelectCategory: (cat: CandidacyCategory) => void;
  punteros: Puntero[];
  mesas: MesaFiscal[];
  relevamientos: RelevamientoEntry[];
  onNavigate: (section: AppSection) => void;
  accentHex: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  selectedProvince,
  onSelectProvince,
  selectedCategory,
  onSelectCategory,
  punteros,
  mesas,
  relevamientos,
  onNavigate,
  accentHex,
}) => {
  const [mapLayer, setMapLayer] = useState<MapLayer>('intent');
  const [bannerError, setBannerError] = useState(false);

  const categoryMeta =
    CANDIDACY_CATEGORIES.find((c) => c.id === selectedCategory) || CANDIDACY_CATEGORIES[0];

  const provPunteros = punteros.filter((p) => p.provinceId === selectedProvince.id);
  const totalCommitted = provPunteros.reduce((acc, p) => acc + p.committedVotes, 0);
  const totalTarget = provPunteros.reduce((acc, p) => acc + p.targetVotes, 0);

  const provMesas = mesas.filter((m) => m.provinceId === selectedProvince.id);
  const coveredMesas = provMesas.filter((m) => m.status !== 'Sin Fiscal').length;
  const coveragePct =
    provMesas.length > 0 ? Math.round((coveredMesas / provMesas.length) * 100) : 0;

  const provRelevamientos = relevamientos.filter((r) => r.provinceId === selectedProvince.id);

  // Compute per-province aggregates for map coloring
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
      {/* Category & Province Control Strip */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {profile.partyName} · Elecciones Argentina 2027 · {selectedProvince.region}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Comando {selectedCategory} — {selectedProvince.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              {categoryMeta.electoralFormula}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Jurisdicción (24)</span>
              <select
                value={selectedProvince.id}
                onChange={(e) => onSelectProvince(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {ARGENTINA_PROVINCES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => onNavigate('inteligencia')}
              style={{ backgroundColor: accentHex }}
              className="min-h-[44px] sm:mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Analizar Distrito con IA
            </button>
          </div>
        </div>

        {/* Candidacy Category Segmented Control */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Categoría electoral en foco
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Mandato {categoryMeta.mandateYears} años
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            {CANDIDACY_CATEGORIES.map((cat) => {
              const active = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`flex-1 min-w-[110px] min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat.id}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Padrón Estimado 2027</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {selectedProvince.padron2027.toLocaleString('es-AR')}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {selectedProvince.mesasCount.toLocaleString('es-AR')} mesas · {selectedProvince.municipiosCount} municipios/comunas
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Intención Base e Indecisos</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {selectedProvince.baselineIntentPct.toFixed(1)}%
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {selectedProvince.undecidedPct.toFixed(1)}% indecisos · Sentimiento +{selectedProvince.sentimentScore}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Red de Punteros ({selectedProvince.code})</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {totalCommitted.toLocaleString('es-AR')}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
              {' '}
              / {totalTarget.toLocaleString('es-AR')}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {provPunteros.length} referentes activos · {provRelevamientos.length} relevamientos
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Cobertura Mesas Testigo</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {coveragePct}%
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {coveredMesas} de {provMesas.length} escuelas monitoreadas
          </div>
        </div>
      </section>

      {/* Main 2-Column Split: Interactive 24-Province Map + Provincial Electoral Dossier */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 24-Province Map */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Mapa Federal de 24 Distritos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Toca cualquier provincia para cambiar todo el comando
              </p>
            </div>
          </div>

          {/* Layer Segmented Filter */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-4">
            {(
              [
                { id: 'intent', label: 'Intención' },
                { id: 'coverage', label: 'Fiscales' },
                { id: 'calendar', label: 'Calendario' },
                { id: 'sentiment', label: 'Humor' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMapLayer(item.id)}
                className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  mapLayer === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <ArgentinaMapSvg
            provinces={ARGENTINA_PROVINCES}
            selectedProvinceId={selectedProvince.id}
            onSelectProvince={onSelectProvince}
            layer={mapLayer}
            mesaCoverageByProv={mesaCoverageByProv}
            punterosCountByProv={punterosCountByProv}
          />
        </div>

        {/* Right: Provincial Dossier + Newspapers + Category BUP Impact */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Capital: {selectedProvince.capital} · {selectedProvince.seccionesSummary}
                </div>
                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                  Radiografía Electoral 2027 — {selectedProvince.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('territorio')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Abrir Mapa Detallado
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Calendario 2027</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {selectedProvince.calendar2027}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Sistema de Votación</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {selectedProvince.votingSystem}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Cargos Nacionales 2027</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {selectedProvince.nationalDeputies2027} Diputados Nac. ·{' '}
                  {selectedProvince.renewsNationalSenate2027 ? '3 Senadores Nac.' : 'Sin Senado Nac.'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Renovación Provincial / Local</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {selectedProvince.localLegislatureInfo}
                </dd>
              </div>
            </dl>

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Impacto Boleta Única y Estrategia para {selectedCategory}
              </div>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {categoryMeta.bupImpact2027} {categoryMeta.territorialFocus}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Agenda ciudadana prioritaria en {selectedProvince.name}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-800 dark:text-slate-200">
                {selectedProvince.topIssues.map((issue, idx) => (
                  <React.Fragment key={issue}>
                    <span className="font-medium">{issue}</span>
                    {idx < selectedProvince.topIssues.length - 1 && (
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        /
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Local Newspapers Quick Monitor */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Diarios y Medios Zonales — {selectedProvince.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('inteligencia')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Monitoreo IA en vivo <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {selectedProvince.localNewspapers.map((paper) => (
                <div
                  key={paper.name}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {paper.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {paper.city} · {paper.reach}
                    </div>
                  </div>
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                  >
                    Leer medio <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Civic Banner + Operational Shortcuts */}
      <section className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 relative">
        {!bannerError ? (
          <img
            src="/src/assets/images/banner_argentina_civic_1796577994967.jpg"
            alt="Arquitectura cívica argentina al atardecer"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="w-full h-56 sm:h-64 object-cover opacity-55"
          />
        ) : (
          <div className="w-full h-56 sm:h-64 bg-gradient-to-br from-slate-800 via-sky-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20 flex flex-col justify-end p-5 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <div className="text-xs font-medium text-sky-300">
                Operación Integral · Campaña y Día D
              </div>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-white text-balance">
                Coordina punteros por WhatsApp, blinda cada mesa y proyecta el escrutinio en tiempo real
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('punteros')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white text-slate-900 px-4 py-2 text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4" />
                Punteros y WhatsApp
              </button>
              <button
                type="button"
                onClick={() => onNavigate('fiscalizacion')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-sky-600 text-white px-4 py-2 text-sm font-semibold hover:bg-sky-500 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Comando Día D
              </button>
              <button
                type="button"
                onClick={() => onNavigate('agenda_notas')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-white/30 bg-slate-900/60 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-900/80 transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                Agenda y Anotador
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
