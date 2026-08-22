import { VideoFormat, VideoSourceType } from '../types';

/**
 * Utilitários para extração de IDs, geração de URLs de embed com player customizado
 * (YouTube sem controles padrão, Vimeo, MP4) e thumbnails automáticas resilientes.
 */

export interface ParsedVideoInfo {
  source: VideoSourceType;
  videoId?: string;
  embedUrl: string;
  thumbnailUrl: string;
  fallbackThumbnailUrls: string[];
  detectedFormat?: VideoFormat;
}

// Capas temáticas premium de alta resolução caso o vídeo não tenha capa própria ou YouTube 404
export const DEFAULT_CATEGORY_COVERS: Record<string, string> = {
  gameplays: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
  vlogs: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
  'vídeos verticais': 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80',
  'videos verticais': 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80',
  reels: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80',
  shorts: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80',
  comerciais: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
  'motion & vfx': 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
  default: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
};

export function getFallbackCover(category?: string, format?: VideoFormat): string {
  if (format === 'vertical') {
    return DEFAULT_CATEGORY_COVERS['vídeos verticais'];
  }
  const key = category?.toLowerCase().trim() || 'default';
  return DEFAULT_CATEGORY_COVERS[key] || DEFAULT_CATEGORY_COVERS['default'];
}

// Cache em memória para capas capturadas de vídeos MP4/arquivos durante a navegação
export const capturedFrameCache = new Map<string, string>();

/**
 * Captura um frame/capa de alta qualidade de qualquer arquivo de vídeo (MP4, WebM, MOV, Blob)
 * usando HTML5 Video e Canvas na marca de 1.5 segundo.
 */
export function captureVideoFrame(
  videoUrl: string,
  seekTime: number = 1.5
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!videoUrl) {
      return reject(new Error('URL do vídeo não fornecida'));
    }

    if (capturedFrameCache.has(videoUrl)) {
      return resolve(capturedFrameCache.get(videoUrl)!);
    }

    // Se for YouTube, extrai thumbnail oficial do YouTube imediatamente
    const ytId = extractYouTubeId(videoUrl);
    if (ytId) {
      const ytThumb = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
      capturedFrameCache.set(videoUrl, ytThumb);
      return resolve(ytThumb);
    }

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.currentTime = seekTime;

    let timeoutId: NodeJS.Timeout | null = setTimeout(() => {
      cleanup();
      reject(new Error('Tempo limite para captura de frame do vídeo excedido'));
    }, 8000);

    const cleanup = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.src = '';
    };

    video.onloadeddata = () => {
      video.currentTime = Math.min(seekTime, video.duration > 1 ? 1.0 : 0.1);
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          capturedFrameCache.set(videoUrl, dataUrl);
          cleanup();
          resolve(dataUrl);
        } else {
          cleanup();
          reject(new Error('Falha ao obter contexto 2D do Canvas'));
        }
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = (e) => {
      cleanup();
      reject(e);
    };

    // Tentar carregar
    video.load();
  });
}

/**
 * Garante que todo vídeo possua uma capa válida, seja ela personalizada,
 * do YouTube ou extraída por fallback temático.
 */
export function getGuaranteedThumbnail(
  videoUrl?: string,
  embedUrl?: string,
  thumbnailUrl?: string,
  category?: string,
  format?: VideoFormat
): string {
  if (thumbnailUrl && thumbnailUrl.trim() !== '') {
    return thumbnailUrl.trim();
  }

  const effectiveUrl = videoUrl || embedUrl || '';
  const ytId = extractYouTubeId(effectiveUrl);
  if (ytId) {
    return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  }

  if (effectiveUrl && capturedFrameCache.has(effectiveUrl)) {
    return capturedFrameCache.get(effectiveUrl)!;
  }

  return getFallbackCover(category, format);
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const clean = url.trim();
  // Shorts
  const shortsMatch = clean.match(/(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]+)/i);
  if (shortsMatch && shortsMatch[1]) return shortsMatch[1];
  // Standard / youtu.be / embed
  const standardMatch = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/i);
  if (standardMatch && standardMatch[1]) return standardMatch[1];
  return null;
}

export function extractDriveId(url: string): string | null {
  if (!url) return null;
  const clean = url.trim();
  const dMatch = clean.match(/\/d\/([a-zA-Z0-9_-]{25,50})/i);
  if (dMatch && dMatch[1]) return dMatch[1];
  const idMatch = clean.match(/[?&]id=([a-zA-Z0-9_-]{25,50})/i);
  if (idMatch && idMatch[1]) return idMatch[1];
  return null;
}

export function parseVideoUrl(url: string, manualFormat?: VideoFormat, category?: string): ParsedVideoInfo {
  if (!url) {
    const fallback = getFallbackCover(category, manualFormat);
    return {
      source: 'youtube',
      embedUrl: '',
      thumbnailUrl: fallback,
      fallbackThumbnailUrls: [fallback],
      detectedFormat: 'horizontal',
    };
  }

  const cleanUrl = url.trim();

  // Google Drive Check
  const driveId = extractDriveId(cleanUrl);
  if (driveId) {
    const embedUrl = `https://drive.google.com/file/d/${driveId}/preview`;
    const thumbnailUrl = `https://lh3.googleusercontent.com/d/${driveId}`;
    const fallback = getFallbackCover(category, manualFormat);
    return {
      source: 'drive',
      videoId: driveId,
      embedUrl,
      thumbnailUrl,
      fallbackThumbnailUrls: [thumbnailUrl, fallback],
      detectedFormat: manualFormat || 'horizontal',
    };
  }

  // YouTube Shorts check
  const youtubeShortsMatch = cleanUrl.match(/(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]+)/i);
  if (youtubeShortsMatch && youtubeShortsMatch[1]) {
    const videoId = youtubeShortsMatch[1];
    return {
      source: 'youtube',
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&fs=0&cc_load_policy=0&cc_lang_pref=off&hl=pt-BR&vq=highres&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      fallbackThumbnailUrls: [
        `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/0.jpg`,
        getFallbackCover(category, 'vertical'),
      ],
      detectedFormat: manualFormat || 'vertical',
    };
  }

  // YouTube standard / youtu.be / embed check
  const youtubeStandardMatch = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/i);
  if (youtubeStandardMatch && youtubeStandardMatch[1]) {
    const videoId = youtubeStandardMatch[1];
    return {
      source: 'youtube',
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&fs=0&cc_load_policy=0&cc_lang_pref=off&hl=pt-BR&vq=highres&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      fallbackThumbnailUrls: [
        `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/0.jpg`,
        getFallbackCover(category, manualFormat || 'horizontal'),
      ],
      detectedFormat: manualFormat || 'horizontal',
    };
  }

  // Vimeo check
  const vimeoMatch = cleanUrl.match(/(?:vimeo\.com\/(?:video\/)?)([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    const videoId = vimeoMatch[1];
    return {
      source: 'vimeo',
      videoId,
      embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1&title=0&byline=0&portrait=0&quality=1080p&texttrack=none&dnt=1`,
      thumbnailUrl: `https://vumbnail.com/${videoId}.jpg`,
      fallbackThumbnailUrls: [
        `https://vumbnail.com/${videoId}.jpg`,
        getFallbackCover(category, manualFormat),
      ],
      detectedFormat: manualFormat || 'horizontal',
    };
  }

  // MP4 or direct video file check (flexible matching for cloud storage and query strings)
  const lowerUrl = cleanUrl.toLowerCase();
  const hasVideoExtension = lowerUrl.includes('.mp4') || 
                            lowerUrl.includes('.webm') || 
                            lowerUrl.includes('.ogg') || 
                            lowerUrl.includes('.mov') || 
                            lowerUrl.includes('.m4v');

  if (hasVideoExtension || cleanUrl.startsWith('blob:') || cleanUrl.startsWith('data:video')) {
    const fallback = getFallbackCover(category, manualFormat);
    return {
      source: 'mp4',
      embedUrl: cleanUrl,
      thumbnailUrl: fallback,
      fallbackThumbnailUrls: [fallback],
      detectedFormat: manualFormat || 'horizontal',
    };
  }

  // Fallback
  const fallback = getFallbackCover(category, manualFormat);
  return {
    source: 'youtube',
    embedUrl: cleanUrl,
    thumbnailUrl: fallback,
    fallbackThumbnailUrls: [fallback],
    detectedFormat: manualFormat || 'horizontal',
  };
}
