import React, { useEffect, useState } from 'react';
import { 
  X, 
  Calendar, 
  Layers, 
  Check, 
  Sparkles,
  Share2,
  Trash2,
  Pencil,
  ExternalLink
} from 'lucide-react';
import { VideoProject, ThemeMode } from '../types';
import { formatDateStrict } from '../utils/dateUtils';
import { SafeHTML } from './SafeHTML';
import { CustomVideoPlayer } from './CustomVideoPlayer';
import { 
  getGuaranteedThumbnail, 
  extractYouTubeId, 
  captureVideoFrame, 
  capturedFrameCache 
} from '../utils/videoUtils';
import { sanitizeThumbnailUrl, sanitizeVideoExternalUrl } from '../utils/securityUtils';

interface VideoModalProps {
  video: VideoProject | null;
  onClose: () => void;
  onEditVideo?: (video: VideoProject) => void;
  onDeleteVideo?: (id: string) => void;
  onOpenContactModal?: (referenceVideo?: VideoProject) => void;
  theme: ThemeMode;
}

export const VideoModal: React.FC<VideoModalProps> = ({
  video,
  onClose,
  onEditVideo,
  onDeleteVideo,
  onOpenContactModal,
  theme,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [thumbSrc, setThumbSrc] = useState<string>('');
  const isDark = theme === 'dark';

  useEffect(() => {
    setConfirmDelete(false);
  }, [video]);

  useEffect(() => {
    if (!video) {
      setThumbSrc('');
      return;
    }
    const initialThumb = getGuaranteedThumbnail(
      video.videoUrl,
      video.embedUrl,
      video.thumbnailUrl,
      video.category,
      video.format
    );
    setThumbSrc(initialThumb);

    const youtubeId = extractYouTubeId(video.videoUrl) || extractYouTubeId(video.embedUrl);
    if (!video.thumbnailUrl && !youtubeId && (video.videoUrl || video.embedUrl)) {
      const srcToCapture = video.videoUrl || video.embedUrl;
      if (capturedFrameCache.has(srcToCapture)) {
        const safeCached = sanitizeThumbnailUrl(capturedFrameCache.get(srcToCapture));
        if (safeCached) setThumbSrc(safeCached);
      } else {
        captureVideoFrame(srcToCapture, 1.5)
          .then((captured) => {
            const safeCaptured = sanitizeThumbnailUrl(captured);
            if (safeCaptured) setThumbSrc(safeCaptured);
          })
          .catch(() => {});
      }
    }
  }, [video]);

  // Auto-reset confirmDelete state after 4 seconds of inactivity
  useEffect(() => {
    if (confirmDelete) {
      const timer = setTimeout(() => {
        setConfirmDelete(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmDelete]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!video) return null;

  const isVertical = video.format === 'vertical';
  const formattedDate = formatDateStrict(video.date);
  const safeExternalVideoUrl = sanitizeVideoExternalUrl(video.videoUrl);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(safeExternalVideoUrl || window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="video-player-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      {/* Container do Modal */}
      <div
        className={`relative w-full max-h-[92vh] border rounded-3xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${
          isVertical ? 'max-w-xl' : 'max-w-4xl'
        } ${
          isDark
            ? 'bg-[#0a0a0a] border-white/10 text-white'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header do Modal */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark
              ? 'bg-[#050505] border-white/10'
              : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden pr-2 flex-wrap">
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-widest border ${
                isDark
                  ? 'bg-white/10 text-white border-white/20'
                  : 'bg-zinc-200 text-zinc-900 border-zinc-300'
              }`}
            >
              {isVertical ? '9:16 Vertical' : '16:9 Horizontal'}
            </span>
            <div
              className={`flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider ${
                isDark ? 'text-white/70' : 'text-zinc-600'
              }`}
            >
              <span className={isDark ? 'text-white/50' : 'text-zinc-500'}>
                {video.category}
              </span>
              {video.subcategory && (
                <>
                  <span className={isDark ? 'text-white/30' : 'text-zinc-400'}>›</span>
                  <span
                    className={`font-semibold px-2.5 py-0.5 rounded-full text-[10px] border ${
                      isDark
                        ? 'text-emerald-400 bg-emerald-950/40 border-emerald-500/30'
                        : 'text-emerald-700 bg-emerald-50 border-emerald-300'
                    }`}
                  >
                    {video.subcategory}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="modal-copy-link"
              onClick={handleCopyLink}
              className={`p-2 rounded-full border transition-all ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border-white/10'
                  : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 border-zinc-200'
              }`}
              title="Copiar link do vídeo"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
            <button
              id="modal-close-btn"
              onClick={onClose}
              className={`p-2 rounded-full border transition-all ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border-white/10'
                  : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 border-zinc-200'
              }`}
              aria-label="Fechar modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Corpo do Modal: Player de Vídeo Customizado do Site e Detalhes */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-6">
          {/* Player Customizado com Identidade Própria e Controles Nativos do Site */}
          <div className="flex justify-center rounded-2xl overflow-hidden border border-zinc-800/80">
            <CustomVideoPlayer 
              key={`result-player-${video.id}`}
              video={{
                ...video,
                thumbnailUrl: thumbSrc,
              }} 
              theme={theme} 
              autoPlay={true} 
            />
          </div>

          {/* Informações permanentes abaixo do player */}
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2
                  className={`text-base sm:text-lg font-bold uppercase font-['Outfit',sans-serif] tracking-tight ${
                    isDark ? 'text-white' : 'text-zinc-900'
                  }`}
                >
                  {video.title}
                </h2>
                {video.clientName && (
                  <p
                    className={`text-xs font-mono uppercase tracking-wider mt-1 ${
                      isDark ? 'text-white/50' : 'text-zinc-500'
                    }`}
                  >
                    Cliente / Canal: {video.clientName}
                  </p>
                )}
              </div>

              {/* Data Estritamente Formatada dd-mm-aaaa */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono uppercase tracking-wider shrink-0 self-start ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white/80'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-700'
                }`}
              >
                <Calendar
                  className={`w-3.5 h-3.5 ${
                    isDark ? 'text-white/60' : 'text-zinc-500'
                  }`}
                />
                <span>Data: {formattedDate}</span>
              </div>
            </div>

            {/* Descrição do Trabalho Realizado */}
            {video.description && (
              <div
                className={`p-4 rounded-lg border text-xs leading-relaxed ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white/70'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                }`}
              >
                <p
                  className={`font-mono font-semibold mb-1.5 text-[10px] uppercase tracking-widest ${
                    isDark ? 'text-white/90' : 'text-zinc-900'
                  }`}
                >
                  Detalhes da Pós-Produção:
                </p>
                <SafeHTML html={video.description} />
              </div>
            )}

            {/* Softwares e Técnicas de Edição */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Softwares Utilizados */}
              {video.tools && video.tools.length > 0 && (
                <div
                  className={`p-4 rounded-lg border ${
                    isDark
                      ? 'bg-white/5 border-white/10'
                      : 'bg-zinc-50 border-zinc-200'
                  }`}
                >
                  <p
                    className={`text-[10px] font-mono font-semibold uppercase tracking-widest mb-2.5 flex items-center gap-1.5 ${
                      isDark ? 'text-white/50' : 'text-zinc-500'
                    }`}
                  >
                    <Layers
                      className={`w-3.5 h-3.5 ${
                        isDark ? 'text-white/70' : 'text-zinc-600'
                      }`}
                    />
                    <span>Softwares & Ferramentas</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {video.tools.map((tool) => (
                      <span
                        key={tool}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border ${
                          isDark
                            ? 'bg-white/5 text-white/80 border-white/10'
                            : 'bg-white text-zinc-800 border-zinc-200 shadow-xs'
                        }`}
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Técnicas / Foco da Edição */}
              {video.tags && video.tags.length > 0 && (
                <div
                  className={`p-4 rounded-lg border ${
                    isDark
                      ? 'bg-white/5 border-white/10'
                      : 'bg-zinc-50 border-zinc-200'
                  }`}
                >
                  <p
                    className={`text-[10px] font-mono font-semibold uppercase tracking-widest mb-2.5 flex items-center gap-1.5 ${
                      isDark ? 'text-white/50' : 'text-zinc-500'
                    }`}
                  >
                    <Sparkles
                      className={`w-3.5 h-3.5 ${
                        isDark ? 'text-white/70' : 'text-zinc-600'
                      }`}
                    />
                    <span>Técnicas de Edição</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {video.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border ${
                          isDark
                            ? 'bg-white/5 text-white/80 border-white/10'
                            : 'bg-white text-zinc-800 border-zinc-200 shadow-xs'
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

            {/* Barra Inferior com Ações */}
            <div
              className={`pt-4 border-t flex flex-wrap items-center justify-between gap-3 ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {safeExternalVideoUrl && (
                  <a
                    href={safeExternalVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider font-semibold border transition-all ${
                      isDark
                        ? 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                        : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border-zinc-200 shadow-2xs'
                    }`}
                  >
                    <span>Ver o canal no Youtube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {onEditVideo && (
                  <button
                    onClick={() => {
                      onEditVideo(video);
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider border transition-all ${
                      isDark
                        ? 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                        : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border-zinc-200 shadow-2xs'
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Editar Vídeo</span>
                  </button>
                )}

                {onDeleteVideo && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDelete) {
                        onDeleteVideo(video.id);
                        onClose();
                      } else {
                        setConfirmDelete(true);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider border transition-all ${
                      confirmDelete
                        ? 'bg-rose-600 text-white border-rose-500 font-bold animate-pulse shadow-md'
                        : isDark
                        ? 'text-rose-400 hover:bg-rose-950/30 border-rose-900/30'
                        : 'text-rose-600 hover:bg-rose-50 border-rose-200'
                    }`}
                    title={confirmDelete ? "Clique para confirmar exclusão permanente" : "Excluir este vídeo"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{confirmDelete ? 'Confirmar Exclusão?' : 'Excluir'}</span>
                  </button>
                )}
              </div>

              {onOpenContactModal && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenContactModal(video);
                  }}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-widest font-mono font-bold transition-all shadow-md ${
                    isDark
                      ? 'bg-white text-black hover:bg-white/90 shadow-white/10'
                      : 'bg-zinc-900 text-white hover:bg-black shadow-zinc-400/20'
                  }`}
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 fill-current ${
                      isDark ? 'text-black' : 'text-white'
                    }`}
                  />
                  <span>Quero um vídeo neste estilo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
  );
};
