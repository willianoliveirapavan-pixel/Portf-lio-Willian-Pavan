import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Play, 
  Calendar, 
  Clock, 
  Smartphone, 
  Monitor, 
  ExternalLink,
  Pencil,
  Sparkles,
  Trash2
} from 'lucide-react';
import { VideoProject, ThemeMode } from '../types';
import { formatDateStrict } from '../utils/dateUtils';
import { 
  extractYouTubeId, 
  getFallbackCover, 
  getGuaranteedThumbnail,
  captureVideoFrame,
  capturedFrameCache 
} from '../utils/videoUtils';

interface VideoCardProps {
  video: VideoProject;
  onSelectVideo: (video: VideoProject) => void;
  onEditVideo?: (video: VideoProject) => void;
  onDeleteVideo?: (id: string) => void;
  theme: ThemeMode;
  disableSpans?: boolean;
  index?: number;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  video,
  onSelectVideo,
  onEditVideo,
  onDeleteVideo,
  theme,
  disableSpans = false,
  index = 0,
}) => {
  const isDark = theme === 'dark';
  const isVertical = video.format === 'vertical';
  const formattedDate = formatDateStrict(video.date);

  const [confirmDelete, setConfirmDelete] = useState(false);

  // Auto-reset confirmDelete state after 4 seconds of inactivity
  useEffect(() => {
    if (confirmDelete) {
      const timer = setTimeout(() => {
        setConfirmDelete(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmDelete]);

  const youtubeId = extractYouTubeId(video.videoUrl) || extractYouTubeId(video.embedUrl);
  
  const initialThumb = getGuaranteedThumbnail(
    video.videoUrl,
    video.embedUrl,
    video.thumbnailUrl,
    video.category,
    video.format
  );

  const [thumbSrc, setThumbSrc] = useState<string>(initialThumb);
  const [imgErrorCount, setImgErrorCount] = useState<number>(0);

  // Se o vídeo não tiver thumbnail fornecida e não for do YouTube, tentar capturar frame diretamente do vídeo
  useEffect(() => {
    if (!video.thumbnailUrl && !youtubeId && (video.videoUrl || video.embedUrl)) {
      const srcToCapture = video.videoUrl || video.embedUrl;
      if (capturedFrameCache.has(srcToCapture)) {
        setThumbSrc(capturedFrameCache.get(srcToCapture)!);
      } else {
        captureVideoFrame(srcToCapture, 1.5)
          .then((captured) => {
            if (captured) setThumbSrc(captured);
          })
          .catch(() => {
            // Mantém a capa garantida por fallback temático
          });
      }
    }
  }, [video.thumbnailUrl, video.videoUrl, video.embedUrl, youtubeId]);

  const handleImageError = () => {
    if (imgErrorCount === 0 && youtubeId) {
      // Tenta a versão padrão de alta qualidade do YouTube
      setThumbSrc(`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`);
      setImgErrorCount(1);
    } else if (imgErrorCount === 1 && youtubeId) {
      // Tenta mqdefault do YouTube
      setThumbSrc(`https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`);
      setImgErrorCount(2);
    } else if (imgErrorCount === 2 && (video.videoUrl || video.embedUrl)) {
      // Tenta capturar frame do vídeo
      captureVideoFrame(video.videoUrl || video.embedUrl, 1.0)
        .then((frame) => {
          setThumbSrc(frame);
          setImgErrorCount(3);
        })
        .catch(() => {
          setThumbSrc(getFallbackCover(video.category, video.format));
          setImgErrorCount(4);
        });
    } else {
      // Fallback para capa temática de estúdio
      setThumbSrc(getFallbackCover(video.category, video.format));
      setImgErrorCount(5);
    }
  };

  return (
    <motion.div
      id={`video-card-${video.id}`}
      layout="position"
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.04, 0.3),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`group relative flex flex-col rounded-xl overflow-hidden border transition-all duration-300 will-change-transform ${
        disableSpans
          ? 'w-full'
          : isVertical
            ? 'col-span-6 sm:col-span-4 lg:col-span-3'
            : 'col-span-12 sm:col-span-6 lg:col-span-4'
      } ${
        isDark
          ? 'bg-[#0a0a0a] border-white/10 hover:border-white/25 hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.8)]'
          : 'bg-white border-zinc-200 hover:border-zinc-300 hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.08)]'
      }`}
    >
      {/* Contêiner da Thumbnail com Aspect Ratio Estrito e Seguro */}
      <div
        onClick={() => onSelectVideo(video)}
        className={`relative w-full overflow-hidden cursor-pointer bg-black ${
          isVertical ? 'aspect-[9/16]' : 'aspect-[16/9]'
        }`}
      >
        {/* Imagem de Fundo / Thumbnail com Zoom Suave */}
        <img
          src={thumbSrc}
          alt={video.title}
          onError={handleImageError}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-500 ease-out grayscale-[5%] group-hover:grayscale-0 will-change-transform"
          loading="lazy"
        />

        {/* Gradiente Escuro Suave com Transição de Fade no Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-80 group-hover:opacity-50 transition-opacity duration-300 ease-out pointer-events-none" />

        {/* Badges Superiores: Formato e Duração com Fade Suave */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none transition-all duration-300 group-hover:translate-y-[-2px]">
          <div className="flex items-center gap-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider bg-black/80 text-white border border-white/20 backdrop-blur-md transition-colors duration-300 group-hover:border-white/40">
              {isVertical ? (
                <>
                  <Smartphone className="w-2.5 h-2.5 text-white/80" />
                  <span>9:16</span>
                </>
              ) : (
                <>
                  <Monitor className="w-2.5 h-2.5 text-white/80" />
                  <span>16:9</span>
                </>
              )}
            </span>

            {video.isRecent && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] font-mono font-bold uppercase tracking-wider bg-amber-500 text-black border border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.5)] animate-pulse">
                <Sparkles className="w-2 h-2 fill-amber-950 text-amber-950" />
                <span>Último</span>
              </span>
            )}
          </div>

          {video.duration && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-medium bg-black/80 text-white/90 backdrop-blur-xs border border-white/20">
              <Clock className="w-2.5 h-2.5 text-white/60" />
              <span>{video.duration}</span>
            </span>
          )}
        </div>

        {/* Botão Central de Play no Hover com Microinteração Minimalista */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center transform scale-75 opacity-0 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 ease-out shadow-[0_8px_24px_rgb(0,0,0,0.4)]">
            <Play className="w-4 h-4 ml-0.5 fill-current text-black" />
          </div>
        </div>

        {/* Categoria e Subcategoria sobreposta no canto inferior da thumb */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1 pointer-events-none overflow-hidden">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider backdrop-blur-xs truncate border ${
            video.isRecommendation
              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/30'
              : 'bg-black/85 text-white/90 border-white/10'
          }`}>
            {video.isRecommendation && <Sparkles className="w-2 h-2 text-emerald-400" />}
            <span>{video.isRecommendation ? 'Recomendado' : video.category}</span>
            {!video.isRecommendation && video.subcategory && (
              <>
                <span className="text-white/40 font-sans">›</span>
                <span className="text-emerald-400 font-semibold">{video.subcategory}</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Seção Inferior de Dados: Título e Data de Publicação estrita dd-mm-aaaa */}
      <div
        className={`p-3 sm:p-3.5 flex flex-col flex-1 justify-between transition-colors ${
          isDark ? 'bg-[#0a0a0a]' : 'bg-white'
        }`}
      >
        <div>
          {/* Título do Vídeo */}
          <h3
            onClick={() => onSelectVideo(video)}
            className={`text-xs sm:text-[13px] font-bold line-clamp-2 cursor-pointer transition-colors leading-snug tracking-tight font-rounded ${
              isDark
                ? 'text-white hover:text-white/70'
                : 'text-zinc-900 hover:text-zinc-600'
            }`}
            title={video.title}
          >
            {video.title}
          </h3>

          {/* Nome do Cliente / Canal com Destaque Elegante */}
          {video.clientName && (
            <div className="mt-1 flex items-center gap-1 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md text-[10px] font-rounded font-semibold tracking-normal border transition-colors ${
                  isDark
                    ? 'bg-white/10 border-white/15 text-white/90'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-900'
                }`}
                title={`Canal / Criador: ${video.clientName}`}
              >
                <span className="w-1 h-1 rounded-full bg-emerald-400"></span>
                <span className="truncate max-w-[160px]">{video.clientName}</span>
              </span>
            </div>
          )}

          {/* Tags de Softwares / Ferramentas utilizadas */}
          {video.tools && video.tools.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {video.tools.slice(0, 3).map((tool) => (
                <span
                  key={tool}
                  className={`px-2 py-0.2 rounded-md text-[9px] font-mono uppercase tracking-wider border ${
                    isDark
                      ? 'bg-white/5 text-white/70 border-white/10'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  {tool}
                </span>
              ))}
              {video.tools.length > 3 && (
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[8.5px] font-mono ${
                    isDark ? 'text-white/40' : 'text-zinc-400'
                  }`}
                >
                  +{video.tools.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Rodapé do Card com a Data Estrita no formato dd-mm-aaaa */}
        <div
          className={`pt-2.5 mt-2.5 border-t flex items-center justify-between text-[10px] ${
            isDark ? 'border-white/10 text-white/50' : 'border-zinc-100 text-zinc-500'
          }`}
        >
          {/* Data de Publicação Estritamente dd-mm-aaaa */}
          <div
            id={`video-date-${video.id}`}
            className={`flex items-center gap-1.5 font-mono font-medium text-[11px] ${
              isDark ? 'text-white/80' : 'text-zinc-700'
            }`}
            title={`Data de publicação: ${formattedDate}`}
          >
            <Calendar
              className={`w-3 h-3 ${isDark ? 'text-white/60' : 'text-zinc-400'}`}
            />
            <span>{formattedDate}</span>
          </div>

          {/* Ações rápidas: Editar, Excluir e Ver */}
          <div className="flex items-center gap-1.5">
            {onEditVideo && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditVideo(video);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-all border ${
                  isDark
                    ? 'text-white/70 hover:text-white border-white/10 hover:border-white/30 bg-white/5'
                    : 'text-zinc-600 hover:text-zinc-950 border-zinc-200 hover:border-zinc-400 bg-zinc-50'
                }`}
                title="Editar este vídeo"
              >
                <Pencil className="w-2.5 h-2.5" />
                <span>Editar</span>
              </button>
            )}

            {onDeleteVideo && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirmDelete) {
                    onDeleteVideo(video.id);
                  } else {
                    setConfirmDelete(true);
                  }
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-all border ${
                  confirmDelete
                    ? 'bg-rose-600 text-white border-rose-500 font-bold animate-pulse'
                    : isDark
                    ? 'text-rose-400/80 hover:text-rose-300 border-rose-950/40 hover:border-rose-900/60 bg-rose-950/20'
                    : 'text-rose-600 hover:text-rose-800 border-rose-200 hover:border-rose-300 bg-rose-50'
                }`}
                title={confirmDelete ? "Clique novamente para confirmar exclusão" : "Excluir este vídeo"}
              >
                <Trash2 className="w-2.5 h-2.5" />
                <span>{confirmDelete ? 'Confirmar?' : 'Excluir'}</span>
              </button>
            )}

            <button
              onClick={() => onSelectVideo(video)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest transition-all ${
                isDark
                  ? 'text-white/70 hover:text-white hover:bg-white/5'
                  : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 font-semibold'
              }`}
            >
              <span>Ver</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
