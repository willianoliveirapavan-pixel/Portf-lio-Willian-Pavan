import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Save, 
  Film, 
  Calendar, 
  Smartphone, 
  Monitor, 
  Sparkles,
  Link as LinkIcon,
  Loader2,
  CheckCircle2,
  FolderTree,
  Trash2,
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
import { SUBCATEGORY_SUGGESTIONS } from './AddVideoModal';

interface EditVideoModalProps {
  video: VideoProject | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateVideo: (video: VideoProject) => Promise<void> | void;
  onDeleteVideo?: (id: string) => void;
  existingCategories: string[];
  theme: ThemeMode;
}

export const EditVideoModal: React.FC<EditVideoModalProps> = ({
  video,
  isOpen,
  onClose,
  onUpdateVideo,
  onDeleteVideo,
  existingCategories,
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
  const [date, setDate] = useState('');
  const [clientName, setClientName] = useState('');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [proofUrl, setProofUrl] = useState(''); // Comprovação de autoria (projeto drive/link)
  const [proofFormat, setProofFormat] = useState<VideoFormat>('horizontal'); // Formato da comprovação (projeto)
  const [toolsInput, setToolsInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [customThumbnail, setCustomThumbnail] = useState('');
  const [isCapturingThumb, setIsCapturingThumb] = useState(false);
  const [isDetectingDuration, setIsDetectingDuration] = useState(false);
  const [durationDetectedSuccess, setDurationDetectedSuccess] = useState(false);
  const [captureStatus, setCaptureStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Auto-reset confirmDelete state after 4 seconds of inactivity
  useEffect(() => {
    if (confirmDelete) {
      const timer = setTimeout(() => {
        setConfirmDelete(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmDelete]);

  // Preencher os campos quando o vídeo selecionado for alterado
  useEffect(() => {
    setConfirmDelete(false);
    setDurationDetectedSuccess(false);
    if (video) {
      setVideoUrl(video.videoUrl || '');
      setUploadedFile(null);
      setUploadedFileName('');
      setSourceMode(video.videoUrl?.startsWith('blob:') ? 'upload' : 'url');
      setTitle(video.title || '');
      
      const standardList = ['Gameplays', 'Vlogs', 'Vídeos Verticais', 'Comerciais', 'Motion & VFX'];
      if (standardList.includes(video.category)) {
        setCategory(video.category);
        setCustomCategory('');
      } else {
        setCategory('outra');
        setCustomCategory(video.category);
      }

      setSubcategory(video.subcategory || '');
      setFormat(video.format || 'horizontal');
      setDate(video.date ? formatDateStrict(video.date) : formatDateStrict(new Date()));
      setClientName(video.clientName || '');
      setDuration(video.duration || '');
      setDescription(video.description || '');
      setProofUrl(video.proofUrl || '');
      setProofFormat(video.proofFormat || 'horizontal');
      setToolsInput(video.tools?.join(', ') || 'Premiere Pro, After Effects');
      setTagsInput(video.tags?.join(', ') || 'Retenção, Sound Design');
      setCustomThumbnail(video.thumbnailUrl || '');
      setSuccessMsg(false);
      setIsSubmitting(false);
    }
  }, [video, isOpen]);

  if (!isOpen || !video) return null;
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

    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > 150) {
      setUploadSizeWarning(`Arquivo grande (${sizeInMB.toFixed(1)}MB).`);
    } else {
      setUploadSizeWarning(null);
    }

    setUploadedFile(file);
    setUploadedFileName(file.name);

    const blobUrl = URL.createObjectURL(file);
    setVideoUrl(blobUrl);

    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = blobUrl;
    tempVideo.onloadedmetadata = () => {
      const totalSecs = Math.floor(tempVideo.duration);
      if (totalSecs > 0) {
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        setDuration(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      }

      if (tempVideo.videoHeight > tempVideo.videoWidth) {
        setFormat('vertical');
        if (category === 'Gameplays') {
          setCategory('Vídeos Verticais');
        }
      } else {
        setFormat('horizontal');
      }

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
    if (!title.trim() || isSubmitting || !video) return;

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

    // Formatação estrita da data dd-mm-aaaa
    const formattedDate = formatDateStrict(date);

    const finalSource = uploadedFile ? 'mp4' : (videoUrl?.startsWith('blob:') ? 'mp4' : parsed.source);
    const finalEmbedUrl = (uploadedFile || videoUrl?.startsWith('blob:')) ? videoUrl.trim() : (parsed.embedUrl || videoUrl.trim() || video.embedUrl);

    const updatedVideo: VideoProject = {
      ...video,
      title: title.trim(),
      date: formattedDate,
      category: finalCategory,
      subcategory: subcategory.trim() || undefined,
      format,
      videoSource: finalSource,
      videoUrl: videoUrl.trim() || video.videoUrl,
      embedUrl: finalEmbedUrl,
      thumbnailUrl: customThumbnail.trim() || parsed.thumbnailUrl || video.thumbnailUrl || getFallbackCover(finalCategory, format),
      duration: duration.trim() || (format === 'vertical' ? '00:45' : '05:30'),
      clientName: clientName.trim(),
      description: description.trim(),
      proofUrl: proofUrl.trim() || undefined,
      proofFormat: proofUrl.trim() ? proofFormat : undefined,
      tools: tools.length > 0 ? tools : ['Premiere Pro', 'After Effects'],
      tags: tags.length > 0 ? tags : ['Edição Dinâmica', 'Sound Design'],
      updatedAt: new Date().toISOString(),
    };

    try {
      await onUpdateVideo(updatedVideo);
      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        setIsSubmitting(false);
        onClose();
      }, 500);
    } catch (error) {
      console.error('Erro ao atualizar vídeo:', error);
      setIsSubmitting(false);
      onClose();
    }
  };

  const standardCategories = Array.from(
    new Set(['Gameplays', 'Vlogs', 'Vídeos Verticais', 'Comerciais', 'Motion & VFX', ...existingCategories.filter((c) => c !== 'Todos')])
  );

  const activeSuggestions = SUBCATEGORY_SUGGESTIONS[category] || [];

  return (
    <div
      id="edit-video-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={isSubmitting ? undefined : onClose}
    >
      <div
        className={`relative w-full max-w-xl border rounded-xl shadow-2xl overflow-hidden my-6 transition-colors ${
          isDark
            ? 'bg-[#0e0e0e] border-white/15 text-white'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador Visual de Carregamento e Skeleton durante Processamento */}
        {isSubmitting && (
          <div 
            id="edit-video-loading-overlay"
            className={`absolute inset-0 z-40 flex flex-col items-center justify-center p-6 backdrop-blur-md transition-all duration-300 ${
              isDark ? 'bg-[#0e0e0e]/90 text-white' : 'bg-white/95 text-zinc-900'
            }`}
          >
            <div className={`w-full max-w-md p-6 rounded-xl border shadow-2xl flex flex-col items-center text-center space-y-4 ${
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
                  Gravando alterações do vídeo com segurança...
                </p>
              </div>

              {/* Skeleton visual progressivo simulando o card e campos atualizados */}
              <div className={`w-full p-3 rounded-lg border space-y-2.5 ${
                isDark ? 'bg-white/[0.02] border-white/10' : 'bg-zinc-50 border-zinc-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-9 rounded-md animate-pulse shrink-0 ${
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

              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-mono border ${
                isDark 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Persistindo metadados e atualizando lista...</span>
              </div>
            </div>
          </div>
        )}

        {/* Feedback visual de Sucesso após confirmação */}
        {successMsg && !isSubmitting && (
          <div 
            id="edit-video-success-overlay"
            className={`absolute inset-0 z-40 flex flex-col items-center justify-center p-6 backdrop-blur-md transition-all duration-300 ${
              isDark ? 'bg-[#0e0e0e]/90 text-white' : 'bg-white/95 text-zinc-900'
            }`}
          >
            <div className={`w-full max-w-md p-6 rounded-xl border shadow-2xl flex flex-col items-center text-center space-y-3 ${
              isDark ? 'bg-zinc-950/95 border-emerald-500/30' : 'bg-white border-emerald-200'
            }`}>
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-emerald-500">
                  Atualização Concluída!
                </h3>
                <p className={`text-[11px] font-mono ${isDark ? 'text-white/60' : 'text-zinc-500'}`}>
                  Vídeo e metadados atualizados com sucesso.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Cabeçalho do Modal */}
        <div
          className={`flex items-center justify-between p-4 sm:p-5 border-b ${
            isDark ? 'border-white/10' : 'border-zinc-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded border ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-900'
              }`}
            >
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h2
                className={`text-sm sm:text-base font-bold uppercase tracking-wider font-['Syne',sans-serif] ${
                  isDark ? 'text-white' : 'text-zinc-900'
                }`}
              >
                Editar Informações do Vídeo
              </h2>
              <p
                className={`text-[11px] font-mono ${
                  isDark ? 'text-white/50' : 'text-zinc-500'
                }`}
              >
                Altere os dados, links, arquivos de upload, categorias ou tags
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${
              isDark
                ? 'hover:bg-white/10 text-white/60 hover:text-white'
                : 'hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900'
            }`}
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário de Edição */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs font-sans max-h-[80vh] overflow-y-auto">
          {/* Seletor de Origem: Link Online ou Upload de Arquivo Direto */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                className={`block text-[11px] font-mono uppercase tracking-wider ${
                  isDark ? 'text-white/70' : 'text-zinc-700'
                }`}
              >
                Origem do Vídeo *
              </label>
              <div className="flex items-center p-0.5 rounded-md border text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setSourceMode('url')}
                  className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                    sourceMode === 'url'
                      ? isDark
                        ? 'bg-white text-black font-bold'
                        : 'bg-zinc-900 text-white font-bold'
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
                  className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                    sourceMode === 'upload'
                      ? isDark
                        ? 'bg-white text-black font-bold'
                        : 'bg-zinc-900 text-white font-bold'
                      : isDark
                      ? 'text-white/60 hover:text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload de Arquivo (Vertical/Horizontal)</span>
                </button>
              </div>
            </div>

            {sourceMode === 'url' ? (
              <div className="relative">
                <input
                  type="text"
                  required={sourceMode === 'url'}
                  value={videoUrl || ''}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-xs font-mono focus:outline-hidden focus:ring-1 transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white focus:border-white/40 focus:ring-white/20 placeholder-white/20'
                      : 'bg-zinc-50 border-zinc-300 text-zinc-900 focus:border-zinc-900 focus:ring-zinc-900/10 placeholder-zinc-400'
                  }`}
                />
                <LinkIcon
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-white/40' : 'text-zinc-400'
                  }`}
                />
              </div>
            ) : (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/mkv,video/mov"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="edit-video-file-upload-input"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-all ${
                    uploadedFile || videoUrl.startsWith('blob:')
                      ? isDark
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-emerald-500/50 bg-emerald-50'
                      : isDark
                      ? 'border-white/20 hover:border-white/40 bg-white/[0.02] hover:bg-white/[0.04]'
                      : 'border-zinc-300 hover:border-zinc-400 bg-zinc-50 hover:bg-zinc-100'
                  }`}
                >
                  {uploadedFile || uploadedFileName ? (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <FileVideo className="w-4 h-4" />
                      </div>
                      <p className="font-mono font-bold text-emerald-500 text-xs">
                        ✓ {uploadedFileName || 'Vídeo Carregado do Computador'}
                      </p>
                      <p className={`text-[10px] font-mono ${isDark ? 'text-white/50' : 'text-zinc-500'}`}>
                        Clique para trocar o arquivo de vídeo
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
                        Selecione ou substitua por um arquivo de vídeo (MP4, MOV, WebM)
                      </p>
                      <p className={`text-[10px] font-mono ${isDark ? 'text-white/40' : 'text-zinc-400'}`}>
                        Perfeito para carregar vídeos verticais Reels/Shorts direto do seu computador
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

          {/* Título do Projeto */}
          <div className="space-y-1.5">
            <label
              className={`block text-[11px] font-mono uppercase tracking-wider ${
                isDark ? 'text-white/70' : 'text-zinc-700'
              }`}
            >
              Título do Vídeo / Projeto *
            </label>
            <input
              type="text"
              required
              value={title || ''}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Roblox Parkour Insano | Gameplay Edit com Sound Design"
              className={`w-full px-3 py-2.5 rounded-lg border text-xs font-sans focus:outline-hidden focus:ring-1 transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white focus:border-white/40 focus:ring-white/20 placeholder-white/20'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 focus:border-zinc-900 focus:ring-zinc-900/10 placeholder-zinc-400'
              }`}
            />
          </div>

          {/* Formato e Data de Publicação */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Formato do Vídeo */}
            <div className="space-y-1.5">
              <label
                className={`block text-[11px] font-mono uppercase tracking-wider ${
                  isDark ? 'text-white/70' : 'text-zinc-700'
                }`}
              >
                Formato do Vídeo
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormat('horizontal')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-[11px] font-mono uppercase transition-colors ${
                    format === 'horizontal'
                      ? isDark
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                      : isDark
                      ? 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>16:9 Horizontal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('vertical')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-[11px] font-mono uppercase transition-colors ${
                    format === 'vertical'
                      ? isDark
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                      : isDark
                      ? 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>9:16 Vertical</span>
                </button>
              </div>
            </div>

            {/* Data de Publicação Estrita dd-mm-aaaa */}
            <div className="space-y-1.5">
              <label
                className={`block text-[11px] font-mono uppercase tracking-wider ${
                  isDark ? 'text-white/70' : 'text-zinc-700'
                }`}
              >
                Data de Edição (dd-mm-aaaa) *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={date || ''}
                  onChange={(e) => setDate(e.target.value)}
                  placeholder="15-08-2024"
                  className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-xs font-mono focus:outline-hidden focus:ring-1 transition-colors ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-white focus:border-white/40 focus:ring-white/20'
                      : 'bg-zinc-50 border-zinc-300 text-zinc-900 focus:border-zinc-900 focus:ring-zinc-900/10'
                  }`}
                />
                <Calendar
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-white/40' : 'text-zinc-400'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Categoria Principal */}
          <div className="space-y-1.5">
            <label
              className={`block text-[11px] font-mono uppercase tracking-wider ${
                isDark ? 'text-white/70' : 'text-zinc-700'
              }`}
            >
              Categoria Principal *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {standardCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setCustomCategory('');
                  }}
                  className={`py-2 px-3 rounded-lg border text-[11px] font-mono uppercase transition-colors text-left truncate ${
                    category === cat
                      ? isDark
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                      : isDark
                      ? 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCategory('outra')}
                className={`py-2 px-3 rounded-lg border text-[11px] font-mono uppercase transition-colors text-left truncate ${
                  category === 'outra'
                    ? isDark
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                    : isDark
                    ? 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
                    : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'
                }`}
              >
                + Outra
              </button>
            </div>
            {category === 'outra' && (
              <input
                type="text"
                value={customCategory || ''}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Digite a nova categoria..."
                className={`w-full mt-2 px-3 py-2 rounded-lg border text-xs font-mono ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-white/30'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
                }`}
              />
            )}
          </div>

          {/* Subcategoria Hierárquica */}
          <div className="space-y-1.5 p-3 rounded-lg border border-dashed transition-colors"
            style={{
              borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'
            }}
          >
            <div className="flex items-center justify-between">
              <label
                className={`flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold ${
                  isDark ? 'text-white/90' : 'text-zinc-900'
                }`}
              >
                <FolderTree className="w-3.5 h-3.5 text-emerald-500" />
                <span>Subcategoria (Ex: Roblox, Fortnite, Viagem, Tech)</span>
              </label>
              {subcategory && (
                <button
                  type="button"
                  onClick={() => setSubcategory('')}
                  className={`text-[10px] font-mono underline ${
                    isDark ? 'text-white/40 hover:text-white' : 'text-zinc-400 hover:text-zinc-800'
                  }`}
                >
                  Limpar
                </button>
              )}
            </div>

            <input
              type="text"
              value={subcategory || ''}
              onChange={(e) => setSubcategory(e.target.value)}
              placeholder="Ex: Roblox, Fortnite, Minecraft, Viagem, Cortes..."
              className={`w-full px-3 py-2 rounded-lg border text-xs font-mono focus:outline-hidden focus:ring-1 transition-colors ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white focus:border-white/40 placeholder-white/20'
                  : 'bg-white border-zinc-300 text-zinc-900 focus:border-zinc-900 placeholder-zinc-400'
              }`}
            />

            {/* Sugestões rápidas de subcategoria */}
            {activeSuggestions.length > 0 && (
              <div className="pt-1.5">
                <p
                  className={`text-[10px] font-mono mb-1.5 ${
                    isDark ? 'text-white/50' : 'text-zinc-500'
                  }`}
                >
                  Sugestões rápidas para {category}:
                </p>
                <div className="flex flex-wrap gap-1">
                  {activeSuggestions.map((sug) => {
                    const isSelected = subcategory.toLowerCase() === sug.toLowerCase();
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setSubcategory(sug)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-white text-black border-white font-bold'
                              : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                            : isDark
                            ? 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
                            : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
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

          {/* Cliente / Canal & Duração */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                className={`block text-[11px] font-mono uppercase tracking-wider ${
                  isDark ? 'text-white/70' : 'text-zinc-700'
                }`}
              >
                Canal / Criador / Cliente (Opcional)
              </label>
              <input
                type="text"
                value={clientName || ''}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex: Canal Gameplay Br"
                className={`w-full px-3 py-2.5 rounded-lg border text-xs font-sans ${
                  isDark
                    ? 'bg-white/5 border-white/10 text-white placeholder-white/20'
                    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
                }`}
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  className={`block text-[11px] font-mono uppercase tracking-wider ${
                    isDark ? 'text-white/70' : 'text-zinc-700'
                  }`}
                >
                  Duração (Ex: 08:45 ou 00:59)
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
                  value={duration || ''}
                  onChange={(e) => {
                    setDuration(e.target.value);
                    setDurationDetectedSuccess(false);
                  }}
                  placeholder="Ex: 05:30 ou 00:45"
                  className={`w-full px-3 py-2.5 rounded-lg border text-xs font-mono ${
                    durationDetectedSuccess
                      ? isDark
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white focus:border-emerald-500'
                        : 'bg-emerald-50 border-emerald-400 text-zinc-900 focus:border-emerald-600'
                      : isDark
                      ? 'bg-white/5 border-white/10 text-white placeholder-white/20'
                      : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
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
          <div className="space-y-1.5">
            <label
              className={`block text-[11px] font-mono uppercase tracking-wider ${
                isDark ? 'text-white/70' : 'text-zinc-700'
              }`}
            >
              Softwares Utilizados (separados por vírgula)
            </label>
            <input
              type="text"
              value={toolsInput || ''}
              onChange={(e) => setToolsInput(e.target.value)}
              placeholder="Premiere Pro, After Effects, Photoshop, DaVinci Resolve"
              className={`w-full px-3 py-2.5 rounded-lg border text-xs font-mono ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/20'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
              }`}
            />
          </div>

          {/* Técnicas de Edição */}
          <div className="space-y-1.5">
            <label
              className={`block text-[11px] font-mono uppercase tracking-wider ${
                isDark ? 'text-white/70' : 'text-zinc-700'
              }`}
            >
              Técnicas / Destaques da Edição (separados por vírgula)
            </label>
            <input
              type="text"
              value={tagsInput || ''}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Sound Design, Retenção, Color Grading, Legendas Dinâmicas"
              className={`w-full px-3 py-2.5 rounded-lg border text-xs font-mono ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/20'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
              }`}
            />
          </div>

          {/* Thumbnail Customizada ou Capturada */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                className={`block text-[11px] font-mono uppercase tracking-wider ${
                  isDark ? 'text-white/70' : 'text-zinc-700'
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
              value={customThumbnail || ''}
              onChange={(e) => setCustomThumbnail(e.target.value)}
              placeholder="Deixe em branco para captura automática do vídeo"
              className={`w-full px-3 py-2.5 rounded-lg border text-xs font-mono ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/20'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
              }`}
            />
            {captureStatus && (
              <p className="text-[10px] font-mono text-emerald-400 mt-1">
                ✓ {captureStatus}
              </p>
            )}
          </div>

          {/* Pré-visualização da Capa Selecionada / Capturada */}
          {(customThumbnail || videoUrl) && (
            <div
              className={`p-3 rounded-lg border flex items-center gap-3 transition-colors ${
                isDark ? 'bg-white/[0.02] border-white/10' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              <div className="w-20 h-12 rounded overflow-hidden bg-black shrink-0 relative border border-white/10">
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
                  Capa ativa no portfólio.
                </p>
              </div>
            </div>
          )}

          {/* Link de Comprovação de Autoria */}
          <div className="space-y-1.5">
            <label
              className={`block text-[11px] font-mono uppercase tracking-wider flex items-center justify-between ${
                isDark ? 'text-white/70' : 'text-zinc-700'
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
              className={`w-full px-3 py-2.5 border rounded-md font-mono transition-colors focus:outline-none ${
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
                  isDark ? 'text-white/70' : 'text-zinc-700'
                }`}
              >
                Formato do Vídeo da Comprovação (Projeto)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setProofFormat('horizontal')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-[11px] font-mono uppercase transition-all cursor-pointer ${
                    proofFormat === 'horizontal'
                      ? isDark
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                      : isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Horizontal (16:9)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProofFormat('vertical')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-[11px] font-mono uppercase transition-all cursor-pointer ${
                    proofFormat === 'vertical'
                      ? isDark
                        ? 'bg-white text-black border-white font-bold'
                        : 'bg-zinc-900 text-white border-zinc-900 font-bold'
                      : isDark
                      ? 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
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

          {/* Descrição do Trabalho Realizado */}
          <div className="space-y-1.5">
            <label
              className={`block text-[11px] font-mono uppercase tracking-wider ${
                isDark ? 'text-white/70' : 'text-zinc-700'
              }`}
            >
              Detalhes da Edição / Desafios Superados
            </label>
            <textarea
              rows={3}
              value={description || ''}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique os pontos fortes desta edição: retenção trabalhada nos primeiros 10 segundos, trilha sonora imersiva, etc."
              className={`w-full px-3 py-2 rounded-lg border text-xs font-sans ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white placeholder-white/20'
                  : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400'
              }`}
            />
          </div>

          {/* Botões de Ação */}
          <div
            className={`pt-4 border-t flex flex-wrap items-center justify-between gap-3 ${
              isDark ? 'border-white/10' : 'border-zinc-200'
            }`}
          >
            {onDeleteVideo && video ? (
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete) {
                    onDeleteVideo(video.id);
                    onClose();
                  } else {
                    setConfirmDelete(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-mono uppercase tracking-wider border transition-all ${
                  confirmDelete
                    ? 'bg-rose-600 text-white border-rose-500 font-bold animate-pulse shadow-md'
                    : isDark
                    ? 'text-rose-400 hover:bg-rose-950/30 border-rose-900/30'
                    : 'text-rose-600 hover:bg-rose-50 border-rose-200'
                }`}
                title={confirmDelete ? "Clique para confirmar exclusão permanente" : "Excluir este vídeo"}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmDelete ? 'Confirmar Exclusão?' : 'Excluir'}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className={`px-4 py-2 rounded-md text-xs font-mono uppercase tracking-wider transition-colors border ${
                  isDark
                    ? 'border-white/10 hover:bg-white/5 text-white/70'
                    : 'border-zinc-300 hover:bg-zinc-100 text-zinc-700'
                }`}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !title.trim()}
                className={`inline-flex items-center gap-2 px-5 py-2 rounded-md text-xs uppercase tracking-widest font-mono font-bold transition-all shadow-md disabled:opacity-50 ${
                  isDark
                    ? 'bg-white text-black hover:bg-white/90'
                    : 'bg-zinc-900 text-white hover:bg-black'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : successMsg ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Salvo com Sucesso!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar Alterações</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
