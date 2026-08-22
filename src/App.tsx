import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { CategoryFilter } from './components/CategoryFilter';
import { VideoGrid } from './components/VideoGrid';
import { VideoModal } from './components/VideoModal';
import { AddVideoModal, SUBCATEGORY_SUGGESTIONS } from './components/AddVideoModal';
import { EditVideoModal } from './components/EditVideoModal';
import { ContactModal } from './components/ContactModal';
import { SecurityRulesModal } from './components/SecurityRulesModal';
import { LegalNoticeModal } from './components/LegalNoticeModal';
import { Footer } from './components/Footer';
import { 
  VideoProject, 
  SortOrder, 
  VideoFormat, 
  EditorProfile,
  ThemeMode
} from './types';
import { 
  defaultVideos, 
  defaultEditorProfile 
} from './data/defaultVideos';
import { 
  sortVideosChronologicalAsc, 
  sortVideosChronologicalDesc 
} from './utils/dateUtils';
import { extractYouTubeId, getFallbackCover } from './utils/videoUtils';
import { 
  subscribeToVideos, 
  saveVideoToFirestore, 
  deleteVideoFromFirestore 
} from './lib/firebase';
import { 
  Sparkles, 
  Sun,
  Moon
} from 'lucide-react';

const STORAGE_KEY_THEME = 'melzita_theme_mode_v2';
const STORAGE_KEY_PREFS = 'video_portfolio_user_preferences_v2';
const STORAGE_KEY_VIDEOS_CACHE = 'video_portfolio_cache_v2';

// Função auxiliar para garantir que todo vídeo tenha uma capa válida
const ensureVideoThumbnail = (video: VideoProject): VideoProject => {
  if (video.thumbnailUrl && video.thumbnailUrl.trim() !== '') {
    return video;
  }
  const youtubeId = extractYouTubeId(video.videoUrl) || extractYouTubeId(video.embedUrl);
  const fallback = youtubeId 
    ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
    : getFallbackCover(video.category, video.format);
  return {
    ...video,
    thumbnailUrl: fallback,
  };
};

// Funções utilitárias de normalização e categorização
export const normalizeCategory = (cat: string) =>
  cat
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export const isVerticalCategory = (cat: string) => {
  const n = normalizeCategory(cat);
  return (
    n === 'videos verticais' ||
    n === 'video vertical' ||
    n === 'verticais' ||
    n === 'vertical' ||
    n === 'shorts' ||
    n === 'reels' ||
    n === 'tiktok'
  );
};

export const isVideoInCategory = (video: VideoProject, cat: string) => {
  if (cat === 'Todos') return true;
  if (isVerticalCategory(cat)) {
    return video.format === 'vertical' || isVerticalCategory(video.category);
  }
  return normalizeCategory(video.category) === normalizeCategory(cat);
};

export default function App() {
  // Tema Padrão: Modo Claro para todos os visitantes por padrão
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEY_THEME);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
      }
    } catch {}
    return 'light'; // Padrão: Claro
  });

  const isDark = theme === 'dark';

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
    } catch {}
  }, [theme]);

  // Perfil do Editor
  const [profile] = useState<EditorProfile>(defaultEditorProfile);

  // Lista de vídeos sincronizada com Firebase Firestore (com garantia de capas)
  const [videos, setVideos] = useState<VideoProject[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY_VIDEOS_CACHE);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed.map(ensureVideoThumbnail);
      }
    } catch {}
    return defaultVideos.map(ensureVideoThumbnail);
  });

  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Efeito de carregamento inicial suave com Skeleton Screen
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  // Preferências do usuário com persistência
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PREFS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.selectedCategory) return parsed.selectedCategory;
      }
    } catch {}
    return 'Todos';
  });

  const [selectedSubcategory, setSelectedSubcategory] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PREFS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.selectedSubcategory) return parsed.selectedSubcategory;
      }
    } catch {}
    return 'Todas';
  });

  const [sortOrder, setSortOrder] = useState<SortOrder>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PREFS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.sortOrder) return parsed.sortOrder;
      }
    } catch {}
    return 'chronological_asc'; // Padrão: Cronológico crescente dd-mm-aaaa
  });

  const [formatFilter, setFormatFilter] = useState<'all' | VideoFormat>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modais
  const [selectedVideo, setSelectedVideo] = useState<VideoProject | null>(null);
  const [editingVideo, setEditingVideo] = useState<VideoProject | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactReferenceVideo, setContactReferenceVideo] = useState<VideoProject | null>(null);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [isLegalNoticeModalOpen, setIsLegalNoticeModalOpen] = useState(false);

  // Sincronização em tempo real com Firebase Firestore
  useEffect(() => {
    const unsubscribe = subscribeToVideos(
      (firestoreVideos) => {
        const sanitized = firestoreVideos.map(ensureVideoThumbnail);
        setVideos(sanitized);
        setIsInitialLoading(false);
        try {
          localStorage.setItem(STORAGE_KEY_VIDEOS_CACHE, JSON.stringify(sanitized));
        } catch {}
      },
      (error) => {
        console.warn('Firestore offline ou aviso de conexão:', error);
        setIsInitialLoading(false);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Salvar preferências do usuário
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_PREFS,
        JSON.stringify({ selectedCategory, selectedSubcategory, sortOrder })
      );
    } catch {}
  }, [selectedCategory, selectedSubcategory, sortOrder]);

  // Contagem de vídeos por categoria considerando vídeos verticais e categorias cadastradas
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Todos: videos.length,
    };

    // Contagem para 'Vídeos Verticais' (qualquer vídeo com formato vertical ou categoria vertical)
    const verticalCount = videos.filter(
      (v) => v.format === 'vertical' || isVerticalCategory(v.category)
    ).length;
    if (verticalCount > 0) {
      counts['Vídeos Verticais'] = verticalCount;
    }

    // Contagem para as categorias nominais dos vídeos
    videos.forEach((video) => {
      const cat = video.category?.trim();
      if (cat && !isVerticalCategory(cat)) {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });

    return counts;
  }, [videos]);

  // Lista dinâmica de categorias: SOMENTE menus que possuem vídeos (> 0)
  const categories = useMemo(() => {
    if (videos.length === 0) return ['Todos'];

    const availableCats: string[] = ['Todos'];

    // Se houver vídeos verticais, exibe a aba 'Vídeos Verticais'
    const hasVertical = videos.some(
      (v) => v.format === 'vertical' || isVerticalCategory(v.category)
    );
    if (hasVertical) {
      availableCats.push('Vídeos Verticais');
    }

    // Adiciona apenas as categorias reais dos vídeos que possuem contagem > 0
    const rawCategories: string[] = Array.from(
      new Set(
        videos
          .map((v) => v.category?.trim())
          .filter((cat): cat is string => Boolean(cat && !isVerticalCategory(cat)))
      )
    );

    rawCategories.forEach((cat: string) => {
      if (!availableCats.includes(cat) && (categoryCounts[cat] || 0) > 0) {
        availableCats.push(cat);
      }
    });

    return availableCats;
  }, [videos, categoryCounts]);

  // Lista dinâmica de subcategorias da categoria atual: SOMENTE subcategorias com vídeos reais
  const subcategories = useMemo(() => {
    const currentVideos = videos.filter((v) => isVideoInCategory(v, selectedCategory));

    const fromVideos: string[] = Array.from(
      new Set(
        currentVideos
          .map((v) => v.subcategory?.trim())
          .filter((s): s is string => Boolean(s && s.length > 0))
      )
    );

    return fromVideos;
  }, [videos, selectedCategory]);

  // Contagem de vídeos por subcategoria na categoria selecionada
  const subcategoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const currentVideos = videos.filter((v) => isVideoInCategory(v, selectedCategory));

    currentVideos.forEach((video) => {
      if (video.subcategory && video.subcategory.trim()) {
        const sub = video.subcategory.trim();
        counts[sub] = (counts[sub] || 0) + 1;
      }
    });

    return counts;
  }, [videos, selectedCategory]);

  // Mapa de subcategorias de cada categoria (somente as que possuem vídeos reais > 0)
  const categorySubcategoriesMap = useMemo(() => {
    const map: Record<string, { name: string; count: number }[]> = {};
    categories.forEach((cat) => {
      if (cat === 'Todos') return;
      const currentCatVideos = videos.filter((v) => isVideoInCategory(v, cat));
      const counts: Record<string, number> = {};
      currentCatVideos.forEach((v) => {
        const sub = v.subcategory?.trim();
        if (sub) {
          counts[sub] = (counts[sub] || 0) + 1;
        }
      });
      map[cat] = Object.entries(counts).map(([name, count]) => ({ name, count }));
    });
    return map;
  }, [categories, videos]);

  // Validação e reset de categoria e subcategoria selecionadas caso não existam mais
  useEffect(() => {
    if (
      selectedCategory !== 'Todos' &&
      !categories.some((c) => normalizeCategory(c) === normalizeCategory(selectedCategory))
    ) {
      setSelectedCategory('Todos');
    }
  }, [categories, selectedCategory]);

  useEffect(() => {
    if (
      selectedSubcategory !== 'Todas' &&
      !subcategories.some((s) => s.toLowerCase() === selectedSubcategory.toLowerCase())
    ) {
      setSelectedSubcategory('Todas');
    }
  }, [subcategories, selectedSubcategory]);

  // Filtragem e Ordenação dos vídeos
  const filteredAndSortedVideos = useMemo(() => {
    let result = [...videos];

    // 1. Filtro de Categoria (com suporte a Vídeos Verticais)
    if (selectedCategory !== 'Todos') {
      result = result.filter((v) => isVideoInCategory(v, selectedCategory));
    }

    // 2. Filtro de Subcategoria
    if (selectedSubcategory !== 'Todas' && selectedSubcategory.trim()) {
      result = result.filter(
        (v) =>
          v.subcategory &&
          v.subcategory.toLowerCase().trim() === selectedSubcategory.toLowerCase().trim()
      );
    }

    // 3. Filtro de Formato (Horizontal 16:9 / Vertical 9:16)
    if (formatFilter !== 'all') {
      result = result.filter((v) => v.format === formatFilter);
    }

    // 4. Busca Textual (Título, Cliente, Categoria, Subcategoria, Softwares, Tags)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((v) => {
        const titleMatch = v.title.toLowerCase().includes(q);
        const clientMatch = v.clientName?.toLowerCase().includes(q) || false;
        const categoryMatch = v.category.toLowerCase().includes(q);
        const subcategoryMatch = v.subcategory?.toLowerCase().includes(q) || false;
        const toolsMatch = v.tools?.some((t) => t.toLowerCase().includes(q)) || false;
        const tagsMatch = v.tags?.some((t) => t.toLowerCase().includes(q)) || false;
        return (
          titleMatch ||
          clientMatch ||
          categoryMatch ||
          subcategoryMatch ||
          toolsMatch ||
          tagsMatch
        );
      });
    }

    // 5. Ordenação Cronológica Estrita (dd-mm-aaaa)
    if (sortOrder === 'chronological_asc') {
      return sortVideosChronologicalAsc(result);
    } else {
      return sortVideosChronologicalDesc(result);
    }
  }, [videos, selectedCategory, selectedSubcategory, formatFilter, searchQuery, sortOrder]);

  // Adicionar novo vídeo com persistência no Firestore
  const handleAddVideo = async (newVideo: VideoProject) => {
    // Atualização otimista
    setVideos((prev) => [newVideo, ...prev]);
    try {
      await saveVideoToFirestore(newVideo);
    } catch (err) {
      console.error('Erro ao salvar vídeo no Firestore:', err);
    }
  };

  // Atualizar vídeo existente com persistência no Firestore
  const handleUpdateVideo = async (updatedVideo: VideoProject) => {
    // Atualização otimista local
    setVideos((prev) =>
      prev.map((v) => (v.id === updatedVideo.id ? updatedVideo : v))
    );
    if (selectedVideo?.id === updatedVideo.id) {
      setSelectedVideo(updatedVideo);
    }
    try {
      await saveVideoToFirestore(updatedVideo);
    } catch (err) {
      console.error('Erro ao atualizar vídeo no Firestore:', err);
    }
  };

  // Excluir vídeo com persistência no Firestore
  const handleDeleteVideo = async (id: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
    if (selectedVideo?.id === id) {
      setSelectedVideo(null);
    }
    if (editingVideo?.id === id) {
      setEditingVideo(null);
    }
    try {
      await deleteVideoFromFirestore(id);
    } catch (err) {
      console.error('Erro ao excluir vídeo do Firestore:', err);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${
        isDark
          ? 'bg-[#050505] text-[#F5F5F5] selection:bg-white selection:text-black'
          : 'bg-[#FAFAFA] text-zinc-900 selection:bg-zinc-900 selection:text-white'
      }`}
    >
      {/* Cabeçalho Minimalista com suporte a tema */}
      <Header
        profile={profile}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onOpenContactModal={() => {
          setContactReferenceVideo(null);
          setIsContactModalOpen(true);
        }}
        onOpenSecurityRules={() => setIsSecurityModalOpen(true)}
        onOpenLegalNotice={() => setIsLegalNoticeModalOpen(true)}
        totalVideosCount={videos.length}
      />

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 space-y-6">
        {/* Filtros Interativos de Categoria, Subcategoria e Ordenação (No Topo) */}
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          categoryCounts={categoryCounts}
          subcategories={subcategories}
          selectedSubcategory={selectedSubcategory}
          onSelectSubcategory={setSelectedSubcategory}
          subcategoryCounts={subcategoryCounts}
          categorySubcategoriesMap={categorySubcategoriesMap}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortOrder={sortOrder}
          onSortChange={setSortOrder}
          formatFilter={formatFilter}
          onFormatFilterChange={setFormatFilter}
          totalVideosCount={videos.length}
          filteredCount={filteredAndSortedVideos.length}
          theme={theme}
        />

        {/* Grid de Vídeos Inteligente (Horizontal 16:9 e Vertical 9:16) */}
        <VideoGrid
          videos={filteredAndSortedVideos}
          selectedCategory={selectedCategory}
          onSelectVideo={setSelectedVideo}
          onEditVideo={(video) => setEditingVideo(video)}
          onDeleteVideo={handleDeleteVideo}
          sortOrder={sortOrder}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          isLoading={isInitialLoading}
          theme={theme}
        />
      </main>

      {/* Rodapé Elegante */}
      <Footer
        profile={profile}
        onOpenContactModal={() => {
          setContactReferenceVideo(null);
          setIsContactModalOpen(true);
        }}
        onOpenSecurityRules={() => setIsSecurityModalOpen(true)}
        onOpenLegalNotice={() => setIsLegalNoticeModalOpen(true)}
        theme={theme}
      />

      {/* Modais da Aplicação */}
      <VideoModal
        video={selectedVideo}
        onClose={() => setSelectedVideo(null)}
        onEditVideo={(video) => {
          setEditingVideo(video);
        }}
        onDeleteVideo={handleDeleteVideo}
        onOpenContactModal={(referenceVideo) => {
          setSelectedVideo(null);
          setContactReferenceVideo(referenceVideo || selectedVideo || null);
          setIsContactModalOpen(true);
        }}
        theme={theme}
      />

      <EditVideoModal
        video={editingVideo}
        isOpen={Boolean(editingVideo)}
        onClose={() => setEditingVideo(null)}
        onUpdateVideo={handleUpdateVideo}
        onDeleteVideo={handleDeleteVideo}
        existingCategories={categories}
        theme={theme}
      />

      <AddVideoModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddVideo={handleAddVideo}
        existingCategories={categories}
        theme={theme}
      />

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => {
          setIsContactModalOpen(false);
          setContactReferenceVideo(null);
        }}
        referenceVideo={contactReferenceVideo}
        profile={profile}
        theme={theme}
      />

      <SecurityRulesModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        theme={theme}
      />

      <LegalNoticeModal
        isOpen={isLegalNoticeModalOpen}
        onClose={() => setIsLegalNoticeModalOpen(false)}
        profile={profile}
        theme={theme}
      />
    </div>
  );
}
