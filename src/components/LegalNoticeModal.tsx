import React from 'react';
import { 
  X, 
  ShieldCheck, 
  FileCheck2, 
  MessageSquare, 
  FolderCheck, 
  AlertCircle, 
  CheckCircle2,
  Lock,
  Mail
} from 'lucide-react';
import { EditorProfile, ThemeMode } from '../types';

interface LegalNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EditorProfile;
  theme: ThemeMode;
}

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({
  isOpen,
  onClose,
  profile,
  theme,
}) => {
  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const cleanWhatsapp = profile.whatsapp.replace(/\D/g, '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className={`fixed inset-0 backdrop-blur-xs transition-opacity ${
          isDark ? 'bg-black/85' : 'bg-black/50'
        }`}
        onClick={onClose}
      />

      {/* Modal Card */}
      <div
        id="legal-notice-modal"
        className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border shadow-2xl z-10 transition-colors ${
          isDark
            ? 'bg-[#0c0c0c] border-white/15 text-white'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
      >
        {/* Cabeçalho */}
        <div
          className={`sticky top-0 z-10 flex items-center justify-between p-5 border-b backdrop-blur-md ${
            isDark
              ? 'bg-[#0c0c0c]/95 border-white/10'
              : 'bg-white/95 border-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3
                className={`text-sm font-bold uppercase tracking-wider font-display ${
                  isDark ? 'text-white' : 'text-zinc-900'
                }`}
              >
                Aviso Legal & Termo de Autoria e Autenticidade
              </h3>
              <p
                className={`text-[10px] font-mono uppercase tracking-widest ${
                  isDark ? 'text-white/50' : 'text-zinc-500'
                }`}
              >
                Garantia de Edição 100% Autoral por {profile.name} (Editor Único)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-full transition-all ${
              isDark
                ? 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200'
            }`}
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-6 space-y-5 text-xs">
          {/* Destaque Principal */}
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3.5 transition-colors ${
              isDark
                ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-xs uppercase tracking-wide font-mono">
                Declaração Expressa de Autenticidade
              </p>
              <p className="text-xs leading-relaxed opacity-95">
                Todos os vídeos, cortes, vinhetas, pós-produções e motion graphics exibidos neste portfólio foram <strong>integralmente e exclusivamente editados por mim ({profile.name})</strong>. Sou um editor único, sem equipe ou intermediários. Aqui não há nenhum projeto de outro profissional.
              </p>
            </div>
          </div>

          {/* Justificativa e Posicionamento */}
          <div className="space-y-2">
            <h4
              className={`font-mono text-[11px] uppercase tracking-wider font-bold ${
                isDark ? 'text-white/80' : 'text-zinc-800'
              }`}
            >
              Por que este aviso é necessário?
            </h4>
            <p
              className={`text-xs leading-relaxed ${
                isDark ? 'text-white/70' : 'text-zinc-600'
              }`}
            >
              Infelizmente, é frequente no mercado audiovisual a apropriação indevida de trabalhos de terceiros em portfólios falsos. Construí meu portfólio sob total ética, transparência e respeito aos criadores de conteúdo e contratantes. <strong>Aqui não há nenhum projeto de outro editor</strong>.
            </p>
          </div>

          {/* Pilares de Comprovação */}
          <div className="space-y-3">
            <h4
              className={`font-mono text-[11px] uppercase tracking-wider font-bold ${
                isDark ? 'text-white/80' : 'text-zinc-800'
              }`}
            >
              Garantias e Provas que Disponibilizo para Clientes
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Comprovação 1 */}
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  isDark
                    ? 'bg-white/[0.02] border-white/10'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2 text-emerald-500">
                  <MessageSquare className="w-4 h-4" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                    Prints e Conversas do WhatsApp
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-relaxed ${
                    isDark ? 'text-white/60' : 'text-zinc-600'
                  }`}
                >
                  Histórico completo de diálogo, alinhamento de roteiro, envio de prévias e aprovação final diretamente com os canais e donos dos projetos.
                </p>
              </div>

              {/* Comprovação 2 */}
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  isDark
                    ? 'bg-white/[0.02] border-white/10'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2 text-sky-500">
                  <FolderCheck className="w-4 h-4" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                    Arquivos de Projeto & Timelines
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-relaxed ${
                    isDark ? 'text-white/60' : 'text-zinc-600'
                  }`}
                >
                  Possuo os arquivos originais dos projetos nos softwares Adobe Premiere Pro e After Effects (.prproj / .aep), comprovando a montagem camada por camada.
                </p>
              </div>

              {/* Comprovação 3 */}
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  isDark
                    ? 'bg-white/[0.02] border-white/10'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2 text-amber-500">
                  <FileCheck2 className="w-4 h-4" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                    Mídias Brutas & Gravações
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-relaxed ${
                    isDark ? 'text-white/60' : 'text-zinc-600'
                  }`}
                >
                  Tenho acesso e guardo os arquivos originais de gameplay, gravações de câmera bruta, tracks de áudio separadas e versões de cortes sem tratamento.
                </p>
              </div>

              {/* Comprovação 4 */}
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  isDark
                    ? 'bg-white/[0.02] border-white/10'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2 text-purple-500">
                  <Lock className="w-4 h-4" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                    Direitos e Confidencialidade
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-relaxed ${
                    isDark ? 'text-white/60' : 'text-zinc-600'
                  }`}
                >
                  Todos os vídeos públicos são exibidos respeitando a autoria da edição e as diretrizes de divulgação autorizadas pelos respectivos canais.
                </p>
              </div>
            </div>
          </div>

          {/* Caixa de Segurança */}
          <div
            className={`p-3.5 rounded-2xl border flex items-center gap-2.5 ${
              isDark
                ? 'bg-white/5 border-white/10 text-white/70'
                : 'bg-zinc-100 border-zinc-200 text-zinc-700'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
            <p className="text-[11px] leading-snug font-mono">
              Se você é um cliente em potencial e deseja validar a autoria de qualquer vídeo específico antes de fechar contrato, forneço as comprovações com total transparência.
            </p>
          </div>
        </div>

        {/* Rodapé do Modal com Ações */}
        <div
          className={`p-5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 ${
            isDark ? 'border-white/10 bg-[#080808]' : 'border-zinc-200 bg-zinc-50'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Portfólio 100% Verificado</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                'Olá Willian! Vi seu aviso legal de autoria no portfólio e gostaria de falar sobre um projeto.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 sm:flex-initial px-5 py-2.5 text-xs uppercase tracking-widest font-mono font-bold rounded-full flex items-center justify-center gap-1.5 transition-all shadow-xs ${
                isDark
                  ? 'bg-white text-black hover:bg-white/90'
                  : 'bg-zinc-900 text-white hover:bg-black'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
              <span>Falar no WhatsApp</span>
            </a>

            <button
              onClick={onClose}
              className={`px-5 py-2.5 border text-xs uppercase tracking-widest font-mono font-semibold rounded-full transition-all ${
                isDark
                  ? 'border-white/20 text-white hover:bg-white/10'
                  : 'border-zinc-300 text-zinc-700 hover:bg-zinc-200 shadow-2xs'
              }`}
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
