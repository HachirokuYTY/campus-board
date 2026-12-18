export const CATEGORY_OPTIONS = ['取快递', '打印', '代买', '跑腿', '借还', '代练'];

const EMOJI: Record<string, string> = {
  取快递: '📦',
  打印: '🖨️',
  代买: '🍱',
  跑腿: '🏃',
  借还: '📚',
  代练: '🎮',
};

export function categoryEmoji(tags?: string | null): string {
  const first = String(tags || '').split(',')[0].trim();
  return EMOJI[first] || '✨';
}

export function categoryName(tags?: string | null): string {
  return String(tags || '').split(',')[0].trim() || '其他';
}
