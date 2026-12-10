import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  ADEVIP_KNOWLEDGE_CATALOG,
  type ChannelId,
  type ContentCatalogItem,
} from '../src/data/adevipContent.ts';
import { searchCatalogLocally } from '../src/data/localSearch.ts';

export const app = express();
app.set('trust proxy', 1);

// Guard against Vercel pre-parsing req.body before Express middleware runs
const jsonParser = express.json({ limit: '10mb' });
app.use((req, res, next) => {
  if (req.body !== undefined) {
    if (typeof req.body === 'string' && req.body.trim()) {
      try {
        req.body = JSON.parse(req.body);
      } catch {
        res.status(400).json({ error: 'JSON inválido na requisição.' });
        return;
      }
    }
    next();
    return;
  }
  jsonParser(req, res, next);
});

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

export type PrayerStatus = 'new' | 'praying' | 'contacted';
export type FaithDecisionStatus = 'new' | 'contacted';

export interface ClickMetricRecord {
  channelId: ChannelId;
  label: string;
  count: number;
  updatedAt: string;
}

export interface PrayerRequestRecord {
  id: string;
  displayName: string;
  message: string;
  status: PrayerStatus;
  consentAccepted: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface FaithDecisionRecord {
  id: string;
  name: string;
  whatsapp: string;
  neighborhood: string;
  status: FaithDecisionStatus;
  consentAccepted: boolean;
  createdAt: string;
  updatedAt?: string;
}

interface StoreData {
  clickMetrics: Record<string, ClickMetricRecord>;
  prayerRequests: PrayerRequestRecord[];
  faithDecisions: FaithDecisionRecord[];
}

const CHANNEL_LABELS: Record<ChannelId, string> = {
  conhecer_jesus: '01. Quero conhecer Jesus',
  quero_aceitar_jesus: 'Botão: Quero aceitar Jesus',
  pedido_oracao: '02. Preciso de oração',
  conhecer_igreja: '03. Como chegar na ADEVIP',
  google_maps: 'Rota no Google Maps',
  youtube_mensagens: '04. Quero assistir às mensagens',
  whatsapp_equipe: 'WhatsApp da Equipe',
  instagram_adevip: 'Instagram ADEVIP',
  busca_semantica: 'Busca Semântica (Esperança)',
};

const VALID_CHANNELS = new Set<string>(Object.keys(CHANNEL_LABELS));

function emptyStore(): StoreData {
  return { clickMetrics: {}, prayerRequests: [], faithDecisions: [] };
}

function normalizeStore(parsed: Partial<StoreData> | null | undefined): StoreData {
  return {
    clickMetrics: parsed?.clickMetrics ?? {},
    prayerRequests: Array.isArray(parsed?.prayerRequests) ? parsed.prayerRequests : [],
    faithDecisions: Array.isArray(parsed?.faithDecisions) ? parsed.faithDecisions : [],
  };
}

// Persistent storage: Vercel KV / Upstash Redis REST if configured, else local file (or /tmp on read-only serverless FS)
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const KV_STORE_KEY = 'adevip:2027:store';

const LOCAL_DATA_DIR = path.resolve(process.cwd(), 'data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'adevip-2027-data');

function getWritableStorePath(): string {
  if (process.env.VERCEL === '1') {
    return path.join(TMP_DATA_DIR, 'adevip-store.json');
  }
  return path.join(LOCAL_DATA_DIR, 'adevip-store.json');
}

function readLocalStore(): StoreData {
  const storeFile = getWritableStorePath();
  try {
    if (!fs.existsSync(storeFile)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(storeFile, 'utf-8');
    return normalizeStore(JSON.parse(raw) as Partial<StoreData>);
  } catch {
    return emptyStore();
  }
}

function writeLocalStore(data: StoreData): void {
  const candidates = [getWritableStorePath(), path.join(TMP_DATA_DIR, 'adevip-store.json')];
  for (const storeFile of candidates) {
    try {
      const dir = path.dirname(storeFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempFile = `${storeFile}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempFile, storeFile);
      return;
    } catch {
      // Fall back to /tmp if project root is read-only
    }
  }
}

async function readStore(): Promise<StoreData> {
  if (KV_URL && KV_TOKEN) {
    try {
      const res = await fetch(`${KV_URL.replace(/\/$/, '')}/get/${encodeURIComponent(KV_STORE_KEY)}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` },
      });
      if (res.ok) {
        const payload = (await res.json()) as { result?: unknown };
        if (typeof payload.result === 'string' && payload.result) {
          const parsed = JSON.parse(payload.result) as unknown;
          const inner = typeof parsed === 'string' ? (JSON.parse(parsed) as Partial<StoreData>) : (parsed as Partial<StoreData>);
          return normalizeStore(inner);
        }
        if (payload.result && typeof payload.result === 'object') {
          return normalizeStore(payload.result as Partial<StoreData>);
        }
        return emptyStore();
      }
    } catch (err) {
      console.warn('KV read fallback to local store:', err instanceof Error ? err.message : err);
    }
  }
  return readLocalStore();
}

async function writeStore(data: StoreData): Promise<void> {
  if (KV_URL && KV_TOKEN) {
    try {
      const serialized = JSON.stringify(data);
      const res = await fetch(KV_URL.replace(/\/$/, ''), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', KV_STORE_KEY, serialized]),
      });
      if (res.ok) {
        return;
      }
    } catch (err) {
      console.warn('KV write fallback to local store:', err instanceof Error ? err.message : err);
    }
  }
  writeLocalStore(data);
}

// Serialize concurrent read-modify-write mutations within the process
let storeMutex: Promise<void> = Promise.resolve();

function withStoreLock<T>(fn: (store: StoreData) => Promise<T> | T): Promise<T> {
  const run = storeMutex.then(async () => {
    const store = await readStore();
    return await fn(store);
  });
  storeMutex = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

// Restricted Access Auth (SHA-256 password check + deterministic/env HMAC-SHA256 bearer token)
const DEFAULT_RESTRICTED_HASH =
  'b18f0defb0aebca90eb444b4644f94db66996b38501614898c356152e83d7078';

function getExpectedPasswordHex(): string {
  return process.env.RESTRICTED_ACCESS_PASSWORD
    ? crypto.createHash('sha256').update(process.env.RESTRICTED_ACCESS_PASSWORD).digest('hex')
    : DEFAULT_RESTRICTED_HASH;
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getTokenSigningSecret(): string {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.VERCEL === '1') {
    const deploySalt =
      process.env.VERCEL_DEPLOYMENT_ID ||
      process.env.VERCEL_GIT_COMMIT_SHA ||
      process.env.VERCEL_PROJECT_ID ||
      'vercel-deployment';
    return crypto
      .createHmac('sha256', deploySalt)
      .update(getExpectedPasswordHex())
      .digest('hex');
  }
  if (process.env.RESTRICTED_ACCESS_PASSWORD) {
    return crypto
      .createHmac('sha256', EPHEMERAL_FALLBACK_SECRET)
      .update(getExpectedPasswordHex())
      .digest('hex');
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function pruneFailedAttempts(now: number): void {
  if (failedAttempts.size < 250) return;
  for (const [ip, entry] of failedAttempts.entries()) {
    if (now >= entry.resetAt) {
      failedAttempts.delete(ip);
    }
  }
}

function signRestrictedToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ scope: 'restricted', exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyRestrictedToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getTokenSigningSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      scope?: string;
      exp?: number;
    };
    return decoded.scope === 'restricted' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireRestrictedAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyRestrictedToken(token)) {
    res.status(401).json({ error: 'Sessão expirada ou não autorizada. Digite a senha novamente.' });
    return;
  }
  next();
}

// Gemini client & semantic catalog cache (optional)
function hasUsableGeminiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

async function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

interface CatalogEmbeddingEntry {
  item: ContentCatalogItem;
  vector: number[];
}

let catalogCache: CatalogEmbeddingEntry[] | null = null;
let catalogPromise: Promise<CatalogEmbeddingEntry[]> | null = null;

function buildCatalogDocumentText(item: ContentCatalogItem): string {
  return `${item.title}. ${item.reference}. ${item.summary} Temas: ${item.tags.join(', ')}.`;
}

type GeminiClient = Awaited<ReturnType<typeof getGeminiClient>>;

async function ensureCatalogEmbeddings(ai: GeminiClient): Promise<CatalogEmbeddingEntry[]> {
  if (catalogCache) {
    return catalogCache;
  }
  if (catalogPromise) {
    return catalogPromise;
  }

  catalogPromise = (async () => {
    const entries: CatalogEmbeddingEntry[] = await Promise.all(
      ADEVIP_KNOWLEDGE_CATALOG.map(async (item) => {
        const result = await ai.models.embedContent({
          model: 'gemini-embedding-2',
          contents: buildCatalogDocumentText(item),
        });
        const vector = result.embeddings?.[0]?.values;
        if (!vector || vector.length === 0) {
          throw new Error(`Missing embedding vector from gemini-embedding-2 for ${item.id}.`);
        }
        return { item, vector };
      })
    );

    catalogCache = entries;
    return entries;
  })();

  try {
    return await catalogPromise;
  } catch (err) {
    catalogPromise = null;
    throw err;
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'adevip-2027' });
});

// Public click tracking
app.post('/api/clicks', async (req, res) => {
  const channelId = typeof req.body?.channelId === 'string' ? req.body.channelId.trim() : '';
  if (!VALID_CHANNELS.has(channelId)) {
    res.status(400).json({ error: 'Canal inválido.' });
    return;
  }

  const typedId = channelId as ChannelId;
  await withStoreLock(async (store) => {
    const prev = store.clickMetrics[typedId];
    store.clickMetrics[typedId] = {
      channelId: typedId,
      label: CHANNEL_LABELS[typedId],
      count: (prev?.count ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    await writeStore(store);
  });
  res.json({ ok: true });
});

// Public prayer request creation
app.post('/api/prayer-requests', async (req, res) => {
  const displayName =
    typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 80) : '';
  const message =
    typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';
  const consentAccepted = req.body?.consentAccepted === true;

  if (!displayName) {
    res.status(400).json({ error: 'Informe seu nome ou marque envio anônimo.' });
    return;
  }
  if (message.length < 5) {
    res.status(400).json({ error: 'Escreva seu pedido de oração com pelo menos 5 caracteres.' });
    return;
  }
  if (!consentAccepted) {
    res.status(400).json({ error: 'Confirme o aviso de privacidade para enviar seu pedido.' });
    return;
  }

  const id = `pr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  await withStoreLock(async (store) => {
    store.prayerRequests.unshift({
      id,
      displayName,
      message,
      status: 'new',
      consentAccepted: true,
      createdAt: new Date().toISOString(),
    });
    await writeStore(store);
  });
  res.status(201).json({ id });
});

// Public faith decision registration ("Quero aceitar Jesus")
app.post('/api/faith-decisions', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
  const whatsapp =
    typeof req.body?.whatsapp === 'string' ? req.body.whatsapp.trim().slice(0, 32) : '';
  const neighborhood =
    typeof req.body?.neighborhood === 'string' ? req.body.neighborhood.trim().slice(0, 80) : '';
  const consentAccepted = req.body?.consentAccepted === true;

  if (name.length < 2) {
    res.status(400).json({ error: 'Informe seu nome.' });
    return;
  }
  if (whatsapp.length < 8) {
    res.status(400).json({ error: 'Informe um WhatsApp válido com DDD.' });
    return;
  }
  if (neighborhood.length < 2) {
    res.status(400).json({ error: 'Informe seu bairro.' });
    return;
  }
  if (!consentAccepted) {
    res.status(400).json({ error: 'Confirme que concorda em receber o contato pastoral.' });
    return;
  }

  const id = `fd_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  await withStoreLock(async (store) => {
    store.faithDecisions.unshift({
      id,
      name,
      whatsapp,
      neighborhood,
      status: 'new',
      consentAccepted: true,
      createdAt: new Date().toISOString(),
    });
    await writeStore(store);
  });
  res.status(201).json({ id });
});

// Restricted access password verification
app.post('/api/restricted/verify', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const now = Date.now();
  pruneFailedAttempts(now);
  const record = failedAttempts.get(clientIp);
  if (record && now < record.resetAt && record.count >= 10) {
    res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (!password) {
    res.status(400).json({ error: 'Informe a senha de acesso restrito.' });
    return;
  }

  const expectedHex = getExpectedPasswordHex();
  const providedBuf = crypto.createHash('sha256').update(password).digest();
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    failedAttempts.delete(clientIp);
    const token = signRestrictedToken();
    res.json({ unlocked: true, token });
    return;
  }

  const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
  failedAttempts.set(clientIp, {
    count: nextCount,
    resetAt: record && now < record.resetAt ? record.resetAt : now + 15 * 60 * 1000,
  });

  res.status(401).json({ error: 'Senha incorreta.' });
});

// Restricted dashboard endpoints (require signed token)
app.get('/api/restricted/dashboard', requireRestrictedAuth, async (_req, res) => {
  const store = await readStore();
  const metrics: ClickMetricRecord[] = (Object.keys(CHANNEL_LABELS) as ChannelId[])
    .map((channelId) => {
      const existing = store.clickMetrics[channelId];
      return {
        channelId,
        label: CHANNEL_LABELS[channelId],
        count: existing?.count ?? 0,
        updatedAt: existing?.updatedAt ?? '',
      };
    })
    .sort((a, b) => b.count - a.count);

  res.json({
    metrics,
    prayerRequests: store.prayerRequests,
    faithDecisions: store.faithDecisions,
  });
});

app.patch('/api/restricted/prayer-requests/:id', requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }
  const status = req.body?.status;
  if (status !== 'new' && status !== 'praying' && status !== 'contacted') {
    res.status(400).json({ error: 'Status inválido.' });
    return;
  }

  const found = await withStoreLock(async (store) => {
    const idx = store.prayerRequests.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    store.prayerRequests[idx] = {
      ...store.prayerRequests[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    await writeStore(store);
    return true;
  });

  if (!found) {
    res.status(404).json({ error: 'Pedido não encontrado.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/restricted/prayer-requests/:id', requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }
  await withStoreLock(async (store) => {
    store.prayerRequests = store.prayerRequests.filter((item) => item.id !== id);
    await writeStore(store);
  });
  res.json({ ok: true });
});

app.patch('/api/restricted/faith-decisions/:id', requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }
  const status = req.body?.status;
  if (status !== 'new' && status !== 'contacted') {
    res.status(400).json({ error: 'Status inválido.' });
    return;
  }

  const found = await withStoreLock(async (store) => {
    const idx = store.faithDecisions.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    store.faithDecisions[idx] = {
      ...store.faithDecisions[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    await writeStore(store);
    return true;
  });

  if (!found) {
    res.status(404).json({ error: 'Cadastro não encontrado.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/restricted/faith-decisions/:id', requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }
  await withStoreLock(async (store) => {
    store.faithDecisions = store.faithDecisions.filter((item) => item.id !== id);
    await writeStore(store);
  });
  res.json({ ok: true });
});

// Semantic & multimodal search (uses Gemini when configured, local smart matcher otherwise)
interface SemanticSearchBody {
  query?: string;
  mediaBase64?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  topK?: number;
}

app.post('/api/semantic-search', async (req, res) => {
  const body = (req.body ?? {}) as SemanticSearchBody;
  const queryText = typeof body.query === 'string' ? body.query.trim() : '';
  const mediaBase64 = typeof body.mediaBase64 === 'string' ? body.mediaBase64.trim() : '';
  const mediaMimeType = typeof body.mediaMimeType === 'string' ? body.mediaMimeType.trim() : '';
  const mediaFileName = typeof body.mediaFileName === 'string' ? body.mediaFileName.trim() : '';
  const topK = typeof body.topK === 'number' && body.topK > 0 && body.topK <= 9 ? body.topK : 4;

  if (!queryText && !mediaBase64) {
    res.status(400).json({ error: 'Digite sua pergunta ou envie uma imagem/áudio para buscar.' });
    return;
  }

  if (mediaBase64) {
    const allowedMime =
      /^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp3|wav|ogg|webm|mp4|x-m4a|m4a|aac))$/i;
    if (!allowedMime.test(mediaMimeType)) {
      res.status(400).json({
        error: 'Formato de mídia não suportado. Use imagem (PNG/JPG/WEBP) ou áudio (MP3/WAV/OGG/M4A).',
      });
      return;
    }
  }

  if (!hasUsableGeminiKey()) {
    res.json({
      model: 'local-pt-br',
      results: searchCatalogLocally(queryText, topK, mediaFileName),
    });
    return;
  }

  try {
    const ai = await getGeminiClient();
    const catalog = await ensureCatalogEmbeddings(ai);

    const parts: Array<string | { inlineData: { data: string; mimeType: string } }> = [];
    if (queryText) {
      parts.push(queryText);
    }
    if (mediaBase64 && mediaMimeType) {
      parts.push({
        inlineData: {
          data: mediaBase64,
          mimeType: mediaMimeType,
        },
      });
    }

    const queryResult = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : parts,
    });

    const queryVector = queryResult.embeddings?.[0]?.values;
    if (!queryVector || queryVector.length === 0) {
      res.json({
        model: 'local-pt-br',
        results: searchCatalogLocally(queryText, topK, mediaFileName),
      });
      return;
    }

    const ranked = catalog
      .map((entry) => ({
        ...entry.item,
        score: cosineSimilarity(queryVector, entry.vector),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    res.json({
      model: 'gemini-embedding-2',
      results: ranked,
    });
  } catch (err) {
    console.warn('Gemini search unavailable, using local search fallback:', err instanceof Error ? err.message : err);
    res.json({
      model: 'local-pt-br',
      results: searchCatalogLocally(queryText, topK, mediaFileName),
    });
  }
});

// Ensure unknown /api/* routes always return JSON instead of HTML
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Rota da API não encontrada.' });
});

// Ensure Express middleware errors return JSON for /api/*
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (req.path.startsWith('/api/')) {
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error && err.message ? err.message : 'Erro interno no servidor.';
    res.status(status).json({ error: message });
    return;
  }
  next(err);
});
