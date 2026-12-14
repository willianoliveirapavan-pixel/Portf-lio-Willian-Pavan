import { VideoFormat, VideoSourceType } from '../types';
import {
  sanitizeEmbedUrl,
  sanitizeMediaSourceUrl,
  sanitizePlainText,
  sanitizeThumbnailUrl,
  sanitizeVideoExternalUrl,
} from './securityUtils';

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

    const safeMediaSrc = sanitizeMediaSourceUrl(videoUrl);
    if (!safeMediaSrc) {
      return reject(new Error('URL de mídia não permitida'));
    }

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.src = safeMediaSrc;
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
 * Otimiza URLs de thumbnail do YouTube para cards da grade (usa hqdefault 480x360
 * em vez de maxresdefault/sddefault muito maiores que o necessário no card).
 */
export function optimizeCardThumbnailUrl(url: string): string {
  if (!url) return url;
  return url.replace(
    /^(https?:\/\/(?:img\.youtube\.com|i\.ytimg\.com)\/vi\/[^/]+\/)(?:maxresdefault|sddefault)(\.(?:jpg|webp))(\?.*)?$/i,
    '$1hqdefault$2$3'
  );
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
  const safeCustomThumb = sanitizeThumbnailUrl(thumbnailUrl);
  if (safeCustomThumb) {
    return optimizeCardThumbnailUrl(safeCustomThumb);
  }

  const effectiveUrl = videoUrl || embedUrl || '';
  const ytId = extractYouTubeId(effectiveUrl);
  if (ytId) {
    return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  }

  if (effectiveUrl && capturedFrameCache.has(effectiveUrl)) {
    const cached = sanitizeThumbnailUrl(capturedFrameCache.get(effectiveUrl));
    if (cached) return cached;
  }

  return getFallbackCover(category, format);
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const clean = url.trim();
  // Shorts
  const shortsMatch = clean.match(/(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,24})/i);
  if (shortsMatch && shortsMatch[1]) return shortsMatch[1];
  // Standard / youtu.be / embed
  const standardMatch = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/i);
  if (standardMatch && standardMatch[1]) return standardMatch[1];
  return null;
}

export function extractDriveId(url: string): string | null {
  if (!url) return null;
  const clean = url.trim();
  const dMatch = clean.match(/\/d\/([a-zA-Z0-9_-]{20,60})/i);
  if (dMatch && dMatch[1]) return dMatch[1];
  const idMatch = clean.match(/[?&]id=([a-zA-Z0-9_-]{20,60})/i);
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

  const cleanUrl = sanitizePlainText(url, 2048);
  const safeExternalUrl = sanitizeVideoExternalUrl(cleanUrl);
  const safeMediaUrl = sanitizeMediaSourceUrl(cleanUrl);

  if (!safeExternalUrl && !safeMediaUrl) {
    const fallback = getFallbackCover(category, manualFormat);
    return {
      source: 'youtube',
      embedUrl: '',
      thumbnailUrl: fallback,
      fallbackThumbnailUrls: [fallback],
      detectedFormat: manualFormat || 'horizontal',
    };
  }

  // Google Drive Check
  const driveId = safeExternalUrl ? extractDriveId(safeExternalUrl) : null;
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
  const youtubeShortsMatch = safeExternalUrl?.match(/(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,24})/i);
  if (youtubeShortsMatch && youtubeShortsMatch[1]) {
    const videoId = youtubeShortsMatch[1];
    return {
      source: 'youtube',
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&fs=0&cc_load_policy=0&cc_lang_pref=off&hl=pt-BR&vq=highres&origin=${typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : ''}`,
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
  const youtubeStandardMatch = safeExternalUrl?.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/i);
  if (youtubeStandardMatch && youtubeStandardMatch[1]) {
    const videoId = youtubeStandardMatch[1];
    return {
      source: 'youtube',
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&fs=0&cc_load_policy=0&cc_lang_pref=off&hl=pt-BR&vq=highres&origin=${typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : ''}`,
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
  const vimeoMatch = safeExternalUrl?.match(/(?:vimeo\.com\/(?:video\/)?)([0-9]{4,20})/i);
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

  // MP4 or direct video file check (somente se validado por sanitizeMediaSourceUrl)
  if (safeMediaUrl) {
    const fallback = getFallbackCover(category, manualFormat);
    return {
      source: 'mp4',
      embedUrl: safeMediaUrl,
      thumbnailUrl: fallback,
      fallbackThumbnailUrls: [fallback],
      detectedFormat: manualFormat || 'horizontal',
    };
  }

  // Fallback seguro: nunca devolve URL não validada em embedUrl
  const fallback = getFallbackCover(category, manualFormat);
  return {
    source: 'youtube',
    embedUrl: sanitizeEmbedUrl(safeExternalUrl) || '',
    thumbnailUrl: fallback,
    fallbackThumbnailUrls: [fallback],
    detectedFormat: manualFormat || 'horizontal',
  };
}

/**
 * Formata segundos numéricos para string no formato MM:SS ou HH:MM:SS
 */
export function formatSecondsToDuration(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds <= 0) return '';
  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Injetor assíncrono e singleton da API do YouTube Iframe para ler a duração original sem UI
let ytApiPromise: Promise<void> | null = null;

export function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if ((window as any).YT && (window as any).YT.Player) {
    return Promise.resolve();
  }

  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');

    const prevOnReady = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof prevOnReady === 'function') {
        try { prevOnReady(); } catch (e) {}
      }
      resolve();
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }

    const pollInterval = setInterval(() => {
      if ((window as any).YT && (window as any).YT.Player) {
        clearInterval(pollInterval);
        resolve();
      }
    }, 120);

    setTimeout(() => {
      clearInterval(pollInterval);
      resolve();
    }, 8000);
  });

  return ytApiPromise;
}

/**
 * Obtém a duração exata do vídeo original do YouTube usando o Player IFrame headless
 */
export function fetchYouTubeDuration(videoId: string): Promise<string | null> {
  return new Promise(async (resolve) => {
    if (!videoId) return resolve(null);

    try {
      await loadYouTubeIframeApi();

      if (!(window as any).YT || !(window as any).YT.Player) {
        return resolve(null);
      }

      const holder = document.createElement('div');
      const holderId = `yt-dur-holder-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      holder.id = holderId;
      holder.style.position = 'fixed';
      holder.style.top = '-9999px';
      holder.style.left = '-9999px';
      holder.style.width = '1px';
      holder.style.height = '1px';
      holder.style.opacity = '0';
      holder.style.pointerEvents = 'none';
      document.body.appendChild(holder);

      let player: any = null;
      let resolved = false;
      let intervalId: NodeJS.Timeout | null = null;

      const cleanup = () => {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        try {
          if (player && typeof player.destroy === 'function') {
            player.destroy();
          }
        } catch (e) {}
        if (holder.parentNode) {
          holder.parentNode.removeChild(holder);
        }
      };

      let timeoutId: NodeJS.Timeout | null = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          cleanup();
          resolve(null);
        }
      }, 6500);

      const checkDuration = () => {
        if (resolved || !player) return;
        try {
          const dur = typeof player.getDuration === 'function' ? player.getDuration() : 0;
          if (dur && !isNaN(dur) && dur > 0) {
            resolved = true;
            const formatted = formatSecondsToDuration(dur);
            cleanup();
            resolve(formatted);
          }
        } catch (e) {}
      };

      player = new (window as any).YT.Player(holderId, {
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          mute: 1,
          rel: 0,
          playsinline: 1,
          disablekb: 1,
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        events: {
          onReady: (event: any) => {
            checkDuration();
            if (!resolved) {
              try {
                event.target.mute();
                event.target.playVideo();
              } catch (e) {}

              intervalId = setInterval(() => {
                checkDuration();
              }, 150);
            }
          },
          onStateChange: (event: any) => {
            checkDuration();
            if (event.data === 1 && !resolved) {
              try {
                event.target.pauseVideo();
              } catch (e) {}
              checkDuration();
            }
          },
          onError: () => {
            if (!resolved) {
              resolved = true;
              cleanup();
              resolve(null);
            }
          },
        },
      });
    } catch (err) {
      resolve(null);
    }
  });
}

/**
 * Obtém a duração de vídeos do Vimeo via oEmbed
 */
export async function fetchVimeoDuration(url: string): Promise<string | null> {
  const safeUrl = sanitizeVideoExternalUrl(url);
  if (!safeUrl) return null;
  try {
    const res = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(safeUrl)}`);
    if (res.ok) {
      const data = await res.json();
      if (data.duration && typeof data.duration === 'number') {
        return formatSecondsToDuration(data.duration);
      }
    }
  } catch (e) {}
  return null;
}

/**
 * Obtém a duração de arquivos de vídeo HTML5 (MP4, MOV, WebM, Blob)
 */
export function fetchHtml5VideoDuration(videoUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const safeMediaSrc = sanitizeMediaSourceUrl(videoUrl);
    if (!safeMediaSrc) return resolve(null);

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';
    video.src = safeMediaSrc;

    let timeoutId: NodeJS.Timeout | null = setTimeout(() => {
      cleanup();
      resolve(null);
    }, 6000);

    const cleanup = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      video.onloadedmetadata = null;
      video.onerror = null;
      video.src = '';
    };

    video.onloadedmetadata = () => {
      if (video.duration && !isNaN(video.duration) && video.duration > 0) {
        const formatted = formatSecondsToDuration(video.duration);
        cleanup();
        resolve(formatted);
      } else {
        cleanup();
        resolve(null);
      }
    };

    video.onerror = () => {
      cleanup();
      resolve(null);
    };
  });
}

/**
 * Função mestre para extrair a duração exata do vídeo original
 */
export async function fetchExactVideoDuration(url: string): Promise<string | null> {
  if (!url || !url.trim()) return null;
  const cleanUrl = url.trim();

  // 1. YouTube
  const ytId = extractYouTubeId(cleanUrl);
  if (ytId) {
    const dur = await fetchYouTubeDuration(ytId);
    if (dur) return dur;
  }

  // 2. Vimeo
  if (cleanUrl.includes('vimeo.com')) {
    const dur = await fetchVimeoDuration(cleanUrl);
    if (dur) return dur;
  }

  // 3. HTML5 Video / MP4 / Blob
  const isDirect = cleanUrl.startsWith('blob:') || 
                   cleanUrl.startsWith('data:video') ||
                   cleanUrl.includes('.mp4') || 
                   cleanUrl.includes('.webm') || 
                   cleanUrl.includes('.mov');
  if (isDirect) {
    const dur = await fetchHtml5VideoDuration(cleanUrl);
    if (dur) return dur;
  }

  return null;
}

export interface VideoMetadataResult {
  title?: string;
  author?: string;
  duration?: string;
  thumbnailUrl?: string;
  detectedFormat?: VideoFormat;
}

/**
 * Busca completa de metadados automáticos (Título, Autor/Cliente, Duração Exata e Capa)
 */
export async function fetchFullVideoMetadata(url: string): Promise<VideoMetadataResult> {
  const result: VideoMetadataResult = {};
  if (!url || !url.trim()) return result;

  const cleanUrl = sanitizePlainText(url, 2048);
  let candidateUrl = cleanUrl;
  if (!candidateUrl.includes('://') && !candidateUrl.startsWith('blob:')) {
    candidateUrl = 'https://' + candidateUrl;
  }

  const safeExternalUrl = sanitizeVideoExternalUrl(candidateUrl);
  const safeMediaUrl = sanitizeMediaSourceUrl(candidateUrl);
  const targetUrl = safeExternalUrl || safeMediaUrl;
  if (!targetUrl) return result;

  const ytId = extractYouTubeId(targetUrl);
  const isYt = Boolean(ytId);
  const isVim = Boolean(safeExternalUrl && safeExternalUrl.includes('vimeo.com'));
  const isShorts = targetUrl.includes('/shorts/');

  if (isShorts) {
    result.detectedFormat = 'vertical';
  }

  // 1. oEmbed para dados de texto e capa
  if (isYt || isVim) {
    try {
      const oembedUrl = isYt
        ? `https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`
        : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(targetUrl)}`;

      const res = await fetch(oembedUrl);
      if (res.ok) {
        const data = await res.json();
        if (typeof data.title === 'string') {
          result.title = sanitizePlainText(data.title, 180);
        }
        if (typeof data.author_name === 'string') {
          result.author = sanitizePlainText(data.author_name, 100);
        }
        if (typeof data.thumbnail_url === 'string') {
          const safeThumb = sanitizeThumbnailUrl(data.thumbnail_url);
          if (safeThumb) result.thumbnailUrl = safeThumb;
        }
        if (data.duration && typeof data.duration === 'number') {
          result.duration = formatSecondsToDuration(data.duration);
        }
      }
    } catch {
      // Falha silenciosa em oEmbed opcional
    }
  }

  // 2. Duração exata do vídeo original caso não tenha vindo do oEmbed (como no YouTube)
  if (!result.duration) {
    const exactDur = await fetchExactVideoDuration(targetUrl);
    if (exactDur) {
      result.duration = exactDur;
    }
  }

  return result;
}

