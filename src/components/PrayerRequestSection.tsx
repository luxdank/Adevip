import { CheckCircle2, Lock, Send } from 'lucide-react';
import React, { useState } from 'react';
import { submitPrayerRequest } from '../services/firestoreService';

export function PrayerRequestSection() {
  const [displayName, setDisplayName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 5) {
      setError('Escreva seu pedido de oração com pelo menos 5 caracteres.');
      return;
    }

    if (!isAnonymous && displayName.trim().length === 0) {
      setError('Informe seu primeiro nome ou marque a opção de envio anônimo.');
      return;
    }

    if (!consentAccepted) {
      setError('Confirme o aviso de privacidade para enviar seu pedido.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await submitPrayerRequest({
        displayName: isAnonymous ? 'Anônimo' : displayName.trim(),
        message: trimmedMsg,
        consentAccepted: true,
      });
      setSubmittedId(id);
      setMessage('');
      setConsentAccepted(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? 'Não foi possível enviar seu pedido agora. Tente novamente.'
          : 'Erro ao enviar pedido.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="p-5 bg-[#F2F7F4] border border-[#CFE3D6] rounded-2xl space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-[#181816]">
              Pedido recebido com sigilo
            </h3>
            <p className="text-sm text-[#3D3B36] leading-relaxed">
              Nossa equipe de intercessão já tem acesso exclusivo ao seu pedido e estará orando por você.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSubmittedId(null)}
          className="min-h-[44px] px-4 py-2 bg-white border border-[#CFE3D6] text-[#1B4D3E] text-sm font-medium rounded-xl hover:bg-[#FAF9F6] transition-colors"
        >
          Enviar outro pedido
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="prayer-name" className="block text-xs font-medium text-[#3D3B36]">
          Seu nome (ou anônimo)
        </label>
        <input
          id="prayer-name"
          type="text"
          disabled={isAnonymous}
          maxLength={80}
          value={isAnonymous ? 'Anônimo' : displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Primeiro nome"
          className="w-full min-h-[44px] px-3.5 py-2 bg-white border border-[#E2DFD7] rounded-xl text-sm text-[#181816] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
        />
        <label className="inline-flex items-center gap-2 pt-0.5 text-xs text-[#575550] cursor-pointer">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
            className="w-4 h-4 accent-[#1B4D3E] rounded"
          />
          <span>Enviar anonimamente</span>
        </label>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="prayer-message" className="font-medium text-[#3D3B36]">
            Seu pedido de oração
          </label>
          <span className="tabular-nums text-[#78746B]">{message.length}/1000</span>
        </div>
        <textarea
          id="prayer-message"
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Compartilhe como podemos orar por você..."
          className="w-full p-3.5 bg-white border border-[#E2DFD7] rounded-xl text-sm text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E] leading-relaxed"
        />
      </div>

      <div className="p-3.5 bg-white border border-[#E6E2DA] rounded-xl space-y-2.5">
        <div className="flex items-start gap-2 text-xs text-[#575550] leading-relaxed">
          <Lock className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Seus dados são confidenciais, nunca ficam públicos e são acessados exclusivamente pela equipe pastoral da ADEVIP.
          </p>
        </div>
        <label className="flex items-start gap-2 text-xs text-[#181816] cursor-pointer">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-[#1B4D3E] rounded shrink-0"
          />
          <span>Concordo em enviar este pedido de forma confidencial à equipe de oração.</span>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B]"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[48px] px-5 py-3 bg-[#1B4D3E] hover:bg-[#153E32] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2"
      >
        <Send className="w-4 h-4" aria-hidden="true" />
        <span>{submitting ? 'Enviando...' : 'Enviar pedido de oração'}</span>
      </button>
    </form>
  );
}
