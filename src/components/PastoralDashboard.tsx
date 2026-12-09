import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  Check,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { auth, googleProvider } from '../firebase';
import {
  addPastoralMember,
  checkIsPastoralAuthorized,
  deleteFaithDecision,
  deletePrayerRequest,
  fetchClickMetrics,
  fetchFaithDecisions,
  fetchPastoralTeam,
  fetchPrayerRequests,
  updateFaithDecisionStatus,
  updatePrayerRequestStatus,
  type ClickMetricRecord,
  type FaithDecisionRecord,
  type FaithDecisionStatus,
  type PastoralMemberRecord,
  type PrayerRequestRecord,
  type PrayerStatus,
} from '../services/firestoreService';

const STATUS_LABELS: Record<PrayerStatus, string> = {
  new: 'Novo',
  praying: 'Em oração',
  contacted: 'Atendido',
};

const CATEGORY_LABELS: Record<string, string> = {
  salvacao: 'Salvação e Fé',
  saude: 'Saúde e Cura',
  familia: 'Família',
  paz: 'Paz e Direção',
  agradecimento: 'Agradecimento',
  outro: 'Outro',
};

const UNLOCK_STORAGE_KEY = 'adevip_restricted_unlocked';

export function PastoralDashboard() {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(UNLOCK_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [accessPassword, setAccessPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<ClickMetricRecord[]>([]);
  const [requests, setRequests] = useState<PrayerRequestRecord[]>([]);
  const [decisions, setDecisions] = useState<FaithDecisionRecord[]>([]);
  const [team, setTeam] = useState<PastoralMemberRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | PrayerStatus>('all');

  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'pastor' | 'intercessor'>('intercessor');
  const [teamFeedback, setTeamFeedback] = useState<string | null>(null);

  const isBootstrappedAdmin = user?.email === 'lhgsdos@gmail.com' && user?.emailVerified;

  const loadProtectedData = useCallback(async (currentUser: User) => {
    setLoadingData(true);
    setAuthError(null);
    try {
      const isAllowed = await checkIsPastoralAuthorized(currentUser.uid, currentUser.email);
      setAuthorized(isAllowed);
      if (!isAllowed) {
        setMetrics([]);
        setRequests([]);
        setDecisions([]);
        setTeam([]);
        return;
      }

      const [loadedMetrics, loadedRequests, loadedDecisions] = await Promise.all([
        fetchClickMetrics(),
        fetchPrayerRequests(),
        fetchFaithDecisions(),
      ]);

      setMetrics(loadedMetrics.sort((a, b) => b.count - a.count));
      setRequests(loadedRequests);
      setDecisions(loadedDecisions);

      if (currentUser.email === 'lhgsdos@gmail.com' && currentUser.emailVerified) {
        const loadedTeam = await fetchPastoralTeam();
        setTeam(loadedTeam);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Erro ao carregar dados da equipe pastoral.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadProtectedData(nextUser);
      } else {
        setAuthorized(false);
        setMetrics([]);
        setRequests([]);
        setDecisions([]);
        setTeam([]);
      }
    });
    return unsubscribe;
  }, [loadProtectedData]);

  async function handleSignIn() {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Não foi possível entrar com sua conta Google.'
      );
    }
  }

  async function handleStatusChange(id: string, nextStatus: PrayerStatus) {
    try {
      await updatePrayerRequestStatus(id, nextStatus);
      setRequests((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha ao atualizar status.');
    }
  }

  async function handleDeleteRequest(id: string) {
    try {
      await deletePrayerRequest(id);
      setRequests((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha ao arquivar pedido.');
    }
  }

  async function handleDecisionStatusChange(id: string, nextStatus: FaithDecisionStatus) {
    try {
      await updateFaithDecisionStatus(id, nextStatus);
      setDecisions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha ao atualizar decisão.');
    }
  }

  async function handleDeleteDecision(id: string) {
    try {
      await deleteFaithDecision(id);
      setDecisions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha ao arquivar cadastro.');
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setTeamFeedback(null);
    if (!newUid.trim() || !newEmail.trim() || !newName.trim()) {
      setTeamFeedback('Preencha UID, e-mail e nome.');
      return;
    }
    try {
      await addPastoralMember({
        uid: newUid,
        email: newEmail,
        displayName: newName,
        role: newRole,
      });
      setNewUid('');
      setNewEmail('');
      setNewName('');
      setTeamFeedback('Integrante autorizado com sucesso.');
      if (user) {
        const refreshed = await fetchPastoralTeam();
        setTeam(refreshed);
      }
    } catch (err) {
      setTeamFeedback(err instanceof Error ? err.message : 'Erro ao autorizar integrante.');
    }
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    if (!accessPassword.trim()) {
      setPasswordError('Digite a senha de acesso.');
      return;
    }

    setVerifyingPassword(true);
    try {
      const response = await fetch('/api/restricted/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: accessPassword }),
      });
      const data = await response.json();
      if (!response.ok || !data.unlocked) {
        throw new Error(data.error || 'Senha incorreta.');
      }
      try {
        sessionStorage.setItem(UNLOCK_STORAGE_KEY, 'true');
      } catch {
        // Ignore storage restrictions
      }
      setUnlocked(true);
      setAccessPassword('');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Senha incorreta.');
    } finally {
      setVerifyingPassword(false);
    }
  }

  function handleLockPanel() {
    try {
      sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    setUnlocked(false);
  }

  const totalClicks = metrics.reduce((sum, m) => sum + m.count, 0);
  const filteredRequests =
    statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter);

  if (!unlocked) {
    return (
      <form onSubmit={handleUnlock} className="space-y-4">
        <div className="p-4 bg-white border border-[#E5E2DC] rounded-xl space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#181816]">
            <Lock className="w-4 h-4 text-[#1B4D3E]" aria-hidden="true" />
            <span>Acesso Restrito à Liderança</span>
          </div>
          <p className="text-xs text-[#575550] leading-relaxed">
            Informe a senha de acesso restrito para visualizar métricas, cadastros e pedidos de oração.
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
          Métricas, decisões de fé e pedidos de oração protegidos no Acesso Restrito.
        </p>

        {!authReady ? (
          <span className="text-xs text-[#6B675E]">Verificando...</span>
        ) : !user ? (
          <button
            type="button"
            onClick={handleSignIn}
            className="min-h-[44px] px-4 py-2 bg-[#181816] hover:bg-[#2E2D29] text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Entrar com Google</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadProtectedData(user)}
              disabled={loadingData}
              className="min-h-[40px] px-3 py-1.5 bg-white border border-[#E2DFD7] text-[#181816] text-xs font-medium rounded-xl inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="min-h-[40px] px-3 py-1.5 bg-white border border-[#E2DFD7] text-[#575550] text-xs font-medium rounded-xl inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
            <button
              type="button"
              onClick={handleLockPanel}
              className="min-h-[40px] px-3 py-1.5 bg-white border border-[#E2DFD7] text-[#575550] text-xs font-medium rounded-xl inline-flex items-center gap-1.5"
              title="Bloquear Acesso Restrito"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Bloquear</span>
            </button>
          </div>
        )}
      </div>

      {authError && (
        <div
          role="alert"
          className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]"
        >
          {authError}
        </div>
      )}

      {user && !loadingData && !authorized && (
        <div className="p-4 bg-white border border-[#E5E2DC] rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#181816]">
            <ShieldCheck className="w-4 h-4 text-[#B45309]" />
            <span>Conta sem permissão pastoral</span>
          </div>
          <p className="text-xs text-[#575550]">
            Para liberar seu acesso, envie seu UID à liderança:
          </p>
          <div className="font-mono-tabular text-xs text-[#181816] bg-[#FAF9F6] border border-[#E2DFD7] rounded-lg px-2.5 py-1.5 inline-block">
            {user.uid}
          </div>
        </div>
      )}

      {user && authorized && (
        <div className="space-y-6">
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
                          className="h-full bg-[#1B4D3E] rounded-full"
                          style={{ width: `${Math.max(4, pct)}%` }}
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
                        <strong className="text-[#181816]">{req.displayName}</strong>
                        {req.category ? ` · ${CATEGORY_LABELS[req.category] ?? req.category}` : ''} ·{' '}
                        {STATUS_LABELS[req.status]}
                      </span>
                      {req.contactMethod === 'whatsapp' && req.contactValue && (
                        <span className="font-mono-tabular text-[#1B4D3E]">
                          {req.contactValue}
                        </span>
                      )}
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

          {isBootstrappedAdmin && (
            <div className="space-y-3 pt-4 border-t border-[#E6E2DA]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#181816]">
                <UserPlus className="w-4 h-4 text-[#1B4D3E]" />
                <span>Autorizar Equipe ({team.length})</span>
              </div>
              <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="UID do usuário"
                  value={newUid}
                  onChange={(e) => setNewUid(e.target.value)}
                  className="min-h-[40px] px-3 bg-white border border-[#E2DFD7] rounded-lg text-xs"
                />
                <input
                  type="email"
                  placeholder="E-mail Google"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="min-h-[40px] px-3 bg-white border border-[#E2DFD7] rounded-lg text-xs"
                />
                <input
                  type="text"
                  placeholder="Nome"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="min-h-[40px] px-3 bg-white border border-[#E2DFD7] rounded-lg text-xs"
                />
                <div className="flex gap-2">
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as 'pastor' | 'intercessor')}
                    className="flex-1 min-h-[40px] px-2.5 bg-white border border-[#E2DFD7] rounded-lg text-xs"
                  >
                    <option value="intercessor">Intercessor</option>
                    <option value="pastor">Pastor</option>
                  </select>
                  <button
                    type="submit"
                    className="min-h-[40px] px-3 bg-[#1B4D3E] text-white text-xs font-semibold rounded-lg"
                  >
                    Adicionar
                  </button>
                </div>
              </form>
              {teamFeedback && <p className="text-xs text-[#1B4D3E]">{teamFeedback}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
