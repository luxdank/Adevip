import type { ChannelId, ContentCatalogItem } from '../data/adevipContent';
import { searchCatalogLocally } from '../data/localSearch';
import {
  recordPathwayClick as firestoreRecordClick,
  submitFaithDecision as firestoreSubmitFaithDecision,
  submitPrayerRequest as firestoreSubmitPrayerRequest,
} from './firestoreService';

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

export interface RestrictedDashboardData {
  metrics: ClickMetricRecord[];
  prayerRequests: PrayerRequestRecord[];
  faithDecisions: FaithDecisionRecord[];
}

export interface SemanticSearchResult extends ContentCatalogItem {
  score: number;
}

interface ParsedResponse<T> {
  ok: boolean;
  status: number;
  isJson: boolean;
  data: T;
}

async function fetchJsonSafe<T>(
  input: string,
  init?: RequestInit,
  retriesLeft = 1
): Promise<ParsedResponse<T>> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    if (retriesLeft > 0) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return fetchJsonSafe<T>(input, init, retriesLeft - 1);
    }
    throw new Error('Falha de conexão com o servidor. Verifique sua internet e tente novamente.');
  }

  const raw = await response.text();
  const trimmed = raw.trim();
  const looksLikeJson = trimmed.startsWith('{') || trimmed.startsWith('[');

  if (looksLikeJson) {
    try {
      const data = JSON.parse(trimmed) as T;
      return { ok: response.ok, status: response.status, isJson: true, data };
    } catch {
      // Fall through to non-JSON error handling
    }
  }

  // Non-JSON response (e.g. proxy 404/502/503 HTML or "The page could not be found" during cold start/restart)
  if (retriesLeft > 0 && (response.status >= 500 || response.status === 404 || response.status === 0)) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    return fetchJsonSafe<T>(input, init, retriesLeft - 1);
  }

  if (!trimmed && response.ok) {
    return { ok: true, status: response.status, isJson: true, data: {} as T };
  }

  const err = new Error(
    'Servidor temporariamente indisponível ou reiniciando. Aguarde alguns segundos e tente novamente.'
  ) as Error & { status?: number };
  err.status = response.status;
  throw err;
}

export async function recordPathwayClick(channelId: ChannelId): Promise<void> {
  const apiWrite = fetch('/api/clicks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ channelId }),
    keepalive: true,
  }).catch(() => undefined);

  const firestoreWrite = firestoreRecordClick(channelId).catch(() => undefined);

  await Promise.allSettled([apiWrite, firestoreWrite]);
}

export async function searchSemanticHope(input: {
  query: string;
  mediaBase64?: string;
  mediaMimeType?: string;
  mediaFileName?: string;
  topK?: number;
}): Promise<SemanticSearchResult[]> {
  try {
    const { ok, data } = await fetchJsonSafe<{
      results?: SemanticSearchResult[];
      error?: string;
    }>('/api/semantic-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (ok && Array.isArray(data.results)) {
      return data.results;
    }
    if (!ok && data.error) {
      throw new Error(data.error);
    }
  } catch {
    // Graceful client-side fallback when offline or serverless API is unavailable
  }

  return searchCatalogLocally(input.query, input.topK ?? 3, input.mediaFileName);
}

export async function submitPrayerRequest(input: {
  displayName: string;
  message: string;
  consentAccepted: boolean;
}): Promise<string> {
  const apiPromise = fetchJsonSafe<{ id?: string; error?: string }>('/api/prayer-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const firestorePromise = firestoreSubmitPrayerRequest(input);

  const [apiResult, firestoreResult] = await Promise.allSettled([apiPromise, firestorePromise]);

  if (apiResult.status === 'fulfilled' && apiResult.value.ok && apiResult.value.data.id) {
    return apiResult.value.data.id;
  }

  if (firestoreResult.status === 'fulfilled' && firestoreResult.value) {
    return firestoreResult.value;
  }

  if (apiResult.status === 'fulfilled' && apiResult.value.data.error) {
    throw new Error(apiResult.value.data.error);
  }
  if (apiResult.status === 'rejected' && apiResult.reason instanceof Error) {
    throw apiResult.reason;
  }

  throw new Error('Não foi possível enviar seu pedido agora.');
}

export async function submitFaithDecision(input: {
  name: string;
  whatsapp: string;
  neighborhood: string;
  consentAccepted: boolean;
}): Promise<string> {
  const apiPromise = fetchJsonSafe<{ id?: string; error?: string }>('/api/faith-decisions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const firestorePromise = firestoreSubmitFaithDecision(input);

  const [apiResult, firestoreResult] = await Promise.allSettled([apiPromise, firestorePromise]);

  if (apiResult.status === 'fulfilled' && apiResult.value.ok && apiResult.value.data.id) {
    return apiResult.value.data.id;
  }

  if (firestoreResult.status === 'fulfilled' && firestoreResult.value) {
    return firestoreResult.value;
  }

  if (apiResult.status === 'fulfilled' && apiResult.value.data.error) {
    throw new Error(apiResult.value.data.error);
  }
  if (apiResult.status === 'rejected' && apiResult.reason instanceof Error) {
    throw apiResult.reason;
  }

  throw new Error('Não foi possível enviar seu cadastro agora.');
}

export async function verifyRestrictedPassword(password: string): Promise<string> {
  const { ok, data } = await fetchJsonSafe<{ unlocked?: boolean; token?: string; error?: string }>(
    '/api/restricted/verify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }
  );
  if (!ok || !data.unlocked || !data.token) {
    throw new Error(data.error || 'Senha incorreta.');
  }
  return data.token;
}

function createApiError(message: string, status: number): Error & { status?: number } {
  const err = new Error(message) as Error & { status?: number };
  err.status = status;
  return err;
}

export async function fetchRestrictedDashboard(token: string): Promise<RestrictedDashboardData> {
  const { ok, status, data } = await fetchJsonSafe<RestrictedDashboardData & { error?: string }>(
    '/api/restricted/dashboard',
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!ok) {
    throw createApiError(data.error || 'Erro ao carregar dados do Acesso Restrito.', status);
  }
  return {
    metrics: data.metrics ?? [],
    prayerRequests: data.prayerRequests ?? [],
    faithDecisions: data.faithDecisions ?? [],
  };
}

export async function updatePrayerRequestStatus(
  token: string,
  id: string,
  status: PrayerStatus
): Promise<void> {
  const { ok, status: httpStatus, data } = await fetchJsonSafe<{ error?: string }>(
    `/api/restricted/prayer-requests/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    },
    0
  );
  if (!ok) {
    throw createApiError(data.error || 'Erro ao atualizar pedido.', httpStatus);
  }
}

export async function deletePrayerRequest(token: string, id: string): Promise<void> {
  const { ok, status: httpStatus, data } = await fetchJsonSafe<{ error?: string }>(
    `/api/restricted/prayer-requests/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    },
    0
  );
  if (!ok) {
    throw createApiError(data.error || 'Erro ao arquivar pedido.', httpStatus);
  }
}

export async function updateFaithDecisionStatus(
  token: string,
  id: string,
  status: FaithDecisionStatus
): Promise<void> {
  const { ok, status: httpStatus, data } = await fetchJsonSafe<{ error?: string }>(
    `/api/restricted/faith-decisions/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    },
    0
  );
  if (!ok) {
    throw createApiError(data.error || 'Erro ao atualizar cadastro.', httpStatus);
  }
}

export async function deleteFaithDecision(token: string, id: string): Promise<void> {
  const { ok, status: httpStatus, data } = await fetchJsonSafe<{ error?: string }>(
    `/api/restricted/faith-decisions/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    },
    0
  );
  if (!ok) {
    throw createApiError(data.error || 'Erro ao arquivar cadastro.', httpStatus);
  }
}
