/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Catálogo oficial e lista customizada do Ecossistema WazzimaGiygg:
 * Produtos, repositórios GitHub, sites pertencentes, outros sites externos e redes sociais.
 */

export type EcosystemCategoryId = 'produtos' | 'sites_proprios' | 'outros_sites' | 'redes_sociais';

export interface EcosystemItem {
  id: string;
  categoria: EcosystemCategoryId;
  nome: string;
  badge: string;
  descricao: string;
  siteUrl?: string;
  siteDominio?: string;
  repoUrl?: string;
  repoNome?: string;
  redeTipo?: 'GitHub' | 'YouTube' | 'Steam' | 'DeviantArt' | 'VK Video';
  handle?: string;
  internalTabTarget?: 'wikiworldweb' | 'notmediawiki' | 'academico' | 'dossie' | 'bemtevi' | 'tickets' | 'jogos';
  destaque?: boolean;
}

export const WAZZIMAGIYGG_ECOSYSTEM_ITEMS: EcosystemItem[] = [
  // =========================================================================
  // 1. PRODUTOS & REPOSITÓRIOS OFICIAIS DO ECOSSISTEMA
  // =========================================================================
  {
    id: 'prod-wiki-alternative',
    categoria: 'produtos',
    nome: 'Wiki-alternative (WikiZero)',
    badge: 'Produto • Enciclopédia & Extensões',
    descricao:
      'Suíte enciclopédica alternativa de código aberto que originou a arquitetura WikiZero / Wiki-alternative, com editor wikitexto, temas visuais e sistema de extensões.',
    siteUrl: 'https://wikizero.wazzimagiygg.com',
    siteDominio: 'wikizero.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/Wiki-alternative',
    repoNome: 'WazzimaGiygg/Wiki-alternative',
    destaque: true,
  },
  {
    id: 'prod-wikiminimo',
    categoria: 'produtos',
    nome: 'WikiMinimo',
    badge: 'Produto • Edição Minimalista',
    descricao:
      'Versão minimalista e enxuta de plataforma wiki, focada em carregamento instantâneo, leitura limpa e baixo consumo de recursos.',
    siteUrl: 'https://wikiminimo.wazzimagiygg.com',
    siteDominio: 'wikiminimo.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/WikiMinimo',
    repoNome: 'WazzimaGiygg/WikiMinimo',
  },
  {
    id: 'prod-wiki-wazzimagiygg-world',
    categoria: 'produtos',
    nome: 'Wiki WazzimaGiygg World',
    badge: 'Produto • Portal Enciclopédico Mundial',
    descricao:
      'Portal enciclopédico global do projeto WazzimaGiygg voltado à catalogação colaborativa de verbetes, guias e conhecimento livre.',
    siteUrl: 'https://wiki.wazzimagiygg.com/',
    siteDominio: 'wiki.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/Wiki-WazzimaGiygg-World',
    repoNome: 'WazzimaGiygg/Wiki-WazzimaGiygg-World',
    destaque: true,
  },
  {
    id: 'prod-notmediawiki',
    categoria: 'produtos',
    nome: 'NotMediaWiki (Beta)',
    badge: 'Produto • Motor Wiki Parsoid',
    descricao:
      'Motor wiki independente desacoplado do MediaWiki/Wikimedia, com parser AST/Parsoid, infoboxes de usuário, EventStreams e governança ArbCom transparente.',
    siteUrl: 'https://notmediawiki.wazzimagiygg.com',
    siteDominio: 'notmediawiki.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/NotMediaWiki-Beta-',
    repoNome: 'WazzimaGiygg/NotMediaWiki-Beta-',
    internalTabTarget: 'notmediawiki',
    destaque: true,
  },
  {
    id: 'prod-wikimaker',
    categoria: 'produtos',
    nome: 'WazzimaGiygg Wiki Maker',
    badge: 'Produto • Construtor de Wikis',
    descricao:
      'Ferramenta geradora e construtora de wikis personalizadas que permite montar, configurar e estruturar bases de conhecimento dentro do padrão WazzimaGiygg.',
    siteUrl: 'https://wikimaker.wazzimagiygg.com',
    siteDominio: 'wikimaker.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/WazzimaGiygg-Wiki-Maker',
    repoNome: 'WazzimaGiygg/WazzimaGiygg-Wiki-Maker',
  },
  {
    id: 'prod-core',
    categoria: 'produtos',
    nome: 'WazzimaGiygg Core',
    badge: 'Produto Principal • Núcleo Canônico',
    descricao:
      'Plataforma central do ecossistema (este aplicativo): reúne WikiWorldWeb, NotMediaWiki, Bemtevi, Acadêmico, UWG Books, Jogos Online, Dossiê e conformidade LGPD/Marco Civil.',
    siteUrl: 'https://core.wazzimagiygg.com',
    siteDominio: 'core.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/WazzimaGiygg-core',
    repoNome: 'WazzimaGiygg/WazzimaGiygg-core',
    internalTabTarget: 'wikiworldweb',
    destaque: true,
  },
  {
    id: 'prod-wazzimagiygg-portal',
    categoria: 'produtos',
    nome: 'WazzimaGiygg (Portal Matriz)',
    badge: 'Produto • Domínio Principal',
    descricao:
      'Portal institucional matriz da marca WazzimaGiygg, reunindo avisos legais, arquivos investigativos, doações e direcionamento para os subdomínios oficiais.',
    siteUrl: 'https://wazzimagiygg.com',
    siteDominio: 'wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/wazzimagiygg',
    repoNome: 'WazzimaGiygg/wazzimagiygg',
    destaque: true,
  },
  {
    id: 'prod-jornal',
    categoria: 'produtos',
    nome: 'Jornal WazzimaGiygg',
    badge: 'Produto • Jornalismo Independente',
    descricao:
      'Veículo jornalístico e informativo independente voltado a notícias gerais, matérias de ensaio, análises de tecnologia, geopolítica e direitos digitais.',
    siteUrl: 'https://jornal.wazzimagiygg.com',
    siteDominio: 'jornal.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/Jornal-WazzimaGiygg',
    repoNome: 'WazzimaGiygg/Jornal-WazzimaGiygg',
    internalTabTarget: 'wikiworldweb',
  },
  {
    id: 'prod-cientifico',
    categoria: 'produtos',
    nome: 'Portal Científico WazzimaGiygg (Acadêmico)',
    badge: 'Produto • Portal Científico & Acadêmico',
    descricao:
      'Portal científico e repositório acadêmico de acesso aberto do ecossistema WazzimaGiygg, voltado à publicação e pesquisa de artigos científicos, revisões bibliográficas, monografias, dissertações e teses, com ferramentas automatizadas de citação.',
    siteUrl: 'https://cientifico.wazzimagiygg.com',
    siteDominio: 'cientifico.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg',
    repoNome: 'github.com/WazzimaGiygg',
    internalTabTarget: 'academico',
    destaque: true,
  },

  // =========================================================================
  // 2. SITES PERTENCENTES AO ECOSSISTEMA WAZZIMAGIYGG
  // =========================================================================
  {
    id: 'site-core',
    categoria: 'sites_proprios',
    nome: 'core.wazzimagiygg.com',
    badge: 'Site Canônico Principal',
    descricao: 'Hub unificado WazzimaGiygg Core (fonte primária prioritária em motores de busca).',
    siteUrl: 'https://core.wazzimagiygg.com',
    siteDominio: 'core.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/WazzimaGiygg-core',
    repoNome: 'WazzimaGiygg/WazzimaGiygg-core',
    internalTabTarget: 'wikiworldweb',
    destaque: true,
  },
  {
    id: 'site-raiz',
    categoria: 'sites_proprios',
    nome: 'wazzimagiygg.com',
    badge: 'Domínio Matriz',
    descricao: 'Site raiz do projeto WazzimaGiygg, dossiês em PDF e rotas oficiais.',
    siteUrl: 'https://wazzimagiygg.com',
    siteDominio: 'wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/wazzimagiygg',
    repoNome: 'WazzimaGiygg/wazzimagiygg',
  },
  {
    id: 'site-wikizero',
    categoria: 'sites_proprios',
    nome: 'wikizero.wazzimagiygg.com',
    badge: 'Subdomínio WikiZero',
    descricao: 'Instância web do produto Wiki-alternative / WikiZero.',
    siteUrl: 'https://wikizero.wazzimagiygg.com',
    siteDominio: 'wikizero.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/Wiki-alternative',
    repoNome: 'WazzimaGiygg/Wiki-alternative',
  },
  {
    id: 'site-wikiminimo',
    categoria: 'sites_proprios',
    nome: 'wikiminimo.wazzimagiygg.com',
    badge: 'Subdomínio Minimalista',
    descricao: 'Instância web do produto WikiMinimo.',
    siteUrl: 'https://wikiminimo.wazzimagiygg.com',
    siteDominio: 'wikiminimo.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/WikiMinimo',
    repoNome: 'WazzimaGiygg/WikiMinimo',
  },
  {
    id: 'site-wikiwazzimagiygg',
    categoria: 'sites_proprios',
    nome: 'wiki.wazzimagiygg.com',
    badge: 'Subdomínio Wiki Oficial',
    descricao: 'Portal oficial da Wiki WazzimaGiygg World.',
    siteUrl: 'https://wiki.wazzimagiygg.com/',
    siteDominio: 'wiki.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/Wiki-WazzimaGiygg-World',
    repoNome: 'WazzimaGiygg/Wiki-WazzimaGiygg-World',
  },
  {
    id: 'site-notmediawiki',
    categoria: 'sites_proprios',
    nome: 'notmediawiki.wazzimagiygg.com',
    badge: 'Subdomínio NotMediaWiki',
    descricao: 'Portal dedicado do motor enciclopédico NotMediaWiki (Beta).',
    siteUrl: 'https://notmediawiki.wazzimagiygg.com',
    siteDominio: 'notmediawiki.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/NotMediaWiki-Beta-',
    repoNome: 'WazzimaGiygg/NotMediaWiki-Beta-',
    internalTabTarget: 'notmediawiki',
  },
  {
    id: 'site-wikimaker',
    categoria: 'sites_proprios',
    nome: 'wikimaker.wazzimagiygg.com',
    badge: 'Subdomínio Wiki Maker',
    descricao: 'Plataforma web do WazzimaGiygg Wiki Maker.',
    siteUrl: 'https://wikimaker.wazzimagiygg.com',
    siteDominio: 'wikimaker.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/WazzimaGiygg-Wiki-Maker',
    repoNome: 'WazzimaGiygg/WazzimaGiygg-Wiki-Maker',
  },
  {
    id: 'site-jornal',
    categoria: 'sites_proprios',
    nome: 'jornal.wazzimagiygg.com',
    badge: 'Subdomínio Jornalístico',
    descricao: 'Edição online do Jornal WazzimaGiygg.',
    siteUrl: 'https://jornal.wazzimagiygg.com',
    siteDominio: 'jornal.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg/Jornal-WazzimaGiygg',
    repoNome: 'WazzimaGiygg/Jornal-WazzimaGiygg',
  },
  {
    id: 'site-cientifico',
    categoria: 'sites_proprios',
    nome: 'cientifico.wazzimagiygg.com',
    badge: 'Subdomínio Portal Científico',
    descricao:
      'Portal científico oficial (Acadêmico WazzimaGiygg): biblioteca aberta de artigos científicos, monografias, dissertações, teses e preprints.',
    siteUrl: 'https://cientifico.wazzimagiygg.com',
    siteDominio: 'cientifico.wazzimagiygg.com',
    repoUrl: 'https://github.com/WazzimaGiygg',
    repoNome: 'github.com/WazzimaGiygg',
    internalTabTarget: 'academico',
    destaque: true,
  },
  {
    id: 'site-bemtevi',
    categoria: 'sites_proprios',
    nome: 'bemtevi.wazzimagiygg.com',
    badge: 'Subdomínio Rede Social',
    descricao: 'Rede social independente Bem-Te-Vi do ecossistema WazzimaGiygg.',
    siteUrl: 'https://bemtevi.wazzimagiygg.com',
    siteDominio: 'bemtevi.wazzimagiygg.com',
    internalTabTarget: 'bemtevi',
  },
  {
    id: 'site-support',
    categoria: 'sites_proprios',
    nome: 'support.wazzimagiygg.com',
    badge: 'Subdomínio Ouvidoria & DPO',
    descricao: 'Central de suporte, tickets e solicitações LGPD (Art. 18).',
    siteUrl: 'https://support.wazzimagiygg.com',
    siteDominio: 'support.wazzimagiygg.com',
    internalTabTarget: 'tickets',
  },
  {
    id: 'site-averdade',
    categoria: 'sites_proprios',
    nome: 'wazzimagiygg.com/averdade/',
    badge: 'Dossiê Oficial',
    descricao: 'Seção documental com denúncias contra Chronus, doxxing e abusos na Wikipédia.',
    siteUrl: 'https://wazzimagiygg.com/averdade/',
    siteDominio: 'wazzimagiygg.com/averdade/',
    internalTabTarget: 'dossie',
  },

  // =========================================================================
  // 3. OUTROS SITES & PROJETOS ASSOCIADOS
  // =========================================================================
  {
    id: 'ext-wikimetrosp',
    categoria: 'outros_sites',
    nome: 'WikiMetrô SP (Miraheze)',
    badge: 'Outro Site • Projeto Temático',
    descricao:
      'Enciclopédia colaborativa externa dedicada às estações, linhas, infraestrutura e história do Metrô de São Paulo, mantida na plataforma Miraheze.',
    siteUrl: 'https://wikimetrosp.miraheze.org',
    siteDominio: 'wikimetrosp.miraheze.org',
    destaque: true,
  },
  {
    id: 'ext-wikidot-dossie',
    categoria: 'outros_sites',
    nome: 'WazzimaGiygg Wikidot (Relacionados à Wikipédia)',
    badge: 'Outro Site • Arquivo Forense',
    descricao:
      'Repositório documental auxiliar no Wikidot com registros históricos e anexos sobre irregularidades administrativas na Wikipédia lusófona.',
    siteUrl: 'https://wazzimagiygg.wikidot.com/relacionados-a-wikipedia',
    siteDominio: 'wazzimagiygg.wikidot.com/relacionados-a-wikipedia',
    internalTabTarget: 'dossie',
  },

  // =========================================================================
  // 4. REDES SOCIAIS, CANAIS E PERFIS OFICIAIS
  // =========================================================================
  {
    id: 'social-github',
    categoria: 'redes_sociais',
    nome: 'GitHub (@WazzimaGiygg)',
    badge: 'Código-Fonte & Repositórios',
    descricao: 'Perfil oficial no GitHub contendo todos os repositórios abertos do ecossistema WazzimaGiygg.',
    siteUrl: 'https://github.com/WazzimaGiygg',
    siteDominio: 'github.com/WazzimaGiygg',
    redeTipo: 'GitHub',
    handle: '@WazzimaGiygg',
    destaque: true,
  },
  {
    id: 'social-youtube-main',
    categoria: 'redes_sociais',
    nome: 'YouTube (@wazzimagiygg)',
    badge: 'Canal Principal de Vídeo',
    descricao: 'Canal oficial de WazzimaGiygg no YouTube com vídeos, comunicados e conteúdos do projeto.',
    siteUrl: 'https://www.youtube.com/@wazzimagiygg',
    siteDominio: 'youtube.com/@wazzimagiygg',
    redeTipo: 'YouTube',
    handle: '@wazzimagiygg',
    destaque: true,
  },
  {
    id: 'social-youtube-inevitablekube',
    categoria: 'redes_sociais',
    nome: 'YouTube (@inevitablekube)',
    badge: 'Canal Associado / Multimídia',
    descricao: 'Canal @inevitablekube no YouTube integrado à presença digital de WazzimaGiygg.',
    siteUrl: 'https://www.youtube.com/@inevitablekube',
    siteDominio: 'youtube.com/@inevitablekube',
    redeTipo: 'YouTube',
    handle: '@inevitablekube',
  },
  {
    id: 'social-steam',
    categoria: 'redes_sociais',
    nome: 'Steam (id/wazzimagiygg)',
    badge: 'Comunidade Gamer',
    descricao: 'Perfil oficial na comunidade Steam para jogos, interações e catálogo gamer.',
    siteUrl: 'https://steamcommunity.com/id/wazzimagiygg',
    siteDominio: 'steamcommunity.com/id/wazzimagiygg',
    redeTipo: 'Steam',
    handle: 'wazzimagiygg',
  },
  {
    id: 'social-deviantart',
    categoria: 'redes_sociais',
    nome: 'DeviantArt (wazzimagiygg1989)',
    badge: 'Galeria de Artes & Design',
    descricao: 'Galeria oficial no DeviantArt com ilustrações, artes conceituais e acervo visual.',
    siteUrl: 'https://www.deviantart.com/wazzimagiygg1989/gallery',
    siteDominio: 'deviantart.com/wazzimagiygg1989/gallery',
    redeTipo: 'DeviantArt',
    handle: 'wazzimagiygg1989',
  },
  {
    id: 'social-vkvideo',
    categoria: 'redes_sociais',
    nome: 'VK Video (WazzimaGiygg)',
    badge: 'Plataforma de Vídeo Alternativa',
    descricao: 'Publicação e acervo de vídeo hospedado na plataforma VK Video.',
    siteUrl: 'https://m.vkvideo.ru/video550956912_456239020',
    siteDominio: 'm.vkvideo.ru/video550956912_456239020',
    redeTipo: 'VK Video',
    handle: 'video550956912_456239020',
  },
];
