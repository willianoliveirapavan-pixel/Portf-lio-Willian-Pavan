/**
 * Utilitários centralizados de segurança para validação de URLs,
 * sanitização de entradas e proteção contra esquemas perigosos.
 */

const VIDEO_LINK_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'vimeo.com',
  'www.vimeo.com',
  'player.vimeo.com',
  'drive.google.com',
  'docs.google.com',
]);

const EMBED_IFRAME_HOSTS = new Set([
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'www.youtube.com',
  'youtube.com',
  'player.vimeo.com',
  'drive.google.com',
]);

const THUMBNAIL_HOSTS = new Set([
  'img.youtube.com',
  'i.ytimg.com',
  'i1.ytimg.com',
  'i2.ytimg.com',
  'i3.ytimg.com',
  'i4.ytimg.com',
  'i9.ytimg.com',
  'yt3.ggpht.com',
  'vumbnail.com',
  'lh3.googleusercontent.com',
  'images.unsplash.com',
]);

const WHATSAPP_HOSTS = new Set([
  'wa.me',
  'api.whatsapp.com',
]);

export const YOUTUBE_POSTMESSAGE_ORIGINS = new Set([
  'https://www.youtube-nocookie.com',
  'https://www.youtube.com',
]);

const SAFE_RASTER_DATA_IMAGE_RE = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_DATA_VIDEO_RE = /^data:video\/(?:mp4|webm|ogg);base64,[A-Za-z0-9+/=]+$/i;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Remove caracteres de controle invisíveis e limita o tamanho do texto.
 */
export function sanitizePlainText(value: unknown, maxLength: number = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_RE, '').trim().slice(0, maxLength);
}

/**
 * Normaliza e faz parse seguro de uma URL HTTPS com validação de domínio opcional.
 */
export function sanitizeHttpsUrl(
  rawUrl: unknown,
  allowedHosts?: ReadonlySet<string>,
  upgradeKnownHostHttp: boolean = false
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.replace(CONTROL_CHARS_RE, '').trim();
  if (!trimmed || trimmed.length > 2048) return null;

  // Bloqueio explícito antes do parser contra esquemas inseguros
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('file:')
  ) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.toLowerCase();

    if (upgradeKnownHostHttp && parsed.protocol === 'http:' && allowedHosts?.has(hostname)) {
      parsed.protocol = 'https:';
    }

    if (parsed.protocol !== 'https:') {
      return null;
    }

    if (parsed.username || parsed.password) {
      return null;
    }

    if (allowedHosts && !allowedHosts.has(hostname)) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Valida URLs externas de vídeo exibidas em links clicáveis (YouTube, Vimeo, Drive).
 */
export function sanitizeVideoExternalUrl(rawUrl: unknown): string | null {
  return sanitizeHttpsUrl(rawUrl, VIDEO_LINK_HOSTS, true);
}

/**
 * Valida URLs de iframe para reprodução incorporada segura.
 */
export function sanitizeEmbedUrl(rawUrl: unknown): string | null {
  return sanitizeHttpsUrl(rawUrl, EMBED_IFRAME_HOSTS, true);
}

/**
 * Valida URLs de thumbnail (domínios esperados de capa ou data:image raster seguro / blob local).
 */
export function sanitizeThumbnailUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.replace(CONTROL_CHARS_RE, '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('blob:')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'blob:' ? trimmed : null;
    } catch {
      return null;
    }
  }

  if (SAFE_RASTER_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  return sanitizeHttpsUrl(trimmed, THUMBNAIL_HOSTS, true);
}

/**
 * Valida origem de arquivo de vídeo HTML5 (<video src>), aceitando blob local,
 * data:video seguro ou URL HTTPS direta com extensão de vídeo suportada.
 */
export function sanitizeMediaSourceUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.replace(CONTROL_CHARS_RE, '').trim();
  if (!trimmed || trimmed.length > 2048) return null;

  if (trimmed.startsWith('blob:')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'blob:' ? trimmed : null;
    } catch {
      return null;
    }
  }

  if (SAFE_DATA_VIDEO_RE.test(trimmed)) {
    return trimmed;
  }

  const safeHttps = sanitizeHttpsUrl(trimmed);
  if (!safeHttps) return null;

  try {
    const parsed = new URL(safeHttps);
    const pathLower = parsed.pathname.toLowerCase();
    const isMediaExt =
      pathLower.endsWith('.mp4') ||
      pathLower.endsWith('.webm') ||
      pathLower.endsWith('.ogg') ||
      pathLower.endsWith('.mov') ||
      pathLower.endsWith('.m4v');
    return isMediaExt ? safeHttps : null;
  } catch {
    return null;
  }
}

/**
 * Valida uma URL de WhatsApp (https://wa.me/... ou https://api.whatsapp.com/...).
 */
export function sanitizeWhatsAppUrl(rawUrl: unknown): string | null {
  return sanitizeHttpsUrl(rawUrl, WHATSAPP_HOSTS, false);
}

/**
 * Constrói uma URL segura de WhatsApp a partir do número e da mensagem.
 */
export function buildSafeWhatsAppUrl(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D/g, '').slice(0, 15);
  const cleanMsg = sanitizePlainText(message, 1500);
  const candidate = `https://wa.me/${digits}?text=${encodeURIComponent(cleanMsg)}`;
  return sanitizeWhatsAppUrl(candidate) || 'https://wa.me/';
}

/**
 * Comparação em tempo constante para hashes ou tokens em string.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
