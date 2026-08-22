import React, { useState, useEffect } from 'react';
import { 
  X, 
  MessageSquare, 
  Mail, 
  Copy, 
  Check, 
  Sparkles,
  ExternalLink,
  Film
} from 'lucide-react';
import { EditorProfile, ThemeMode, VideoProject } from '../types';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EditorProfile;
  initialPreferredChannel?: 'whatsapp' | 'email';
  referenceVideo?: VideoProject | null;
  theme: ThemeMode;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  profile,
  referenceVideo,
  theme,
}) => {
  const [projectType, setProjectType] = useState('YouTube Gameplay / Longo');
  const [videoQuantity, setVideoQuantity] = useState('1 a 4 vídeos / mês');
  const [projectDetails, setProjectDetails] = useState('');
  const [clientName, setClientName] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Pré-ajustar tipo de projeto se houver vídeo de referência
  useEffect(() => {
    if (referenceVideo) {
      if (referenceVideo.format === 'vertical') {
        setProjectType('Vídeos Verticais (Reels / TikToks / Shorts)');
      } else if (referenceVideo.category.toLowerCase().includes('game')) {
        setProjectType('YouTube Gameplay / Longo');
      } else if (referenceVideo.category.toLowerCase().includes('vlog')) {
        setProjectType('Vlog / Documentário');
      } else if (referenceVideo.category.toLowerCase().includes('comerc')) {
        setProjectType('Comercial / Teaser Institucional');
      } else if (referenceVideo.category.toLowerCase().includes('motion')) {
        setProjectType('Motion Graphics & Efeitos VFX');
      }
    }
  }, [referenceVideo, isOpen]);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const cleanWhatsapp = profile.whatsapp.replace(/\D/g, '');

  const buildMessage = () => {
    const videoRefText = referenceVideo 
      ? `\n- 🎬 Vídeo de Referência do seu portfólio:\n  Título: "${referenceVideo.title}"\n  Link: ${referenceVideo.videoUrl || referenceVideo.embedUrl}\n`
      : '';

    return `Olá ${profile.name}! Gostaria de solicitar um orçamento de edição de vídeo:
- Meu nome: ${clientName || 'Cliente'}
- Tipo de projeto: ${projectType}
- Frequência / Quantidade: ${videoQuantity}${videoRefText}
${projectDetails ? `- Detalhes adicionais: ${projectDetails}` : ''}
Vi seu portfólio e quero um vídeo com esse padrão de qualidade!`;
  };

  const handleSendWhatsApp = () => {
    const msg = buildMessage();
    const url = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleSendEmail = () => {
    const msg = buildMessage();
    const subject = referenceVideo 
      ? `Orçamento de Edição [Estilo: ${referenceVideo.title}] - ${clientName || 'Projeto'}`
      : `Orçamento de Edição de Vídeo: ${projectType} - ${clientName || 'Projeto'}`;
    const url = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
    window.location.href = url;
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(profile.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div
      id="contact-quote-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-lg border rounded-xl shadow-2xl overflow-hidden my-6 transition-colors ${
          isDark
            ? 'bg-[#0a0a0a] border-white/10 text-white'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'bg-[#050505] border-white/10' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles
              className={`w-4 h-4 ${isDark ? 'text-white' : 'text-zinc-900'}`}
            />
            <h3
              className={`text-sm font-bold uppercase tracking-wider font-['Outfit',sans-serif] ${
                isDark ? 'text-white' : 'text-zinc-900'
              }`}
            >
              {referenceVideo ? 'Quero um Vídeo Neste Estilo' : 'Solicitar Orçamento de Edição'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded transition-colors ${
              isDark
                ? 'bg-white/5 text-white/50 hover:text-white'
                : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-6 space-y-4 text-xs">
          {/* Card Informativo do Vídeo Selecionado / Link de Referência */}
          {referenceVideo && (
            <div
              className={`p-3 rounded-lg border flex items-start gap-3 transition-colors ${
                isDark
                  ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <Film className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                    Vídeo Escolhido como Referência
                  </span>
                  {referenceVideo.videoUrl && (
                    <a
                      href={referenceVideo.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] underline hover:opacity-80"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
                <p className="font-semibold truncate text-xs mt-0.5">
                  {referenceVideo.title}
                </p>
                <p className="text-[10px] opacity-80 truncate font-mono mt-0.5">
                  {referenceVideo.videoUrl || referenceVideo.embedUrl}
                </p>
                <p className="text-[9px] opacity-70 font-mono mt-1">
                  ✓ O link deste vídeo será incluído automaticamente no seu WhatsApp e E-mail!
                </p>
              </div>
            </div>
          )}

          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Seu Nome ou Canal / Empresa
            </label>
            <input
              type="text"
              placeholder="Ex: Pedro / Canal TechDaily"
              value={clientName || ''}
              onChange={(e) => setClientName(e.target.value)}
              className={`w-full px-3.5 py-2.5 border rounded-md focus:outline-none transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                  isDark ? 'text-white/80' : 'text-zinc-700'
                }`}
              >
                Tipo de Vídeo
              </label>
              <select
                value={projectType || ''}
                onChange={(e) => setProjectType(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-md focus:outline-none transition-colors font-mono ${
                  isDark
                    ? 'bg-zinc-900 border-white/10 text-white focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 focus:border-zinc-700'
                }`}
              >
                <option value="YouTube Gameplay / Longo">YouTube Gameplay</option>
                <option value="Vlog / Documentário">Vlog / Documentário</option>
                <option value="Vídeos Verticais (Reels / TikToks / Shorts)">
                  Vídeos Verticais (9:16)
                </option>
                <option value="Comercial / Teaser Institucional">
                  Comercial / Anúncio
                </option>
                <option value="Motion Graphics & Efeitos VFX">Motion Graphics & VFX</option>
                <option value="Pacote Completo / Mensal">Pacote Mensal Fixo</option>
              </select>
            </div>

            <div>
              <label
                className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                  isDark ? 'text-white/80' : 'text-zinc-700'
                }`}
              >
                Volume Estimado
              </label>
              <select
                value={videoQuantity || ''}
                onChange={(e) => setVideoQuantity(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-md focus:outline-none transition-colors font-mono ${
                  isDark
                    ? 'bg-zinc-900 border-white/10 text-white focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 focus:border-zinc-700'
                }`}
              >
                <option value="Projeto Único (1 vídeo)">1 vídeo avulso</option>
                <option value="2 a 4 vídeos por mês">2 a 4 vídeos / mês</option>
                <option value="8 a 12 vídeos por mês (Reels)">8 a 12 Reels / mês</option>
                <option value="Produção Diária Contínua">Produção Diária</option>
              </select>
            </div>
          </div>

          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Detalhes ou Referências Adicionais
            </label>
            <textarea
              rows={3}
              placeholder="Ex: Quero cortes dinâmicos com legendas animadas, trilha sonora imersiva e sound design no mesmo estilo do vídeo..."
              value={projectDetails || ''}
              onChange={(e) => setProjectDetails(e.target.value)}
              className={`w-full px-3.5 py-2.5 border rounded-md focus:outline-none transition-colors resize-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Botões de Ação Direta */}
          <div
            className={`pt-4 border-t space-y-3 ${
              isDark ? 'border-white/10' : 'border-zinc-200'
            }`}
          >
            <p
              className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${
                isDark ? 'text-white/50' : 'text-zinc-500'
              }`}
            >
              Enviar proposta com link de referência incluído:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                id="contact-modal-send-whatsapp"
                onClick={handleSendWhatsApp}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-md font-mono text-xs uppercase tracking-widest font-bold transition-all shadow-xs ${
                  isDark
                    ? 'text-black bg-white hover:bg-white/90'
                    : 'text-white bg-zinc-900 hover:bg-black'
                }`}
              >
                <MessageSquare className="w-4 h-4 fill-current text-emerald-500" />
                <span>WhatsApp</span>
              </button>

              <button
                id="contact-modal-send-email"
                onClick={handleSendEmail}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-md font-mono text-xs uppercase tracking-widest font-semibold border transition-all ${
                  isDark
                    ? 'text-white bg-white/5 hover:bg-white/10 border-white/20'
                    : 'text-zinc-800 bg-zinc-100 hover:bg-zinc-200 border-zinc-300'
                }`}
              >
                <Mail className="w-4 h-4" />
                <span>E-mail</span>
              </button>
            </div>

            {/* Cópia rápida do E-mail */}
            <div
              className={`flex items-center justify-between p-2.5 rounded border text-[11px] font-mono ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white/60'
                  : 'bg-zinc-50 border-zinc-200 text-zinc-600'
              }`}
            >
              <span className="truncate">{profile.email}</span>
              <button
                onClick={handleCopyEmail}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded transition-colors ${
                  isDark
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : 'bg-zinc-200 hover:bg-zinc-300 text-zinc-900'
                }`}
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
