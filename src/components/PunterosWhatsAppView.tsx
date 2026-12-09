import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { ARGENTINA_PROVINCES } from '../data/argentina2027';
import type {
  CandidacyCategory,
  CandidateProfile,
  ProvinceData,
  Puntero,
  RelevamientoEntry,
} from '../types/campaign';

interface PunterosWhatsAppViewProps {
  profile: CandidateProfile;
  selectedProvince: ProvinceData;
  selectedCategory: CandidacyCategory;
  punteros: Puntero[];
  onAddPuntero: (p: Puntero) => void;
  onUpdatePunteroStatus: (id: string, status: Puntero['status']) => void;
  relevamientos: RelevamientoEntry[];
  onAddRelevamiento: (r: RelevamientoEntry) => void;
  isOnline: boolean;
  accentHex: string;
}

function buildWhatsAppHref(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.startsWith('54') ? digits : `549${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export const PunterosWhatsAppView: React.FC<PunterosWhatsAppViewProps> = ({
  profile,
  selectedProvince,
  selectedCategory,
  punteros,
  onAddPuntero,
  onUpdatePunteroStatus,
  relevamientos,
  onAddRelevamiento,
  isOnline,
  accentHex,
}) => {
  const [tab, setTab] = useState<'red' | 'whatsapp' | 'relevamiento'>('red');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Todos' | Puntero['status']>('Todos');
  const [showProvinceOnly, setShowProvinceOnly] = useState(true);

  // New Puntero form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('+54 9 ');
  const [newDistrict, setNewDistrict] = useState(selectedProvince.keyDistricts[0]?.name || '');
  const [newBarrio, setNewBarrio] = useState('');
  const [newRole, setNewRole] = useState<Puntero['role']>('Puntero Territorial');
  const [newTarget, setNewTarget] = useState('250');

  // WhatsApp Dispatcher & AI Drafter
  const [waAudience, setWaAudience] = useState('Punteros y Referentes activos');
  const [waPhase, setWaPhase] = useState<'Campaña Territorial' | 'Día de la Votación (Día D)'>(
    'Campaña Territorial'
  );
  const [waTone, setWaTone] = useState('Cercano y movilizador');
  const [waObjective, setWaObjective] = useState(
    'Confirmar asistencia a caminata barrial y carga de compromisos de voto antes del viernes'
  );
  const [waMessage, setWaMessage] = useState(
    `Hola {nombre}, ¿cómo estás? Te escribe el equipo de ${profile.candidateName} (${selectedCategory} en ${selectedProvince.name}). Necesitamos confirmar los referentes de {localidad} para la jornada de esta semana. ¿Podés respondernos con tu disponibilidad? ¡Gracias!`
  );
  const [waLoading, setWaLoading] = useState(false);
  const [waError, setWaError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Relevamiento form
  const [relBarrio, setRelBarrio] = useState('');
  const [relProblem, setRelProblem] = useState('');
  const [relIntent, setRelIntent] = useState<RelevamientoEntry['voteIntention']>('Indeciso');
  const [relPhone, setRelPhone] = useState('');
  const [relComment, setRelComment] = useState('');

  // Duplicate phone detection
  const duplicatePhones = useMemo(() => {
    const counts = new Map<string, number>();
    punteros.forEach((p) => {
      const norm = p.phone.replace(/[^\d]/g, '');
      if (norm) counts.set(norm, (counts.get(norm) ?? 0) + 1);
    });
    return new Set(Array.from(counts.entries()).filter(([, c]) => c > 1).map(([k]) => k));
  }, [punteros]);

  const filteredPunteros = useMemo(() => {
    return punteros.filter((p) => {
      if (showProvinceOnly && p.provinceId !== selectedProvince.id) return false;
      if (filterStatus !== 'Todos' && p.status !== filterStatus) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.barrio.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.phone.includes(q)
        );
      }
      return true;
    });
  }, [punteros, showProvinceOnly, selectedProvince.id, filterStatus, search]);

  const handleCreatePuntero = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    const item: Puntero = {
      id: `p-${Date.now()}`,
      name: newName.trim(),
      phone: newPhone.trim(),
      provinceId: selectedProvince.id,
      district: newDistrict || selectedProvince.capital,
      barrio: newBarrio.trim() || 'Centro',
      role: newRole,
      committedVotes: 0,
      targetVotes: Number(newTarget) || 200,
      lastContact: 'Recién cargado',
      status: 'Activo',
      notes: 'Cargado desde Comando Territorial.',
    };
    onAddPuntero(item);
    setNewName('');
    setNewPhone('+54 9 ');
    setNewBarrio('');
    setShowAddForm(false);
  };

  const handleCreateRelevamiento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!relBarrio.trim() || !relProblem.trim()) return;
    onAddRelevamiento({
      id: `rel-${Date.now()}`,
      provinceId: selectedProvince.id,
      district: selectedProvince.keyDistricts[0]?.name || selectedProvince.capital,
      barrio: relBarrio.trim(),
      interviewer: profile.candidateName,
      date: new Date().toISOString().slice(0, 10),
      topProblem: relProblem.trim(),
      voteIntention: relIntent,
      contactPhone: relPhone.trim() || undefined,
      comment: relComment.trim() || 'Sin observaciones adicionales.',
    });
    setRelBarrio('');
    setRelProblem('');
    setRelPhone('');
    setRelComment('');
  };

  const handleGenerateWaDraft = async () => {
    if (!isOnline) {
      setWaError(
        'Sin conexión: se aplicó plantilla offline lista para personalizar y enviar por WhatsApp.'
      );
      setWaMessage(
        waPhase.includes('Día D')
          ? `¡Buen día {nombre}! Hoy definimos la elección en ${selectedProvince.name}. Recordá presentarte 07:30 en {localidad} con tu DNI y enviar foto del certificado de escrutinio apenas cierre tu mesa. Equipo ${profile.candidateName}.`
          : `Hola {nombre}, ¿cómo venimos en {localidad}? Estamos cerrando la agenda de campaña para ${selectedCategory} en ${selectedProvince.name}. Confirmame cuántos vecinos tenés confirmados esta semana. ¡Abrazo!`
      );
      return;
    }
    setWaLoading(true);
    setWaError(null);
    try {
      const res = await fetch('/api/ai/whatsapp-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience: waAudience,
          phase: waPhase,
          provinceName: selectedProvince.name,
          category: selectedCategory,
          candidateName: profile.candidateName,
          tone: waTone,
          objective: waObjective,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al generar mensaje con IA');
      }
      setWaMessage(data.draft);
    } catch (err) {
      setWaError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setWaLoading(false);
    }
  };

  const copyMessageFor = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const personalizeText = (p: Puntero) =>
    waMessage
      .replace(/\{nombre\}/gi, p.name.split(' ')[0])
      .replace(/\{localidad\}/gi, `${p.barrio}, ${p.district}`)
      .replace(/\{escuela\}/gi, 'tu escuela asignada')
      .replace(/\{mesa\}/gi, 'tu mesa');

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              CRM Político · {selectedProvince.name} · {selectedCategory}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Punteros, Relevamiento y Centro WhatsApp
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setTab('red');
              setShowAddForm((v) => !v);
            }}
            style={{ backgroundColor: accentHex }}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white hover:opacity-95 transition-opacity shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Sumar Puntero / Referente
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {[
            { id: 'red', label: 'Red de Punteros y Celulares' },
            { id: 'whatsapp', label: 'Despacho WhatsApp con IA' },
            { id: 'relevamiento', label: 'Relevamiento Puerta a Puerta' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex-1 min-w-[150px] min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: RED DE PUNTEROS */}
      {tab === 'red' && (
        <div className="space-y-4">
          {showAddForm && (
            <form
              onSubmit={handleCreatePuntero}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Nuevo Puntero / Referente en {selectedProvince.name} (Guardado Offline)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Nombre y Apellido</span>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej. Roberto Díaz"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Celular WhatsApp (+54 9...)</span>
                  <input
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+54 9 11 5555-0000"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Sección / Municipio</span>
                  <input
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Barrio / Circuito</span>
                  <input
                    value={newBarrio}
                    onChange={(e) => setNewBarrio(e.target.value)}
                    placeholder="Ej. Villa Sarmiento"
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Rol Territorial</span>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as Puntero['role'])}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option>Coordinador Seccional</option>
                    <option>Referente Barrial</option>
                    <option>Puntero Territorial</option>
                    <option>Voluntario Digital</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Meta de Votos</span>
                  <input
                    type="number"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: accentHex }}
                  className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
                >
                  Guardar Referente
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, barrio, sección o celular..."
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowProvinceOnly((v) => !v)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  showProvinceOnly
                    ? 'border-sky-600 bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {showProvinceOnly ? `Solo ${selectedProvince.code}` : 'Todo el país (24)'}
              </button>

              {(['Todos', 'Activo', 'Pendiente', 'Alerta'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    filterStatus === st
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Punteros Table / Mobile Cards */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {filteredPunteros.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  No hay punteros cargados con este filtro en {selectedProvince.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-medium cursor-pointer"
                >
                  Cargar Primer Referente
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPunteros.map((p) => {
                  const normPhone = p.phone.replace(/[^\d]/g, '');
                  const isDuplicate = duplicatePhones.has(normPhone);
                  const provName =
                    ARGENTINA_PROVINCES.find((pr) => pr.id === p.provinceId)?.code || p.provinceId;
                  const pct =
                    p.targetVotes > 0 ? Math.round((p.committedVotes / p.targetVotes) * 100) : 0;
                  const personalized = personalizeText(p);

                  return (
                    <div
                      key={p.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {p.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {p.role} · {provName} · {p.district} / {p.barrio}
                          </span>
                          {isDuplicate && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="w-3.5 h-3.5" /> Celular duplicado
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300">{p.notes}</div>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          <span>{p.phone}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Compromisos: {p.committedVotes}/{p.targetVotes} ({pct}%)
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Último contacto: {p.lastContact}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Estado de ${p.name}`}
                          value={p.status}
                          onChange={(e) =>
                            onUpdatePunteroStatus(p.id, e.target.value as Puntero['status'])
                          }
                          className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                        >
                          <option value="Activo">Activo</option>
                          <option value="Pendiente">Pendiente</option>
                          <option value="Alerta">Alerta</option>
                        </select>

                        <a
                          href={buildWhatsAppHref(p.phone, personalized)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Enviar WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: WHATSAPP AI DISPATCHER */}
      {tab === 'whatsapp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Redactor WhatsApp Asistido por IA
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Campaña & Día D
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                <span>Momento Operativo</span>
                <select
                  value={waPhase}
                  onChange={(e) => setWaPhase(e.target.value as typeof waPhase)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option>Campaña Territorial</option>
                  <option>Día de la Votación (Día D)</option>
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                <span>Segmento Destinatario</span>
                <select
                  value={waAudience}
                  onChange={(e) => setWaAudience(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option>Punteros y Referentes activos</option>
                  <option>Fiscales de Mesa (Apertura 8h y Cierre 18h)</option>
                  <option>Referentes en estado de Alerta</option>
                  <option>Vecinos indecisos relevados</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Tono del mensaje</span>
              <input
                value={waTone}
                onChange={(e) => setWaTone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Objetivo del envío</span>
              <textarea
                rows={2}
                value={waObjective}
                onChange={(e) => setWaObjective(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>

            <button
              type="button"
              onClick={handleGenerateWaDraft}
              disabled={waLoading}
              style={{ backgroundColor: accentHex }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {waLoading ? 'Redactando variantes con IA...' : 'Generar Guion WhatsApp con IA'}
            </button>

            {waError && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-3 text-xs text-amber-900 dark:text-amber-200">
                {waError}
              </div>
            )}

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Plantilla editable (variables: {'{nombre}'}, {'{localidad}'})</span>
              <textarea
                rows={5}
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          {/* Personalized Dispatch List */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Cola de Envío Personalizado ({filteredPunteros.length})
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                1-toque wa.me
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
              {filteredPunteros.map((p) => {
                const msg = personalizeText(p);
                return (
                  <div key={p.id} className="py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {p.name}
                        </span>
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {p.phone}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {p.barrio}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg">
                      {msg}
                    </p>
                    <div className="flex items-center gap-2">
                      <a
                        href={buildWhatsAppHref(p.phone, msg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Abrir en WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => copyMessageFor(p.id, msg)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {copiedId === p.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" /> Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copiar texto
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WALK APP RELEVAMIENTO PUERTA A PUERTA */}
      {tab === 'relevamiento' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateRelevamiento}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Cargar Sondeo en Campo (Offline Ready)
            </h2>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Barrio / Circuito</span>
              <input
                required
                value={relBarrio}
                onChange={(e) => setRelBarrio(e.target.value)}
                placeholder="Ej. Barrio Centro / Zona Estación"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Principal reclamo vecinal detectado</span>
              <input
                required
                value={relProblem}
                onChange={(e) => setRelProblem(e.target.value)}
                placeholder="Ej. Luminarias, seguridad, transporte, agua"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                <span>Disposición de Voto</span>
                <select
                  value={relIntent}
                  onChange={(e) =>
                    setRelIntent(e.target.value as RelevamientoEntry['voteIntention'])
                  }
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option>Favorable</option>
                  <option>Indeciso</option>
                  <option>Opositor</option>
                  <option>No Contesta</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                <span>WhatsApp Vecino (Opcional)</span>
                <input
                  value={relPhone}
                  onChange={(e) => setRelPhone(e.target.value)}
                  placeholder="+54 9 ..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              <span>Observaciones de la charla</span>
              <textarea
                rows={3}
                value={relComment}
                onChange={(e) => setRelComment(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <button
              type="submit"
              style={{ backgroundColor: accentHex }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registrar Relevamiento
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
              Historial de Relevamiento en {selectedProvince.name}
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {relevamientos
                .filter((r) => r.provinceId === selectedProvince.id)
                .map((r) => (
                  <div key={r.id} className="py-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {r.barrio} · {r.topProblem}
                      </span>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {r.date} · {r.voteIntention}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{r.comment}</p>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Relevó: {r.interviewer}</span>
                      {r.contactPhone && (
                        <a
                          href={buildWhatsAppHref(
                            r.contactPhone,
                            `Hola! Gracias por conversar con nuestro equipo en ${r.barrio} sobre ${r.topProblem}. Te acercamos nuestras propuestas para ${selectedProvince.name}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
                        >
                          Escribir por WhatsApp ({r.contactPhone})
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              {relevamientos.filter((r) => r.provinceId === selectedProvince.id).length === 0 && (
                <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                  Aún no hay encuestas puerta a puerta registradas en {selectedProvince.name}. Carga la primera desde el formulario.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
