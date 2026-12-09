import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import type { CandidacyCategory, CandidateProfile, MesaFiscal, ProvinceData } from '../types/campaign';

interface FiscalizacionViewProps {
  profile: CandidateProfile;
  selectedProvince: ProvinceData;
  selectedCategory: CandidacyCategory;
  mesas: MesaFiscal[];
  onAddMesa: (m: MesaFiscal) => void;
  onUpdateMesa: (id: string, patch: Partial<MesaFiscal>) => void;
  accentHex: string;
}

function waHref(phone: string, text: string) {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.startsWith('54') ? digits : `549${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export const FiscalizacionView: React.FC<FiscalizacionViewProps> = ({
  profile,
  selectedProvince,
  selectedCategory,
  mesas,
  onAddMesa,
  onUpdateMesa,
  accentHex,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Todas' | MesaFiscal['status']>('Todas');
  const [editingMesaId, setEditingMesaId] = useState<string | null>(null);
  const [showAllProvinces, setShowAllProvinces] = useState(false);

  // Add Mesa state
  const [showAddMesa, setShowAddMesa] = useState(false);
  const [escuela, setEscuela] = useState('');
  const [escuelaAddress, setEscuelaAddress] = useState('');
  const [mesaNumber, setMesaNumber] = useState('');
  const [fiscalName, setFiscalName] = useState('');
  const [fiscalPhone, setFiscalPhone] = useState('+54 9 ');

  // Fast Acta / Telegrama input state
  const [vOur, setVOur] = useState('120');
  const [vRival, setVRival] = useState('105');
  const [vOthers, setVOthers] = useState('45');
  const [vBlank, setVBlank] = useState('10');
  const [assignName, setAssignName] = useState('');
  const [assignPhone, setAssignPhone] = useState('+54 9 ');
  const [incidentText, setIncidentText] = useState('');

  const scopedMesas = useMemo(() => {
    return mesas.filter((m) => {
      if (!showAllProvinces && m.provinceId !== selectedProvince.id) return false;
      if (statusFilter !== 'Todas' && m.status !== statusFilter) return false;
      return true;
    });
  }, [mesas, showAllProvinces, selectedProvince.id, statusFilter]);

  // Mesas Testigo projection
  const actasCargadas = scopedMesas.filter((m) => m.votesOurList !== undefined);
  const totals = actasCargadas.reduce(
    (acc, m) => {
      acc.our += m.votesOurList ?? 0;
      acc.rival += m.votesMainRival ?? 0;
      acc.others += m.votesOthers ?? 0;
      acc.blank += m.votesBlankNull ?? 0;
      return acc;
    },
    { our: 0, rival: 0, others: 0, blank: 0 }
  );
  const totalValid = totals.our + totals.rival + totals.others;
  const ourPct = totalValid > 0 ? ((totals.our / totalValid) * 100).toFixed(1) : '0.0';
  const rivalPct = totalValid > 0 ? ((totals.rival / totalValid) * 100).toFixed(1) : '0.0';
  const othersPct = totalValid > 0 ? ((totals.others / totalValid) * 100).toFixed(1) : '0.0';

  const coveredCount = scopedMesas.filter((m) => m.status !== 'Sin Fiscal').length;
  const uncoveredCount = scopedMesas.filter((m) => m.status === 'Sin Fiscal').length;

  const handleCreateMesa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escuela.trim() || !mesaNumber.trim()) return;
    onAddMesa({
      id: `m-${Date.now()}`,
      provinceId: selectedProvince.id,
      district: selectedProvince.keyDistricts[0]?.name || selectedProvince.capital,
      escuela: escuela.trim(),
      escuelaAddress: escuelaAddress.trim() || selectedProvince.capital,
      mesaNumber: mesaNumber.trim(),
      electores: 350,
      lat: selectedProvince.lat + (Math.random() - 0.5) * 0.04,
      lng: selectedProvince.lng + (Math.random() - 0.5) * 0.04,
      fiscalName: fiscalName.trim(),
      fiscalPhone: fiscalName.trim() ? fiscalPhone.trim() : '',
      status: fiscalName.trim() ? 'Cubierta' : 'Sin Fiscal',
      bupReady: true,
    });
    setEscuela('');
    setEscuelaAddress('');
    setMesaNumber('');
    setFiscalName('');
    setFiscalPhone('+54 9 ');
    setShowAddMesa(false);
  };

  const openEditor = (m: MesaFiscal) => {
    setEditingMesaId(m.id);
    setAssignName(m.fiscalName || '');
    setAssignPhone(m.fiscalPhone || '+54 9 ');
    setVOur(String(m.votesOurList ?? 115));
    setVRival(String(m.votesMainRival ?? 102));
    setVOthers(String(m.votesOthers ?? 48));
    setVBlank(String(m.votesBlankNull ?? 9));
    setIncidentText(m.incidentNote || '');
  };

  const saveActa = (id: string) => {
    onUpdateMesa(id, {
      fiscalName: assignName.trim(),
      fiscalPhone: assignPhone.trim(),
      votesOurList: Number(vOur) || 0,
      votesMainRival: Number(vRival) || 0,
      votesOthers: Number(vOthers) || 0,
      votesBlankNull: Number(vBlank) || 0,
      status: 'Acta Cargada',
      incidentNote: incidentText.trim() || undefined,
    });
    setEditingMesaId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Operativo Día de la Votación · {selectedProvince.name} · {selectedCategory}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Fiscalización, Mesas Testigo y Actas (Día D)
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sistema: {selectedProvince.votingSystem}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAllProvinces((v) => !v)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {showAllProvinces ? `Ver solo ${selectedProvince.code}` : 'Ver las 24 Provincias'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddMesa((v) => !v)}
              style={{ backgroundColor: accentHex }}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Cargar Mesa / Escuela
            </button>
          </div>
        </div>

        {/* Status Filter Pills -> Segmented Buttons */}
        <div className="mt-4 flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {(
            ['Todas', 'Sin Fiscal', 'Cubierta', 'Confirmado 8h', 'Acta Cargada', 'Incidencia'] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* KPI & Mesas Testigo Projection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Mesas Cubiertas</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {coveredCount}/{scopedMesas.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Faltan {uncoveredCount} mesas
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Actas Procesadas</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {actasCargadas.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {totalValid.toLocaleString('es-AR')} votos válidos
            </div>
          </div>

          <div className="col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Coordinador General de Fiscalización
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono">
                {profile.whatsappCoordinatorPhone}
              </div>
            </div>
            <a
              href={waHref(
                profile.whatsappCoordinatorPhone,
                `Reporte rápido Comando ${selectedProvince.name}: ${coveredCount}/${scopedMesas.length} mesas cubiertas y ${actasCargadas.length} actas procesadas.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-semibold shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Reportar por WhatsApp
            </a>
          </div>
        </div>

        {/* Live Mesas Testigo Escrutinio Provisorio Propio */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Escrutinio Provisorio Propio (Mesas Testigo)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Proyección en tiempo real con actas cargadas offline/online
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {actasCargadas.length} mesas
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-900 dark:text-slate-100">
                  {profile.partyName} ({profile.candidateName})
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {ourPct}% ({totals.our.toLocaleString('es-AR')} votos)
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${ourPct}%`, backgroundColor: accentHex }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300">Principal Fuerza Rival</span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {rivalPct}% ({totals.rival.toLocaleString('es-AR')} votos)
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-slate-500 transition-all duration-300"
                  style={{ width: `${rivalPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-500 dark:text-slate-400">Otras Listas</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {othersPct}% ({totals.others.toLocaleString('es-AR')} votos)
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-slate-300 dark:bg-slate-600 transition-all duration-300"
                  style={{ width: `${othersPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAddMesa && (
        <form
          onSubmit={handleCreateMesa}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Agregar Escuela y Mesa en {selectedProvince.name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              required
              value={escuela}
              onChange={(e) => setEscuela(e.target.value)}
              placeholder="Nombre de Escuela"
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />
            <input
              value={escuelaAddress}
              onChange={(e) => setEscuelaAddress(e.target.value)}
              placeholder="Dirección"
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />
            <input
              required
              value={mesaNumber}
              onChange={(e) => setMesaNumber(e.target.value)}
              placeholder="N° Mesa (ej. 1048)"
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono"
            />
            <input
              value={fiscalName}
              onChange={(e) => setFiscalName(e.target.value)}
              placeholder="Fiscal (opcional)"
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />
            <input
              value={fiscalPhone}
              onChange={(e) => setFiscalPhone(e.target.value)}
              placeholder="+54 9 ... WhatsApp"
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddMesa(false)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              style={{ backgroundColor: accentHex }}
              className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              Guardar Mesa
            </button>
          </div>
        </form>
      )}

      {/* Mesas List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {scopedMesas.map((m) => {
          const isEditing = editingMesaId === m.id;
          return (
            <div key={m.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                      Mesa {m.mesaNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        m.status === 'Sin Fiscal'
                          ? 'text-red-600 dark:text-red-400'
                          : m.status === 'Incidencia'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {m.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{m.district}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {m.escuela}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {m.escuelaAddress} ·{' '}
                    {m.fiscalName ? (
                      <>
                        Fiscal: <strong className="text-slate-800 dark:text-slate-200">{m.fiscalName}</strong> ({m.fiscalPhone})
                      </>
                    ) : (
                      <span className="text-red-600 dark:text-red-400 font-medium">
                        Requiere asignación urgente
                      </span>
                    )}
                  </div>
                  {m.votesOurList !== undefined && (
                    <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      Acta: Propios {m.votesOurList} · Rival {m.votesMainRival} · Otros {m.votesOthers} · B/N {m.votesBlankNull}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {m.status !== 'Confirmado 8h' && m.fiscalName && (
                    <button
                      type="button"
                      onClick={() => onUpdateMesa(m.id, { status: 'Confirmado 8h' })}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Presentismo 8h
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => (isEditing ? setEditingMesaId(null) : openEditor(m))}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {isEditing ? 'Cerrar' : 'Asignar / Cargar Acta'}
                  </button>

                  {m.fiscalPhone ? (
                    <a
                      href={waHref(
                        m.fiscalPhone,
                        `Hola ${m.fiscalName}, te contactamos del Comando ${profile.candidateName} por la Mesa ${m.mesaNumber} (${m.escuela}). Por favor confirmá apertura 08:00 hs o enviá foto del certificado al cierre.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Fiscal
                    </a>
                  ) : (
                    <a
                      href={waHref(
                        profile.whatsappCoordinatorPhone,
                        `ALERTA: La Mesa ${m.mesaNumber} en ${m.escuela} (${m.district}) está SIN FISCAL asignado.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-semibold"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Pedir Reemplazo
                    </a>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                  <label className="text-xs space-y-1 lg:col-span-2">
                    <span className="text-slate-500">Fiscal Titular</span>
                    <input
                      value={assignName}
                      onChange={(e) => setAssignName(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm"
                    />
                  </label>
                  <label className="text-xs space-y-1 lg:col-span-2">
                    <span className="text-slate-500">Celular WhatsApp</span>
                    <input
                      value={assignPhone}
                      onChange={(e) => setAssignPhone(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm font-mono"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Nuestros Votos</span>
                    <input
                      type="number"
                      value={vOur}
                      onChange={(e) => setVOur(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm font-mono"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Rival Principal</span>
                    <input
                      type="number"
                      value={vRival}
                      onChange={(e) => setVRival(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm font-mono"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Otros</span>
                    <input
                      type="number"
                      value={vOthers}
                      onChange={(e) => setVOthers(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm font-mono"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Blanco / Nulo</span>
                    <input
                      type="number"
                      value={vBlank}
                      onChange={(e) => setVBlank(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm font-mono"
                    />
                  </label>
                  <label className="text-xs space-y-1 lg:col-span-3">
                    <span className="text-slate-500">Nota / Incidencia BUP</span>
                    <input
                      value={incidentText}
                      onChange={(e) => setIncidentText(e.target.value)}
                      placeholder="Ej. Sin novedades, certificado firmado"
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-sm"
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => saveActa(m.id)}
                      style={{ backgroundColor: accentHex }}
                      className="w-full min-h-[40px] rounded-lg text-xs font-semibold text-white cursor-pointer"
                    >
                      Guardar Acta Offline
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {scopedMesas.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <AlertCircle className="w-5 h-5 mx-auto mb-2 text-slate-400" />
            No hay mesas registradas con este filtro en {selectedProvince.name}. Carga una mesa nueva arriba.
          </div>
        )}
      </div>
    </div>
  );
};
