import React from 'react';
import { 
  Film, 
  Gamepad2, 
  Camera, 
  Smartphone, 
  Tv, 
  Layers,
  ArrowUpDown,
  Sparkles
} from 'lucide-react';
import { VideoProject, SortOrder, ThemeMode } from '../types';
import { VideoCard } from './VideoCard';
import { VideoCardSkeleton } from './VideoCardSkeleton';

interface VideoGridProps {
  videos: VideoProject[];
  selectedCategory: string;
  onSelectVideo: (video: VideoProject) => void;
  onEditVideo?: (video: VideoProject) => void;
  onDeleteVideo?: (id: string) => void;
  sortOrder: SortOrder;
  onOpenAddModal: () => void;
  isLoading?: boolean;
  theme: ThemeMode;
}

export const VideoGrid: React.FC<VideoGridProps> = ({
  videos,
  selectedCategory,
  onSelectVideo,
  onEditVideo,
  onDeleteVideo,
  sortOrder,
  onOpenAddModal,
  isLoading = false,
  theme,
}) => {
  const isDark = theme === 'dark';

  // Renderização do Efeito de Esqueleto (Skeleton Screen) durante carregamento
  if (isLoading) {
    const isVerticalOnly =
      selectedCategory.toLowerCase().includes('vertical') ||
      selectedCategory.toLowerCase().includes('reels');

    return (
      <div id="video-portfolio-skeleton" className="space-y-8 animate-in fade-in duration-300">
        {/* Se estiver visualizando 'Todos', podemos mostrar seções esqueleto */}
        {selectedCategory === 'Todos' ? (
          <div className="space-y-10">
            {/* Seção 1 Esqueleto: Vídeos Longos / Gameplays */}
            <div className="space-y-4">
              <div
                className={`flex items-center justify-between border-b pb-3 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded border animate-pulse ${
                      isDark ? 'bg-white/10 border-white/10' : 'bg-zinc-200 border-zinc-300'
                    }`}
                  />
                  <div
                    className={`h-5 w-36 rounded animate-pulse ${
                      isDark ? 'bg-white/10' : 'bg-zinc-200'
                    }`}
                  />
                </div>
                <div
                  className={`h-3 w-28 rounded animate-pulse ${
                    isDark ? 'bg-white/5' : 'bg-zinc-100'
                  }`}
                />
              </div>
              <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <VideoCardSkeleton theme={theme} isVertical={false} />
                <VideoCardSkeleton theme={theme} isVertical={false} />
                <VideoCardSkeleton theme={theme} isVertical={false} />
              </div>
            </div>

            {/* Seção 2 Esqueleto: Vídeos Verticais */}
            <div className="space-y-4">
              <div
                className={`flex items-center justify-between border-b pb-3 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded border animate-pulse ${
                      isDark ? 'bg-white/10 border-white/10' : 'bg-zinc-200 border-zinc-300'
                    }`}
                  />
                  <div
                    className={`h-5 w-36 rounded animate-pulse ${
                      isDark ? 'bg-white/10' : 'bg-zinc-200'
                    }`}
                  />
                </div>
              </div>
              <div className="grid gap-5 sm:gap-6 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
                <VideoCardSkeleton theme={theme} isVertical={true} />
                <VideoCardSkeleton theme={theme} isVertical={true} />
                <VideoCardSkeleton theme={theme} isVertical={true} />
                <VideoCardSkeleton theme={theme} isVertical={true} />
              </div>
            </div>
          </div>
        ) : (
          /* Grid Regular Esqueleto */
          <div
            className={`grid gap-5 sm:gap-6 ${
              isVerticalOnly
                ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {Array.from({ length: isVerticalOnly ? 8 : 6 }).map((_, idx) => (
              <VideoCardSkeleton
                key={idx}
                theme={theme}
                isVertical={isVerticalOnly}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Se não houver vídeos com os filtros atuais
  if (videos.length === 0) {
    return (
      <div
        id="empty-videos-state"
        className={`w-full py-20 px-6 flex flex-col items-center justify-center text-center border border-dashed rounded-2xl my-8 transition-colors ${
          isDark
            ? 'bg-white/5 border-white/10'
            : 'bg-zinc-50 border-zinc-300'
        }`}
      >
        <div
          className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 border ${
            isDark
              ? 'bg-white/10 text-white/80 border-white/10'
              : 'bg-zinc-200 text-zinc-800 border-zinc-300'
          }`}
        >
          <Film className="w-7 h-7" />
        </div>
        <h3
          className={`text-base font-bold uppercase tracking-wider font-['Outfit',sans-serif] ${
            isDark ? 'text-white' : 'text-zinc-900'
          }`}
        >
          Catálogo Pronto para Seus Vídeos
        </h3>
        <p
          className={`text-xs max-w-md mt-2 leading-relaxed font-sans ${
            isDark ? 'text-white/60' : 'text-zinc-600'
          }`}
        >
          Nenhum vídeo cadastrado no momento. Adicione seus links de projetos do YouTube, Shorts, Vimeo ou MP4 para exibi-los no portfólio sincronizados com o banco de dados.
        </p>
        <button
          onClick={onOpenAddModal}
          className={`mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-md text-xs uppercase tracking-widest font-mono font-bold transition-all shadow-md hover:scale-105 active:scale-95 ${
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
          <span>Adicionar Meu Primeiro Vídeo</span>
        </button>
      </div>
    );
  }

  // Se o usuário selecionou 'Todos', organizamos e separamos por categorias ordenadas cronologicamente
  const shouldGroupByCategories = selectedCategory === 'Todos';

  // Obter categorias únicas presentes nos vídeos filtrados
  const distinctCategories: string[] = Array.from(new Set(videos.map((v) => v.category)));

  const getCategoryIcon = (cat: string) => {
    const iconClass = `w-4 h-4 ${isDark ? 'text-white/80' : 'text-zinc-700'}`;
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
    return (
      <div id="video-portfolio-sections" className="space-y-12">
        {distinctCategories.map((category) => {
          const categoryVideos = videos.filter((v) => v.category === category);
          if (categoryVideos.length === 0) return null;

          const isVerticalSection =
            category.toLowerCase().includes('vertical') ||
            category.toLowerCase().includes('reels');

          return (
            <section
              key={category}
              id={`section-category-${category.toLowerCase().replace(/\s+/g, '-')}`}
              className="space-y-4"
            >
              {/* Cabeçalho da Categoria */}
              <div
                className={`flex items-center justify-between border-b pb-3 ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`p-1.5 rounded border ${
                      isDark
                        ? 'bg-white/5 border-white/10'
                        : 'bg-zinc-100 border-zinc-200'
                    }`}
                  >
                    {getCategoryIcon(category)}
                  </span>
                  <h2
                    className={`text-sm sm:text-base font-bold uppercase tracking-wider font-['Syne',sans-serif] ${
                      isDark ? 'text-white' : 'text-zinc-900'
                    }`}
                  >
                    {category}
                  </h2>
                  <span
                    className={`text-xs font-mono ${
                      isDark ? 'text-white/40' : 'text-zinc-500'
                    }`}
                  >
                    ({categoryVideos.length})
                  </span>
                </div>
                <div
                  className={`text-[10px] flex items-center gap-1.5 font-mono uppercase tracking-widest ${
                    isDark ? 'text-white/40' : 'text-zinc-500'
                  }`}
                >
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Data (dd-mm-aaaa)</span>
                </div>
              </div>

              {/* Grid Inteligente Adaptativo por Categoria */}
              <div
                className={`grid gap-5 sm:gap-6 ${
                  isVerticalSection
                    ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {categoryVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    onSelectVideo={onSelectVideo}
                    onEditVideo={onEditVideo}
                    onDeleteVideo={onDeleteVideo}
                    theme={theme}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  // Quando visualizando uma categoria específica ou busca
  const isVerticalView =
    selectedCategory.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes('vertical') ||
    (videos.length > 0 && videos.every((v) => v.format === 'vertical'));

  return (
    <div id="video-portfolio-grid" className="space-y-4">
      {/* Grid Inteligente Unificado */}
      <div
        className={`grid gap-5 sm:gap-6 ${
          isVerticalView
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {videos.map((video) => (
          <VideoCard
            key={video.id}
            video={video}
            onSelectVideo={onSelectVideo}
            onEditVideo={onEditVideo}
            onDeleteVideo={onDeleteVideo}
            theme={theme}
          />
        ))}
      </div>
    </div>
  );
};
