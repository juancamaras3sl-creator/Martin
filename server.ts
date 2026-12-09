import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// ---------------------------------------------------------------------------
// In-memory TTL Cache to eliminate duplicate quota consumption
// ---------------------------------------------------------------------------
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
const responseCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs = 15 * 60 * 1000) {
  responseCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// ---------------------------------------------------------------------------
// Live Argentine RSS Media Feeds (Zero AI Quota, Real-Time Sources)
// ---------------------------------------------------------------------------
interface LiveNewsItem {
  title: string;
  link: string;
  summary: string;
  pubDate: string;
  source: string;
}

const ARG_RSS_FEEDS: Array<{ name: string; url: string; regions: string[] }> = [
  { name: 'Ámbito Política', url: 'https://www.ambito.com/rss/pages/politica.xml', regions: ['all'] },
  { name: 'Clarín Política', url: 'https://www.clarin.com/rss/politica/', regions: ['all'] },
  { name: 'La Nación Política', url: 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/politica/', regions: ['all'] },
  { name: 'Infobae', url: 'https://www.infobae.com/arc/outboundfeeds/rss/', regions: ['all'] },
  { name: 'Perfil Política', url: 'https://www.perfil.com/feed/politica', regions: ['all'] },
  { name: 'El Día (La Plata / PBA)', url: 'https://www.eldia.com/rss/politica.xml', regions: ['Buenos Aires', 'PBA'] },
  { name: 'Cadena 3 (Córdoba)', url: 'https://www.cadena3.com/rss/politica.xml', regions: ['Córdoba', 'all'] },
  { name: 'El Litoral (Santa Fe)', url: 'https://www.ellitoral.com/rss/politica.xml', regions: ['Santa Fe', 'Entre Ríos', 'Corrientes'] },
  { name: 'Diario Río Negro (Patagonia)', url: 'https://www.rionegro.com.ar/feed/', regions: ['Río Negro', 'Neuquén', 'Patagonia'] },
  { name: 'LM Neuquén', url: 'https://www.lmneuquen.com/rss/politica.xml', regions: ['Neuquén', 'Río Negro'] },
  { name: 'El Chubut', url: 'https://www.elchubut.com.ar/rss/politica.xml', regions: ['Chubut', 'Santa Cruz', 'Tierra del Fuego'] },
];

function stripHtmlAndCdata(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? stripHtmlAndCdata(m[1]) : '';
}

async function fetchRssFeed(feed: { name: string; url: string }): Promise<LiveNewsItem[]> {
  const cacheKey = `rss:${feed.url}`;
  const cached = getCached<LiveNewsItem[]>(cacheKey);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(feed.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Territorio2027/1.0)' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const xml = await res.text();
    const items: LiveNewsItem[] = [];
    const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
    for (const block of itemMatches.slice(0, 15)) {
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const summary = extractTag(block, 'description').slice(0, 260);
      const pubDate = extractTag(block, 'pubDate');
      if (title && link) {
        items.push({ title, link, summary, pubDate, source: feed.name });
      }
    }
    setCached(cacheKey, items, 5 * 60 * 1000);
    return items;
  } catch {
    return [];
  }
}

async function searchLiveArgentineNews(
  provinceName: string,
  category: string,
  focus: string,
  customQuery?: string
): Promise<LiveNewsItem[]> {
  const selectedFeeds = ARG_RSS_FEEDS.filter(
    (f) => f.regions.includes('all') || f.regions.some((r) => provinceName.toLowerCase().includes(r.toLowerCase()))
  );

  const results = await Promise.all(selectedFeeds.map(fetchRssFeed));
  const allItems = results.flat();

  // Score relevance without consuming any AI quota
  const focusKeywords: Record<string, string[]> = {
    polls: ['encuesta', 'sondeo', 'imagen', 'intención', 'voto', 'consultora', 'electoral', 'elecciones'],
    media: ['provincia', 'gobernador', 'intendente', 'legislatura', 'presupuesto', 'seguridad', 'obra', 'municipio'],
    social: ['redes', 'twitter', 'tiktok', 'instagram', 'polémica', 'reclamo', 'debate', 'tendencia'],
    calendar: ['2027', 'boleta única', 'paso', 'calendario', 'elecciones', 'cne', 'senado', 'diputados'],
    custom: (customQuery || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2),
  };

  const provTerms = provinceName
    .toLowerCase()
    .replace('ciudad autónoma de ', '')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const catTerm = category.toLowerCase();
  const terms = [...(focusKeywords[focus] || []), ...provTerms, catTerm];

  const scored = allItems.map((item) => {
    const hay = `${item.title} ${item.summary} ${item.source}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (hay.includes(t)) score += provTerms.includes(t) ? 4 : 2;
    }
    if (item.source.toLowerCase().includes(provTerms[0] || '___')) score += 3;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const seenTitles = new Set<string>();
  const top: LiveNewsItem[] = [];
  for (const s of scored) {
    if (!seenTitles.has(s.item.title)) {
      seenTitles.add(s.item.title);
      top.push(s.item);
    }
    if (top.length >= 14) break;
  }
  return top;
}

// ---------------------------------------------------------------------------
// Gemini Client & Resilient Retry / Model Fallback Helper
// ---------------------------------------------------------------------------
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.toLowerCase().includes('quota');
}

async function generateWithResilience(
  params: {
    contents: string;
    systemInstruction?: string;
    preferLight?: boolean;
  }
): Promise<{ text: string; modelUsed: string }> {
  const ai = getAiClient();
  // Use gemini-3.1-flash-lite first when preferLight is true (higher free-tier RPM/TPM),
  // otherwise try gemini-4-hydrogen and automatically fall back to gemini-3.1-flash-lite on 429.
  const modelsToTry = params.preferLight
    ? ['gemini-3.1-flash-lite', 'gemini-4-hydrogen']
    : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

  let lastError: unknown;
  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: Record<string, unknown> = {};
        if (params.systemInstruction) {
          config.systemInstruction = params.systemInstruction;
        }
        if (model === 'gemini-4-hydrogen') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config,
        });
        return { text: response.text || '', modelUsed: model };
      } catch (err) {
        lastError = err;
        if (isRateLimitError(err)) {
          // Brief backoff before retrying or moving to fallback model
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
          continue;
        }
        throw err;
      }
    }
  }
  throw lastError;
}

function handleAiError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'GEMINI_API_KEY_MISSING') {
    return res.status(503).json({
      error:
        'La clave GEMINI_API_KEY no está configurada. Puedes usar el modo Búsqueda Directa Sin Cuota o configurarla en Settings > Secrets.',
      code: 'GEMINI_API_KEY_MISSING',
    });
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return res.status(403).json({
      error: 'Clave de API inválida o sin permisos. Verifica GEMINI_API_KEY en Settings > Secrets.',
      code: 'API_KEY_ERROR',
    });
  }
  if (isRateLimitError(err)) {
    return res.status(429).json({
      error:
        'Se alcanzó el límite temporal de solicitudes de la API gratuita. Puedes usar el modo "Búsqueda Directa Sin Cuota" o actualizar tu clave en Settings > Secrets.',
      code: 'RATE_LIMIT',
    });
  }
  console.error('[AI Route Error]', err);
  return res.status(500).json({
    error: 'No se pudo completar el análisis en este momento.',
    details: msg,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // 0. Unlimited Zero-Quota Live Argentine Media & News Endpoint
  app.get('/api/live-news', async (req, res) => {
    const provinceName = String(req.query.provinceName || 'Argentina');
    const category = String(req.query.category || 'Gobernador');
    const focus = String(req.query.focus || 'media');
    const customQuery = String(req.query.customQuery || '');

    const items = await searchLiveArgentineNews(provinceName, category, focus, customQuery);
    res.json({
      items,
      count: items.length,
      mode: 'rss-direct',
      generatedAt: new Date().toISOString(),
    });
  });

  // 1. Live Intelligence (Zero-Quota RSS Direct + Optional AI Synthesis without googleSearch quota bottleneck)
  app.post('/api/ai/live-intel', async (req, res) => {
    const { provinceName, category, focus, customQuery, mode } = req.body as {
      provinceName?: string;
      category?: string;
      focus?: 'polls' | 'media' | 'social' | 'calendar' | 'custom';
      customQuery?: string;
      mode?: 'direct' | 'ai';
    };

    const prov = provinceName || 'Argentina (Nacional)';
    const cat = category || 'Gobernador';
    const activeFocus = focus || 'media';
    const cacheKey = `intel:${mode || 'ai'}:${prov}:${cat}:${activeFocus}:${customQuery || ''}`;

    const cached = getCached<{
      text: string;
      sources: Array<{ title: string; uri: string }>;
      items: LiveNewsItem[];
      modeUsed: string;
      generatedAt: string;
    }>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Step A: Always fetch real live Argentine RSS feeds (0 AI quota, unlimited!)
    const liveItems = await searchLiveArgentineNews(prov, cat, activeFocus, customQuery);
    const sources = liveItems.map((i) => ({ title: `${i.source}: ${i.title}`, uri: i.link }));

    const formatDirectSummary = (items: LiveNewsItem[]) => {
      if (items.length === 0) {
        return `No se encontraron notas recientes en los feeds RSS activos para "${customQuery || prov}". Prueba con términos más amplios o abre los diarios locales directamente.`;
      }
      return (
        `Relevamiento en vivo desde medios argentinos (${items.length} noticias activas · Sin consumo de cuota IA):\n\n` +
        items
          .map(
            (it, idx) =>
              `${idx + 1}. [${it.source}] ${it.title}\n   ${it.summary ? `${it.summary}\n   ` : ''}${it.pubDate ? `Fecha: ${it.pubDate}` : ''}`
          )
          .join('\n\n')
      );
    };

    // If user requested Direct (zero-quota) mode, return immediately!
    if (mode === 'direct') {
      const payload = {
        text: formatDirectSummary(liveItems),
        sources,
        items: liveItems,
        modeUsed: 'direct-rss',
        generatedAt: new Date().toISOString(),
      };
      setCached(cacheKey, payload, 5 * 60 * 1000);
      return res.json(payload);
    }

    // Step B: AI Synthesis grounded on the live RSS headlines (does NOT hit restricted googleSearch quota!)
    try {
      const headlinesBlock = liveItems
        .slice(0, 10)
        .map((it, idx) => `[${idx + 1}] (${it.source} - ${it.pubDate}): ${it.title}. ${it.summary}`)
        .join('\n');

      const prompt = `Contexto Electoral Argentina 2027 — Distrito: ${prov} — Categoría: ${cat} — Foco: ${activeFocus}${
        customQuery ? ` — Consulta: ${customQuery}` : ''
      }.

Titulares reales obtenidos en vivo de medios argentinos hoy:
${headlinesBlock || '(Sin titulares filtrados; responde con el contexto electoral vigente)'}

Sintetiza en español rioplatense profesional y políticamente neutral:
1. Panorama actual y temas destacados en los medios citados (referencia los números [1], [2], etc.).
2. Claves estratégicas y percepción ciudadana para una campaña a ${cat} en ${prov}.
3. Recomendación táctica de comunicación y territorio.`;

      const aiRes = await generateWithResilience({
        contents: prompt,
        preferLight: true,
        systemInstruction:
          'Eres un analista electoral argentino neutral. Basa tu análisis en los titulares reales provistos y diferencia hechos verificados de análisis táctico.',
      });

      const payload = {
        text: aiRes.text,
        sources,
        items: liveItems,
        modeUsed: aiRes.modelUsed,
        generatedAt: new Date().toISOString(),
      };
      setCached(cacheKey, payload, 15 * 60 * 1000);
      return res.json(payload);
    } catch (err) {
      // If Gemini API hits 429 or is unconfigured, still deliver the real live RSS news cleanly with a clear note
      if (isRateLimitError(err) || (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING')) {
        const payload = {
          text:
            `[Mostrando fuentes en vivo sin síntesis IA por límite temporal de cuota Gemini]\n\n` +
            formatDirectSummary(liveItems),
          sources,
          items: liveItems,
          modeUsed: 'direct-rss-fallback',
          generatedAt: new Date().toISOString(),
        };
        return res.json(payload);
      }
      return handleAiError(res, err);
    }
  });

  // 2. Predictive Analytics & Electoral Scenario Modeling
  app.post('/api/ai/predictive', async (req, res) => {
    try {
      const {
        provinceName,
        category,
        candidateName,
        committedVotes,
        targetVotes,
        fiscalCoveragePct,
        baseVoteIntentPct,
        undecidedPct,
        turnoutPct,
      } = req.body as Record<string, string | number>;

      const cacheKey = `pred:${provinceName}:${category}:${fiscalCoveragePct}:${baseVoteIntentPct}:${undecidedPct}:${turnoutPct}`;
      const cached = getCached<{ analysis: string; generatedAt: string }>(cacheKey);
      if (cached) return res.json(cached);

      const prompt = `Genera un análisis predictivo estratégico para las elecciones 2027 en Argentina:
- Distrito: ${provinceName}
- Categoría: ${category}
- Candidato/Espacio: ${candidateName || 'Candidatura Activa'}
- Intención de voto base estimada: ${baseVoteIntentPct}%
- Indecisos actuales: ${undecidedPct}%
- Participación proyectada: ${turnoutPct}%
- Cobertura actual de fiscales de mesa: ${fiscalCoveragePct}%
- Votos comprometidos por red de punteros/referentes: ${committedVotes} de una meta territorial de ${targetVotes}

Analiza:
1. Escenario conservador, base y optimista de transferencia de indecisos.
2. Impacto cuantitativo de subir la cobertura de fiscalización del ${fiscalCoveragePct}% al 100%.
3. Plan táctico de 4 acciones prioritarias en territorio y comunicación digital.`;

      const aiRes = await generateWithResilience({
        contents: prompt,
        preferLight: true,
        systemInstruction:
          'Eres un director de analítica electoral predictiva en Argentina. Entrega análisis rigurosos, realistas y accionables en español.',
      });

      const payload = { analysis: aiRes.text, generatedAt: new Date().toISOString() };
      setCached(cacheKey, payload, 20 * 60 * 1000);
      res.json(payload);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 3. AI WhatsApp Message Drafter
  app.post('/api/ai/whatsapp-draft', async (req, res) => {
    try {
      const { audience, phase, provinceName, category, candidateName, tone, objective } = req.body as {
        audience: string;
        phase: string;
        provinceName: string;
        category: string;
        candidateName: string;
        tone: string;
        objective: string;
      };

      const prompt = `Redacta un mensaje breve, humano y efectivo para enviar por WhatsApp en Argentina.
- Destinatario: ${audience}
- Momento: ${phase}
- Distrito: ${provinceName}
- Categoría: ${category}
- Candidato: ${candidateName}
- Tono: ${tone}
- Objetivo: ${objective}

Reglas: usa variables {nombre}, {localidad}, {escuela}, {mesa} cuando apliquen. Máximo 90 palabras. Entrega 2 variantes claras.`;

      const aiRes = await generateWithResilience({ contents: prompt, preferLight: true });
      res.json({ draft: aiRes.text, generatedAt: new Date().toISOString() });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 4. Natural Language Document Search & Dynamic Report Generation (with Zero-Quota Direct Mode)
  app.post('/api/ai/doc-search', async (req, res) => {
    try {
      const { query, mode, documents, provinceName, category, zeroQuota } = req.body as {
        query: string;
        mode: 'search' | 'report';
        documents: Array<{ title: string; category: string; content: string }>;
        provinceName: string;
        category: string;
        zeroQuota?: boolean;
      };

      const docs = documents || [];

      const runLocalDocumentSearch = () => {
        const stopWords = new Set(['para', 'como', 'sobre', 'donde', 'cual', 'entre', 'ante', 'del', 'las', 'los', 'una', 'unos', 'que', 'por', 'con']);
        const terms = query
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s]/gu, ' ')
          .split(/\s+/)
          .filter((t) => t.length > 2 && !stopWords.has(t));

        const scored = docs
          .map((d) => {
            const hay = `${d.title} ${d.category} ${d.content}`.toLowerCase();
            let score = 0;
            for (const t of terms) {
              if (hay.includes(t)) score += d.title.toLowerCase().includes(t) ? 3 : 1;
            }
            return { doc: d, score };
          })
          .filter((x) => x.score > 0 || mode === 'report')
          .sort((a, b) => b.score - a.score);

        if (scored.length === 0) {
          return `No se encontraron coincidencias directas para "${query}" en los ${docs.length} documentos indexados.`;
        }
        if (mode === 'report') {
          return (
            `# Reporte Ejecutivo — ${provinceName} (${category})\n` +
            `Consulta: ${query}\nFecha: ${new Date().toLocaleDateString('es-AR')}\n\n` +
            scored
              .map((s) => `## ${s.doc.title} (${s.doc.category})\n${s.doc.content}`)
              .join('\n\n')
          );
        }
        return scored
          .map((s) => `• **${s.doc.title}** (${s.doc.category})\n${s.doc.content}`)
          .join('\n\n');
      };

      if (zeroQuota) {
        return res.json({ result: runLocalDocumentSearch(), generatedAt: new Date().toISOString() });
      }

      const corpus = docs
        .map((d, i) => `### Documento ${i + 1}: ${d.title} (${d.category})\n${d.content}`)
        .join('\n\n');

      const prompt =
        mode === 'report'
          ? `Genera un Reporte Ejecutivo Dinámico para el Comando 2027 (${provinceName} — ${category}) sobre: "${query}". Basado en:\n\n${corpus}`
          : `Responde en lenguaje natural a: "${query}" (Contexto: ${provinceName}, ${category}) citando los documentos:\n\n${corpus}`;

      try {
        const aiRes = await generateWithResilience({
          contents: prompt,
          preferLight: true,
          systemInstruction: 'Eres el motor documental del comando electoral. Responde con precisión en español.',
        });
        return res.json({ result: aiRes.text, generatedAt: new Date().toISOString() });
      } catch (err) {
        if (isRateLimitError(err)) {
          return res.json({
            result: `[Búsqueda documental directa sin cuota IA]\n\n${runLocalDocumentSearch()}`,
            generatedAt: new Date().toISOString(),
          });
        }
        throw err;
      }
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 5. AI Note Summarizer & Action Extractor
  app.post('/api/ai/notes-assist', async (req, res) => {
    try {
      const { notesText, provinceName, category } = req.body as {
        notesText: string;
        provinceName: string;
        category: string;
      };
      const aiRes = await generateWithResilience({
        contents: `Analiza estas notas de campaña (${provinceName} — ${category}) y extrae: 1) Síntesis ejecutiva; 2) Tareas accionables por área; 3) Alertas.\n\n${notesText}`,
        preferLight: true,
      });
      res.json({ summary: aiRes.text });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 6. Offline Sync Handshake
  app.post('/api/sync/batch', (req, res) => {
    const { items } = req.body as { items?: Array<{ id: string; type: string }> };
    const count = Array.isArray(items) ? items.length : 0;
    res.json({
      syncedCount: count,
      syncedIds: Array.isArray(items) ? items.map((i) => i.id) : [],
      serverTimestamp: new Date().toISOString(),
    });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        allowedHosts: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: { server: httpServer },
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Territorio 2027 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
