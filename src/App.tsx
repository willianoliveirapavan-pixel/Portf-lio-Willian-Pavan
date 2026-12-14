import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { Header } from './components/Header';
import { SidebarFilter } from './components/SidebarFilter';
import { VideoGrid } from './components/VideoGrid';
import { Footer } from './components/Footer';

const VideoModal = lazy(() =>
  import('./components/VideoModal').then((m) => ({ default: m.VideoModal }))
);
const AddVideoModal = lazy(() =>
  import('./components/AddVideoModal').then((m) => ({ default: m.AddVideoModal }))
);
const EditVideoModal = lazy(() =>
  import('./components/EditVideoModal').then((m) => ({ default: m.EditVideoModal }))
);
const ContactModal = lazy(() =>
  import('./components/ContactModal').then((m) => ({ default: m.ContactModal }))
);
const SecurityRulesModal = lazy(() =>
  import('./components/SecurityRulesModal').then((m) => ({ default: m.SecurityRulesModal }))
);
const LegalNoticeModal = lazy(() =>
  import('./components/LegalNoticeModal').then((m) => ({ default: m.LegalNoticeModal }))
);
const AdminLoginModal = lazy(() =>
  import('./components/AdminLoginModal').then((m) => ({ default: m.AdminLoginModal }))
);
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
  sortVideosChronologicalDesc,
  isVideoFrom2025OrNewer
} from './utils/dateUtils';
import { extractYouTubeId, getFallbackCover } from './utils/videoUtils';
import { buildSafeWhatsAppUrl } from './utils/securityUtils';
import { 
  subscribeToVideos, 
  saveVideoToFirestore, 
  deleteVideoFromFirestore,
  sanitizeVideoRecord,
  auth
} from './lib/firebase';
import { 
  Sparkles, 
  ArrowUp,
  X,
  MessageSquare,
  SlidersHorizontal,
  ShieldCheck,
  Film,
  Award
} from 'lucide-react';

const STORAGE_KEY_THEME = 'melzita_theme_mode_v2';
const STORAGE_KEY_PREFS = 'video_portfolio_user_preferences_v2';
const STORAGE_KEY_VIDEOS_CACHE = 'video_portfolio_cache_v2';
const STORAGE_KEY_ADMIN = 'melzita_admin_session_v2';
const STORAGE_KEY_DELETED_DEFAULTS = 'melzita_deleted_default_videos_v1';

const getDeletedDefaultIds = (): Set<string> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DELETED_DEFAULTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed.map(String));
    }
  } catch {}
  return new Set();
};

const addDeletedDefaultId = (id: string) => {
  try {
    const current = getDeletedDefaultIds();
    current.add(id);
    localStorage.setItem(STORAGE_KEY_DELETED_DEFAULTS, JSON.stringify(Array.from(current)));
  } catch {}
};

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

// Mescla segura e idempotente dos vídeos vindos do Firestore/cache com os vídeos padrão recentes
const mergePortfolioVideos = (incomingVideos: VideoProject[]): VideoProject[] => {
  const deletedIds = getDeletedDefaultIds();
  const existingIds = new Set<string>();
  const existingYtIds = new Set<string>();
  const canonicalCategories = new Map<string, string>();
  const canonicalSubcategoriesByCat = new Map<string, Map<string, string>>();

  const normSubKey = (sub: string) =>
    normalizeCategory(sub)
      .replace(/&/g, ' e ')
      .replace(/\s+/g, ' ')
      .trim();

  const sanitizedIncoming = incomingVideos
    .filter((v) => isVideoFrom2025OrNewer(v))
    .map((v) => {
      const withThumb = ensureVideoThumbnail(sanitizeVideoRecord(v));
      if (withThumb.id) existingIds.add(withThumb.id);

      const ytId = extractYouTubeId(withThumb.videoUrl) || extractYouTubeId(withThumb.embedUrl);
      if (ytId) existingYtIds.add(ytId);

      const isVert = withThumb.format === 'vertical' || isVerticalCategory(withThumb.category || '');
      const catKey = isVert ? 'videos verticais' : normalizeCategory(withThumb.category || '');

      if (withThumb.category && withThumb.category.trim()) {
        const normCat = normalizeCategory(withThumb.category);
        if (!canonicalCategories.has(normCat)) {
          canonicalCategories.set(normCat, withThumb.category.trim());
        }
      }

      if (withThumb.subcategory && withThumb.subcategory.trim() && catKey) {
        if (!canonicalSubcategoriesByCat.has(catKey)) {
          canonicalSubcategoriesByCat.set(catKey, new Map<string, string>());
        }
        const subMap = canonicalSubcategoriesByCat.get(catKey)!;
        const nSub = normSubKey(withThumb.subcategory);
        if (!subMap.has(nSub)) {
          subMap.set(nSub, withThumb.subcategory.trim());
        }
      }

      return withThumb;
    });

  const merged = [...sanitizedIncoming];

  for (const seedVideo of defaultVideos) {
    if (!isVideoFrom2025OrNewer(seedVideo)) continue;
    if (deletedIds.has(seedVideo.id)) continue;
    if (existingIds.has(seedVideo.id)) continue;

    const seedYtId = extractYouTubeId(seedVideo.videoUrl) || extractYouTubeId(seedVideo.embedUrl);
    if (seedYtId && existingYtIds.has(seedYtId)) continue;

    const normCat = normalizeCategory(seedVideo.category);
    const alignedCategory = canonicalCategories.get(normCat) || seedVideo.category;

    const isSeedVert = seedVideo.format === 'vertical' || isVerticalCategory(seedVideo.category);
    const seedCatKey = isSeedVert ? 'videos verticais' : normCat;
    const subMap = canonicalSubcategoriesByCat.get(seedCatKey);
    const nSub = seedVideo.subcategory ? normSubKey(seedVideo.subcategory) : '';
    const alignedSubcategory =
      nSub && subMap?.has(nSub) ? subMap.get(nSub) : seedVideo.subcategory;

    merged.push(
      ensureVideoThumbnail({
        ...seedVideo,
        category: alignedCategory,
        subcategory: alignedSubcategory,
      })
    );
  }

  return merged;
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

  // Lista de vídeos sincronizada com Firebase Firestore (com garantia de capas e ordenação pelos mais recentes)
  const [videos, setVideos] = useState<VideoProject[]>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY_VIDEOS_CACHE);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return sortVideosChronologicalDesc(mergePortfolioVideos(parsed));
      }
    } catch {}
    return sortVideosChronologicalDesc(mergePortfolioVideos(defaultVideos));
  });

  const isInitialLoading = false;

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
    return 'chronological_desc'; // Padrão: Cronológico decrescente dd-mm-aaaa (Mais Novos Adicionados)
  });

  const [formatFilter, setFormatFilter] = useState<'all' | VideoFormat>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Controle de Acesso do Administrador / Editor (Visitantes vêm como false por padrão; armazenado apenas na sessão atual)
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    try {
      localStorage.removeItem(STORAGE_KEY_ADMIN);
      return sessionStorage.getItem(STORAGE_KEY_ADMIN) === 'true';
    } catch {
      return false;
    }
  });

  const [authUserUid, setAuthUserUid] = useState<string | null>(() => auth.currentUser?.uid || null);
  const [legacyFirestoreIds, setLegacyFirestoreIds] = useState<string[]>([]);
  const cleanedLegacyIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUserUid(user?.uid || null);
    });
    return () => unsubAuth();
  }, []);

  // Garante que a sessão autenticada do Firebase Auth esteja ativa para o admin
  useEffect(() => {
    if (isAdmin && !auth.currentUser) {
      signInAnonymously(auth).catch(() => {});
    }
  }, [isAdmin]);

  // Limpeza permanente no Firestore de vídeos anteriores a 2025 quando o admin estiver autenticado
  useEffect(() => {
    if (!isAdmin || !authUserUid || legacyFirestoreIds.length === 0) return;

    const toDelete = legacyFirestoreIds.filter((id) => !cleanedLegacyIdsRef.current.has(id));
    if (toDelete.length === 0) return;

    toDelete.forEach((id) => cleanedLegacyIdsRef.current.add(id));
    Promise.all(
      toDelete.map((id) =>
        deleteVideoFromFirestore(id).catch((err) => {
          console.warn(`Aviso ao remover vídeo pré-2025 (${id}) do Firestore:`, err);
        })
      )
    );
  }, [isAdmin, authUserUid, legacyFirestoreIds]);

  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Monitoramento de rolagem para o botão de voltar ao topo (primeira rolagem > 80px)
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 80);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Rolagem suave e imediata para o topo da página ao alterar qualquer categoria ou subcategoria
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedCategory, selectedSubcategory]);

  const handleLoginAdminSuccess = () => {
    setIsAdmin(true);
    try {
      sessionStorage.setItem(STORAGE_KEY_ADMIN, 'true');
    } catch {}
  };

  const handleLogoutAdmin = async () => {
    setIsAdmin(false);
    try {
      sessionStorage.removeItem(STORAGE_KEY_ADMIN);
      localStorage.removeItem(STORAGE_KEY_ADMIN);
      await auth.signOut();
    } catch {}
  };



  // Listener para ativar o modal de login via URL (?admin=true) ou atalho Ctrl+Shift+A
  useEffect(() => {
    // 1. Checa se veio ?admin=true ou ?editor=1 na URL
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('admin') || searchParams.has('editor') || searchParams.has('login')) {
      setIsAdminModalOpen(true);
    }

    // 2. Atalho de teclado: Ctrl + Shift + A (ou Cmd + Shift + A)
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsAdminModalOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  // Modais
  const [selectedVideo, setSelectedVideo] = useState<VideoProject | null>(null);
  const [editingVideo, setEditingVideo] = useState<VideoProject | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactReferenceVideo, setContactReferenceVideo] = useState<VideoProject | null>(null);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [isLegalNoticeModalOpen, setIsLegalNoticeModalOpen] = useState(false);

  // Sincronização em tempo real com Firebase Firestore (mesclando de forma segura e sem duplicar)
  useEffect(() => {
    const unsubscribe = subscribeToVideos(
      (firestoreVideos) => {
        const sanitized = sortVideosChronologicalDesc(mergePortfolioVideos(firestoreVideos));
        setVideos(sanitized);
        try {
          localStorage.setItem(STORAGE_KEY_VIDEOS_CACHE, JSON.stringify(sanitized));
        } catch {}
      },
      (error) => {
        console.warn('Firestore offline ou aviso de conexão:', error);
      },
      (legacyIds) => {
        setLegacyFirestoreIds(legacyIds);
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

  // Contagem de vídeos por categoria considerando vídeos verticais e categorias cadastradas (agrupadas sem duplicar maiúsculas/minúsculas)
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Todos: videos.length,
    };
    const canonicalLabels = new Map<string, string>();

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
        const norm = normalizeCategory(cat);
        const label = canonicalLabels.get(norm) || cat;
        if (!canonicalLabels.has(norm)) {
          canonicalLabels.set(norm, label);
        }
        counts[label] = (counts[label] || 0) + 1;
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
    Object.keys(categoryCounts).forEach((cat) => {
      if (cat !== 'Todos' && cat !== 'Vídeos Verticais' && (categoryCounts[cat] || 0) > 0) {
        if (!availableCats.some((c) => normalizeCategory(c) === normalizeCategory(cat))) {
          availableCats.push(cat);
        }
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

  // Adicionar novo vídeo com persistência no Firestore (sempre no topo da lista)
  const handleAddVideo = useCallback(async (newVideo: VideoProject) => {
    const sanitizedNew = ensureVideoThumbnail(newVideo);
    setVideos((prev) => {
      const nextList = [sanitizedNew, ...prev.filter((v) => v.id !== sanitizedNew.id)];
      try {
        localStorage.setItem(STORAGE_KEY_VIDEOS_CACHE, JSON.stringify(nextList));
      } catch (e) {
        console.warn('Cache local salvo com aviso:', e);
      }
      return nextList;
    });
    try {
      await saveVideoToFirestore(sanitizedNew);
    } catch (err) {
      console.error('Erro ao salvar vídeo no Firestore:', err);
    }
  }, []);

  // Atualizar vídeo existente com persistência no Firestore
  const handleUpdateVideo = useCallback(async (updatedVideo: VideoProject) => {
    const sanitizedUpdated = ensureVideoThumbnail(updatedVideo);
    setVideos((prev) => {
      const nextList = prev.map((v) => (v.id === sanitizedUpdated.id ? sanitizedUpdated : v));
      try {
        localStorage.setItem(STORAGE_KEY_VIDEOS_CACHE, JSON.stringify(nextList));
      } catch (e) {
        console.warn('Cache local salvo com aviso:', e);
      }
      return nextList;
    });
    setSelectedVideo((prev) => (prev?.id === sanitizedUpdated.id ? sanitizedUpdated : prev));
    try {
      await saveVideoToFirestore(sanitizedUpdated);
    } catch (err) {
      console.error('Erro ao atualizar vídeo no Firestore:', err);
    }
  }, []);

  // Excluir vídeo com persistência no Firestore
  const handleDeleteVideo = useCallback(async (id: string) => {
    if (defaultVideos.some((dv) => dv.id === id)) {
      addDeletedDefaultId(id);
    }
    setVideos((prev) => {
      const nextList = prev.filter((v) => v.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY_VIDEOS_CACHE, JSON.stringify(nextList));
      } catch (e) {
        console.warn('Cache local salvo com aviso:', e);
      }
      return nextList;
    });
    setSelectedVideo((prev) => (prev?.id === id ? null : prev));
    setEditingVideo((prev) => (prev?.id === id ? null : prev));
    try {
      await deleteVideoFromFirestore(id);
    } catch (err) {
      console.error('Erro ao excluir vídeo do Firestore:', err);
    }
  }, []);

  const handleOpenAddModal = useCallback(() => {
    if (isAdmin) {
      setIsAddModalOpen(true);
    } else {
      setIsAdminModalOpen(true);
    }
  }, [isAdmin]);

  const handleOpenEditVideo = useCallback((video: VideoProject) => {
    setEditingVideo(video);
  }, []);

  const heroWhatsappUrl = buildSafeWhatsAppUrl(
    profile.whatsapp,
    'Olá! Vi seu portfólio de edição de vídeo e gostaria de solicitar um orçamento.'
  );

  return (
    <div
      className={`relative min-h-screen flex flex-col justify-between transition-colors duration-300 overflow-x-clip ${
        isDark
          ? 'bg-[#06080f] text-[#F5F5F5] selection:bg-cyan-400 selection:text-black'
          : 'bg-[#f6f8fc] text-zinc-900 selection:bg-blue-600 selection:text-white'
      }`}
    >
      {/* Atmosfera de Estúdio Sutil (Gradientes Leves sem Blur Pesado na GPU) */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 ${
          isDark
            ? 'bg-[radial-gradient(600px_circle_at_12%_6%,rgba(124,58,237,0.16),transparent_65%),radial-gradient(560px_circle_at_92%_10%,rgba(6,182,212,0.13),transparent_65%),radial-gradient(640px_circle_at_50%_46%,rgba(16,185,129,0.08),transparent_70%)]'
            : 'bg-[radial-gradient(600px_circle_at_12%_6%,rgba(139,92,246,0.12),transparent_65%),radial-gradient(560px_circle_at_92%_10%,rgba(56,189,248,0.12),transparent_65%),radial-gradient(640px_circle_at_50%_46%,rgba(52,211,153,0.1),transparent_70%)]'
        }`}
        aria-hidden="true"
      />

      {/* Cabeçalho Minimalista com suporte a tema e permissões de Admin */}
      <Header
        profile={profile}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenAddModal={() => {
          if (isAdmin) {
            setIsAddModalOpen(true);
          } else {
            setIsAdminModalOpen(true);
          }
        }}
        onOpenContactModal={() => {
          setContactReferenceVideo(null);
          setIsContactModalOpen(true);
        }}
        onOpenSecurityRules={() => setIsSecurityModalOpen(true)}
        onOpenLegalNotice={() => setIsLegalNoticeModalOpen(true)}
        totalVideosCount={videos.length}
        isAdmin={isAdmin}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
        onOpenMobileFilters={() => setIsMobileFiltersOpen(true)}
        activeFilterCount={
          (selectedCategory !== 'Todos' ? 1 : 0) +
          (selectedSubcategory !== 'Todas' ? 1 : 0) +
          (searchQuery.trim() ? 1 : 0)
        }
      />

      {/* Conteúdo Principal */}
      <main className="relative z-10 max-w-7xl mx-auto pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-6 lg:px-8 py-4 sm:py-8 w-full flex-1 space-y-5 sm:space-y-8">
        {/* HERO SHOWCASE COMPACTO & CHAMATIVO */}
        <section
          id="portfolio-hero"
          className={`relative rounded-3xl border overflow-hidden transition-all duration-300 ${
            isDark
              ? 'bg-gradient-to-br from-[#0e1324]/95 via-[#0a0d18]/95 to-[#09151a]/95 border-white/10 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]'
              : 'bg-gradient-to-br from-white via-[#f8faff] to-[#f1fbf7] border-zinc-200/90 shadow-[0_24px_60px_-22px_rgba(37,99,235,0.16)]'
          }`}
        >
          {/* Glow interno decorativo leve */}
          <div
            className="pointer-events-none absolute -top-20 right-6 w-80 h-80 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.16),rgba(139,92,246,0.1)_45%,transparent_72%)]"
            aria-hidden="true"
          />

          <div className="relative p-4 sm:p-7 lg:px-9 lg:py-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 sm:gap-6 lg:gap-8">
            {/* Esquerda: Identidade, Headline e CTAs */}
            <div className="space-y-3 sm:space-y-3.5 max-w-2xl min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] sm:text-[11px] font-mono uppercase tracking-widest">
                <span
                  className={`font-bold ${
                    isDark ? 'text-cyan-300' : 'text-blue-700'
                  }`}
                >
                  {profile.role}
                </span>
                <span className={isDark ? 'text-white/25' : 'text-zinc-300'}>•</span>
                <span
                  className={`${
                    isDark ? 'text-emerald-300/90' : 'text-emerald-700'
                  } font-semibold`}
                >
                  Premiere Pro & After Effects
                </span>
              </div>

              <h1 className="text-[clamp(1.375rem,5.5vw,2.35rem)] font-extrabold font-display tracking-tight leading-[1.14] text-balance">
                <span className={isDark ? 'text-white' : 'text-zinc-900'}>
                  Edição de vídeo com foco em{' '}
                </span>
                <span className="bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-400 bg-clip-text text-transparent">
                  retenção e ritmo profissional
                </span>
              </h1>

              <p
                className={`text-[13px] sm:text-sm leading-relaxed max-w-xl ${
                  isDark ? 'text-white/70' : 'text-zinc-600'
                }`}
              >
                Portfólio oficial de <strong className={isDark ? 'text-white' : 'text-zinc-900'}>{profile.name}</strong> — cortes dinâmicos, sound design imersivo e motion graphics para canais de YouTube, Shorts, Reels e marcas.
              </p>

              {/* CTAs Principais */}
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setContactReferenceVideo(null);
                    setIsContactModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-full text-[11px] sm:text-xs uppercase tracking-wider font-bold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:from-violet-500 hover:via-blue-500 hover:to-cyan-400 shadow-[0_10px_25px_-6px_rgba(37,99,235,0.55)] hover:shadow-[0_14px_30px_-6px_rgba(6,182,212,0.6)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <Sparkles className="w-4 h-4 fill-current text-white shrink-0" />
                  <span className="truncate">Solicitar Orçamento</span>
                </button>

                <a
                  href={heroWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-full text-[11px] sm:text-xs uppercase tracking-wider font-bold border transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 shadow-xs'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">WhatsApp Direto</span>
                </a>
              </div>
            </div>

            {/* Direita: Estatísticas em Grade Limpa */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3.5 shrink-0 lg:w-[370px]">
              <div
                className={`p-2.5 sm:p-4 rounded-2xl border transition-colors min-w-0 flex flex-col justify-between ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10'
                    : 'bg-white/95 border-zinc-200/80 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-1 sm:gap-1.5 mb-1 min-w-0">
                  <Film className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-cyan-400' : 'text-blue-600'}`} />
                  <span
                    className={`text-[9px] sm:text-[10px] font-mono uppercase tracking-wider truncate ${
                      isDark ? 'text-white/50' : 'text-zinc-500'
                    }`}
                  >
                    Vídeos
                  </span>
                </div>
                <p
                  className={`text-[clamp(1.125rem,4.5vw,1.5rem)] font-extrabold font-display tabular-nums leading-tight ${
                    isDark ? 'text-white' : 'text-zinc-900'
                  }`}
                >
                  {videos.length}
                </p>
                <p className={`text-[9.5px] sm:text-[10.5px] leading-tight mt-0.5 ${isDark ? 'text-white/60' : 'text-zinc-600'}`}>
                  publicados
                </p>
              </div>

              <div
                className={`p-2.5 sm:p-4 rounded-2xl border transition-colors min-w-0 flex flex-col justify-between ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10'
                    : 'bg-white/95 border-zinc-200/80 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-1 sm:gap-1.5 mb-1 min-w-0">
                  <Award className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-violet-400' : 'text-violet-600'}`} />
                  <span
                    className={`text-[9px] sm:text-[10px] font-mono uppercase tracking-wider truncate ${
                      isDark ? 'text-white/50' : 'text-zinc-500'
                    }`}
                  >
                    Mercado
                  </span>
                </div>
                <p
                  className={`text-[clamp(1.125rem,4.5vw,1.5rem)] font-extrabold font-display tabular-nums leading-tight ${
                    isDark ? 'text-white' : 'text-zinc-900'
                  }`}
                >
                  10+
                </p>
                <p className={`text-[9.5px] sm:text-[10.5px] leading-tight mt-0.5 ${isDark ? 'text-white/60' : 'text-zinc-600'}`}>
                  anos edição
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsLegalNoticeModalOpen(true)}
                className={`text-left p-2.5 sm:p-4 rounded-2xl border transition-colors min-w-0 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isDark
                    ? 'bg-emerald-500/[0.07] border-emerald-500/25 hover:border-emerald-400/50'
                    : 'bg-emerald-50/90 border-emerald-200/80 hover:border-emerald-300 shadow-xs'
                }`}
                title="Ler Termo de Autoria 100% Própria"
              >
                <div className="flex items-center gap-1 sm:gap-1.5 mb-1 min-w-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span
                    className={`text-[9px] sm:text-[10px] font-mono uppercase tracking-wider truncate ${
                      isDark ? 'text-emerald-300/80' : 'text-emerald-700'
                    }`}
                  >
                    Autoria
                  </span>
                </div>
                <p
                  className={`text-[clamp(1.125rem,4.5vw,1.5rem)] font-extrabold font-display tabular-nums leading-tight ${
                    isDark ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  100%
                </p>
                <p className={`text-[9.5px] sm:text-[10.5px] leading-tight mt-0.5 ${isDark ? 'text-white/65' : 'text-zinc-600'}`}>
                  própria
                </p>
              </button>
            </div>
          </div>
        </section>

        {/* Grade Principal: Barra Lateral (Desktop) + Catálogo de Vídeos */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* BARRA LATERAL (Desktop: Sticky + Rolável quando necessário) */}
          <div className="hidden lg:block w-64 shrink-0 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1 overflow-x-hidden rounded-3xl transition-all">
            <SidebarFilter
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
          </div>

          {/* ÁREA PRINCIPAL DOS VÍDEOS */}
          <div className="flex-1 w-full min-w-0 space-y-5">
            {/* Barra rápida de status/filtro ativo em telas menores */}
            <div
              className={`flex items-center justify-between gap-2 lg:hidden p-2.5 sm:p-3 rounded-2xl border ${
                isDark
                  ? 'bg-[#0b0e17]/80 border-white/10'
                  : 'bg-white/90 border-zinc-200 shadow-xs'
              }`}
            >
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(true)}
                className="inline-flex items-center gap-2 min-h-[44px] max-w-[68%] min-w-0 px-3.5 sm:px-4 py-2 rounded-full text-xs font-rounded font-bold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 shadow-sm"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {selectedCategory}
                  {selectedSubcategory !== 'Todas' ? ` › ${selectedSubcategory}` : ''}
                </span>
              </button>

              <span
                className={`text-[11px] sm:text-xs font-mono tabular-nums font-semibold px-3 py-1.5 rounded-full shrink-0 whitespace-nowrap ${
                  isDark
                    ? 'bg-white/[0.06] text-emerald-300 border border-white/10'
                    : 'bg-zinc-100 text-zinc-700 border border-zinc-200'
                }`}
              >
                {filteredAndSortedVideos.length}{' '}
                {filteredAndSortedVideos.length === 1 ? 'vídeo' : 'vídeos'}
              </span>
            </div>

            {/* Grid de Vídeos */}
            <VideoGrid
              videos={filteredAndSortedVideos}
              allVideos={videos}
              selectedCategory={selectedCategory}
              filterResetKey={`${selectedCategory}|${selectedSubcategory}|${formatFilter}|${searchQuery}|${sortOrder}`}
              onSelectVideo={setSelectedVideo}
              onEditVideo={isAdmin ? handleOpenEditVideo : undefined}
              onDeleteVideo={isAdmin ? handleDeleteVideo : undefined}
              sortOrder={sortOrder}
              onOpenAddModal={handleOpenAddModal}
              isLoading={isInitialLoading}
              theme={theme}
              isAdmin={isAdmin}
            />
          </div>
        </div>
      </main>

      {/* Drawer Lateral Mobile de Filtros e Categorias */}
      {isMobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-start animate-in fade-in duration-200">
          <div
            className={`fixed inset-0 backdrop-blur-sm transition-opacity ${
              isDark ? 'bg-black/80' : 'bg-zinc-950/45'
            }`}
            onClick={() => setIsMobileFiltersOpen(false)}
          />

          <div
            className={`relative w-[90vw] max-w-[360px] h-full p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] flex flex-col justify-between shadow-2xl z-10 overflow-y-auto overscroll-contain transition-colors rounded-r-3xl ${
              isDark
                ? 'bg-[#090b12] border-r border-white/10 text-white'
                : 'bg-[#f8faff] border-r border-zinc-200 text-zinc-900'
            }`}
          >
            <div>
              <div
                className={`flex items-center justify-between pb-3.5 mb-4 border-b ${
                  isDark ? 'border-white/10' : 'border-zinc-200'
                }`}
              >
                <span className="font-display font-bold text-sm uppercase tracking-wider">
                  Menu & Categorias
                </span>
                <button
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
                    isDark
                      ? 'bg-white/5 text-white/70 hover:text-white'
                      : 'bg-white text-zinc-700 border border-zinc-200 hover:text-zinc-950'
                  }`}
                  aria-label="Fechar filtros"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <SidebarFilter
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
                isMobileDrawer={true}
                onCloseMobileDrawer={() => setIsMobileFiltersOpen(false)}
              />
            </div>

            <div
              className={`pt-4 mt-5 border-t ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setIsMobileFiltersOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full min-h-[46px] py-3 rounded-full text-xs font-rounded font-bold uppercase tracking-wider text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 shadow-lg shadow-blue-500/25 transition-all"
              >
                Ver {filteredAndSortedVideos.length} Vídeos
              </button>
            </div>
          </div>
        </div>
      )}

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
        isAdmin={isAdmin}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
      />

      {/* Modais da Aplicação (carregados sob demanda) */}
      <Suspense fallback={null}>
        {selectedVideo && (
          <VideoModal
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
            onEditVideo={isAdmin ? handleOpenEditVideo : undefined}
            onDeleteVideo={isAdmin ? handleDeleteVideo : undefined}
            onOpenContactModal={(referenceVideo) => {
              setSelectedVideo(null);
              setContactReferenceVideo(referenceVideo || selectedVideo || null);
              setIsContactModalOpen(true);
            }}
            theme={theme}
          />
        )}

        {Boolean(editingVideo) && (
          <EditVideoModal
            video={editingVideo}
            isOpen={Boolean(editingVideo)}
            onClose={() => setEditingVideo(null)}
            onUpdateVideo={handleUpdateVideo}
            onDeleteVideo={isAdmin ? handleDeleteVideo : undefined}
            existingCategories={categories}
            theme={theme}
          />
        )}

        {isAddModalOpen && (
          <AddVideoModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            onAddVideo={handleAddVideo}
            existingCategories={categories}
            existingVideos={videos}
            theme={theme}
          />
        )}

        {isContactModalOpen && (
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
        )}

        {isSecurityModalOpen && (
          <SecurityRulesModal
            isOpen={isSecurityModalOpen}
            onClose={() => setIsSecurityModalOpen(false)}
            theme={theme}
          />
        )}

        {isLegalNoticeModalOpen && (
          <LegalNoticeModal
            isOpen={isLegalNoticeModalOpen}
            onClose={() => setIsLegalNoticeModalOpen(false)}
            profile={profile}
            theme={theme}
          />
        )}

        {isAdminModalOpen && (
          <AdminLoginModal
            isOpen={isAdminModalOpen}
            onClose={() => setIsAdminModalOpen(false)}
            isAdmin={isAdmin}
            onLoginSuccess={handleLoginAdminSuccess}
            onLogout={handleLogoutAdmin}
            theme={theme}
          />
        )}
      </Suspense>

      {/* Botão Flutuante de Voltar ao Topo */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          id="floating-scroll-to-top"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] sm:bottom-6 sm:right-6 z-40 flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full cursor-pointer text-white bg-gradient-to-tr from-violet-600 via-blue-600 to-cyan-500 shadow-[0_12px_28px_-6px_rgba(37,99,235,0.6)] border border-white/20 transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          title="Voltar ao Topo"
          aria-label="Voltar ao Topo"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
