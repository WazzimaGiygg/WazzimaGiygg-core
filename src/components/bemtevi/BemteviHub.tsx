/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Bem te vi - Rede Social Livre e Colaborativa
 * Repositório Oficial: https://github.com/WazzimaGiygg/bemtevi
 * Domínio: https://bemtevi.wazzimagiygg.com/
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MessageCircle,
  Heart,
  Share2,
  Bookmark,
  Send,
  Search,
  Users,
  Flame,
  Award,
  Globe,
  Plus,
  Trash2,
  ExternalLink,
  Shield,
  AlertCircle,
  X,
  TrendingUp,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Edit3,
  Check,
  Lock,
  LogIn,
  Bell,
  Settings as SettingsIcon,
  Repeat2,
  Quote,
  Image as ImageIcon,
  BarChart2,
  Smile,
  MoreHorizontal,
  Pin,
  VolumeX,
  Ban,
  EyeOff,
  Eye,
  MapPin,
  Calendar,
  Link as LinkIcon,
  Home,
  User as UserIcon,
  CheckCheck,
  BadgeCheck,
  Copy
} from 'lucide-react';
import {
  BemteviPost,
  BemteviComment,
  BemteviCommunity,
  BemteviUser,
  BemteviTrendingTopic,
  BemteviNotification,
  BemteviDirectMessage,
  BemteviCategory,
  BemteviSharedArticle,
  BemteviUserSettings,
  BemteviPoll,
  BemteviQuotedPost,
  BemteviReplyPolicy,
  DEFAULT_BEMTEVI_SETTINGS,
  BEMTEVI_COVER_PRESETS,
  BEMTEVI_CATEGORIES,
  BEMTEVI_TRANSLATIONS,
  getKarmaLevel,
  getKarmaBadgeColor,
  computeTrendingTopicsFromDbPosts,
  extractHashtagsFromText,
  extractMentionsFromText,
  normalizeBemteviLink
} from '../../data/bemteviData';
import {
  listBemteviPostsFromDb,
  createBemteviPostInDb,
  updateBemteviPostInDb,
  toggleBemteviPostLikeInDb,
  incrementBemteviPostShareInDb,
  toggleBemteviPostSaveInDb,
  deleteBemteviPostInDb,
  listBemteviCommunitiesFromDb,
  createBemteviCommunityInDb,
  toggleBemteviCommunityMemberInDb,
  listBemteviCommentsFromDb,
  createBemteviCommentInDb,
  toggleBemteviCommentLikeInDb,
  listBemteviMessagesFromDb,
  createBemteviMessageInDb,
  listAllUsersFromFirestore,
  getBemteviUserSettingsFromDb,
  saveBemteviProfileAndSettingsInDb,
  voteBemteviPollInDb
} from '../../firebase';
import BemteviSettingsView from './BemteviSettingsView';
import BemteviEditProfileModal, { compressImageFileToDataUrl } from './BemteviEditProfileModal';

interface BemteviHubProps {
  currentUser?: any;
  showToast: (msg: string, isError?: boolean) => void;
  onRequestLogin?: () => void;
  onOpenArticleByUrl?: (url: string) => void;
  onOpenArticle?: (article: any) => void;
  initialSharedArticle?: BemteviSharedArticle | null;
  onClearInitialSharedArticle?: () => void;
  availableArticles?: any[];
  activeUid?: string | null;
  onNavigateUid?: (uid: string) => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onNavigateBack?: () => void;
  onNavigateForward?: () => void;
  onOpenLgpdModal?: () => void;
}

type BemteviTab =
  | 'feed'
  | 'explore'
  | 'notifications'
  | 'communities'
  | 'messages'
  | 'saved'
  | 'profile'
  | 'settings';

const QUICK_EMOJIS = ['🐦', '🔥', '👏', '💡', '📚', '✊', '🇧🇷', '⚖️', '🎉', '❤️', '🤔', '👀'];

export default function BemteviHub({
  currentUser,
  showToast,
  onRequestLogin,
  onOpenArticle,
  initialSharedArticle,
  onClearInitialSharedArticle,
  availableArticles = [],
  activeUid,
  onNavigateUid,
  canGoBack = false,
  canGoForward = false,
  onNavigateBack,
  onNavigateForward,
  onOpenLgpdModal
}: BemteviHubProps) {
  // User Settings State (persisted per user in localStorage + Firestore userpage)
  const [settings, setSettings] = useState<BemteviUserSettings>(() => ({ ...DEFAULT_BEMTEVI_SETTINGS }));
  const [customProfile, setCustomProfile] = useState<Record<string, any>>({});
  const t = BEMTEVI_TRANSLATIONS[settings.locale || 'pt-BR'];

  // Navigation Sub-tab
  const [activeTab, setActiveTab] = useState<BemteviTab>('feed');
  const [profileSubTab, setProfileSubTab] = useState<'posts' | 'likes' | 'media'>('posts');

  // Feed filters
  const [feedFilter, setFeedFilter] = useState<'forYou' | 'following' | 'latest' | 'myPosts'>('forYou');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [onlyWithArticles, setOnlyWithArticles] = useState<boolean>(false);
  const [activeCommunityView, setActiveCommunityView] = useState<BemteviCommunity | null>(null);
  const [revealedSensitiveIds, setRevealedSensitiveIds] = useState<string[]>([]);

  // Database-Synchronized Stores
  const [posts, setPosts] = useState<BemteviPost[]>([]);
  const [comments, setComments] = useState<BemteviComment[]>([]);
  const [communities, setCommunities] = useState<BemteviCommunity[]>([]);
  const [usersList, setUsersList] = useState<BemteviUser[]>([]);
  const [trending, setTrending] = useState<BemteviTrendingTopic[]>([]);
  const [messages, setMessages] = useState<BemteviDirectMessage[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bemtevi_saved_posts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [followingIds, setFollowingIds] = useState<string[]>(() => {
    try {
      const uidKey = `wzzm_bemtevi_following_${currentUser?.uid || 'usr-guest'}`;
      const saved = localStorage.getItem(uidKey);
      return saved ? JSON.parse(saved) : ['usr_pedro_cardona_official'];
    } catch {
      return ['usr_pedro_cardona_official'];
    }
  });
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const key = `wzzm_bemtevi_notif_read_${currentUser?.uid || 'usr-guest'}`;
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Composer State (strictly max 127 chars for text)
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaUploadRef = useRef<HTMLInputElement | null>(null);
  const [composerText, setComposerText] = useState('');
  const [composerLink, setComposerLink] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [composerLinkError, setComposerLinkError] = useState<string | null>(null);
  const [composerMedia, setComposerMedia] = useState('');
  const [composerMediaAlt, setComposerMediaAlt] = useState('');
  const [showMediaDrawer, setShowMediaDrawer] = useState(false);
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [composerIsSensitive, setComposerIsSensitive] = useState(false);
  const [composerReplyPolicy, setComposerReplyPolicy] = useState<BemteviReplyPolicy>('everyone');
  const [quotedPost, setQuotedPost] = useState<BemteviQuotedPost | null>(null);
  const [composerCategory, setComposerCategory] = useState<BemteviCategory>('Geral');
  const [composerCommunityId, setComposerCommunityId] = useState<string>('');
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  // Post menus & inline editing
  const [openPostMenuId, setOpenPostMenuId] = useState<string | null>(null);
  const [openRepostMenuId, setOpenRepostMenuId] = useState<string | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostText, setEditingPostText] = useState('');
  const [editingPostLink, setEditingPostLink] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Shared Article Attachment State
  const [attachedArticle, setAttachedArticle] = useState<BemteviSharedArticle | null>(() => initialSharedArticle || null);
  const [isArticlePickerOpen, setIsArticlePickerOpen] = useState(false);
  const [articlePickerSearch, setArticlePickerSearch] = useState('');

  // Active Modals
  const [selectedPostForComments, setSelectedPostForComments] = useState<BemteviPost | null>(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isCreateCommunityModalOpen, setIsCreateCommunityModalOpen] = useState(false);
  const [newCommunityName, setNewCommunityName] = useState('');
  const [newCommunityDesc, setNewCommunityDesc] = useState('');
  const [newCommunityCat, setNewCommunityCat] = useState<BemteviCategory>('Geral');
  const [selectedProfileUser, setSelectedProfileUser] = useState<BemteviUser | null>(null);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);

  // Direct Messages & Search
  const [activeDmUser, setActiveDmUser] = useState<BemteviUser | null>(null);
  const [dmInputText, setDmInputText] = useState('');
  const [dmSearchQuery, setDmSearchQuery] = useState('');
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreFilter, setExploreFilter] = useState<'all' | 'posts' | 'users' | 'communities'>('all');

  // Auth Helpers
  const isGuestSession = Boolean(
    currentUser?.isGuest || String(currentUser?.uid || '').startsWith('guest_')
  );
  const isAuthenticated = Boolean(
    currentUser?.uid && !isGuestSession && !currentUser?.isAnonymous
  );

  const ensureLoggedInToPost = (actionLabel = 'postar na rede social Bem-Te-Vi'): boolean => {
    if (isAuthenticated) return true;
    showToast(`Você precisa estar logado com sua conta para ${actionLabel}.`, true);
    if (onRequestLogin) {
      onRequestLogin();
    }
    return false;
  };

  // Sync initialSharedArticle when coming from an article card
  useEffect(() => {
    if (initialSharedArticle) {
      setAttachedArticle(initialSharedArticle);
      setActiveTab('feed');
      const hashTag = (initialSharedArticle.setor || 'Geral').replace(/[^a-zA-Z0-9À-ÿ]/g, '');
      const prefix = `Confiram este artigo: #${hashTag} #WZZM`;
      setComposerText(prefix.slice(0, 127));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [initialSharedArticle]);

  // Load user settings & profile overrides when user changes
  useEffect(() => {
    const uid = currentUser?.uid || 'usr-guest';
    let mounted = true;
    getBemteviUserSettingsFromDb(uid).then(({ settings: loadedSettings, profile: loadedProfile }) => {
      if (!mounted) return;
      if (loadedSettings) {
        const mergedSettings: BemteviUserSettings = {
          ...DEFAULT_BEMTEVI_SETTINGS,
          ...loadedSettings,
          notifications: {
            ...DEFAULT_BEMTEVI_SETTINGS.notifications,
            ...(loadedSettings.notifications || {})
          }
        };
        setSettings(mergedSettings);
        setFeedFilter(mergedSettings.defaultFeedTab || 'forYou');
        setComposerReplyPolicy(mergedSettings.replyPolicy || 'everyone');
      } else {
        setSettings({ ...DEFAULT_BEMTEVI_SETTINGS });
      }
      setCustomProfile(loadedProfile || {});
    });

    try {
      const uidKey = `wzzm_bemtevi_following_${uid}`;
      const savedFollow = localStorage.getItem(uidKey);
      if (savedFollow) setFollowingIds(JSON.parse(savedFollow));

      const readKey = `wzzm_bemtevi_notif_read_${uid}`;
      const savedReads = localStorage.getItem(readKey);
      if (savedReads) setReadNotifIds(JSON.parse(savedReads));
    } catch {
      //
    }

    return () => {
      mounted = false;
    };
  }, [currentUser?.uid]);

  // Load real data synchronized from the database
  const loadDatabaseData = async () => {
    setIsLoadingData(true);
    try {
      const [dbPosts, dbComms, dbMsgs, dbUsers] = await Promise.all([
        listBemteviPostsFromDb(),
        listBemteviCommunitiesFromDb(),
        listBemteviMessagesFromDb(),
        listAllUsersFromFirestore()
      ]);

      const validPosts: BemteviPost[] = (dbPosts || []).map((p: any) => {
        const content = typeof p.content === 'string' ? p.content : '';
        const tags = Array.from(
          new Set([...(Array.isArray(p.tags) ? p.tags : []), ...extractHashtagsFromText(content)])
        );
        const mentions = Array.from(
          new Set([...(Array.isArray(p.mentions) ? p.mentions : []), ...extractMentionsFromText(content)])
        );
        return {
          id: p.id || `post-${Date.now()}`,
          authorId: p.authorId || 'anon',
          authorName: p.authorName || 'Usuário WZZM',
          authorHandle: p.authorHandle || `@${(p.authorName || 'usuario').toLowerCase().replace(/[^a-z0-9_]/g, '')}`,
          ...(p.authorAvatar ? { authorAvatar: p.authorAvatar } : {}),
          authorBadge: p.authorBadge || 'Membro',
          authorKarma: typeof p.authorKarma === 'number' ? p.authorKarma : 10,
          content,
          ...(p.link ? { link: p.link } : {}),
          ...(p.media ? { media: p.media } : {}),
          ...(p.mediaAlt ? { mediaAlt: p.mediaAlt } : {}),
          ...(p.poll ? { poll: p.poll } : {}),
          ...(p.quotedPost ? { quotedPost: p.quotedPost } : {}),
          ...(Array.isArray(p.repostedBy) ? { repostedBy: p.repostedBy } : {}),
          ...(typeof p.repostsCount === 'number' ? { repostsCount: p.repostsCount } : {}),
          ...(p.isSensitive ? { isSensitive: Boolean(p.isSensitive) } : {}),
          ...(p.isPinned ? { isPinned: Boolean(p.isPinned) } : {}),
          ...(p.replyPolicy ? { replyPolicy: p.replyPolicy } : {}),
          mentions,
          tags,
          category: p.category || 'Geral',
          ...(p.communityId ? { communityId: p.communityId } : {}),
          ...(p.communityName ? { communityName: p.communityName } : {}),
          ...(p.sharedArticle ? { sharedArticle: p.sharedArticle } : {}),
          likesCount: typeof p.likesCount === 'number' ? p.likesCount : (Array.isArray(p.likedBy) ? p.likedBy.length : 0),
          commentsCount: typeof p.commentsCount === 'number' ? p.commentsCount : 0,
          sharesCount: typeof p.sharesCount === 'number' ? p.sharesCount : 0,
          savesCount: typeof p.savesCount === 'number' ? p.savesCount : (Array.isArray(p.savedBy) ? p.savedBy.length : 0),
          likedBy: Array.isArray(p.likedBy) ? p.likedBy : [],
          savedBy: Array.isArray(p.savedBy) ? p.savedBy : [],
          isEdited: Boolean(p.isEdited),
          isLocalOnly: Boolean(p.isLocalOnly),
          createdAt: p.createdAt || new Date().toISOString(),
          ...(p.updatedAt ? { updatedAt: p.updatedAt } : {})
        };
      });
      setPosts(validPosts);
      setTrending(computeTrendingTopicsFromDbPosts(validPosts));

      const validComms: BemteviCommunity[] = (dbComms || []).map((c: any) => ({
        id: c.id || `comm-${Date.now()}`,
        name: c.name || 'Comunidade WZZM',
        description: c.description || '',
        category: c.category || 'Geral',
        membersCount: c.membersCount || (Array.isArray(c.members) ? c.members.length : 1),
        postsCount: c.postsCount || 0,
        icon: c.icon || '🏛️',
        createdBy: c.createdBy || 'sistema',
        members: Array.isArray(c.members) ? c.members : [],
        createdAt: c.createdAt || new Date().toISOString()
      }));
      setCommunities(validComms);
      setMessages(dbMsgs || []);

      const mappedUsersMap = new Map<string, BemteviUser>();
      (dbUsers || []).forEach((u: any) => {
        const uid = u.uid || u.id;
        if (!uid) return;
        const baseHandle = u.bemteviHandle || `@${(u.email?.split('@')[0] || u.name || 'usuario').toLowerCase().replace(/[^a-z0-9_]/g, '')}`;
        mappedUsersMap.set(uid, {
          uid,
          name: u.name || u.nome || u.email?.split('@')[0] || 'Usuário WZZM',
          handle: baseHandle.startsWith('@') ? baseHandle : `@${baseHandle}`,
          ...(u.profilePictureUrl || u.avatar ? { avatar: u.profilePictureUrl || u.avatar } : {}),
          ...(u.coverImage ? { coverImage: u.coverImage } : {}),
          ...(u.coverPreset ? { coverPreset: u.coverPreset } : {}),
          ...(u.location ? { location: u.location } : {}),
          ...(u.website ? { website: u.website } : {}),
          ...(u.pinnedPostId ? { pinnedPostId: u.pinnedPostId } : {}),
          isPrivateAccount: Boolean(u.isPrivateAccount),
          dmPolicy: u.dmPolicy || 'everyone',
          showOnlineStatus: u.showOnlineStatus !== false,
          bio: u.bio || (u.isAdmin ? 'Burocrata administrador oficial' : (u.isTeacher ? 'Professor verificado' : 'Membro cadastrado no banco de dados')),
          karma: u.karma || (u.isAdmin ? 5000 : 100),
          level: u.level || (u.isAdmin ? 'Lendário' : (u.isTeacher ? 'Veterano' : 'Iniciante')),
          followers: Array.isArray(u.followers) ? u.followers : [],
          following: Array.isArray(u.following) ? u.following : [],
          badges: Array.isArray(u.badges) ? u.badges : (u.isAdmin ? ['Burocrata Oficial'] : ['Registrado']),
          joinedAt: u.createdAt || new Date().toISOString()
        });
      });

      validPosts.forEach((p) => {
        if (p.authorId && !mappedUsersMap.has(p.authorId)) {
          mappedUsersMap.set(p.authorId, {
            uid: p.authorId,
            name: p.authorName,
            handle: p.authorHandle,
            ...(p.authorAvatar ? { avatar: p.authorAvatar } : {}),
            bio: 'Autor participante na rede livre Bem-Te-Vi.',
            karma: p.authorKarma || 100,
            level: p.authorBadge || getKarmaLevel(p.authorKarma || 100),
            followers: [],
            following: [],
            badges: [p.authorBadge || 'Membro'],
            joinedAt: p.createdAt
          });
        }
      });

      setUsersList(Array.from(mappedUsersMap.values()));
    } catch (err) {
      console.warn('Erro ao carregar dados do Bem-Te-Vi:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    loadDatabaseData();
  }, [currentUser?.uid]);

  // Current session user merged with persisted Bem-Te-Vi profile edits
  const myUser: BemteviUser = useMemo(() => {
    const uid = currentUser?.uid || 'usr-guest';
    const existing = usersList.find((u) => u.uid === uid);
    const defaultName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Leitor WZZM';
    const defaultHandle = `@${(currentUser?.email?.split('@')[0] || 'leitor_anon').toLowerCase().replace(/[^a-z0-9_]/g, '')}`;

    const base: BemteviUser = existing
      ? {
          ...existing,
          following: Array.from(new Set([...existing.following, ...followingIds]))
        }
      : {
          uid,
          name: defaultName,
          handle: defaultHandle,
          ...(currentUser?.photoURL ? { avatar: currentUser.photoURL } : {}),
          bio: 'Membro ativo da rede livre Bemtevi no portal WazzimaGiygg.',
          karma: 120,
          level: 'Iniciante',
          followers: [],
          following: followingIds,
          badges: ['Membro'],
          joinedAt: new Date().toISOString()
        };

    return {
      ...base,
      ...(customProfile.name ? { name: customProfile.name } : {}),
      ...(customProfile.handle ? { handle: customProfile.handle } : {}),
      ...(typeof customProfile.bio === 'string' ? { bio: customProfile.bio } : {}),
      ...(typeof customProfile.location === 'string' ? { location: customProfile.location } : {}),
      ...(typeof customProfile.website === 'string' ? { website: customProfile.website } : {}),
      ...(customProfile.avatar ? { avatar: customProfile.avatar } : {}),
      ...(typeof customProfile.coverImage === 'string' ? { coverImage: customProfile.coverImage } : {}),
      ...(customProfile.coverPreset ? { coverPreset: customProfile.coverPreset } : {}),
      ...(typeof customProfile.pinnedPostId === 'string' ? { pinnedPostId: customProfile.pinnedPostId } : {}),
      isPrivateAccount: settings.isPrivateAccount,
      dmPolicy: settings.dmPolicy,
      showOnlineStatus: settings.showOnlineStatus
    };
  }, [currentUser, usersList, followingIds, customProfile, settings]);

  // Update & Persist Settings
  const handleUpdateSettings = async (next: BemteviUserSettings) => {
    setSettings(next);
    setComposerReplyPolicy(next.replyPolicy);
    if (isAuthenticated) {
      try {
        await saveBemteviProfileAndSettingsInDb(myUser.uid, null, next);
      } catch {
        // Local fallback already handled
      }
    } else {
      try {
        localStorage.setItem(`wzzm_bemtevi_settings_${myUser.uid}`, JSON.stringify(next));
      } catch {
        //
      }
    }
  };

  // Save Profile Edits
  const handleSaveProfileEdits = async (patch: {
    name: string;
    handle: string;
    bio: string;
    location: string;
    website: string;
    avatar: string;
    coverImage: string;
    coverPreset: string;
  }) => {
    if (!ensureLoggedInToPost('editar o perfil')) return;
    await saveBemteviProfileAndSettingsInDb(myUser.uid, patch, null);
    setCustomProfile((prev) => ({ ...prev, ...patch }));
    setUsersList((prev) =>
      prev.map((u) => (u.uid === myUser.uid ? { ...u, ...patch } : u))
    );
    showToast('Perfil atualizado com sucesso!');
  };

  // Pin / Unpin Post on Profile
  const handleTogglePinPost = async (post: BemteviPost) => {
    if (!ensureLoggedInToPost('fixar publicação no perfil')) return;
    const isCurrentlyPinned = myUser.pinnedPostId === post.id;
    const nextPinnedId = isCurrentlyPinned ? '' : post.id;
    setCustomProfile((prev) => ({ ...prev, pinnedPostId: nextPinnedId }));
    setOpenPostMenuId(null);
    try {
      await saveBemteviProfileAndSettingsInDb(myUser.uid, { pinnedPostId: nextPinnedId }, null);
      showToast(isCurrentlyPinned ? 'Publicação desafixada do perfil.' : 'Publicação fixada no topo do seu perfil!');
    } catch {
      showToast('Erro ao atualizar post fixado.', true);
    }
  };

  // Block / Mute user actions
  const handleToggleMuteUser = (targetUid: string, targetName: string) => {
    const isMuted = settings.mutedUserIds.includes(targetUid);
    const nextMuted = isMuted
      ? settings.mutedUserIds.filter((id) => id !== targetUid)
      : [...settings.mutedUserIds, targetUid];
    handleUpdateSettings({ ...settings, mutedUserIds: nextMuted });
    setOpenPostMenuId(null);
    showToast(isMuted ? `${targetName} reativado no feed.` : `${targetName} foi silenciado.`);
  };

  const handleToggleBlockUser = (targetUid: string, targetName: string) => {
    const isBlocked = settings.blockedUserIds.includes(targetUid);
    const nextBlocked = isBlocked
      ? settings.blockedUserIds.filter((id) => id !== targetUid)
      : [...settings.blockedUserIds, targetUid];
    handleUpdateSettings({ ...settings, blockedUserIds: nextBlocked });
    setOpenPostMenuId(null);
    showToast(isBlocked ? `${targetName} desbloqueado.` : `${targetName} bloqueado. Você não verá mais conteúdo desta conta.`);
  };

  const handleSelectUser = (u: BemteviUser) => {
    setSelectedProfileUser(u);
    if (onNavigateUid) {
      onNavigateUid(u.uid);
    }
  };

  // Synchronize activeUid from URL with selectedProfileUser
  useEffect(() => {
    if (activeUid) {
      const found = usersList.find((u) => u.uid === activeUid);
      if (found) {
        setSelectedProfileUser(found);
      } else if (!isLoadingData) {
        setSelectedProfileUser({
          uid: activeUid,
          name: `Usuário (${activeUid.substring(0, 10)})`,
          handle: `@${activeUid.toLowerCase().replace(/[^a-z0-9_]/g, '')}`,
          bio: 'Membro registrado na rede WZZM / Bem-Te-Vi',
          karma: 50,
          level: 'Iniciante',
          followers: [],
          following: [],
          badges: ['Registrado'],
          joinedAt: new Date().toISOString()
        });
      }
    } else {
      setSelectedProfileUser(null);
    }
  }, [activeUid, usersList, isLoadingData]);

  // Handle Media Upload in Composer
  const handleComposerMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 880, 0.8);
      setComposerMedia(dataUrl);
      setShowMediaDrawer(true);
      showToast('Imagem anexada à postagem.');
    } catch {
      showToast('Não foi possível processar esta imagem.', true);
    }
  };

  // Handle Post Creation
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureLoggedInToPost('postar no Bem-Te-Vi')) return;
    if (isSubmittingPost) return;

    const trimmedText = composerText.trim();
    if (!trimmedText) {
      showToast(t.placeholderPost, true);
      return;
    }
    if (trimmedText.length > 127) {
      showToast('O texto excede o limite máximo de 127 caracteres do Bemtevi!', true);
      return;
    }

    if (settings.requireAltText && composerMedia.trim() && !composerMediaAlt.trim()) {
      showToast('Você ativou a exigência de texto alternativo (ALT). Descreva a imagem antes de publicar.', true);
      return;
    }

    const linkCheck = normalizeBemteviLink(composerLink);
    if (!linkCheck.valid) {
      setComposerLinkError(linkCheck.error || 'Link inválido.');
      showToast(linkCheck.error || 'Link inválido.', true);
      return;
    }
    setComposerLinkError(null);

    let builtPoll: BemteviPoll | undefined;
    if (showPollBuilder) {
      const cleanedOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (cleanedOpts.length < 2) {
        showToast('A enquete precisa de pelo menos 2 opções preenchidas.', true);
        return;
      }
      builtPoll = {
        options: cleanedOpts.slice(0, 4).map((label, idx) => ({
          id: `opt-${idx + 1}`,
          label: label.slice(0, 40),
          votes: []
        }))
      };
    }

    setIsSubmittingPost(true);
    const targetComm = communities.find((c) => c.id === composerCommunityId);
    const extractedTags = extractHashtagsFromText(trimmedText);
    const extractedMentions = extractMentionsFromText(trimmedText);

    const sanitizedArticle: BemteviSharedArticle | undefined = attachedArticle
      ? {
          id: attachedArticle.id,
          titulo: attachedArticle.titulo,
          ...(attachedArticle.descricao ? { descricao: attachedArticle.descricao } : {}),
          ...(attachedArticle.setor ? { setor: attachedArticle.setor } : {}),
          ...(attachedArticle.colecao ? { colecao: attachedArticle.colecao } : {}),
          ...(attachedArticle.criadorEmail ? { criadorEmail: attachedArticle.criadorEmail } : {}),
          ...(attachedArticle.link ? { link: attachedArticle.link } : {}),
          ...(attachedArticle.url ? { url: attachedArticle.url } : {})
        }
      : undefined;

    const postPayload: Record<string, any> = {
      authorId: myUser.uid,
      authorName: myUser.name,
      authorHandle: myUser.handle,
      authorBadge: myUser.level,
      authorKarma: myUser.karma + 10,
      content: trimmedText,
      tags: extractedTags,
      mentions: extractedMentions,
      category: composerCategory,
      replyPolicy: composerReplyPolicy,
      ...(composerIsSensitive ? { isSensitive: true } : {}),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      savesCount: 0,
      likedBy: [],
      savedBy: []
    };

    if (myUser.avatar) postPayload.authorAvatar = myUser.avatar;
    if (linkCheck.normalized) postPayload.link = linkCheck.normalized;
    if (composerMedia.trim()) {
      postPayload.media = composerMedia.trim();
      if (composerMediaAlt.trim()) postPayload.mediaAlt = composerMediaAlt.trim().slice(0, 160);
    }
    if (builtPoll) postPayload.poll = builtPoll;
    if (quotedPost) postPayload.quotedPost = quotedPost;
    if (composerCommunityId) {
      postPayload.communityId = composerCommunityId;
      if (targetComm?.name) postPayload.communityName = targetComm.name;
    }
    if (sanitizedArticle) postPayload.sharedArticle = sanitizedArticle;

    try {
      const savedPost = await createBemteviPostInDb(postPayload);
      const updatedList = [savedPost, ...posts];
      setPosts(updatedList);
      setTrending(computeTrendingTopicsFromDbPosts(updatedList));
      if (composerCommunityId) {
        setCommunities((prev) =>
          prev.map((c) => (c.id === composerCommunityId ? { ...c, postsCount: (c.postsCount || 0) + 1 } : c))
        );
      }
      setComposerText('');
      setComposerLink('');
      setShowLinkInput(false);
      setComposerLinkError(null);
      setComposerMedia('');
      setComposerMediaAlt('');
      setShowMediaDrawer(false);
      setShowPollBuilder(false);
      setPollOptions(['', '']);
      setComposerIsSensitive(false);
      setQuotedPost(null);
      setComposerCommunityId('');
      const hadArticle = Boolean(attachedArticle);
      setAttachedArticle(null);
      if (onClearInitialSharedArticle) onClearInitialSharedArticle();
      showToast(
        hadArticle
          ? 'Artigo compartilhado no Bem-Te-Vi!'
          : savedPost.isLocalOnly
          ? 'Post publicado no modo local (+10 Karma).'
          : 'Post publicado e sincronizado! (+10 Karma)'
      );
    } catch (err) {
      console.warn('Erro ao salvar post:', err);
      showToast('Erro ao salvar publicação.', true);
    } finally {
      setIsSubmittingPost(false);
    }
  };

  // Start / Save Inline Post Editing
  const handleStartEditPost = (post: BemteviPost) => {
    if (!ensureLoggedInToPost('editar publicações')) return;
    setOpenPostMenuId(null);
    setEditingPostId(post.id);
    setEditingPostText(post.content);
    setEditingPostLink(post.link || '');
  };

  const handleSaveEditPost = async (post: BemteviPost) => {
    if (!ensureLoggedInToPost('editar publicações')) return;
    const trimmed = editingPostText.trim();
    if (!trimmed) {
      showToast('O texto da postagem não pode ficar vazio.', true);
      return;
    }
    if (trimmed.length > 127) {
      showToast('O texto excede o limite de 127 caracteres!', true);
      return;
    }

    const linkCheck = normalizeBemteviLink(editingPostLink);
    if (!linkCheck.valid) {
      showToast(linkCheck.error || 'Link inválido.', true);
      return;
    }

    setIsSavingEdit(true);
    try {
      const nextTags = extractHashtagsFromText(trimmed);
      const nextMentions = extractMentionsFromText(trimmed);
      const nowIso = new Date().toISOString();
      await updateBemteviPostInDb(post.id, {
        content: trimmed,
        link: linkCheck.normalized || null,
        tags: nextTags,
        mentions: nextMentions,
        isEdited: true
      });

      const updatedPosts = posts.map((p) =>
        p.id === post.id
          ? {
              ...p,
              content: trimmed,
              tags: nextTags,
              mentions: nextMentions,
              link: linkCheck.normalized,
              isEdited: true,
              updatedAt: nowIso
            }
          : p
      );
      setPosts(updatedPosts);
      setTrending(computeTrendingTopicsFromDbPosts(updatedPosts));
      setEditingPostId(null);
      setEditingPostText('');
      setEditingPostLink('');
      showToast('Postagem atualizada com sucesso!');
    } catch {
      showToast('Não foi possível salvar a edição.', true);
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Toggle Like on Post
  const handleToggleLike = async (post: BemteviPost) => {
    if (!ensureLoggedInToPost('curtir publicações')) return;
    const isLiked = post.likedBy.includes(myUser.uid);
    const updatedLikedBy = isLiked
      ? post.likedBy.filter((id) => id !== myUser.uid)
      : [...post.likedBy, myUser.uid];

    const updatedLikesCount = isLiked ? Math.max(0, post.likesCount - 1) : post.likesCount + 1;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, likedBy: updatedLikedBy, likesCount: updatedLikesCount } : p
      )
    );

    try {
      await toggleBemteviPostLikeInDb(post.id, myUser.uid, updatedLikedBy, updatedLikesCount);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao curtir publicação.', true);
    }
  };

  // Vote on Poll
  const handleVotePoll = async (post: BemteviPost, optionId: string) => {
    if (!ensureLoggedInToPost('votar em enquetes')) return;
    if (!post.poll) return;

    const nextPoll: BemteviPoll = {
      ...post.poll,
      options: post.poll.options.map((opt) => {
        const cleanVotes = (opt.votes || []).filter((uid) => uid !== myUser.uid);
        if (opt.id === optionId) cleanVotes.push(myUser.uid);
        return { ...opt, votes: cleanVotes };
      })
    };

    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, poll: nextPoll } : p)));
    try {
      await voteBemteviPollInDb(post.id, optionId, nextPoll);
      showToast('Voto registrado na enquete!');
    } catch {
      showToast('Não foi possível registrar seu voto.', true);
    }
  };

  // Toggle Save on Post
  const handleToggleSave = async (post: BemteviPost) => {
    const isSaved = savedPostIds.includes(post.id);
    const updatedSavedIds = isSaved
      ? savedPostIds.filter((id) => id !== post.id)
      : [...savedPostIds, post.id];

    const nextSavedBy = isSaved
      ? (post.savedBy || []).filter((id) => id !== myUser.uid)
      : Array.from(new Set([...(post.savedBy || []), myUser.uid]));
    const nextSavesCount = isSaved ? Math.max(0, (post.savesCount || 1) - 1) : (post.savesCount || 0) + 1;

    setSavedPostIds(updatedSavedIds);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, savedBy: nextSavedBy, savesCount: nextSavesCount } : p
      )
    );
    try {
      localStorage.setItem('bemtevi_saved_posts', JSON.stringify(updatedSavedIds));
    } catch {
      //
    }

    await toggleBemteviPostSaveInDb(post.id, nextSavedBy, nextSavesCount);
    showToast(isSaved ? 'Post removido dos seus itens salvos.' : 'Post salvo nos seus Favoritos!');
  };

  // Delete Post
  const handleDeletePost = async (postId: string) => {
    if (!ensureLoggedInToPost('excluir publicações')) return;
    setOpenPostMenuId(null);
    try {
      await deleteBemteviPostInDb(postId);
      const updatedList = posts.filter((p) => p.id !== postId);
      setPosts(updatedList);
      setTrending(computeTrendingTopicsFromDbPosts(updatedList));
      showToast('Publicação excluída.');
    } catch {
      showToast('Erro ao excluir post.', true);
    }
  };

  // Direct Repost or Quote Post
  const handleDirectRepost = async (post: BemteviPost) => {
    setOpenRepostMenuId(null);
    if (!ensureLoggedInToPost('repostar no Bem-Te-Vi')) return;
    const nextSharesCount = (post.sharesCount || 0) + 1;
    const nextRepostedBy = Array.from(new Set([...(post.repostedBy || []), myUser.uid]));
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, sharesCount: nextSharesCount, repostedBy: nextRepostedBy } : p))
    );
    await incrementBemteviPostShareInDb(post.id, nextSharesCount);
    showToast(`Você repostou a publicação de ${post.authorName}!`);
  };

  const handleQuotePost = (post: BemteviPost) => {
    setOpenRepostMenuId(null);
    if (!ensureLoggedInToPost('citar publicações no Bem-Te-Vi')) return;
    setQuotedPost({
      id: post.id,
      authorId: post.authorId,
      authorName: post.authorName,
      authorHandle: post.authorHandle,
      ...(post.authorAvatar ? { authorAvatar: post.authorAvatar } : {}),
      content: post.content,
      createdAt: post.createdAt
    });
    setActiveTab('feed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => composerRef.current?.focus(), 120);
    showToast('Citação anexada ao compositor.');
  };

  const handleCopyPostLink = (post: BemteviPost) => {
    setOpenRepostMenuId(null);
    setOpenPostMenuId(null);
    const shareUrl = `${window.location.origin}/?uid=bemtevi&post=${encodeURIComponent(post.id)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    showToast('Link da publicação copiado!');
  };

  // Follow / Unfollow User
  const handleToggleFollow = (targetUser: BemteviUser) => {
    if (!ensureLoggedInToPost('seguir usuários')) return;
    const isFollowing = myUser.following.includes(targetUser.uid);
    const updatedFollowing = isFollowing
      ? myUser.following.filter((id) => id !== targetUser.uid)
      : Array.from(new Set([...myUser.following, targetUser.uid]));

    setFollowingIds(updatedFollowing);
    try {
      const uidKey = `wzzm_bemtevi_following_${myUser.uid}`;
      localStorage.setItem(uidKey, JSON.stringify(updatedFollowing));
    } catch {
      //
    }

    setUsersList((prev) =>
      prev.map((u) => {
        if (u.uid === myUser.uid) {
          return { ...u, following: updatedFollowing };
        }
        if (u.uid === targetUser.uid) {
          const updatedFollowers = isFollowing
            ? u.followers.filter((id) => id !== myUser.uid)
            : Array.from(new Set([...u.followers, myUser.uid]));
          return { ...u, followers: updatedFollowers };
        }
        return u;
      })
    );

    showToast(isFollowing ? `Deixou de seguir ${targetUser.name}` : `Você agora segue ${targetUser.name}!`);
  };

  // Join / Leave Community
  const handleToggleJoinCommunity = async (comm: BemteviCommunity) => {
    if (!ensureLoggedInToPost('participar de comunidades')) return;
    const isMember = comm.members.includes(myUser.uid);
    const updatedMembers = isMember
      ? comm.members.filter((id) => id !== myUser.uid)
      : Array.from(new Set([...comm.members, myUser.uid]));
    const updatedCount = isMember ? Math.max(0, comm.membersCount - 1) : comm.membersCount + 1;

    setCommunities((prev) =>
      prev.map((c) =>
        c.id === comm.id ? { ...c, members: updatedMembers, membersCount: updatedCount } : c
      )
    );
    if (activeCommunityView?.id === comm.id) {
      setActiveCommunityView((prev) =>
        prev ? { ...prev, members: updatedMembers, membersCount: updatedCount } : prev
      );
    }

    await toggleBemteviCommunityMemberInDb(comm.id, updatedMembers, updatedCount);
    showToast(
      isMember ? `Você saiu da comunidade ${comm.name}` : `Bem-vindo à comunidade ${comm.name}!`
    );
  };

  // Create Community
  const handleCreateCommunitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureLoggedInToPost('criar uma comunidade')) return;
    if (!newCommunityName.trim() || newCommunityName.trim().length < 3) {
      showToast('O nome da comunidade deve ter pelo menos 3 caracteres!', true);
      return;
    }

    const newCommData = {
      name: newCommunityName.trim(),
      description: newCommunityDesc.trim() || 'Comunidade colaborativa do Bemtevi.',
      category: newCommunityCat,
      membersCount: 1,
      postsCount: 0,
      icon: '🏛️',
      createdBy: myUser.uid,
      members: [myUser.uid]
    };

    try {
      const savedComm = await createBemteviCommunityInDb(newCommData);
      setCommunities([savedComm, ...communities]);
      setIsCreateCommunityModalOpen(false);
      setNewCommunityName('');
      setNewCommunityDesc('');
      showToast(`Comunidade "${savedComm.name}" criada com sucesso!`);
    } catch {
      showToast('Erro ao criar comunidade.', true);
    }
  };

  // Reply Policy check helper
  const canUserReplyToPost = (post: BemteviPost): { allowed: boolean; reason?: string } => {
    if (post.authorId === myUser.uid) return { allowed: true };
    const policy = post.replyPolicy || 'everyone';
    if (policy === 'everyone') return { allowed: true };
    const authorProfile = usersList.find((u) => u.uid === post.authorId);
    if (policy === 'following') {
      const authorFollowsMe = authorProfile?.following?.includes(myUser.uid) || false;
      if (!authorFollowsMe) {
        return { allowed: false, reason: 'Apenas pessoas que o autor segue podem responder a esta publicação.' };
      }
    }
    if (policy === 'mentioned') {
      const myHandleLower = myUser.handle.toLowerCase();
      const wasMentioned = (post.mentions || []).includes(myHandleLower) || post.content.toLowerCase().includes(myHandleLower);
      if (!wasMentioned) {
        return { allowed: false, reason: 'Apenas usuários mencionados (@) podem responder a esta publicação.' };
      }
    }
    return { allowed: true };
  };

  // Open Comments Modal & load comments from database
  const handleOpenCommentsModal = async (post: BemteviPost) => {
    setSelectedPostForComments(post);
    try {
      const dbComments = await listBemteviCommentsFromDb(post.id);
      setComments(dbComments);
    } catch {
      //
    }
  };

  // Submit Comment
  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureLoggedInToPost('comentar no Bem-Te-Vi')) return;
    if (!selectedPostForComments || !newCommentText.trim() || isSubmittingComment) return;

    const replyCheck = canUserReplyToPost(selectedPostForComments);
    if (!replyCheck.allowed) {
      showToast(replyCheck.reason || 'Respostas restritas pelo autor.', true);
      return;
    }

    const trimmedComment = newCommentText.trim();
    if (trimmedComment.length > 280) {
      showToast('Comentário excede o limite máximo de 280 caracteres!', true);
      return;
    }

    setIsSubmittingComment(true);
    const commentData: Record<string, any> = {
      postId: selectedPostForComments.id,
      authorId: myUser.uid,
      authorName: myUser.name,
      authorHandle: myUser.handle,
      content: trimmedComment,
      likesCount: 0,
      likedBy: []
    };
    if (myUser.avatar) commentData.authorAvatar = myUser.avatar;

    try {
      const savedComment = await createBemteviCommentInDb(selectedPostForComments.id, commentData);
      setComments((prev) => [...prev, savedComment]);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === selectedPostForComments.id ? { ...p, commentsCount: p.commentsCount + 1 } : p
        )
      );
      setSelectedPostForComments((prev) =>
        prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : prev
      );
      setNewCommentText('');
      showToast('Resposta publicada! (+5 Karma)');
    } catch {
      showToast('Erro ao publicar resposta.', true);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  // Like / Unlike a comment
  const handleToggleCommentLike = async (comm: BemteviComment) => {
    if (!ensureLoggedInToPost('curtir respostas')) return;
    const isLiked = (comm.likedBy || []).includes(myUser.uid);
    const nextLikedBy = isLiked
      ? comm.likedBy.filter((id) => id !== myUser.uid)
      : [...(comm.likedBy || []), myUser.uid];
    const nextLikesCount = nextLikedBy.length;

    setComments((prev) =>
      prev.map((c) => (c.id === comm.id ? { ...c, likedBy: nextLikedBy, likesCount: nextLikesCount } : c))
    );
    await toggleBemteviCommentLikeInDb(comm.postId, comm.id, nextLikedBy, nextLikesCount);
  };

  // Check DM privacy policy for target user
  const canSendDmToUser = (target: BemteviUser): { allowed: boolean; reason?: string } => {
    if (settings.blockedUserIds.includes(target.uid)) {
      return { allowed: false, reason: 'Você bloqueou esta conta. Desbloqueie nas configurações para enviar DMs.' };
    }
    const targetPolicy = target.dmPolicy || 'everyone';
    if (targetPolicy === 'nobody') {
      return { allowed: false, reason: `${target.name} desativou o recebimento de Mensagens Diretas.` };
    }
    if (targetPolicy === 'following' && !(target.following || []).includes(myUser.uid)) {
      return { allowed: false, reason: `${target.name} aceita mensagens apenas de contas que segue.` };
    }
    return { allowed: true };
  };

  // Direct Message Send
  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ensureLoggedInToPost('enviar mensagens diretas')) return;
    if (!activeDmUser || !dmInputText.trim()) return;

    const dmCheck = canSendDmToUser(activeDmUser);
    if (!dmCheck.allowed) {
      showToast(dmCheck.reason || 'Este usuário restringiu Mensagens Diretas.', true);
      return;
    }

    const convId = [myUser.uid, activeDmUser.uid].sort().join('_');
    const msgData: Record<string, any> = {
      conversationId: convId,
      senderId: myUser.uid,
      senderName: myUser.name,
      receiverId: activeDmUser.uid,
      text: dmInputText.trim()
    };
    if (myUser.avatar) msgData.senderAvatar = myUser.avatar;

    try {
      const savedMsg = await createBemteviMessageInDb(msgData);
      setMessages((prev) => [...prev, savedMsg]);
      setDmInputText('');
    } catch {
      showToast('Erro ao enviar mensagem privada.', true);
    }
  };

  // Real Notifications Derived from Real DB Interactions + User Preferences
  const notifications: BemteviNotification[] = useMemo(() => {
    if (!isAuthenticated) return [];
    const list: BemteviNotification[] = [];
    const myHandleLower = myUser.handle.toLowerCase();
    const myPosts = posts.filter((p) => p.authorId === myUser.uid);

    // 1. Likes & Shares/Reposts on my posts
    myPosts.forEach((p) => {
      if (settings.notifications.likes && p.likesCount > 0) {
        const likers = (p.likedBy || []).filter((id) => id !== myUser.uid);
        if (likers.length > 0) {
          const lastLiker = usersList.find((u) => u.uid === likers[likers.length - 1]);
          if (!settings.notifications.onlyFromFollowing || myUser.following.includes(likers[likers.length - 1])) {
            const notifId = `notif-like-${p.id}-${likers.length}`;
            list.push({
              id: notifId,
              userId: myUser.uid,
              actorId: lastLiker?.uid,
              actorName: lastLiker?.name || `${likers.length} pessoa(s)`,
              actorAvatar: lastLiker?.avatar,
              postId: p.id,
              type: 'like',
              title: likers.length > 1
                ? `${lastLiker?.name || 'Usuário'} e mais ${likers.length - 1} curtiram sua publicação`
                : `${lastLiker?.name || 'Alguém'} curtiu sua publicação`,
              message: p.content,
              read: readNotifIds.includes(notifId),
              createdAt: p.updatedAt || p.createdAt
            });
          }
        }
      }

      if (settings.notifications.reposts && (p.sharesCount || 0) > 0) {
        const notifId = `notif-repost-${p.id}-${p.sharesCount}`;
        list.push({
          id: notifId,
          userId: myUser.uid,
          postId: p.id,
          type: 'repost',
          title: `Sua publicação foi repostada ${p.sharesCount}x`,
          message: p.content,
          read: readNotifIds.includes(notifId),
          createdAt: p.updatedAt || p.createdAt
        });
      }

      if (settings.notifications.comments && p.commentsCount > 0) {
        const notifId = `notif-comm-${p.id}-${p.commentsCount}`;
        list.push({
          id: notifId,
          userId: myUser.uid,
          postId: p.id,
          type: 'comment',
          title: `${p.commentsCount} resposta(s) em sua publicação`,
          message: p.content,
          read: readNotifIds.includes(notifId),
          createdAt: p.updatedAt || p.createdAt
        });
      }
    });

    // 2. Mentions of my @handle in other posts
    if (settings.notifications.mentions && settings.allowMentions !== 'nobody') {
      posts.forEach((p) => {
        if (p.authorId === myUser.uid) return;
        if (settings.blockedUserIds.includes(p.authorId)) return;
        if (settings.allowMentions === 'following' && !myUser.following.includes(p.authorId)) return;
        if (settings.notifications.onlyFromFollowing && !myUser.following.includes(p.authorId)) return;

        const isMentioned =
          (p.mentions || []).includes(myHandleLower) ||
          p.content.toLowerCase().includes(myHandleLower);
        if (isMentioned) {
          const notifId = `notif-mention-${p.id}`;
          list.push({
            id: notifId,
            userId: myUser.uid,
            actorId: p.authorId,
            actorName: p.authorName,
            actorHandle: p.authorHandle,
            actorAvatar: p.authorAvatar,
            postId: p.id,
            type: 'mention',
            title: `${p.authorName} mencionou você`,
            message: p.content,
            read: readNotifIds.includes(notifId),
            createdAt: p.createdAt
          });
        }
      });
    }

    // 3. Direct Messages received
    if (settings.notifications.directMessages) {
      messages
        .filter((m) => m.senderId !== myUser.uid && (m.receiverId === myUser.uid || m.recipientId === myUser.uid))
        .slice(-5)
        .forEach((m) => {
          if (settings.blockedUserIds.includes(m.senderId)) return;
          if (settings.notifications.onlyFromFollowing && !myUser.following.includes(m.senderId)) return;
          const notifId = `notif-dm-${m.id}`;
          list.push({
            id: notifId,
            userId: myUser.uid,
            actorId: m.senderId,
            actorName: m.senderName,
            actorAvatar: m.senderAvatar,
            type: 'dm',
            title: `Nova mensagem direta de ${m.senderName}`,
            message: m.text,
            read: readNotifIds.includes(notifId),
            createdAt: m.createdAt
          });
        });
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [isAuthenticated, posts, messages, usersList, myUser, settings, readNotifIds]);

  const unreadNotifsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleMarkAllNotifsRead = () => {
    const allIds = Array.from(new Set([...readNotifIds, ...notifications.map((n) => n.id)]));
    setReadNotifIds(allIds);
    try {
      localStorage.setItem(`wzzm_bemtevi_notif_read_${myUser.uid}`, JSON.stringify(allIds));
    } catch {
      //
    }
    showToast('Todas as notificações marcadas como lidas.');
  };

  // Filtered Posts honoring Privacy, Blocked/Muted Users, Muted Words, Sensitive Hide, & Reposts
  const filteredPosts = useMemo(() => {
    let list = [...posts];

    // Safety filters (blocked users, muted users, muted words, sensitive hide)
    list = list.filter((p) => {
      if (settings.blockedUserIds.includes(p.authorId)) return false;
      if (settings.mutedUserIds.includes(p.authorId) && p.authorId !== myUser.uid) return false;
      if (settings.sensitiveMediaBehavior === 'hide' && p.isSensitive && p.authorId !== myUser.uid) return false;
      if (!settings.showRepostsInFeed && p.quotedPost && p.authorId !== myUser.uid) return false;
      if (settings.mutedWords.length > 0 && p.authorId !== myUser.uid) {
        const lowerContent = `${p.content} ${(p.tags || []).join(' ')}`.toLowerCase();
        if (settings.mutedWords.some((w) => w && lowerContent.includes(w.toLowerCase()))) {
          return false;
        }
      }
      return true;
    });

    if (activeCommunityView) {
      list = list.filter((p) => p.communityId === activeCommunityView.id);
    }

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (onlyWithArticles) {
      list = list.filter((p) => Boolean(p.sharedArticle));
    }

    if (selectedTagFilter) {
      const targetTag = selectedTagFilter.toLowerCase();
      list = list.filter(
        (p) =>
          p.content.toLowerCase().includes(targetTag) ||
          (Array.isArray(p.tags) && p.tags.some((tg) => tg.toLowerCase() === targetTag))
      );
    }

    if (feedFilter === 'myPosts') {
      list = list.filter((p) => p.authorId === myUser.uid);
    } else if (feedFilter === 'following') {
      list = list.filter((p) => p.authorId === myUser.uid || myUser.following.includes(p.authorId));
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (feedFilter === 'latest') {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      list.sort((a, b) => {
        const tsA = new Date(a.createdAt).getTime() || 0;
        const tsB = new Date(b.createdAt).getTime() || 0;
        const scoreA = a.likesCount * 2 + a.commentsCount * 3 + (a.sharesCount || 0) * 2 + tsA / 1e11;
        const scoreB = b.likesCount * 2 + b.commentsCount * 3 + (b.sharesCount || 0) * 2 + tsB / 1e11;
        return scoreB - scoreA;
      });
    }

    return list;
  }, [
    posts,
    feedFilter,
    selectedCategory,
    selectedTagFilter,
    onlyWithArticles,
    activeCommunityView,
    myUser.uid,
    myUser.following,
    settings
  ]);

  const savedPosts = useMemo(
    () => posts.filter((p) => savedPostIds.includes(p.id)),
    [posts, savedPostIds]
  );

  // Suggested Users (respecting blocked/muted/discoverable)
  const suggestedUsers = useMemo(() => {
    return usersList.filter(
      (u) =>
        u.uid !== myUser.uid &&
        !settings.blockedUserIds.includes(u.uid) &&
        !settings.mutedUserIds.includes(u.uid)
    );
  }, [usersList, myUser.uid, settings.blockedUserIds, settings.mutedUserIds]);

  // Theme & Visual Tokens
  const isLight = settings.themeMode === 'light';
  const pageBg = isLight
    ? 'bg-stone-100 text-stone-900'
    : settings.themeMode === 'oled'
    ? 'bg-black text-stone-100'
    : 'bg-[#0F0F12] text-stone-100';
  const cardBg = isLight
    ? 'bg-white border-stone-200 text-stone-900'
    : settings.themeMode === 'oled'
    ? 'bg-zinc-950 border-stone-800 text-stone-100'
    : 'bg-[#16161B] border-stone-800 text-stone-100';
  const cardHover = isLight ? 'hover:bg-stone-50/90 hover:border-stone-300' : 'hover:bg-[#181820] hover:border-stone-700';
  const subSurface = isLight ? 'bg-stone-50 border-stone-200' : 'bg-stone-900/60 border-stone-800';
  const borderColor = isLight ? 'border-stone-200' : 'border-stone-800';
  const mutedText = isLight ? 'text-stone-600' : 'text-stone-400';
  const subtleText = isLight ? 'text-stone-500' : 'text-stone-500';
  const postTextSize =
    settings.fontSize === 'small'
      ? 'text-xs sm:text-sm'
      : settings.fontSize === 'large'
      ? 'text-base sm:text-lg'
      : 'text-sm sm:text-base';
  const cardPadding = settings.feedDensity === 'compact' ? 'p-3.5' : 'p-4 sm:p-5';

  // Relative Time & Full Date Helpers
  const formatTimeAgo = (dateStr?: string) => {
    if (!dateStr) return 'agora';
    const ts = new Date(dateStr).getTime();
    if (Number.isNaN(ts)) return 'recente';
    const diff = Math.max(0, (Date.now() - ts) / 1000);
    if (diff < 60) return settings.locale === 'pt-BR' ? 'agora' : settings.locale === 'es-ES' ? 'ahora' : 'now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
    return new Date(ts).toLocaleDateString(settings.locale);
  };

  const formatFullTimestamp = (dateStr?: string) => {
    if (!dateStr) return '';
    const ts = new Date(dateStr).getTime();
    if (Number.isNaN(ts)) return '';
    return new Date(ts).toLocaleString(settings.locale);
  };

  // Clickable #Hashtags and @Mentions
  const renderPostContent = (content: string) => {
    const parts = content.split(/(#[a-zA-Z0-9_À-ÿ]+|@[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('#') && part.length > 1) {
        const cleanTag = part.trim();
        return (
          <button
            key={`${cleanTag}-${idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTagFilter(cleanTag);
              setActiveTab('feed');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-[#667eea] hover:text-amber-400 font-semibold hover:underline cursor-pointer"
            title={`Filtrar postagens com ${cleanTag}`}
          >
            {cleanTag}
          </button>
        );
      }
      if (part.startsWith('@') && part.length > 1) {
        const cleanHandle = part.trim().toLowerCase();
        return (
          <button
            key={`${cleanHandle}-${idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const matchedUser = usersList.find((u) => u.handle.toLowerCase() === cleanHandle);
              if (matchedUser) {
                handleSelectUser(matchedUser);
              } else {
                setExploreQuery(cleanHandle);
                setExploreFilter('users');
                setActiveTab('explore');
              }
            }}
            className="text-sky-400 hover:text-sky-300 font-semibold hover:underline cursor-pointer"
            title={`Ver perfil ${part}`}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  // Shared Article Card
  const renderSharedArticleCard = (article: BemteviSharedArticle) => (
    <div className={`mt-2.5 ${subSurface} border hover:border-amber-500/70 rounded-xl p-3.5 transition-all space-y-2 text-left`}>
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-amber-500 font-bold uppercase tracking-wider">
            {article.setor || 'Artigo do Acervo'}
          </span>
          <span className={mutedText}>· {article.colecao || 'Geral'}</span>
        </div>
        <span className={`${subtleText} font-mono text-[10px]`}>UID: {article.id}</span>
      </div>

      <h4
        onClick={(e) => {
          e.stopPropagation();
          if (onOpenArticle) onOpenArticle(article);
          else if (onNavigateUid) onNavigateUid(article.id);
        }}
        className="font-editorial text-sm sm:text-base font-bold hover:text-amber-400 cursor-pointer leading-snug transition-colors"
      >
        {article.titulo}
      </h4>

      {article.descricao && (
        <p className={`text-xs font-serif leading-relaxed line-clamp-2 ${mutedText}`}>
          {article.descricao.replace(/<[^>]*>/g, '')}
        </p>
      )}

      <div className={`pt-2 border-t ${borderColor} flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono`}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onOpenArticle) onOpenArticle(article);
            else if (onNavigateUid) onNavigateUid(article.id);
          }}
          className="bg-[#667eea] hover:bg-[#5a6fd6] text-white px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          <span>Ler Artigo</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const uidUrl = `${window.location.origin}/?uid=${encodeURIComponent(article.id)}`;
            navigator.clipboard?.writeText(uidUrl);
            showToast(`Link copiado: ?uid=${article.id}`);
          }}
          className={`${mutedText} hover:text-amber-400 flex items-center gap-1 cursor-pointer text-[10px]`}
        >
          <span>Copiar UID</span>
          <ExternalLink className="w-2.5 h-2.5" />
        </button>
      </div>
    </div>
  );

  // Render Single Post Card (shared between Timeline & Profile)
  const renderPostCard = (post: BemteviPost, options?: { showPinnedBanner?: boolean }) => {
    const isLiked = post.likedBy.includes(myUser.uid);
    const isSaved = savedPostIds.includes(post.id);
    const isReposted = (post.repostedBy || []).includes(myUser.uid);
    const isOwner = post.authorId === myUser.uid;
    const isEditingThis = editingPostId === post.id;
    const isSensitiveMasked =
      Boolean(post.isSensitive) &&
      settings.sensitiveMediaBehavior === 'blur' &&
      !revealedSensitiveIds.includes(post.id);
    const isPinned = myUser.pinnedPostId === post.id;
    const isMenuOpen = openPostMenuId === post.id;
    const isRepostMenuOpen = openRepostMenuId === post.id;
    const isFollowingAuthor = myUser.following.includes(post.authorId);

    const totalPollVotes = post.poll
      ? post.poll.options.reduce((acc, o) => acc + (o.votes?.length || 0), 0)
      : 0;
    const myVotedOptionId = post.poll?.options.find((o) => (o.votes || []).includes(myUser.uid))?.id;

    return (
      <article
        key={post.id}
        className={`${cardBg} ${cardHover} border rounded-2xl ${cardPadding} transition-colors shadow-sm space-y-3 relative`}
      >
        {/* Pinned Post Indicator */}
        {(options?.showPinnedBanner || isPinned) && (
          <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${mutedText} pb-1`}>
            <Pin className="w-3.5 h-3.5 text-[#667eea]" />
            <span>Publicação fixada no perfil</span>
          </div>
        )}

        {/* Header: Author, Handle, Time, Category, Actions Menu */}
        <div className="flex items-start justify-between gap-3">
          <div
            onClick={() => {
              const authorUser = usersList.find((u) => u.uid === post.authorId);
              if (authorUser) handleSelectUser(authorUser);
            }}
            className="flex items-center gap-3 cursor-pointer group min-w-0"
          >
            <div className="w-10 h-10 rounded-full bg-stone-700 overflow-hidden flex items-center justify-center text-white font-bold shrink-0">
              {post.authorAvatar ? (
                <img
                  src={post.authorAvatar}
                  alt={post.authorName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <span>{post.authorName.charAt(0).toUpperCase()}</span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-sm group-hover:text-[#667eea] transition-colors truncate">
                  {post.authorName}
                </span>
                {(post.authorKarma || 0) >= 1500 && (
                  <span title={post.authorBadge || 'Verificado'} className="inline-flex">
                    <BadgeCheck className="w-3.5 h-3.5 text-[#667eea] shrink-0" />
                  </span>
                )}
                <span className={`text-xs truncate ${mutedText}`}>{post.authorHandle}</span>
                <span className={`text-xs ${subtleText}`}>·</span>
                <span className={`text-xs ${subtleText}`} title={formatFullTimestamp(post.createdAt)}>
                  {formatTimeAgo(post.createdAt)}
                </span>
              </div>

              <div className={`flex items-center gap-1.5 text-[11px] mt-0.5 flex-wrap ${subtleText}`}>
                <span>{post.category}</span>
                {post.communityName && (
                  <>
                    <span>·</span>
                    <span className="text-[#667eea] font-medium">{post.communityName}</span>
                  </>
                )}
                {post.replyPolicy && post.replyPolicy !== 'everyone' && (
                  <>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-[10px]">
                      <Lock className="w-2.5 h-2.5" />
                      {post.replyPolicy === 'following' ? 'Seguidos respondem' : 'Mencionados respondem'}
                    </span>
                  </>
                )}
                {post.isEdited && <span className="italic">(editado)</span>}
              </div>
            </div>
          </div>

          {/* Post "..." Overflow Menu */}
          {!isEditingThis && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setOpenPostMenuId(isMenuOpen ? null : post.id)}
                className={`min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center ${
                  isLight ? 'hover:bg-stone-100 text-stone-500' : 'hover:bg-stone-800 text-stone-400'
                } cursor-pointer`}
                aria-label="Mais opções"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {isMenuOpen && (
                <div
                  className={`absolute right-0 top-9 z-30 w-52 ${cardBg} border rounded-xl shadow-2xl py-1.5 text-xs`}
                >
                  <button
                    type="button"
                    onClick={() => handleCopyPostLink(post)}
                    className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 ${
                      isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                    } cursor-pointer`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar link da publicação</span>
                  </button>

                  {isOwner ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleTogglePinPost(post)}
                        className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 ${
                          isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                        } cursor-pointer`}
                      >
                        <Pin className="w-3.5 h-3.5 text-[#667eea]" />
                        <span>{isPinned ? 'Desafixar do perfil' : 'Fixar no perfil'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEditPost(post)}
                        className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 ${
                          isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                        } cursor-pointer`}
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Editar publicação</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-red-400 ${
                          isLight ? 'hover:bg-red-50' : 'hover:bg-red-950/40'
                        } cursor-pointer`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir publicação</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const target = usersList.find((u) => u.uid === post.authorId);
                          if (target) handleToggleFollow(target);
                          setOpenPostMenuId(null);
                        }}
                        className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 ${
                          isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                        } cursor-pointer`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{isFollowingAuthor ? `Deixar de seguir ${post.authorHandle}` : `Seguir ${post.authorHandle}`}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMuteUser(post.authorId, post.authorName)}
                        className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-amber-400 ${
                          isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                        } cursor-pointer`}
                      >
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>Silenciar {post.authorHandle}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlockUser(post.authorId, post.authorName)}
                        className={`w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-red-400 ${
                          isLight ? 'hover:bg-red-50' : 'hover:bg-red-950/40'
                        } cursor-pointer`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Bloquear {post.authorHandle}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Inline Edit vs Content Body */}
        {isEditingThis ? (
          <div className={`${subSurface} border rounded-xl p-3 space-y-2`}>
            <textarea
              rows={2}
              maxLength={127}
              value={editingPostText}
              onChange={(e) => setEditingPostText(e.target.value)}
              className="w-full bg-transparent text-sm focus:outline-none resize-none"
            />
            <input
              type="text"
              value={editingPostLink}
              onChange={(e) => setEditingPostLink(e.target.value)}
              placeholder="Link opcional (https://... ou ?uid=...)"
              className={`w-full border ${borderColor} rounded-lg px-2.5 py-1.5 text-xs bg-transparent focus:outline-none`}
            />
            <div className="flex items-center justify-between pt-1">
              <span className={`text-[11px] font-mono ${mutedText}`}>{editingPostText.length}/127</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPostId(null)}
                  className="text-xs px-3 py-1 rounded-lg bg-stone-700/50 hover:bg-stone-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit || !editingPostText.trim() || editingPostText.length > 127}
                  onClick={() => handleSaveEditPost(post)}
                  className="text-xs font-bold text-white px-3 py-1 rounded-lg bg-[#667eea] hover:bg-[#5a6fd6] disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingEdit ? 'Salvando...' : 'Salvar'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : isSensitiveMasked ? (
          <div className={`${subSurface} border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
            <div className="flex items-center gap-2.5 text-xs">
              <EyeOff className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Conteúdo marcado como sensível ou spoiler pelo autor.</span>
            </div>
            <button
              type="button"
              onClick={() => setRevealedSensitiveIds((prev) => [...prev, post.id])}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-stone-800 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Revelar</span>
            </button>
          </div>
        ) : (
          <>
            <p className={`${postTextSize} leading-relaxed break-words font-serif`}>
              {renderPostContent(post.content)}
            </p>

            {/* Attached Image Media */}
            {post.media && (
              <div className={`relative rounded-xl overflow-hidden border ${borderColor}`}>
                <img
                  src={post.media}
                  alt={post.mediaAlt || `Mídia publicada por ${post.authorName}`}
                  className="w-full max-h-[380px] object-cover"
                  onError={(e) => {
                    (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                  }}
                />
                {post.mediaAlt && (
                  <span
                    className="absolute bottom-2 left-2 bg-black/75 text-white text-[10px] font-mono px-2 py-0.5 rounded"
                    title={post.mediaAlt}
                  >
                    ALT
                  </span>
                )}
              </div>
            )}

            {/* Interactive Poll */}
            {post.poll && post.poll.options?.length >= 2 && (
              <div className={`${subSurface} border rounded-xl p-3 space-y-2`}>
                {post.poll.options.map((opt) => {
                  const optVotes = opt.votes?.length || 0;
                  const pct = totalPollVotes > 0 ? Math.round((optVotes / totalPollVotes) * 100) : 0;
                  const isMyVote = myVotedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleVotePoll(post, opt.id)}
                      className={`w-full relative overflow-hidden border rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isMyVote
                          ? 'border-[#667eea] font-bold'
                          : `${borderColor} hover:border-[#667eea]/60`
                      }`}
                    >
                      <div
                        className={`absolute inset-y-0 left-0 ${
                          isMyVote ? 'bg-[#667eea]/25' : 'bg-stone-500/15'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          {isMyVote && <Check className="w-3.5 h-3.5 text-[#667eea]" />}
                          <span>{opt.label}</span>
                        </span>
                        <span className="font-mono text-[11px]">{pct}%</span>
                      </div>
                    </button>
                  );
                })}
                <p className={`text-[11px] font-mono ${subtleText}`}>
                  {totalPollVotes} {totalPollVotes === 1 ? 'voto' : 'votos'} · Clique para votar
                </p>
              </div>
            )}

            {/* Quoted Post */}
            {post.quotedPost && (
              <div className={`${subSurface} border rounded-xl p-3 space-y-1.5 text-xs`}>
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="font-bold">{post.quotedPost.authorName}</span>
                  <span className={mutedText}>{post.quotedPost.authorHandle}</span>
                  <span className={subtleText}>· {formatTimeAgo(post.quotedPost.createdAt)}</span>
                </div>
                <p className={`font-serif text-xs sm:text-sm ${mutedText}`}>{post.quotedPost.content}</p>
              </div>
            )}

            {/* Shared Article Embed Card */}
            {settings.showLinkPreviews && post.sharedArticle && renderSharedArticleCard(post.sharedArticle)}

            {/* Link preview card */}
            {settings.showLinkPreviews && post.link && (
              post.link.startsWith('/?uid=') || post.link.startsWith('?uid=') ? (
                <button
                  type="button"
                  onClick={() => {
                    const uidParam = post.link!.split('uid=')[1]?.split('&')[0];
                    if (uidParam && onNavigateUid) onNavigateUid(decodeURIComponent(uidParam));
                  }}
                  className={`w-full text-left block ${subSurface} border hover:border-amber-500/60 p-3 rounded-xl transition-colors text-xs font-mono group cursor-pointer`}
                >
                  <div className="flex items-center justify-between gap-2 group-hover:text-amber-400">
                    <span className="truncate">Referência interna: {post.link}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </div>
                </button>
              ) : (
                <a
                  href={post.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block ${subSurface} border p-3 rounded-xl transition-colors text-xs font-mono group hover:border-[#667eea]/60`}
                >
                  <div className={`flex items-center justify-between gap-2 ${mutedText} group-hover:text-[#667eea]`}>
                    <span className="truncate">{post.link}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </div>
                </a>
              )
            )}
          </>
        )}

        {/* Bottom Interaction Bar */}
        <div className={`flex items-center justify-between pt-2 border-t ${borderColor} text-xs ${mutedText} font-mono`}>
          <button
            type="button"
            onClick={() => handleOpenCommentsModal(post)}
            className="min-h-[36px] flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:text-sky-400 hover:bg-sky-500/10 transition-colors cursor-pointer"
            title="Respostas"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{post.commentsCount}</span>
          </button>

          {/* Repost / Quote Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenRepostMenuId(isRepostMenuOpen ? null : post.id)}
              className={`min-h-[36px] flex items-center gap-1.5 py-1 px-2.5 rounded-lg transition-colors cursor-pointer ${
                isReposted
                  ? 'text-emerald-400 font-bold bg-emerald-500/10'
                  : 'hover:text-emerald-400 hover:bg-emerald-500/10'
              }`}
              title="Repostar ou Citar"
            >
              <Repeat2 className="w-4 h-4" />
              <span>{post.sharesCount}</span>
            </button>

            {isRepostMenuOpen && (
              <div className={`absolute bottom-10 left-0 z-30 w-44 ${cardBg} border rounded-xl shadow-2xl py-1 text-xs font-sans`}>
                <button
                  type="button"
                  onClick={() => handleDirectRepost(post)}
                  className={`w-full px-3 py-2 text-left flex items-center gap-2 ${
                    isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                  } cursor-pointer`}
                >
                  <Repeat2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Repostar agora</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuotePost(post)}
                  className={`w-full px-3 py-2 text-left flex items-center gap-2 ${
                    isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                  } cursor-pointer`}
                >
                  <Quote className="w-3.5 h-3.5 text-[#667eea]" />
                  <span>Citar postagem</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyPostLink(post)}
                  className={`w-full px-3 py-2 text-left flex items-center gap-2 ${
                    isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800'
                  } cursor-pointer`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copiar link</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleToggleLike(post)}
            className={`min-h-[36px] flex items-center gap-1.5 py-1 px-2.5 rounded-lg transition-colors cursor-pointer ${
              isLiked ? 'text-rose-500 font-bold bg-rose-500/10' : 'hover:text-rose-400 hover:bg-rose-500/10'
            }`}
            title="Curtir"
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{post.likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleSave(post)}
            className={`min-h-[36px] flex items-center gap-1.5 py-1 px-2.5 rounded-lg transition-colors cursor-pointer ${
              isSaved ? 'text-amber-400 font-bold bg-amber-400/10' : 'hover:text-amber-400 hover:bg-amber-400/10'
            }`}
            title="Salvar nos Favoritos"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span className="hidden sm:inline">{isSaved ? 'Salvo' : 'Salvar'}</span>
          </button>
        </div>
      </article>
    );
  };

  const myCoverGradient =
    BEMTEVI_COVER_PRESETS.find((p) => p.id === (myUser.coverPreset || 'indigo-amber'))?.gradient ||
    BEMTEVI_COVER_PRESETS[0].gradient;

  const myPostsList = useMemo(
    () => posts.filter((p) => p.authorId === myUser.uid),
    [posts, myUser.uid]
  );

  const myLikedPosts = useMemo(
    () => posts.filter((p) => p.likedBy.includes(myUser.uid)),
    [posts, myUser.uid]
  );

  const myMediaPosts = useMemo(
    () => myPostsList.filter((p) => Boolean(p.media || p.sharedArticle || p.poll)),
    [myPostsList]
  );

  const navItems: Array<{ id: BemteviTab; label: string; icon: React.ComponentType<any>; badge?: number }> = [
    { id: 'feed', label: 'Início', icon: Home },
    { id: 'explore', label: t.explore, icon: Search },
    { id: 'notifications', label: t.notifications, icon: Bell, badge: unreadNotifsCount },
    { id: 'messages', label: t.messages, icon: MessageCircle },
    { id: 'communities', label: t.communities, icon: Users },
    { id: 'saved', label: t.saved, icon: Bookmark },
    { id: 'profile', label: t.myProfile, icon: UserIcon },
    { id: 'settings', label: t.settings, icon: SettingsIcon }
  ];

  return (
    <div className={`min-h-screen ${pageBg} font-sans pb-24 lg:pb-16 ${settings.reduceMotion ? '' : 'animate-fade-in'}`}>
      {/* ======================================================== */}
      {/* 1. COMPACT TOP HEADER                                    */}
      {/* ======================================================== */}
      <div className={`${cardBg} border-b px-4 py-2.5 text-xs sticky top-0 z-30 backdrop-blur-md bg-opacity-95`}>
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#667eea] to-[#764ba2] flex items-center justify-center text-white text-sm shrink-0">
              🐦
            </div>
            <span className="font-editorial font-bold text-base tracking-tight">Bem-Te-Vi</span>
            <span className={`hidden sm:inline ${mutedText} text-[11px]`}>
              · {t.appSlogan}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('communities');
                setActiveCommunityView(null);
              }}
              className={`lg:hidden min-h-[36px] min-w-[36px] px-2.5 rounded-full border ${borderColor} flex items-center justify-center cursor-pointer ${
                activeTab === 'communities' ? 'bg-[#667eea] text-white border-[#667eea]' : ''
              }`}
              title="Comunidades"
            >
              <Users className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('saved');
                setActiveCommunityView(null);
              }}
              className={`lg:hidden min-h-[36px] min-w-[36px] px-2.5 rounded-full border ${borderColor} flex items-center justify-center cursor-pointer ${
                activeTab === 'saved' ? 'bg-[#667eea] text-white border-[#667eea]' : ''
              }`}
              title="Salvos"
            >
              <Bookmark className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('profile');
                setActiveCommunityView(null);
              }}
              className={`lg:hidden min-h-[36px] min-w-[36px] px-2.5 rounded-full border ${borderColor} flex items-center justify-center cursor-pointer ${
                activeTab === 'profile' ? 'bg-[#667eea] text-white border-[#667eea]' : ''
              }`}
              title="Meu Perfil"
            >
              <UserIcon className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`min-h-[36px] min-w-[36px] relative px-2.5 rounded-full border ${borderColor} flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'notifications' ? 'bg-[#667eea] text-white border-[#667eea]' : ''
              }`}
              title="Notificações"
            >
              <Bell className="w-3.5 h-3.5" />
              {unreadNotifsCount > 0 && (
                <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 rounded-full">
                  {unreadNotifsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`min-h-[36px] px-3 rounded-full border ${borderColor} flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                activeTab === 'settings' ? 'bg-[#667eea] text-white border-[#667eea]' : ''
              }`}
              title="Configurações da Rede Social"
            >
              <SettingsIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.settings}</span>
            </button>

            <div className="hidden md:flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 px-2.5 py-1 rounded-full text-[11px] font-bold">
              <Award className="w-3.5 h-3.5" />
              <span>{myUser.karma} Karma</span>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. MAIN 3-COLUMN SOCIAL NETWORK LAYOUT                   */}
      {/* ======================================================== */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: NAVIGATION RAIL (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4">
          <div className={`${cardBg} border rounded-2xl p-3.5 shadow-md sticky top-16 space-y-1.5`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id && !activeCommunityView;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setActiveCommunityView(null);
                  }}
                  className={`w-full min-h-[42px] flex items-center justify-between px-3.5 py-2 rounded-xl font-medium text-sm transition-colors text-left cursor-pointer ${
                    isActive
                      ? 'bg-[#667eea] text-white shadow font-semibold'
                      : isLight
                      ? 'text-stone-700 hover:bg-stone-100'
                      : 'text-stone-300 hover:bg-stone-800/70 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-white text-[#667eea]' : 'bg-rose-500 text-white'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className={`pt-3 mt-2 border-t ${borderColor} space-y-2`}>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('feed');
                  setActiveCommunityView(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setTimeout(() => composerRef.current?.focus(), 120);
                }}
                className="w-full min-h-[42px] bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:opacity-95 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Publicação</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!ensureLoggedInToPost('criar uma comunidade')) return;
                  setIsCreateCommunityModalOpen(true);
                }}
                className={`w-full min-h-[38px] ${subSurface} border rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer`}
              >
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.createCommunity}</span>
              </button>
            </div>

            {/* Mini Profile Card in Sidebar */}
            <div
              onClick={() => setActiveTab('profile')}
              className={`mt-3 pt-3 border-t ${borderColor} flex items-center gap-2.5 p-2 rounded-xl cursor-pointer ${
                isLight ? 'hover:bg-stone-100' : 'hover:bg-stone-800/50'
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#667eea] to-[#764ba2] flex items-center justify-center text-white font-bold text-xs overflow-hidden shrink-0">
                {myUser.avatar ? (
                  <img src={myUser.avatar} alt={myUser.name} className="w-full h-full object-cover" />
                ) : (
                  myUser.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold truncate flex items-center gap-1">
                  <span className="truncate">{myUser.name}</span>
                  {settings.isPrivateAccount && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                </p>
                <p className={`text-[11px] font-mono truncate ${mutedText}`}>{myUser.handle}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN: ACTIVE CONTENT */}
        <main className="lg:col-span-6 space-y-4">
          {/* COMMUNITY BANNER HEADER */}
          {activeCommunityView && (
            <div className={`${cardBg} border-2 border-[#667eea]/40 rounded-2xl p-5 shadow-lg`}>
              <button
                type="button"
                onClick={() => setActiveCommunityView(null)}
                className={`mb-3 text-xs font-mono ${mutedText} hover:text-[#667eea] flex items-center gap-1 cursor-pointer`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao Feed Geral</span>
              </button>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl ${subSurface} border flex items-center justify-center text-2xl`}>
                    {activeCommunityView.icon}
                  </div>
                  <div>
                    <h2 className="font-editorial text-xl font-bold">{activeCommunityView.name}</h2>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>{activeCommunityView.description}</p>
                    <div className={`flex items-center gap-2 text-[11px] font-mono ${subtleText} mt-2`}>
                      <span>{activeCommunityView.membersCount} membros</span>
                      <span>·</span>
                      <span>{activeCommunityView.postsCount} posts</span>
                      <span>·</span>
                      <span className="text-amber-400">{activeCommunityView.category}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleJoinCommunity(activeCommunityView)}
                  className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-bold uppercase cursor-pointer ${
                    activeCommunityView.members.includes(myUser.uid)
                      ? 'bg-stone-800 text-stone-300 border border-stone-700'
                      : 'bg-[#667eea] hover:bg-[#5a6fd6] text-white'
                  }`}
                >
                  {activeCommunityView.members.includes(myUser.uid) ? 'Participando' : 'Participar'}
                </button>
              </div>
            </div>
          )}

          {/* VIEW 1: FEED & COMPOSER */}
          {activeTab === 'feed' && (
            <>
              {/* COMPOSER */}
              {!isAuthenticated ? (
                <div className={`${cardBg} border rounded-2xl p-5 shadow-md space-y-3 text-left`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-editorial text-base font-bold">
                          Login necessário para postar no Bem-Te-Vi
                        </h3>
                        <p className={`text-xs leading-relaxed ${mutedText}`}>
                          {isGuestSession
                            ? 'Você está navegando no modo Convidado (somente leitura). Entre com sua conta Google para publicar, votar em enquetes, comentar ou editar seu perfil.'
                            : 'Visitantes podem ler todo o feed livremente, mas apenas usuários autenticados podem publicar e interagir no Bem-Te-Vi.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRequestLogin?.()}
                      className="min-h-[42px] shrink-0 bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:opacity-90 text-white px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Entrar para Postar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className={`${cardBg} border rounded-2xl p-4 shadow-md`}>
                  <form onSubmit={handleCreatePost} className="space-y-3">
                    <div className="flex gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#667eea] to-[#764ba2] flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                        {myUser.avatar ? (
                          <img src={myUser.avatar} alt={myUser.name} className="w-full h-full object-cover" />
                        ) : (
                          myUser.name.charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <textarea
                          ref={composerRef}
                          rows={2}
                          maxLength={127}
                          value={composerText}
                          onChange={(e) => setComposerText(e.target.value)}
                          placeholder={t.placeholderPost}
                          className="w-full bg-transparent placeholder-stone-500 text-sm sm:text-base focus:outline-none resize-none"
                        />

                        {/* Quoted Post Draft */}
                        {quotedPost && (
                          <div className={`${subSurface} border rounded-xl p-2.5 text-xs flex items-start justify-between gap-2`}>
                            <div className="min-w-0">
                              <span className="text-[10px] font-mono text-[#667eea] font-bold block">
                                Citando {quotedPost.authorName} ({quotedPost.authorHandle})
                              </span>
                              <p className={`truncate ${mutedText}`}>{quotedPost.content}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setQuotedPost(null)}
                              className="text-stone-400 hover:text-red-400 p-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {/* Attached Article Preview */}
                        {attachedArticle && (
                          <div className={`${subSurface} border border-amber-500/50 rounded-xl p-2.5 text-xs flex items-start justify-between gap-3`}>
                            <div className="space-y-0.5 overflow-hidden text-left">
                              <span className="text-amber-400 font-mono font-bold text-[10px] uppercase">
                                Artigo Vinculado · UID: {attachedArticle.id}
                              </span>
                              <h5 className="font-editorial font-bold text-xs truncate">
                                {attachedArticle.titulo}
                              </h5>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setAttachedArticle(null);
                                if (onClearInitialSharedArticle) onClearInitialSharedArticle();
                              }}
                              className="text-stone-400 hover:text-red-400 p-1 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {/* Media Image Drawer */}
                        {showMediaDrawer && (
                          <div className={`${subSurface} border rounded-xl p-3 space-y-2 text-xs`}>
                            <div className="flex items-center justify-between">
                              <span className="font-semibold flex items-center gap-1.5">
                                <ImageIcon className="w-3.5 h-3.5 text-[#667eea]" />
                                <span>Mídia da Publicação</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowMediaDrawer(false);
                                  setComposerMedia('');
                                  setComposerMediaAlt('');
                                }}
                                className="text-stone-400 hover:text-red-400 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={composerMedia.startsWith('data:') ? '' : composerMedia}
                                onChange={(e) => setComposerMedia(e.target.value)}
                                placeholder={composerMedia.startsWith('data:') ? 'Imagem carregada do dispositivo' : 'Cole a URL da imagem (https://...)'}
                                className={`flex-1 border ${borderColor} rounded-lg px-2.5 py-1.5 text-xs bg-transparent focus:outline-none`}
                              />
                              <button
                                type="button"
                                onClick={() => mediaUploadRef.current?.click()}
                                className="px-3 py-1.5 rounded-lg bg-[#667eea] text-white font-semibold cursor-pointer"
                              >
                                Enviar
                              </button>
                            </div>
                            <input
                              type="text"
                              maxLength={160}
                              value={composerMediaAlt}
                              onChange={(e) => setComposerMediaAlt(e.target.value)}
                              placeholder={
                                settings.requireAltText
                                  ? 'Descrição ALT obrigatória para acessibilidade...'
                                  : 'Descrição alternativa (ALT) opcional...'
                              }
                              className={`w-full border ${borderColor} rounded-lg px-2.5 py-1.5 text-xs bg-transparent focus:outline-none`}
                            />
                            {composerMedia && (
                              <img
                                src={composerMedia}
                                alt={composerMediaAlt || 'Prévia'}
                                className="max-h-40 rounded-lg object-cover border border-stone-700"
                              />
                            )}
                          </div>
                        )}
                        <input
                          ref={mediaUploadRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleComposerMediaUpload}
                        />

                        {/* Poll Builder */}
                        {showPollBuilder && (
                          <div className={`${subSurface} border rounded-xl p-3 space-y-2 text-xs`}>
                            <div className="flex items-center justify-between">
                              <span className="font-semibold flex items-center gap-1.5">
                                <BarChart2 className="w-3.5 h-3.5 text-[#667eea]" />
                                <span>Enquete Interativa</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowPollBuilder(false);
                                  setPollOptions(['', '']);
                                }}
                                className="text-stone-400 hover:text-red-400 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {pollOptions.map((opt, idx) => (
                              <div key={idx} className="flex gap-2">
                                <input
                                  type="text"
                                  maxLength={40}
                                  value={opt}
                                  onChange={(e) => {
                                    const next = [...pollOptions];
                                    next[idx] = e.target.value;
                                    setPollOptions(next);
                                  }}
                                  placeholder={`Opção ${idx + 1}`}
                                  className={`flex-1 border ${borderColor} rounded-lg px-2.5 py-1.5 text-xs bg-transparent focus:outline-none`}
                                />
                                {pollOptions.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                                    className="text-stone-400 hover:text-red-400 px-1.5 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                            {pollOptions.length < 4 && (
                              <button
                                type="button"
                                onClick={() => setPollOptions([...pollOptions, ''])}
                                className="text-[#667eea] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Adicionar opção</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* Optional Link Input */}
                        {showLinkInput && (
                          <div>
                            <div className={`flex items-center gap-2 border ${borderColor} rounded-lg px-2.5 py-1.5`}>
                              <LinkIcon className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                              <input
                                type="text"
                                placeholder={t.linkPlaceholder}
                                value={composerLink}
                                onChange={(e) => {
                                  setComposerLink(e.target.value);
                                  if (composerLinkError) setComposerLinkError(null);
                                }}
                                className="w-full bg-transparent text-xs focus:outline-none"
                              />
                            </div>
                            {composerLinkError && (
                              <p className="text-[11px] font-mono text-red-400 mt-1 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3 shrink-0" />
                                <span>{composerLinkError}</span>
                              </p>
                            )}
                          </div>
                        )}

                        {/* Quick Emoji Picker */}
                        {showEmojiPicker && (
                          <div className={`${subSurface} border rounded-xl p-2 flex flex-wrap gap-1.5`}>
                            {QUICK_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  setComposerText((prev) => (prev + emoji).slice(0, 127));
                                  setShowEmojiPicker(false);
                                }}
                                className="w-8 h-8 rounded-lg hover:bg-[#667eea]/20 flex items-center justify-center text-base cursor-pointer"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Composer Footer */}
                    <div className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t ${borderColor}`}>
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setShowMediaDrawer((v) => !v)}
                          className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer ${
                            showMediaDrawer ? 'bg-[#667eea]/20 text-[#667eea]' : `${mutedText} hover:text-[#667eea]`
                          }`}
                          title="Anexar imagem"
                        >
                          <ImageIcon className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowPollBuilder((v) => !v)}
                          className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer ${
                            showPollBuilder ? 'bg-[#667eea]/20 text-[#667eea]' : `${mutedText} hover:text-[#667eea]`
                          }`}
                          title="Criar enquete"
                        >
                          <BarChart2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowEmojiPicker((v) => !v)}
                          className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer ${
                            showEmojiPicker ? 'bg-[#667eea]/20 text-[#667eea]' : `${mutedText} hover:text-[#667eea]`
                          }`}
                          title="Inserir emoji"
                        >
                          <Smile className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowLinkInput((v) => !v)}
                          className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer ${
                            showLinkInput || composerLink ? 'bg-[#667eea]/20 text-[#667eea]' : `${mutedText} hover:text-[#667eea]`
                          }`}
                          title="Anexar link"
                        >
                          <LinkIcon className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsArticlePickerOpen(true)}
                          className={`min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                            attachedArticle ? 'bg-amber-500/20 text-amber-400' : `${mutedText} hover:text-amber-400`
                          }`}
                          title="Anexar artigo do acervo"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Artigo</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setComposerIsSensitive((v) => !v)}
                          className={`min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                            composerIsSensitive ? 'bg-amber-500/20 text-amber-400' : `${mutedText} hover:text-amber-400`
                          }`}
                          title="Marcar como conteúdo sensível / spoiler"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Spoiler</span>
                        </button>

                        <select
                          value={composerCategory}
                          onChange={(e) => setComposerCategory(e.target.value as BemteviCategory)}
                          className={`${subSurface} border text-[11px] rounded-lg px-2 py-1 focus:outline-none`}
                        >
                          {BEMTEVI_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>

                        <select
                          value={composerReplyPolicy}
                          onChange={(e) => setComposerReplyPolicy(e.target.value as BemteviReplyPolicy)}
                          className={`${subSurface} border text-[11px] rounded-lg px-2 py-1 focus:outline-none max-w-[120px]`}
                          title="Quem pode responder"
                        >
                          <option value="everyone">Todos respondem</option>
                          <option value="following">Quem sigo</option>
                          <option value="mentioned">Mencionados</option>
                        </select>

                        {communities.length > 0 && (
                          <select
                            value={composerCommunityId}
                            onChange={(e) => setComposerCommunityId(e.target.value)}
                            className={`${subSurface} border text-[11px] rounded-lg px-2 py-1 focus:outline-none max-w-[120px] truncate`}
                          >
                            <option value="">Feed Geral</option>
                            {communities.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="flex items-center gap-3 ml-auto">
                        <span
                          className={`text-xs font-mono font-bold ${
                            composerText.length >= 120
                              ? 'text-red-400'
                              : composerText.length >= 100
                              ? 'text-amber-400'
                              : mutedText
                          }`}
                        >
                          {composerText.length}/127
                        </span>

                        <button
                          type="submit"
                          disabled={isSubmittingPost || !composerText.trim() || composerText.length > 127}
                          className="min-h-[38px] bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:opacity-95 disabled:opacity-50 text-white px-4 py-1.5 rounded-full font-bold text-xs uppercase tracking-wider shadow cursor-pointer"
                        >
                          {isSubmittingPost ? 'Publicando...' : t.postButton}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {/* TIMELINE TABS: Para Você | Seguindo | Mais Recentes | Minhas */}
              <div className={`${cardBg} border rounded-2xl p-3 shadow-sm space-y-3`}>
                <div className={`flex flex-wrap items-center justify-between gap-2 border-b ${borderColor} pb-2`}>
                  <div className="flex items-center gap-1 flex-wrap">
                    {[
                      { id: 'forYou', label: t.forYou },
                      { id: 'following', label: t.followingTab },
                      { id: 'latest', label: t.latest },
                      { id: 'myPosts', label: t.myPosts }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFeedFilter(tab.id as any)}
                        className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          feedFilter === tab.id
                            ? 'bg-[#667eea] text-white'
                            : `${mutedText} hover:text-[#667eea]`
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setOnlyWithArticles((v) => !v)}
                      className={`min-h-[34px] px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
                        onlyWithArticles ? 'bg-amber-500/20 text-amber-400' : `${mutedText} hover:text-amber-400`
                      }`}
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Com Artigos</span>
                    </button>
                  </div>

                  <span className={`text-[11px] font-mono ${subtleText}`}>
                    {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
                  </span>
                </div>

                {selectedTagFilter && (
                  <div className="flex items-center justify-between bg-[#667eea]/15 border border-[#667eea]/40 rounded-xl px-3 py-1.5 text-xs font-mono">
                    <span>
                      Filtrando por: <strong>{selectedTagFilter}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTagFilter(null)}
                      className="flex items-center gap-1 text-[11px] cursor-pointer hover:underline"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Limpar</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1 rounded-full whitespace-nowrap text-[11px] font-medium cursor-pointer ${
                      selectedCategory === 'all' ? 'bg-[#667eea] text-white' : `${subSurface} border ${mutedText}`
                    }`}
                  >
                    Todos
                  </button>
                  {BEMTEVI_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1 rounded-full whitespace-nowrap text-[11px] font-medium cursor-pointer ${
                        selectedCategory === cat ? 'bg-[#667eea] text-white' : `${subSurface} border ${mutedText}`
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* POSTS LIST */}
              <div className="space-y-3">
                {isLoadingData ? (
                  <div className={`${cardBg} border rounded-2xl p-10 text-center font-mono text-xs flex flex-col items-center gap-3 ${mutedText}`}>
                    <div className="w-6 h-6 border-2 border-stone-600 border-t-[#667eea] rounded-full animate-spin" />
                    <p>Sincronizando feed com o banco de dados...</p>
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className={`${cardBg} border rounded-2xl p-10 text-center font-mono text-xs space-y-2 ${mutedText}`}>
                    <p>
                      {feedFilter === 'following'
                        ? 'Nenhuma postagem recente das contas que você segue.'
                        : 'Nenhuma postagem encontrada para os filtros selecionados.'}
                    </p>
                    {(selectedTagFilter || selectedCategory !== 'all' || onlyWithArticles || feedFilter === 'following') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTagFilter(null);
                          setSelectedCategory('all');
                          setOnlyWithArticles(false);
                          setFeedFilter('forYou');
                        }}
                        className="text-[#667eea] hover:underline cursor-pointer"
                      >
                        Ver feed completo (Para Você)
                      </button>
                    )}
                  </div>
                ) : (
                  filteredPosts.map((post) => renderPostCard(post))
                )}
              </div>
            </>
          )}

          {/* VIEW 2: EXPLORAR */}
          {activeTab === 'explore' && (
            <div className="space-y-4">
              <div className={`${cardBg} border rounded-2xl p-4 shadow-md space-y-3`}>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={exploreQuery}
                    onChange={(e) => setExploreQuery(e.target.value)}
                    placeholder="Pesquisar posts, @usuários, #tags e comunidades..."
                    className={`w-full ${subSurface} border rounded-xl pl-9 pr-4 py-2.5 text-xs focus:outline-none focus:border-[#667eea]`}
                  />
                </div>

                <div className="flex items-center gap-2 text-xs font-mono flex-wrap">
                  {(['all', 'posts', 'users', 'communities'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setExploreFilter(filter)}
                      className={`px-3 py-1 rounded-lg cursor-pointer ${
                        exploreFilter === filter
                          ? 'bg-[#667eea] text-white font-bold'
                          : `${subSurface} border ${mutedText}`
                      }`}
                    >
                      {filter === 'all'
                        ? 'Todos'
                        : filter === 'posts'
                        ? 'Postagens'
                        : filter === 'users'
                        ? 'Pessoas'
                        : 'Comunidades'}
                    </button>
                  ))}
                </div>
              </div>

              {exploreQuery.trim() ? (
                <div className="space-y-4">
                  {(exploreFilter === 'all' || exploreFilter === 'posts') && (
                    <div className="space-y-3">
                      <h4 className={`text-xs font-mono font-bold uppercase tracking-wider ${mutedText}`}>
                        Postagens
                      </h4>
                      {posts
                        .filter(
                          (p) =>
                            !settings.blockedUserIds.includes(p.authorId) &&
                            (p.content.toLowerCase().includes(exploreQuery.toLowerCase().trim()) ||
                              p.authorHandle.toLowerCase().includes(exploreQuery.toLowerCase().trim()) ||
                              (p.tags || []).some((tg) => tg.toLowerCase().includes(exploreQuery.toLowerCase().trim())))
                        )
                        .map((post) => renderPostCard(post))}
                    </div>
                  )}

                  {(exploreFilter === 'all' || exploreFilter === 'users') && (
                    <div className="space-y-2.5">
                      <h4 className={`text-xs font-mono font-bold uppercase tracking-wider ${mutedText}`}>
                        Pessoas
                      </h4>
                      {suggestedUsers
                        .filter(
                          (u) =>
                            u.name.toLowerCase().includes(exploreQuery.toLowerCase().trim()) ||
                            u.handle.toLowerCase().includes(exploreQuery.toLowerCase().trim())
                        )
                        .map((u) => (
                          <div
                            key={u.uid}
                            onClick={() => handleSelectUser(u)}
                            className={`${cardBg} border rounded-xl p-3 flex items-center justify-between cursor-pointer`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-stone-700 flex items-center justify-center font-bold text-xs text-white overflow-hidden shrink-0">
                                {u.avatar ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" /> : u.name.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <h5 className="font-bold text-xs truncate">{u.name}</h5>
                                <span className={`text-[11px] font-mono ${mutedText}`}>{u.handle}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleFollow(u);
                              }}
                              className="text-xs font-semibold px-3 py-1 rounded-full bg-[#667eea] text-white cursor-pointer"
                            >
                              {myUser.following.includes(u.uid) ? 'Seguindo' : 'Seguir'}
                            </button>
                          </div>
                        ))}
                    </div>
                  )}

                  {(exploreFilter === 'all' || exploreFilter === 'communities') && (
                    <div className="space-y-2.5">
                      <h4 className={`text-xs font-mono font-bold uppercase tracking-wider ${mutedText}`}>
                        Comunidades
                      </h4>
                      {communities
                        .filter(
                          (c) =>
                            c.name.toLowerCase().includes(exploreQuery.toLowerCase().trim()) ||
                            c.description.toLowerCase().includes(exploreQuery.toLowerCase().trim())
                        )
                        .map((c) => (
                          <div key={c.id} className={`${cardBg} border rounded-xl p-4 flex items-center justify-between`}>
                            <div>
                              <h5 className="font-bold text-sm">{c.name}</h5>
                              <p className={`text-xs mt-0.5 ${mutedText}`}>{c.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCommunityView(c);
                                setActiveTab('feed');
                              }}
                              className="text-xs font-mono text-[#667eea] hover:underline font-bold cursor-pointer"
                            >
                              Abrir Feed →
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className={`${cardBg} border rounded-2xl p-5 shadow-md space-y-3`}>
                  <h3 className="font-editorial text-lg font-bold flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-500" />
                    <span>Assuntos em Alta na Rede</span>
                  </h3>
                  {trending.length === 0 ? (
                    <p className={`text-xs font-mono py-6 text-center ${mutedText}`}>
                      Publique utilizando #hashtags para gerar tópicos em alta reais.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {trending.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setSelectedTagFilter(item.tag);
                            setActiveTab('feed');
                          }}
                          className={`p-3 ${subSurface} border hover:border-[#667eea] rounded-xl cursor-pointer`}
                        >
                          <div className={`flex items-center justify-between text-[11px] font-mono ${subtleText}`}>
                            <span>{item.category}</span>
                            <span>#{idx + 1}</span>
                          </div>
                          <h4 className="font-bold text-sm mt-0.5">{item.tag}</h4>
                          <p className={`text-[11px] font-mono mt-1 ${mutedText}`}>{item.postsCount} publicações</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: NOTIFICAÇÕES */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className={`${cardBg} border rounded-2xl p-4 shadow-md flex items-center justify-between gap-3`}>
                <div>
                  <h2 className="font-editorial text-xl font-bold flex items-center gap-2">
                    <Bell className="w-5 h-5 text-[#667eea]" />
                    <span>Notificações</span>
                  </h2>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    Curtidas, reposts, respostas, menções e DMs filtrados pelas suas preferências.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllNotifsRead}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#667eea]/15 text-[#667eea] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Marcar lidas</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className={`min-h-[36px] min-w-[36px] rounded-xl border ${borderColor} flex items-center justify-center cursor-pointer`}
                    title="Configurar notificações"
                  >
                    <SettingsIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {!isAuthenticated ? (
                <div className={`${cardBg} border rounded-2xl p-8 text-center space-y-3`}>
                  <Lock className="w-8 h-8 text-amber-400 mx-auto" />
                  <p className="text-sm font-bold">Entre com sua conta para ver suas notificações</p>
                  <button
                    type="button"
                    onClick={() => onRequestLogin?.()}
                    className="bg-[#667eea] text-white px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer"
                  >
                    Fazer Login
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className={`${cardBg} border rounded-2xl p-10 text-center font-mono text-xs ${mutedText}`}>
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p>Nenhuma notificação nova de acordo com seus filtros atuais.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        if (!readNotifIds.includes(notif.id)) {
                          const next = [...readNotifIds, notif.id];
                          setReadNotifIds(next);
                          try {
                            localStorage.setItem(`wzzm_bemtevi_notif_read_${myUser.uid}`, JSON.stringify(next));
                          } catch {
                            //
                          }
                        }
                        if (notif.type === 'dm') {
                          setActiveTab('messages');
                        } else if (notif.postId) {
                          const targetPost = posts.find((p) => p.id === notif.postId);
                          if (targetPost) handleOpenCommentsModal(targetPost);
                        }
                      }}
                      className={`${cardBg} border rounded-2xl p-4 flex items-start gap-3 cursor-pointer transition-colors ${
                        !notif.read ? 'border-[#667eea]/60' : ''
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full bg-[#667eea]/15 flex items-center justify-center shrink-0">
                        {notif.type === 'like' && <Heart className="w-4 h-4 text-rose-500" />}
                        {notif.type === 'repost' && <Repeat2 className="w-4 h-4 text-emerald-400" />}
                        {notif.type === 'comment' && <MessageCircle className="w-4 h-4 text-sky-400" />}
                        {notif.type === 'mention' && <span className="text-sky-400 font-bold text-sm">@</span>}
                        {notif.type === 'dm' && <Send className="w-4 h-4 text-[#667eea]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold">{notif.title}</p>
                          <span className={`text-[11px] font-mono ${subtleText}`}>{formatTimeAgo(notif.createdAt)}</span>
                        </div>
                        <p className={`text-xs mt-1 line-clamp-2 ${mutedText}`}>{notif.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW 4: COMUNIDADES */}
          {activeTab === 'communities' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-2xl font-bold">Comunidades Bem-Te-Vi</h2>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    Grupos temáticos, coletivos de pesquisa e fóruns de colaboração.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!ensureLoggedInToPost('criar uma comunidade')) return;
                    setIsCreateCommunityModalOpen(true);
                  }}
                  className="min-h-[40px] bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Criar Comunidade</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {communities.length === 0 ? (
                  <div className={`${cardBg} border rounded-2xl p-10 text-center font-mono text-xs col-span-1 sm:col-span-2 ${mutedText}`}>
                    Nenhuma comunidade cadastrada ainda. Clique em "Criar Comunidade" para começar.
                  </div>
                ) : (
                  communities.map((comm) => {
                    const isMember = comm.members.includes(myUser.uid);
                    return (
                      <div key={comm.id} className={`${cardBg} border rounded-2xl p-5 shadow-md flex flex-col justify-between space-y-4`}>
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className={`w-11 h-11 rounded-xl ${subSurface} border flex items-center justify-center text-xl`}>
                              {comm.icon}
                            </div>
                            <span className={`text-[10px] font-mono ${subSurface} border px-2 py-0.5 rounded uppercase`}>
                              {comm.category}
                            </span>
                          </div>
                          <h3 className="font-editorial text-lg font-bold mt-3">{comm.name}</h3>
                          <p className={`text-xs mt-1 line-clamp-2 ${mutedText}`}>{comm.description}</p>
                        </div>

                        <div className={`pt-3 border-t ${borderColor} flex items-center justify-between text-xs font-mono`}>
                          <span className={subtleText}>{comm.membersCount} membros</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCommunityView(comm);
                                setActiveTab('feed');
                              }}
                              className="text-[#667eea] hover:underline font-bold text-[11px] cursor-pointer"
                            >
                              Ver Feed →
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleJoinCommunity(comm)}
                              className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase cursor-pointer ${
                                isMember
                                  ? 'bg-stone-800 text-stone-300 border border-stone-700'
                                  : 'bg-[#667eea] text-white'
                              }`}
                            >
                              {isMember ? 'Sair' : 'Entrar'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* VIEW 5: MENSAGENS DIRETAS */}
          {activeTab === 'messages' && !isAuthenticated && (
            <div className={`${cardBg} border rounded-2xl p-8 shadow-md text-center space-y-4`}>
              <Lock className="w-10 h-10 text-amber-400 mx-auto" />
              <h3 className="font-editorial text-xl font-bold">Mensagens Diretas restritas a usuários logados</h3>
              <p className={`text-xs max-w-md mx-auto leading-relaxed ${mutedText}`}>
                Para proteger sua privacidade (LGPD), faça login com sua conta Google para enviar ou visualizar conversas diretas.
              </p>
              <button
                type="button"
                onClick={() => onRequestLogin?.()}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar com Conta</span>
              </button>
            </div>
          )}

          {activeTab === 'messages' && isAuthenticated && (
            <div className={`${cardBg} border rounded-2xl overflow-hidden shadow-md grid grid-cols-1 sm:grid-cols-12 min-h-[520px]`}>
              <div className={`sm:col-span-5 border-b sm:border-b-0 sm:border-r ${borderColor} p-3.5 space-y-3`}>
                <h3 className="font-editorial text-lg font-bold">Mensagens Diretas</h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={dmSearchQuery}
                    onChange={(e) => setDmSearchQuery(e.target.value)}
                    placeholder="Buscar contato..."
                    className={`w-full ${subSurface} border rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none`}
                  />
                </div>

                <div className="space-y-1.5 max-h-[380px] overflow-y-auto">
                  {suggestedUsers
                    .filter(
                      (u) =>
                        !dmSearchQuery.trim() ||
                        u.name.toLowerCase().includes(dmSearchQuery.toLowerCase()) ||
                        u.handle.toLowerCase().includes(dmSearchQuery.toLowerCase())
                    )
                    .map((user) => {
                      const isSelected = activeDmUser?.uid === user.uid;
                      return (
                        <div
                          key={user.uid}
                          onClick={() => setActiveDmUser(user)}
                          className={`p-2.5 rounded-xl flex items-center gap-2.5 cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#667eea] text-white' : `${subSurface} border hover:border-[#667eea]/60`
                          }`}
                        >
                          <div className="w-9 h-9 rounded-full bg-stone-700 flex items-center justify-center font-bold overflow-hidden text-xs text-white shrink-0">
                            {user.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" /> : user.name.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-xs truncate">{user.name}</h4>
                            <p className={`text-[10px] font-mono truncate ${isSelected ? 'text-white/80' : mutedText}`}>
                              {user.handle}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="sm:col-span-7 flex flex-col justify-between p-4">
                {activeDmUser ? (
                  <>
                    <div className={`border-b ${borderColor} pb-3 flex items-center justify-between gap-2`}>
                      <div>
                        <span className="font-bold text-sm">{activeDmUser.name}</span>
                        <span className={`text-[11px] font-mono ml-2 ${mutedText}`}>{activeDmUser.handle}</span>
                      </div>
                      {activeDmUser.showOnlineStatus !== false && settings.showOnlineStatus && (
                        <span className="text-[10px] font-mono text-emerald-400">Disponível</span>
                      )}
                    </div>

                    <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[360px]">
                      {messages
                        .filter(
                          (m) =>
                            (m.senderId === activeDmUser.uid && (m.recipientId === myUser.uid || m.receiverId === myUser.uid)) ||
                            (m.senderId === myUser.uid && (m.recipientId === activeDmUser.uid || m.receiverId === activeDmUser.uid))
                        )
                        .map((m) => {
                          const isMe = m.senderId === myUser.uid;
                          return (
                            <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                              <span className={`text-[10px] font-mono mb-0.5 ${subtleText}`}>
                                {formatTimeAgo(m.createdAt)}
                                {isMe && settings.sendReadReceipts ? ' · ✓✓' : ''}
                              </span>
                              <div
                                className={`max-w-[80%] p-3 rounded-2xl text-xs ${
                                  isMe
                                    ? 'bg-[#667eea] text-white rounded-br-none'
                                    : `${subSurface} border rounded-bl-none`
                                }`}
                              >
                                {m.text}
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {(() => {
                      const dmAllowed = canSendDmToUser(activeDmUser);
                      if (!dmAllowed.allowed) {
                        return (
                          <div className={`pt-3 border-t ${borderColor} text-xs text-amber-400 flex items-center gap-2`}>
                            <Lock className="w-4 h-4 shrink-0" />
                            <span>{dmAllowed.reason}</span>
                          </div>
                        );
                      }
                      return (
                        <form onSubmit={handleSendDirectMessage} className={`pt-3 border-t ${borderColor} flex gap-2`}>
                          <input
                            type="text"
                            placeholder="Digite uma mensagem privada..."
                            value={dmInputText}
                            onChange={(e) => setDmInputText(e.target.value)}
                            className={`flex-1 ${subSurface} border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#667eea]`}
                          />
                          <button
                            type="submit"
                            disabled={!dmInputText.trim()}
                            className="min-h-[38px] bg-[#667eea] hover:bg-[#5a6fd6] disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      );
                    })()}
                  </>
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center text-center text-xs p-8 ${mutedText}`}>
                    <MessageCircle className="w-10 h-10 mb-2 opacity-40 text-[#667eea]" />
                    <p>Selecione um contato ao lado para conversar com privacidade.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 6: SALVOS */}
          {activeTab === 'saved' && (
            <div className="space-y-4">
              <div className={`${cardBg} border rounded-2xl p-4 shadow-md flex items-center justify-between`}>
                <h2 className="font-editorial text-xl font-bold flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-amber-400" />
                  <span>Itens Salvos ({savedPosts.length})</span>
                </h2>
              </div>

              {savedPosts.length === 0 ? (
                <div className={`${cardBg} border rounded-2xl p-10 text-center font-mono text-xs ${mutedText}`}>
                  <Bookmark className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p>Você ainda não salvou nenhuma publicação.</p>
                </div>
              ) : (
                savedPosts.map((post) => renderPostCard(post))
              )}
            </div>
          )}

          {/* VIEW 7: PERFIL */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className={`${cardBg} border rounded-2xl overflow-hidden shadow-lg`}>
                <div className={`h-36 bg-gradient-to-r ${myCoverGradient} relative overflow-hidden`}>
                  {myUser.coverImage && (
                    <img
                      src={myUser.coverImage}
                      alt="Capa do perfil"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="px-5 pb-5 pt-0 relative">
                  <div className="flex flex-wrap items-end justify-between -mt-12 mb-3 gap-3">
                    <div className={`w-24 h-24 rounded-2xl border-4 ${isLight ? 'border-white bg-stone-200' : 'border-[#16161B] bg-stone-800'} overflow-hidden shadow-xl flex items-center justify-center font-bold text-3xl text-white`}>
                      {myUser.avatar ? (
                        <img src={myUser.avatar} alt={myUser.name} className="w-full h-full object-cover" />
                      ) : (
                        myUser.name.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!ensureLoggedInToPost('editar seu perfil')) return;
                          setIsEditProfileModalOpen(true);
                        }}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{t.editProfile}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className={`min-h-[38px] px-3 py-1.5 rounded-full border ${borderColor} text-xs font-semibold cursor-pointer flex items-center gap-1.5`}
                      >
                        <SettingsIcon className="w-3.5 h-3.5" />
                        <span>{t.settings}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-editorial text-2xl font-bold">{myUser.name}</h2>
                    {settings.isPrivateAccount && (
                      <span title="Conta Privada" className="inline-flex">
                        <Lock className="w-4 h-4 text-amber-400" />
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${getKarmaBadgeColor(myUser.level).bg} ${getKarmaBadgeColor(myUser.level).text} ${getKarmaBadgeColor(myUser.level).border}`}>
                      {myUser.level}
                    </span>
                  </div>

                  <p className={`text-xs font-mono mt-0.5 ${mutedText}`}>{myUser.handle}</p>
                  <p className="text-sm mt-3 leading-relaxed max-w-xl">{myUser.bio}</p>

                  {/* Location, Website & Joined */}
                  <div className={`flex flex-wrap items-center gap-4 mt-3 text-xs ${mutedText}`}>
                    {myUser.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{myUser.location}</span>
                      </span>
                    )}
                    {myUser.website && (
                      <a
                        href={myUser.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[#667eea] hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span className="truncate max-w-[200px]">{myUser.website.replace(/^https?:\/\//, '')}</span>
                      </a>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Desde {new Date(myUser.joinedAt).toLocaleDateString(settings.locale, { month: 'short', year: 'numeric' })}</span>
                    </span>
                  </div>

                  {/* Stats */}
                  <div className={`flex items-center gap-6 mt-4 pt-3 border-t ${borderColor} text-xs font-mono`}>
                    <div>
                      <strong className="text-base">{myUser.following.length}</strong>{' '}
                      <span className={mutedText}>{t.following}</span>
                    </div>
                    <div>
                      <strong className="text-base">{myUser.followers.length}</strong>{' '}
                      <span className={mutedText}>{t.followers}</span>
                    </div>
                    <div>
                      <strong className="text-amber-400 text-base">{myUser.karma}</strong>{' '}
                      <span className={mutedText}>Karma</span>
                    </div>
                  </div>
                </div>

                {/* Profile Sub-tabs */}
                <div className={`grid grid-cols-3 border-t ${borderColor} text-xs font-bold`}>
                  {[
                    { id: 'posts', label: `Publicações (${myPostsList.length})` },
                    { id: 'likes', label: `Curtidas (${myLikedPosts.length})` },
                    { id: 'media', label: `Mídia & Artigos (${myMediaPosts.length})` }
                  ].map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setProfileSubTab(pt.id as any)}
                      className={`py-3 text-center transition-colors cursor-pointer border-b-2 ${
                        profileSubTab === pt.id
                          ? 'border-[#667eea] text-[#667eea]'
                          : `border-transparent ${mutedText}`
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Profile Tab Posts */}
              <div className="space-y-3">
                {profileSubTab === 'posts' && (
                  <>
                    {myUser.pinnedPostId &&
                      myPostsList
                        .filter((p) => p.id === myUser.pinnedPostId)
                        .map((pinned) => renderPostCard(pinned, { showPinnedBanner: true }))}
                    {myPostsList
                      .filter((p) => p.id !== myUser.pinnedPostId)
                      .map((p) => renderPostCard(p))}
                    {myPostsList.length === 0 && (
                      <p className={`${cardBg} border rounded-2xl p-8 text-center text-xs font-mono ${mutedText}`}>
                        Você ainda não publicou no Bem-Te-Vi.
                      </p>
                    )}
                  </>
                )}

                {profileSubTab === 'likes' && (
                  myLikedPosts.length === 0 ? (
                    <p className={`${cardBg} border rounded-2xl p-8 text-center text-xs font-mono ${mutedText}`}>
                      Nenhuma publicação curtida ainda.
                    </p>
                  ) : (
                    myLikedPosts.map((p) => renderPostCard(p))
                  )
                )}

                {profileSubTab === 'media' && (
                  myMediaPosts.length === 0 ? (
                    <p className={`${cardBg} border rounded-2xl p-8 text-center text-xs font-mono ${mutedText}`}>
                      Nenhuma imagem, enquete ou artigo publicado ainda.
                    </p>
                  ) : (
                    myMediaPosts.map((p) => renderPostCard(p))
                  )
                )}
              </div>
            </div>
          )}

          {/* VIEW 8: CONFIGURAÇÕES */}
          {activeTab === 'settings' && (
            <BemteviSettingsView
              currentUserProfile={myUser}
              usersList={usersList}
              posts={posts}
              savedPosts={savedPosts}
              communities={communities}
              settings={settings}
              isAuthenticated={isAuthenticated}
              onUpdateSettings={handleUpdateSettings}
              onOpenEditProfile={() => setIsEditProfileModalOpen(true)}
              onRequestLogin={onRequestLogin}
              onOpenLgpdModal={onOpenLgpdModal}
              showToast={showToast}
            />
          )}
        </main>

        {/* RIGHT COLUMN: SEARCH, TRENDS & WHO TO FOLLOW */}
        <aside className="lg:col-span-3 space-y-4">
          {/* Quick Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setExploreQuery(quickSearchQuery);
              setActiveTab('explore');
            }}
            className={`${cardBg} border rounded-2xl p-3 shadow-sm`}
          >
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={quickSearchQuery}
                onChange={(e) => setQuickSearchQuery(e.target.value)}
                placeholder="Buscar no Bem-Te-Vi..."
                className={`w-full ${subSurface} border rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#667eea]`}
              />
            </div>
          </form>

          {/* TRENDING TOPICS */}
          <div className={`${cardBg} border rounded-2xl p-4 shadow-sm space-y-3`}>
            <h3 className={`font-editorial text-base font-bold flex items-center gap-2 border-b ${borderColor} pb-2`}>
              <TrendingUp className="w-4 h-4 text-[#667eea]" />
              <span>{t.trendingTitle}</span>
            </h3>

            <div className="space-y-2.5">
              {trending.length === 0 ? (
                <p className={`text-[11px] font-mono ${mutedText}`}>
                  Publique posts com #hashtags para gerar tópicos em alta reais.
                </p>
              ) : (
                trending.slice(0, 5).map((trend, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      setSelectedTagFilter(trend.tag);
                      setActiveTab('feed');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex items-center justify-between text-xs group cursor-pointer"
                  >
                    <div>
                      <span className={`text-[10px] font-mono uppercase ${subtleText}`}>{trend.category}</span>
                      <h5 className="font-bold group-hover:text-[#667eea] transition-colors">{trend.tag}</h5>
                    </div>
                    <span className={`text-[11px] font-mono ${mutedText}`}>{trend.postsCount}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* WHO TO FOLLOW */}
          <div className={`${cardBg} border rounded-2xl p-4 shadow-sm space-y-3`}>
            <h3 className={`font-editorial text-base font-bold flex items-center gap-2 border-b ${borderColor} pb-2`}>
              <Users className="w-4 h-4 text-emerald-400" />
              <span>{t.suggestionsTitle}</span>
            </h3>

            <div className="space-y-3">
              {suggestedUsers.length === 0 ? (
                <p className={`text-[11px] font-mono ${mutedText}`}>
                  Nenhum outro usuário disponível para sugestão.
                </p>
              ) : (
                suggestedUsers.slice(0, 4).map((u) => {
                  const isFollowing = myUser.following.includes(u.uid);
                  return (
                    <div key={u.uid} className="flex items-center justify-between gap-2">
                      <div
                        onClick={() => handleSelectUser(u)}
                        className="flex items-center gap-2 cursor-pointer group min-w-0"
                      >
                        <div className="w-8 h-8 rounded-full bg-stone-700 flex items-center justify-center font-bold text-xs text-white shrink-0 overflow-hidden">
                          {u.avatar ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" /> : u.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-bold text-xs group-hover:text-[#667eea] truncate">{u.name}</h5>
                          <span className={`text-[10px] font-mono truncate block ${mutedText}`}>{u.handle}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFollow(u)}
                        className={`text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full shrink-0 cursor-pointer ${
                          isFollowing
                            ? `${subSurface} border ${mutedText}`
                            : 'bg-[#667eea] hover:bg-[#5a6fd6] text-white'
                        }`}
                      >
                        {isFollowing ? 'Seguindo' : 'Seguir'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* FOOTER */}
          <div className={`p-2 text-[11px] font-mono ${mutedText} space-y-2 leading-relaxed`}>
            <div className="flex flex-wrap gap-2">
              <a href="https://wazzimagiygg.com/donate/" target="_blank" rel="noreferrer" className="hover:text-amber-400">
                Doação
              </a>
              <span>·</span>
              {onOpenLgpdModal ? (
                <button
                  type="button"
                  onClick={onOpenLgpdModal}
                  className="hover:text-emerald-400 font-bold text-emerald-400 cursor-pointer"
                >
                  Regras LGPD
                </button>
              ) : (
                <a href="https://wazzimagiygg.com/LGPD" target="_blank" rel="noreferrer">
                  LGPD
                </a>
              )}
              <span>·</span>
              <a href="https://wazzimagiygg.com/MarcoCivil" target="_blank" rel="noreferrer">
                Marco Civil
              </a>
            </div>
            <p>© 2026 Bem-Te-Vi · WazzimaGiygg</p>
          </div>
        </aside>
      </div>

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Navegação móvel Bem-Te-Vi"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md ${
          isLight
            ? 'bg-white/95 border-stone-200 text-stone-700'
            : 'bg-[#121216]/95 border-stone-800 text-stone-300'
        }`}
      >
        <div className="grid grid-cols-5 items-center h-16">
          {[
            { id: 'feed' as BemteviTab, label: 'Início', icon: Home },
            { id: 'explore' as BemteviTab, label: 'Explorar', icon: Search },
            { id: 'notifications' as BemteviTab, label: 'Alertas', icon: Bell, badge: unreadNotifsCount },
            { id: 'messages' as BemteviTab, label: 'DMs', icon: MessageCircle },
            { id: 'settings' as BemteviTab, label: 'Config', icon: SettingsIcon }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setActiveCommunityView(null);
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 relative cursor-pointer ${
                  active ? 'text-[#667eea] font-bold' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] tracking-tight">{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute top-1.5 right-4 bg-rose-500 text-white text-[9px] font-bold px-1 rounded-full">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ======================================================== */}
      {/* MODAL DE COMENTÁRIOS & RESPOSTAS                         */}
      {/* ======================================================== */}
      {selectedPostForComments && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-sans">
          <div className={`${cardBg} border rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl`}>
            <div className={`p-4 border-b ${borderColor} flex items-center justify-between`}>
              <h3 className="font-editorial text-lg font-bold flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-[#667eea]" />
                <span>{t.commentsTitle}</span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedPostForComments(null)}
                className="p-1.5 rounded-full hover:bg-stone-800/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`p-4 ${subSurface} border-b ${borderColor} text-xs`}>
              <div className="flex items-center gap-2 font-mono mb-1">
                <span className="font-bold">{selectedPostForComments.authorName}</span>
                <span className={mutedText}>{selectedPostForComments.authorHandle}</span>
              </div>
              <p className="font-serif text-sm line-clamp-3">{selectedPostForComments.content}</p>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-3">
              {comments
                .filter((c) => c.postId === selectedPostForComments.id)
                .map((comm) => {
                  const isCommentLiked = (comm.likedBy || []).includes(myUser.uid);
                  return (
                    <div key={comm.id} className={`p-3 ${subSurface} border rounded-xl space-y-1.5 text-xs`}>
                      <div className={`flex items-center justify-between font-mono text-[10px] ${mutedText}`}>
                        <span className="font-bold">{comm.authorName} ({comm.authorHandle})</span>
                        <span>{formatTimeAgo(comm.createdAt)}</span>
                      </div>
                      <p className="font-sans text-xs sm:text-sm">{comm.content}</p>
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleToggleCommentLike(comm)}
                          className={`flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded cursor-pointer ${
                            isCommentLiked ? 'text-rose-500 font-bold' : mutedText
                          }`}
                        >
                          <Heart className={`w-3 h-3 ${isCommentLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                          <span>{comm.likesCount || 0}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              {comments.filter((c) => c.postId === selectedPostForComments.id).length === 0 && (
                <p className={`text-center text-xs font-mono py-6 ${mutedText}`}>
                  Nenhuma resposta ainda. Seja o primeiro a responder!
                </p>
              )}
            </div>

            {!isAuthenticated ? (
              <div className={`p-4 border-t ${borderColor} flex flex-wrap items-center justify-between gap-3`}>
                <span className="text-xs font-mono flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Faça login para responder.</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPostForComments(null);
                    onRequestLogin?.();
                  }}
                  className="bg-[#667eea] text-white font-bold text-xs px-4 py-1.5 rounded-full cursor-pointer"
                >
                  Entrar para Responder
                </button>
              </div>
            ) : (() => {
              const replyCheck = canUserReplyToPost(selectedPostForComments);
              if (!replyCheck.allowed) {
                return (
                  <div className={`p-4 border-t ${borderColor} text-xs text-amber-400 flex items-center gap-2`}>
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>{replyCheck.reason}</span>
                  </div>
                );
              }
              return (
                <form onSubmit={handleSendComment} className={`p-4 border-t ${borderColor} space-y-2`}>
                  <textarea
                    rows={2}
                    maxLength={280}
                    required
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Escreva uma resposta pública... (máx. 280 caracteres)"
                    className={`w-full ${subSurface} border rounded-xl p-2.5 text-xs focus:outline-none`}
                  />
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-mono ${subtleText}`}>{newCommentText.length}/280</span>
                    <button
                      type="submit"
                      disabled={isSubmittingComment || !newCommentText.trim()}
                      className="bg-[#667eea] hover:bg-[#5a6fd6] disabled:opacity-50 text-white font-bold text-xs px-4 py-1.5 rounded-full cursor-pointer uppercase tracking-wider"
                    >
                      Responder
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL DE CRIAR COMUNIDADE                                */}
      {/* ======================================================== */}
      {isCreateCommunityModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-sans">
          <div className={`${cardBg} border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4`}>
            <div className={`flex items-center justify-between border-b ${borderColor} pb-3`}>
              <h3 className="font-editorial text-lg font-bold">{t.createCommunity}</h3>
              <button
                type="button"
                onClick={() => setIsCreateCommunityModalOpen(false)}
                className="cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCommunitySubmit} className="space-y-4 text-xs font-mono">
              <div>
                <label className="block font-bold uppercase mb-1">Nome da Comunidade *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={50}
                  placeholder="Ex: Filosofia & Ciência Livre"
                  value={newCommunityName}
                  onChange={(e) => setNewCommunityName(e.target.value)}
                  className={`w-full ${subSurface} border rounded-xl p-2.5 focus:outline-none`}
                />
              </div>

              <div>
                <label className="block font-bold uppercase mb-1">Categoria</label>
                <select
                  value={newCommunityCat}
                  onChange={(e) => setNewCommunityCat(e.target.value as BemteviCategory)}
                  className={`w-full ${subSurface} border rounded-xl p-2.5 focus:outline-none`}
                >
                  {BEMTEVI_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase mb-1">Descrição</label>
                <textarea
                  rows={3}
                  maxLength={300}
                  placeholder="Descreva as diretrizes e tópicos debatidos..."
                  value={newCommunityDesc}
                  onChange={(e) => setNewCommunityDesc(e.target.value)}
                  className={`w-full ${subSurface} border rounded-xl p-2.5 focus:outline-none font-sans`}
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[42px] bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white font-bold py-2.5 rounded-xl uppercase tracking-wider text-xs cursor-pointer shadow-lg"
              >
                Criar Comunidade
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL DE PERFIL DE USUÁRIO                               */}
      {/* ======================================================== */}
      {selectedProfileUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-sans">
          <div className={`${cardBg} border rounded-2xl max-w-md w-full overflow-hidden shadow-2xl relative`}>
            <div
              className={`h-28 bg-gradient-to-r ${
                BEMTEVI_COVER_PRESETS.find((p) => p.id === (selectedProfileUser.coverPreset || 'indigo-amber'))?.gradient ||
                'from-[#667eea] to-[#764ba2]'
              } relative p-3 flex items-start justify-between`}
            >
              {selectedProfileUser.coverImage && (
                <img
                  src={selectedProfileUser.coverImage}
                  alt="Capa"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              <div className="relative flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2 py-1 rounded-xl border border-white/10">
                {onNavigateBack && (
                  <button
                    type="button"
                    onClick={onNavigateBack}
                    disabled={!canGoBack}
                    className={`flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded cursor-pointer ${
                      canGoBack ? 'bg-white/20 text-white' : 'text-stone-500 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Retornar</span>
                  </button>
                )}
                {onNavigateForward && (
                  <button
                    type="button"
                    onClick={onNavigateForward}
                    disabled={!canGoForward}
                    className={`flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded cursor-pointer ${
                      canGoForward ? 'bg-white/20 text-white' : 'text-stone-500 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <span>Avançar</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedProfileUser(null)}
                className="relative bg-black/60 text-white rounded-full p-1.5 hover:bg-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 pt-0 relative">
              <div className={`w-16 h-16 rounded-xl border-4 ${isLight ? 'border-white bg-stone-200' : 'border-[#16161B] bg-stone-800'} -mt-8 mb-3 overflow-hidden flex items-center justify-center font-bold text-xl text-white`}>
                {selectedProfileUser.avatar ? (
                  <img src={selectedProfileUser.avatar} alt={selectedProfileUser.name} className="w-full h-full object-cover" />
                ) : (
                  selectedProfileUser.name.charAt(0).toUpperCase()
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-editorial text-lg font-bold truncate flex items-center gap-1.5">
                    <span>{selectedProfileUser.name}</span>
                    {selectedProfileUser.isPrivateAccount && <Lock className="w-3.5 h-3.5 text-amber-400" />}
                  </h3>
                  <p className={`text-xs font-mono ${mutedText}`}>{selectedProfileUser.handle}</p>
                </div>

                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${getKarmaBadgeColor(selectedProfileUser.level).bg} ${getKarmaBadgeColor(selectedProfileUser.level).text} ${getKarmaBadgeColor(selectedProfileUser.level).border}`}>
                  {selectedProfileUser.level}
                </span>
              </div>

              <p className="text-xs mt-3 leading-relaxed">{selectedProfileUser.bio}</p>

              {(selectedProfileUser.location || selectedProfileUser.website) && (
                <div className={`flex flex-wrap gap-3 mt-2 text-[11px] ${mutedText}`}>
                  {selectedProfileUser.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>{selectedProfileUser.location}</span>
                    </span>
                  )}
                  {selectedProfileUser.website && (
                    <a
                      href={selectedProfileUser.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[#667eea] hover:underline"
                    >
                      <Globe className="w-3 h-3" />
                      <span>{selectedProfileUser.website.replace(/^https?:\/\//, '')}</span>
                    </a>
                  )}
                </div>
              )}

              <div className={`flex items-center gap-4 mt-4 pt-3 border-t ${borderColor} text-xs font-mono`}>
                <div>
                  <strong>{selectedProfileUser.followers.length}</strong>{' '}
                  <span className={mutedText}>Seguidores</span>
                </div>
                <div>
                  <strong>{selectedProfileUser.following.length}</strong>{' '}
                  <span className={mutedText}>Seguindo</span>
                </div>
                <div>
                  <strong className="text-amber-400">{selectedProfileUser.karma}</strong>{' '}
                  <span className={mutedText}>Karma</span>
                </div>
              </div>

              {selectedProfileUser.uid === myUser.uid ? (
                <div className={`mt-4 pt-3 border-t ${borderColor}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProfileUser(null);
                      setIsEditProfileModalOpen(true);
                    }}
                    className="w-full min-h-[38px] bg-[#667eea] text-white text-xs font-bold py-2 rounded-xl cursor-pointer"
                  >
                    Editar Meu Perfil
                  </button>
                </div>
              ) : (
                <div className={`mt-4 pt-3 border-t ${borderColor} flex gap-2`}>
                  <button
                    type="button"
                    onClick={() => handleToggleFollow(selectedProfileUser)}
                    className="flex-1 min-h-[38px] bg-[#667eea] hover:bg-[#5a6fd6] text-white text-xs font-bold py-2 rounded-xl cursor-pointer"
                  >
                    {myUser.following.includes(selectedProfileUser.uid) ? 'Deixar de Seguir' : 'Seguir'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDmUser(selectedProfileUser);
                      setActiveTab('messages');
                      setSelectedProfileUser(null);
                    }}
                    className={`px-4 min-h-[38px] ${subSurface} border text-xs font-bold py-2 rounded-xl cursor-pointer`}
                  >
                    Mensagem
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleBlockUser(selectedProfileUser.uid, selectedProfileUser.name);
                      setSelectedProfileUser(null);
                    }}
                    className="px-3 min-h-[38px] bg-red-500/15 text-red-400 text-xs font-bold py-2 rounded-xl cursor-pointer"
                    title="Bloquear usuário"
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL DE EDIÇÃO DE PERFIL                                */}
      {/* ======================================================== */}
      {isEditProfileModalOpen && (
        <BemteviEditProfileModal
          user={myUser}
          themeMode={settings.themeMode}
          onClose={() => setIsEditProfileModalOpen(false)}
          onSave={handleSaveProfileEdits}
          showToast={showToast}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL SELETOR DE ARTIGOS DO ACERVO                       */}
      {/* ======================================================== */}
      {isArticlePickerOpen && (
        <div className="fixed inset-0 bg-stone-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-sans">
          <div className={`${cardBg} border-2 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl text-left`}>
            <div className={`flex items-center justify-between border-b ${borderColor} pb-3`}>
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-400" />
                <h3 className="font-editorial text-lg font-bold">Anexar Artigo do Acervo</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsArticlePickerOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={articlePickerSearch}
                onChange={(e) => setArticlePickerSearch(e.target.value)}
                placeholder="Buscar artigo por título, setor ou UID..."
                className={`w-full ${subSurface} border rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#667eea]`}
              />
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1 no-scrollbar font-mono text-xs">
              {availableArticles.length === 0 ? (
                <div className={`text-center py-8 text-xs ${mutedText}`}>
                  Nenhum artigo disponível no momento.
                </div>
              ) : (
                availableArticles
                  .filter((art) => {
                    if (!articlePickerSearch.trim()) return true;
                    const q = articlePickerSearch.toLowerCase();
                    return (
                      (art.titulo || '').toLowerCase().includes(q) ||
                      (art.id || '').toLowerCase().includes(q) ||
                      (art.setor || '').toLowerCase().includes(q)
                    );
                  })
                  .map((art) => (
                    <div
                      key={art.id}
                      onClick={() => {
                        setAttachedArticle({
                          id: art.id,
                          titulo: art.titulo,
                          descricao: art.descricao || '',
                          setor: art.setor || 'Geral',
                          colecao: art.colecao || 'Acervo',
                          criadorEmail: art.criadorEmail
                        });
                        setIsArticlePickerOpen(false);
                        setArticlePickerSearch('');
                        if (!composerText.trim()) {
                          const hashTag = (art.setor || 'Geral').replace(/[^a-zA-Z0-9À-ÿ]/g, '');
                          setComposerText(`Confiram este artigo: #${hashTag} #WZZM`.slice(0, 127));
                        }
                        showToast(`Artigo "${art.titulo}" anexado!`);
                      }}
                      className={`p-3 ${subSurface} border hover:border-amber-400/60 rounded-xl cursor-pointer flex items-center justify-between gap-3`}
                    >
                      <div className="space-y-1 overflow-hidden">
                        <span className="text-[10px] text-amber-400 font-bold uppercase">
                          {art.setor || 'Geral'} · UID: {art.id}
                        </span>
                        <h5 className="font-editorial text-sm font-bold truncate">{art.titulo}</h5>
                      </div>
                      <span className="shrink-0 bg-[#667eea] text-white px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase">
                        Anexar
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
