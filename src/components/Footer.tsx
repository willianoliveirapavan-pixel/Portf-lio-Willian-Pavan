import React from 'react';
import {
  MessageSquare,
  Sparkles,
  ArrowUp,
  Unlock,
} from 'lucide-react';
import { EditorProfile, ThemeMode } from '../types';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  profile: EditorProfile;
  onOpenContactModal: () => void;
  onOpenSecurityRules: () => void;
  onOpenLegalNotice?: () => void;
  theme: ThemeMode;
  isAdmin?: boolean;
  onOpenAdminModal?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  profile,
  onOpenContactModal,
  onOpenLegalNotice,
  theme,
  isAdmin = false,
  onOpenAdminModal,
}) => {
  const isDark = theme === 'dark';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cleanWhatsappNumber = profile.whatsapp.replace(/\D/g, '');

  return (
    <footer
      id="main-footer"
      className={`relative w-full border-t mt-12 sm:mt-20 text-xs transition-colors overflow-hidden ${
        isDark
          ? 'border-white/10 bg-[#06080f] text-[#F5F5F5]'
          : 'border-zinc-200/90 bg-white/80 text-zinc-900'
      }`}
    >
      {/* Subtle top gradient hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-violet-600/60 via-blue-500/60 to-emerald-400/60" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-[max(5rem,calc(env(safe-area-inset-bottom)+4.5rem))] sm:py-16 space-y-8 sm:space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10 items-start text-center md:text-left">
          {/* Coluna 1: Nome, Logo & Posicionamento */}
          <div className="space-y-3.5 sm:space-y-4 flex flex-col items-center md:items-start">
            <div className="flex items-center gap-3">
              <BrandLogo variant="icon" size="sm" />
              <span
                className={`font-black text-base uppercase tracking-tight font-display ${
                  isDark ? 'text-white' : 'text-zinc-900'
                }`}
              >
                {profile.name}
              </span>
            </div>
            <p
              className={`text-xs sm:text-[13px] leading-relaxed max-w-sm ${
                isDark ? 'text-white/65' : 'text-zinc-600'
              }`}
            >
              {profile.tagline}
            </p>
            <div
              className={`flex items-center justify-center md:justify-start gap-2 text-[10.5px] font-mono uppercase tracking-wider ${
                isDark ? 'text-white/50' : 'text-zinc-500'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>{profile.location}</span>
            </div>
          </div>

          {/* Coluna 2: Softwares & Experiências */}
          <div className="space-y-3.5 sm:space-y-4 flex flex-col items-center md:items-start">
            <p
              className={`font-mono text-[10.5px] uppercase tracking-widest font-semibold ${
                isDark ? 'text-cyan-300/80' : 'text-blue-700'
              }`}
            >
              Softwares & Experiência (10+ Anos)
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              {[
                'Adobe Premiere Pro',
                'After Effects',
                'Adobe Audition',
                'Retenção de YouTube',
                'Reels & TikToks 9:16',
                'Animações',
              ].map((spec) => (
                <span
                  key={spec}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-mono uppercase tracking-wider border transition-colors ${
                    isDark
                      ? 'bg-white/[0.04] text-white/80 border-white/10 hover:border-cyan-500/35'
                      : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-blue-300 shadow-2xs'
                  }`}
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>

          {/* Coluna 3: Ação Rápida e Contatos */}
          <div className="space-y-3.5 sm:space-y-4 md:text-right flex flex-col items-center md:items-end">
            <p
              className={`font-mono text-[10.5px] uppercase tracking-widest font-semibold ${
                isDark ? 'text-emerald-300/85' : 'text-emerald-700'
              }`}
            >
              Contato Direto
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1 justify-center md:justify-end w-full sm:w-auto">
              <a
                href={`https://wa.me/${cleanWhatsappNumber}?text=${encodeURIComponent(
                  'Olá! Vi seu portfólio de edição de vídeo e gostaria de solicitar um orçamento.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`min-h-[44px] px-5 py-2.5 text-xs uppercase tracking-wider font-mono font-bold transition-all rounded-full flex items-center justify-center gap-2 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isDark
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 shadow-xs'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-emerald-500" />
                <span>WhatsApp</span>
              </a>

              <button
                onClick={onOpenContactModal}
                className="min-h-[44px] px-5 py-2.5 text-xs uppercase tracking-wider font-mono font-bold transition-all rounded-full flex items-center justify-center gap-2 text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:from-violet-500 hover:via-blue-500 hover:to-cyan-400 shadow-[0_8px_20px_-6px_rgba(37,99,235,0.5)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Sparkles className="w-4 h-4 fill-current text-white" />
                <span>Orçamento</span>
              </button>
            </div>
          </div>
        </div>

        {/* Linha Divisória e Copyright */}
        <div
          className={`pt-7 sm:pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-[10.5px] font-mono uppercase tracking-wider text-center sm:text-left ${
            isDark
              ? 'border-white/10 text-white/45'
              : 'border-zinc-200 text-zinc-500'
          }`}
        >
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3">
            <p
              className="cursor-pointer select-none leading-relaxed"
              onDoubleClick={onOpenAdminModal}
              title={
                isAdmin
                  ? 'Modo Editor Ativo'
                  : 'Willian Pavan - Portfólio (Clique 2x para Acesso Restrito)'
              }
            >
              © {new Date().getFullYear()} {profile.name} • Portfólio de Edição de Vídeo
            </p>
            {onOpenLegalNotice && (
              <>
                <span className="hidden sm:inline opacity-30">•</span>
                <button
                  onClick={onOpenLegalNotice}
                  className={`min-h-[40px] sm:min-h-0 px-2 underline transition-colors ${
                    isDark
                      ? 'text-emerald-400 hover:text-emerald-300'
                      : 'text-emerald-700 hover:text-emerald-900'
                  }`}
                >
                  Aviso Legal de Autoria (100% Próprio)
                </button>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 sm:gap-4">
            {isAdmin && onOpenAdminModal && (
              <button
                onClick={onOpenAdminModal}
                className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2 transition-colors font-mono text-emerald-500 hover:text-emerald-400 font-bold"
                title="Gerenciar Modo Editor"
              >
                <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Editor Ativo</span>
              </button>
            )}

            <button
              onClick={scrollToTop}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-4 sm:px-3 py-1.5 rounded-full border transition-all ${
                isDark
                  ? 'border-white/10 bg-white/5 text-white/70 hover:text-white hover:border-cyan-400/40'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:text-zinc-900 hover:border-blue-300'
              }`}
            >
              <span>Topo</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
