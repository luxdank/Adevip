import {
  BookOpen,
  ChevronRight,
  ExternalLink,
  HeartHandshake,
  Instagram,
  Lock,
  MapPin,
  MessageCircle,
  Play,
} from 'lucide-react';
import { useState } from 'react';
import { BioSheetModal } from './components/BioSheetModal';
import { ChurchVisitSheet } from './components/ChurchVisitSheet';
import { GospelWalkthrough } from './components/GospelWalkthrough';
import { PastoralDashboard } from './components/PastoralDashboard';
import { PrayerRequestSection } from './components/PrayerRequestSection';
import { SemanticHopeFinder } from './components/SemanticHopeFinder';
import {
  ADEVIP_LINKS,
  CONNECTION_PATHWAYS,
  type ChannelId,
  type ConnectionPathway,
} from './data/adevipContent';
import { recordPathwayClick } from './services/adevipApi';

type ActiveModal = null | 'evangelho' | 'oracao' | 'igreja' | 'equipe';

const PATHWAY_ICONS: Partial<Record<ChannelId, typeof BookOpen>> = {
  conhecer_jesus: BookOpen,
  pedido_oracao: HeartHandshake,
  conhecer_igreja: MapPin,
  youtube_mensagens: Play,
};

export default function App() {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [restrictedToken, setRestrictedToken] = useState<string | null>(null);

  function handleTrackChannel(channel: ChannelId) {
    void recordPathwayClick(channel);
  }

  function handleBioCardClick(pathway: ConnectionPathway) {
    void recordPathwayClick(pathway.id);
    if (pathway.targetSection === 'evangelho') setActiveModal('evangelho');
    if (pathway.targetSection === 'oracao') setActiveModal('oracao');
    if (pathway.targetSection === 'igreja') setActiveModal('igreja');
  }

  function handleSemanticSelect(
    channel: ChannelId,
    section: ConnectionPathway['targetSection'],
    externalUrl?: string
  ) {
    void recordPathwayClick(channel);
    if (externalUrl) {
      const anchor = document.createElement('a');
      anchor.href = externalUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.click();
      return;
    }
    if (section === 'evangelho') setActiveModal('evangelho');
    if (section === 'oracao') setActiveModal('oracao');
    if (section === 'igreja') setActiveModal('igreja');
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#181816] flex flex-col items-center justify-between px-4 py-8 sm:py-12">
      <main className="w-full max-w-[540px] mx-auto space-y-6">
        {/* Bio Profile Header */}
        <header className="text-center space-y-3 pt-2">
          <div className="mx-auto w-24 h-24 rounded-full overflow-hidden border-2 border-white shadow-sm bg-[#1B4D3E] p-3 flex items-center justify-center">
            {!avatarError ? (
              <img
                src="/assets/aistudio/Design_Sem_Nome_-_1__2__a08130f4.png"
                alt="Logo oficial da ADEVIP"
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="font-display text-sm font-bold text-[#E6D7B2]">ADEVIP</span>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#6B675E]">
              Conheça a ADEVIP · Vale do Ipê · Atos 1:8 · 2027
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#181816] text-balance">
              Você não chegou aqui por acaso.
            </h1>
            <p className="text-sm text-[#575550] leading-relaxed max-w-md mx-auto">
              Uma mensagem de esperança para você. Queremos compartilhar a mensagem de Jesus e o amor de Deus.
            </p>
          </div>
        </header>

        {/* Compact Semantic Search */}
        <SemanticHopeFinder
          onSelectResult={handleSemanticSelect}
          onTrackSearch={() => handleTrackChannel('busca_semantica')}
        />

        {/* Linktree-Style Prioritized Links */}
        <nav aria-label="Links principais da ADEVIP" className="space-y-3">
          {CONNECTION_PATHWAYS.map((pathway, index) => {
            const Icon = PATHWAY_ICONS[pathway.id] ?? BookOpen;
            const isPrimary = index === 0;
            const externalHref =
              pathway.id === 'youtube_mensagens'
                ? ADEVIP_LINKS.youtubeUrl
                : pathway.id === 'whatsapp_equipe'
                  ? ADEVIP_LINKS.whatsappUrl
                  : null;

            const cardClasses = `w-full min-h-[72px] px-4 sm:px-5 py-3.5 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-3.5 text-left active:scale-[0.99] ${
              isPrimary
                ? 'bg-[#1B4D3E] hover:bg-[#153E32] text-white border-[#1B4D3E] shadow-sm'
                : 'bg-white hover:bg-[#FCFBF8] text-[#181816] border-[#E5E2DC] hover:border-[#C7C1B5]'
            }`;

            const content = (
              <>
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isPrimary ? 'bg-white/15 text-white' : 'bg-[#F4F1EA] text-[#1B4D3E]'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-semibold leading-snug">
                      {pathway.order}. {pathway.title}
                    </div>
                    <div
                      className={`text-xs truncate ${
                        isPrimary ? 'text-white/85' : 'text-[#575550]'
                      }`}
                    >
                      {pathway.ctaLabel} · {pathway.objective}
                    </div>
                  </div>
                </div>

                {externalHref ? (
                  <ExternalLink
                    className={`w-4 h-4 shrink-0 ${
                      isPrimary ? 'text-white/80' : 'text-[#8A857C]'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronRight
                    className={`w-5 h-5 shrink-0 ${
                      isPrimary ? 'text-white/85' : 'text-[#8A857C]'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </>
            );

            if (externalHref) {
              return (
                <a
                  key={pathway.id}
                  href={externalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleTrackChannel(pathway.id)}
                  className={cardClasses}
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={pathway.id}
                type="button"
                onClick={() => handleBioCardClick(pathway)}
                className={cardClasses}
              >
                {content}
              </button>
            );
          })}
        </nav>

        {/* Social Quick Links */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <a
            href={ADEVIP_LINKS.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleTrackChannel('instagram_adevip')}
            aria-label="Instagram da ADEVIP"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border border-[#E5E2DC] text-[#3D3B36] hover:border-[#181816] transition-colors"
          >
            <Instagram className="w-4 h-4" />
          </a>
          <a
            href={ADEVIP_LINKS.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleTrackChannel('youtube_mensagens')}
            aria-label="YouTube da ADEVIP"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border border-[#E5E2DC] text-[#3D3B36] hover:border-[#181816] transition-colors"
          >
            <Play className="w-4 h-4" />
          </a>
          <a
            href={ADEVIP_LINKS.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleTrackChannel('whatsapp_equipe')}
            aria-label="WhatsApp da ADEVIP"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border border-[#E5E2DC] text-[#3D3B36] hover:border-[#181816] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
          </a>
        </div>
      </main>

      {/* Quiet Linktree Footer */}
      <footer className="w-full max-w-[540px] mx-auto pt-8 text-center space-y-2">
        <p className="text-xs text-[#6B675E]">
          ADEVIP · Vale do Ipê · Uma igreja que testemunha.
        </p>
        <button
          type="button"
          onClick={() => setActiveModal('equipe')}
          className="inline-flex items-center gap-1.5 text-[11px] text-[#78746B] hover:text-[#181816] transition-colors py-1 px-2"
        >
          <Lock className="w-3 h-3" aria-hidden="true" />
          <span>Acesso Restrito</span>
        </button>
      </footer>

      {/* Focused Bio Modals */}
      <BioSheetModal
        open={activeModal === 'evangelho'}
        subtitle="01 · Evangelização"
        title="Quero conhecer Jesus"
        onClose={() => setActiveModal(null)}
      >
        <GospelWalkthrough
          onGoToPrayer={() => {
            handleTrackChannel('pedido_oracao');
            setActiveModal('oracao');
          }}
          onAcceptStepViewed={() => handleTrackChannel('quero_aceitar_jesus')}
        />
      </BioSheetModal>

      <BioSheetModal
        open={activeModal === 'oracao'}
        subtitle="02 · Acolhimento Confidencial"
        title="Preciso de oração"
        onClose={() => setActiveModal(null)}
      >
        <PrayerRequestSection />
      </BioSheetModal>

      <BioSheetModal
        open={activeModal === 'igreja'}
        subtitle="03 · Visitas Presenciais"
        title="Como chegar na ADEVIP"
        onClose={() => setActiveModal(null)}
      >
        <ChurchVisitSheet onTrackChannel={handleTrackChannel} />
      </BioSheetModal>

      <BioSheetModal
        open={activeModal === 'equipe'}
        subtitle="ADEVIP · Área Protegida"
        title="Acesso Restrito"
        onClose={() => setActiveModal(null)}
      >
        <PastoralDashboard token={restrictedToken} onTokenChange={setRestrictedToken} />
      </BioSheetModal>
    </div>
  );
}
