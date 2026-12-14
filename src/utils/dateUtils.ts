/**
 * Utilitários para formatação e manipulação de datas no formato estrito 'dd-mm-aaaa'.
 */

export const MIN_PORTFOLIO_YEAR = 2025;

/**
 * Extrai o ano numérico (4 dígitos) da string de data de publicação,
 * suportando DD-MM-AAAA, DD/MM/AAAA, AAAA-MM-DD, AAAA/MM/DD e strings ISO.
 */
export function extractPublicationYear(dateStr?: string): number | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const cleanStr = dateStr.trim();
  if (!cleanStr) return null;

  const dateOnly = cleanStr.split('T')[0].trim();
  const parts = dateOnly.split(/[-/.]/);
  if (parts.length === 3) {
    // AAAA-MM-DD
    if (/^\d{4}$/.test(parts[0])) {
      const y = parseInt(parts[0], 10);
      if (!isNaN(y)) return y;
    }
    // DD-MM-AAAA ou DD-MM-AA
    if (/^\d{2,4}$/.test(parts[2])) {
      let y = parseInt(parts[2], 10);
      if (!isNaN(y)) {
        if (y < 100) y += 2000;
        return y;
      }
    }
  }

  const yearMatch = cleanStr.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch && yearMatch[1]) {
    return parseInt(yearMatch[1], 10);
  }

  const parsed = new Date(cleanStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.getFullYear();
  }

  return null;
}

/**
 * Garante que apenas vídeos publicados a partir de 2025 (ano >= 2025) sejam mantidos.
 */
export function isVideoFrom2025OrNewer(video: { date?: string; createdAt?: string }): boolean {
  const pubYear = extractPublicationYear(video.date);
  if (pubYear !== null) {
    return pubYear >= MIN_PORTFOLIO_YEAR;
  }
  const createdYear = extractPublicationYear(video.createdAt);
  if (createdYear !== null) {
    return createdYear >= MIN_PORTFOLIO_YEAR;
  }
  return false;
}

/**
 * Converte string 'dd-mm-aaaa' (ou 'aaaa-mm-dd') para objeto Date numérico para ordenação
 */
export function parseDateString(dateStr: string): Date {
  if (!dateStr) return new Date(0);
  
  // Limpa possíveis espaços
  const cleanStr = dateStr.trim();
  const dateOnly = cleanStr.split('T')[0].trim();

  // Verifica padrão dd-mm-aaaa, dd/mm/aaaa ou aaaa-mm-dd
  const parts = dateOnly.split(/[-/.]/);
  if (parts.length === 3) {
    if (/^\d{4}$/.test(parts[0])) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
        return new Date(year, month, day);
      }
    } else {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1; // 0-indexed no JS Date
      let year = parseInt(parts[2], 10);
      if (!isNaN(year) && year < 100) year += 2000;
      
      if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
        return new Date(year, month, day);
      }
    }
  }

  // Fallback se for ISO ou timestamp
  const parsed = new Date(cleanStr);
  return isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

/**
 * Formata um objeto Date ou string no formato estrito 'dd-mm-aaaa'
 */
export function formatDateStrict(dateInput: Date | string): string {
  if (!dateInput) return '01-01-2024';
  
  if (typeof dateInput === 'string') {
    // Se já está no formato estrito dd-mm-aaaa (ex: 15-03-2024)
    if (/^\d{2}-\d{2}-\d{4}$/.test(dateInput.trim())) {
      return dateInput.trim();
    }
    // Se estiver com barras dd/mm/aaaa
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateInput.trim())) {
      return dateInput.trim().replace(/\//g, '-');
    }
  }

  const d = typeof dateInput === 'string' ? parseDateString(dateInput) : dateInput;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  return `${day}-${month}-${year}`;
}

/**
 * Extrai timestamp numérico de postagem/criação de um item para desempate
 */
function getItemTimestamp(item: any): number {
  if (item.createdAtMs && typeof item.createdAtMs === 'number') {
    return item.createdAtMs;
  }
  if (item.createdAt && typeof item.createdAt === 'string') {
    const t = new Date(item.createdAt).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  if (item.updatedAt && typeof item.updatedAt === 'string') {
    const t = new Date(item.updatedAt).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  if (item.id && typeof item.id === 'string' && item.id.startsWith('vid-')) {
    const numericPart = parseInt(item.id.replace('vid-', ''), 10);
    if (!isNaN(numericPart) && numericPart > 1000000000) {
      return numericPart;
    }
  }
  return 0;
}

/**
 * Ordena lista de projetos de vídeo cronologicamente em ordem crescente (mais antigo -> mais recente)
 */
export function sortVideosChronologicalAsc<T extends { date: string }>(videos: T[]): T[] {
  return [...videos].sort((a, b) => {
    const timeA = parseDateString(a.date).getTime();
    const timeB = parseDateString(b.date).getTime();
    if (timeA !== timeB) {
      return timeA - timeB;
    }
    return getItemTimestamp(a) - getItemTimestamp(b);
  });
}

/**
 * Ordena lista de projetos de vídeo cronologicamente em ordem decrescente (mais recente -> mais antigo)
 * Garante que os últimos vídeos postados/adicionados fiquem sempre na frente.
 */
export function sortVideosChronologicalDesc<T extends { date: string }>(videos: T[]): T[] {
  return [...videos].sort((a, b) => {
    const timeA = parseDateString(a.date).getTime();
    const timeB = parseDateString(b.date).getTime();
    if (timeB !== timeA) {
      return timeB - timeA;
    }
    // Desempate prioritário: timestamp de criação/postagem mais recente na frente
    return getItemTimestamp(b) - getItemTimestamp(a);
  });
}
