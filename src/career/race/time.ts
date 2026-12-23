export const time = (s: number) => {
  if (!Number.isFinite(s) || s <= 0) return '--';
  const ms = Math.round(s * 1000);
  return Math.floor(ms / 60000) + ':' + ((ms % 60000) / 1000).toFixed(3).padStart(6, '0');
};
export const shortTime = (s: number) => (s > 0 && Number.isFinite(s) ? s.toFixed(3) : '--');
