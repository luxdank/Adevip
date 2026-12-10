// server/app.ts
import crypto from "crypto";
import express from "express";
import fs from "fs";
import os from "os";
import path from "path";

// src/data/adevipContent.ts
var ADEVIP_LINKS = {
  whatsappUrl: "https://wa.me/5500000000000?text=Ol%C3%A1!%20Vim%20pela%20p%C3%A1gina%20Conhe%C3%A7a%20a%20ADEVIP%202027%20e%20gostaria%20de%20conversar.",
  youtubeUrl: "https://www.youtube.com/@ADEVIP_OFICIAL",
  instagramUrl: "https://www.instagram.com/adevipvaledoipe",
  mapsUrl: "https://maps.app.goo.gl/ikZ9CekxS8QxX14x7",
  address: "ADEVIP \xB7 Vale do Ip\xEA"
};
var ADEVIP_KNOWLEDGE_CATALOG = [
  {
    id: "msg-esperanca-nao-por-acaso",
    kind: "evangelho",
    title: "Voc\xEA n\xE3o chegou aqui por acaso \u2014 A mensagem central do Evangelho",
    reference: "Jo\xE3o 3:16 \xB7 Romanos 5:8",
    summary: "Entenda quem \xE9 Jesus, por que Ele morreu e ressuscitou, e como come\xE7ar um relacionamento pessoal com Deus pela f\xE9 e pelo arrependimento.",
    tags: ["jesus", "salva\xE7\xE3o", "evangelho", "esperan\xE7a", "perd\xE3o", "f\xE9", "prop\xF3sito"],
    actionLabel: "Ler a mensagem completa",
    targetChannel: "conhecer_jesus",
    targetSection: "evangelho"
  },
  {
    id: "msg-paz-na-ansiedade",
    kind: "acolhimento",
    title: "Quando o cora\xE7\xE3o est\xE1 cansado ou ansioso: descanso em Cristo",
    reference: "Mateus 11:28 \xB7 Filipenses 4:6-7",
    summary: "Para momentos de medo, luto, ins\xF4nia, depress\xE3o ou decis\xF5es dif\xEDceis. Deus ouve sua ora\xE7\xE3o e nossa equipe pastoral quer interceder por voc\xEA.",
    tags: ["ansiedade", "medo", "paz", "tristeza", "luto", "ora\xE7\xE3o", "descanso", "cura"],
    actionLabel: "Enviar pedido de ora\xE7\xE3o",
    targetChannel: "pedido_oracao",
    targetSection: "oracao"
  },
  {
    id: "msg-oracao-pela-familia",
    kind: "acolhimento",
    title: "Ora\xE7\xE3o pela fam\xEDlia, casamento, filhos e reconcilia\xE7\xE3o",
    reference: "Josu\xE9 24:15 \xB7 Salmos 127:1",
    summary: "Compartilhe o nome de seus familiares para que a equipe de intercess\xE3o da ADEVIP ore pela restaura\xE7\xE3o, prote\xE7\xE3o e harmonia do seu lar.",
    tags: ["fam\xEDlia", "casamento", "filhos", "pais", "reconcilia\xE7\xE3o", "lar", "prote\xE7\xE3o"],
    actionLabel: "Pedir ora\xE7\xE3o pela fam\xEDlia",
    targetChannel: "pedido_oracao",
    targetSection: "oracao"
  },
  {
    id: "msg-saude-e-milagre",
    kind: "acolhimento",
    title: "Intercess\xE3o por sa\xFAde, enfermidades e fortalecimento",
    reference: "Tiago 5:14-15 \xB7 Salmos 23",
    summary: "Se voc\xEA ou algu\xE9m pr\xF3ximo enfrenta uma cirurgia, tratamento m\xE9dico ou enfermidade, nossa equipe pastoral ora com f\xE9 e acompanha de perto.",
    tags: ["sa\xFAde", "doen\xE7a", "hospital", "cirurgia", "cura", "for\xE7a", "intercess\xE3o"],
    actionLabel: "Solicitar ora\xE7\xE3o por sa\xFAde",
    targetChannel: "pedido_oracao",
    targetSection: "oracao"
  },
  {
    id: "yt-atos-1-8-2027",
    kind: "mensagem",
    title: "S\xE9rie 2027: Uma Igreja que Testemunha (Atos 1:8)",
    reference: "YouTube ADEVIP \xB7 38 min",
    summary: "Mensagem de vis\xE3o para 2027 sobre o poder do Esp\xEDrito Santo, testemunho crist\xE3o no cotidiano e acolhimento no Vale do Ip\xEA.",
    tags: ["atos 1:8", "2027", "esp\xEDrito santo", "testemunho", "miss\xE3o", "youtube", "prega\xE7\xE3o"],
    actionLabel: "Assistir no YouTube",
    targetChannel: "youtube_mensagens",
    targetSection: "mensagens",
    externalUrl: ADEVIP_LINKS.youtubeUrl
  },
  {
    id: "yt-novos-comecos",
    kind: "mensagem",
    title: "Primeiros Passos na F\xE9: B\xEDblia, Ora\xE7\xE3o e Comunh\xE3o",
    reference: "YouTube ADEVIP \xB7 26 min",
    summary: "Guia pr\xE1tico e acolhedor para quem acabou de entregar a vida a Jesus ou deseja retornar aos caminhos de Deus sem julgamentos.",
    tags: ["novo convertido", "recome\xE7o", "batismo", "b\xEDblia", "discipulado", "voltar para deus"],
    actionLabel: "Assistir no YouTube",
    targetChannel: "youtube_mensagens",
    targetSection: "mensagens",
    externalUrl: ADEVIP_LINKS.youtubeUrl
  },
  {
    id: "culto-domingo-familia",
    kind: "culto",
    title: "Domingos na ADEVIP: EBD (09:00) e Culto de domingo (18:00)",
    reference: "Presencial \xB7 Domingos 09:00 e 18:00",
    summary: "Venha como voc\xEA est\xE1! Pela manh\xE3 temos Escola B\xEDblica Dominical \xE0s 09:00 e \xE0 noite o Culto de domingo \xE0s 18:00 no Vale do Ip\xEA.",
    tags: ["domingo", "ebd", "escola b\xEDblica", "culto", "hor\xE1rio", "visitar", "vale do ip\xEA"],
    actionLabel: "Ver hor\xE1rios e localiza\xE7\xE3o",
    targetChannel: "conhecer_igreja",
    targetSection: "igreja"
  },
  {
    id: "culto-quarta-ensino",
    kind: "culto",
    title: "Quarta do Sobrenatural \xE0s Quartas-feiras (19:00)",
    reference: "Presencial \xB7 Quartas 19:00",
    summary: "Encontro semanal \xE0s 19:00 dedicado \xE0 ora\xE7\xE3o, ensino da Palavra e edifica\xE7\xE3o espiritual da igreja.",
    tags: ["quarta", "sobrenatural", "ora\xE7\xE3o", "ensino", "palavra", "culto"],
    actionLabel: "Ver detalhes do culto",
    targetChannel: "conhecer_igreja",
    targetSection: "igreja"
  },
  {
    id: "atendimento-whatsapp-pastoral",
    kind: "acolhimento",
    title: "Conversa confidencial com um pastor ou l\xEDder de acolhimento",
    reference: "Atendimento via WhatsApp",
    summary: "Tem d\xFAvidas sobre a B\xEDblia, batismo, a igreja ou precisa desabafar com algu\xE9m de confian\xE7a? Fale diretamente com nossa equipe.",
    tags: ["conversar", "whatsapp", "d\xFAvidas", "aconselhamento", "pastor", "batismo", "ajuda"],
    actionLabel: "Conversar pelo WhatsApp",
    targetChannel: "whatsapp_equipe",
    targetSection: "contato",
    externalUrl: ADEVIP_LINKS.whatsappUrl
  }
];

// src/data/localSearch.ts
var STOPWORDS = /* @__PURE__ */ new Set([
  "a",
  "o",
  "e",
  "de",
  "da",
  "do",
  "das",
  "dos",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "um",
  "uma",
  "uns",
  "umas",
  "para",
  "pra",
  "por",
  "com",
  "sem",
  "sobre",
  "que",
  "como",
  "onde",
  "qual",
  "quais",
  "quem",
  "eu",
  "meu",
  "minha",
  "meus",
  "minhas",
  "voce",
  "voces",
  "seu",
  "sua",
  "ter",
  "estou",
  "esta",
  "nao",
  "sim",
  "mais",
  "muito",
  "preciso",
  "quero",
  "queria",
  "gostaria",
  "posso",
  "pode",
  "aqui",
  "isso",
  "este",
  "essa"
]);
var SYNONYM_GROUPS = {
  ansiedade: ["ansioso", "ansiosa", "medo", "panico", "depressao", "triste", "tristeza", "angustia", "choro", "insonia", "cansado", "cansada", "sozinho", "sozinha", "luto", "desespero", "paz", "descanso"],
  paz: ["alivio", "calma", "descanso", "conforto", "tranquilidade", "esperanca", "ajuda"],
  familia: ["casamento", "esposa", "marido", "filho", "filha", "filhos", "mae", "pai", "pais", "lar", "casa", "reconciliacao", "divorcio", "brigas"],
  saude: ["doenca", "doente", "enfermidade", "hospital", "cirurgia", "medico", "tratamento", "cancer", "dor", "cura", "milagre", "forca"],
  jesus: ["cristo", "deus", "salvacao", "salvo", "evangelho", "pecado", "perdao", "fe", "aceitar", "converter", "batismo", "recomeco", "recomecar", "vida", "proposito", "amor"],
  oracao: ["orar", "rezar", "intercessao", "interceder", "clamor", "pedido"],
  culto: ["cultos", "igreja", "horario", "horarios", "endereco", "local", "localizacao", "mapa", "maps", "chegar", "visitar", "visita", "domingo", "quarta", "ebd", "escola", "sobrenatural"],
  youtube: ["video", "videos", "mensagem", "mensagens", "pregacao", "pregacoes", "assistir", "live", "online", "canal"],
  whatsapp: ["conversar", "falar", "atendimento", "pastor", "lider", "aconselhamento", "duvida", "duvidas", "contato"]
};
function normalizeText(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function tokenize(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  return normalized.split(" ").filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}
function expandTerms(tokens) {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    for (const [canonical, variants] of Object.entries(SYNONYM_GROUPS)) {
      const allTerms = [canonical, ...variants];
      const matchesGroup = allTerms.some(
        (term) => term === token || token.length >= 4 && (term.startsWith(token) || token.startsWith(term))
      );
      if (matchesGroup) {
        expanded.add(canonical);
        for (const variant of variants) {
          expanded.add(variant);
        }
      }
    }
  }
  return expanded;
}
function searchCatalogLocally(queryText, topK = 3, mediaFileName) {
  const combinedQuery = [queryText, mediaFileName ? mediaFileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : ""].filter(Boolean).join(" ");
  const rawTokens = tokenize(combinedQuery);
  const expandedTokens = expandTerms(rawTokens);
  if (rawTokens.length === 0) {
    return ADEVIP_KNOWLEDGE_CATALOG.slice(0, topK).map((item, index) => ({
      ...item,
      score: Math.max(0.55, 0.86 - index * 0.08)
    }));
  }
  const scored = ADEVIP_KNOWLEDGE_CATALOG.map((item) => {
    const normTitle = normalizeText(item.title);
    const normRef = normalizeText(item.reference);
    const normSummary = normalizeText(item.summary);
    const normTags = item.tags.map((t) => normalizeText(t));
    let points = 0;
    for (const token of rawTokens) {
      if (normTitle.includes(token)) points += 4;
      if (normTags.some((tag) => tag.includes(token) || token.includes(tag))) points += 3.5;
      if (normRef.includes(token)) points += 2;
      if (normSummary.includes(token)) points += 1.6;
    }
    for (const syn of expandedTokens) {
      if (rawTokens.includes(syn)) continue;
      if (normTitle.includes(syn)) points += 1.8;
      if (normTags.some((tag) => tag.includes(syn))) points += 1.6;
      if (normSummary.includes(syn)) points += 0.8;
    }
    return { item, points };
  }).sort((a, b) => b.points - a.points);
  const maxPoints = scored[0]?.points ?? 0;
  if (maxPoints <= 0) {
    return ADEVIP_KNOWLEDGE_CATALOG.slice(0, topK).map((item, index) => ({
      ...item,
      score: Math.max(0.45, 0.72 - index * 0.08)
    }));
  }
  return scored.slice(0, topK).map(({ item, points }) => {
    const normalizedScore = points > 0 ? 0.58 + 0.38 * Math.min(1, points / Math.max(maxPoints, 6)) : 0.42;
    return {
      ...item,
      score: Number(normalizedScore.toFixed(3))
    };
  });
}

// server/app.ts
var app = express();
app.set("trust proxy", 1);
var jsonParser = express.json({ limit: "10mb" });
app.use((req, res, next) => {
  if (req.body !== void 0) {
    if (typeof req.body === "string" && req.body.trim()) {
      try {
        req.body = JSON.parse(req.body);
      } catch {
        res.status(400).json({ error: "JSON inv\xE1lido na requisi\xE7\xE3o." });
        return;
      }
    }
    next();
    return;
  }
  jsonParser(req, res, next);
});
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
var CHANNEL_LABELS = {
  conhecer_jesus: "01. Quero conhecer Jesus",
  quero_aceitar_jesus: "Bot\xE3o: Quero aceitar Jesus",
  pedido_oracao: "02. Preciso de ora\xE7\xE3o",
  conhecer_igreja: "03. Como chegar na ADEVIP",
  google_maps: "Rota no Google Maps",
  youtube_mensagens: "04. Quero assistir \xE0s mensagens",
  whatsapp_equipe: "WhatsApp da Equipe",
  instagram_adevip: "Instagram ADEVIP",
  busca_semantica: "Busca Sem\xE2ntica (Esperan\xE7a)"
};
var VALID_CHANNELS = new Set(Object.keys(CHANNEL_LABELS));
function emptyStore() {
  return { clickMetrics: {}, prayerRequests: [], faithDecisions: [] };
}
function normalizeStore(parsed) {
  return {
    clickMetrics: parsed?.clickMetrics ?? {},
    prayerRequests: Array.isArray(parsed?.prayerRequests) ? parsed.prayerRequests : [],
    faithDecisions: Array.isArray(parsed?.faithDecisions) ? parsed.faithDecisions : []
  };
}
var KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
var KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
var KV_STORE_KEY = "adevip:2027:store";
var LOCAL_DATA_DIR = path.resolve(process.cwd(), "data");
var TMP_DATA_DIR = path.join(os.tmpdir(), "adevip-2027-data");
function getWritableStorePath() {
  if (process.env.VERCEL === "1") {
    return path.join(TMP_DATA_DIR, "adevip-store.json");
  }
  return path.join(LOCAL_DATA_DIR, "adevip-store.json");
}
function readLocalStore() {
  const storeFile = getWritableStorePath();
  try {
    if (!fs.existsSync(storeFile)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(storeFile, "utf-8");
    return normalizeStore(JSON.parse(raw));
  } catch {
    return emptyStore();
  }
}
function writeLocalStore(data) {
  const candidates = [getWritableStorePath(), path.join(TMP_DATA_DIR, "adevip-store.json")];
  for (const storeFile of candidates) {
    try {
      const dir = path.dirname(storeFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempFile = `${storeFile}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf-8");
      fs.renameSync(tempFile, storeFile);
      return;
    } catch {
    }
  }
}
async function readStore() {
  if (KV_URL && KV_TOKEN) {
    try {
      const res = await fetch(`${KV_URL.replace(/\/$/, "")}/get/${encodeURIComponent(KV_STORE_KEY)}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` }
      });
      if (res.ok) {
        const payload = await res.json();
        if (typeof payload.result === "string" && payload.result) {
          const parsed = JSON.parse(payload.result);
          const inner = typeof parsed === "string" ? JSON.parse(parsed) : parsed;
          return normalizeStore(inner);
        }
        if (payload.result && typeof payload.result === "object") {
          return normalizeStore(payload.result);
        }
        return emptyStore();
      }
    } catch (err) {
      console.warn("KV read fallback to local store:", err instanceof Error ? err.message : err);
    }
  }
  return readLocalStore();
}
async function writeStore(data) {
  if (KV_URL && KV_TOKEN) {
    try {
      const serialized = JSON.stringify(data);
      const res = await fetch(KV_URL.replace(/\/$/, ""), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(["SET", KV_STORE_KEY, serialized])
      });
      if (res.ok) {
        return;
      }
    } catch (err) {
      console.warn("KV write fallback to local store:", err instanceof Error ? err.message : err);
    }
  }
  writeLocalStore(data);
}
var storeMutex = Promise.resolve();
function withStoreLock(fn) {
  const run = storeMutex.then(async () => {
    const store = await readStore();
    return await fn(store);
  });
  storeMutex = run.then(
    () => void 0,
    () => void 0
  );
  return run;
}
var DEFAULT_RESTRICTED_HASH = "b18f0defb0aebca90eb444b4644f94db66996b38501614898c356152e83d7078";
function getExpectedPasswordHex() {
  return process.env.RESTRICTED_ACCESS_PASSWORD ? crypto.createHash("sha256").update(process.env.RESTRICTED_ACCESS_PASSWORD).digest("hex") : DEFAULT_RESTRICTED_HASH;
}
var EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
function getTokenSigningSecret() {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.VERCEL === "1") {
    const deploySalt = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_PROJECT_ID || "vercel-deployment";
    return crypto.createHmac("sha256", deploySalt).update(getExpectedPasswordHex()).digest("hex");
  }
  if (process.env.RESTRICTED_ACCESS_PASSWORD) {
    return crypto.createHmac("sha256", EPHEMERAL_FALLBACK_SECRET).update(getExpectedPasswordHex()).digest("hex");
  }
  return EPHEMERAL_FALLBACK_SECRET;
}
var TOKEN_TTL_MS = 12 * 60 * 60 * 1e3;
var failedAttempts = /* @__PURE__ */ new Map();
function pruneFailedAttempts(now) {
  if (failedAttempts.size < 250) return;
  for (const [ip, entry] of failedAttempts.entries()) {
    if (now >= entry.resetAt) {
      failedAttempts.delete(ip);
    }
  }
}
function signRestrictedToken() {
  const payload = Buffer.from(
    JSON.stringify({ scope: "restricted", exp: Date.now() + TOKEN_TTL_MS })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getTokenSigningSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyRestrictedToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getTokenSigningSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    return decoded.scope === "restricted" && typeof decoded.exp === "number" && decoded.exp > Date.now();
  } catch {
    return false;
  }
}
function requireRestrictedAuth(req, res, next) {
  const authHeader = req.headers.authorization ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || !verifyRestrictedToken(token)) {
    res.status(401).json({ error: "Sess\xE3o expirada ou n\xE3o autorizada. Digite a senha novamente." });
    return;
  }
  next();
}
function hasUsableGeminiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  return Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
}
async function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }
  const { GoogleGenAI } = await import("@google/genai");
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
function cosineSimilarity(a, b) {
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
var catalogCache = null;
var catalogPromise = null;
function buildCatalogDocumentText(item) {
  return `${item.title}. ${item.reference}. ${item.summary} Temas: ${item.tags.join(", ")}.`;
}
async function ensureCatalogEmbeddings(ai) {
  if (catalogCache) {
    return catalogCache;
  }
  if (catalogPromise) {
    return catalogPromise;
  }
  catalogPromise = (async () => {
    const entries = await Promise.all(
      ADEVIP_KNOWLEDGE_CATALOG.map(async (item) => {
        const result = await ai.models.embedContent({
          model: "gemini-embedding-2",
          contents: buildCatalogDocumentText(item)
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
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "adevip-2027" });
});
app.post("/api/clicks", async (req, res) => {
  const channelId = typeof req.body?.channelId === "string" ? req.body.channelId.trim() : "";
  if (!VALID_CHANNELS.has(channelId)) {
    res.status(400).json({ error: "Canal inv\xE1lido." });
    return;
  }
  const typedId = channelId;
  await withStoreLock(async (store) => {
    const prev = store.clickMetrics[typedId];
    store.clickMetrics[typedId] = {
      channelId: typedId,
      label: CHANNEL_LABELS[typedId],
      count: (prev?.count ?? 0) + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await writeStore(store);
  });
  res.json({ ok: true });
});
app.post("/api/prayer-requests", async (req, res) => {
  const displayName = typeof req.body?.displayName === "string" ? req.body.displayName.trim().slice(0, 80) : "";
  const message = typeof req.body?.message === "string" ? req.body.message.trim().slice(0, 1e3) : "";
  const consentAccepted = req.body?.consentAccepted === true;
  if (!displayName) {
    res.status(400).json({ error: "Informe seu nome ou marque envio an\xF4nimo." });
    return;
  }
  if (message.length < 5) {
    res.status(400).json({ error: "Escreva seu pedido de ora\xE7\xE3o com pelo menos 5 caracteres." });
    return;
  }
  if (!consentAccepted) {
    res.status(400).json({ error: "Confirme o aviso de privacidade para enviar seu pedido." });
    return;
  }
  const id = `pr_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  await withStoreLock(async (store) => {
    store.prayerRequests.unshift({
      id,
      displayName,
      message,
      status: "new",
      consentAccepted: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await writeStore(store);
  });
  res.status(201).json({ id });
});
app.post("/api/faith-decisions", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
  const whatsapp = typeof req.body?.whatsapp === "string" ? req.body.whatsapp.trim().slice(0, 32) : "";
  const neighborhood = typeof req.body?.neighborhood === "string" ? req.body.neighborhood.trim().slice(0, 80) : "";
  const consentAccepted = req.body?.consentAccepted === true;
  if (name.length < 2) {
    res.status(400).json({ error: "Informe seu nome." });
    return;
  }
  if (whatsapp.length < 8) {
    res.status(400).json({ error: "Informe um WhatsApp v\xE1lido com DDD." });
    return;
  }
  if (neighborhood.length < 2) {
    res.status(400).json({ error: "Informe seu bairro." });
    return;
  }
  if (!consentAccepted) {
    res.status(400).json({ error: "Confirme que concorda em receber o contato pastoral." });
    return;
  }
  const id = `fd_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  await withStoreLock(async (store) => {
    store.faithDecisions.unshift({
      id,
      name,
      whatsapp,
      neighborhood,
      status: "new",
      consentAccepted: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    await writeStore(store);
  });
  res.status(201).json({ id });
});
app.post("/api/restricted/verify", (req, res) => {
  const clientIp = req.ip || "unknown";
  const now = Date.now();
  pruneFailedAttempts(now);
  const record = failedAttempts.get(clientIp);
  if (record && now < record.resetAt && record.count >= 10) {
    res.status(429).json({ error: "Muitas tentativas. Aguarde alguns minutos." });
    return;
  }
  const password = typeof req.body?.password === "string" ? req.body.password.trim() : "";
  if (!password) {
    res.status(400).json({ error: "Informe a senha de acesso restrito." });
    return;
  }
  const expectedHex = getExpectedPasswordHex();
  const providedBuf = crypto.createHash("sha256").update(password).digest();
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    failedAttempts.delete(clientIp);
    const token = signRestrictedToken();
    res.json({ unlocked: true, token });
    return;
  }
  const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
  failedAttempts.set(clientIp, {
    count: nextCount,
    resetAt: record && now < record.resetAt ? record.resetAt : now + 15 * 60 * 1e3
  });
  res.status(401).json({ error: "Senha incorreta." });
});
app.get("/api/restricted/dashboard", requireRestrictedAuth, async (_req, res) => {
  const store = await readStore();
  const metrics = Object.keys(CHANNEL_LABELS).map((channelId) => {
    const existing = store.clickMetrics[channelId];
    return {
      channelId,
      label: CHANNEL_LABELS[channelId],
      count: existing?.count ?? 0,
      updatedAt: existing?.updatedAt ?? ""
    };
  }).sort((a, b) => b.count - a.count);
  res.json({
    metrics,
    prayerRequests: store.prayerRequests,
    faithDecisions: store.faithDecisions
  });
});
app.patch("/api/restricted/prayer-requests/:id", requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: "Identificador inv\xE1lido." });
    return;
  }
  const status = req.body?.status;
  if (status !== "new" && status !== "praying" && status !== "contacted") {
    res.status(400).json({ error: "Status inv\xE1lido." });
    return;
  }
  const found = await withStoreLock(async (store) => {
    const idx = store.prayerRequests.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    store.prayerRequests[idx] = {
      ...store.prayerRequests[idx],
      status,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await writeStore(store);
    return true;
  });
  if (!found) {
    res.status(404).json({ error: "Pedido n\xE3o encontrado." });
    return;
  }
  res.json({ ok: true });
});
app.delete("/api/restricted/prayer-requests/:id", requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: "Identificador inv\xE1lido." });
    return;
  }
  await withStoreLock(async (store) => {
    store.prayerRequests = store.prayerRequests.filter((item) => item.id !== id);
    await writeStore(store);
  });
  res.json({ ok: true });
});
app.patch("/api/restricted/faith-decisions/:id", requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: "Identificador inv\xE1lido." });
    return;
  }
  const status = req.body?.status;
  if (status !== "new" && status !== "contacted") {
    res.status(400).json({ error: "Status inv\xE1lido." });
    return;
  }
  const found = await withStoreLock(async (store) => {
    const idx = store.faithDecisions.findIndex((item) => item.id === id);
    if (idx === -1) return false;
    store.faithDecisions[idx] = {
      ...store.faithDecisions[idx],
      status,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await writeStore(store);
    return true;
  });
  if (!found) {
    res.status(404).json({ error: "Cadastro n\xE3o encontrado." });
    return;
  }
  res.json({ ok: true });
});
app.delete("/api/restricted/faith-decisions/:id", requireRestrictedAuth, async (req, res) => {
  const id = req.params.id;
  if (!/^[\w-]{1,128}$/.test(id)) {
    res.status(400).json({ error: "Identificador inv\xE1lido." });
    return;
  }
  await withStoreLock(async (store) => {
    store.faithDecisions = store.faithDecisions.filter((item) => item.id !== id);
    await writeStore(store);
  });
  res.json({ ok: true });
});
app.post("/api/semantic-search", async (req, res) => {
  const body = req.body ?? {};
  const queryText = typeof body.query === "string" ? body.query.trim() : "";
  const mediaBase64 = typeof body.mediaBase64 === "string" ? body.mediaBase64.trim() : "";
  const mediaMimeType = typeof body.mediaMimeType === "string" ? body.mediaMimeType.trim() : "";
  const mediaFileName = typeof body.mediaFileName === "string" ? body.mediaFileName.trim() : "";
  const topK = typeof body.topK === "number" && body.topK > 0 && body.topK <= 9 ? body.topK : 4;
  if (!queryText && !mediaBase64) {
    res.status(400).json({ error: "Digite sua pergunta ou envie uma imagem/\xE1udio para buscar." });
    return;
  }
  if (mediaBase64) {
    const allowedMime = /^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp3|wav|ogg|webm|mp4|x-m4a|m4a|aac))$/i;
    if (!allowedMime.test(mediaMimeType)) {
      res.status(400).json({
        error: "Formato de m\xEDdia n\xE3o suportado. Use imagem (PNG/JPG/WEBP) ou \xE1udio (MP3/WAV/OGG/M4A)."
      });
      return;
    }
  }
  if (!hasUsableGeminiKey()) {
    res.json({
      model: "local-pt-br",
      results: searchCatalogLocally(queryText, topK, mediaFileName)
    });
    return;
  }
  try {
    const ai = await getGeminiClient();
    const catalog = await ensureCatalogEmbeddings(ai);
    const parts = [];
    if (queryText) {
      parts.push(queryText);
    }
    if (mediaBase64 && mediaMimeType) {
      parts.push({
        inlineData: {
          data: mediaBase64,
          mimeType: mediaMimeType
        }
      });
    }
    const queryResult = await ai.models.embedContent({
      model: "gemini-embedding-2",
      contents: parts.length === 1 && typeof parts[0] === "string" ? parts[0] : parts
    });
    const queryVector = queryResult.embeddings?.[0]?.values;
    if (!queryVector || queryVector.length === 0) {
      res.json({
        model: "local-pt-br",
        results: searchCatalogLocally(queryText, topK, mediaFileName)
      });
      return;
    }
    const ranked = catalog.map((entry) => ({
      ...entry.item,
      score: cosineSimilarity(queryVector, entry.vector)
    })).sort((a, b) => b.score - a.score).slice(0, topK);
    res.json({
      model: "gemini-embedding-2",
      results: ranked
    });
  } catch (err) {
    console.warn("Gemini search unavailable, using local search fallback:", err instanceof Error ? err.message : err);
    res.json({
      model: "local-pt-br",
      results: searchCatalogLocally(queryText, topK, mediaFileName)
    });
  }
});
app.all("/api/*", (_req, res) => {
  res.status(404).json({ error: "Rota da API n\xE3o encontrada." });
});
app.use((err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (req.path.startsWith("/api/")) {
    const status = typeof err?.status === "number" ? err.status : 500;
    const message = err instanceof Error && err.message ? err.message : "Erro interno no servidor.";
    res.status(status).json({ error: message });
    return;
  }
  next(err);
});

// server/vercel-entry.ts
function handler(req, res) {
  const rawUrl = req.url || "/api";
  const parsed = new URL(rawUrl, "http://localhost");
  const forwardedPath = parsed.searchParams.get("__path");
  if (forwardedPath !== null) {
    parsed.searchParams.delete("__path");
  }
  const remainingSearch = parsed.searchParams.toString();
  const suffix = remainingSearch ? `?${remainingSearch}` : "";
  if (forwardedPath !== null && (parsed.pathname === "/api/index" || parsed.pathname === "/api/index.js" || parsed.pathname === "/api" || parsed.pathname === "/")) {
    const cleanSubpath = forwardedPath.replace(/^\/+/, "");
    req.url = cleanSubpath ? `/api/${cleanSubpath}${suffix}` : `/api${suffix}`;
  } else if (!parsed.pathname.startsWith("/api")) {
    const cleanPath = parsed.pathname.replace(/^\/+/, "");
    req.url = cleanPath ? `/api/${cleanPath}${suffix}` : `/api${suffix}`;
  } else {
    req.url = `${parsed.pathname}${suffix}`;
  }
  return app(req, res);
}
export {
  handler as default
};
