import {
  BarChart3,
  Check,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  deleteFaithDecision,
  deletePrayerRequest,
  fetchRestrictedDashboard,
  updateFaithDecisionStatus,
  updatePrayerRequestStatus,
  verifyRestrictedPassword,
  type ClickMetricRecord,
  type FaithDecisionRecord,
  type FaithDecisionStatus,
  type PrayerRequestRecord,
  type PrayerStatus,
} from '../services/adevipApi';

const STATUS_LABELS: Record<PrayerStatus, string> = {
  new: 'Novo',
  praying: 'Em oração',
  contacted: 'Atendido',
};

const TOKEN_STORAGE_KEY = 'adevip_restricted_token';

export function PastoralDashboard() {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [accessPassword, setAccessPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<ClickMetricRecord[]>([]);
  const [requests, setRequests] = useState<PrayerRequestRecord[]>([]);
  const [decisions, setDecisions] = useState<FaithDecisionRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | PrayerStatus>('all');

  const handleLockPanel = useCallback(() => {
    try {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    setToken(null);
    setMetrics([]);
    setRequests([]);
    setDecisions([]);
  }, []);

  const loadDashboard = useCallback(
    async (activeToken: string) => {
      setLoadingData(true);
      setDataError(null);
      try {
        const data = await fetchRestrictedDashboard(activeToken);
        setMetrics(data.metrics);
        setRequests(data.prayerRequests);
        setDecisions(data.faithDecisions);
      } catch (err) {
        const status = (err as Error & { status?: number })?.status;
        if (status === 401) {
          handleLockPanel();
          setPasswordError('Sessão expirada. Digite a senha novamente.');
          return;
        }
        setDataError(
          err instanceof Error ? err.message : 'Erro ao carregar dados do Acesso Restrito.'
        );
      } finally {
        setLoadingData(false);
      }
    },
    [handleLockPanel]
  );

  useEffect(() => {
    if (token) {
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    const trimmed = accessPassword.trim();
    if (!trimmed) {
      setPasswordError('Digite a senha de acesso.');
      return;
    }

    setVerifyingPassword(true);
    try {
      const issuedToken = await verifyRestrictedPassword(trimmed);
      try {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, issuedToken);
      } catch {
        // Ignore storage restrictions
      }
      setToken(issuedToken);
      setAccessPassword('');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Senha incorreta.');
    } finally {
      setVerifyingPassword(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: PrayerStatus) {
    if (!token) return;
    try {
      await updatePrayerRequestStatus(token, id, nextStatus);
      setRequests((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Falha ao atualizar status.');
    }
  }

  async function handleDeleteRequest(id: string) {
    if (!token) return;
    try {
      await deletePrayerRequest(token, id);
      setRequests((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Falha ao arquivar pedido.');
    }
  }

  async function handleDecisionStatusChange(id: string, nextStatus: FaithDecisionStatus) {
    if (!token) return;
    try {
      await updateFaithDecisionStatus(token, id, nextStatus);
      setDecisions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Falha ao atualizar cadastro.');
    }
  }

  async function handleDeleteDecision(id: string) {
    if (!token) return;
    try {
      await deleteFaithDecision(token, id);
      setDecisions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Falha ao arquivar cadastro.');
    }
  }

  const totalClicks = metrics.reduce((sum, m) => sum + m.count, 0);
  const filteredRequests =
    statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter);

  if (!token) {
    return (
      <form onSubmit={handleUnlock} className="space-y-4">
        <div className="p-4 bg-white border border-[#E5E2DC] rounded-xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#181816]">
            <Lock className="w-4 h-4 text-[#1B4D3E]" aria-hidden="true" />
            <span>Acesso Restrito à Liderança</span>
          </div>
          <p className="text-xs text-[#575550] leading-relaxed">
            Informe a senha para visualizar métricas, cadastros e pedidos de oração.
          </p>

          <div className="relative">
            <input
              id="restricted-password"
              type={showPassword ? 'text' : 'password'}
              value={accessPassword}
              onChange={(e) => setAccessPassword(e.target.value)}
              placeholder="Digite a senha"
              autoComplete="current-password"
              className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 bg-[#FAF9F6] border border-[#E2DFD7] rounded-xl text-sm text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-[#575550] hover:text-[#181816]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]"
          >
            {passwordError}
          </div>
        )}

        <button
          type="submit"
          disabled={verifyingPassword}
          className="w-full min-h-[48px] px-5 py-3 bg-[#1B4D3E] hover:bg-[#153E32] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
        >
          {verifyingPassword ? 'Verificando...' : 'Entrar no Acesso Restrito'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#575550]">
          Métricas, decisões de fé e pedidos de oração da ADEVIP.
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboard(token)}
            disabled={loadingData}
            className="min-h-[40px] px-3 py-1.5 bg-white border border-[#E2DFD7] text-[#181816] text-xs font-medium rounded-xl inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            onClick={handleLockPanel}
            className="min-h-[40px] px-3 py-1.5 bg-white border border-[#E2DFD7] text-[#575550] text-xs font-medium rounded-xl inline-flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Bloquear</span>
          </button>
        </div>
      </div>

      {dataError && (
        <div
          role="alert"
          className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]"
        >
          {dataError}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 bg-white border border-[#E5E2DC] rounded-xl space-y-1">
          <div className="text-[11px] text-[#6B675E]">Cliques totais</div>
          <div className="font-mono-tabular text-xl font-semibold text-[#181816]">
            {totalClicks}
          </div>
        </div>
        <div className="p-3 bg-white border border-[#E5E2DC] rounded-xl space-y-1">
          <div className="text-[11px] text-[#6B675E]">Pedidos de oração</div>
          <div className="font-mono-tabular text-xl font-semibold text-[#181816]">
            {requests.length}
          </div>
        </div>
        <div className="p-3 bg-white border border-[#E5E2DC] rounded-xl space-y-1">
          <div className="text-[11px] text-[#6B675E]">Quero aceitar Jesus</div>
          <div className="font-mono-tabular text-xl font-semibold text-[#1B4D3E]">
            {decisions.length}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#181816] inline-flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#1B4D3E]" />
            Métricas de Cliques
          </span>
          <span className="font-mono-tabular text-[#575550]">{totalClicks} total</span>
        </div>

        {metrics.length === 0 ? (
          <p className="text-xs text-[#575550]">Nenhum clique registrado ainda.</p>
        ) : (
          <div className="space-y-2">
            {metrics.map((m) => {
              const pct = totalClicks > 0 ? Math.round((m.count / totalClicks) * 100) : 0;
              return (
                <div
                  key={m.channelId}
                  className="p-3 bg-white border border-[#E5E2DC] rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#181816] truncate">{m.label}</span>
                    <span className="font-mono-tabular text-[#1B4D3E] font-semibold">
                      {m.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#EFECE4] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1B4D3E] rounded-full transition-all"
                      style={{ width: m.count > 0 ? `${Math.max(4, pct)}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-4 border-t border-[#E6E2DA]">
        <h3 className="text-sm font-semibold text-[#181816] inline-flex items-center gap-1.5">
          <HeartHandshake className="w-4 h-4 text-[#1B4D3E]" />
          <span>Decisões — Quero aceitar Jesus ({decisions.length})</span>
        </h3>

        {decisions.length === 0 ? (
          <p className="text-xs text-[#575550]">Nenhum cadastro registrado ainda.</p>
        ) : (
          <div className="space-y-2.5">
            {decisions.map((dec) => (
              <article
                key={dec.id}
                className="p-3.5 bg-white border border-[#E5E2DC] rounded-xl space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B675E]">
                  <span>
                    <strong className="text-[#181816]">{dec.name}</strong> · Bairro:{' '}
                    {dec.neighborhood} · {dec.status === 'new' ? 'Novo' : 'Contatado'}
                    {dec.createdAt
                      ? ` · ${new Date(dec.createdAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </span>
                  <span className="font-mono-tabular text-[#1B4D3E] font-medium">
                    {dec.whatsapp}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {dec.status !== 'contacted' && (
                    <button
                      type="button"
                      onClick={() => void handleDecisionStatusChange(dec.id, 'contacted')}
                      className="min-h-[32px] px-2.5 py-1 bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] font-medium rounded-lg inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3 text-[#1B4D3E]" />
                      Marcar contatado
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteDecision(dec.id)}
                    className="min-h-[32px] px-2.5 py-1 bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] text-[#78746B] hover:text-[#DC2626] rounded-lg inline-flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3 h-3" />
                    Arquivar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-4 border-t border-[#E6E2DA]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#181816]">
            Pedidos de Oração ({filteredRequests.length})
          </h3>
          <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg">
            {(['all', 'new', 'praying', 'contacted'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setStatusFilter(statusKey)}
                className={`px-2 py-1 text-[11px] font-medium rounded-md whitespace-nowrap ${
                  statusFilter === statusKey
                    ? 'bg-white text-[#181816]'
                    : 'text-[#575550]'
                }`}
              >
                {statusKey === 'all' ? 'Todos' : STATUS_LABELS[statusKey]}
              </button>
            ))}
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <p className="text-xs text-[#575550]">Nenhum pedido nesta categoria.</p>
        ) : (
          <div className="space-y-2.5">
            {filteredRequests.map((req) => (
              <article
                key={req.id}
                className="p-3.5 bg-white border border-[#E5E2DC] rounded-xl space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B675E]">
                  <span>
                    <strong className="text-[#181816]">{req.displayName}</strong> ·{' '}
                    {STATUS_LABELS[req.status]}
                    {req.createdAt
                      ? ` · ${new Date(req.createdAt).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </span>
                </div>
                <p className="text-xs text-[#2D2B28] leading-relaxed whitespace-pre-wrap">
                  {req.message}
                </p>
                <div className="flex items-center gap-2">
                  {req.status !== 'praying' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(req.id, 'praying')}
                      className="min-h-[32px] px-2.5 py-1 bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] font-medium rounded-lg inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3 text-[#1B4D3E]" />
                      Em oração
                    </button>
                  )}
                  {req.status !== 'contacted' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(req.id, 'contacted')}
                      className="min-h-[32px] px-2.5 py-1 bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] font-medium rounded-lg inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3 text-[#1B4D3E]" />
                      Atendido
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteRequest(req.id)}
                    className="min-h-[32px] px-2.5 py-1 bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] text-[#78746B] hover:text-[#DC2626] rounded-lg inline-flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3 h-3" />
                    Arquivar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
