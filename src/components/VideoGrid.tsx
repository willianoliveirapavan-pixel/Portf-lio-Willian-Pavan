import React from 'react';
import {
  Film,
  Gamepad2,
  Camera,
  Smartphone,
  Tv,
  Layers,
  Sparkles,
} from 'lucide-react';
import { VideoProject, SortOrder, ThemeMode } from '../types';
import { VideoCard } from './VideoCard';
import { VideoCardSkeleton } from './VideoCardSkeleton';
import { sortVideosChronologicalDesc } from '../utils/dateUtils';

interface VideoGridProps {
  videos: VideoProject[];
  allVideos?: VideoProject[];
  selectedCategory: string;
  filterResetKey?: string;
  onSelectVideo: (video: VideoProject) => void;
  onEditVideo?: (video: VideoProject) => void;
  onDeleteVideo?: (id: string) => void;
  sortOrder: SortOrder;
  onOpenAddModal: () => void;
  isLoading?: boolean;
  theme: ThemeMode;
  isAdmin?: boolean;
}

const INITIAL_BATCH_SIZE = 9;
const BATCH_STEP = 9;

export const VideoGrid: React.FC<VideoGridProps> = ({
  videos,
  allVideos = [],
  selectedCategory,
  filterResetKey = '',
  onSelectVideo,
  onEditVideo,
  onDeleteVideo,
  onOpenAddModal,
  isLoading = false,
  theme,
  isAdmin = false,
}) => {
  const isDark = theme === 'dark';

  const [visibleCount, setVisibleCount] = React.useState<number>(INITIAL_BATCH_SIZE);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  // Reinicia o lote inicial ao trocar categoria, subcategoria, busca ou ordenação
  React.useEffect(() => {
    setVisibleCount(INITIAL_BATCH_SIZE);
  }, [filterResetKey, selectedCategory]);

  const totalVideos = videos.length;
  const effectiveVisibleCount = Math.min(visibleCount, totalVideos);
  const hasMore = effectiveVisibleCount < totalVideos;

  // Carregamento progressivo automático via IntersectionObserver ao rolar a página
  React.useEffect(() => {
    if (isLoading || !hasMore) return;
    const target = sentinelRef.current;
    if (!target) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisibleCount(totalVideos);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + BATCH_STEP, totalVideos));
        }
      },
      {
        root: null,
        rootMargin: '450px 0px',
        threshold: 0.01,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [isLoading, hasMore, effectiveVisibleCount, totalVideos]);

  // Identificar os últimos 7 vídeos adicionados no site por data de publicação
  const newestRecentIds = React.useMemo(() => {
    const listToUse = allVideos && allVideos.length > 0 ? allVideos : videos;
    if (!listToUse || listToUse.length === 0) return new Set<string>();
    const sorted = sortVideosChronologicalDesc<VideoProject>(listToUse);
    return new Set<string>(sorted.slice(0, 7).map((v) => v.id));
  }, [allVideos, videos]);

  const enrichVideoWithRecentFlag = React.useCallback(
    (v: VideoProject): VideoProject => {
      return {
        ...v,
        isRecent: Boolean(v.isRecent) || newestRecentIds.has(v.id),
      };
    },
    [newestRecentIds]
  );

  const upcomingSkeletonsCount = hasMore ? Math.min(3, totalVideos - effectiveVisibleCount) : 0;
  const upcomingNextIsVertical =
    hasMore && videos[effectiveVisibleCount]?.format === 'vertical';

  const renderProgressiveSentinel = () => {
    if (!hasMore) return null;

    return (
      <div
        ref={sentinelRef}
        id="video-grid-progressive-sentinel"
        className="pt-2 space-y-4"
        aria-live="polite"
      >
        <div className="grid grid-cols-12 grid-flow-row-dense gap-4 sm:gap-6" aria-hidden="true">
          {Array.from({ length: upcomingSkeletonsCount }).map((_, idx) => (
            <VideoCardSkeleton
              key={`progressive-skeleton-${idx}`}
              theme={theme}
              isVertical={upcomingNextIsVertical}
            />
          ))}
        </div>
        <p
          className={`text-center text-[11px] font-mono tracking-wider uppercase ${
            isDark ? 'text-white/45' : 'text-zinc-500'
          }`}
        >
          Exibindo {effectiveVisibleCount} de {totalVideos} vídeos • role para ver mais
        </p>
      </div>
    );
  };

  if (isLoading) {
    const isVerticalOnly =
      selectedCategory.toLowerCase().includes('vertical') ||
      selectedCategory.toLowerCase().includes('reels');

    return (
      <div id="video-portfolio-skeleton" className="space-y-10">
        {selectedCategory === 'Todos' ? (
          <div className="space-y-12">
            <div className="space-y-5">
              <div
                className={`flex items-center justify-between border-b pb-3.5 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-2xl border animate-pulse ${
                      isDark ? 'bg-white/10 border-white/10' : 'bg-zinc-200 border-zinc-300'
                    }`}
                  />
                  <div
                    className={`h-6 w-40 rounded-lg animate-pulse ${
                      isDark ? 'bg-white/10' : 'bg-zinc-200'
                    }`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-12 grid-flow-row-dense gap-4 sm:gap-6">
                <VideoCardSkeleton theme={theme} isVertical={false} />
                <VideoCardSkeleton theme={theme} isVertical={false} />
                <VideoCardSkeleton theme={theme} isVertical={false} />
              </div>
            </div>

            <div className="space-y-5">
              <div
                className={`flex items-center justify-between border-b pb-3.5 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-2xl border animate-pulse ${
                      isDark ? 'bg-white/10 border-white/10' : 'bg-zinc-200 border-zinc-300'
                    }`}
                  />
                  <div
                    className={`h-6 w-40 rounded-lg animate-pulse ${
                      isDark ? 'bg-white/10' : 'bg-zinc-200'
                    }`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-12 grid-flow-row-dense gap-4 sm:gap-6">
                <VideoCardSkeleton theme={theme} isVertical={true} />
                <VideoCardSkeleton theme={theme} isVertical={true} />
                <VideoCardSkeleton theme={theme} isVertical={true} />
                <VideoCardSkeleton theme={theme} isVertical={true} />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-12 grid-flow-row-dense gap-4 sm:gap-6">
            {Array.from({ length: isVerticalOnly ? 8 : 6 }).map((_, idx) => (
              <VideoCardSkeleton key={idx} theme={theme} isVertical={isVerticalOnly} />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div
        id="empty-videos-state"
        className={`w-full py-20 px-6 flex flex-col items-center justify-center text-center border border-dashed rounded-3xl my-6 transition-colors ${
          isDark
            ? 'bg-[#0b0e17]/90 border-white/15'
            : 'bg-white/95 border-zinc-300 shadow-sm'
        }`}
      >
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border ${
            isDark
              ? 'bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-cyan-300 border-white/10'
              : 'bg-gradient-to-br from-violet-100 to-sky-100 text-blue-700 border-blue-200/70'
          }`}
        >
          <Film className="w-7 h-7" />
        </div>
        <h3
          className={`text-lg font-extrabold uppercase tracking-tight font-display ${
            isDark ? 'text-white' : 'text-zinc-900'
          }`}
        >
          Catálogo Pronto para Seus Vídeos
        </h3>
        <p
          className={`text-sm max-w-md mt-2 leading-relaxed ${
            isDark ? 'text-white/60' : 'text-zinc-600'
          }`}
        >
          {isAdmin
            ? 'Nenhum vídeo cadastrado no momento. Adicione seus links de vídeos do YouTube, Shorts, Vimeo ou MP4 para exibi-los no portfólio.'
            : 'Nenhum vídeo encontrado para esta categoria ou filtro de busca no momento.'}
        </p>

        {isAdmin && (
          <button
            onClick={onOpenAddModal}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs uppercase tracking-widest font-mono font-bold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 shadow-lg shadow-blue-500/25 hover:scale-105 active:scale-95 transition-transform"
          >
            <Sparkles className="w-4 h-4 fill-current text-white" />
            <span>Adicionar Meu Primeiro Vídeo</span>
          </button>
        )}
      </div>
    );
  }

  const shouldGroupByCategories = selectedCategory === 'Todos';

  const normCat = (cat: string) =>
    cat
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const distinctCategories: string[] = [];
  const seenNormCats = new Set<string>();
  videos.forEach((v) => {
    const raw = v.category?.trim();
    if (!raw) return;
    const norm = normCat(raw);
    if (!seenNormCats.has(norm)) {
      seenNormCats.add(norm);
      distinctCategories.push(raw);
    }
  });

  const getCategoryIcon = (cat: string) => {
    const iconClass = `w-4 h-4 ${isDark ? 'text-cyan-300' : 'text-blue-600'}`;
    switch (cat.toLowerCase()) {
      case 'gameplays':
        return <Gamepad2 className={iconClass} />;
      case 'vlogs':
        return <Camera className={iconClass} />;
      case 'vídeos verticais':
      case 'videos verticais':
      case 'reels':
      case 'shorts':
        return <Smartphone className={iconClass} />;
      case 'comerciais':
        return <Tv className={iconClass} />;
      case 'motion & vfx':
      case 'motion':
        return <Layers className={iconClass} />;
      default:
        return <Film className={iconClass} />;
    }
  };

  if (shouldGroupByCategories && distinctCategories.length > 1) {
    let globalRenderIndex = 0;
    let remainingToShow = effectiveVisibleCount;

    return (
      <div id="video-portfolio-sections" className="space-y-10 sm:space-y-14">
        {distinctCategories.map((category) => {
          if (remainingToShow <= 0) return null;

          const categoryVideos = videos.filter(
            (v) => normCat(v.category || '') === normCat(category)
          );
          if (categoryVideos.length === 0) return null;

          const sliceCount = Math.min(categoryVideos.length, remainingToShow);
          remainingToShow -= sliceCount;

          const visibleCategoryVideos: VideoProject[] = categoryVideos
            .slice(0, sliceCount)
            .map(enrichVideoWithRecentFlag);

          return (
            <section
              key={category}
              id={`section-category-${category.toLowerCase().replace(/\s+/g, '-')}`}
              className="space-y-4 sm:space-y-6"
            >
              <div
                className={`relative flex items-center justify-between gap-2.5 sm:gap-4 pb-3.5 sm:pb-4 border-b ${
                  isDark ? 'border-white/10' : 'border-zinc-200/90'
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs ${
                      isDark
                        ? 'bg-gradient-to-br from-violet-500/20 via-blue-500/15 to-cyan-500/20 border-white/15'
                        : 'bg-gradient-to-br from-violet-50 via-sky-50 to-emerald-50 border-blue-200/70'
                    }`}
                  >
                    {getCategoryIcon(category)}
                  </span>

                  <div className="min-w-0">
                    <h2
                      className={`text-[clamp(0.95rem,4vw,1.25rem)] font-extrabold uppercase tracking-tight font-display truncate ${
                        isDark
                          ? 'bg-gradient-to-r from-white via-white to-cyan-200 bg-clip-text text-transparent'
                          : 'bg-gradient-to-r from-zinc-900 via-blue-900 to-violet-800 bg-clip-text text-transparent'
                      }`}
                    >
                      {category}
                    </h2>
                  </div>

                  <span
                    className={`inline-flex items-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10.5px] sm:text-[11px] font-mono tabular-nums font-bold border shrink-0 ${
                      isDark
                        ? 'bg-white/[0.06] text-emerald-300 border-emerald-500/25'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {categoryVideos.length}{' '}
                    {categoryVideos.length === 1 ? 'vídeo' : 'vídeos'}
                  </span>
                </div>

                <div className="hidden sm:block h-1 w-20 rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-400 opacity-75 shrink-0" />
              </div>

              <div className="grid grid-cols-12 grid-flow-row-dense gap-4 sm:gap-6">
                {visibleCategoryVideos.map((video) => {
                  const isPriority = globalRenderIndex < 3;
                  globalRenderIndex += 1;
                  return (
                    <VideoCard
                      key={video.id}
                      video={video}
                      onSelectVideo={onSelectVideo}
                      onEditVideo={onEditVideo}
                      onDeleteVideo={onDeleteVideo}
                      theme={theme}
                      isPriority={isPriority}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}

        {renderProgressiveSentinel()}
      </div>
    );
  }

  const displayedVideos: VideoProject[] = videos.map(enrichVideoWithRecentFlag);
  const visibleDisplayedVideos = displayedVideos.slice(0, effectiveVisibleCount);

  return (
    <div id="video-portfolio-grid" className="w-full space-y-5 sm:space-y-6">
      {selectedCategory !== 'Todos' && (
        <div
          className={`flex items-center justify-between gap-2.5 sm:gap-4 pb-3.5 sm:pb-4 border-b ${
            isDark ? 'border-white/10' : 'border-zinc-200/90'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-2xl border flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-gradient-to-br from-violet-500/20 via-blue-500/15 to-cyan-500/20 border-white/15'
                  : 'bg-gradient-to-br from-violet-50 via-sky-50 to-emerald-50 border-blue-200/70'
              }`}
            >
              {getCategoryIcon(selectedCategory)}
            </span>
            <h2
              className={`text-[clamp(0.95rem,4vw,1.25rem)] font-extrabold uppercase tracking-tight font-display truncate ${
                isDark
                  ? 'bg-gradient-to-r from-white via-white to-cyan-200 bg-clip-text text-transparent'
                  : 'bg-gradient-to-r from-zinc-900 via-blue-900 to-violet-800 bg-clip-text text-transparent'
              }`}
            >
              {selectedCategory}
            </h2>
            <span
              className={`inline-flex items-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10.5px] sm:text-[11px] font-mono tabular-nums font-bold border shrink-0 ${
                isDark
                  ? 'bg-white/[0.06] text-emerald-300 border-emerald-500/25'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              {displayedVideos.length}{' '}
              {displayedVideos.length === 1 ? 'vídeo' : 'vídeos'}
            </span>
          </div>
          <div className="hidden sm:block h-1 w-20 rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-400 opacity-75 shrink-0" />
        </div>
      )}

      <div className="grid grid-cols-12 grid-flow-row-dense gap-4 sm:gap-6">
        {visibleDisplayedVideos.map((video, idx) => (
          <VideoCard
            key={video.id}
            video={video}
            onSelectVideo={onSelectVideo}
            onEditVideo={onEditVideo}
            onDeleteVideo={onDeleteVideo}
            theme={theme}
            isPriority={idx < 3}
          />
        ))}
      </div>

      {renderProgressiveSentinel()}
    </div>
  );
};
