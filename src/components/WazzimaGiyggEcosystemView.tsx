/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Aba e Lista Customizada do Ecossistema WazzimaGiygg:
 * Identifica produtos + repositórios GitHub, sites pertencentes ao ecossistema,
 * outros sites associados e redes sociais oficiais.
 */

import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Compass,
  Copy,
  ExternalLink,
  Gamepad2,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List as ListIcon,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Train,
  Video,
  X,
} from 'lucide-react';
import {
  EcosystemCategoryId,
  EcosystemItem,
  WAZZIMAGIYGG_ECOSYSTEM_ITEMS,
} from '../data/wazzimagiyggEcosystem';
import type { PortalTabId } from '../hooks/useUidNavigation';

interface WazzimaGiyggEcosystemViewProps {
  embedded?: boolean;
  onNavigateTab?: (tab: PortalTabId) => void;
  showToast?: (msg: string, isError?: boolean) => void;
}

type CategoryFilter = 'todos' | EcosystemCategoryId;

const CATEGORY_META: Record<
  EcosystemCategoryId,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    accentClass: string;
    badgeBgClass: string;
  }
> = {
  produtos: {
    label: 'Produtos & Repositórios',
    shortLabel: 'Produtos',
    subtitle: 'Softwares, wikis e portais com código-fonte oficial vinculado no GitHub',
    accentClass: 'border-amber-600 dark:border-amber-500',
    badgeBgClass: 'bg-amber-100 text-amber-950 border-amber-500 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700',
  },
  sites_proprios: {
    label: 'Sites do Ecossistema',
    shortLabel: 'Sites Próprios',
    subtitle: 'Domínios e subdomínios oficiais pertencentes à rede WazzimaGiygg',
    accentClass: 'border-blue-700 dark:border-blue-500',
    badgeBgClass: 'bg-blue-100 text-blue-950 border-blue-500 dark:bg-blue-950/70 dark:text-blue-200 dark:border-blue-700',
  },
  outros_sites: {
    label: 'Outros Sites Associados',
    shortLabel: 'Outros Sites',
    subtitle: 'Projetos externos e repositórios hospedados em plataformas parceiras',
    accentClass: 'border-emerald-700 dark:border-emerald-500',
    badgeBgClass: 'bg-emerald-100 text-emerald-950 border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700',
  },
  redes_sociais: {
    label: 'Redes Sociais & Canais',
    shortLabel: 'Redes Sociais',
    subtitle: 'Perfis oficiais de código, vídeo, jogos e galeria de artes',
    accentClass: 'border-purple-700 dark:border-purple-500',
    badgeBgClass: 'bg-purple-100 text-purple-950 border-purple-500 dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-700',
  },
};

const CATEGORY_ORDER: EcosystemCategoryId[] = [
  'produtos',
  'sites_proprios',
  'outros_sites',
  'redes_sociais',
];

function renderItemIcon(item: EcosystemItem) {
  if (item.categoria === 'produtos') {
    if (item.internalTabTarget === 'academico') {
      return <GraduationCap className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />;
    }
    return <Layers className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />;
  }
  if (item.categoria === 'sites_proprios') {
    if (item.internalTabTarget === 'academico') {
      return <GraduationCap className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />;
    }
    return <Globe className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />;
  }
  if (item.categoria === 'outros_sites') {
    if (item.id === 'ext-wikimetrosp') {
      return <Train className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />;
    }
    return <Compass className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />;
  }
  switch (item.redeTipo) {
    case 'GitHub':
      return <Code2 className="w-4 h-4 text-purple-700 dark:text-purple-300 shrink-0" />;
    case 'YouTube':
    case 'VK Video':
      return <Video className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />;
    case 'Steam':
      return <Gamepad2 className="w-4 h-4 text-sky-700 dark:text-sky-300 shrink-0" />;
    case 'DeviantArt':
      return <ImageIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />;
    default:
      return <Share2 className="w-4 h-4 text-purple-700 dark:text-purple-300 shrink-0" />;
  }
}

export default function WazzimaGiyggEcosystemView({
  embedded = false,
  onNavigateTab,
  showToast,
}: WazzimaGiyggEcosystemViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<'list' | 'grid'>('list');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      todos: WAZZIMAGIYGG_ECOSYSTEM_ITEMS.length,
      produtos: WAZZIMAGIYGG_ECOSYSTEM_ITEMS.filter((i) => i.categoria === 'produtos').length,
      sites_proprios: WAZZIMAGIYGG_ECOSYSTEM_ITEMS.filter((i) => i.categoria === 'sites_proprios').length,
      outros_sites: WAZZIMAGIYGG_ECOSYSTEM_ITEMS.filter((i) => i.categoria === 'outros_sites').length,
      redes_sociais: WAZZIMAGIYGG_ECOSYSTEM_ITEMS.filter((i) => i.categoria === 'redes_sociais').length,
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WAZZIMAGIYGG_ECOSYSTEM_ITEMS.filter((item) => {
      if (selectedCategory !== 'todos' && item.categoria !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.nome.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.descricao.toLowerCase().includes(q) ||
        (item.siteDominio || '').toLowerCase().includes(q) ||
        (item.siteUrl || '').toLowerCase().includes(q) ||
        (item.repoNome || '').toLowerCase().includes(q) ||
        (item.repoUrl || '').toLowerCase().includes(q) ||
        (item.handle || '').toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const groupedSections = useMemo(() => {
    const categoriesToShow =
      selectedCategory === 'todos' ? CATEGORY_ORDER : [selectedCategory];
    return categoriesToShow
      .map((catId) => ({
        catId,
        meta: CATEGORY_META[catId],
        items: filteredItems.filter((item) => item.categoria === catId),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [filteredItems, selectedCategory]);

  const handleCopyUrl = (id: string, url: string, label: string) => {
    try {
      navigator.clipboard.writeText(url);
      setCopiedId(id);
      showToast?.(`Link de "${label}" copiado para a área de transferência!`);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      showToast?.('Não foi possível copiar o link.', true);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Cabeçalho Institucional da Aba do Ecossistema (ocultado quando embutido) */}
      {!embedded && (
        <section className="bg-[#FAF9F5] dark:bg-[#1A1A18] border-2 border-[#141414] dark:border-[#3E3D38] p-6 sm:p-8 shadow-[6px_6px_0px_0px_rgba(20,20,20,1)] dark:shadow-[6px_6px_0px_0px_rgba(245,158,11,0.25)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#141414] dark:bg-amber-500 text-amber-300 dark:text-stone-950 font-mono font-bold text-[10px] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  Identificação Oficial do Ecossistema
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-700/50 font-mono font-bold text-[10px] uppercase">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Código Aberto &amp; Informação Alternativa
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-editorial font-bold text-[#141414] dark:text-stone-100 leading-tight">
                Ecossistema WazzimaGiygg — Produtos, Sites, Repositórios &amp; Redes Sociais
              </h2>

              <p className="text-sm font-serif text-stone-700 dark:text-stone-300 leading-relaxed">
                Diretório completo e lista customizada com a identificação de todos os{' '}
                <strong>produtos</strong>, <strong>repositórios GitHub</strong>,{' '}
                <strong>sites pertencentes ao ecossistema WazzimaGiygg</strong>,{' '}
                <strong>outros projetos externos associados</strong> e{' '}
                <strong>redes sociais oficiais</strong>.
              </p>
            </div>

            {/* Resumo Numérico do Ecossistema */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0 font-mono">
              <div className="p-3 bg-white dark:bg-[#242320] border-2 border-[#141414] dark:border-[#3E3D38] shadow-[3px_3px_0px_0px_rgba(20,20,20,1)]">
                <div className="text-xl font-bold text-amber-700 dark:text-amber-400">{counts.produtos}</div>
                <div className="text-[10px] uppercase font-bold text-stone-600 dark:text-stone-400">Produtos &amp; Repos</div>
              </div>
              <div className="p-3 bg-white dark:bg-[#242320] border-2 border-[#141414] dark:border-[#3E3D38] shadow-[3px_3px_0px_0px_rgba(20,20,20,1)]">
                <div className="text-xl font-bold text-blue-700 dark:text-blue-400">{counts.sites_proprios}</div>
                <div className="text-[10px] uppercase font-bold text-stone-600 dark:text-stone-400">Sites Próprios</div>
              </div>
              <div className="p-3 bg-white dark:bg-[#242320] border-2 border-[#141414] dark:border-[#3E3D38] shadow-[3px_3px_0px_0px_rgba(20,20,20,1)]">
                <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400">{counts.outros_sites}</div>
                <div className="text-[10px] uppercase font-bold text-stone-600 dark:text-stone-400">Outros Sites</div>
              </div>
              <div className="p-3 bg-white dark:bg-[#242320] border-2 border-[#141414] dark:border-[#3E3D38] shadow-[3px_3px_0px_0px_rgba(20,20,20,1)]">
                <div className="text-xl font-bold text-purple-700 dark:text-purple-400">{counts.redes_sociais}</div>
                <div className="text-[10px] uppercase font-bold text-stone-600 dark:text-stone-400">Redes Sociais</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Barra de Controle Customizada: Filtros por Categoria, Busca & Alternador Lista/Grade */}
      <section className="bg-white dark:bg-[#1A1A18] border-2 border-[#141414] dark:border-[#3E3D38] p-4 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Filtro por Categoria */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {(
              [
                { id: 'todos', label: `Tudo (${counts.todos})` },
                { id: 'produtos', label: `Produtos & Repos (${counts.produtos})` },
                { id: 'sites_proprios', label: `Sites Pertencentes (${counts.sites_proprios})` },
                { id: 'outros_sites', label: `Outros Sites (${counts.outros_sites})` },
                { id: 'redes_sociais', label: `Redes Sociais (${counts.redes_sociais})` },
              ] as Array<{ id: CategoryFilter; label: string }>
            ).map((btn) => {
              const active = selectedCategory === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSelectedCategory(btn.id)}
                  className={`px-3 py-1.5 font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#141414] dark:bg-stone-100 text-amber-300 dark:text-stone-950 border-[#141414] dark:border-stone-100 shadow-[2px_2px_0px_0px_rgba(217,119,6,0.9)]'
                      : 'bg-[#F8F7F4] dark:bg-[#242320] text-stone-800 dark:text-stone-200 border-stone-300 dark:border-[#3E3D38] hover:border-[#141414] dark:hover:border-stone-400'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Busca + Alternador de Visualização */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar produto, site, repo ou rede..."
                aria-label="Filtrar itens do ecossistema WazzimaGiygg"
                className="w-full pl-8 pr-7 py-1.5 text-xs font-mono bg-[#F8F7F4] dark:bg-[#121210] text-[#141414] dark:text-stone-100 border border-[#141414] dark:border-[#3E3D38] focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  title="Limpar filtro"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="inline-flex border border-[#141414] dark:border-[#3E3D38] bg-[#F8F7F4] dark:bg-[#242320]"
              role="group"
              aria-label="Modo de exibição da lista customizada"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                className={`p-1.5 cursor-pointer transition-colors ${
                  layoutMode === 'list'
                    ? 'bg-[#141414] dark:bg-stone-100 text-amber-300 dark:text-stone-950'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800'
                }`}
                title="Exibição em Lista Customizada"
              >
                <ListIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                className={`p-1.5 cursor-pointer transition-colors ${
                  layoutMode === 'grid'
                    ? 'bg-[#141414] dark:bg-stone-100 text-amber-300 dark:text-stone-950'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800'
                }`}
                title="Exibição em Cartões"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Seções Agrupadas da Lista Customizada */}
      {groupedSections.length === 0 ? (
        <div className="bg-white dark:bg-[#1A1A18] border-2 border-[#141414] dark:border-[#3E3D38] p-10 text-center font-mono text-xs text-stone-600 dark:text-stone-400">
          Nenhum item do ecossistema corresponde ao filtro "{searchQuery}".
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map(({ catId, meta, items }) => (
            <section key={catId} className="space-y-3">
              {/* Título do Bloco */}
              <div className={`border-b-2 ${meta.accentClass} pb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-2`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 border ${meta.badgeBgClass}`}>
                      {meta.shortLabel} • {items.length}
                    </span>
                    <h3 className="text-xl font-editorial font-bold text-[#141414] dark:text-stone-100">
                      {meta.label}
                    </h3>
                  </div>
                  <p className="text-xs font-mono text-stone-600 dark:text-stone-400 mt-0.5">
                    {meta.subtitle}
                  </p>
                </div>
              </div>

              {/* Lista Customizada ou Grade */}
              {layoutMode === 'list' ? (
                <ul className="divide-y-2 divide-stone-200 dark:divide-[#2E2D28] bg-white dark:bg-[#1A1A18] border-2 border-[#141414] dark:border-[#3E3D38] shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                  {items.map((item, idx) => {
                    const primaryHref = item.siteUrl || item.repoUrl || '#';
                    return (
                      <li
                        key={item.id}
                        className="p-4 sm:px-5 hover:bg-[#FAF9F5] dark:hover:bg-[#22211D] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-stone-400 dark:text-stone-500">
                              #{String(idx + 1).padStart(2, '0')}
                            </span>
                            {renderItemIcon(item)}
                            <span className="font-editorial font-bold text-base sm:text-lg text-[#141414] dark:text-stone-100">
                              {item.nome}
                            </span>
                            <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 border ${meta.badgeBgClass}`}>
                              {item.badge}
                            </span>
                            {item.handle && (
                              <span className="text-[10px] font-mono bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 px-2 py-0.5 border border-stone-300 dark:border-stone-700">
                                {item.handle}
                              </span>
                            )}
                          </div>

                          <p className="text-xs font-serif text-stone-700 dark:text-stone-300 leading-relaxed max-w-3xl">
                            {item.descricao}
                          </p>

                          {/* Identificação direta de Domínio e Repositório */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 font-mono text-[11px]">
                            {item.siteUrl && (
                              <a
                                href={item.siteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-800 dark:text-blue-300 hover:underline font-bold break-all"
                              >
                                <Globe className="w-3 h-3 shrink-0" />
                                <span>{item.siteDominio || item.siteUrl}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                              </a>
                            )}

                            {item.repoUrl && (
                              <a
                                href={item.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-stone-800 dark:text-amber-300 hover:underline font-bold break-all"
                              >
                                <Code2 className="w-3 h-3 shrink-0" />
                                <span>{item.repoNome || item.repoUrl}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Ações Rápidas da Lista Customizada */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0 font-mono text-[11px]">
                          {item.internalTabTarget && onNavigateTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab(item.internalTabTarget!)}
                              className="px-2.5 py-1.5 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/70 text-amber-950 dark:text-amber-200 border border-amber-700 font-bold uppercase cursor-pointer transition-colors"
                            >
                              Abrir no Portal
                            </button>
                          )}

                          {item.siteUrl && (
                            <a
                              href={item.siteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 bg-[#141414] dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-950 font-bold uppercase inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span>Acessar</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}

                          {item.repoUrl && (
                            <a
                              href={item.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 bg-stone-100 dark:bg-[#242320] hover:bg-stone-200 dark:hover:bg-[#32302B] text-stone-900 dark:text-stone-100 border border-[#141414] dark:border-[#3E3D38] font-bold uppercase inline-flex items-center gap-1 transition-colors"
                            >
                              <Code2 className="w-3 h-3" />
                              <span>GitHub</span>
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopyUrl(item.id, primaryHref, item.nome)}
                            className="p-1.5 bg-stone-100 dark:bg-[#242320] hover:bg-stone-200 dark:hover:bg-[#32302B] text-stone-700 dark:text-stone-300 border border-stone-400 dark:border-[#3E3D38] cursor-pointer"
                            title={`Copiar endereço oficial (${primaryHref})`}
                            aria-label={`Copiar endereço de ${item.nome}`}
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((item) => {
                    const primaryHref = item.siteUrl || item.repoUrl || '#';
                    return (
                      <article
                        key={item.id}
                        className="bg-white dark:bg-[#1A1A18] border-2 border-[#141414] dark:border-[#3E3D38] p-4 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 border ${meta.badgeBgClass}`}>
                              {item.badge}
                            </span>
                            {renderItemIcon(item)}
                          </div>

                          <h4 className="font-editorial font-bold text-lg text-[#141414] dark:text-stone-100 leading-snug">
                            {item.nome}
                          </h4>

                          <p className="text-xs font-serif text-stone-700 dark:text-stone-300 leading-relaxed">
                            {item.descricao}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-stone-200 dark:border-[#2E2D28] space-y-2 font-mono text-[11px]">
                          {item.siteUrl && (
                            <a
                              href={item.siteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#F8F7F4] dark:bg-[#242320] border border-stone-300 dark:border-[#3E3D38] hover:border-[#141414] text-blue-800 dark:text-blue-300 font-bold"
                            >
                              <span className="truncate">{item.siteDominio || item.siteUrl}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}

                          {item.repoUrl && (
                            <a
                              href={item.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#F8F7F4] dark:bg-[#242320] border border-stone-300 dark:border-[#3E3D38] hover:border-[#141414] text-stone-800 dark:text-amber-300 font-bold"
                            >
                              <span className="truncate">{item.repoNome || item.repoUrl}</span>
                              <Code2 className="w-3 h-3 shrink-0" />
                            </a>
                          )}

                          <div className="flex items-center gap-2 pt-1">
                            {item.internalTabTarget && onNavigateTab && (
                              <button
                                type="button"
                                onClick={() => onNavigateTab(item.internalTabTarget!)}
                                className="flex-1 px-2 py-1.5 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 text-amber-950 dark:text-amber-200 border border-amber-700 font-bold uppercase cursor-pointer text-[10px]"
                              >
                                Abrir Aqui
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(item.id, primaryHref, item.nome)}
                              className="px-2.5 py-1.5 bg-stone-100 dark:bg-[#242320] hover:bg-stone-200 text-stone-800 dark:text-stone-200 border border-stone-400 dark:border-[#3E3D38] font-bold uppercase cursor-pointer inline-flex items-center gap-1 text-[10px]"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedId === item.id ? 'Copiado' : 'Copiar URL'}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
