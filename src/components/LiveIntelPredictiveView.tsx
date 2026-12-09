import React, { useState } from 'react';
import { ExternalLink, Globe, Newspaper, Search, Sparkles, TrendingUp } from 'lucide-react';
import type { CandidacyCategory, CandidateProfile, MesaFiscal, ProvinceData, Puntero } from '../types/campaign';

interface LiveIntelPredictiveViewProps {
  profile: CandidateProfile;
  selectedProvince: ProvinceData;
  selectedCategory: CandidacyCategory;
  punteros: Puntero[];
  mesas: MesaFiscal[];
  isOnline: boolean;
  accentHex: string;
}

interface LiveSource {
  title: string;
  uri: string;
}

export const LiveIntelPredictiveView: React.FC<LiveIntelPredictiveViewProps> = ({
  profile,
  selectedProvince,
  selectedCategory,
  punteros,
  mesas,
  isOnline,
  accentHex,
}) => {
  const [focus, setFocus] = useState<'media' | 'polls' | 'social' | 'calendar' | 'custom'>('polls');
  const [searchMode, setSearchMode] = useState<'direct' | 'ai'>('direct');
  const [customQuery, setCustomQuery] = useState('');
  const [loadingIntel, setLoadingIntel] = useState(false);
  const [intelText, setIntelText] = useState<string>('');
  const [intelSources, setIntelSources] = useState<LiveSource[]>([]);
  const [intelTime, setIntelTime] = useState<string | null>(null);
  const [intelError, setIntelError] = useState<string | null>(null);

  // Predictive Simulator controls
  const provMesas = mesas.filter((m) => m.provinceId === selectedProvince.id);
  const covered = provMesas.filter((m) => m.status !== 'Sin Fiscal').length;
  const initialFiscalCov = provMesas.length > 0 ? Math.round((covered / provMesas.length) * 100) : 65;

  const [baseIntent, setBaseIntent] = useState<number>(selectedProvince.baselineIntentPct);
  const [undecided, setUndecided] = useState<number>(selectedProvince.undecidedPct);
  const [turnout, setTurnout] = useState<number>(74);
  const [fiscalCov, setFiscalCov] = useState<number>(initialFiscalCov);
  const [predLoading, setPredLoading] = useState(false);
  const [predAnalysis, setPredAnalysis] = useState('');
  const [predError, setPredError] = useState<string | null>(null);

  // Sync sliders when province changes
  React.useEffect(() => {
    setBaseIntent(selectedProvince.baselineIntentPct);
    setUndecided(selectedProvince.undecidedPct);
  }, [selectedProvince]);

  const provPunteros = punteros.filter((p) => p.provinceId === selectedProvince.id);
  const committedVotes = provPunteros.reduce((a, b) => a + b.committedVotes, 0);
  const targetVotes = provPunteros.reduce((a, b) => a + b.targetVotes, 0) || 1000;

  // Deterministic math model for instant interactive projection
  const fiscalBonus = ((fiscalCov - 50) / 50) * 1.4; // protecting ~1.4 pts from blank/null/missing ballots
  const conservativePct = Math.max(0, baseIntent + undecided * 0.18 + Math.min(0, fiscalBonus)).toFixed(1);
  const baseProjPct = Math.min(95, baseIntent + undecided * 0.36 + Math.max(0, fiscalBonus * 0.8)).toFixed(1);
  const optimisticPct = Math.min(95, baseIntent + undecided * 0.54 + Math.max(0, fiscalBonus * 1.2)).toFixed(1);

  const estimatedTotalVoters = Math.round(selectedProvince.padron2027 * (turnout / 100));
  const projectedVotesBase = Math.round(estimatedTotalVoters * (Number(baseProjPct) / 100));

  const runLiveIntel = async (overrideFocus?: typeof focus, overrideMode?: 'direct' | 'ai') => {
    const activeFocus = overrideFocus ?? focus;
    const activeMode = overrideMode ?? searchMode;
    if (!isOnline) {
      setIntelError(
        'Estás en modo offline. Reconéctate para consultar diarios, encuestas y redes sociales en vivo.'
      );
      return;
    }
    setLoadingIntel(true);
    setIntelError(null);
    try {
      const res = await fetch('/api/ai/live-intel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provinceName: selectedProvince.name,
          category: selectedCategory,
          focus: activeFocus,
          customQuery: customQuery.trim(),
          mode: activeMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error en búsqueda en vivo');
      setIntelText(data.text);
      setIntelSources(data.sources || []);
      setIntelTime(data.generatedAt);
    } catch (err) {
      setIntelError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setLoadingIntel(false);
    }
  };

  const runPredictiveAi = async () => {
    if (!isOnline) {
      setPredError('Sin conexión: los cálculos matemáticos locales siguen activos, pero la síntesis IA requiere red.');
      return;
    }
    setPredLoading(true);
    setPredError(null);
    try {
      const res = await fetch('/api/ai/predictive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provinceName: selectedProvince.name,
          category: selectedCategory,
          candidateName: profile.candidateName,
          committedVotes,
          targetVotes,
          fiscalCoveragePct: fiscalCov,
          baseVoteIntentPct: baseIntent,
          undecidedPct: undecided,
          turnoutPct: turnout,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error en análisis predictivo');
      setPredAnalysis(data.analysis);
    } catch (err) {
      setPredError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setPredLoading(false);
    }
  };

  const socialChannels = [
    { name: 'X (Debate Político)', share: 32, sentiment: '+14' },
    { name: 'Instagram / Reels', share: 26, sentiment: '+28' },
    { name: 'TikTok (Voto Joven)', share: 21, sentiment: '+19' },
    { name: 'Grupos Facebook / Foros Vecinales', share: 13, sentiment: '+7' },
    { name: 'Comentarios en Diarios Locales', share: 8, sentiment: '+11' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Escucha Activa en Vivo y Sin Límite de Búsqueda · {selectedProvince.name} · {selectedCategory}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Medios, Encuestas Reales, Redes y Análisis Predictivo
            </h1>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {isOnline ? 'Conexión en vivo disponible' : 'Modo Offline (solo simulador local)'}
          </div>
        </div>
      </div>

      {/* Live Web & Social Grounding Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Investigación en Vivo en Medios y Encuestas
              </h2>
            </div>
            {intelTime && (
              <span className="text-xs font-mono text-slate-500">
                Actualizado {new Date(intelTime).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                { id: 'polls', label: 'Encuestas Reales' },
                { id: 'media', label: 'Diarios Locales' },
                { id: 'social', label: 'Redes y Foros' },
                { id: 'calendar', label: 'Calendario y BUP 2027' },
                { id: 'custom', label: 'Consulta Libre' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFocus(item.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  focus === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Search Mode Selector: Direct (0 quota, unlimited) vs AI Synthesis */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Modo de búsqueda:</span>
            <button
              type="button"
              onClick={() => setSearchMode('direct')}
              className={`min-h-[34px] px-3 py-1 rounded-lg border font-medium cursor-pointer ${
                searchMode === 'direct'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Directo Sin Cuota (Ilimitado)
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('ai')}
              className={`min-h-[34px] px-3 py-1 rounded-lg border font-medium cursor-pointer ${
                searchMode === 'ai'
                  ? 'border-sky-600 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Síntesis con IA + Fuentes
            </button>
          </div>

          {focus === 'custom' && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder={`Ej. Últimos sondeos en ${selectedProvince.name} o reclamos vecinales en ${selectedProvince.capital}...`}
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runLiveIntel()}
              disabled={loadingIntel}
              style={{ backgroundColor: accentHex }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {loadingIntel
                ? `Consultando fuentes de ${selectedProvince.name}...`
                : searchMode === 'direct'
                ? `Buscar en Vivo Sin Límite (${selectedProvince.code})`
                : `Analizar con IA (${selectedProvince.code} · ${selectedCategory})`}
            </button>
          </div>

          {intelError && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-800 dark:text-red-200">
              {intelError}
            </div>
          )}

          {intelText ? (
            <div className="space-y-4 pt-2">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {intelText}
              </div>

              {intelSources.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Fuentes en vivo consultadas ({intelSources.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {intelSources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-sky-700 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="max-w-[220px] truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Presiona <strong>Consultar en Vivo</strong> para traer encuestas publicadas, titulares de diarios zonales y tendencias emergentes en redes de {selectedProvince.name}.
            </div>
          )}
        </div>

        {/* Right: Social Channels & Local Newspapers */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Distribución de Conversación Digital ({selectedProvince.code})
            </h3>
            <div className="space-y-3">
              {socialChannels.map((ch) => (
                <div key={ch.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300">{ch.name}</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {ch.share}% · Humor {ch.sentiment}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${ch.share * 2.5}%`, backgroundColor: accentHex }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Prensa Zonal Monitoreada
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {selectedProvince.localNewspapers.map((n) => (
                <a
                  key={n.name}
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 flex items-center justify-between text-xs hover:text-sky-700 dark:hover:text-sky-400"
                >
                  <span>
                    <strong className="text-slate-900 dark:text-slate-100">{n.name}</strong> ·{' '}
                    <span className="text-slate-500">{n.city}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Predictive Analytics Engine */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-600" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Simulador Predictivo Electoral 2027 ({selectedProvince.name})
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Modela transferencia de indecisos, participación y efecto de fiscalización sobre voto válido
            </p>
          </div>
          <button
            type="button"
            onClick={runPredictiveAi}
            disabled={predLoading}
            style={{ backgroundColor: accentHex }}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {predLoading ? 'Calculando escenario IA...' : 'Diagnóstico Predictivo IA'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sliders */}
          <div className="lg:col-span-5 space-y-4">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span>Intención de voto base</span>
                <span className="font-mono tabular-nums">{baseIntent.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={65}
                step={0.5}
                value={baseIntent}
                onChange={(e) => setBaseIntent(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span>Bolsa de indecisos</span>
                <span className="font-mono tabular-nums">{undecided.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={35}
                step={0.5}
                value={undecided}
                onChange={(e) => setUndecided(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span>Participación electoral estimada</span>
                <span className="font-mono tabular-nums">{turnout}%</span>
              </div>
              <input
                type="range"
                min={55}
                max={88}
                step={1}
                value={turnout}
                onChange={(e) => setTurnout(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span>Cobertura de fiscales de mesa</span>
                <span className="font-mono tabular-nums">{fiscalCov}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={fiscalCov}
                onChange={(e) => setFiscalCov(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </label>
          </div>

          {/* Scenario Outputs */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500">Escenario Conservador</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {conservativePct}%
                </div>
              </div>
              <div className="rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30 p-4">
                <div className="text-xs text-sky-800 dark:text-sky-300 font-medium">
                  Proyección Base
                </div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-sky-900 dark:text-sky-100">
                  {baseProjPct}%
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums text-sky-700 dark:text-sky-300">
                  ~{projectedVotesBase.toLocaleString('es-AR')} votos
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500">Escenario Optimista</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {optimisticPct}%
                </div>
              </div>
            </div>

            {predError && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
                {predError}
              </div>
            )}

            {predAnalysis && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {predAnalysis}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
