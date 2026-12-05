/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  User,
  Lock,
  Bell,
  Sliders,
  Eye,
  Shield,
  VolumeX,
  Ban,
  Download,
  RotateCcw,
  Plus,
  X,
  Edit3,
  Globe,
  CheckCircle,
  MessageSquare,
  Sparkles,
  LogIn
} from 'lucide-react';
import {
  BemteviUser,
  BemteviUserSettings,
  BemteviPost,
  BemteviCommunity,
  DEFAULT_BEMTEVI_SETTINGS
} from '../../data/bemteviData';

interface BemteviSettingsViewProps {
  currentUserProfile: BemteviUser;
  usersList: BemteviUser[];
  posts: BemteviPost[];
  savedPosts: BemteviPost[];
  communities: BemteviCommunity[];
  settings: BemteviUserSettings;
  isAuthenticated: boolean;
  onUpdateSettings: (next: BemteviUserSettings) => Promise<void> | void;
  onOpenEditProfile: () => void;
  onRequestLogin?: () => void;
  onOpenLgpdModal?: () => void;
  showToast: (msg: string, isError?: boolean) => void;
}

type SettingsSection = 'account' | 'privacy' | 'feed' | 'notifications' | 'accessibility' | 'data';

export default function BemteviSettingsView({
  currentUserProfile,
  usersList,
  posts,
  savedPosts,
  communities,
  settings,
  isAuthenticated,
  onUpdateSettings,
  onOpenEditProfile,
  onRequestLogin,
  onOpenLgpdModal,
  showToast
}: BemteviSettingsViewProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>('account');
  const [newMutedWord, setNewMutedWord] = useState('');

  const isLight = settings.themeMode === 'light';
  const cardCls = isLight
    ? 'bg-white border-stone-200 text-stone-900'
    : settings.themeMode === 'oled'
    ? 'bg-black border-stone-800 text-stone-100'
    : 'bg-[#16161B] border-stone-800 text-stone-100';
  const subCardCls = isLight
    ? 'bg-stone-50 border-stone-200 text-stone-800'
    : 'bg-stone-900/60 border-stone-800 text-stone-200';
  const mutedCls = isLight ? 'text-stone-600' : 'text-stone-400';
  const borderCls = isLight ? 'border-stone-200' : 'border-stone-800';
  const inputCls = isLight
    ? 'bg-white border-stone-300 text-stone-900 placeholder-stone-400'
    : 'bg-stone-900 border-stone-700 text-white placeholder-stone-500';

  const sections: Array<{ id: SettingsSection; label: string; icon: React.ComponentType<any> }> = [
    { id: 'account', label: 'Conta e Perfil', icon: User },
    { id: 'privacy', label: 'Privacidade e Segurança', icon: Lock },
    { id: 'feed', label: 'Feed e Conteúdo', icon: Sliders },
    { id: 'notifications', label: 'Notificações', icon: Bell },
    { id: 'accessibility', label: 'Exibição e Acessibilidade', icon: Eye },
    { id: 'data', label: 'Seus Dados e LGPD', icon: Shield }
  ];

  const updateField = <K extends keyof BemteviUserSettings>(key: K, value: BemteviUserSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  const updateNotification = (key: keyof BemteviUserSettings['notifications'], value: boolean) => {
    onUpdateSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        [key]: value
      }
    });
  };

  const handleAddMutedWord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMutedWord.trim().toLowerCase();
    if (!cleaned || cleaned.length < 2) {
      showToast('Digite pelo menos 2 caracteres para silenciar um termo.', true);
      return;
    }
    if (settings.mutedWords.includes(cleaned)) {
      showToast('Este termo já está na sua lista de palavras silenciadas.', true);
      return;
    }
    updateField('mutedWords', [...settings.mutedWords, cleaned]);
    setNewMutedWord('');
    showToast(`Termo "${cleaned}" silenciado do seu feed.`);
  };

  const handleRemoveMutedWord = (word: string) => {
    updateField(
      'mutedWords',
      settings.mutedWords.filter((w) => w !== word)
    );
    showToast(`Termo "${word}" removido.`);
  };

  const handleUnblockUser = (uid: string) => {
    updateField(
      'blockedUserIds',
      settings.blockedUserIds.filter((id) => id !== uid)
    );
    showToast('Conta desbloqueada.');
  };

  const handleUnmuteUser = (uid: string) => {
    updateField(
      'mutedUserIds',
      settings.mutedUserIds.filter((id) => id !== uid)
    );
    showToast('Conta reativada no feed.');
  };

  const handleExportAccountData = () => {
    const myPosts = posts.filter((p) => p.authorId === currentUserProfile.uid);
    const myCommunities = communities.filter((c) => c.members.includes(currentUserProfile.uid));
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      platform: 'Bem-Te-Vi / WazzimaGiygg',
      profile: currentUserProfile,
      settings,
      stats: {
        postsCount: myPosts.length,
        savedCount: savedPosts.length,
        followingCount: currentUserProfile.following.length,
        communitiesCount: myCommunities.length
      },
      posts: myPosts,
      savedPostIds: savedPosts.map((p) => p.id),
      communities: myCommunities.map((c) => ({ id: c.id, name: c.name, category: c.category }))
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bemtevi-dados-${currentUserProfile.handle.replace('@', '') || 'conta'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Seus dados foram exportados em JSON (LGPD Art. 18).');
  };

  const renderToggle = (
    checked: boolean,
    onChange: (next: boolean) => void,
    label: string,
    description?: string
  ) => (
    <div className={`flex items-center justify-between gap-4 py-3 border-b last:border-b-0 ${borderCls}`}>
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {description && <p className={`text-xs mt-0.5 leading-relaxed ${mutedCls}`}>{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-[#667eea]' : isLight ? 'bg-stone-300' : 'bg-stone-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className={`${cardCls} border rounded-2xl p-5 shadow-lg`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-bold flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#667eea]" />
              <span>Configurações da Rede Social</span>
            </h2>
            <p className={`text-xs mt-1 ${mutedCls}`}>
              Gerencie perfil, privacidade de respostas e DMs, filtros de palavras, notificações e aparência do Bem-Te-Vi.
            </p>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => onRequestLogin?.()}
              className="min-h-[40px] bg-[#667eea] hover:bg-[#5a6fd6] text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Entrar para Sincronizar na Nuvem</span>
            </button>
          )}
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-4 mt-4 border-t border-stone-800/30">
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#667eea] text-white shadow'
                    : isLight
                    ? 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: ACCOUNT & PROFILE */}
      {activeSection === 'account' && (
        <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-800/30">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#667eea] to-[#764ba2] flex items-center justify-center text-white font-bold text-xl overflow-hidden shrink-0">
                {currentUserProfile.avatar ? (
                  <img src={currentUserProfile.avatar} alt={currentUserProfile.name} className="w-full h-full object-cover" />
                ) : (
                  currentUserProfile.name.charAt(0)
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-base truncate">{currentUserProfile.name}</h3>
                <p className={`text-xs font-mono truncate ${mutedCls}`}>{currentUserProfile.handle}</p>
                <p className={`text-xs mt-1 truncate ${mutedCls}`}>{currentUserProfile.bio}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  showToast('Faça login com sua conta para editar seu perfil público.', true);
                  onRequestLogin?.();
                  return;
                }
                onOpenEditProfile();
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar Perfil</span>
            </button>
          </div>

          {/* Language Selection */}
          <div className="space-y-2">
            <label className="text-sm font-semibold flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#667eea]" />
              <span>Idioma da Interface</span>
            </label>
            <p className={`text-xs ${mutedCls}`}>Define o idioma dos menus, rótulos e carimbos de data da rede social.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {[
                { id: 'pt-BR', label: 'Português (Brasil)' },
                { id: 'en-US', label: 'English (US)' },
                { id: 'es-ES', label: 'Español' }
              ].map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => {
                    updateField('locale', lang.id as any);
                    showToast(`Idioma alterado para ${lang.label}.`);
                  }}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between cursor-pointer ${
                    settings.locale === lang.id
                      ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                      : `${subCardCls}`
                  }`}
                >
                  <span>{lang.label}</span>
                  {settings.locale === lang.id && <CheckCircle className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          {/* Account Status Summary */}
          <div className={`${subCardCls} border rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs`}>
            <div>
              <span className={`block text-[11px] ${mutedCls}`}>Nível Karma</span>
              <strong className="text-sm">{currentUserProfile.level}</strong>
            </div>
            <div>
              <span className={`block text-[11px] ${mutedCls}`}>Pontos</span>
              <strong className="text-sm text-amber-400">{currentUserProfile.karma}</strong>
            </div>
            <div>
              <span className={`block text-[11px] ${mutedCls}`}>Seguindo</span>
              <strong className="text-sm">{currentUserProfile.following.length}</strong>
            </div>
            <div>
              <span className={`block text-[11px] ${mutedCls}`}>Sincronização</span>
              <strong className="text-sm text-emerald-400">{isAuthenticated ? 'Nuvem Ativa' : 'Visitante Local'}</strong>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: PRIVACY & SAFETY */}
      {activeSection === 'privacy' && (
        <div className="space-y-4">
          <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-2`}>
            <h3 className="font-editorial text-lg font-bold mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#667eea]" />
              <span>Privacidade da Conta e Interações</span>
            </h3>

            {renderToggle(
              settings.isPrivateAccount,
              (val) => updateField('isPrivateAccount', val),
              'Conta Privada (Proteger Publicações)',
              'Quando ativada, exibe selo de conta protegida e restringe interações diretas a quem você segue.'
            )}

            {renderToggle(
              settings.showOnlineStatus,
              (val) => updateField('showOnlineStatus', val),
              'Mostrar Status Online nas Mensagens',
              'Permite que seus contatos vejam quando você está disponível nas Mensagens Diretas.'
            )}

            {renderToggle(
              settings.sendReadReceipts,
              (val) => updateField('sendReadReceipts', val),
              'Confirmar Leitura nas Conversas Diretas',
              'Exibe confirmação de visualização para mensagens recebidas em conversas diretas.'
            )}

            {renderToggle(
              settings.discoverableBySearch,
              (val) => updateField('discoverableBySearch', val),
              'Permitir descoberta na busca e sugestões',
              'Controla se seu perfil aparece nas recomendações de Quem Seguir.'
            )}

            {/* Who can reply */}
            <div className={`py-3 border-b ${borderCls} space-y-2`}>
              <label className="text-sm font-medium flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#667eea]" />
                <span>Padrão de quem pode responder suas postagens</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'everyone', label: 'Todos na rede' },
                  { id: 'following', label: 'Quem você segue' },
                  { id: 'mentioned', label: 'Apenas mencionados (@)' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('replyPolicy', opt.id as any)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                      settings.replyPolicy === opt.id
                        ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                        : subCardCls
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Who can DM */}
            <div className={`py-3 border-b ${borderCls} space-y-2`}>
              <label className="text-sm font-medium">Quem pode enviar Mensagens Diretas (DMs)</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'everyone', label: 'Todos autenticados' },
                  { id: 'following', label: 'Apenas quem eu sigo' },
                  { id: 'nobody', label: 'Ninguém (DMs fechadas)' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('dmPolicy', opt.id as any)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                      settings.dmPolicy === opt.id
                        ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                        : subCardCls
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Who can mention */}
            <div className="py-3 space-y-2">
              <label className="text-sm font-medium">Permitir @menções em publicações</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'everyone', label: 'Qualquer pessoa' },
                  { id: 'following', label: 'Apenas quem sigo' },
                  { id: 'nobody', label: 'Desativar notificações' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('allowMentions', opt.id as any)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                      settings.allowMentions === opt.id
                        ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                        : subCardCls
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Muted Words */}
          <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-3`}>
            <div>
              <h3 className="font-editorial text-base font-bold flex items-center gap-2">
                <VolumeX className="w-4 h-4 text-amber-400" />
                <span>Palavras e #Tags Silenciadas ({settings.mutedWords.length})</span>
              </h3>
              <p className={`text-xs mt-1 ${mutedCls}`}>
                Publicações contendo qualquer um destes termos ou hashtags serão ocultadas automaticamente da sua timeline e busca.
              </p>
            </div>

            <form onSubmit={handleAddMutedWord} className="flex gap-2">
              <input
                type="text"
                value={newMutedWord}
                onChange={(e) => setNewMutedWord(e.target.value)}
                placeholder="Ex: spoiler, #politica, spam..."
                className={`flex-1 border rounded-xl px-3 py-2 text-xs focus:outline-none ${inputCls}`}
              />
              <button
                type="submit"
                className="min-h-[40px] bg-[#667eea] hover:bg-[#5a6fd6] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </form>

            {settings.mutedWords.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {settings.mutedWords.map((word) => (
                  <span
                    key={word}
                    className={`${subCardCls} border rounded-lg px-2.5 py-1 text-xs font-mono flex items-center gap-1.5`}
                  >
                    <span>{word}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMutedWord(word)}
                      className="text-stone-400 hover:text-red-400 cursor-pointer"
                      aria-label={`Remover ${word}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className={`text-xs font-mono ${mutedCls}`}>Nenhuma palavra silenciada no momento.</p>
            )}
          </div>

          {/* Muted & Blocked Users */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-3`}>
              <h4 className="font-bold text-sm flex items-center gap-2">
                <VolumeX className="w-4 h-4 text-amber-400" />
                <span>Contas Silenciadas ({settings.mutedUserIds.length})</span>
              </h4>
              {settings.mutedUserIds.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>Nenhuma conta silenciada.</p>
              ) : (
                <div className="space-y-2">
                  {settings.mutedUserIds.map((uid) => {
                    const u = usersList.find((item) => item.uid === uid);
                    return (
                      <div key={uid} className={`${subCardCls} border rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs`}>
                        <div className="min-w-0">
                          <p className="font-bold truncate">{u?.name || uid}</p>
                          <p className={`text-[11px] font-mono truncate ${mutedCls}`}>{u?.handle || '@usuario'}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUnmuteUser(uid)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-[11px] font-semibold cursor-pointer"
                        >
                          Reativar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-3`}>
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Ban className="w-4 h-4 text-red-400" />
                <span>Contas Bloqueadas ({settings.blockedUserIds.length})</span>
              </h4>
              {settings.blockedUserIds.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>Nenhuma conta bloqueada.</p>
              ) : (
                <div className="space-y-2">
                  {settings.blockedUserIds.map((uid) => {
                    const u = usersList.find((item) => item.uid === uid);
                    return (
                      <div key={uid} className={`${subCardCls} border rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs`}>
                        <div className="min-w-0">
                          <p className="font-bold truncate">{u?.name || uid}</p>
                          <p className={`text-[11px] font-mono truncate ${mutedCls}`}>{u?.handle || '@usuario'}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUnblockUser(uid)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-[11px] font-semibold cursor-pointer"
                        >
                          Desbloquear
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: FEED & CONTENT */}
      {activeSection === 'feed' && (
        <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-4`}>
          <h3 className="font-editorial text-lg font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#667eea]" />
            <span>Preferências do Feed e Conteúdo</span>
          </h3>

          <div className={`py-2 border-b ${borderCls} space-y-2`}>
            <label className="text-sm font-medium">Aba inicial ao abrir o Bem-Te-Vi</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'forYou', label: 'Para Você (Relevância)' },
                { id: 'following', label: 'Seguindo (Cronológico)' },
                { id: 'latest', label: 'Mais Recentes (Geral)' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => updateField('defaultFeedTab', tab.id as any)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    settings.defaultFeedTab === tab.id
                      ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                      : subCardCls
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`py-2 border-b ${borderCls} space-y-2`}>
            <label className="text-sm font-medium">Conteúdo Sensível ou com Spoiler</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'blur', label: 'Ocultar com aviso (clique para ver)' },
                { id: 'show', label: 'Mostrar sempre sem aviso' },
                { id: 'hide', label: 'Ocultar totalmente do feed' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('sensitiveMediaBehavior', opt.id as any)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    settings.sensitiveMediaBehavior === opt.id
                      ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                      : subCardCls
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`py-2 border-b ${borderCls} space-y-2`}>
            <label className="text-sm font-medium">Densidade dos Cards no Feed</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'comfortable', label: 'Confortável (Espaçado)' },
                { id: 'compact', label: 'Compacta (Mais posts na tela)' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('feedDensity', opt.id as any)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    settings.feedDensity === opt.id
                      ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                      : subCardCls
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {renderToggle(
            settings.showRepostsInFeed,
            (val) => updateField('showRepostsInFeed', val),
            'Exibir Reposts e Citações na Timeline',
            'Desative para visualizar apenas postagens originais no seu feed.'
          )}

          {renderToggle(
            settings.showLinkPreviews,
            (val) => updateField('showLinkPreviews', val),
            'Exibir Pré-visualizações de Artigos e Links',
            'Mostra cartões ricos de artigos compartilhados e links externos anexados.'
          )}
        </div>
      )}

      {/* SECTION 4: NOTIFICATIONS */}
      {activeSection === 'notifications' && (
        <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-1`}>
          <h3 className="font-editorial text-lg font-bold mb-2 flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#667eea]" />
            <span>Preferências de Notificações</span>
          </h3>
          <p className={`text-xs pb-3 ${mutedCls}`}>
            Escolha quais alertas aparecem na sua central de notificações do Bem-Te-Vi.
          </p>

          {renderToggle(
            settings.notifications.likes,
            (val) => updateNotification('likes', val),
            'Curtidas nas suas publicações',
            'Notificar quando alguém curtir um post seu.'
          )}
          {renderToggle(
            settings.notifications.comments,
            (val) => updateNotification('comments', val),
            'Comentários e Respostas',
            'Notificar quando houver novas respostas às suas postagens.'
          )}
          {renderToggle(
            settings.notifications.reposts,
            (val) => updateNotification('reposts', val),
            'Reposts e Citações',
            'Notificar quando compartilharem ou citarem um conteúdo seu.'
          )}
          {renderToggle(
            settings.notifications.followers,
            (val) => updateNotification('followers', val),
            'Novos Seguidores',
            'Notificar quando alguém começar a seguir seu perfil.'
          )}
          {renderToggle(
            settings.notifications.mentions,
            (val) => updateNotification('mentions', val),
            'Menções (@usuario)',
            'Notificar quando você for citado em uma publicação.'
          )}
          {renderToggle(
            settings.notifications.directMessages,
            (val) => updateNotification('directMessages', val),
            'Mensagens Diretas (DMs)',
            'Exibir contador de novas mensagens recebidas.'
          )}
          {renderToggle(
            settings.notifications.onlyFromFollowing,
            (val) => updateNotification('onlyFromFollowing', val),
            'Filtro de Qualidade: apenas quem eu sigo',
            'Silencia alertas de contas que você ainda não segue.'
          )}
        </div>
      )}

      {/* SECTION 5: DISPLAY & ACCESSIBILITY */}
      {activeSection === 'accessibility' && (
        <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-4`}>
          <h3 className="font-editorial text-lg font-bold flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#667eea]" />
            <span>Aparência e Acessibilidade</span>
          </h3>

          <div className={`py-2 border-b ${borderCls} space-y-2`}>
            <label className="text-sm font-medium">Tema da Rede Social Bem-Te-Vi</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'dark', label: 'Escuro (Padrão)' },
                { id: 'oled', label: 'Meia-Noite (OLED)' },
                { id: 'light', label: 'Claro Editorial' }
              ].map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => updateField('themeMode', theme.id as any)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    settings.themeMode === theme.id
                      ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                      : subCardCls
                  }`}
                >
                  {theme.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`py-2 border-b ${borderCls} space-y-2`}>
            <label className="text-sm font-medium">Tamanho do Texto das Postagens</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'small', label: 'Compacto' },
                { id: 'medium', label: 'Padrão' },
                { id: 'large', label: 'Grande' }
              ].map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => updateField('fontSize', sz.id as any)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    settings.fontSize === sz.id
                      ? 'border-[#667eea] bg-[#667eea]/15 text-[#667eea] font-bold'
                      : subCardCls
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          {renderToggle(
            settings.reduceMotion,
            (val) => updateField('reduceMotion', val),
            'Reduzir Animações e Transições',
            'Remove efeitos visuais suaves para maior conforto visual.'
          )}

          {renderToggle(
            settings.requireAltText,
            (val) => updateField('requireAltText', val),
            'Lembrete de Texto Alternativo (ALT) em Imagens',
            'Solicita descrição de acessibilidade sempre que você anexar uma imagem a um post.'
          )}
        </div>
      )}

      {/* SECTION 6: YOUR DATA & LGPD */}
      {activeSection === 'data' && (
        <div className={`${cardCls} border rounded-2xl p-5 shadow-lg space-y-4`}>
          <h3 className="font-editorial text-lg font-bold flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Seus Dados, Portabilidade e LGPD</span>
          </h3>
          <p className={`text-xs leading-relaxed ${mutedCls}`}>
            Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e o Marco Civil da Internet, você possui controle integral sobre suas postagens, interações e preferências.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handleExportAccountData}
              className="min-h-[46px] px-4 py-3 rounded-xl bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Meus Dados (JSON)</span>
            </button>

            {onOpenLgpdModal && (
              <button
                type="button"
                onClick={onOpenLgpdModal}
                className="min-h-[46px] px-4 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Abrir Portal Oficial LGPD</span>
              </button>
            )}
          </div>

          <div className={`pt-4 border-t ${borderCls} flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <p className="text-sm font-semibold">Restaurar Preferências Padrão</p>
              <p className={`text-xs ${mutedCls}`}>
                Redefine configurações de feed, tema, notificações e privacidade sem apagar suas postagens.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ ...DEFAULT_BEMTEVI_SETTINGS });
                showToast('Configurações restauradas para o padrão.');
              }}
              className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                isLight
                  ? 'border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-800'
                  : 'border-stone-700 bg-stone-800 hover:bg-stone-700 text-stone-200'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar Padrão</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
