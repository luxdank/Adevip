import type { ChannelId } from '../data/adevipContent';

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

async function parseJsonSafe<T>(response: Response): Promise<T> {
  const raw = await response.text();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export async function recordPathwayClick(channelId: ChannelId): Promise<void> {
  try {
    await fetch('/api/clicks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId }),
    });
  } catch {
    // Non-blocking for user navigation
  }
}

export async function submitPrayerRequest(input: {
  displayName: string;
  message: string;
  consentAccepted: boolean;
}): Promise<string> {
  const response = await fetch('/api/prayer-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonSafe<{ id?: string; error?: string }>(response);
  if (!response.ok || !data.id) {
    throw new Error(data.error || 'Não foi possível enviar seu pedido agora.');
  }
  return data.id;
}

export async function submitFaithDecision(input: {
  name: string;
  whatsapp: string;
  neighborhood: string;
  consentAccepted: boolean;
}): Promise<string> {
  const response = await fetch('/api/faith-decisions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonSafe<{ id?: string; error?: string }>(response);
  if (!response.ok || !data.id) {
    throw new Error(data.error || 'Não foi possível enviar seu cadastro agora.');
  }
  return data.id;
}

export async function verifyRestrictedPassword(password: string): Promise<string> {
  const response = await fetch('/api/restricted/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = await parseJsonSafe<{ unlocked?: boolean; token?: string; error?: string }>(
    response
  );
  if (!response.ok || !data.unlocked || !data.token) {
    throw new Error(data.error || 'Senha incorreta.');
  }
  return data.token;
}

export async function fetchRestrictedDashboard(token: string): Promise<RestrictedDashboardData> {
  const response = await fetch('/api/restricted/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonSafe<RestrictedDashboardData & { error?: string }>(response);
  if (!response.ok) {
    const err = new Error(data.error || 'Erro ao carregar dados do Acesso Restrito.') as Error & {
      status?: number;
    };
    err.status = response.status;
    throw err;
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
  const response = await fetch(`/api/restricted/prayer-requests/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const data = await parseJsonSafe<{ error?: string }>(response);
    throw new Error(data.error || 'Erro ao atualizar pedido.');
  }
}

export async function deletePrayerRequest(token: string, id: string): Promise<void> {
  const response = await fetch(`/api/restricted/prayer-requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const data = await parseJsonSafe<{ error?: string }>(response);
    throw new Error(data.error || 'Erro ao arquivar pedido.');
  }
}

export async function updateFaithDecisionStatus(
  token: string,
  id: string,
  status: FaithDecisionStatus
): Promise<void> {
  const response = await fetch(`/api/restricted/faith-decisions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const data = await parseJsonSafe<{ error?: string }>(response);
    throw new Error(data.error || 'Erro ao atualizar cadastro.');
  }
}

export async function deleteFaithDecision(token: string, id: string): Promise<void> {
  const response = await fetch(`/api/restricted/faith-decisions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const data = await parseJsonSafe<{ error?: string }>(response);
    throw new Error(data.error || 'Erro ao arquivar cadastro.');
  }
}
