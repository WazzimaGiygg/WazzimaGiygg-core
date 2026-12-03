/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { X, Camera, MapPin, Globe, AtSign, User, Check, Upload } from 'lucide-react';
import {
  BemteviUser,
  BemteviThemeMode,
  BEMTEVI_COVER_PRESETS,
  normalizeBemteviLink
} from '../../data/bemteviData';

interface BemteviEditProfileModalProps {
  user: BemteviUser;
  themeMode: BemteviThemeMode;
  onClose: () => void;
  onSave: (patch: {
    name: string;
    handle: string;
    bio: string;
    location: string;
    website: string;
    avatar: string;
    coverImage: string;
    coverPreset: string;
  }) => Promise<void>;
  showToast: (msg: string, isError?: boolean) => void;
}

export async function compressImageFileToDataUrl(file: File, maxDim = 640, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Imagem inválida.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo.'));
    reader.readAsDataURL(file);
  });
}

export default function BemteviEditProfileModal({
  user,
  themeMode,
  onClose,
  onSave,
  showToast
}: BemteviEditProfileModalProps) {
  const [name, setName] = useState(user.name || '');
  const [handle, setHandle] = useState((user.handle || '@usuario').replace(/^@/, ''));
  const [bio, setBio] = useState(user.bio || '');
  const [location, setLocation] = useState(user.location || '');
  const [website, setWebsite] = useState(user.website || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [coverImage, setCoverImage] = useState(user.coverImage || '');
  const [coverPreset, setCoverPreset] = useState(user.coverPreset || 'indigo-amber');
  const [isSaving, setIsSaving] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const isLight = themeMode === 'light';
  const modalBg = isLight
    ? 'bg-white border-stone-200 text-stone-900'
    : themeMode === 'oled'
    ? 'bg-black border-stone-800 text-stone-100'
    : 'bg-[#16161B] border-stone-700 text-stone-100';
  const inputCls = isLight
    ? 'bg-stone-50 border-stone-300 text-stone-900 placeholder-stone-400 focus:border-[#667eea]'
    : 'bg-stone-900 border-stone-700 text-white placeholder-stone-500 focus:border-[#667eea]';
  const mutedCls = isLight ? 'text-stone-600' : 'text-stone-400';

  const activeGradient =
    BEMTEVI_COVER_PRESETS.find((p) => p.id === coverPreset)?.gradient ||
    BEMTEVI_COVER_PRESETS[0].gradient;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 320, 0.82);
      setAvatar(dataUrl);
      showToast('Avatar carregado. Clique em Salvar para aplicar.');
    } catch {
      showToast('Não foi possível processar esta imagem.', true);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 960, 0.78);
      setCoverImage(dataUrl);
      showToast('Capa carregada. Clique em Salvar para aplicar.');
    } catch {
      showToast('Não foi possível processar esta capa.', true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      showToast('O nome de exibição precisa ter ao menos 2 caracteres.', true);
      return;
    }

    const cleanHandleSlug = handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanHandleSlug.length < 2) {
      showToast('O @usuário precisa ter ao menos 2 caracteres alfanuméricos.', true);
      return;
    }

    const siteCheck = normalizeBemteviLink(website);
    if (!siteCheck.valid) {
      showToast(siteCheck.error || 'Link do site inválido.', true);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        name: cleanName.slice(0, 60),
        handle: `@${cleanHandleSlug.slice(0, 30)}`,
        bio: bio.trim().slice(0, 160),
        location: location.trim().slice(0, 50),
        website: siteCheck.normalized || '',
        avatar: avatar.trim(),
        coverImage: coverImage.trim(),
        coverPreset
      });
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar perfil.', true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 font-sans">
      <div className={`${modalBg} border rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl`}>
        {/* Header */}
        <div className={`px-5 py-3.5 border-b ${isLight ? 'border-stone-200' : 'border-stone-800'} flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center ${isLight ? 'hover:bg-stone-100 text-stone-600' : 'hover:bg-stone-800 text-stone-300'} cursor-pointer`}
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-lg font-bold">Editar Perfil</h3>
          </div>

          <button
            type="submit"
            form="bemtevi-edit-profile-form"
            disabled={isSaving}
            className="min-h-[38px] bg-[#667eea] hover:bg-[#5a6fd6] disabled:opacity-50 text-white px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="bemtevi-edit-profile-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          {/* Live Cover & Avatar Preview */}
          <div className="relative">
            <div className={`h-32 sm:h-36 w-full bg-gradient-to-r ${activeGradient} relative overflow-hidden`}>
              {coverImage && (
                <img
                  src={coverImage}
                  alt="Capa do perfil"
                  className="w-full h-full object-cover"
                  onError={() => setCoverImage('')}
                />
              )}
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="min-h-[40px] px-3 py-1.5 rounded-full bg-black/65 hover:bg-black/80 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Alterar capa</span>
                </button>
                {coverImage && (
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    className="min-h-[40px] px-3 py-1.5 rounded-full bg-black/65 hover:bg-red-900/80 text-white text-xs font-medium cursor-pointer"
                  >
                    Remover imagem
                  </button>
                )}
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverUpload}
              />
            </div>

            <div className="px-5 -mt-10 mb-3 flex items-end justify-between">
              <div className={`relative w-20 h-20 rounded-2xl border-4 ${isLight ? 'border-white bg-stone-200' : 'border-[#16161B] bg-stone-800'} overflow-hidden flex items-center justify-center font-bold text-2xl shadow-lg`}>
                {avatar ? (
                  <img
                    src={avatar}
                    alt={name || 'Avatar'}
                    className="w-full h-full object-cover"
                    onError={() => setAvatar('')}
                  />
                ) : (
                  <span>{(name || 'U').charAt(0).toUpperCase()}</span>
                )}
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute inset-0 bg-black/45 hover:bg-black/60 flex items-center justify-center text-white transition-colors cursor-pointer"
                  title="Enviar nova foto de perfil"
                >
                  <Camera className="w-5 h-5" />
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </div>
            </div>
          </div>

          <div className="p-5 pt-1 space-y-4 text-xs">
            {/* Cover Gradient Presets */}
            <div>
              <label className={`block font-bold uppercase tracking-wider text-[11px] mb-2 ${mutedCls}`}>
                Estilo da Capa (quando sem imagem)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {BEMTEVI_COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCoverPreset(preset.id);
                      setCoverImage('');
                    }}
                    className={`h-8 rounded-lg bg-gradient-to-r ${preset.gradient} border-2 transition-all cursor-pointer ${
                      coverPreset === preset.id && !coverImage
                        ? 'border-amber-400 scale-105 shadow'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    title={preset.label}
                  />
                ))}
              </div>
            </div>

            {/* Name & Handle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-bold uppercase tracking-wider text-[11px] mb-1 ${mutedCls}`}>
                  Nome de Exibição *
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className={`w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none ${inputCls}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block font-bold uppercase tracking-wider text-[11px] mb-1 ${mutedCls}`}>
                  Nome de Usuário (@) *
                </label>
                <div className="relative">
                  <AtSign className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={handle}
                    onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder="usuario_wzzm"
                    className={`w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs font-mono focus:outline-none ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            {/* Bio */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className={`font-bold uppercase tracking-wider text-[11px] ${mutedCls}`}>
                  Biografia
                </label>
                <span className={`text-[10px] font-mono ${mutedCls}`}>{bio.length}/160</span>
              </div>
              <textarea
                rows={3}
                maxLength={160}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Conte brevemente sobre seus interesses, pesquisas ou projetos..."
                className={`w-full border rounded-xl p-3 text-xs focus:outline-none resize-none ${inputCls}`}
              />
            </div>

            {/* Location & Website */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-bold uppercase tracking-wider text-[11px] mb-1 ${mutedCls}`}>
                  Localização
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="text"
                    maxLength={50}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex: São Paulo, Brasil"
                    className={`w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none ${inputCls}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block font-bold uppercase tracking-wider text-[11px] mb-1 ${mutedCls}`}>
                  Site ou Página Pessoal
                </label>
                <div className="relative">
                  <Globe className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
                  <input
                    type="text"
                    maxLength={140}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://... ou ?uid=..."
                    className={`w-full border rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            {/* Avatar URL alternative */}
            <div>
              <label className={`block font-bold uppercase tracking-wider text-[11px] mb-1 ${mutedCls}`}>
                URL da Foto de Perfil (ou clique no avatar acima para enviar arquivo)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={avatar.startsWith('data:') ? '' : avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder={avatar.startsWith('data:') ? 'Imagem local carregada' : 'https://exemplo.com/avatar.jpg'}
                  className={`flex-1 border rounded-xl px-3 py-2 text-xs focus:outline-none ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                    isLight ? 'bg-stone-100 border-stone-300 text-stone-800 hover:bg-stone-200' : 'bg-stone-800 border-stone-700 text-stone-200 hover:bg-stone-700'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Arquivo</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
