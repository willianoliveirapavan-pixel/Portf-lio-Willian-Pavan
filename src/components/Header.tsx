import React, { useState } from 'react';
import {
  MessageSquare,
  PlusCircle,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  Unlock,
  SlidersHorizontal,
} from 'lucide-react';
import { EditorProfile, ThemeMode } from '../types';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  profile: EditorProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAddModal: () => void;
  onOpenContactModal: (preferredChannel?: 'whatsapp' | 'email') => void;
  onOpenSecurityRules: () => void;
  onOpenLegalNotice?: () => void;
  totalVideosCount: number;
  isAdmin?: boolean;
  onOpenAdminModal?: () => void;
  onOpenMobileFilters?: () => void;
  activeFilterCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  theme,
  onToggleTheme,
  onOpenAddModal,
  onOpenContactModal,
  onOpenSecurityRules,
  onOpenLegalNotice,
  totalVideosCount,
  isAdmin = false,
  onOpenAdminModal,
  onOpenMobileFilters,
  activeFilterCount = 0,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDark = theme === 'dark';

  const cleanWhatsappNumber = profile.whatsapp.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${cleanWhatsappNumber}?text=${encodeURIComponent(
    'Olá! Vi seu portfólio de edição de vídeo e gostaria de solicitar um orçamento.'
  )}`;

  return (
    <>
      <header
        id="main-header"
        className={`sticky top-0 z-40 w-full backdrop-blur-md border-b transition-colors duration-200 ${
          isDark
            ? 'bg-[#070911]/90 border-white/10 text-[#F5F5F5] shadow-[0_8px_30px_rgba(0,0,0,0.45)]'
            : 'bg-white/90 border-zinc-200/80 text-zinc-900 shadow-[0_8px_30px_rgba(15,23,42,0.05)]'
        }`}
      >
        {/* Subtle top gradient hairline matching VP identity */}
        <div className="h-[2px] w-full bg-gradient-to-r from-violet-600 via-blue-500 to-emerald-400 opacity-90" />

        <div className="max-w-7xl mx-auto pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 lg:px-8 min-h-[64px] sm:h-[72px] py-2 sm:py-0 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo / Nome no canto esquerdo com o emblema oficial Willian Pavan */}
          <div
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none group min-w-0 flex-1"
            onDoubleClick={onOpenAdminModal}
            title={
              isAdmin
                ? 'Modo Editor Ativo'
                : 'Willian Pavan - Portfólio (Clique 2x para Acesso Restrito)'
            }
          >
            <BrandLogo
              variant="icon"
              size="md"
              className="group-hover:scale-105 transition-transform duration-300 rounded-xl"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-col items-start min-[440px]:flex-row min-[440px]:items-center min-[440px]:flex-wrap gap-0.5 min-[440px]:gap-2 sm:gap-2.5 min-w-0">
                <span
                  className={`font-display font-extrabold tracking-tight text-[clamp(0.78rem,3.4vw,1rem)] leading-[1.1] sm:leading-normal uppercase sm:whitespace-nowrap ${
                    isDark ? 'text-white' : 'text-zinc-900'
                  }`}
                >
                  {profile.name}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] uppercase tracking-widest font-mono font-semibold border whitespace-nowrap ${
                    isDark
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>

                {onOpenLegalNotice && (
                  <button
                    onClick={onOpenLegalNotice}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-mono font-semibold border transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      isDark
                        ? 'bg-white/[0.04] text-cyan-300 border-cyan-500/25 hover:bg-cyan-500/15 hover:border-cyan-400/50'
                        : 'bg-sky-50/80 text-sky-800 border-sky-200 hover:bg-sky-100 hover:border-sky-300'
                    }`}
                    title="Ver Termo de Autenticidade e Autoria 100% Própria"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Ler Termo de Autoria</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Botões de Ação Desktop no canto direito */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {/* Botão de Alternar Modo Claro/Escuro */}
            <button
              id="theme-toggle-desktop"
              onClick={onToggleTheme}
              className={`w-10 h-10 rounded-full border text-xs transition-all flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isDark
                  ? 'bg-white/[0.05] hover:bg-white/10 text-white/80 hover:text-white border-white/10 shadow-sm'
                  : 'bg-zinc-100/90 hover:bg-zinc-200/80 text-zinc-700 hover:text-zinc-900 border-zinc-200 shadow-xs'
              }`}
              title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              aria-label="Alternar tema"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-violet-600" />
              )}
            </button>

            {/* WhatsApp Direto */}
            <a
              id="header-btn-whatsapp"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-xs uppercase tracking-wider font-semibold px-4 py-2 rounded-full border transition-all flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isDark
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25 hover:bg-emerald-500/20 hover:border-emerald-400/50'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 shadow-xs'
              }`}
              title="Falar via WhatsApp"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
              <span>WhatsApp</span>
            </a>

            {/* Botão para solicitar Orçamento */}
            <button
              id="header-btn-quote"
              onClick={() => onOpenContactModal()}
              className="px-5 py-2 text-xs uppercase tracking-wider font-bold rounded-full flex items-center gap-2 whitespace-nowrap text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:from-violet-500 hover:via-blue-500 hover:to-cyan-400 shadow-[0_8px_20px_-6px_rgba(37,99,235,0.55)] hover:shadow-[0_12px_24px_-6px_rgba(6,182,212,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current text-white" />
              <span>Orçamento</span>
            </button>

            {/* Se for Admin, mostra botão de Adicionar Vídeo + Insígnia Admin */}
            {isAdmin && (
              <div className="flex items-center gap-2">
                <button
                  id="header-btn-add-video"
                  onClick={onOpenAddModal}
                  className={`px-4 py-2 rounded-full border text-xs font-mono font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isDark
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  }`}
                  title="Adicionar novo vídeo ao portfólio"
                >
                  <PlusCircle className="w-4 h-4 text-emerald-500" />
                  <span>Novo Vídeo</span>
                </button>

                <button
                  onClick={onOpenAdminModal}
                  className={`w-10 h-10 rounded-full border text-xs transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isDark
                      ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-400 hover:bg-emerald-900/40'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  }`}
                  title="Painel do Editor Ativo (Clique para gerenciar/sair)"
                >
                  <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                </button>
              </div>
            )}
          </div>

          {/* Botões Mobile (Filtros + Tema + Menu Trigger) */}
          <div className="flex items-center gap-1.5 sm:gap-2 md:hidden shrink-0">
            {onOpenMobileFilters && (
              <button
                id="mobile-filters-trigger"
                onClick={onOpenMobileFilters}
                className={`flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-3.5 rounded-full border text-[11px] sm:text-xs font-rounded font-semibold transition-colors ${
                  activeFilterCount > 0
                    ? 'bg-gradient-to-r from-violet-600 to-blue-600 border-transparent text-white shadow-sm'
                    : isDark
                    ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-800 hover:bg-zinc-200'
                }`}
                aria-label="Abrir filtros de categorias"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>Menu</span>
                {activeFilterCount > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shrink-0" />
                )}
              </button>
            )}

            <button
              id="theme-toggle-mobile-header"
              onClick={onToggleTheme}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-amber-300'
                  : 'bg-zinc-100 border-zinc-200 text-violet-600'
              }`}
              aria-label="Alternar tema"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              id="mobile-menu-trigger"
              onClick={() => setMobileMenuOpen(true)}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-800 hover:bg-zinc-200'
              }`}
              aria-label="Abrir menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Menu Off-Canvas Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          <div
            className={`fixed inset-0 backdrop-blur-sm transition-opacity ${
              isDark ? 'bg-black/80' : 'bg-zinc-950/45'
            }`}
            onClick={() => setMobileMenuOpen(false)}
          />

          <div
            id="mobile-offcanvas-drawer"
            className={`relative w-[90vw] max-w-[350px] border-l p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pr-[max(1.25rem,env(safe-area-inset-right))] flex flex-col justify-between shadow-2xl z-10 transition-colors overflow-y-auto overscroll-contain ${
              isDark
                ? 'bg-[#090b12] border-white/10 text-white'
                : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div>
              <div
                className={`flex items-center justify-between pb-4 border-b mb-5 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BrandLogo variant="icon" size="sm" />
                  <span
                    className={`font-display font-bold text-sm uppercase tracking-wider truncate ${
                      isDark ? 'text-white' : 'text-zinc-900'
                    }`}
                  >
                    {profile.name}
                  </span>
                </div>
                <button
                  id="mobile-menu-close"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
                    isDark
                      ? 'bg-white/5 text-white/60 hover:text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900'
                  }`}
                  aria-label="Fechar menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className={`mb-5 p-4 rounded-2xl border ${
                  isDark
                    ? 'bg-gradient-to-br from-violet-950/40 via-blue-950/30 to-emerald-950/20 border-white/10'
                    : 'bg-gradient-to-br from-violet-50 via-sky-50 to-emerald-50 border-zinc-200/80'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span
                    className={`text-xs uppercase tracking-wider font-bold ${
                      isDark ? 'text-white' : 'text-zinc-900'
                    }`}
                  >
                    Disponível para Edições
                  </span>
                </div>
                <p
                  className={`text-[11px] font-mono tabular-nums ${
                    isDark ? 'text-white/60' : 'text-zinc-600'
                  }`}
                >
                  {totalVideosCount} vídeos no portfólio ativo
                </p>
              </div>

              <div className="mb-5">
                <button
                  onClick={onToggleTheme}
                  className={`flex items-center justify-between w-full px-4 py-3 rounded-2xl text-xs uppercase tracking-wider font-semibold border transition-all ${
                    isDark
                      ? 'bg-white/5 text-white border-white/10 hover:bg-white/10'
                      : 'bg-zinc-50 text-zinc-900 border-zinc-200 hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isDark ? (
                      <Sun className="w-4 h-4 text-amber-300" />
                    ) : (
                      <Moon className="w-4 h-4 text-violet-600" />
                    )}
                    <span>{isDark ? 'Modo Claro' : 'Modo Escuro'}</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full ${
                      isDark
                        ? 'bg-white/10 text-white/75'
                        : 'bg-white text-zinc-700 border border-zinc-200'
                    }`}
                  >
                    {isDark ? 'Ativar Claro' : 'Ativar Escuro'}
                  </span>
                </button>
              </div>

              <div className="space-y-2.5">
                <p
                  className={`text-[10px] font-semibold uppercase tracking-widest mb-1 font-mono ${
                    isDark ? 'text-white/40' : 'text-zinc-500'
                  }`}
                >
                  Canais de Contato
                </p>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-between w-full px-4 py-3 rounded-2xl text-xs uppercase tracking-wider font-semibold border transition-all ${
                    isDark
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25 hover:bg-emerald-500/20'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-500" />
                    <span>WhatsApp</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenContactModal();
                  }}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-2xl text-xs uppercase tracking-widest font-bold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 shadow-lg shadow-blue-500/25 transition-all mt-2"
                >
                  <Sparkles className="w-4 h-4 fill-current text-white" />
                  <span>Solicitar Orçamento</span>
                </button>

                {isAdmin && (
                  <div
                    className={`pt-4 mt-3 border-t ${
                      isDark ? 'border-white/10' : 'border-zinc-200'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-widest mb-2 font-mono ${
                        isDark ? 'text-white/40' : 'text-zinc-500'
                      }`}
                    >
                      Gerenciamento do Site
                    </p>

                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenAddModal();
                        }}
                        className={`flex items-center gap-2 w-full px-4 py-2.5 rounded-2xl text-xs uppercase tracking-wider font-semibold border transition-all ${
                          isDark
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                        }`}
                      >
                        <PlusCircle className="w-4 h-4 text-emerald-500" />
                        <span>Adicionar Novo Vídeo</span>
                      </button>

                      {onOpenAdminModal && (
                        <button
                          onClick={() => {
                            setMobileMenuOpen(false);
                            onOpenAdminModal();
                          }}
                          className={`flex items-center gap-2 w-full px-4 py-2 rounded-2xl text-[11px] font-mono uppercase tracking-wider transition-colors ${
                            isDark
                              ? 'text-rose-400 hover:text-rose-300 hover:bg-rose-950/20'
                              : 'text-rose-600 hover:text-rose-800 hover:bg-rose-50'
                          }`}
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Modo Editor Ativo (Gerenciar)</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div
              className={`pt-4 mt-6 border-t space-y-2 ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              {onOpenLegalNotice && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLegalNotice();
                  }}
                  className={`flex items-center justify-center gap-1.5 w-full py-2 rounded-xl text-[10px] uppercase tracking-widest transition-colors font-mono font-semibold ${
                    isDark
                      ? 'text-cyan-300 hover:bg-white/5'
                      : 'text-sky-700 hover:bg-sky-50'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Ler Termo de Autoria</span>
                </button>
              )}

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSecurityRules();
                }}
                className={`flex items-center justify-center gap-1.5 w-full py-1.5 text-[10px] uppercase tracking-widest transition-colors ${
                  isDark
                    ? 'text-white/40 hover:text-white'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <ShieldCheck
                  className={`w-3.5 h-3.5 ${
                    isDark ? 'text-white/70' : 'text-zinc-600'
                  }`}
                />
                <span>Regras de Segurança</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
