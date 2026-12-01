// 動きの設定。設定値：'system'（OS に従う）／'on'（動きを減らす）／'off'（OS の設定にかかわらず動かす）。
export function applyMotion(setting = 'system', doc = document) {
  doc.documentElement.dataset.motion = setting === 'on' ? 'reduce' : setting === 'off' ? 'full' : 'system';
}

export function isReducedMotion(doc = document) {
  const m = doc.documentElement.dataset.motion;
  if (m === 'reduce') return true;
  if (m === 'full') return false;
  return !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
