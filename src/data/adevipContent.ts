export type ChannelId =
  | 'conhecer_jesus'
  | 'pedido_oracao'
  | 'conhecer_igreja'
  | 'youtube_mensagens'
  | 'whatsapp_equipe'
  | 'instagram_adevip'
  | 'busca_semantica';

export interface ConnectionPathway {
  id: ChannelId;
  order: string;
  title: string;
  objective: string;
  description: string;
  ctaLabel: string;
  targetSection: 'evangelho' | 'oracao' | 'igreja' | 'mensagens' | 'contato';
  priorityInBio: boolean;
}

export interface GospelStep {
  step: string;
  title: string;
  verseRef: string;
  verseText: string;
  reflection: string;
}

export interface ContentCatalogItem {
  id: string;
  kind: 'evangelho' | 'mensagem' | 'culto' | 'acolhimento';
  title: string;
  reference: string;
  summary: string;
  tags: string[];
  actionLabel: string;
  targetChannel: ChannelId;
  targetSection: 'evangelho' | 'oracao' | 'igreja' | 'mensagens' | 'contato';
  externalUrl?: string;
}

export interface ServiceSchedule {
  day: string;
  time: string;
  name: string;
  description: string;
}

export const ADEVIP_LINKS = {
  whatsappUrl:
    'https://wa.me/5500000000000?text=Ol%C3%A1!%20Vim%20pela%20p%C3%A1gina%20Conhe%C3%A7a%20a%20ADEVIP%202027%20e%20gostaria%20de%20conversar.',
  youtubeUrl: 'https://www.youtube.com/@ADEVIP_OFICIAL',
  instagramUrl: 'https://www.instagram.com/adevipvaledoipe',
  mapsUrl: 'https://maps.app.goo.gl/ikZ9CekxS8QxX14x7',
  address: 'ADEVIP · Vale do Ipê',
};

export const CONNECTION_PATHWAYS: ConnectionPathway[] = [
  {
    id: 'conhecer_jesus',
    order: '01',
    title: 'Quero conhecer Jesus',
    objective: 'Evangelização',
    description: 'Entenda a mensagem do Evangelho, a salvação e o propósito de Cristo.',
    ctaLabel: 'Conheça o Evangelho',
    targetSection: 'evangelho',
    priorityInBio: true,
  },
  {
    id: 'pedido_oracao',
    order: '02',
    title: 'Preciso de oração',
    objective: 'Acolhimento',
    description: 'Compartilhe seu pedido. Queremos orar por você com cuidado e sigilo.',
    ctaLabel: 'Enviar pedido de oração',
    targetSection: 'oracao',
    priorityInBio: true,
  },
  {
    id: 'conhecer_igreja',
    order: '03',
    title: 'Como chegar na ADEVIP',
    objective: 'Visitas presenciais',
    description: 'Descubra nossos cultos e venha nos visitar no Vale do Ipê.',
    ctaLabel: 'Ver horários e localização',
    targetSection: 'igreja',
    priorityInBio: false,
  },
  {
    id: 'youtube_mensagens',
    order: '04',
    title: 'Quero assistir às mensagens',
    objective: 'Evangelização digital',
    description: 'Acesse nossas mensagens e conteúdos evangelísticos no YouTube.',
    ctaLabel: 'Assistir no YouTube',
    targetSection: 'mensagens',
    priorityInBio: false,
  },
];

export const GOSPEL_STEPS: GospelStep[] = [
  {
    step: '01',
    title: 'O Amor que nos alcança',
    verseRef: 'João 3:16',
    verseText:
      'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.',
    reflection:
      'Você não chegou aqui por acaso. Antes mesmo de nos conhecermos, Deus já conhece sua história e deseja oferecer vida, paz e direção verdadeira.',
  },
  {
    step: '02',
    title: 'A distância do coração humano',
    verseRef: 'Romanos 3:23 · 6:23',
    verseText:
      'Pois todos pecaram e carecem da glória de Deus... Mas o dom gratuito de Deus é a vida eterna em Cristo Jesus, nosso Senhor.',
    reflection:
      'Muitas vezes tentamos preencher o vazio com conquistas, distrações ou forças próprias, mas o pecado nos separa da comunhão com Deus.',
  },
  {
    step: '03',
    title: 'A Graça revelada na Cruz',
    verseRef: 'Romanos 5:8',
    verseText:
      'Mas Deus prova o seu próprio amor para conosco pelo fato de ter Cristo morrido por nós, sendo nós ainda pecadores.',
    reflection:
      'A salvação não é um prêmio para quem é perfeito; é um presente de graça que Jesus conquistou na cruz e confirmou em Sua ressurreição.',
  },
  {
    step: '04',
    title: 'Um Novo Começo em Cristo',
    verseRef: 'Atos 1:8 · Efésios 2:8-9',
    verseText:
      'Mas receberão poder quando o Espírito Santo descer sobre vocês, e serão minhas testemunhas.',
    reflection:
      'Seguir a Jesus é começar uma nova caminhada com perdão, propósito e uma família espiritual que caminha junto com você no Vale do Ipê.',
  },
];

export const SERVICE_SCHEDULES: ServiceSchedule[] = [
  {
    day: 'Quarta-feira',
    time: '19:00',
    name: 'Quarta do Sobrenatural',
    description: 'Noite de Palavra, clamor e busca pela presença de Deus.',
  },
  {
    day: 'Domingo',
    time: '09:00',
    name: 'EBD (Escola Bíblica Dominical)',
    description: 'Ensino bíblico por faixas etárias para crescer no conhecimento das Escrituras.',
  },
  {
    day: 'Domingo',
    time: '18:00',
    name: 'Culto de domingo',
    description: 'Culto de louvor, pregação do Evangelho e acolhimento para toda a família.',
  },
];

export const ADEVIP_KNOWLEDGE_CATALOG: ContentCatalogItem[] = [
  {
    id: 'msg-esperanca-nao-por-acaso',
    kind: 'evangelho',
    title: 'Você não chegou aqui por acaso — A mensagem central do Evangelho',
    reference: 'João 3:16 · Romanos 5:8',
    summary:
      'Entenda quem é Jesus, por que Ele morreu e ressuscitou, e como começar um relacionamento pessoal com Deus pela fé e pelo arrependimento.',
    tags: ['jesus', 'salvação', 'evangelho', 'esperança', 'perdão', 'fé', 'propósito'],
    actionLabel: 'Ler a mensagem completa',
    targetChannel: 'conhecer_jesus',
    targetSection: 'evangelho',
  },
  {
    id: 'msg-paz-na-ansiedade',
    kind: 'acolhimento',
    title: 'Quando o coração está cansado ou ansioso: descanso em Cristo',
    reference: 'Mateus 11:28 · Filipenses 4:6-7',
    summary:
      'Para momentos de medo, luto, insônia, depressão ou decisões difíceis. Deus ouve sua oração e nossa equipe pastoral quer interceder por você.',
    tags: ['ansiedade', 'medo', 'paz', 'tristeza', 'luto', 'oração', 'descanso', 'cura'],
    actionLabel: 'Enviar pedido de oração',
    targetChannel: 'pedido_oracao',
    targetSection: 'oracao',
  },
  {
    id: 'msg-oracao-pela-familia',
    kind: 'acolhimento',
    title: 'Oração pela família, casamento, filhos e reconciliação',
    reference: 'Josué 24:15 · Salmos 127:1',
    summary:
      'Compartilhe o nome de seus familiares para que a equipe de intercessão da ADEVIP ore pela restauração, proteção e harmonia do seu lar.',
    tags: ['família', 'casamento', 'filhos', 'pais', 'reconciliação', 'lar', 'proteção'],
    actionLabel: 'Pedir oração pela família',
    targetChannel: 'pedido_oracao',
    targetSection: 'oracao',
  },
  {
    id: 'msg-saude-e-milagre',
    kind: 'acolhimento',
    title: 'Intercessão por saúde, enfermidades e fortalecimento',
    reference: 'Tiago 5:14-15 · Salmos 23',
    summary:
      'Se você ou alguém próximo enfrenta uma cirurgia, tratamento médico ou enfermidade, nossa equipe pastoral ora com fé e acompanha de perto.',
    tags: ['saúde', 'doença', 'hospital', 'cirurgia', 'cura', 'força', 'intercessão'],
    actionLabel: 'Solicitar oração por saúde',
    targetChannel: 'pedido_oracao',
    targetSection: 'oracao',
  },
  {
    id: 'yt-atos-1-8-2027',
    kind: 'mensagem',
    title: 'Série 2027: Uma Igreja que Testemunha (Atos 1:8)',
    reference: 'YouTube ADEVIP · 38 min',
    summary:
      'Mensagem de visão para 2027 sobre o poder do Espírito Santo, testemunho cristão no cotidiano e acolhimento no Vale do Ipê.',
    tags: ['atos 1:8', '2027', 'espírito santo', 'testemunho', 'missão', 'youtube', 'pregação'],
    actionLabel: 'Assistir no YouTube',
    targetChannel: 'youtube_mensagens',
    targetSection: 'mensagens',
    externalUrl: ADEVIP_LINKS.youtubeUrl,
  },
  {
    id: 'yt-novos-comecos',
    kind: 'mensagem',
    title: 'Primeiros Passos na Fé: Bíblia, Oração e Comunhão',
    reference: 'YouTube ADEVIP · 26 min',
    summary:
      'Guia prático e acolhedor para quem acabou de entregar a vida a Jesus ou deseja retornar aos caminhos de Deus sem julgamentos.',
    tags: ['novo convertido', 'recomeço', 'batismo', 'bíblia', 'discipulado', 'voltar para deus'],
    actionLabel: 'Assistir no YouTube',
    targetChannel: 'youtube_mensagens',
    targetSection: 'mensagens',
    externalUrl: ADEVIP_LINKS.youtubeUrl,
  },
  {
    id: 'culto-domingo-familia',
    kind: 'culto',
    title: 'Domingos na ADEVIP: EBD (09:00) e Culto de domingo (18:00)',
    reference: 'Presencial · Domingos 09:00 e 18:00',
    summary:
      'Venha como você está! Pela manhã temos Escola Bíblica Dominical às 09:00 e à noite o Culto de domingo às 18:00 no Vale do Ipê.',
    tags: ['domingo', 'ebd', 'escola bíblica', 'culto', 'horário', 'visitar', 'vale do ipê'],
    actionLabel: 'Ver horários e localização',
    targetChannel: 'conhecer_igreja',
    targetSection: 'igreja',
  },
  {
    id: 'culto-quarta-ensino',
    kind: 'culto',
    title: 'Quarta do Sobrenatural às Quartas-feiras (19:00)',
    reference: 'Presencial · Quartas 19:00',
    summary:
      'Encontro semanal às 19:00 dedicado à oração, ensino da Palavra e edificação espiritual da igreja.',
    tags: ['quarta', 'sobrenatural', 'oração', 'ensino', 'palavra', 'culto'],
    actionLabel: 'Ver detalhes do culto',
    targetChannel: 'conhecer_igreja',
    targetSection: 'igreja',
  },
  {
    id: 'atendimento-whatsapp-pastoral',
    kind: 'acolhimento',
    title: 'Conversa confidencial com um pastor ou líder de acolhimento',
    reference: 'Atendimento via WhatsApp',
    summary:
      'Tem dúvidas sobre a Bíblia, batismo, a igreja ou precisa desabafar com alguém de confiança? Fale diretamente com nossa equipe.',
    tags: ['conversar', 'whatsapp', 'dúvidas', 'aconselhamento', 'pastor', 'batismo', 'ajuda'],
    actionLabel: 'Conversar pelo WhatsApp',
    targetChannel: 'whatsapp_equipe',
    targetSection: 'contato',
    externalUrl: ADEVIP_LINKS.whatsappUrl,
  },
];
