import React from 'react';
import { 
  MessageSquare, 
  Mail, 
  ArrowUp,
  ShieldCheck,
  CheckCircle2,
  FileCheck,
  Lock,
  Unlock
} from 'lucide-react';
import { EditorProfile, ThemeMode } from '../types';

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
      className={`w-full border-t mt-24 text-xs transition-colors ${
        isDark
          ? 'border-white/10 bg-[#050505] text-[#F5F5F5]'
          : 'border-zinc-200 bg-zinc-100/70 text-zinc-900'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        {/* Bloco de Aviso Legal & Garantia de Autoria 100% */}
        <div
          id="legal-authenticity-card"
          className={`p-5 rounded-lg border transition-colors ${
            isDark
              ? 'bg-white/[0.02] border-white/10'
              : 'bg-white border-zinc-200 shadow-xs'
          }`}
        >
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-md bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Aviso Legal • Autoria 100% Própria Garantida
                  </span>
                  <span
                    className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded border ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white/50'
                        : 'bg-zinc-100 border-zinc-200 text-zinc-600'
                    }`}
                  >
                    Comprovação Disponível
                  </span>
                </div>
                <p
                  className={`text-xs leading-relaxed max-w-4xl ${
                    isDark ? 'text-white/70' : 'text-zinc-600'
                  }`}
                >
                  Todos os vídeos presentes neste portfólio foram integralmente editados por mim, <strong>{profile.name}</strong> (editor único). Não há vídeos de outros editores aqui. Para comprovar a autenticidade e garantir total transparência contra portfólios falsos, possuo os registros de aprovação com os clientes (prints do WhatsApp), arquivos de áudio brutos e timelines completas de projetos (.prproj/.aep).
                </p>
              </div>
            </div>

            {onOpenLegalNotice && (
              <button
                onClick={onOpenLegalNotice}
                className={`shrink-0 px-3.5 py-2 rounded-md border text-[11px] font-mono uppercase tracking-wider font-semibold transition-colors flex items-center gap-1.5 ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/15 text-white/80 hover:text-white'
                    : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-300 text-zinc-800'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Ler Termo de Autoria</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          {/* Coluna 1: Nome & Posicionamento */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div
                className={`w-6 h-6 rotate-45 flex items-center justify-center ${
                  isDark ? 'bg-white' : 'bg-zinc-900'
                }`}
              >
                <div
                  className={`w-3 h-3 -rotate-45 ${
                    isDark ? 'bg-black' : 'bg-white'
                  }`}
                />
              </div>
              <span
                className={`font-bold text-sm uppercase tracking-wider font-['Outfit',sans-serif] ${
                  isDark ? 'text-white' : 'text-zinc-900'
                }`}
              >
                {profile.name}
              </span>
            </div>
            <p
              className={`text-xs leading-relaxed max-w-sm ${
                isDark ? 'text-white/60' : 'text-zinc-600'
              }`}
            >
              {profile.tagline}
            </p>
            <div
              className={`flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest ${
                isDark ? 'text-white/40' : 'text-zinc-500'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{profile.location}</span>
            </div>
          </div>

          {/* Coluna 2: Softwares & Experiências */}
          <div className="space-y-3.5">
            <p
              className={`font-mono text-[10px] uppercase tracking-widest ${
                isDark ? 'text-white/50' : 'text-zinc-500'
              }`}
            >
              Softwares & Experiência (10+ Anos)
            </p>
            <div className="flex flex-wrap gap-1.5">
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
                  className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border ${
                    isDark
                      ? 'bg-white/5 text-white/70 border-white/10'
                      : 'bg-white text-zinc-700 border-zinc-200 shadow-xs'
                  }`}
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>

          {/* Coluna 3: Ação Rápida e Contatos */}
          <div className="space-y-3.5 md:text-right flex flex-col md:items-end">
            <p
              className={`font-mono text-[10px] uppercase tracking-widest ${
                isDark ? 'text-white/50' : 'text-zinc-500'
              }`}
            >
              Iniciar um Projeto
            </p>
            <p
              className={`text-xs max-w-xs ${
                isDark ? 'text-white/60' : 'text-zinc-600'
              }`}
            >
              Entre em contato para avaliar seu projeto, cronograma e orçamentos.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1 justify-start md:justify-end">
              <a
                href={`https://wa.me/${cleanWhatsappNumber}?text=${encodeURIComponent(
                  'Olá! Vi seu portfólio de edição e gostaria de solicitar um orçamento.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-4 py-2 text-xs uppercase tracking-widest font-mono font-bold transition-all rounded-md flex items-center gap-1.5 shadow-xs ${
                  isDark
                    ? 'bg-white text-black hover:bg-white/90'
                    : 'bg-zinc-900 text-white hover:bg-black'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                <span>WhatsApp</span>
              </a>

              <button
                onClick={onOpenContactModal}
                className={`px-4 py-2 border text-xs uppercase tracking-widest font-mono font-semibold transition-all rounded-md flex items-center gap-1.5 ${
                  isDark
                    ? 'border-white/20 text-white hover:bg-white hover:text-black'
                    : 'border-zinc-300 text-zinc-800 hover:bg-zinc-900 hover:text-white bg-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>E-mail</span>
              </button>
            </div>
          </div>
        </div>

        {/* Linha Divisória e Copyright */}
        <div
          className={`pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] font-mono uppercase tracking-widest ${
            isDark
              ? 'border-white/10 text-white/40'
              : 'border-zinc-200 text-zinc-500'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <p 
              className="cursor-pointer select-none"
              onDoubleClick={onOpenAdminModal}
              title={isAdmin ? "Modo Editor Ativo" : "Willian Pavan - Portfólio (Clique 2x para Acesso Restrito)"}
            >
              © {new Date().getFullYear()} {profile.name} • Portfólio de Edição de Vídeo
            </p>
            {onOpenLegalNotice && (
              <>
                <span className="hidden sm:inline opacity-30">•</span>
                <button
                  onClick={onOpenLegalNotice}
                  className={`underline transition-colors ${
                    isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-900'
                  }`}
                >
                  Aviso Legal de Autoria (100% Próprio)
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            {isAdmin && onOpenAdminModal && (
              <button
                onClick={onOpenAdminModal}
                className="inline-flex items-center gap-1.5 transition-colors font-mono text-emerald-500 hover:text-emerald-400 font-bold"
                title="Gerenciar Modo Editor"
              >
                <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Editor Ativo</span>
              </button>
            )}

            <button
              onClick={scrollToTop}
              className={`inline-flex items-center gap-1 transition-colors ${
                isDark ? 'text-white/40 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'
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
