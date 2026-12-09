import React from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { ARGENTINA_PROVINCES, CAMPAIGN_SYSTEMS_BENCHMARK, CANDIDACY_CATEGORIES } from '../data/argentina2027';
import { PWAInstallButton } from '../hooks/usePWA';
import type { CandidacyCategory, CandidateProfile } from '../types/campaign';

export const ACCENT_PRESETS: Record<
  CandidateProfile['accentPreset'],
  { label: string; hex: string }
> = {
  federal: { label: 'Azul Federal', hex: '#0369A1' },
  indigo: { label: 'Índigo Cívico', hex: '#4338CA' },
  territorio: { label: 'Verde Territorio', hex: '#047857' },
  terracota: { label: 'Terracota Norte', hex: '#B45309' },
  grafito: { label: 'Grafito Ejecutivo', hex: '#334155' },
};

interface BenchmarkViewProps {
  accentHex: string;
}

export const BenchmarkView: React.FC<BenchmarkViewProps> = ({ accentHex }) => {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Investigación del Ecosistema Electoral Argentino 2025–2027
        </div>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
          Comparativa de Sistemas Electorales vs. Nuestra Arquitectura Escalable
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          En Argentina coexisten herramientas fragmentadas: CRMs territoriales como VotoMap, aplicaciones exclusivas del día D como ARGOS o SIA Electoral, y el portal oficial de rendición contable INFIPP (CNE). Nuestra plataforma unifica el ciclo completo sobre una arquitectura PWA Offline-First con IndexedDB y búsqueda en vivo asistida por IA.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <th className="p-4">Sistema / Plataforma</th>
              <th className="p-4">Enfoque Principal</th>
              <th className="p-4">Resiliencia Offline</th>
              <th className="p-4">Inteligencia Artificial</th>
              <th className="p-4">WhatsApp y BUP 2027</th>
              <th className="p-4">Brecha / Limitación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {CAMPAIGN_SYSTEMS_BENCHMARK.map((sys, idx) => (
              <tr
                key={sys.name}
                className={
                  idx === 0
                    ? 'bg-sky-50/60 dark:bg-sky-950/25'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                }
              >
                <td className="p-4 align-top">
                  <div
                    className="font-bold text-sm"
                    style={idx === 0 ? { color: accentHex } : undefined}
                  >
                    {sys.name}
                  </div>
                  <div className="mt-0.5 text-slate-500 dark:text-slate-400">{sys.origin}</div>
                </td>
                <td className="p-4 align-top text-slate-700 dark:text-slate-300">{sys.focus}</td>
                <td className="p-4 align-top text-slate-700 dark:text-slate-300">
                  {sys.offlineMode}
                </td>
                <td className="p-4 align-top text-slate-700 dark:text-slate-300">
                  {sys.aiCapabilities}
                </td>
                <td className="p-4 align-top text-slate-700 dark:text-slate-300">
                  <div>{sys.whatsappIntegration}</div>
                  <div className="mt-1 text-slate-500 dark:text-slate-400">{sys.bup2027Ready}</div>
                </td>
                <td className="p-4 align-top text-slate-600 dark:text-slate-400">
                  {sys.limitation}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Scalability Architecture Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            01. Tolerancia a Cortes en Escuelas
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Service Worker (Workbox) + IndexedDB almacenan el padrón de mesas, fiscales, notas y actas localmente. Cada carga offline entra en una cola de sincronización automática al recuperar señal 4G/Wi-Fi.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            02. Arquitectura Desacoplada Escalable
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Backend Express ligero que procesa endpoints de sincronización en lote (`/api/sync/batch`) e inteligencia en vivo con Gemini Search Grounding sin exponer credenciales en el navegador.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            03. Multiplataforma Unificada
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Diseñada bajo estándares táctiles de 44px para celulares de fiscales y punteros en la calle, y paneles multi-columna de 1440px para el comando central.
          </p>
        </div>
      </div>
    </div>
  );
};

interface SettingsViewProps {
  profile: CandidateProfile;
  onUpdateProfile: (patch: Partial<CandidateProfile>) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  pendingSyncCount: number;
  lastSyncTime: string | null;
  onForceSync: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  darkMode,
  onToggleDarkMode,
  pendingSyncCount,
  lastSyncTime,
  onForceSync,
}) => {
  const accentHex = ACCENT_PRESETS[profile.accentPreset].hex;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Identidad de Campaña, Tema y PWA Offline
        </div>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
          Personalización Avanzada del Comando
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Datos del Candidato y Espacio Político
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Nombre del Candidato</span>
              <input
                value={profile.candidateName}
                onChange={(e) => onUpdateProfile({ candidateName: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Frente / Partido Político</span>
              <input
                value={profile.partyName}
                onChange={(e) => onUpdateProfile({ partyName: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Eslógan / Eje Central de Campaña</span>
              <input
                value={profile.slogan}
                onChange={(e) => onUpdateProfile({ slogan: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>WhatsApp Coordinador Central (+54 9...)</span>
              <input
                value={profile.whatsappCoordinatorPhone}
                onChange={(e) => onUpdateProfile({ whatsappCoordinatorPhone: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono"
              />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Categoría por Defecto</span>
              <select
                value={profile.defaultCategory}
                onChange={(e) =>
                  onUpdateProfile({ defaultCategory: e.target.value as CandidacyCategory })
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                {CANDIDACY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Provincia Principal</span>
              <select
                value={profile.defaultProvinceId}
                onChange={(e) => onUpdateProfile({ defaultProvinceId: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                {ARGENTINA_PROVINCES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pt-2">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Color Identitario de la Fuerza
            </div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(ACCENT_PRESETS) as Array<CandidateProfile['accentPreset']>).map(
                (key) => {
                  const preset = ACCENT_PRESETS[key];
                  const active = profile.accentPreset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onUpdateProfile({ accentPreset: key })}
                      className={`min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                        active
                          ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-white"
                        style={{ backgroundColor: preset.hex }}
                      >
                        {active && <Check className="w-2.5 h-2.5" />}
                      </span>
                      {preset.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* Right: Appearance & Offline Sync Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Visualización y Modo Nocturno
            </h2>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Tema de Interfaz
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {darkMode ? 'Modo Sala de Situación (Oscuro)' : 'Modo Campo Exterior (Claro)'}
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {darkMode ? 'Cambiar a Claro' : 'Cambiar a Oscuro'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              App Instalable (PWA) y Base Offline
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Instala Territorio 2027 en celulares Android, iPhone o notebooks para operar sin señal en escuelas y zonas rurales.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={onForceSync}
                style={{ backgroundColor: accentHex }}
                className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
              >
                Sincronizar Ahora ({pendingSyncCount} pendientes)
              </button>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Última sincronización:{' '}
              {lastSyncTime ? new Date(lastSyncTime).toLocaleString('es-AR') : 'Almacenamiento local activo'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
