import React, { useState } from 'react';
import { Calendar, CheckSquare, Pin, Plus, Sparkles, Square, StickyNote, Trash2 } from 'lucide-react';
import type { AgendaEvent, CampaignNote, CandidacyCategory, ProvinceData } from '../types/campaign';

interface AgendaNotesViewProps {
  selectedProvince: ProvinceData;
  selectedCategory: CandidacyCategory;
  notes: CampaignNote[];
  onAddNote: (n: CampaignNote) => void;
  onTogglePinNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  agenda: AgendaEvent[];
  onAddEvent: (ev: AgendaEvent) => void;
  onToggleEvent: (id: string) => void;
  isOnline: boolean;
  accentHex: string;
}

export const AgendaNotesView: React.FC<AgendaNotesViewProps> = ({
  selectedProvince,
  selectedCategory,
  notes,
  onAddNote,
  onTogglePinNote,
  onDeleteNote,
  agenda,
  onAddEvent,
  onToggleEvent,
  isOnline,
  accentHex,
}) => {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCat, setNoteCat] = useState<CampaignNote['category']>('Territorio');
  const [noteContent, setNoteContent] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);

  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(new Date().toISOString().slice(0, 10));
  const [evTime, setEvTime] = useState('18:00');
  const [evType, setEvType] = useState<AgendaEvent['type']>('Recorrida');
  const [evLoc, setEvLoc] = useState('');

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    onAddNote({
      id: `n-${Date.now()}`,
      title: noteTitle.trim(),
      category: noteCat,
      provinceId: selectedProvince.id,
      content: noteContent.trim(),
      pinned: false,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    setNoteTitle('');
    setNoteContent('');
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    onAddEvent({
      id: `ev-${Date.now()}`,
      title: evTitle.trim(),
      date: evDate,
      time: evTime,
      type: evType,
      provinceId: selectedProvince.id,
      location: evLoc.trim() || selectedProvince.capital,
      reminderMinutes: 30,
      completed: false,
    });
    setEvTitle('');
    setEvLoc('');
  };

  const handleSummarizeNotes = async () => {
    if (!isOnline) {
      setAiError('Modo offline: tus notas están guardadas localmente. Reconéctate para sintetizar tareas con IA.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const notesText = notes
        .map((n) => `[${n.category}] ${n.title}: ${n.content}`)
        .join('\n\n');
      const res = await fetch('/api/ai/notes-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notesText,
          provinceName: selectedProvince.name,
          category: selectedCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al analizar notas');
      setAiSummary(data.summary);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setAiLoading(false);
    }
  };

  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const sortedAgenda = [...agenda].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Organización Offline-First · {selectedProvince.name}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Anotador de Campaña y Agenda Electoral 2027
          </h1>
        </div>
        <button
          type="button"
          onClick={handleSummarizeNotes}
          disabled={aiLoading || notes.length === 0}
          style={{ backgroundColor: accentHex }}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {aiLoading ? 'Sintetizando notas...' : 'Extraer Tareas con IA'}
        </button>
      </div>

      {aiError && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200">
          {aiError}
        </div>
      )}

      {aiSummary && (
        <div className="rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30 p-5 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
          <div className="text-xs font-bold text-sky-800 dark:text-sky-300 mb-2">
            Síntesis Ejecutiva y Plan de Acción IA
          </div>
          {aiSummary}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: ANOTADOR DE CAMPAÑA */}
        <section className="lg:col-span-6 space-y-4">
          <form
            onSubmit={handleSaveNote}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-slate-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Anotador Rápido (Offline)
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Título de la nota"
                className="sm:col-span-2 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              />
              <select
                value={noteCat}
                onChange={(e) => setNoteCat(e.target.value as CampaignNote['category'])}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                <option>Territorio</option>
                <option>Discurso</option>
                <option>Medios</option>
                <option>Día D</option>
                <option>Oposición</option>
              </select>
            </div>

            <textarea
              required
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Anota ideas de discurso, pedidos vecinales, contactos o alertas de fiscalización..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm"
            />

            <button
              type="submit"
              style={{ backgroundColor: accentHex }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Guardar Nota
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {sortedNotes.map((n) => (
              <div key={n.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {n.category} · {n.updatedAt}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {n.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTogglePinNote(n.id)}
                      title="Fijar nota"
                      className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${
                        n.pinned
                          ? 'text-sky-600 bg-sky-50 dark:bg-sky-950/50'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      title="Eliminar nota"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {n.content}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* RIGHT: AGENDA ELECTORAL Y RECORRIDAS */}
        <section className="lg:col-span-6 space-y-4">
          <form
            onSubmit={handleSaveEvent}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Agendar Hito o Recorrida
              </h2>
            </div>

            <input
              required
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Ej. Caminata centro comercial / Entrevista radio local"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="date"
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono"
              />
              <input
                type="time"
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-mono"
              />
              <select
                value={evType}
                onChange={(e) => setEvType(e.target.value as AgendaEvent['type'])}
                className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
              >
                <option>Recorrida</option>
                <option>Medios</option>
                <option>Capacitación Fiscales</option>
                <option>Reunión Equipo</option>
                <option>Electoral Oficial</option>
              </select>
            </div>

            <input
              value={evLoc}
              onChange={(e) => setEvLoc(e.target.value)}
              placeholder={`Lugar (por defecto ${selectedProvince.capital})`}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />

            <button
              type="submit"
              style={{ backgroundColor: accentHex }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar a la Agenda
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {sortedAgenda.map((ev) => (
              <div
                key={ev.id}
                className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
              >
                <button
                  type="button"
                  onClick={() => onToggleEvent(ev.id)}
                  className="mt-0.5 text-slate-500 hover:text-sky-600 cursor-pointer shrink-0"
                  aria-label="Marcar evento completado"
                >
                  {ev.completed ? (
                    <CheckSquare className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {ev.date} · {ev.time} hs · {ev.type}
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      ev.completed
                        ? 'line-through text-slate-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {ev.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{ev.location}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
