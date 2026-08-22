import React from 'react';
import { ThemeMode } from '../types';

interface VideoCardSkeletonProps {
  isVertical?: boolean;
  theme: ThemeMode;
}

export const VideoCardSkeleton: React.FC<VideoCardSkeletonProps> = ({
  isVertical = false,
  theme,
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`relative flex flex-col rounded-lg overflow-hidden border animate-pulse ${
        isVertical
          ? 'col-span-6 md:col-span-4 lg:col-span-3'
          : 'col-span-12 md:col-span-6 lg:col-span-4'
      } ${
        isDark
          ? 'bg-[#0a0a0a] border-white/10'
          : 'bg-white border-zinc-200 shadow-2xs'
      }`}
    >
      {/* Contêiner de Imagem / Thumbnail com Shimmer */}
      <div
        className={`relative w-full overflow-hidden ${
          isVertical ? 'aspect-[9/16]' : 'aspect-[16/9]'
        } ${isDark ? 'bg-white/[0.04]' : 'bg-zinc-200'}`}
      >
        {/* Shimmer Sweep Effect */}
        <div
          className={`absolute inset-0 -translate-x-full bg-gradient-to-r ${
            isDark
              ? 'from-transparent via-white/[0.05] to-transparent'
              : 'from-transparent via-white/40 to-transparent'
          } animate-[shimmer_2s_infinite]`}
        />

        {/* Badges do Topo (Formato + Duração) */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div
            className={`h-4.5 w-24 rounded ${
              isDark ? 'bg-white/10' : 'bg-zinc-300'
            }`}
          />
          <div
            className={`h-4.5 w-12 rounded ${
              isDark ? 'bg-white/10' : 'bg-zinc-300'
            }`}
          />
        </div>

        {/* Botão Central de Play Simulado */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className={`w-11 h-11 rounded-full ${
              isDark ? 'bg-white/10' : 'bg-zinc-300/80'
            }`}
          />
        </div>

        {/* Badge da Categoria / Subcategoria no canto inferior */}
        <div className="absolute bottom-2.5 left-3 pointer-events-none">
          <div
            className={`h-4 w-28 rounded ${
              isDark ? 'bg-white/10' : 'bg-zinc-300'
            }`}
          />
        </div>
      </div>

      {/* Seção de Conteúdo e Metadados do Card */}
      <div
        className={`p-4 flex flex-col flex-1 justify-between ${
          isDark ? 'bg-[#0a0a0a]' : 'bg-white'
        }`}
      >
        <div className="space-y-2.5">
          {/* Título (Linha 1 e Linha 2) */}
          <div className="space-y-1.5">
            <div
              className={`h-4 w-5/6 rounded ${
                isDark ? 'bg-white/10' : 'bg-zinc-200'
              }`}
            />
            <div
              className={`h-3.5 w-3/5 rounded ${
                isDark ? 'bg-white/5' : 'bg-zinc-100'
              }`}
            />
          </div>

          {/* Nome do Cliente / Canal */}
          <div
            className={`h-3 w-2/5 rounded ${
              isDark ? 'bg-white/5' : 'bg-zinc-100'
            }`}
          />

          {/* Tags de Softwares (Pills) */}
          <div className="flex items-center gap-1.5 pt-1">
            <div
              className={`h-4 w-14 rounded ${
                isDark ? 'bg-white/5' : 'bg-zinc-200'
              }`}
            />
            <div
              className={`h-4 w-12 rounded ${
                isDark ? 'bg-white/5' : 'bg-zinc-200'
              }`}
            />
            <div
              className={`h-4 w-16 rounded ${
                isDark ? 'bg-white/5' : 'bg-zinc-200'
              }`}
            />
          </div>
        </div>

        {/* Rodapé do Card (Data e Ações) */}
        <div
          className={`pt-3 mt-4 border-t flex items-center justify-between ${
            isDark ? 'border-white/10' : 'border-zinc-100'
          }`}
        >
          {/* Data skeleton */}
          <div
            className={`h-3.5 w-24 rounded ${
              isDark ? 'bg-white/10' : 'bg-zinc-200'
            }`}
          />

          {/* Ação / Botão Ver */}
          <div
            className={`h-3.5 w-16 rounded ${
              isDark ? 'bg-white/10' : 'bg-zinc-200'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
