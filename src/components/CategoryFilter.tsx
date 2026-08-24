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
  Sparkles,
  SlidersHorizontal
} from 'lucide-react';
import { SortOrder, VideoFormat, ThemeMode } from '../types';

interface SubcategoryInfo {
  name: string;
  count: number;
}

interface CategoryFilterProps {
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
  formatFilter: 'all' | VideoFormat;
  onFormatFilterChange: (format: 'all' | VideoFormat) => void;
  totalVideosCount: number;
  filteredCount?: number;
  theme: ThemeMode;
}

export const CategoryFilter: React.FC<CategoryFilterProps> = ({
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
  formatFilter,
  onFormatFilterChange,
  totalVideosCount,
  filteredCount,
  theme,
}) => {
  const isDark = theme === 'dark';
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [mobileOpenCategory, setMobileOpenCategory] = useState<string | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fechar menu mobile se clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setMobileOpenCategory(null);
        setHoveredCategory(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Atalho de teclado para focar na pesquisa (/ ou Ctrl+K) e Esc para limpar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Pressionar / fora de inputs ou Ctrl+K/Cmd+K para focar busca
      if (
        (e.key === '/' && document.activeElement !== searchInputRef.current && !['INPUT', 'TEXTAREA'].includes((document.activeElement?.tagName || ''))) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }

      // Esc para limpar ou desfocar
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
  }, [searchQuery, onSearchChange]);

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

  const handleMouseEnter = (category: string) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredCategory(category);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredCategory(null);
    }, 180);
  };

  // Ícones específicos para cada categoria
  const getCategoryIcon = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'todos':
        return <LayoutGrid className="w-3.5 h-3.5" />;
      case 'gameplays':
        return <Gamepad2 className="w-3.5 h-3.5" />;
      case 'vlogs':
        return <Camera className="w-3.5 h-3.5" />;
      case 'vídeos verticais':
      case 'videos verticais':
      case 'reels':
      case 'shorts':
        return <Smartphone className="w-3.5 h-3.5" />;
      case 'comerciais':
        return <Tv className="w-3.5 h-3.5" />;
      case 'motion & vfx':
      case 'motion':
        return <Layers className="w-3.5 h-3.5" />;
      default:
        return <Film className="w-3.5 h-3.5" />;
    }
  };

  const effectiveCount = filteredCount !== undefined ? filteredCount : totalVideosCount;
  const isFiltered = searchQuery.trim().length > 0 || selectedCategory !== 'Todos' || selectedSubcategory !== 'Todas' || formatFilter !== 'all';

  return (
    <section id="portfolio-filters" className="w-full relative z-30 space-y-2.5">
      {/* Barra de Controles: Busca com Glow e Filtros de Formato/Ordenação */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Campo de Busca com Efeito Glow e Feedback em Tempo Real */}
        <div className="relative flex-1 max-w-md group">
          {/* Efeito Glow / Aura Luminosa ao focar ou digitar */}
          <div
            className={`absolute -inset-0.5 rounded-lg opacity-0 blur-sm transition-all duration-300 pointer-events-none ${
              isSearchFocused || isTyping
                ? isDark
                  ? 'opacity-100 bg-gradient-to-r from-white/20 via-zinc-400/30 to-white/20'
                  : 'opacity-100 bg-gradient-to-r from-zinc-400/20 via-zinc-600/30 to-zinc-400/20'
                : 'group-hover:opacity-40 bg-white/5'
            }`}
          />

          {/* Container Principal da Barra de Busca */}
          <div
            className={`relative flex items-center rounded-md border transition-all duration-200 h-8.5 ${
              isSearchFocused
                ? isDark
                  ? 'bg-[#0f0f0f] border-white/50 shadow-[0_0_15px_rgba(255,255,255,0.18)]'
                  : 'bg-white border-zinc-900 shadow-[0_0_15px_rgba(0,0,0,0.12)]'
                : isDark
                ? 'bg-white/5 border-white/10 hover:border-white/25'
                : 'bg-white border-zinc-300 hover:border-zinc-400 shadow-2xs'
            }`}
          >
            {/* Ícone de Busca com Indicador de Digitação em Tempo Real */}
            <div
              className={`pl-2.5 pr-1 flex items-center transition-colors ${
                isSearchFocused || isTyping
                  ? isDark
                    ? 'text-white'
                    : 'text-zinc-900'
                  : isDark
                  ? 'text-white/40'
                  : 'text-zinc-400'
              }`}
            >
              {isTyping ? (
                <div className="w-3.5 h-3.5 flex items-center justify-center">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                </div>
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
            </div>

            {/* Input de Busca */}
            <input
              ref={searchInputRef}
              id="video-search-input"
              type="text"
              placeholder="Buscar por título, cliente, software, tag..."
              value={searchQuery || ''}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              onChange={handleSearchInputChange}
              className={`w-full px-1.5 py-1 text-[11px] font-mono transition-colors focus:outline-none bg-transparent ${
                isDark
                  ? 'text-white placeholder-white/40'
                  : 'text-zinc-900 placeholder-zinc-400'
              }`}
            />

            {/* Ações da Direita: Contador, Tecla de Atalho ou Botão de Limpar */}
            <div className="pr-2 flex items-center gap-1.5 shrink-0">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    searchInputRef.current?.focus();
                  }}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider transition-all ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/20 text-white/70 hover:text-white'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-950'
                  }`}
                  title="Limpar busca (Esc)"
                >
                  <X className="w-3 h-3" />
                  <span className="hidden xs:inline text-[9px]">Limpar</span>
                </button>
              ) : (
                <kbd
                  onClick={() => searchInputRef.current?.focus()}
                  className={`hidden sm:inline-flex items-center px-1.5 py-0.5 text-[9px] font-mono rounded border transition-opacity cursor-pointer ${
                    isSearchFocused ? 'opacity-0' : 'opacity-60'
                  } ${
                    isDark
                      ? 'bg-white/10 border-white/15 text-white/70'
                      : 'bg-zinc-100 border-zinc-300 text-zinc-600'
                  }`}
                  title="Pressione / ou Ctrl+K para buscar"
                >
                  /
                </kbd>
              )}
            </div>
          </div>
        </div>

        {/* Controles de Formato e Ordenação Cronológica */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          {/* Seletor de Formato (Horizontal / Vertical / Todos) */}
          <div
            className={`inline-flex rounded-md border p-0.5 text-[10px] h-8.5 items-center ${
              isDark ? 'border-white/10 bg-white/5' : 'border-zinc-200 bg-zinc-100'
            }`}
          >
            <button
              id="filter-format-all"
              onClick={() => onFormatFilterChange('all')}
              className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider font-mono font-medium transition-all ${
                formatFilter === 'all'
                  ? isDark
                    ? 'bg-white text-black font-bold shadow-2xs'
                    : 'bg-white text-zinc-900 font-bold shadow-2xs border border-zinc-200/60'
                  : isDark
                  ? 'text-white/60 hover:text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Todos
            </button>
            <button
              id="filter-format-horizontal"
              onClick={() => onFormatFilterChange('horizontal')}
              className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider font-mono font-medium flex items-center gap-1 transition-all ${
                formatFilter === 'horizontal'
                  ? isDark
                    ? 'bg-white text-black font-bold shadow-2xs'
                    : 'bg-white text-zinc-900 font-bold shadow-2xs border border-zinc-200/60'
                  : isDark
                  ? 'text-white/60 hover:text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <span>16:9</span>
              <span className="hidden md:inline">Horizontal</span>
            </button>
            <button
              id="filter-format-vertical"
              onClick={() => onFormatFilterChange('vertical')}
              className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider font-mono font-medium flex items-center gap-1 transition-all ${
                formatFilter === 'vertical'
                  ? isDark
                    ? 'bg-white text-black font-bold shadow-2xs'
                    : 'bg-white text-zinc-900 font-bold shadow-2xs border border-zinc-200/60'
                  : isDark
                  ? 'text-white/60 hover:text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <span>9:16</span>
              <span className="hidden md:inline">Vertical</span>
            </button>
          </div>

          {/* Botão de Ordenação Cronológica */}
          <button
            id="btn-sort-order"
            onClick={() =>
              onSortChange(
                sortOrder === 'chronological_asc'
                  ? 'chronological_desc'
                  : 'chronological_asc'
              )
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] uppercase tracking-wider font-mono font-medium transition-all whitespace-nowrap h-8.5 ${
              isDark
                ? 'border-white/10 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 shadow-2xs'
            }`}
            title="Alternar ordenação cronológica (Mais Recentes / Mais Antigos)"
          >
            <Calendar
              className={`w-3.5 h-3.5 ${isDark ? 'text-white/70' : 'text-zinc-500'}`}
            />
            <span>
              {sortOrder === 'chronological_asc' ? 'Mais Antigos' : 'Mais Recentes'}
            </span>
            {sortOrder === 'chronological_asc' ? (
              <ArrowUp className="w-2.5 h-2.5 opacity-75 text-emerald-400" />
            ) : (
              <ArrowDown className="w-2.5 h-2.5 opacity-75 text-blue-400" />
            )}
          </button>
        </div>
      </div>

      {/* Feedback Visual em Tempo Real da Busca Ativa */}
      {searchQuery.trim() && (
        <div
          className={`flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs font-mono transition-all animate-in fade-in-50 slide-in-from-top-1 ${
            isDark
              ? 'bg-white/[0.04] border-white/15 text-white/90 shadow-[0_0_12px_rgba(255,255,255,0.06)]'
              : 'bg-zinc-50 border-zinc-200 text-zinc-900 shadow-2xs'
          }`}
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[11px] truncate">
              Resultados para{' '}
              <strong className={isDark ? 'text-white underline decoration-white/30' : 'text-zinc-950 underline decoration-zinc-400'}>
                "{searchQuery}"
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 pl-2">
            <span
              className={`text-[10px] px-2 py-0.5 rounded font-bold font-mono ${
                effectiveCount > 0
                  ? isDark
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : isDark
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : 'bg-red-100 text-red-800 border border-red-200'
              }`}
            >
              {effectiveCount} {effectiveCount === 1 ? 'vídeo' : 'vídeos'}
            </span>
            <button
              onClick={() => onSearchChange('')}
              className={`p-0.5 rounded transition-colors ${
                isDark ? 'hover:bg-white/10 text-white/50 hover:text-white' : 'hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900'
              }`}
              title="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Barra de Menus com Submenus Flutuantes (Hover Sobreposto Sem Empurrar a Tela) */}
      <div 
        ref={navContainerRef}
        id="hierarchical-menu-container" 
        className={`p-1.5 rounded-lg border transition-colors relative ${
          isDark ? 'bg-white/[0.02] border-white/10' : 'bg-zinc-50 border-zinc-200 shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((category) => {
            const isSelected = selectedCategory.toLowerCase() === category.toLowerCase();
            const count = categoryCounts[category] ?? 0;
            const subs = categorySubcategoriesMap[category] || [];
            const hasSubmenus = subs.length > 0;
            const isHovered = hoveredCategory === category;
            const isMobileOpen = mobileOpenCategory === category;
            const isOpen = hasSubmenus && (isHovered || isMobileOpen);

            return (
              <div
                key={category}
                className="relative inline-flex"
                onMouseEnter={() => hasSubmenus && handleMouseEnter(category)}
                onMouseLeave={handleMouseLeave}
              >
                {/* Botão de Categoria */}
                <button
                  id={`filter-category-${category.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => {
                    onSelectCategory(category);
                    if (selectedCategory.toLowerCase() !== category.toLowerCase()) {
                      onSelectSubcategory('Todas');
                    }
                    if (hasSubmenus) {
                      setMobileOpenCategory(isMobileOpen ? null : category);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] uppercase tracking-wider transition-all duration-150 border font-mono ${
                    isSelected
                      ? isDark
                        ? 'bg-white text-black border-white shadow-2xs font-bold'
                        : 'bg-zinc-900 text-white border-zinc-900 shadow-2xs font-bold'
                      : isDark
                      ? 'bg-white/5 text-white/70 border-white/10 hover:border-white/20 hover:text-white'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300 hover:text-zinc-950 shadow-2xs'
                  }`}
                >
                  <span className={isSelected ? (isDark ? 'text-black' : 'text-white') : (isDark ? 'text-white/60' : 'text-zinc-500')}>
                    {getCategoryIcon(category)}
                  </span>
                  <span>{category}</span>
                  
                  {/* Badge de contagem / Subcategoria ativa */}
                  <span
                    className={`text-[9px] px-1 py-0.2 rounded font-mono ${
                      isSelected
                        ? isDark
                          ? 'bg-black/15 text-black font-bold'
                          : 'bg-white/20 text-white font-bold'
                        : isDark
                        ? 'bg-white/10 text-white/60'
                        : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {isSelected && selectedSubcategory !== 'Todas'
                      ? `${selectedSubcategory} (${subcategoryCounts[selectedSubcategory] || count})`
                      : count}
                  </span>

                  {hasSubmenus && (
                    <ChevronDown
                      className={`w-3 h-3 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : 'opacity-40'
                      }`}
                    />
                  )}
                </button>

                {/* Submenu Suspenso Flutuante (SOBRE O SITE - Sem empurrar a tela para baixo) */}
                {isOpen && (
                  <div
                    onMouseEnter={() => handleMouseEnter(category)}
                    onMouseLeave={handleMouseLeave}
                    className={`absolute left-0 top-full mt-1 z-50 min-w-[220px] p-1.5 rounded-lg border shadow-xl backdrop-blur-md animate-in fade-in-50 zoom-in-95 ${
                      isDark
                        ? 'bg-[#121212]/98 border-white/15 text-white shadow-black/80'
                        : 'bg-white/98 border-zinc-200 text-zinc-900 shadow-zinc-300/60'
                    }`}
                  >
                    <div className="text-[9px] font-mono uppercase tracking-widest px-2 py-1 opacity-50 border-b mb-1 border-current/10 flex items-center justify-between">
                      <span>{category} › Submenus</span>
                      <span>{subs.length} opções</span>
                    </div>

                    <div className="space-y-0.5">
                      {/* Opção Todas */}
                      <button
                        onClick={() => {
                          onSelectCategory(category);
                          onSelectSubcategory('Todas');
                          setHoveredCategory(null);
                          setMobileOpenCategory(null);
                        }}
                        className={`w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-md text-[11px] font-mono transition-colors ${
                          isSelected && selectedSubcategory === 'Todas'
                            ? isDark
                              ? 'bg-white text-black font-bold'
                              : 'bg-zinc-900 text-white font-bold'
                            : isDark
                            ? 'hover:bg-white/10 text-white/80 hover:text-white'
                            : 'hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px]">●</span>
                          <span>Todas as Gameplays / Vídeos</span>
                        </div>
                        <span className="text-[9px] font-mono opacity-70">
                          ({count})
                        </span>
                      </button>

                      {/* Lista Vertical de Submenus (Ex: Free Fire, Roblox, Minecraft) */}
                      {subs.map((s) => {
                        const isSubActive =
                          isSelected &&
                          selectedSubcategory.toLowerCase() === s.name.toLowerCase();

                        return (
                          <button
                            key={s.name}
                            onClick={() => {
                              onSelectCategory(category);
                              onSelectSubcategory(s.name);
                              setHoveredCategory(null);
                              setMobileOpenCategory(null);
                            }}
                            className={`w-full text-left flex items-center justify-between pl-3.5 pr-2.5 py-1.5 rounded-md text-[11px] font-mono transition-colors ${
                              isSubActive
                                ? isDark
                                  ? 'bg-white text-black font-bold'
                                  : 'bg-zinc-900 text-white font-bold'
                                : isDark
                                ? 'hover:bg-white/10 text-white/80 hover:text-white'
                                : 'hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <CornerDownRight className="w-3 h-3 opacity-60 text-current shrink-0" />
                              <span className="truncate">{s.name}</span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                              {isSubActive && <Check className="w-3 h-3" />}
                              <span className="text-[9px] font-mono opacity-70">
                                ({s.count})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

