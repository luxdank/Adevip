import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ADEVIP_KNOWLEDGE_CATALOG, type ContentCatalogItem } from './src/data/adevipContent.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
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

async function ensureCatalogEmbeddings(ai: GoogleGenAI): Promise<CatalogEmbeddingEntry[]> {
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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'adevip-2027' });
});

const DEFAULT_RESTRICTED_HASH =
  'b18f0defb0aebca90eb444b4644f94db66996b38501614898c356152e83d7078';
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

app.post('/api/restricted/verify', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const now = Date.now();
  const record = failedAttempts.get(clientIp);
  if (record && now < record.resetAt && record.count >= 10) {
    res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Informe a senha de acesso restrito.' });
    return;
  }

  const expectedHex = process.env.RESTRICTED_ACCESS_PASSWORD
    ? crypto.createHash('sha256').update(process.env.RESTRICTED_ACCESS_PASSWORD).digest('hex')
    : DEFAULT_RESTRICTED_HASH;

  const providedBuf = crypto.createHash('sha256').update(password).digest();
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    failedAttempts.delete(clientIp);
    res.json({ unlocked: true });
    return;
  }

  const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
  failedAttempts.set(clientIp, {
    count: nextCount,
    resetAt: record && now < record.resetAt ? record.resetAt : now + 15 * 60 * 1000,
  });

  res.status(401).json({ error: 'Senha incorreta.' });
});

interface SemanticSearchBody {
  query?: string;
  mediaBase64?: string;
  mediaMimeType?: string;
  topK?: number;
}

app.post('/api/semantic-search', async (req, res) => {
  try {
    const body = (req.body ?? {}) as SemanticSearchBody;
    const queryText = typeof body.query === 'string' ? body.query.trim() : '';
    const mediaBase64 = typeof body.mediaBase64 === 'string' ? body.mediaBase64.trim() : '';
    const mediaMimeType = typeof body.mediaMimeType === 'string' ? body.mediaMimeType.trim() : '';
    const topK = typeof body.topK === 'number' && body.topK > 0 && body.topK <= 9 ? body.topK : 4;

    if (!queryText && !mediaBase64) {
      res.status(400).json({ error: 'Digite sua pergunta ou envie uma imagem/áudio para buscar.' });
      return;
    }

    if (mediaBase64) {
      const allowedMime = /^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp3|wav|ogg|webm|mp4))$/i;
      if (!allowedMime.test(mediaMimeType)) {
        res.status(400).json({ error: 'Formato de mídia não suportado. Use imagem (PNG/JPG/WEBP) ou áudio (MP3/WAV/OGG).' });
        return;
      }
    }

    const ai = getGeminiClient();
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
      res.status(502).json({ error: 'Não foi possível gerar o vetor semântico para esta busca.' });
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
    console.error('Semantic search error:', err);
    const message = err instanceof Error ? err.message : 'Erro interno ao processar busca semântica.';
    const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ADEVIP 2027 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
