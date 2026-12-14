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
      className={`relative flex flex-col rounded-3xl overflow-hidden border animate-pulse ${
        isVertical
          ? 'col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-3'
          : 'col-span-12 sm:col-span-6 lg:col-span-4'
      } ${
        isDark
          ? 'bg-[#0c0f19] border-white/10'
          : 'bg-white border-zinc-200 shadow-xs'
      }`}
    >
      {/* Contêiner de Imagem / Thumbnail com Shimmer */}
      <div className="p-2.5 pb-0">
        <div
          className={`relative w-full overflow-hidden rounded-2xl ${
            isVertical ? 'aspect-[9/16]' : 'aspect-[16/9]'
          } ${isDark ? 'bg-white/[0.04]' : 'bg-zinc-200'}`}
        >
          <div
            className={`absolute inset-0 -translate-x-full bg-gradient-to-r ${
              isDark
                ? 'from-transparent via-white/[0.06] to-transparent'
                : 'from-transparent via-white/50 to-transparent'
            } animate-[shimmer_2s_infinite]`}
          />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            <div
              className={`h-5 w-24 rounded-full ${
                isDark ? 'bg-white/10' : 'bg-zinc-300'
              }`}
            />
            <div
              className={`h-5 w-14 rounded-full ${
                isDark ? 'bg-white/10' : 'bg-zinc-300'
              }`}
            />
          </div>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className={`w-12 h-12 rounded-full ${
                isDark ? 'bg-white/10' : 'bg-zinc-300/80'
              }`}
            />
          </div>

          <div className="absolute bottom-3 left-3 pointer-events-none">
            <div
              className={`h-5 w-28 rounded-full ${
                isDark ? 'bg-white/10' : 'bg-zinc-300'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Seção de Conteúdo e Metadados do Card */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div className="space-y-2.5">
          <div className="space-y-1.5">
            <div
              className={`h-4 w-5/6 rounded-lg ${
                isDark ? 'bg-white/10' : 'bg-zinc-200'
              }`}
            />
            <div
              className={`h-3.5 w-3/5 rounded-lg ${
                isDark ? 'bg-white/5' : 'bg-zinc-100'
              }`}
            />
          </div>

          <div
            className={`h-5 w-28 rounded-full ${
              isDark ? 'bg-white/5' : 'bg-zinc-100'
            }`}
          />

          <div className="flex items-center gap-1.5 pt-1">
            <div
              className={`h-5 w-20 rounded-full ${
                isDark ? 'bg-white/5' : 'bg-zinc-200'
              }`}
            />
            <div
              className={`h-5 w-20 rounded-full ${
                isDark ? 'bg-white/5' : 'bg-zinc-200'
              }`}
            />
          </div>
        </div>

        <div
          className={`pt-3 mt-3 border-t flex items-center justify-between ${
            isDark ? 'border-white/10' : 'border-zinc-100'
          }`}
        >
          <div
            className={`h-4 w-24 rounded-lg ${
              isDark ? 'bg-white/10' : 'bg-zinc-200'
            }`}
          />
          <div
            className={`h-6 w-14 rounded-full ${
              isDark ? 'bg-white/10' : 'bg-zinc-200'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
