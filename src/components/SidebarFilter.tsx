import React, { useState, useRef, useEffect } from 'react';
import {
  Gamepad2,
  Camera,
  Smartphone,
  Tv,
  Layers,
  Calendar,
  Search,
  LayoutGrid,
  Film,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  CornerDownRight,
  X,
  Check,
  Filter,
} from 'lucide-react';
import { SortOrder, VideoFormat, ThemeMode } from '../types';

export interface SubcategoryInfo {
  name: string;
  count: number;
}

interface SidebarFilterProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  categoryCounts: Record<string, number>;
  subcategories: string[];
  selectedSubcategory: string;
  onSelectSubcategory: (subcategory: string) => void;
  subcategoryCounts: Record<string, number>;
  categorySubcategoriesMap?: Record<string, SubcategoryInfo[]>;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortOrder: SortOrder;
  onSortChange: (order: SortOrder) => void;
  formatFilter?: 'all' | VideoFormat;
  onFormatFilterChange?: (format: 'all' | VideoFormat) => void;
  totalVideosCount: number;
  filteredCount?: number;
  theme: ThemeMode;
  className?: string;
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
}

export const SidebarFilter: React.FC<SidebarFilterProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  selectedSubcategory,
  onSelectSubcategory,
  categorySubcategoriesMap = {},
  searchQuery,
  onSearchChange,
  sortOrder,
  onSortChange,
  totalVideosCount,
  filteredCount,
  theme,
  className = '',
  isMobileDrawer = false,
  onCloseMobileDrawer,
}) => {
  const isDark = theme === 'dark';

  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    categories.forEach((cat) => {
      const subs = categorySubcategoriesMap[cat] || [];
      if (subs.length > 0 && cat.toLowerCase() === selectedCategory.toLowerCase()) {
        initial[cat] = true;
      }
    });
    return initial;
  });

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectedCategory && selectedCategory !== 'Todos') {
      setExpandedCategories((prev) => ({
        ...prev,
        [selectedCategory]: true,
      }));
    }
  }, [selectedCategory]);

  // Atalho / ou Ctrl+K para focar a busca no desktop
  useEffect(() => {
    if (isMobileDrawer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName || '';
      if (
        (e.key === '/' &&
          document.activeElement !== searchInputRef.current &&
          !['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) {
          onSearchChange('');
        } else {
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileDrawer, searchQuery, onSearchChange]);

  const toggleCategoryExpand = (category: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onSearchChange(val);
    setIsTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 400);
  };

  const getCategoryIcon = (cat: string) => {
    const iconClass = 'w-4 h-4 shrink-0';
    switch (cat.toLowerCase()) {
      case 'todos':
        return <LayoutGrid className={iconClass} />;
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

  const effectiveCount = filteredCount !== undefined ? filteredCount : totalVideosCount;

  return (
    <aside
      id="portfolio-sidebar-filter"
      className={`flex flex-col space-y-3.5 w-full ${className}`}
    >
      {/* 1. PAINEL DE BUSCA PREMIUM */}
      <div
        className={`p-3 rounded-3xl border transition-colors ${
          isDark
            ? 'bg-[#0b0e17]/95 border-white/10 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)]'
            : 'bg-white border-zinc-200/80 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.08)]'
        }`}
      >
        <div className="flex items-center justify-between px-1 mb-2">
          <span
            className={`text-[10px] font-mono uppercase tracking-widest font-semibold flex items-center gap-1.5 ${
              isDark ? 'text-white/55' : 'text-zinc-500'
            }`}
          >
            <Search className="w-3 h-3 text-cyan-500" />
            <span>Pesquisar</span>
          </span>
          {searchQuery && (
            <button
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              className={`text-[10px] font-mono font-medium underline cursor-pointer transition-colors ${
                isDark ? 'text-cyan-400 hover:text-cyan-300' : 'text-blue-600 hover:text-blue-800'
              }`}
            >
              Limpar
            </button>
          )}
        </div>

        <div
          className={`relative flex items-center rounded-2xl border transition-all duration-200 ${
            isMobileDrawer ? 'min-h-[44px]' : 'h-10'
          } px-3 ${
            isSearchFocused
              ? isDark
                ? 'bg-[#111626] border-cyan-400/60 ring-2 ring-cyan-500/20'
                : 'bg-white border-blue-500/70 ring-2 ring-blue-500/15'
              : isDark
              ? 'bg-white/[0.04] border-white/10 hover:border-white/25'
              : 'bg-zinc-50/90 border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <Search
            className={`w-3.5 h-3.5 shrink-0 mr-2 transition-colors ${
              isSearchFocused || isTyping
                ? 'text-cyan-500'
                : isDark
                ? 'text-white/40'
                : 'text-zinc-400'
            }`}
          />
          <input
            ref={searchInputRef}
            type="text"
            maxLength={100}
            placeholder="Título, canal, jogo..."
            value={searchQuery || ''}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={handleSearchInputChange}
            className={`w-full text-base lg:text-xs font-rounded bg-transparent focus:outline-none placeholder:text-xs ${
              isDark
                ? 'text-white placeholder-white/35'
                : 'text-zinc-900 placeholder-zinc-400'
            }`}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full transition-colors ${
                isDark ? 'text-white/50 hover:text-white hover:bg-white/10' : 'text-zinc-400 hover:text-zinc-900 hover:bg-zinc-200/70'
              }`}
              aria-label="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd
              className={`hidden lg:inline-flex items-center justify-center text-[9px] font-mono px-1.5 py-0.5 rounded-md border opacity-60 ${
                isDark
                  ? 'bg-white/10 border-white/15 text-white/75'
                  : 'bg-white border-zinc-300 text-zinc-600'
              }`}
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {/* 2. MENU LATERAL DE CATEGORIAS */}
      <div
        className={`p-3 rounded-3xl border transition-colors ${
          isDark
            ? 'bg-[#0b0e17]/95 border-white/10 shadow-[0_14px_36px_-12px_rgba(0,0,0,0.75)]'
            : 'bg-white border-zinc-200/80 shadow-[0_14px_36px_-14px_rgba(15,23,42,0.08)]'
        }`}
      >
        <div
          className={`flex items-center justify-between pb-2.5 mb-2 border-b px-1 ${
            isDark ? 'border-white/10' : 'border-zinc-200/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`p-1.5 rounded-xl ${
                isDark
                  ? 'bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-cyan-300'
                  : 'bg-gradient-to-br from-violet-100 to-sky-100 text-blue-700'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
            </span>
            <span
              className={`text-xs font-bold uppercase tracking-wider font-rounded ${
                isDark ? 'text-white/90' : 'text-zinc-900'
              }`}
            >
              Categorias
            </span>
          </div>
          <span
            className={`text-[10px] font-mono tabular-nums font-bold px-2.5 py-0.5 rounded-full ${
              isDark
                ? 'bg-white/10 text-cyan-300 border border-white/10'
                : 'bg-zinc-100 text-zinc-800 border border-zinc-200'
            }`}
          >
            {totalVideosCount}
          </span>
        </div>

        {/* Lista de Categorias e Subcategorias estilo Árvore/Escada */}
        <nav className="space-y-1">
          {categories.map((category) => {
            const isSelected = selectedCategory.toLowerCase() === category.toLowerCase();
            const count = categoryCounts[category] ?? 0;
            const subs = categorySubcategoriesMap[category] || [];
            const hasSubmenus = subs.length > 0;
            const isExpanded = !!expandedCategories[category] || (isSelected && hasSubmenus);

            return (
              <div key={category} className="space-y-1">
                {/* Item Principal da Categoria */}
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCategory(category);
                      if (selectedCategory.toLowerCase() !== category.toLowerCase()) {
                        onSelectSubcategory('Todas');
                      }
                    }
                  }}
                  className={`group relative flex items-center justify-between rounded-2xl px-3 ${
                    isMobileDrawer ? 'min-h-[44px] py-2.5' : 'py-2'
                  } text-xs font-rounded transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    isSelected
                      ? 'bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 text-white font-bold shadow-[0_10px_22px_-8px_rgba(37,99,235,0.65)]'
                      : isDark
                      ? 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                      : 'text-zinc-700 hover:bg-zinc-100/90 hover:text-zinc-950'
                  }`}
                  onClick={() => {
                    onSelectCategory(category);
                    if (selectedCategory.toLowerCase() !== category.toLowerCase()) {
                      onSelectSubcategory('Todas');
                    }
                    if (hasSubmenus && !expandedCategories[category]) {
                      setExpandedCategories((prev) => ({ ...prev, [category]: true }));
                    }
                    if (isMobileDrawer && onCloseMobileDrawer && !hasSubmenus) {
                      onCloseMobileDrawer();
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-1">
                    <span
                      className={`transition-colors shrink-0 ${
                        isSelected
                          ? 'text-white'
                          : isDark
                          ? 'text-cyan-400/75 group-hover:text-cyan-300'
                          : 'text-blue-600/80 group-hover:text-blue-700'
                      }`}
                    >
                      {getCategoryIcon(category)}
                    </span>
                    <span className="truncate tracking-tight text-xs">{category}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-full font-semibold ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : isDark
                          ? 'bg-white/[0.08] text-white/70'
                          : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {count}
                    </span>

                    {hasSubmenus && (
                      <button
                        type="button"
                        onClick={(e) => toggleCategoryExpand(category, e)}
                        className={`p-1 rounded-lg transition-transform duration-200 ${
                          isSelected ? 'hover:bg-white/20' : 'hover:bg-current/10'
                        } ${isExpanded ? 'rotate-180' : ''}`}
                        title={isExpanded ? 'Recolher subcategorias' : 'Expandir subcategorias'}
                        aria-label={
                          isExpanded
                            ? `Recolher subcategorias de ${category}`
                            : `Expandir subcategorias de ${category}`
                        }
                      >
                        <ChevronDown className="w-3 h-3 opacity-80" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Subcategorias em Cascata / Escada */}
                {hasSubmenus && isExpanded && (
                  <div
                    className={`pl-3 pr-0.5 py-1 space-y-1 ml-3 border-l relative transition-all animate-in fade-in duration-200 ${
                      isSelected
                        ? isDark
                          ? 'border-cyan-500/40'
                          : 'border-blue-500/40'
                        : isDark
                        ? 'border-white/10'
                        : 'border-zinc-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory(category);
                        onSelectSubcategory('Todas');
                        if (isMobileDrawer && onCloseMobileDrawer) {
                          onCloseMobileDrawer();
                        }
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[11px] font-rounded transition-all ${
                        isSelected && selectedSubcategory === 'Todas'
                          ? isDark
                            ? 'bg-white/12 text-white font-bold'
                            : 'bg-zinc-200/80 text-zinc-900 font-bold'
                          : isDark
                          ? 'text-white/65 hover:bg-white/5 hover:text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="text-[8px] text-cyan-400">●</span>
                        <span className="truncate">Todas</span>
                      </div>
                      <span className="text-[10px] font-mono tabular-nums opacity-65">
                        {count}
                      </span>
                    </button>

                    {subs.map((sub) => {
                      const isSubActive =
                        isSelected &&
                        selectedSubcategory.toLowerCase() === sub.name.toLowerCase();

                      return (
                        <button
                          key={sub.name}
                          type="button"
                          onClick={() => {
                            onSelectCategory(category);
                            onSelectSubcategory(sub.name);
                            if (isMobileDrawer && onCloseMobileDrawer) {
                              onCloseMobileDrawer();
                            }
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[11px] font-rounded transition-all ${
                            isSubActive
                              ? isDark
                                ? 'bg-gradient-to-r from-emerald-500/25 to-cyan-500/20 text-emerald-300 font-bold border border-emerald-500/35'
                                : 'bg-gradient-to-r from-emerald-50 to-sky-50 text-emerald-800 font-bold border border-emerald-200'
                              : isDark
                              ? 'text-white/65 hover:bg-white/5 hover:text-white'
                              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <CornerDownRight className="w-3 h-3 opacity-50 shrink-0" />
                            <span className="truncate">{sub.name}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-1">
                            {isSubActive && <Check className="w-3 h-3 text-emerald-400" />}
                            <span className="text-[10px] font-mono tabular-nums opacity-65">
                              {sub.count}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* 3. ORDENAÇÃO COM ESTILO MODERNO */}
      <div
        className={`p-3 rounded-3xl border transition-colors flex items-center justify-between gap-2 ${
          isDark
            ? 'bg-[#0b0e17]/95 border-white/10 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.7)]'
            : 'bg-white border-zinc-200/80 shadow-[0_10px_28px_-14px_rgba(15,23,42,0.08)]'
        }`}
      >
        <span
          className={`text-[10px] font-mono uppercase tracking-wider font-semibold flex items-center gap-1.5 ${
            isDark ? 'text-white/65' : 'text-zinc-600'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-violet-500" />
          <span>Ordem</span>
        </span>

        <button
          type="button"
          onClick={() =>
            onSortChange(
              sortOrder === 'chronological_asc'
                ? 'chronological_desc'
                : 'chronological_asc'
            )
          }
          className={`inline-flex items-center gap-1.5 px-3 ${
            isMobileDrawer ? 'min-h-[40px]' : 'py-1.5'
          } rounded-full text-[11px] font-rounded font-semibold transition-all border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
            isDark
              ? 'bg-white/[0.06] border-white/15 text-white hover:bg-white/10 hover:border-cyan-400/40'
              : 'bg-zinc-50 border-zinc-200 text-zinc-800 hover:bg-zinc-100 hover:border-blue-300'
          }`}
          title="Alternar entre Mais Recentes e Mais Antigos"
        >
          <span>{sortOrder === 'chronological_asc' ? 'Mais Antigos' : 'Mais Recentes'}</span>
          {sortOrder === 'chronological_asc' ? (
            <ArrowUp className="w-3 h-3 text-emerald-400" />
          ) : (
            <ArrowDown className="w-3 h-3 text-cyan-400" />
          )}
        </button>
      </div>

      {/* 4. RESULTADO DA BUSCA ATIVA (SE HOUVER) */}
      {searchQuery.trim() && (
        <div
          className={`p-3 rounded-2xl border text-xs font-rounded space-y-1 animate-in fade-in ${
            isDark
              ? 'bg-cyan-950/25 border-cyan-500/30 text-white'
              : 'bg-sky-50 border-sky-200 text-zinc-900'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className={isDark ? 'text-white/60' : 'text-zinc-600'}>Resultados</span>
            <span
              className={`font-bold tabular-nums ${
                isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              {effectiveCount} {effectiveCount === 1 ? 'vídeo' : 'vídeos'}
            </span>
          </div>
          <p className="text-[11px] truncate opacity-85">
            Filtrando por: "{searchQuery}"
          </p>
        </div>
      )}
    </aside>
  );
};
