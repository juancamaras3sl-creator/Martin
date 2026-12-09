import React, { useState } from 'react';
import { Download, FileText, Plus, Search, Sparkles } from 'lucide-react';
import type { CampaignDocument, CandidacyCategory, ProvinceData } from '../types/campaign';

interface DocumentsReportsViewProps {
  selectedProvince: ProvinceData;
  selectedCategory: CandidacyCategory;
  documents: CampaignDocument[];
  onAddDocument: (doc: CampaignDocument) => void;
  isOnline: boolean;
  accentHex: string;
}

export const DocumentsReportsView: React.FC<DocumentsReportsViewProps> = ({
  selectedProvince,
  selectedCategory,
  documents,
  onAddDocument,
  isOnline,
  accentHex,
}) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'search' | 'report'>('search');
  const [zeroQuota, setZeroQuota] = useState(true);
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [showAddDoc, setShowAddDoc] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCat, setDocCat] = useState<CampaignDocument['category']>('Plataforma');
  const [docContent, setDocContent] = useState('');

  const handleRunQuery = async (overrideMode?: 'search' | 'report', overrideQuery?: string) => {
    const activeMode = overrideMode ?? mode;
    const activeQuery = (overrideQuery ?? query).trim();
    if (!activeQuery) return;

    if (!isOnline || zeroQuota) {
      // Zero-quota local natural keyword search across stored IndexedDB documents
      const stopWords = new Set(['para', 'como', 'sobre', 'donde', 'cual', 'entre', 'ante', 'del', 'las', 'los', 'una', 'unos', 'que', 'por', 'con']);
      const terms = activeQuery
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 2 && !stopWords.has(t));
      const matches = documents
        .map((d) => {
          const hay = `${d.title} ${d.category} ${d.content}`.toLowerCase();
          let score = 0;
          for (const t of terms) {
            if (hay.includes(t)) score += d.title.toLowerCase().includes(t) ? 3 : 1;
          }
          return { doc: d, score };
        })
        .filter((x) => x.score > 0 || activeMode === 'report')
        .sort((a, b) => b.score - a.score);

      if (matches.length === 0) {
        setOutput('No se encontraron coincidencias en los documentos cargados. Prueba con otra palabra clave.');
      } else if (activeMode === 'report') {
        setOutput(
          `# Reporte Ejecutivo — ${selectedProvince.name} (${selectedCategory})\n` +
            `Consulta: ${activeQuery}\n\n` +
            matches.map((m) => `## ${m.doc.title} (${m.doc.category})\n${m.doc.content}`).join('\n\n')
        );
      } else {
        setOutput(
          `Resultados encontrados (${matches.length} documentos · Búsqueda Directa Sin Cuota):\n\n` +
            matches.map((m) => `• ${m.doc.title} (${m.doc.category})\n${m.doc.content}`).join('\n\n')
        );
      }
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/doc-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: activeQuery,
          mode: activeMode,
          zeroQuota,
          documents: documents.map((d) => ({
            title: d.title,
            category: d.category,
            content: d.content,
          })),
          provinceName: selectedProvince.name,
          category: selectedCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al procesar documentos');
      setOutput(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim()) return;
    onAddDocument({
      id: `doc-${Date.now()}`,
      title: docTitle.trim(),
      category: docCat,
      updatedAt: new Date().toISOString().slice(0, 10),
      content: docContent.trim(),
    });
    setDocTitle('');
    setDocContent('');
    setShowAddDoc(false);
  };

  const downloadReport = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-${selectedProvince.code.toLowerCase()}-2027.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Búsqueda Semántica & Reportes Dinámicos · {selectedProvince.name}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Documentos de Campaña y Reportes Automáticos IA
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddDoc((v) => !v)}
          style={{ backgroundColor: accentHex }}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Incorporar Documento
        </button>
      </div>

      {showAddDoc && (
        <form
          onSubmit={handleCreateDoc}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Título del documento o instructivo"
              className="sm:col-span-2 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            />
            <select
              value={docCat}
              onChange={(e) => setDocCat(e.target.value as CampaignDocument['category'])}
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm"
            >
              <option>Plataforma</option>
              <option>Manual Fiscal</option>
              <option>Legal y BUP</option>
              <option>Relevamiento</option>
            </select>
          </div>
          <textarea
            required
            rows={4}
            value={docContent}
            onChange={(e) => setDocContent(e.target.value)}
            placeholder="Pega aquí el texto del documento, reglamento o informe de campo..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-sm"
          />
          <button
            type="submit"
            style={{ backgroundColor: accentHex }}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer"
          >
            Guardar en Base Documental Offline
          </button>
        </form>
      )}

      {/* Natural Language Query + Dynamic Report Generator */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl max-w-md">
            <button
              type="button"
              onClick={() => setMode('search')}
              className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                mode === 'search'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Buscar en Lenguaje Natural
            </button>
            <button
              type="button"
              onClick={() => setMode('report')}
              className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                mode === 'report'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Generar Reporte Dinámico
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setZeroQuota(true)}
              className={`min-h-[34px] px-3 py-1 rounded-lg border font-medium cursor-pointer ${
                zeroQuota
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Directo Sin Cuota (Ilimitado)
            </button>
            <button
              type="button"
              onClick={() => setZeroQuota(false)}
              className={`min-h-[34px] px-3 py-1 rounded-lg border font-medium cursor-pointer ${
                !zeroQuota
                  ? 'border-sky-600 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Síntesis con IA
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'search'
                  ? 'Ej. ¿Qué debe hacer el fiscal ante un voto recurrido en BUP o qué exige INFIPP?'
                  : 'Ej. Reporte ejecutivo para reunión de mesa chica sobre fiscalización y pauta...'
              }
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => handleRunQuery()}
            disabled={loading || !query.trim()}
            style={{ backgroundColor: accentHex }}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Procesando...' : mode === 'report' ? 'Generar Reporte' : 'Consultar'}
          </button>
        </div>

        {/* One-click quick report presets */}
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const q = `Resumen operativo del protocolo Día D en Boleta Única (BUP) y horarios clave de WhatsApp para ${selectedProvince.name}`;
              setMode('report');
              setQuery(q);
              handleRunQuery('report', q);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Reporte Rápido: Protocolo Día D BUP
          </button>
          <button
            type="button"
            onClick={() => {
              const q = 'Obligaciones legales de financiamiento, pauta en redes y rendición INFIPP ante la CNE';
              setMode('search');
              setQuery(q);
              handleRunQuery('search', q);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Consultar: Normativa CNE e INFIPP
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        {output && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={downloadReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar Reporte (.md)
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {output}
            </div>
          </div>
        )}
      </section>

      {/* Vault Documents */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {documents.map((d) => (
          <div
            key={d.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{d.category}</span>
              <span className="font-mono">{d.updatedAt}</span>
            </div>
            <div className="flex items-start gap-2">
              <FileText className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{d.title}</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{d.content}</p>
          </div>
        ))}
      </section>
    </div>
  );
};
