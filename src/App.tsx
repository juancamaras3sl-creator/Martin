import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  FileText,
  Globe,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AgendaNotesView } from './components/AgendaNotesView';
import { ACCENT_PRESETS, BenchmarkView, SettingsView } from './components/BenchmarkSettingsView';
import { DashboardView } from './components/DashboardView';
import { DocumentsReportsView } from './components/DocumentsReportsView';
import { FiscalizacionView } from './components/FiscalizacionView';
import { LiveIntelPredictiveView } from './components/LiveIntelPredictiveView';
import { PunterosWhatsAppView } from './components/PunterosWhatsAppView';
import { TerritorioMapView } from './components/TerritorioMapView';
import { ARGENTINA_PROVINCES } from './data/argentina2027';
import {
  DEFAULT_PROFILE,
  SEED_AGENDA,
  SEED_DOCUMENTS,
  SEED_MESAS,
  SEED_NOTES,
  SEED_NOTIFICATIONS,
  SEED_PUNTEROS,
  SEED_RELEVAMIENTOS,
} from './data/seedCampaign';
import { OfflineSyncStatus, PWAInstallButton, useOnlineStatus } from './hooks/usePWA';
import {
  enqueueSync,
  flushSyncQueue,
  getPendingSyncQueue,
  loadOfflineState,
  saveOfflineState,
} from './lib/offlineDb';
import type {
  AgendaEvent,
  AppSection,
  CampaignDocument,
  CampaignNote,
  CandidacyCategory,
  CandidateProfile,
  MesaFiscal,
  Puntero,
  RelevamientoEntry,
  SmartNotification,
} from './types/campaign';

const NAV_ITEMS: Array<{ id: AppSection; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Comando Central', shortLabel: 'Comando', icon: LayoutDashboard },
  { id: 'territorio', label: 'Mapa y Territorio', shortLabel: 'Mapa', icon: MapIcon },
  { id: 'punteros', label: 'Punteros y WhatsApp', shortLabel: 'WhatsApp', icon: MessageCircle },
  { id: 'fiscalizacion', label: 'Día D y Fiscales', shortLabel: 'Día D', icon: ShieldCheck },
  { id: 'inteligencia', label: 'Medios, Redes e IA', shortLabel: 'Intel IA', icon: Globe },
  { id: 'agenda_notas', label: 'Anotador y Agenda', shortLabel: 'Agenda', icon: Calendar },
  { id: 'documentos', label: 'Documentos y Reportes', shortLabel: 'Docs', icon: FileText },
  { id: 'benchmark', label: 'Benchmark Argentina', shortLabel: 'Sistemas', icon: BarChart3 },
  { id: 'configuracion', label: 'Personalización', shortLabel: 'Ajustes', icon: Settings },
];

export default function App() {
  const isOnline = useOnlineStatus();
  const [section, setSection] = useState<AppSection>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  // Core Domain State (Persisted Offline in IndexedDB)
  const [profile, setProfile] = useState<CandidateProfile>(DEFAULT_PROFILE);
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>(DEFAULT_PROFILE.defaultProvinceId);
  const [selectedCategory, setSelectedCategory] = useState<CandidacyCategory>(DEFAULT_PROFILE.defaultCategory);

  const [punteros, setPunteros] = useState<Puntero[]>(SEED_PUNTEROS);
  const [mesas, setMesas] = useState<MesaFiscal[]>(SEED_MESAS);
  const [relevamientos, setRelevamientos] = useState<RelevamientoEntry[]>(SEED_RELEVAMIENTOS);
  const [notes, setNotes] = useState<CampaignNote[]>(SEED_NOTES);
  const [agenda, setAgenda] = useState<AgendaEvent[]>(SEED_AGENDA);
  const [documents, setDocuments] = useState<CampaignDocument[]>(SEED_DOCUMENTS);
  const [notifications, setNotifications] = useState<SmartNotification[]>(SEED_NOTIFICATIONS);

  // Sync queue tracking
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate offline state from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [
        savedProfile,
        savedDark,
        savedPunteros,
        savedMesas,
        savedRel,
        savedNotes,
        savedAgenda,
        savedDocs,
        pendingQueue,
      ] = await Promise.all([
        loadOfflineState<CandidateProfile>('profile', DEFAULT_PROFILE),
        loadOfflineState<boolean>('darkMode', false),
        loadOfflineState<Puntero[]>('punteros', SEED_PUNTEROS),
        loadOfflineState<MesaFiscal[]>('mesas', SEED_MESAS),
        loadOfflineState<RelevamientoEntry[]>('relevamientos', SEED_RELEVAMIENTOS),
        loadOfflineState<CampaignNote[]>('notes', SEED_NOTES),
        loadOfflineState<AgendaEvent[]>('agenda', SEED_AGENDA),
        loadOfflineState<CampaignDocument[]>('documents', SEED_DOCUMENTS),
        getPendingSyncQueue(),
      ]);
      if (!mounted) return;
      setProfile(savedProfile);
      setSelectedProvinceId(savedProfile.defaultProvinceId);
      setSelectedCategory(savedProfile.defaultCategory);
      setDarkMode(savedDark);
      setPunteros(savedPunteros);
      setMesas(savedMesas);
      setRelevamientos(savedRel);
      setNotes(savedNotes);
      setAgenda(savedAgenda);
      setDocuments(savedDocs);
      setPendingSyncCount(pendingQueue.length);
      setHydrated(true);
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  // Apply Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    if (hydrated) saveOfflineState('darkMode', darkMode);
  }, [darkMode, hydrated]);

  // Persist changes locally in IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('profile', profile);
  }, [profile, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('punteros', punteros);
  }, [punteros, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('mesas', mesas);
  }, [mesas, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('relevamientos', relevamientos);
  }, [relevamientos, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('notes', notes);
  }, [notes, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('agenda', agenda);
  }, [agenda, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    saveOfflineState('documents', documents);
  }, [documents, hydrated]);

  const handleSyncNow = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    const res = await flushSyncQueue();
    setPendingSyncCount(res.remaining);
    if (res.lastSync) setLastSyncTime(res.lastSync);
    setIsSyncing(false);
  };

  // Auto-flush sync queue when returning online
  useEffect(() => {
    if (isOnline && pendingSyncCount > 0) {
      handleSyncNow();
    }
  }, [isOnline]);

  const queueMutation = async (
    entity: 'puntero' | 'fiscal' | 'relevamiento' | 'nota' | 'evento' | 'acta' | 'documento',
    payload: unknown
  ) => {
    const q = await enqueueSync({ entity, action: 'upsert', payload });
    setPendingSyncCount(q.length);
    if (isOnline) {
      handleSyncNow();
    }
  };

  const selectedProvince = useMemo(
    () => ARGENTINA_PROVINCES.find((p) => p.id === selectedProvinceId) || ARGENTINA_PROVINCES[0],
    [selectedProvinceId]
  );

  const accentHex = ACCENT_PRESETS[profile.accentPreset].hex;

  // Dynamic smart notifications computed from live state
  const liveNotifications = useMemo(() => {
    const uncoveredMesas = mesas.filter((m) => m.status === 'Sin Fiscal');
    const dynamicAlerts: SmartNotification[] = uncoveredMesas.map((m) => ({
      id: `dyn-mesa-${m.id}`,
      title: `Mesa ${m.mesaNumber} sin fiscal asignado`,
      detail: `${m.escuela} (${m.district}) requiere cobertura urgente.`,
      severity: 'alta',
      timestamp: 'En vivo',
      targetSection: 'fiscalizacion',
      read: false,
    }));
    const existingIds = new Set(dynamicAlerts.map((d) => d.id));
    return [...dynamicAlerts, ...notifications.filter((n) => !existingIds.has(n.id))];
  }, [mesas, notifications]);

  const unreadCount = liveNotifications.filter((n) => !n.read).length;

  const navigateTo = (target: AppSection) => {
    setSection(target);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Mutation Handlers
  const handleAddPuntero = (p: Puntero) => {
    setPunteros((prev) => [p, ...prev]);
    queueMutation('puntero', p);
  };

  const handleUpdatePunteroStatus = (id: string, status: Puntero['status']) => {
    setPunteros((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    queueMutation('puntero', { id, status });
  };

  const handleAddRelevamiento = (r: RelevamientoEntry) => {
    setRelevamientos((prev) => [r, ...prev]);
    queueMutation('relevamiento', r);
  };

  const handleAddMesa = (m: MesaFiscal) => {
    setMesas((prev) => [m, ...prev]);
    queueMutation('fiscal', m);
  };

  const handleUpdateMesa = (id: string, patch: Partial<MesaFiscal>) => {
    setMesas((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    queueMutation('acta', { id, ...patch });
  };

  const handleAddNote = (n: CampaignNote) => {
    setNotes((prev) => [n, ...prev]);
    queueMutation('nota', n);
  };

  const handleTogglePinNote = (id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleAddEvent = (ev: AgendaEvent) => {
    setAgenda((prev) => [ev, ...prev]);
    queueMutation('evento', ev);
  };

  const handleToggleEvent = (id: string) => {
    setAgenda((prev) => prev.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e)));
  };

  const handleAddDocument = (doc: CampaignDocument) => {
    setDocuments((prev) => [doc, ...prev]);
    queueMutation('documento', doc);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap cursor-pointer"
          >
            Territorio 2027
          </button>
        </div>

        {/* Candidate Summary */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          {!avatarError ? (
            <img
              src={profile.avatarUrl}
              alt={profile.candidateName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
              style={{ backgroundColor: accentHex }}
            >
              {profile.candidateName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {profile.candidateName}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {selectedCategory} · {selectedProvince.code}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
                style={active ? { backgroundColor: accentHex } : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            {isOnline ? 'En línea · Sincronizado' : 'Offline · IndexedDB activo'}
          </div>
          <PWAInstallButton />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-8">
        {/* Top Bar (Compact 48px mobile / 56px desktop) */}
        <header className="sticky top-0 z-30 h-12 lg:h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {selectedProvince.name}
              </span>
              <span className="mx-1.5 text-slate-400">/</span>
              <span>{selectedCategory}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Notificaciones inteligentes"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('inteligencia')}
              style={{ backgroundColor: accentHex }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Inteligencia IA</span>
              <span className="sm:hidden">IA</span>
            </button>
          </div>
        </header>

        {/* Smart Notification Drawer */}
        {notifOpen && (
          <div className="fixed right-4 top-14 lg:top-16 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Alertas Inteligentes de Campaña
              </h3>
              <button
                type="button"
                onClick={() => {
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
                  setNotifOpen(false);
                }}
                className="text-xs text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {liveNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => navigateTo(n.targetSection)}
                  className="w-full text-left py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg px-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        n.severity === 'alta'
                          ? 'text-red-600 dark:text-red-400'
                          : n.severity === 'media'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {n.severity.toUpperCase()}
                    </span>
                    <span className="text-slate-400 font-mono">{n.timestamp}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {n.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {n.detail}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Mobile Full Drawer Menu */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full p-4 flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-base">Territorio 2027</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar menú"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium cursor-pointer ${
                        active
                          ? 'text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      style={active ? { backgroundColor: accentHex } : undefined}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {section === 'dashboard' && (
            <DashboardView
              profile={profile}
              selectedProvince={selectedProvince}
              onSelectProvince={setSelectedProvinceId}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              punteros={punteros}
              mesas={mesas}
              relevamientos={relevamientos}
              onNavigate={navigateTo}
              accentHex={accentHex}
            />
          )}

          {section === 'territorio' && (
            <TerritorioMapView
              selectedProvince={selectedProvince}
              onSelectProvince={setSelectedProvinceId}
              mesas={mesas}
              punteros={punteros}
              isOnline={isOnline}
            />
          )}

          {section === 'punteros' && (
            <PunterosWhatsAppView
              profile={profile}
              selectedProvince={selectedProvince}
              selectedCategory={selectedCategory}
              punteros={punteros}
              onAddPuntero={handleAddPuntero}
              onUpdatePunteroStatus={handleUpdatePunteroStatus}
              relevamientos={relevamientos}
              onAddRelevamiento={handleAddRelevamiento}
              isOnline={isOnline}
              accentHex={accentHex}
            />
          )}

          {section === 'fiscalizacion' && (
            <FiscalizacionView
              profile={profile}
              selectedProvince={selectedProvince}
              selectedCategory={selectedCategory}
              mesas={mesas}
              onAddMesa={handleAddMesa}
              onUpdateMesa={handleUpdateMesa}
              accentHex={accentHex}
            />
          )}

          {section === 'inteligencia' && (
            <LiveIntelPredictiveView
              profile={profile}
              selectedProvince={selectedProvince}
              selectedCategory={selectedCategory}
              punteros={punteros}
              mesas={mesas}
              isOnline={isOnline}
              accentHex={accentHex}
            />
          )}

          {section === 'agenda_notas' && (
            <AgendaNotesView
              selectedProvince={selectedProvince}
              selectedCategory={selectedCategory}
              notes={notes}
              onAddNote={handleAddNote}
              onTogglePinNote={handleTogglePinNote}
              onDeleteNote={handleDeleteNote}
              agenda={agenda}
              onAddEvent={handleAddEvent}
              onToggleEvent={handleToggleEvent}
              isOnline={isOnline}
              accentHex={accentHex}
            />
          )}

          {section === 'documentos' && (
            <DocumentsReportsView
              selectedProvince={selectedProvince}
              selectedCategory={selectedCategory}
              documents={documents}
              onAddDocument={handleAddDocument}
              isOnline={isOnline}
              accentHex={accentHex}
            />
          )}

          {section === 'benchmark' && <BenchmarkView accentHex={accentHex} />}

          {section === 'configuracion' && (
            <SettingsView
              profile={profile}
              onUpdateProfile={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              pendingSyncCount={pendingSyncCount}
              lastSyncTime={lastSyncTime}
              onForceSync={handleSyncNow}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Thumb Bottom Navigation (56px height, keeping total sticky <= 15% mobile viewport) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
        aria-label="Navegación móvil"
      >
        {(
          [
            { id: 'dashboard', label: 'Comando', icon: LayoutDashboard },
            { id: 'punteros', label: 'WhatsApp', icon: MessageCircle },
            { id: 'fiscalizacion', label: 'Día D', icon: ShieldCheck },
            { id: 'inteligencia', label: 'Intel IA', icon: Globe },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active
                  ? 'text-sky-700 dark:text-sky-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Offline / Pending Sync Indicator */}
      <OfflineSyncStatus
        isOnline={isOnline}
        pendingCount={pendingSyncCount}
        isSyncing={isSyncing}
        onSyncNow={handleSyncNow}
      />
    </div>
  );
}
