import React, { useState, useRef } from 'react';
import { 
  X, 
  Plus, 
  Film, 
  Calendar, 
  Smartphone, 
  Monitor, 
  Sparkles,
  Link as LinkIcon,
  Loader2,
  CheckCircle2,
  FolderTree,
  Camera,
  Image as ImageIcon,
  Upload,
  FileVideo,
  AlertCircle,
  ShieldCheck,
  Database,
  Clock
} from 'lucide-react';
import { VideoProject, VideoFormat, ThemeMode } from '../types';
import { formatDateStrict } from '../utils/dateUtils';
import { 
  parseVideoUrl, 
  getFallbackCover, 
  captureVideoFrame, 
  getGuaranteedThumbnail,
  extractYouTubeId,
  fetchFullVideoMetadata,
  fetchExactVideoDuration,
  formatSecondsToDuration
} from '../utils/videoUtils';

interface AddVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddVideo: (video: VideoProject) => Promise<void> | void;
  existingCategories: string[];
  existingVideos?: VideoProject[];
  theme: ThemeMode;
}

export const SUBCATEGORY_SUGGESTIONS: Record<string, string[]> = {
  'Gameplays': ['Roblox', 'Fortnite', 'Minecraft', 'GTA V / RP', 'Valorant', 'League of Legends', 'Call of Duty / Warzone', 'Counter-Strike 2', 'Free Fire', 'Soulslike / RPG'],
  'Vlogs': ['Viagem', 'Daily Vlog', 'Lifestyle', 'Tech & Setup', 'Podcast / Mesa Cast', 'Automotivo', 'Bastidores'],
  'Vídeos Verticais': ['Reels / Shorts', 'Cortes de Podcast', 'Games Verticais', 'Fitness & Saúde', 'Infoproduto / Vendas', 'Humor & Trends'],
  'Comerciais': ['Produto / E-commerce', 'Institucional & Marca', 'Depoimento & Case', 'Anúncios Pagos (Meta/Google)', 'Eventos & Aftermovie'],
  'Motion & VFX': ['Intro & Vinheta', 'Animação 2D / 3D', 'Efeitos Visuais (VFX)', 'Tipografia Cinética', 'Pack de Transições & Overlays'],
};

export const AddVideoModal: React.FC<AddVideoModalProps> = ({
  isOpen,
  onClose,
  onAddVideo,
  existingCategories,
  existingVideos = [],
  theme,
}) => {
  const [sourceMode, setSourceMode] = useState<'url' | 'upload'>('url');
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadSizeWarning, setUploadSizeWarning] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Gameplays');
  const [customCategory, setCustomCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [format, setFormat] = useState<VideoFormat>('horizontal');
  const [date, setDate] = useState(() => {
    const today = new Date();
    return formatDateStrict(today);
  });
  const [clientName, setClientName] = useState(() => {
    return localStorage.getItem('melzita_last_client_name') || '';
  });
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [proofUrl, setProofUrl] = useState(''); // Comprovação de autoria (projeto drive/link)
  const [proofFormat, setProofFormat] = useState<VideoFormat>('horizontal'); // Formato da comprovação (projeto)
  const [toolsInput, setToolsInput] = useState('Premiere Pro, After Effects');
  const [tagsInput, setTagsInput] = useState('Retenção, Sound Design, Color Grading');
  const [customThumbnail, setCustomThumbnail] = useState('');
  const [isCapturingThumb, setIsCapturingThumb] = useState(false);
  const [isDetectingDuration, setIsDetectingDuration] = useState(false);
  const [durationDetectedSuccess, setDurationDetectedSuccess] = useState(false);
  const [captureStatus, setCaptureStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const autoFetchMetadata = async (url: string) => {
    if (!url) return;
    const cleanUrl = url.trim();
    if (!cleanUrl) return;

    try {
      setIsCapturingThumb(true);
      setIsDetectingDuration(true);
      setDurationDetectedSuccess(false);
      setCaptureStatus('Obtendo metadados e duração exata do vídeo original...');

      const meta = await fetchFullVideoMetadata(cleanUrl);

      if (meta.title && !title) {
        setTitle(meta.title);
      }
      if (meta.author && !clientName) {
        setClientName(meta.author);
        localStorage.setItem('melzita_last_client_name', meta.author);
      }
      if (meta.thumbnailUrl && !customThumbnail) {
        setCustomThumbnail(meta.thumbnailUrl);
      }
      if (meta.detectedFormat) {
        setFormat(meta.detectedFormat);
        if (meta.detectedFormat === 'vertical' && category === 'Gameplays') {
          setCategory('Vídeos Verticais');
        }
      }
      if (meta.duration) {
        setDuration(meta.duration);
        setDurationDetectedSuccess(true);
        setCaptureStatus(`Duração original detectada: ${meta.duration}`);
      } else {
        setCaptureStatus('Informações preenchidas automaticamente!');
      }
    } catch (e) {
      console.error('Metadata auto-fetch error:', e);
      setCaptureStatus('Erro ao carregar dados automáticos do vídeo.');
    } finally {
      setIsCapturingThumb(false);
      setIsDetectingDuration(false);
      setTimeout(() => setCaptureStatus(null), 4000);
    }
  };

  const handleDetectDuration = async () => {
    if (!videoUrl.trim()) return;
    setIsDetectingDuration(true);
    setCaptureStatus('Detectando duração original do vídeo...');
    try {
      const dur = await fetchExactVideoDuration(videoUrl.trim());
      if (dur) {
        setDuration(dur);
        setDurationDetectedSuccess(true);
        setCaptureStatus(`Duração original encontrada: ${dur}`);
      } else {
        setCaptureStatus('Não foi possível identificar a duração automaticamente.');
      }
    } catch (e) {
      setCaptureStatus('Erro ao detectar duração.');
    } finally {
      setIsDetectingDuration(false);
      setTimeout(() => setCaptureStatus(null), 3500);
    }
  };

  const handleUrlChange = (url: string) => {
    setVideoUrl(url);
    const parsed = parseVideoUrl(url);
    if (parsed.detectedFormat) {
      setFormat(parsed.detectedFormat);
      if (parsed.detectedFormat === 'vertical' && category === 'Gameplays') {
        setCategory('Vídeos Verticais');
      }
    }
    if (parsed.thumbnailUrl && !customThumbnail) {
      setCustomThumbnail(parsed.thumbnailUrl);
    }

    // Auto-fetch if valid YouTube or Vimeo URL
    const isYt = url.includes('youtube.com') || url.includes('youtu.be') || url.includes('shorts');
    const isVim = url.includes('vimeo.com');
    if (isYt || isVim) {
      const ytId = extractYouTubeId(url);
      const vimMatch = url.match(/(?:vimeo\.com\/(?:video\/)?)([0-9]+)/i);
      if (ytId || vimMatch) {
        autoFetchMetadata(url);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Verificar tamanho: se for muito grande, dar aviso
    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > 150) {
      setUploadSizeWarning(`Arquivo grande (${sizeInMB.toFixed(1)}MB). Vídeos até 50MB carregam com maior fluidez.`);
    } else {
      setUploadSizeWarning(null);
    }

    setUploadedFile(file);
    setUploadedFileName(file.name);

    // Gerar URL de blob local para prévia e reprodução
    const blobUrl = URL.createObjectURL(file);
    setVideoUrl(blobUrl);

    // Se o título estiver vazio, sugerir nome do arquivo limpo
    if (!title.trim()) {
      const cleanFileName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(cleanFileName);
    }

    // Auto-detectar dimensões e proporção (9:16 ou 16:9) e capturar thumb
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = blobUrl;
    tempVideo.onloadedmetadata = () => {
      // Duração aproximada
      const totalSecs = Math.floor(tempVideo.duration);
      if (totalSecs > 0) {
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        setDuration(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      }

      // Proporção
      if (tempVideo.videoHeight > tempVideo.videoWidth) {
        setFormat('vertical');
        if (category === 'Gameplays') {
          setCategory('Vídeos Verticais');
        }
      } else {
        setFormat('horizontal');
      }

      // Capturar frame para thumbnail
      setTimeout(() => {
        captureVideoFrame(blobUrl, 0.5)
          .then((thumb) => {
            if (thumb) setCustomThumbnail(thumb);
          })
          .catch(() => {});
      }, 300);
    };
  };

  const handleCaptureFrame = async () => {
    if (!videoUrl.trim()) return;
    setIsCapturingThumb(true);
    setCaptureStatus('Extraindo capa do próprio vídeo...');
    try {
      const frame = await captureVideoFrame(videoUrl.trim(), 1.5);
      if (frame) {
        setCustomThumbnail(frame);
        setCaptureStatus('Capa extraída com sucesso!');
      }
    } catch (err) {
      const parsed = parseVideoUrl(videoUrl.trim(), format, category);
      setCustomThumbnail(parsed.thumbnailUrl || getFallbackCover(category, format));
      setCaptureStatus('Capa automática aplicada.');
    } finally {
      setIsCapturingThumb(false);
      setTimeout(() => setCaptureStatus(null), 3000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    setIsSubmitting(true);

    const parsed = parseVideoUrl(videoUrl, format);
    const finalCategory = category === 'outra' && customCategory.trim() ? customCategory.trim() : category;

    const tools = toolsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    // Garantir estritamente formato dd-mm-aaaa
    const formattedDate = formatDateStrict(date);

    const finalSource = uploadedFile ? 'mp4' : parsed.source;
    const finalVideoUrl = videoUrl.trim() || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    const finalEmbedUrl = uploadedFile ? videoUrl.trim() : (parsed.embedUrl || videoUrl.trim());

    const newVideo: VideoProject = {
      id: `vid-${Date.now()}`,
      title: title.trim(),
      date: formattedDate,
      category: finalCategory,
      subcategory: subcategory.trim() || undefined,
      format,
      videoSource: finalSource,
      videoUrl: finalVideoUrl,
      embedUrl: finalEmbedUrl,
      thumbnailUrl: customThumbnail.trim() || parsed.thumbnailUrl || getFallbackCover(finalCategory, format),
      duration: duration.trim() || (format === 'vertical' ? '00:45' : '05:30'),
      clientName: clientName.trim() || '',
      description: description.trim() || '',
      proofUrl: proofUrl.trim() || undefined,
      proofFormat: proofUrl.trim() ? proofFormat : undefined,
      tools: tools.length > 0 ? tools : ['Premiere Pro', 'After Effects'],
      tags: tags.length > 0 ? tags : ['Edição Dinâmica', 'Sound Design'],
      createdAt: new Date().toISOString(),
      createdAtMs: Date.now(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await onAddVideo(newVideo);
      if (clientName.trim()) {
        localStorage.setItem('melzita_last_client_name', clientName.trim());
      }
      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        setIsSubmitting(false);
        onClose();
        // Reset form
        setVideoUrl('');
        setUploadedFile(null);
        setUploadedFileName('');
        setTitle('');
        setSubcategory('');
        setDescription('');
        setProofUrl('');
        setClientName(localStorage.getItem('melzita_last_client_name') || '');
        setCustomThumbnail('');
      }, 500);
    } catch (error) {
      console.error('Erro ao adicionar vídeo:', error);
      setIsSubmitting(false);
      onClose();
    }
  };

  const standardCategories = Array.from(
    new Set(['Gameplays', 'Vlogs', 'Vídeos Verticais', 'Comerciais', 'Motion & VFX', ...existingCategories.filter((c) => c !== 'Todos')])
  );

  const uniqueClients = Array.from(
    new Set((existingVideos || []).map((v) => v.clientName).filter(Boolean))
  );

  const activeSuggestions = SUBCATEGORY_SUGGESTIONS[category] || [];

  return (
    <div
      id="add-video-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={isSubmitting ? undefined : onClose}
    >
      <div
        className={`relative w-full max-w-xl border rounded-3xl shadow-2xl overflow-hidden my-6 transition-colors ${
          isDark
            ? 'bg-[#0a0a0a] border-white/10 text-white'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador Visual de Carregamento e Skeleton durante Processamento */}
        {isSubmitting && (
          <div 
            id="add-video-loading-overlay"
            className={`absolute inset-0 z-40 flex flex-col items-center justify-center p-6 backdrop-blur-md transition-all duration-300 ${
              isDark ? 'bg-[#0a0a0a]/90 text-white' : 'bg-white/95 text-zinc-900'
            }`}
          >
            <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl flex flex-col items-center text-center space-y-4 ${
              isDark ? 'bg-zinc-950/95 border-white/15' : 'bg-white border-zinc-200'
            }`}>
              {/* Spinner animado */}
              <div className="relative flex items-center justify-center">
                <div className="w-14 h-14 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
                <Loader2 className="w-6 h-6 absolute text-emerald-500 animate-spin" />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <h3 className="font-mono font-bold text-xs uppercase tracking-wider">
                    Carregando...
                  </h3>
                </div>
                <p className={`text-[11px] font-mono ${isDark ? 'text-white/60' : 'text-zinc-500'}`}>
                  Publicando novo vídeo com segurança...
                </p>
              </div>

              {/* Skeleton visual progressivo simulando o card e campos atualizados */}
              <div className={`w-full p-3.5 rounded-2xl border space-y-2.5 ${
                isDark ? 'bg-white/[0.02] border-white/10' : 'bg-zinc-50 border-zinc-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-9 rounded-lg animate-pulse shrink-0 ${
                    isDark ? 'bg-white/10' : 'bg-zinc-300'
                  }`} />
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className={`h-2.5 rounded-full w-4/5 animate-pulse ${
                      isDark ? 'bg-white/15' : 'bg-zinc-300'
                    }`} />
                    <div className={`h-2 rounded-full w-1/2 animate-pulse ${
                      isDark ? 'bg-white/10' : 'bg-zinc-200'
                    }`} />
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className={`h-2 rounded-full animate-pulse ${isDark ? 'bg-white/10' : 'bg-zinc-200'}`} />
                  <div className={`h-2 rounded-full animate-pulse ${isDark ? 'bg-white/10' : 'bg-zinc-200'}`} />
                  <div className={`h-2 rounded-full animate-pulse ${isDark ? 'bg-white/10' : 'bg-zinc-200'}`} />
                </div>
              </div>

              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[10px] font-mono border ${
                isDark 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Registrando metadados e adicionando ao portfólio...</span>
              </div>
            </div>
          </div>
        )}

        {/* Feedback visual de Sucesso após confirmação */}
        {successMsg && !isSubmitting && (
          <div 
            id="add-video-success-overlay"
            className={`absolute inset-0 z-40 flex flex-col items-center justify-center p-6 backdrop-blur-md transition-all duration-300 ${
              isDark ? 'bg-[#0a0a0a]/90 text-white' : 'bg-white/95 text-zinc-900'
            }`}
          >
            <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl flex flex-col items-center text-center space-y-3 ${
              isDark ? 'bg-zinc-950/95 border-emerald-500/30' : 'bg-white border-emerald-200'
            }`}>
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-emerald-500">
                  Vídeo Publicado com Sucesso!
                </h3>
                <p className={`text-[11px] font-mono ${isDark ? 'text-white/60' : 'text-zinc-500'}`}>
                  O projeto foi gravado e já está visível no topo do portfólio.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'bg-[#050505] border-white/10' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Plus
              className={`w-4 h-4 ${isDark ? 'text-white' : 'text-zinc-900'}`}
            />
            <h3
              className={`text-sm font-bold uppercase tracking-wider font-display ${
                isDark ? 'text-white' : 'text-zinc-900'
              }`}
            >
              Adicionar Novo Vídeo ao Portfólio
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className={`p-2 rounded-full transition-all disabled:opacity-30 ${
              isDark
                ? 'bg-white/5 text-white/50 hover:text-white hover:bg-white/10'
                : 'bg-zinc-100 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
          {/* Seletor de Origem: Link Online ou Upload de Arquivo Direto */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                className={`font-mono uppercase tracking-wider text-[11px] font-medium flex items-center gap-1.5 ${
                  isDark ? 'text-white/80' : 'text-zinc-700'
                }`}
              >
                <Film className={`w-3.5 h-3.5 ${isDark ? 'text-white/70' : 'text-zinc-500'}`} />
                <span>Origem do Vídeo</span>
              </label>
              <div className="flex items-center p-0.5 rounded-full border text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setSourceMode('url')}
                  className={`px-3 py-1 rounded-full transition-all flex items-center gap-1 ${
                    sourceMode === 'url'
                      ? isDark
                        ? 'bg-white text-black font-bold shadow-xs'
                        : 'bg-zinc-900 text-white font-bold shadow-xs'
                      : isDark
                      ? 'text-white/60 hover:text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <LinkIcon className="w-3 h-3" />
                  <span>Link (YouTube/Shorts)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('upload')}
                  className={`px-3 py-1 rounded-full transition-all flex items-center gap-1 ${
                    sourceMode === 'upload'
                      ? isDark
                        ? 'bg-white text-black font-bold shadow-xs'
                        : 'bg-zinc-900 text-white font-bold shadow-xs'
                      : isDark
                      ? 'text-white/60 hover:text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload de Arquivo</span>
                </button>
              </div>
            </div>

            {sourceMode === 'url' ? (
              <div className="relative flex items-center">
                <input
                  id="input-video-url"
                  type="text"
                  required={sourceMode === 'url'}
                  placeholder="Ex: https://www.youtube.com/watch?v=... ou youtube.com/shorts/..."
                  value={videoUrl || ''}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  className={`w-full px-4 py-2.5 pr-10 border rounded-xl font-mono transition-colors focus:outline-none ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                      : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
                  }`}
                />
                {isCapturingThumb && (
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
                    <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
                  </div>
                )}
              </div>
            ) : (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/mkv,video/mov"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="video-file-upload-input"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                    uploadedFile
                      ? isDark
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-emerald-500/50 bg-emerald-50'
                      : isDark
                      ? 'border-white/20 hover:border-white/40 bg-white/[0.02] hover:bg-white/[0.04]'
                      : 'border-zinc-300 hover:border-zinc-400 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  {uploadedFile ? (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <FileVideo className="w-4 h-4" />
                      </div>
                      <p className="font-mono font-bold text-emerald-500 text-xs">
                        ✓ {uploadedFileName}
                      </p>
                      <p className={`text-[10px] font-mono ${isDark ? 'text-white/50' : 'text-zinc-500'}`}>
                        {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB • Clique para trocar de arquivo
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isDark ? 'bg-white/10 text-white/80' : 'bg-zinc-200 text-zinc-700'
                      }`}>
                        <Upload className="w-4 h-4" />
                      </div>
                      <p className="font-mono font-medium text-xs">
                        Selecione seu arquivo de vídeo (MP4, MOV, WebM)
                      </p>
                      <p className={`text-[10px] font-mono ${isDark ? 'text-white/40' : 'text-zinc-400'}`}>
                        Ideal para Reels, Shorts, TikToks e vídeos do seu computador
                      </p>
                    </div>
                  )}
                </div>

                {uploadSizeWarning && (
                  <p className="mt-1.5 text-[10px] font-mono text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {uploadSizeWarning}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Formato do Vídeo (Horizontal 16:9 ou Vertical 9:16) */}
          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Proporção / Formato do Vídeo
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormat('horizontal')}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-full border text-xs font-mono uppercase tracking-wider font-medium transition-all ${
                  format === 'horizontal'
                    ? isDark
                      ? 'bg-white text-black border-white shadow-xs font-bold'
                      : 'bg-zinc-900 text-white border-zinc-900 shadow-xs font-bold'
                    : isDark
                    ? 'bg-white/5 text-white/60 border-white/10 hover:border-white/20 hover:text-white'
                    : 'bg-zinc-50 text-zinc-600 border-zinc-300 hover:border-zinc-400 hover:text-zinc-900 shadow-2xs'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>Horizontal (16:9)</span>
              </button>

              <button
                type="button"
                onClick={() => setFormat('vertical')}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-full border text-xs font-mono uppercase tracking-wider font-medium transition-all ${
                  format === 'vertical'
                    ? isDark
                      ? 'bg-white text-black border-white shadow-xs font-bold'
                      : 'bg-zinc-900 text-white border-zinc-900 shadow-xs font-bold'
                    : isDark
                    ? 'bg-white/5 text-white/60 border-white/10 hover:border-white/20 hover:text-white'
                    : 'bg-zinc-50 text-zinc-600 border-zinc-300 hover:border-zinc-400 hover:text-zinc-900 shadow-2xs'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Vertical (9:16)</span>
              </button>
            </div>
          </div>

          {/* Título */}
          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Título do Vídeo *
            </label>
            <input
              id="input-video-title"
              type="text"
              required
              placeholder="Ex: Gameplay Roblox Blox Fruits — Edição Dinâmica e Sound Design"
              value={title || ''}
              onChange={(e) => setTitle(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl transition-colors focus:outline-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Categoria e Subcategoria */}
          <div
            className={`space-y-3 p-4 rounded-2xl border ${
              isDark
                ? 'bg-white/[0.02] border-white/10'
                : 'bg-zinc-50 border-zinc-200'
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Categoria Principal */}
              <div>
                <label
                  className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 flex items-center gap-1.5 ${
                    isDark ? 'text-white/80' : 'text-zinc-700'
                  }`}
                >
                  <Film
                     className={`w-3.5 h-3.5 ${isDark ? 'text-white/70' : 'text-zinc-500'}`}
                  />
                  <span>Categoria Principal</span>
                </label>
                <select
                  id="select-video-category"
                  value={category || ''}
                  onChange={(e) => {
                    setCategory(e.target.value);
                  }}
                  className={`w-full px-3.5 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                    isDark
                      ? 'bg-zinc-900 border-white/10 text-white focus:border-white/40'
                      : 'bg-white border-zinc-300 text-zinc-900 focus:border-zinc-700'
                  }`}
                >
                  {standardCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="outra">+ Nova Categoria...</option>
                </select>

                {category === 'outra' && (
                  <input
                    type="text"
                    placeholder="Digite a nova categoria"
                    value={customCategory || ''}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className={`mt-2 w-full px-3.5 py-2 border rounded-xl text-xs font-mono ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-white'
                        : 'bg-white border-zinc-300 text-zinc-900'
                    }`}
                  />
                )}
              </div>

              {/* Subcategoria */}
              <div>
                <label
                  className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 flex items-center justify-between ${
                    isDark ? 'text-white/80' : 'text-zinc-700'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <FolderTree
                      className={`w-3.5 h-3.5 ${isDark ? 'text-white/70' : 'text-zinc-500'}`}
                    />
                    <span>Subcategoria</span>
                  </span>
                  <span
                    className={`text-[10px] font-mono ${
                      isDark ? 'text-white/40' : 'text-zinc-400'
                    }`}
                  >
                    (Opcional)
                  </span>
                </label>
                <input
                  id="input-video-subcategory"
                  type="text"
                  placeholder={
                    category === 'Gameplays'
                      ? 'Ex: Roblox, Fortnite, Minecraft, GTA V...'
                      : category === 'Vlogs'
                      ? 'Ex: Viagem, Lifestyle, Tech...'
                      : 'Ex: Roblox, Viagem, Institucional...'
                  }
                  value={subcategory || ''}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                      : 'bg-white border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
                  }`}
                />
              </div>
            </div>

            {/* Sugestões rápidas de Subcategoria ao clicar */}
            {activeSuggestions.length > 0 && (
              <div className="pt-2">
                <p
                  className={`text-[10px] font-mono uppercase tracking-wider mb-1.5 flex items-center gap-1 ${
                    isDark ? 'text-white/40' : 'text-zinc-500'
                  }`}
                >
                  <Sparkles
                    className={`w-3 h-3 ${isDark ? 'text-white/50' : 'text-zinc-500'}`}
                  />
                  <span>Sugestões rápidas para {category}:</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeSuggestions.map((sug) => {
                    const isSelected = subcategory.toLowerCase() === sug.toLowerCase();
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setSubcategory(isSelected ? '' : sug)}
                        className={`px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-all border ${
                          isSelected
                            ? isDark
                              ? 'bg-white text-black border-white font-bold shadow-xs'
                              : 'bg-zinc-900 text-white border-zinc-900 font-bold shadow-xs'
                            : isDark
                            ? 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10 hover:text-white hover:border-white/20'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900 shadow-2xs'
                        }`}
                      >
                        {sug}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Data no formato dd-mm-aaaa e Thumbnail */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Data no formato dd-mm-aaaa */}
            <div>
              <label
                className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 flex items-center justify-between ${
                  isDark ? 'text-white/80' : 'text-zinc-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Calendar
                    className={`w-3.5 h-3.5 ${isDark ? 'text-white/70' : 'text-zinc-500'}`}
                  />
                  Data de Publicação
                </span>
                <span
                  className={`text-[10px] font-mono ${
                    isDark ? 'text-white/50' : 'text-zinc-400'
                  }`}
                >
                  (dd-mm-aaaa)
                </span>
              </label>
              <input
                id="input-video-date"
                type="text"
                required
                placeholder="Ex: 15-03-2024"
                value={date || ''}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 focus:border-zinc-700'
                }`}
              />
            </div>

            {/* Thumbnail Personalizada ou Capturada do Vídeo */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  className={`block font-mono uppercase tracking-wider text-[11px] font-medium ${
                    isDark ? 'text-white/80' : 'text-zinc-700'
                  }`}
                >
                  Capa do Vídeo (Thumbnail)
                </label>
                {videoUrl && (
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    disabled={isCapturingThumb}
                    className={`inline-flex items-center gap-1 text-[10px] font-mono font-medium underline transition-opacity ${
                      isCapturingThumb ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80 text-emerald-500'
                    }`}
                  >
                    <Camera className="w-3 h-3" />
                    <span>{isCapturingThumb ? 'Extraindo...' : 'Capturar do vídeo'}</span>
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Ex: https://.../capa.jpg (ou capturado automático)"
                value={customThumbnail || ''}
                onChange={(e) => setCustomThumbnail(e.target.value)}
                className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
                }`}
              />
              {captureStatus && (
                <p className="text-[10px] font-mono text-emerald-400 mt-1">
                  ✓ {captureStatus}
                </p>
              )}
            </div>
          </div>

          {/* Pré-visualização da Capa Selecionada / Capturada */}
          {(customThumbnail || videoUrl) && (
            <div
              className={`p-3.5 rounded-2xl border flex items-center gap-3 transition-colors ${
                isDark ? 'bg-white/[0.02] border-white/10' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              <div className="w-20 h-12 rounded-xl overflow-hidden bg-black shrink-0 relative border border-white/10">
                <img
                  src={customThumbnail || getGuaranteedThumbnail(videoUrl, '', '', category, format)}
                  alt="Prévia da Capa"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-500">
                  ✓ Capa Garantida
                </p>
                <p className={`text-[11px] truncate ${isDark ? 'text-white/70' : 'text-zinc-600'}`}>
                  Nenhum vídeo ficará sem imagem de capa no portfólio.
                </p>
              </div>
            </div>
          )}

          {/* Cliente e Duração */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                  isDark ? 'text-white/80' : 'text-zinc-700'
                }`}
              >
                Cliente / Canal (Opcional)
              </label>
               <input
                type="text"
                list="client-suggestions"
                placeholder="Ex: Canal TechBrasil ou Marca XYZ"
                value={clientName || ''}
                onChange={(e) => setClientName(e.target.value)}
                className={`w-full px-4 py-2.5 border rounded-xl transition-colors focus:outline-none ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
                }`}
              />
              <datalist id="client-suggestions">
                {uniqueClients.map((client) => (
                  <option key={client} value={client} />
                ))}
              </datalist>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  className={`block font-mono uppercase tracking-wider text-[11px] font-medium ${
                    isDark ? 'text-white/80' : 'text-zinc-700'
                  }`}
                >
                  Duração
                </label>
                {videoUrl && (
                  <button
                    type="button"
                    onClick={handleDetectDuration}
                    disabled={isDetectingDuration}
                    className={`inline-flex items-center gap-1 text-[10px] font-mono font-medium transition-opacity ${
                      isDetectingDuration
                        ? 'opacity-50 cursor-not-allowed text-zinc-400'
                        : 'hover:opacity-80 text-emerald-500 underline cursor-pointer'
                    }`}
                    title="Detectar duração exata do vídeo original"
                  >
                    {isDetectingDuration ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Detectando...</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3" />
                        <span>{duration ? 'Redetectar original' : 'Detectar duração'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ex: 05:20 ou 00:45"
                  value={duration || ''}
                  onChange={(e) => {
                    setDuration(e.target.value);
                    setDurationDetectedSuccess(false);
                  }}
                  className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                    durationDetectedSuccess
                      ? isDark
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white focus:border-emerald-500'
                        : 'bg-emerald-50 border-emerald-400 text-zinc-900 focus:border-emerald-600'
                      : isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                      : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
                  }`}
                />
                {durationDetectedSuccess && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none text-emerald-500 text-[10px] font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Original</span>
                  </div>
                )}
              </div>
              {durationDetectedSuccess && (
                <p className="text-[10px] font-mono text-emerald-500 mt-1 flex items-center gap-1">
                  ✓ Duração exata do vídeo original detectada com sucesso.
                </p>
              )}
            </div>
          </div>

          {/* Softwares Utilizados */}
          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Softwares (separados por vírgula)
            </label>
            <input
              type="text"
              placeholder="Ex: Premiere Pro, After Effects, DaVinci Resolve, Audition"
              value={toolsInput || ''}
              onChange={(e) => setToolsInput(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Técnicas / Tags */}
          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Técnicas / Destaques (separadas por vírgula)
            </label>
            <input
              type="text"
              placeholder="Ex: Sound Design, Beat Sync, Color Grading, Legendas Dinâmicas"
              value={tagsInput || ''}
              onChange={(e) => setTagsInput(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Link de Comprovação de Autoria */}
          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 flex items-center justify-between ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                <span>Link de Comprovação de Autoria (Opcional)</span>
              </span>
              <span className={`text-[9px] font-mono lowercase ${isDark ? 'text-white/40' : 'text-zinc-400'}`}>
                ex: Google Drive com gravação da timeline / projeto
              </span>
            </label>
            <input
              type="text"
              placeholder="Ex: https://drive.google.com/file/d/... ou link do vídeo provando a autoria"
              value={proofUrl || ''}
              onChange={(e) => setProofUrl(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl font-mono transition-colors focus:outline-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Formato da Comprovação / Projeto */}
          {proofUrl.trim() && (
            <div className="space-y-1.5">
              <label
                className={`block font-mono uppercase tracking-wider text-[11px] font-medium ${
                  isDark ? 'text-white/80' : 'text-zinc-700'
                }`}
              >
                Formato do Vídeo da Comprovação (Projeto)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setProofFormat('horizontal')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-full border text-[11px] font-mono uppercase transition-all cursor-pointer ${
                    proofFormat === 'horizontal'
                      ? isDark
                        ? 'bg-white text-black border-white font-bold shadow-xs'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold shadow-xs'
                      : isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 shadow-2xs'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Horizontal (16:9)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProofFormat('vertical')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-full border text-[11px] font-mono uppercase transition-all cursor-pointer ${
                    proofFormat === 'vertical'
                      ? isDark
                        ? 'bg-white text-black border-white font-bold shadow-xs'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold shadow-xs'
                      : isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200 shadow-2xs'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Vertical (9:16)</span>
                </button>
              </div>
              <p className={`text-[9px] font-mono leading-relaxed ${isDark ? 'text-white/40' : 'text-zinc-400'}`}>
                Selecione o formato correspondente ao vídeo de comprovação. A aba "Projeto" se adaptará automaticamente a este formato.
              </p>
            </div>
          )}

          {/* Descrição do Projeto */}
          <div>
            <label
              className={`block font-mono uppercase tracking-wider text-[11px] font-medium mb-1.5 ${
                isDark ? 'text-white/80' : 'text-zinc-700'
              }`}
            >
              Descrição do Trabalho de Edição
            </label>
            <textarea
              rows={3}
              placeholder="Descreva o ritmo, retenção, efeitos especiais ou desafios superados neste projeto..."
              value={description || ''}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full px-4 py-2.5 border rounded-xl transition-colors resize-none focus:outline-none ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/40'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:border-zinc-700'
              }`}
            />
          </div>

          {/* Botões de Ação */}
          <div
            className={`pt-4 border-t flex items-center justify-end gap-3 ${
              isDark ? 'border-white/10' : 'border-zinc-200'
            }`}
          >
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className={`px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider border transition-all disabled:opacity-50 ${
                isDark
                  ? 'text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border-white/10'
                  : 'text-zinc-600 hover:text-zinc-900 bg-zinc-100 hover:bg-zinc-200 border-zinc-300 shadow-2xs'
              }`}
            >
              Cancelar
            </button>
            <button
              id="submit-new-video-btn"
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full font-mono text-xs uppercase tracking-widest font-bold transition-all shadow-xs disabled:opacity-50 ${
                isDark
                  ? 'bg-white text-black hover:bg-white/90 shadow-white/10'
                  : 'bg-zinc-900 text-white hover:bg-black shadow-zinc-400/20'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Gravando...</span>
                </>
              ) : successMsg ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Salvo!</span>
                </>
              ) : (
                <span>Salvar no Portfólio</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
