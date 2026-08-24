export type VideoFormat = 'horizontal' | 'vertical'; // 16:9 or 9:16
export type VideoSourceType = 'youtube' | 'vimeo' | 'mp4' | 'drive';

export type ThemeMode = 'dark' | 'light';

export type VideoCategory = 
  | 'Todos'
  | 'Gameplays'
  | 'Vlogs'
  | 'Vídeos Verticais'
  | 'Comerciais'
  | 'Motion & VFX';

export interface VideoProject {
  id: string;
  title: string;
  date: string; // Formato obrigatório estrito: dd-mm-aaaa (ex: 15-03-2024)
  category: string;
  subcategory?: string; // Ex: Roblox, Fortnite, Minecraft, Viagem, etc.
  format: VideoFormat; // 'horizontal' (16:9) | 'vertical' (9:16)
  videoSource: VideoSourceType;
  videoUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
  duration?: string;
  clientName?: string;
  description?: string;
  tools?: string[]; // Softwares: 'Premiere Pro', 'After Effects', 'DaVinci Resolve', etc.
  tags?: string[]; // Técnicas: 'Color Grading', 'Sound Design', 'Dynamic Subtitles', etc.
  viewsCount?: string;
  featured?: boolean;
  isRecommendation?: boolean;
  isRecent?: boolean;
  proofUrl?: string; // Link de comprovação de autoria de edição (ex: Google Drive, OneDrive, etc.)
  proofFormat?: VideoFormat; // Formato do vídeo de comprovação/projeto
  createdAt?: string; // ISO string de criação do registro
  createdAtMs?: number; // Timestamp numérico milissegundos para desempate estrito
  updatedAt?: string; // ISO string de atualização
}

export type SortOrder = 'chronological_asc' | 'chronological_desc' | 'title_asc';

export type ViewDisplayMode = 'all_adaptive' | 'grouped_by_category' | 'horizontal_only' | 'vertical_only';

export interface EditorProfile {
  name: string;
  role: string;
  tagline: string;
  whatsapp: string;
  email: string;
  location: string;
  availableForWork: boolean;
}
