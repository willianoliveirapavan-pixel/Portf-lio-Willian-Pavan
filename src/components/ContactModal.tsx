import React, { useState, useEffect } from 'react';
import { 
  X, 
  MessageSquare, 
  Sparkles,
  ExternalLink,
  Film
} from 'lucide-react';
import { EditorProfile, ThemeMode, VideoProject } from '../types';
import {
  buildSafeWhatsAppUrl,
  sanitizePlainText,
  sanitizeVideoExternalUrl,
} from '../utils/securityUtils';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EditorProfile;
  initialPreferredChannel?: 'whatsapp';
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

  const safeReferenceUrl = referenceVideo
    ? sanitizeVideoExternalUrl(referenceVideo.videoUrl) || sanitizeVideoExternalUrl(referenceVideo.embedUrl)
    : null;

  const buildMessage = () => {
    const cleanClient = sanitizePlainText(clientName, 80) || 'Cliente';
    const cleanDetails = sanitizePlainText(projectDetails, 1000);
    const videoRefText = referenceVideo
      ? `\n- 🎬 Vídeo de Referência do seu portfólio:\n  Título: "${sanitizePlainText(referenceVideo.title, 180)}"${
          safeReferenceUrl ? `\n  Link: ${safeReferenceUrl}` : ''
        }\n`
      : '';

    return `Olá ${profile.name}! Gostaria de solicitar um orçamento de edição de vídeo:
- Meu nome: ${cleanClient}
- Tipo de projeto: ${projectType}
- Frequência / Quantidade: ${videoQuantity}${videoRefText}
${cleanDetails ? `- Detalhes adicionais: ${cleanDetails}` : ''}
Vi seu portfólio e quero um vídeo com esse padrão de qualidade!`;
  };

  const handleSendWhatsApp = () => {
    const msg = buildMessage();
    const url = buildSafeWhatsAppUrl(profile.whatsapp, msg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      id="contact-quote-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-lg border rounded-3xl shadow-2xl overflow-hidden my-6 transition-colors ${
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
              className={`text-sm font-bold uppercase tracking-wider font-display ${
                isDark ? 'text-white' : 'text-zinc-900'
              }`}
            >
              {referenceVideo ? 'Quero um Vídeo Neste Estilo' : 'Solicitar Orçamento no WhatsApp'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-full transition-all ${
              isDark
                ? 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200'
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
              className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-colors ${
                isDark
                  ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <Film className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                    Vídeo de Referência
                  </span>
                  {safeReferenceUrl && (
                    <a
                      href={safeReferenceUrl}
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
                {safeReferenceUrl && (
                  <p className="text-[10px] opacity-80 truncate font-mono mt-0.5">
                    {safeReferenceUrl}
                  </p>
                )}
                <p className="text-[9px] opacity-70 font-mono mt-1">
                  ✓ O link deste vídeo será incluído automaticamente na sua mensagem de WhatsApp!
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
              maxLength={80}
              placeholder="Ex: Pedro / Canal TechDaily"
              value={clientName || ''}
              onChange={(e) => setClientName(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none transition-colors ${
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
                className={`w-full px-3.5 py-2.5 border rounded-xl focus:outline-none transition-colors font-mono ${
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
                className={`w-full px-3.5 py-2.5 border rounded-xl focus:outline-none transition-colors font-mono ${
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
              maxLength={1000}
              placeholder="Ex: Quero cortes dinâmicos com legendas animadas, trilha sonora imersiva e sound design no mesmo estilo do vídeo..."
              value={projectDetails || ''}
              onChange={(e) => setProjectDetails(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none transition-colors resize-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Botão de Ação Direta pelo WhatsApp */}
          <div
            className={`pt-4 border-t space-y-3 ${
              isDark ? 'border-white/10' : 'border-zinc-200'
            }`}
          >
            <button
              id="contact-modal-send-whatsapp"
              onClick={handleSendWhatsApp}
              className={`w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-full font-mono text-xs uppercase tracking-widest font-bold transition-all shadow-md hover:scale-101 ${
                isDark
                  ? 'text-black bg-white hover:bg-white/90 shadow-white/10'
                  : 'text-white bg-zinc-900 hover:bg-black shadow-zinc-400/20'
              }`}
            >
              <MessageSquare className="w-4 h-4 fill-current text-emerald-500" />
              <span>Enviar Proposta Direto no WhatsApp</span>
            </button>
            
            <p
              className={`text-center text-[10px] font-mono ${
                isDark ? 'text-white/40' : 'text-zinc-500'
              }`}
            >
              Atendimento ágil diretamente pelo WhatsApp: {profile.whatsapp}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
