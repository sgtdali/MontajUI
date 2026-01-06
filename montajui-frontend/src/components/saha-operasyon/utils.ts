/**
 * Global Date Formatting Utility for Orchestrator X
 * Format: DD.MM.YYYY
 */
export const formatDate = (dateStr: string | undefined | null): string => {
  if (!dateStr || dateStr.trim() === '' || dateStr === '—') return '—';
  
  try {
    // Check if it's already in DD.MM.YYYY format to avoid double-processing
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(dateStr)) return dateStr;

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${day}.${month}.${year}`;
  } catch (e) {
    console.error('Date formatting error:', e);
    return '—';
  }
};

/**
 * Formats a date range: DD.MM.YYYY – DD.MM.YYYY
 */
export const formatDateRange = (start: string | undefined, end: string | undefined): string => {
  const s = formatDate(start);
  const e = formatDate(end);
  if (s === '—' && e === '—') return '—';
  return `${s} – ${e}`;
};
