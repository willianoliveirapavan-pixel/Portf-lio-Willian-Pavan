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
  Sparkles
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
  subcategories,
  selectedSubcategory,
  onSelectSubcategory,
  subcategoryCounts,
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
  
  // Estado das categorias abertas (acordeão em escada)
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    categories.forEach((cat) => {
      // Abre a categoria selecionada por padrão se tiver subcategorias
      const subs = categorySubcategoriesMap[cat] || [];
      if (subs.length > 0 && cat.toLowerCase() === selectedCategory.toLowerCase()) {
        initial[cat] = true;
      }
    });
    return initial;
  });

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Mantém a categoria selecionada expandida quando ela muda
  useEffect(() => {
    if (selectedCategory && selectedCategory !== 'Todos') {
      setExpandedCategories((prev) => ({
        ...prev,
        [selectedCategory]: true,
      }));
    }
  }, [selectedCategory]);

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

  // Ícones específicos para cada categoria
  const getCategoryIcon = (cat: string) => {
    const iconClass = "w-3.5 h-3.5 shrink-0";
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
      className={`flex flex-col space-y-2.5 w-full ${className}`}
    >
      {/* 1. BARRA DE BUSCA COMPACTA & DISCRETA */}
      <div className="space-y-1">
        <div className="flex items-center justify-between px-1">
          <span
            className={`text-[9px] font-mono uppercase tracking-widest font-semibold flex items-center gap-1 ${
              isDark ? 'text-white/50' : 'text-zinc-500'
            }`}
          >
            <Search className="w-2.5 h-2.5" />
            <span>Pesquisar</span>
          </span>
          {searchQuery && (
            <button
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              className={`text-[9px] font-mono underline cursor-pointer transition-colors ${
                isDark ? 'text-white/40 hover:text-white' : 'text-zinc-400 hover:text-zinc-900'
              }`}
            >
              Limpar
            </button>
          )}
        </div>

        {/* Input Compacto e Arredondado */}
        <div
          className={`relative flex items-center rounded-xl border transition-all duration-200 h-7 px-2 ${
            isSearchFocused
              ? isDark
                ? 'bg-[#121212] border-white/40 shadow-xs'
                : 'bg-white border-zinc-900 shadow-xs'
              : isDark
              ? 'bg-white/[0.03] border-white/10 hover:border-white/20'
              : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <Search
            className={`w-3 h-3 shrink-0 mr-1.5 transition-colors ${
              isSearchFocused
                ? isDark
                  ? 'text-white'
                  : 'text-zinc-900'
                : isDark
                ? 'text-white/40'
                : 'text-zinc-400'
            }`}
          />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Buscar projetos..."
            value={searchQuery || ''}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={handleSearchInputChange}
            className={`w-full text-[11px] font-rounded bg-transparent focus:outline-none placeholder:text-[10px] ${
              isDark
                ? 'text-white placeholder-white/35'
                : 'text-zinc-900 placeholder-zinc-400'
            }`}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className={`p-0.5 rounded-full transition-colors ${
                isDark ? 'text-white/40 hover:text-white' : 'text-zinc-400 hover:text-zinc-900'
              }`}
            >
              <X className="w-2.5 h-2.5" />
            </button>
          ) : (
            <kbd
              className={`hidden lg:inline-block text-[8px] font-mono px-1 py-0.2 rounded border opacity-40 ${
                isDark ? 'bg-white/10 border-white/15 text-white' : 'bg-zinc-100 border-zinc-300 text-zinc-700'
              }`}
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {/* 2. MENU LATERAL DE CATEGORIAS ORGANIZADO POR ESCADA */}
      <div
        className={`p-2 rounded-xl border transition-colors ${
          isDark
            ? 'bg-[#0a0a0a]/70 border-white/10 backdrop-blur-xs'
            : 'bg-white border-zinc-200/80 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-current/10 px-1">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3 h-3 opacity-60" />
            <span
              className={`text-[10px] font-bold uppercase tracking-wider font-rounded ${
                isDark ? 'text-white/80' : 'text-zinc-800'
              }`}
            >
              Categorias
            </span>
          </div>
          <span
            className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full ${
              isDark ? 'bg-white/10 text-white/60' : 'bg-zinc-100 text-zinc-600'
            }`}
          >
            {totalVideosCount}
          </span>
        </div>

        {/* Lista de Categorias e Subcategorias estilo Árvore/Escada */}
        <nav className="space-y-0.5">
          {categories.map((category) => {
            const isSelected = selectedCategory.toLowerCase() === category.toLowerCase();
            const count = categoryCounts[category] ?? 0;
            const subs = categorySubcategoriesMap[category] || [];
            const hasSubmenus = subs.length > 0;
            const isExpanded = !!expandedCategories[category] || (isSelected && hasSubmenus);

            return (
              <div key={category} className="space-y-0.5">
                {/* Item Principal da Categoria */}
                <div
                  className={`group relative flex items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-rounded transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-white text-black font-bold shadow-xs'
                        : 'bg-zinc-900 text-white font-bold shadow-xs'
                      : isDark
                      ? 'text-white/75 hover:bg-white/5 hover:text-white'
                      : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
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
                  <div className="flex items-center gap-1.5 min-w-0 pr-1">
                    <span
                      className={`transition-colors shrink-0 ${
                        isSelected
                          ? isDark
                            ? 'text-black'
                            : 'text-white'
                          : isDark
                          ? 'text-white/60 group-hover:text-white'
                          : 'text-zinc-500 group-hover:text-zinc-900'
                      }`}
                    >
                      {getCategoryIcon(category)}
                    </span>
                    <span className="truncate tracking-tight text-[11px]">{category}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full font-medium ${
                        isSelected
                          ? isDark
                            ? 'bg-black/15 text-black'
                            : 'bg-white/20 text-white'
                          : isDark
                          ? 'bg-white/10 text-white/60'
                          : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {count}
                    </span>

                    {hasSubmenus && (
                      <button
                        type="button"
                        onClick={(e) => toggleCategoryExpand(category, e)}
                        className={`p-0.5 rounded-md transition-transform duration-200 hover:bg-current/10 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        title={isExpanded ? 'Recolher subcategorias' : 'Expandir subcategorias'}
                      >
                        <ChevronDown className="w-2.5 h-2.5 opacity-60" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Subcategorias em Cascata / Escada */}
                {hasSubmenus && isExpanded && (
                  <div
                    className={`pl-3 pr-0.5 py-0.5 space-y-0.5 ml-2.5 border-l-2 relative transition-all animate-in fade-in duration-200 ${
                      isSelected
                        ? isDark
                          ? 'border-white/40'
                          : 'border-zinc-800'
                        : isDark
                        ? 'border-white/10'
                        : 'border-zinc-200'
                    }`}
                  >
                    {/* Opção 'Todas' dentro da categoria */}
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
                      className={`w-full flex items-center justify-between px-2 py-0.5 rounded-md text-[10px] font-rounded transition-colors ${
                        isSelected && selectedSubcategory === 'Todas'
                          ? isDark
                            ? 'bg-white/15 text-white font-bold'
                            : 'bg-zinc-200/80 text-zinc-900 font-bold'
                          : isDark
                          ? 'text-white/65 hover:bg-white/5 hover:text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                      }`}
                    >
                      <div className="flex items-center gap-1 truncate">
                        <span className="text-[7px] opacity-40">●</span>
                        <span className="truncate">Todas</span>
                      </div>
                      <span className="text-[8.5px] font-mono opacity-60">({count})</span>
                    </button>

                    {/* Lista das Subcategorias */}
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
                          className={`w-full flex items-center justify-between px-2 py-0.5 rounded-md text-[10px] font-rounded transition-colors ${
                            isSubActive
                              ? isDark
                                ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30'
                                : 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200'
                              : isDark
                              ? 'text-white/65 hover:bg-white/5 hover:text-white'
                              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                          }`}
                        >
                          <div className="flex items-center gap-1 truncate">
                            <CornerDownRight className="w-2.5 h-2.5 opacity-50 shrink-0" />
                            <span className="truncate">{sub.name}</span>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0 ml-1">
                            {isSubActive && <Check className="w-2.5 h-2.5 text-emerald-400" />}
                            <span className="text-[8.5px] font-mono opacity-60">({sub.count})</span>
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

      {/* 3. ORDENAÇÃO COMPACTA */}
      <div
        className={`p-2 rounded-xl border transition-colors flex items-center justify-between ${
          isDark
            ? 'bg-[#0a0a0a]/70 border-white/10'
            : 'bg-white border-zinc-200/80 shadow-xs'
        }`}
      >
        <span
          className={`text-[9px] font-mono uppercase tracking-wider font-semibold flex items-center gap-1 ${
            isDark ? 'text-white/60' : 'text-zinc-500'
          }`}
        >
          <Calendar className="w-2.5 h-2.5" />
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
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9.5px] font-rounded font-semibold transition-colors border ${
            isDark
              ? 'bg-white/5 border-white/10 text-white/90 hover:bg-white/10'
              : 'bg-zinc-50 border-zinc-200 text-zinc-800 hover:bg-zinc-100'
          }`}
          title="Alternar entre Mais Recentes e Mais Antigos"
        >
          <span>{sortOrder === 'chronological_asc' ? 'Mais Antigos' : 'Mais Recentes'}</span>
          {sortOrder === 'chronological_asc' ? (
            <ArrowUp className="w-2.5 h-2.5 text-emerald-400" />
          ) : (
            <ArrowDown className="w-2.5 h-2.5 text-blue-400" />
          )}
        </button>
      </div>

      {/* 4. RESULTADO DA BUSCA ATIVA (SE HOUVER) */}
      {searchQuery.trim() && (
        <div
          className={`p-2 rounded-lg border text-xs font-rounded space-y-0.5 animate-in fade-in ${
            isDark
              ? 'bg-white/[0.04] border-white/10 text-white'
              : 'bg-zinc-50 border-zinc-200 text-zinc-900'
          }`}
        >
          <div className="flex items-center justify-between text-[9px] font-mono text-white/60">
            <span>Resultados</span>
            <span className="font-bold text-emerald-400">{effectiveCount} vídeos</span>
          </div>
          <p className="text-[10px] truncate opacity-80">
            Filtrando por: "{searchQuery}"
          </p>
        </div>
      )}
    </aside>
  );
};
