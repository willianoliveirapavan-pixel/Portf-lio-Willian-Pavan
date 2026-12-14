import React, { useState, useEffect, memo } from 'react';
import {
  Play,
  Calendar,
  Clock,
  Smartphone,
  Monitor,
  ExternalLink,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { VideoProject, ThemeMode } from '../types';
import { formatDateStrict } from '../utils/dateUtils';
import {
  extractYouTubeId,
  getFallbackCover,
  getGuaranteedThumbnail,
  captureVideoFrame,
  capturedFrameCache,
} from '../utils/videoUtils';
import { sanitizeThumbnailUrl } from '../utils/securityUtils';

interface VideoCardProps {
  video: VideoProject;
  onSelectVideo: (video: VideoProject) => void;
  onEditVideo?: (video: VideoProject) => void;
  onDeleteVideo?: (id: string) => void;
  theme: ThemeMode;
  disableSpans?: boolean;
  isPriority?: boolean;
}

const VideoCardComponent: React.FC<VideoCardProps> = ({
  video,
  onSelectVideo,
  onEditVideo,
  onDeleteVideo,
  theme,
  disableSpans = false,
  isPriority = false,
}) => {
  const isDark = theme === 'dark';
  const isVertical = video.format === 'vertical';
  const formattedDate = formatDateStrict(video.date);

  const [confirmDelete, setConfirmDelete] = useState(false);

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

  useEffect(() => {
    setThumbSrc(initialThumb);
    setImgErrorCount(0);
  }, [initialThumb]);

  useEffect(() => {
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
  }, [video.thumbnailUrl, video.videoUrl, video.embedUrl, youtubeId]);

  const handleImageError = () => {
    if (imgErrorCount === 0 && youtubeId) {
      setThumbSrc(`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`);
      setImgErrorCount(1);
    } else if (imgErrorCount === 1 && youtubeId) {
      setThumbSrc(`https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`);
      setImgErrorCount(2);
    } else if (imgErrorCount === 2 && (video.videoUrl || video.embedUrl)) {
      captureVideoFrame(video.videoUrl || video.embedUrl, 1.0)
        .then((frame) => {
          const safeFrame = sanitizeThumbnailUrl(frame);
          setThumbSrc(safeFrame || getFallbackCover(video.category, video.format));
          setImgErrorCount(3);
        })
        .catch(() => {
          setThumbSrc(getFallbackCover(video.category, video.format));
          setImgErrorCount(4);
        });
    } else {
      setThumbSrc(getFallbackCover(video.category, video.format));
      setImgErrorCount(5);
    }
  };

  const getToolBadgeStyle = (tool: string) => {
    const t = tool.toLowerCase();
    if (t.includes('premiere')) {
      return isDark
        ? 'bg-violet-500/15 text-violet-200 border-violet-500/30'
        : 'bg-violet-50 text-violet-800 border-violet-200';
    }
    if (t.includes('after')) {
      return isDark
        ? 'bg-cyan-500/15 text-cyan-200 border-cyan-500/30'
        : 'bg-sky-50 text-sky-800 border-sky-200';
    }
    return isDark
      ? 'bg-white/[0.06] text-white/75 border-white/10'
      : 'bg-zinc-100 text-zinc-700 border-zinc-200';
  };

  return (
    <div
      id={`video-card-${video.id}`}
      className={`group relative flex flex-col rounded-3xl overflow-hidden border transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 ${
        isVertical ? 'cv-card-vertical' : 'cv-card-horizontal'
      } ${
        disableSpans
          ? 'w-full'
          : isVertical
          ? 'col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-3'
          : 'col-span-12 sm:col-span-6 lg:col-span-4'
      } ${
        isDark
          ? 'bg-[#0c0f19] border-white/10 hover:border-cyan-400/40 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.85)] hover:shadow-[0_22px_44px_-16px_rgba(6,182,212,0.26)]'
          : 'bg-white border-zinc-200/90 hover:border-blue-400/55 shadow-[0_10px_28px_-14px_rgba(15,23,42,0.1)] hover:shadow-[0_22px_44px_-16px_rgba(37,99,235,0.2)]'
      }`}
    >
      {/* Contêiner da Thumbnail com aspect-ratio fixo para evitar layout shift */}
      <div className="p-2 sm:p-2.5 pb-0">
        <div
          onClick={() => onSelectVideo(video)}
          className={`relative w-full overflow-hidden cursor-pointer rounded-2xl bg-black ${
            isVertical ? 'aspect-[9/16]' : 'aspect-[16/9]'
          }`}
        >
          <img
            src={thumbSrc}
            alt={video.title}
            width={isVertical ? 360 : 480}
            height={isVertical ? 640 : 270}
            onError={handleImageError}
            referrerPolicy="no-referrer"
            loading={isPriority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={isPriority ? 'high' : 'low'}
            className="w-full h-full object-cover transform scale-100 group-hover:scale-105 transition-transform duration-300 ease-out"
          />

          {/* Gradiente Escuro Medido para Contraste */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10 opacity-85 group-hover:opacity-65 transition-opacity duration-200 ease-out pointer-events-none" />

          {/* Badges Superiores */}
          <div className="absolute top-2 left-2 right-2 sm:top-2.5 sm:left-2.5 sm:right-2.5 flex items-center justify-between gap-1.5 flex-wrap pointer-events-none">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[9.5px] font-mono uppercase tracking-wider bg-black/80 text-white border border-white/20">
                {isVertical ? (
                  <>
                    <Smartphone className="w-2.5 h-2.5 text-cyan-300" />
                    <span>9:16</span>
                  </>
                ) : (
                  <>
                    <Monitor className="w-2.5 h-2.5 text-cyan-300" />
                    <span>16:9</span>
                  </>
                )}
              </span>

              {video.isRecent && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-extrabold uppercase tracking-wider bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 text-zinc-950 border border-amber-200/80 shadow-sm">
                  <Sparkles className="w-2.5 h-2.5 fill-zinc-950 text-zinc-950" />
                  <span>Último</span>
                </span>
              )}
            </div>

            {video.duration && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-mono tabular-nums font-semibold bg-black/80 text-white border border-white/20 shrink-0">
                <Clock className="w-2.5 h-2.5 text-cyan-300" />
                <span>{video.duration}</span>
              </span>
            )}
          </div>

          {/* Botão Central de Play no Hover */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white flex items-center justify-center transform scale-75 opacity-0 group-hover:opacity-100 group-hover:scale-100 transition-[transform,opacity] duration-200 ease-out shadow-lg ring-4 ring-white/25">
              <Play className="w-5 h-5 ml-0.5 fill-current text-white" />
            </div>
          </div>

          {/* Categoria e Subcategoria sobreposta */}
          <div className="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 flex items-center gap-1 pointer-events-none overflow-hidden">
            <span
              className={`inline-flex items-center gap-1.5 max-w-full px-2.5 py-0.5 rounded-full text-[9px] sm:text-[9.5px] font-mono uppercase tracking-wider truncate border ${
                video.isRecommendation
                  ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/35'
                  : 'bg-black/80 text-white/95 border-white/15'
              }`}
            >
              {video.isRecommendation && (
                <Sparkles className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
              )}
              <span className="truncate">
                {video.isRecommendation ? 'Recomendado' : video.category}
              </span>
              {!video.isRecommendation && video.subcategory && (
                <>
                  <span className="text-white/40 font-sans shrink-0">›</span>
                  <span className="text-emerald-400 font-bold truncate">{video.subcategory}</span>
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Seção Inferior de Dados */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between">
        <div>
          <h3
            onClick={() => onSelectVideo(video)}
            className={`text-[15px] sm:text-sm font-bold line-clamp-2 cursor-pointer transition-colors leading-snug tracking-tight font-rounded ${
              isDark
                ? 'text-white group-hover:text-cyan-200'
                : 'text-zinc-900 group-hover:text-blue-700'
            }`}
            title={video.title}
          >
            {video.title}
          </h3>

          {video.clientName && (
            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 max-w-full px-2.5 py-0.5 rounded-full text-[11px] sm:text-[10.5px] font-rounded font-semibold border ${
                  isDark
                    ? 'bg-white/[0.06] border-white/10 text-white/90'
                    : 'bg-zinc-100/90 border-zinc-200/80 text-zinc-800'
                }`}
                title={`Canal / Criador: ${video.clientName}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                <span className="truncate max-w-[210px] sm:max-w-[180px]">{video.clientName}</span>
              </span>
            </div>
          )}

          {video.tools && video.tools.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {video.tools.slice(0, 3).map((tool) => (
                <span
                  key={tool}
                  className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-mono uppercase tracking-wider font-medium border ${getToolBadgeStyle(
                    tool
                  )}`}
                >
                  {tool}
                </span>
              ))}
              {video.tools.length > 3 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-mono ${
                    isDark ? 'text-white/45' : 'text-zinc-500'
                  }`}
                >
                  +{video.tools.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Rodapé do Card */}
        <div
          className={`pt-3 mt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${
            isDark ? 'border-white/10 text-white/55' : 'border-zinc-100 text-zinc-500'
          }`}
        >
          <div
            id={`video-date-${video.id}`}
            className={`flex items-center gap-1.5 font-mono tabular-nums font-medium text-[11px] shrink-0 ${
              isDark ? 'text-white/75' : 'text-zinc-600'
            }`}
            title={`Data de publicação: ${formattedDate}`}
          >
            <Calendar
              className={`w-3.5 h-3.5 ${isDark ? 'text-cyan-400/70' : 'text-blue-500/75'}`}
            />
            <span>{formattedDate}</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {onEditVideo && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditVideo(video);
                }}
                className={`inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[28px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isDark
                    ? 'text-white/75 hover:text-white border-white/10 hover:border-white/30 bg-white/5'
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
                className={`inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[28px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  confirmDelete
                    ? 'bg-rose-600 text-white border-rose-500 font-bold'
                    : isDark
                    ? 'text-rose-400/85 hover:text-rose-300 border-rose-950/50 hover:border-rose-800/70 bg-rose-950/25'
                    : 'text-rose-600 hover:text-rose-800 border-rose-200 hover:border-rose-300 bg-rose-50'
                }`}
                title={
                  confirmDelete
                    ? 'Clique novamente para confirmar exclusão'
                    : 'Excluir este vídeo'
                }
              >
                <Trash2 className="w-2.5 h-2.5" />
                <span>{confirmDelete ? 'Confirmar?' : 'Excluir'}</span>
              </button>
            )}

            <button
              onClick={() => onSelectVideo(video)}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[64px] sm:min-h-[30px] sm:min-w-0 px-4 sm:px-3 py-2 sm:py-1 rounded-full text-[10.5px] sm:text-[10px] font-mono font-bold uppercase tracking-wider transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isDark
                  ? 'bg-white/[0.06] border-white/15 text-cyan-300 hover:bg-gradient-to-r hover:from-violet-600 hover:to-cyan-500 hover:text-white hover:border-transparent'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-800 hover:bg-gradient-to-r hover:from-violet-600 hover:to-blue-600 hover:text-white hover:border-transparent'
              }`}
            >
              <span>Ver</span>
              <ExternalLink className="w-3 h-3 sm:w-2.5 sm:h-2.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const VideoCard = memo(VideoCardComponent);
