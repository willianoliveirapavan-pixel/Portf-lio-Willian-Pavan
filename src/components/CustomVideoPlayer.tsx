import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize,
  VideoOff,
  Settings
} from 'lucide-react';
import { VideoProject, ThemeMode } from '../types';
import { extractYouTubeId, extractDriveId, getFallbackCover } from '../utils/videoUtils';
import {
  YOUTUBE_POSTMESSAGE_ORIGINS,
  sanitizeEmbedUrl,
  sanitizeMediaSourceUrl,
  sanitizeThumbnailUrl,
} from '../utils/securityUtils';

interface CustomVideoPlayerProps {
  video: VideoProject;
  theme: ThemeMode;
  autoPlay?: boolean;
  useDirectFramePoster?: boolean;
}

export const CustomVideoPlayer: React.FC<CustomVideoPlayerProps> = ({
  video,
  theme,
  autoPlay = true,
  useDirectFramePoster = false,
}) => {
  const isVertical = video.format === 'vertical';
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);

  // Helper para converter "mm:ss" ou "hh:mm:ss" em segundos
  const parseDurationToSeconds = (durationStr?: string): number => {
    if (!durationStr) return 0;
    const parts = durationStr.split(':').map(Number);
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return 0;
  };

  const initialDuration = parseDurationToSeconds(video.duration);

  const isDrive = video.videoSource === 'drive' || !!(video.videoUrl && (video.videoUrl.includes('drive.google.com') || video.videoUrl.includes('docs.google.com')));
  const isVimeo = video.videoSource === 'vimeo' || !!(video.videoUrl && video.videoUrl.includes('vimeo.com'));
  const isMp4 = video.videoSource === 'mp4' || !!(video.videoUrl && (
    video.videoUrl.toLowerCase().includes('.mp4') || 
    video.videoUrl.toLowerCase().includes('.webm') || 
    video.videoUrl.toLowerCase().includes('.ogg') || 
    video.videoUrl.toLowerCase().includes('.mov') ||
    video.videoUrl.toLowerCase().includes('.m4v')
  ));
  const isYouTube = video.videoSource === 'youtube' || (!video.videoSource && !isVimeo && !isMp4 && !isDrive) || !!(video.videoUrl && (video.videoUrl.includes('youtube') || video.videoUrl.includes('youtu.be')));
  
  const youtubeId = extractYouTubeId(video.videoUrl) || extractYouTubeId(video.embedUrl);
  
  const vimeoId = (() => {
    if (!video.videoUrl) return null;
    const match = video.videoUrl.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/);
    return match ? match[1] : null;
  })();

  // Estados de controle do player e lazy loading
  const [hasStarted, setHasStarted] = useState<boolean>(autoPlay);
  const [showPoster, setShowPoster] = useState<boolean>(!autoPlay);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(autoPlay && (isYouTube || isVimeo || isDrive));
  const pendingSeekTimeRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(initialDuration);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
   const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState<boolean>(false);
  const [selectedQuality, setSelectedQuality] = useState<'auto' | '1080p' | '720p' | '480p'>('1080p'); // Inicia em 1080p por padrão para qualidade máxima impecável!
  const [showQualityMenu, setShowQualityMenu] = useState<boolean>(false);
  const [isHoveringTimeline, setIsHoveringTimeline] = useState<boolean>(false);
  const [hoverPosition, setHoverPosition] = useState<number>(0);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const [hasError, setHasError] = useState<boolean>(false);

  // Resetar estados de erro e reprodução ao trocar de vídeo
  useEffect(() => {
    setHasError(false);
    setIsPlaying(autoPlay);
    setCurrentTime(0);
    setDuration(0);
    setHasStarted(autoPlay);
    setShowPoster(!autoPlay);
    setIsIframeLoading(autoPlay && (isYouTube || isVimeo || isDrive));
  }, [video.id, video.videoUrl, autoPlay, isYouTube, isVimeo, isDrive]);

  // Formatar segundos em mm:ss
  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Enviar comando para iframe do YouTube via postMessage com origin explícita
  const sendYouTubeCommand = useCallback((func: string, args: any[] = []) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({
          event: 'command',
          func: func,
          args: args,
        }),
        'https://www.youtube-nocookie.com'
      );
    }
  }, []);

  // Controlar reprodução (Play / Pause)
  const togglePlay = useCallback(() => {
    if (isYouTube) {
      if (!hasStarted) {
        setHasStarted(true);
        setIsIframeLoading(true);
        setIsPlaying(true);
      } else {
        if (isPlaying) {
          sendYouTubeCommand('pauseVideo');
          setIsPlaying(false);
        } else {
          sendYouTubeCommand('playVideo');
          setIsPlaying(true);
        }
      }
    } else if (videoElementRef.current) {
      if (isPlaying) {
        videoElementRef.current.pause();
        setIsPlaying(false);
      } else {
        videoElementRef.current.play();
        setIsPlaying(true);
      }
    }
  }, [isYouTube, hasStarted, isPlaying, sendYouTubeCommand]);

  // Avançar / Retroceder
  const handleSeekRelative = (seconds: number) => {
    const newTime = Math.max(0, Math.min(duration || 100, currentTime + seconds));
    handleSeek(newTime);
  };

  const handleSeek = (newTime: number) => {
    setCurrentTime(newTime);
    if (isYouTube) {
      if (!hasStarted) {
        pendingSeekTimeRef.current = newTime;
        setHasStarted(true);
        setIsIframeLoading(true);
        setIsPlaying(true);
      } else {
        sendYouTubeCommand('seekTo', [newTime, true]);
      }
    } else if (videoElementRef.current) {
      videoElementRef.current.currentTime = newTime;
    }
  };

  // Mute / Volume
  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (isYouTube) {
      if (nextMuted) {
        sendYouTubeCommand('mute');
      } else {
        sendYouTubeCommand('unMute');
        sendYouTubeCommand('setVolume', [volume * 100]);
      }
    } else if (videoElementRef.current) {
      videoElementRef.current.muted = nextMuted;
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (isYouTube) {
      sendYouTubeCommand('setVolume', [newVol * 100]);
      if (newVol > 0) sendYouTubeCommand('unMute');
    } else if (videoElementRef.current) {
      videoElementRef.current.volume = newVol;
      videoElementRef.current.muted = newVol === 0;
    }
  };

  // Velocidade de reprodução
  const changeSpeed = (rate: number) => {
    setPlaybackRate(rate);
    setShowSpeedMenu(false);
    if (isYouTube) {
      sendYouTubeCommand('setPlaybackRate', [rate]);
    } else if (videoElementRef.current) {
      videoElementRef.current.playbackRate = rate;
    }
  };

  // Toque amigável para celular: primeiro toque exibe controles, segundo pausa/reproduz
  const handleVideoTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!showControls) {
      setShowControls(true);
      handleMouseMove(); // Inicia o temporizador de ocultação automática
    } else {
      togglePlay();
    }
  };

  // Fullscreen com fallbacks robustos para navegadores móveis e iOS/Safari
  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    
    const container = playerContainerRef.current as any;
    
    if (!isFullscreen) {
      if (container.requestFullscreen) {
        container.requestFullscreen().catch(() => {});
      } else if (container.webkitRequestFullscreen) {
        container.webkitRequestFullscreen();
      } else if (container.mozRequestFullScreen) {
        container.mozRequestFullScreen();
      } else if (container.msRequestFullscreen) {
        container.msRequestFullscreen();
      } else if (videoElementRef.current && (videoElementRef.current as any).webkitEnterFullscreen) {
        // Fallback nativo específico para iOS Safari em iPhones
        (videoElementRef.current as any).webkitEnterFullscreen();
      }
      setIsFullscreen(true);
    } else {
      const doc = document as any;
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      } else if (doc.mozCancelFullScreen) {
        doc.mozCancelFullScreen();
      } else if (doc.msExitFullscreen) {
        doc.msExitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  // Sincroniza o estado de fullscreen caso o usuário saia pelo botão nativo do sistema ou tecla Escape
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  // Para vídeos diretos (MP4/WebM), pré-posiciona no frame ou inicia reprodução automática
  useEffect(() => {
    const videoEl = videoElementRef.current;
    if (!videoEl) return;

    if (autoPlay) {
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch((err) => {
            console.warn('Autoplay bloqueado pelo navegador, tentando reproduzir mudo:', err);
            videoEl.muted = true;
            setIsMuted(true);
            videoEl.play().then(() => setIsPlaying(true)).catch(() => {});
          });
      }
    } else {
      const handleLoadedData = () => {
        if (videoEl.currentTime === 0) {
          try {
            videoEl.currentTime = 0.5;
          } catch {
            // ignore
          }
        }
      };

      videoEl.addEventListener('loadeddata', handleLoadedData);
      videoEl.addEventListener('loadedmetadata', handleLoadedData);

      return () => {
        videoEl.removeEventListener('loadeddata', handleLoadedData);
        videoEl.removeEventListener('loadedmetadata', handleLoadedData);
      };
    }
  }, [autoPlay, video.embedUrl, video.videoUrl]);

   // Auto-hide controls
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
        setShowSpeedMenu(false);
        setShowQualityMenu(false);
      }, 2500);
    }
  };

  // Listener para eventos do YouTube (com validação estrita de origin e fonte)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!YOUTUBE_POSTMESSAGE_ORIGINS.has(event.origin)) {
        return;
      }
      if (iframeRef.current?.contentWindow && event.source !== iframeRef.current.contentWindow) {
        return;
      }

      try {
        if (typeof event.data === 'string' && event.data.length <= 16384) {
          const data = JSON.parse(event.data);
          if (data && data.event === 'infoDelivery' && data.info && typeof data.info === 'object') {
            if (typeof data.info.currentTime === 'number' && Number.isFinite(data.info.currentTime) && data.info.currentTime >= 0) {
              setCurrentTime(data.info.currentTime);
            }
            if (typeof data.info.duration === 'number' && Number.isFinite(data.info.duration) && data.info.duration > 0) {
              setDuration(data.info.duration);
            }
            if (typeof data.info.playerState === 'number') {
              // 1 = playing, 2 = paused, 0 = ended
              setIsPlaying(data.info.playerState === 1);

              // Se o vídeo terminou (estado 0), restauramos a capa original e resetamos
              if (data.info.playerState === 0) {
                setShowPoster(true);
                setHasStarted(false);
                setIsPlaying(false);
                setCurrentTime(0);
              }
            }
          }
        }
      } catch {}
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Iniciar timer de progresso em tempo real se YouTube
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying && isYouTube) {
      interval = setInterval(() => {
        sendYouTubeCommand('getCurrentTime');
        sendYouTubeCommand('getDuration');
      }, 500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, isYouTube, sendYouTubeCommand]);

  // Teclado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'KeyM') {
        toggleMute();
      } else if (e.code === 'KeyF') {
        toggleFullscreen();
      } else if (e.code === 'ArrowLeft') {
        handleSeekRelative(-5);
      } else if (e.code === 'ArrowRight') {
        handleSeekRelative(5);
      } else if (e.code === 'Escape') {
        if (isFullscreen) {
          toggleFullscreen();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, isFullscreen]);

   // Obter parâmetros de qualidade adicionais específicos de cada plataforma
  const getQualityQueryParam = () => {
    if (isYouTube) {
      if (selectedQuality === '1080p') return '&vq=hd1080';
      if (selectedQuality === '720p') return '&vq=hd720';
      if (selectedQuality === '480p') return '&vq=large';
      return '&vq=highres'; // default
    }
    if (isVimeo) {
      if (selectedQuality === '1080p') return '&quality=1080p';
      if (selectedQuality === '720p') return '&quality=720p';
      if (selectedQuality === '480p') return '&quality=540p';
      return '';
    }
    return '';
  };

  // Helper para converter URL compartilhável do Google Drive no formato compatível com iframes (/preview)
  const getDriveEmbedUrl = (url?: string): string => {
    if (!url) return '';
    const driveId = extractDriveId(url);
    if (driveId) {
      return `https://drive.google.com/file/d/${driveId}/preview`;
    }
    return sanitizeEmbedUrl(url) || '';
  };

  // Construção de URL limpa do YouTube ou Vimeo sem controles nativos, qualidade máxima, sem logos ou menus
  const rawEmbedSourceUrl = isYouTube && youtubeId
    ? `https://www.youtube-nocookie.com/embed/${youtubeId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&fs=0&showinfo=0&disablekb=1&cc_load_policy=0&cc_lang_pref=off&hl=pt-BR&autoplay=1&origin=${typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : ''}${getQualityQueryParam()}`
    : isVimeo && vimeoId
    ? `https://player.vimeo.com/video/${vimeoId}?autoplay=1&background=1&controls=0&muted=0&responsive=1${getQualityQueryParam()}`
    : isDrive
    ? getDriveEmbedUrl(video.embedUrl || video.videoUrl)
    : video.embedUrl || video.videoUrl;

  const embedSourceUrl = sanitizeEmbedUrl(rawEmbedSourceUrl) || '';
  const safeMediaSourceUrl = sanitizeMediaSourceUrl(video.embedUrl || video.videoUrl) || '';
  const safePosterUrl = sanitizeThumbnailUrl(video.thumbnailUrl) || getFallbackCover(video.category, video.format);

  const handleQualityChange = (quality: 'auto' | '1080p' | '720p' | '480p') => {
    if (quality === selectedQuality) return;
    
    // Salva o tempo de reprodução atual para continuar de onde parou sem perdas
    pendingSeekTimeRef.current = currentTime;
    setSelectedQuality(quality);
    setIsIframeLoading(true);
    setShowQualityMenu(false);
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Função para configurar qualidade máxima e desativar legendas no player
  const enforceMaxQualityAndNoSubtitles = useCallback(() => {
    if (isYouTube) {
      sendYouTubeCommand('listening');
      sendYouTubeCommand('setPlaybackQuality', ['highres']);
      sendYouTubeCommand('setPlaybackQualityRange', ['highres', 'highres']);
      sendYouTubeCommand('setOption', ['captions', 'track', {}]);
      sendYouTubeCommand('setOption', ['cc', 'track', {}]);
      sendYouTubeCommand('unloadModule', ['captions']);
      sendYouTubeCommand('unloadModule', ['cc']);
    } else if (videoElementRef.current) {
      if (videoElementRef.current.textTracks) {
        for (let i = 0; i < videoElementRef.current.textTracks.length; i++) {
          videoElementRef.current.textTracks[i].mode = 'disabled';
        }
      }
    }
  }, [isYouTube, sendYouTubeCommand]);

  return (
    <div
      ref={playerContainerRef}
      id="custom-site-player"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`relative group/player bg-black rounded-lg overflow-hidden select-none flex items-center justify-center transition-all duration-300 ${
        isFullscreen 
          ? 'fixed inset-0 z-[9999] w-screen h-screen max-w-none max-h-none rounded-none'
          : isVertical ? 'w-full max-w-[320px] sm:max-w-[340px] aspect-[9/16] mx-auto shadow-2xl' : 'w-full aspect-video shadow-2xl'
      }`}
    >
      {/* Elemento de Vídeo Real (YouTube Iframe, Vimeo Iframe, Google Drive ou MP4) */}
      {isYouTube || isVimeo || isDrive ? (
        <div className="relative w-full h-full pointer-events-auto overflow-hidden bg-black">
          {/* Cover Poster do Vídeo - Esconde 100% o YouTube inicial e recomendados de fim */}
          {showPoster && (
            <div className="absolute inset-0 w-full h-full z-15 flex flex-col items-center justify-center bg-black transition-opacity duration-500">
              {/* Imagem de Capa do Vídeo */}
              {(video.thumbnailUrl || !useDirectFramePoster) && (
                <img
                  src={safePosterUrl}
                  alt={video.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-80 transition-transform duration-700 group-hover/player:scale-103"
                  referrerPolicy="no-referrer"
                />
              )}
              {/* Gradiente de Profundidade */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/60" />
              
              {/* Botão de Play Compacto e Elegante (Estética Melzita.App) */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setHasStarted(true);
                  setIsIframeLoading(true);
                  setIsPlaying(true);
                }}
                className="relative z-20 w-12 h-12 rounded-full bg-zinc-900/90 hover:bg-white text-white hover:text-black flex items-center justify-center border border-white/10 hover:border-white transition-all duration-300 shadow-2xl hover:scale-105 active:scale-95 group/playbtn cursor-pointer"
                disabled={isIframeLoading}
              >
                {isIframeLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-current translate-x-0.5" />
                )}
              </button>
            </div>
          )}

          {/* Iframe: Só carrega se hasStarted for true e a URL for confiável */}
          {hasStarted && embedSourceUrl ? (
            <>
              {/* Camada Transparente de Clique no Meio para Play/Pause */}
              {!isDrive && (
                <div 
                  onClick={handleVideoTap} 
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="absolute inset-0 cursor-pointer z-10"
                />
              )}
              <iframe
                ref={iframeRef}
                src={embedSourceUrl}
                title={video.title ? `Player: ${video.title}` : 'Player de vídeo'}
                referrerPolicy="strict-origin-when-cross-origin"
                className={`absolute border-0 origin-center ${
                  isYouTube 
                    ? "w-[102%] h-[116%] left-[-1%] top-[-8%] pointer-events-none" 
                    : "w-full h-full left-0 top-0 pointer-events-auto"
                }`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="eager"
                onLoad={() => {
                  setIsIframeLoading(false);
                  setShowPoster(false);
                  enforceMaxQualityAndNoSubtitles();
                  if (isYouTube) {
                    setTimeout(() => {
                      enforceMaxQualityAndNoSubtitles();
                      sendYouTubeCommand('playVideo');
                      if (pendingSeekTimeRef.current !== null) {
                        sendYouTubeCommand('seekTo', [pendingSeekTimeRef.current, true]);
                        pendingSeekTimeRef.current = null;
                      }
                    }, 200);
                  }
                }}
              />
            </>
          ) : hasStarted ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 p-6 text-center z-15">
              <VideoOff className="w-8 h-8 text-zinc-600 mb-3" />
              <p className="text-xs font-mono text-zinc-500 max-w-xs leading-relaxed">
                Fonte de vídeo inválida ou não suportada para reprodução incorporada.
              </p>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="relative w-full h-full bg-black flex items-center justify-center">
          {hasError || !safeMediaSourceUrl ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 p-6 text-center z-15">
              <VideoOff className="w-8 h-8 text-zinc-600 mb-3" />
              <p className="text-xs font-mono text-zinc-500 max-w-xs leading-relaxed">
                Fonte ou formato de vídeo próprio incompatível. Utilize links diretos MP4 ou integrações oficiais.
              </p>
            </div>
          ) : (
            <video
              ref={videoElementRef}
              src={safeMediaSourceUrl}
              poster={sanitizeThumbnailUrl(video.thumbnailUrl) || (useDirectFramePoster ? undefined : getFallbackCover(video.category, video.format))}
              preload="auto"
              autoPlay={autoPlay}
              playsInline
              controlsList="nodownload"
              disablePictureInPicture
              disableRemotePlayback
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="w-full h-full object-contain select-none"
              onError={() => {
                setHasError(true);
              }}
              onLoadedMetadata={() => {
                enforceMaxQualityAndNoSubtitles();
              }}
              onTimeUpdate={() => {
                if (videoElementRef.current) {
                  setCurrentTime(videoElementRef.current.currentTime);
                  setDuration(videoElementRef.current.duration || 0);
                }
              }}
              onPlay={() => {
                setIsPlaying(true);
                enforceMaxQualityAndNoSubtitles();
              }}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
          )}
        </div>
      )}

      {/* Camada de Play e Clique no Meio para Play/Pause (Ativa em MP4/HTML5) */}
      {!(isYouTube || isVimeo || isDrive) && !hasError && (
        <>
          <div 
            onClick={handleVideoTap} 
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className="absolute inset-0 cursor-pointer z-10"
          />
          {!isPlaying && (
            <div 
              onClick={handleVideoTap}
              className="absolute inset-0 z-12 flex items-center justify-center cursor-pointer pointer-events-auto bg-black/15 backdrop-blur-[0.5px] transition-opacity duration-300 group/centerplay"
            >
              <button
                type="button"
                className="w-13 h-13 rounded-full bg-zinc-950/80 hover:bg-white text-white hover:text-black flex items-center justify-center border border-white/20 hover:border-white transition-all duration-300 shadow-2xl hover:scale-105 active:scale-95 cursor-pointer"
                title="Reproduzir vídeo"
              >
                <Play className="w-5 h-5 fill-current translate-x-0.5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Barra de Controles Inferior Customizada do Site - Ultra Clean e Discreta */}
      {!isDrive && (
        <div
          className={`absolute bottom-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col gap-2.5 z-20 transition-opacity duration-300 ${
            showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Barra de Progresso / Timeline Customizada Interativa */}
          <div
            className="relative w-full h-2 group/timeline cursor-pointer flex items-center"
            onMouseEnter={() => setIsHoveringTimeline(true)}
            onMouseLeave={() => setIsHoveringTimeline(false)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              setHoverPosition(pos);
            }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickPos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const newTime = clickPos * (duration || 100);
              handleSeek(newTime);
            }}
          >
            {/* Fundo da barra */}
            <div className="w-full h-[2px] bg-white/20 rounded-full overflow-hidden group-hover/timeline:h-1 transition-all">
              {/* Progresso reproduzido */}
              <div
                className="h-full bg-white transition-all rounded-full"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            {/* Marcador deslizante */}
            <div
              className="absolute w-2.5 h-2.5 bg-white rounded-full shadow-md transform -translate-x-1/2 opacity-0 group-hover/timeline:opacity-100 transition-opacity"
              style={{ left: `${progressPercentage}%` }}
            />

            {/* Tooltip de tempo no hover da barra */}
            {isHoveringTimeline && duration > 0 && (
              <div
                className="absolute -top-7 px-1.5 py-0.5 rounded bg-black text-white text-[9px] font-mono tracking-wider border border-white/25 transform -translate-x-1/2 pointer-events-none"
                style={{ left: `${hoverPosition * 100}%` }}
              >
                {formatTime(hoverPosition * duration)}
              </div>
            )}
          </div>

          {/* Botões de Ação Inferiores */}
          <div className="flex items-center justify-between text-white text-xs px-0.5">
            {/* Lado Esquerdo: Play/Pause, Volume e Tempo */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={togglePlay}
                className="p-1 rounded-md hover:bg-white/10 transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
              </button>

              {/* Controle de Volume */}
              <div className="flex items-center gap-1">
                <button
                  onClick={toggleMute}
                  className="p-1 rounded-md hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Contador de Tempo */}
              <div className="text-[10px] font-mono text-white/60 tracking-wider">
                <span>{formatTime(currentTime)}</span>
                <span className="text-white/30 mx-1">/</span>
                <span className="text-white/50">
                  {duration > 0 ? formatTime(duration) : video.duration || '00:00'}
                </span>
              </div>
            </div>

             {/* Lado Direito: Qualidade e Tela Cheia */}
            <div className="flex items-center gap-1 relative">
              {/* Botão de Qualidade */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowQualityMenu(!showQualityMenu);
                }}
                className={`p-1 rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors flex items-center gap-0.5 text-[9px] font-mono tracking-wider cursor-pointer ${
                  showQualityMenu ? 'bg-white/15 text-white' : ''
                }`}
                title="Ajustar Qualidade"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="uppercase">{selectedQuality === 'auto' ? 'Auto' : selectedQuality}</span>
              </button>

              {/* Menu de Qualidade Dropdown */}
              {showQualityMenu && (
                <div 
                  className="absolute bottom-8 right-0 min-w-[110px] rounded-lg border border-white/10 bg-black/95 p-1 flex flex-col gap-0.5 shadow-2xl z-50 animate-fade-in"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-2 py-1 text-[8px] font-mono uppercase text-white/40 tracking-wider border-b border-white/5 mb-1 text-center">
                    Qualidade
                  </div>
                  {(isYouTube || isVimeo) ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleQualityChange('1080p')}
                        className={`w-full text-left px-2 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                          selectedQuality === '1080p'
                            ? 'bg-white text-black font-bold'
                            : 'text-white/80 hover:bg-white/10'
                        }`}
                      >
                        1080p HD
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQualityChange('720p')}
                        className={`w-full text-left px-2 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                          selectedQuality === '720p'
                            ? 'bg-white text-black font-bold'
                            : 'text-white/80 hover:bg-white/10'
                        }`}
                      >
                        720p HD
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQualityChange('480p')}
                        className={`w-full text-left px-2 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                          selectedQuality === '480p'
                            ? 'bg-white text-black font-bold'
                            : 'text-white/80 hover:bg-white/10'
                        }`}
                      >
                        480p
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQualityChange('auto')}
                        className={`w-full text-left px-2 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                          selectedQuality === 'auto'
                            ? 'bg-white text-black font-bold'
                            : 'text-white/80 hover:bg-white/10'
                        }`}
                      >
                        Auto
                      </button>
                    </>
                  ) : (
                    <div className="px-2 py-1 text-[9px] font-mono text-white/60 text-center">
                      Original (MP4)
                    </div>
                  )}
                </div>
              )}

              {/* Botão de Tela Cheia */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1 rounded-md hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
