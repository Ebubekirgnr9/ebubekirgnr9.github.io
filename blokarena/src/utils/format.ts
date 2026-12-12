export const starsTotal = (stars: Record<number, number>) =>
  Object.values(stars).reduce((a, b) => a + b, 0);

export const fmt = (n: number) => n.toLocaleString('tr-TR');

export function mmss(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
