import React, { useState } from 'react';
import { 
  MessageSquare, 
  Mail, 
  PlusCircle, 
  Menu, 
  X, 
  ExternalLink, 
  ShieldCheck, 
  Sparkles,
  Sun,
  Moon,
  Lock,
  Unlock
} from 'lucide-react';
import { EditorProfile, ThemeMode } from '../types';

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
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDark = theme === 'dark';

  const cleanWhatsappNumber = profile.whatsapp.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${cleanWhatsappNumber}?text=${encodeURIComponent(
    'Olá! Vi seu portfólio de edição de vídeo e gostaria de conversar sobre um projeto.'
  )}`;

  return (
    <>
      <header
        id="main-header"
        className={`sticky top-0 z-40 w-full backdrop-blur-md border-b transition-colors duration-200 ${
          isDark
            ? 'bg-[#050505]/95 border-white/10 text-[#F5F5F5]'
            : 'bg-[#FAFAFA]/95 border-zinc-200 text-zinc-900 shadow-xs'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo / Nome no canto esquerdo com insígnia geométrica */}
          <div 
            className="flex items-center gap-3.5 cursor-pointer select-none"
            onDoubleClick={onOpenAdminModal}
            title={isAdmin ? "Modo Editor Ativo" : "Willian Pavan - Portfólio (Clique 2x para Acesso Restrito)"}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-md border font-extrabold text-lg transition-all transform hover:rotate-12 duration-300 ${
                isDark 
                  ? 'bg-zinc-900 border-white/10 text-[#F5F5F5] shadow-black/40' 
                  : 'bg-white border-zinc-200 text-zinc-900 shadow-zinc-200'
              }`}
            >
              <span className="font-['Outfit',sans-serif] tracking-tighter leading-none select-none translate-y-[-1px]">w</span>
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span
                  className={`font-extrabold tracking-tight text-sm sm:text-base uppercase font-['Outfit',sans-serif] ${
                    isDark ? 'text-[#F5F5F5]' : 'text-zinc-900'
                  }`}
                >
                  {profile.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-widest font-mono font-medium border ${
                    isDark
                      ? 'bg-white/5 text-white/70 border-white/10'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>

                {onOpenLegalNotice && (
                  <button
                    onClick={onOpenLegalNotice}
                    className={`hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-widest font-mono font-medium border transition-colors ${
                      isDark
                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40 hover:bg-emerald-900/50'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    }`}
                    title="Ver Termo de Autenticidade e Autoria 100% Própria"
                  >
                    <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    <span>100% Autoral</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Botões de Ação Desktop no canto direito */}
          <div className="hidden md:flex items-center gap-2.5">
            {/* Botão de Alternar Modo Claro/Escuro */}
            <button
              id="theme-toggle-desktop"
              onClick={onToggleTheme}
              className={`p-2 rounded-md border text-xs font-mono uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border-white/10'
                  : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 hover:text-zinc-900 border-zinc-200'
              }`}
              title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              aria-label="Alternar tema"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-700" />
              )}
            </button>

            {/* WhatsApp Direto */}
            <a
              id="header-btn-whatsapp"
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-xs uppercase tracking-widest font-semibold px-3 py-1.5 transition-colors flex items-center gap-1.5 ${
                isDark
                  ? 'text-white/70 hover:text-white'
                  : 'text-zinc-700 hover:text-zinc-950'
              }`}
              title="Falar via WhatsApp"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
              <span>WhatsApp</span>
            </a>

            {/* E-mail Direto */}
            <a
              id="header-btn-email"
              href={`mailto:${profile.email}?subject=${encodeURIComponent(
                'Proposta de Edição de Vídeo'
              )}`}
              className={`px-3.5 py-1.5 border text-xs uppercase tracking-widest font-semibold rounded-md flex items-center gap-1.5 transition-all ${
                isDark
                  ? 'border-white/20 text-white hover:bg-white hover:text-black'
                  : 'border-zinc-300 text-zinc-800 hover:bg-zinc-900 hover:text-white'
              }`}
              title="Enviar E-mail"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>E-mail</span>
            </a>

            {/* Botão para solicitar Orçamento */}
            <button
              id="header-btn-quote"
              onClick={() => onOpenContactModal()}
              className={`px-3.5 py-1.5 text-xs uppercase tracking-widest font-bold rounded-md flex items-center gap-1.5 shadow-xs transition-all ${
                isDark
                  ? 'bg-white text-black hover:bg-white/90'
                  : 'bg-zinc-900 text-white hover:bg-black'
              }`}
            >
              <Sparkles
                className={`w-3.5 h-3.5 fill-current ${
                  isDark ? 'text-black' : 'text-white'
                }`}
              />
              <span>Orçamento</span>
            </button>

            {/* Se for Admin, mostra botão de Adicionar Vídeo + Insígnia Admin */}
            {isAdmin && (
              <div className="flex items-center gap-2">
                <button
                  id="header-btn-add-video"
                  onClick={onOpenAddModal}
                  className={`px-3 py-1.5 rounded-md border text-xs font-mono font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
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
                  className={`p-2 rounded-md border text-xs transition-colors flex items-center gap-1 ${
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

          {/* Botões Mobile (Tema + Menu Trigger) */}
          <div className="flex items-center gap-2 md:hidden">
            {/* Toggle tema mobile no header */}
            <button
              id="theme-toggle-mobile-header"
              onClick={onToggleTheme}
              className={`p-2 rounded-md border transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-amber-300'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-700'
              }`}
              aria-label="Alternar tema"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              id="mobile-menu-trigger"
              onClick={() => setMobileMenuOpen(true)}
              className={`p-2 rounded-md border transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-800 hover:bg-zinc-200'
              }`}
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Menu Off-Canvas Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          {/* Backdrop */}
          <div
            className={`fixed inset-0 backdrop-blur-xs transition-opacity ${
              isDark ? 'bg-black/85' : 'bg-black/50'
            }`}
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div
            id="mobile-offcanvas-drawer"
            className={`relative w-72 max-w-full border-l p-5 flex flex-col justify-between shadow-2xl z-10 transition-colors ${
              isDark
                ? 'bg-[#0a0a0a] border-white/10 text-white'
                : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div>
              {/* Header do Drawer */}
              <div
                className={`flex items-center justify-between pb-4 border-b mb-5 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-extrabold text-xs border ${
                      isDark 
                        ? 'bg-zinc-900 border-white/10 text-[#F5F5F5]' 
                        : 'bg-white border-zinc-200 text-zinc-900'
                    }`}
                  >
                    <span className="font-['Outfit',sans-serif] leading-none select-none">w</span>
                  </div>
                  <span
                    className={`font-bold text-sm uppercase tracking-wider font-['Outfit',sans-serif] ${
                      isDark ? 'text-white' : 'text-zinc-900'
                    }`}
                  >
                    {profile.name}
                  </span>
                </div>
                <button
                  id="mobile-menu-close"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`p-1.5 rounded transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white/60 hover:text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900'
                  }`}
                  aria-label="Fechar menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Status do Editor */}
              <div
                className={`mb-5 p-3 rounded-lg border ${
                  isDark
                    ? 'bg-white/5 border-white/10'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span
                    className={`text-xs uppercase tracking-wider font-semibold ${
                      isDark ? 'text-white' : 'text-zinc-900'
                    }`}
                  >
                    Disponível para Projetos
                  </span>
                </div>
                <p
                  className={`text-[10px] font-mono ${
                    isDark ? 'text-white/50' : 'text-zinc-500'
                  }`}
                >
                  {totalVideosCount} vídeos no portfólio ativo
                </p>
              </div>

              {/* Alternar Tema no Mobile */}
              <div className="mb-5">
                <button
                  onClick={onToggleTheme}
                  className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-md text-xs uppercase tracking-wider font-semibold border transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white border-white/10 hover:bg-white/10'
                      : 'bg-zinc-100 text-zinc-900 border-zinc-200 hover:bg-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isDark ? (
                      <Sun className="w-4 h-4 text-amber-300" />
                    ) : (
                      <Moon className="w-4 h-4 text-zinc-700" />
                    )}
                    <span>{isDark ? 'Modo Claro' : 'Modo Escuro'}</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                      isDark ? 'bg-white/10 text-white/70' : 'bg-white text-zinc-700 border border-zinc-200'
                    }`}
                  >
                    {isDark ? 'Ativar Claro' : 'Ativar Escuro'}
                  </span>
                </button>
              </div>

              {/* Links e Ações Rápidas */}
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
                  className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-md text-xs uppercase tracking-wider font-semibold border transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white/90 border-white/10 hover:bg-white/10'
                      : 'bg-zinc-50 text-zinc-900 border-zinc-200 hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-500" />
                    <span>WhatsApp</span>
                  </div>
                  <ExternalLink
                    className={`w-3.5 h-3.5 ${
                      isDark ? 'text-white/40' : 'text-zinc-400'
                    }`}
                  />
                </a>

                <a
                  href={`mailto:${profile.email}?subject=${encodeURIComponent(
                    'Proposta de Edição de Vídeo'
                  )}`}
                  className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-md text-xs uppercase tracking-wider font-semibold border transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white/90 border-white/10 hover:bg-white/10'
                      : 'bg-zinc-50 text-zinc-900 border-zinc-200 hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Mail
                      className={`w-4 h-4 ${isDark ? 'text-white' : 'text-zinc-800'}`}
                    />
                    <span>E-mail</span>
                  </div>
                  <ExternalLink
                    className={`w-3.5 h-3.5 ${
                      isDark ? 'text-white/40' : 'text-zinc-400'
                    }`}
                  />
                </a>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenContactModal();
                  }}
                  className={`flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-md text-xs uppercase tracking-widest font-bold transition-colors mt-2 ${
                    isDark
                      ? 'bg-white text-black hover:bg-white/90'
                      : 'bg-zinc-900 text-white hover:bg-black'
                  }`}
                >
                  <Sparkles
                    className={`w-4 h-4 fill-current ${
                      isDark ? 'text-black' : 'text-white'
                    }`}
                  />
                  <span>Solicitar Orçamento</span>
                </button>

                {isAdmin && (
                  <div
                    className={`pt-3 border-t ${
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
                        className={`flex items-center gap-2 w-full px-3.5 py-2.5 rounded-md text-xs uppercase tracking-wider font-semibold border transition-colors ${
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
                          className={`flex items-center gap-2 w-full px-3.5 py-2 rounded-md text-[11px] font-mono uppercase tracking-wider transition-colors ${
                            isDark
                              ? 'text-rose-400 hover:text-rose-300'
                              : 'text-rose-600 hover:text-rose-800'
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

            {/* Footer do Drawer com Segurança e Aviso Legal */}
            <div
              className={`pt-4 border-t space-y-2 ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              {onOpenLegalNotice && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenLegalNotice();
                  }}
                  className={`flex items-center justify-center gap-1.5 w-full py-1.5 text-[10px] uppercase tracking-widest transition-colors font-mono font-medium ${
                    isDark
                      ? 'text-emerald-400 hover:text-emerald-300'
                      : 'text-emerald-700 hover:text-emerald-900'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Aviso Legal de Autoria</span>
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
