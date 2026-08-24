/**
 * Utilitários para formatação e manipulação de datas no formato estrito 'dd-mm-aaaa'.
 */

/**
 * Converte string 'dd-mm-aaaa' para objeto Date numérico para ordenação
 */
export function parseDateString(dateStr: string): Date {
  if (!dateStr) return new Date(0);
  
  // Limpa possíveis espaços
  const cleanStr = dateStr.trim();

  // Verifica padrão dd-mm-aaaa ou dd/mm/aaaa
  const parts = cleanStr.split(/[-/]/);
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // 0-indexed no JS Date
    const year = parseInt(parts[2], 10);
    
    if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
      return new Date(year, month, day);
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
