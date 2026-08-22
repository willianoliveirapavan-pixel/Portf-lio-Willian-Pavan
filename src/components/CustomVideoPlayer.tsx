import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  RotateCcw, 
  RotateCw,
  Sparkles,
  Smartphone,
  Monitor,
  Check
} from 'lucide-react';
import { VideoProject, ThemeMode } from '../types';
import { extractYouTubeId, getFallbackCover } from '../utils/videoUtils';

interface CustomVideoPlayerProps {
  video: VideoProject;
  theme: ThemeMode;
  autoPlay?: boolean;
}

export const CustomVideoPlayer: React.FC<CustomVideoPlayerProps> = ({
  video,
  theme,
  autoPlay = true,
}) => {
  const isVertical = video.format === 'vertical';
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState<boolean>(false);
  const [isHoveringTimeline, setIsHoveringTimeline] = useState<boolean>(false);
  const [hoverPosition, setHoverPosition] = useState<number>(0);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isYouTube = video.videoSource === 'youtube' || !video.videoSource || video.videoUrl.includes('youtube') || video.videoUrl.includes('youtu.be');
  const youtubeId = extractYouTubeId(video.videoUrl) || extractYouTubeId(video.embedUrl);

  // Formatar segundos em mm:ss
  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Enviar comando para iframe do YouTube via postMessage
  const sendYouTubeCommand = useCallback((func: string, args: any[] = []) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({
          event: 'command',
          func: func,
          args: args,
        }),
        '*'
      );
    }
  }, []);

  // Controlar reprodução (Play / Pause)
  const togglePlay = useCallback(() => {
    if (isYouTube) {
      if (isPlaying) {
        sendYouTubeCommand('pauseVideo');
        setIsPlaying(false);
      } else {
        sendYouTubeCommand('playVideo');
        setIsPlaying(true);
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
  }, [isYouTube, isPlaying, sendYouTubeCommand]);

  // Avançar / Retroceder
  const handleSeekRelative = (seconds: number) => {
    const newTime = Math.max(0, Math.min(duration || 100, currentTime + seconds));
    handleSeek(newTime);
  };

  const handleSeek = (newTime: number) => {
    setCurrentTime(newTime);
    if (isYouTube) {
      sendYouTubeCommand('seekTo', [newTime, true]);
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

  // Fullscreen
  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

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
      }, 2500);
    }
  };

  // Listener para eventos do YouTube
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        if (typeof event.data === 'string') {
          const data = JSON.parse(event.data);
          if (data.event === 'infoDelivery' && data.info) {
            if (typeof data.info.currentTime === 'number') {
              setCurrentTime(data.info.currentTime);
            }
            if (typeof data.info.duration === 'number' && data.info.duration > 0) {
              setDuration(data.info.duration);
            }
            if (typeof data.info.playerState === 'number') {
              // 1 = playing, 2 = paused, 0 = ended
              setIsPlaying(data.info.playerState === 1);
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
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay]);

  // Construção de URL limpa do YouTube sem controles nativos, qualidade máxima e sem legendas
  const embedSourceUrl = youtubeId
    ? `https://www.youtube-nocookie.com/embed/${youtubeId}?enablejsapi=1&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&fs=0&showinfo=0&disablekb=1&cc_load_policy=0&cc_lang_pref=off&hl=pt-BR&vq=highres&autoplay=${autoPlay ? 1 : 0}&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`
    : video.embedUrl || video.videoUrl;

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
      className={`relative group/player bg-black rounded-lg overflow-hidden select-none flex items-center justify-center ${
        isVertical ? 'max-w-[340px] aspect-[9/16] mx-auto shadow-2xl' : 'w-full aspect-video shadow-2xl'
      }`}
    >
      {/* Elemento de Vídeo Real (YouTube Iframe ou MP4) */}
      {isYouTube ? (
        <div className="w-full h-full pointer-events-auto">
          <iframe
            ref={iframeRef}
            src={embedSourceUrl}
            title={video.title}
            className="w-full h-full border-0 pointer-events-auto"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            onLoad={() => {
              enforceMaxQualityAndNoSubtitles();
              setTimeout(enforceMaxQualityAndNoSubtitles, 500);
            }}
          />
        </div>
      ) : (
        <video
          ref={videoElementRef}
          src={video.embedUrl || video.videoUrl}
          poster={video.thumbnailUrl || getFallbackCover(video.category, video.format)}
          autoPlay={autoPlay}
          playsInline
          className="w-full h-full object-contain"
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

      {/* Camada Transparente de Clique no Meio para Play/Pause */}
      <div 
        onClick={togglePlay} 
        className="absolute inset-0 cursor-pointer z-10"
        title="Clique para reproduzir / pausar"
      />

      {/* Barra Superior Branded (Willian Pavan Studio Player) */}
      <div
        className={`absolute top-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between z-20 pointer-events-none transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="w-5 h-5 rounded bg-white/15 backdrop-blur-md flex items-center justify-center text-white border border-white/20">
            <Sparkles className="w-3 h-3 text-white fill-white" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-white/90 font-bold block leading-none">
              Willian Pavan • Player Oficial
            </span>
            <span className="text-[9px] font-mono text-white/50 block truncate max-w-[200px] sm:max-w-xs mt-0.5">
              {video.title}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider bg-white/10 text-white/90 border border-white/15 backdrop-blur-md">
            {isVertical ? (
              <>
                <Smartphone className="w-2.5 h-2.5" />
                <span>9:16 Reel</span>
              </>
            ) : (
              <>
                <Monitor className="w-2.5 h-2.5" />
                <span>16:9 4K</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Barra de Controles Inferior Customizada do Site */}
      <div
        className={`absolute bottom-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/80 to-transparent flex flex-col gap-2 z-20 transition-opacity duration-300 ${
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
          <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden group-hover/timeline:h-1.5 transition-all">
            {/* Progresso reproduzido */}
            <div
              className="h-full bg-white transition-all rounded-full"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          {/* Marcador deslizante */}
          <div
            className="absolute w-3 h-3 bg-white rounded-full shadow-md transform -translate-x-1/2 opacity-0 group-hover/timeline:opacity-100 transition-opacity"
            style={{ left: `${progressPercentage}%` }}
          />

          {/* Tooltip de tempo no hover da barra */}
          {isHoveringTimeline && duration > 0 && (
            <div
              className="absolute -top-7 px-1.5 py-0.5 rounded bg-black text-white text-[9px] font-mono tracking-wider border border-white/20 transform -translate-x-1/2 pointer-events-none"
              style={{ left: `${hoverPosition * 100}%` }}
            >
              {formatTime(hoverPosition * duration)}
            </div>
          )}
        </div>

        {/* Botões de Ação Inferiores */}
        <div className="flex items-center justify-between text-white text-xs">
          {/* Lado Esquerdo: Play/Pause, Rewind, Forward, Volume e Tempo */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={togglePlay}
              className="p-1.5 rounded-md hover:bg-white/15 transition-colors"
              title={isPlaying ? 'Pausar (Espaço)' : 'Reproduzir (Espaço)'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </button>

            {/* Retroceder 10s */}
            <button
              onClick={() => handleSeekRelative(-10)}
              className="p-1 rounded hover:bg-white/15 text-white/70 hover:text-white transition-colors"
              title="Voltar 10s"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Avançar 10s */}
            <button
              onClick={() => handleSeekRelative(10)}
              className="p-1 rounded hover:bg-white/15 text-white/70 hover:text-white transition-colors"
              title="Avançar 10s"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            {/* Controle de Volume */}
            <div className="flex items-center gap-1.5 group/vol">
              <button
                onClick={toggleMute}
                className="p-1 rounded hover:bg-white/15 text-white/80 hover:text-white transition-colors"
                title={isMuted ? 'Desmutar (M)' : 'Mutar (M)'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-12 sm:w-16 h-1 bg-white/30 accent-white rounded cursor-pointer hidden sm:inline-block"
              />
            </div>

            {/* Contador de Tempo */}
            <div className="text-[10px] font-mono text-white/80 tracking-wider pl-1">
              <span>{formatTime(currentTime)}</span>
              <span className="text-white/40 mx-1">/</span>
              <span className="text-white/60">
                {duration > 0 ? formatTime(duration) : video.duration || '00:00'}
              </span>
            </div>
          </div>

          {/* Lado Direito: Velocidade, Selo de Resolução e Tela Cheia */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Seletor de Velocidade */}
            <div className="relative">
              <button
                onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                className="px-2 py-0.5 rounded text-[10px] font-mono border border-white/20 hover:bg-white/15 text-white/90 transition-colors"
                title="Velocidade de Reprodução"
              >
                {playbackRate}x
              </button>

              {showSpeedMenu && (
                <div className="absolute bottom-full right-0 mb-2 py-1 bg-zinc-900/95 border border-white/20 rounded-md shadow-xl backdrop-blur-md z-30 min-w-[70px]">
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                    <button
                      key={rate}
                      onClick={() => changeSpeed(rate)}
                      className={`w-full text-left px-2.5 py-1 text-[10px] font-mono flex items-center justify-between hover:bg-white/10 ${
                        playbackRate === rate ? 'text-white font-bold bg-white/15' : 'text-white/70'
                      }`}
                    >
                      <span>{rate}x</span>
                      {playbackRate === rate && <Check className="w-2.5 h-2.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Badge de Qualidade Máxima e Sem Legendas */}
            <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/10 border border-white/15 text-white/90">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Qualidade Máx (1080p/4K)</span>
            </span>

            {/* Botão de Tela Cheia */}
            <button
              onClick={toggleFullscreen}
              className="p-1 rounded hover:bg-white/15 text-white/80 hover:text-white transition-colors"
              title="Tela cheia (F)"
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
    </div>
  );
};
