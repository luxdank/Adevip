import { ArrowLeft, ArrowRight, CheckCircle2, HeartHandshake, Lock, Send } from 'lucide-react';
import React, { useState } from 'react';
import { GOSPEL_STEPS } from '../data/adevipContent';
import { submitFaithDecision } from '../services/firestoreService';

interface GospelWalkthroughProps {
  onGoToPrayer: () => void;
  onAcceptStepViewed?: () => void;
}

export function GospelWalkthrough({
  onGoToPrayer,
  onAcceptStepViewed,
}: GospelWalkthroughProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [view, setView] = useState<'gospel' | 'decision_form' | 'decision_done'>('gospel');

  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentStep = GOSPEL_STEPS[activeIndex];

  function handleOpenDecisionForm() {
    onAcceptStepViewed?.();
    setError(null);
    setView('decision_form');
  }

  async function handleDecisionSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Por favor, informe seu nome.');
      return;
    }
    if (whatsapp.trim().length < 8) {
      setError('Por favor, informe um número de WhatsApp válido com DDD.');
      return;
    }
    if (neighborhood.trim().length < 2) {
      setError('Por favor, informe seu bairro.');
      return;
    }
    if (!consentAccepted) {
      setError('Confirme que concorda em receber o acompanhamento da equipe da ADEVIP.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFaithDecision({
        name: name.trim(),
        whatsapp: whatsapp.trim(),
        neighborhood: neighborhood.trim(),
        consentAccepted: true,
      });
      setView('decision_done');
      setName('');
      setWhatsapp('');
      setNeighborhood('');
      setConsentAccepted(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? 'Não foi possível enviar seu cadastro agora. Tente novamente.'
          : 'Erro ao enviar cadastro.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (view === 'decision_done') {
    return (
      <div className="space-y-4">
        <div className="p-5 bg-[#F2F7F4] border border-[#CFE3D6] rounded-2xl space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-[#181816]">
                Que alegria pela sua decisão!
              </h3>
              <p className="text-sm text-[#3D3B36] leading-relaxed">
                Os céus se alegram por este passo de fé. Nossa equipe pastoral da ADEVIP recebeu seu contato com sigilo e vai falar com você pelo WhatsApp para caminhar junto nessa nova jornada.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToPrayer}
          className="w-full min-h-[48px] px-4 py-3 bg-white border border-[#DCD7CD] hover:border-[#181816] text-[#181816] text-sm font-medium rounded-xl transition-colors inline-flex items-center justify-center gap-2"
        >
          <span>Enviar um pedido de oração</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (view === 'decision_form') {
    return (
      <form onSubmit={handleDecisionSubmit} className="space-y-4">
        <button
          type="button"
          onClick={() => setView('gospel')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575550] hover:text-[#181816] min-h-[32px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Voltar para a mensagem</span>
        </button>

        <div className="space-y-1">
          <h3 className="font-display text-lg font-semibold text-[#181816]">
            Quero aceitar Jesus
          </h3>
          <p className="text-sm text-[#575550] leading-relaxed">
            Deixe seu contato para que nossa equipe de acolhimento possa orar por você e acompanhar seus primeiros passos na fé.
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="decision-name" className="block text-xs font-medium text-[#3D3B36]">
              Nome
            </label>
            <input
              id="decision-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome completo"
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border border-[#E2DFD7] rounded-xl text-sm text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="decision-whatsapp" className="block text-xs font-medium text-[#3D3B36]">
              WhatsApp
            </label>
            <input
              id="decision-whatsapp"
              type="tel"
              required
              maxLength={32}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(00) 90000-0000"
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border border-[#E2DFD7] rounded-xl text-sm text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="decision-neighborhood"
              className="block text-xs font-medium text-[#3D3B36]"
            >
              Bairro
            </label>
            <input
              id="decision-neighborhood"
              type="text"
              required
              maxLength={80}
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Seu bairro"
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border border-[#E2DFD7] rounded-xl text-sm text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
          </div>
        </div>

        <div className="p-3.5 bg-white border border-[#E6E2DA] rounded-xl space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-[#575550] leading-relaxed">
            <Lock className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Seus dados são confidenciais e serão usados apenas pela equipe pastoral da ADEVIP para acolher você.
            </p>
          </div>
          <label className="flex items-start gap-2 text-xs text-[#181816] cursor-pointer">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#1B4D3E] rounded shrink-0"
            />
            <span>Concordo que a equipe da ADEVIP entre em contato comigo pelo WhatsApp.</span>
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
          <span>{submitting ? 'Enviando cadastro...' : 'Confirmar decisão e enviar'}</span>
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-[#575550] leading-relaxed">
        Entenda a mensagem do Evangelho, a salvação e o propósito de Cristo em quatro passos simples.
      </p>

      <div
        role="tablist"
        aria-label="Passos da mensagem do Evangelho"
        className="grid grid-cols-4 gap-1.5 p-1 bg-[#F0ECE2] rounded-xl"
      >
        {GOSPEL_STEPS.map((item, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={item.step}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveIndex(index)}
              className={`min-h-[42px] px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white text-[#181816] shadow-xs'
                  : 'text-[#575550] hover:text-[#181816]'
              }`}
            >
              {item.step}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="bg-white border border-[#E5E2DC] rounded-2xl p-5 space-y-3.5">
        <div className="text-xs text-[#1B4D3E] font-medium">{currentStep.verseRef}</div>
        <h3 className="font-display text-xl font-semibold text-[#181816]">
          {currentStep.step}. {currentStep.title}
        </h3>
        <blockquote className="p-3.5 bg-[#FAF9F6] border border-[#E6E2DA] rounded-xl text-sm text-[#2D2B28] italic leading-relaxed">
          “{currentStep.verseText}”
        </blockquote>
        <p className="text-sm text-[#575550] leading-relaxed">{currentStep.reflection}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={handleOpenDecisionForm}
          className="flex-1 min-h-[48px] px-4 py-3 bg-[#1B4D3E] hover:bg-[#153E32] text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <HeartHandshake className="w-4 h-4" aria-hidden="true" />
          <span>Quero aceitar Jesus</span>
        </button>
        <button
          type="button"
          onClick={onGoToPrayer}
          className="flex-1 min-h-[48px] px-4 py-3 bg-white border border-[#DCD7CD] hover:border-[#181816] text-[#181816] text-sm font-medium rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <span>Pedir oração agora</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
