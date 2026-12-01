// コース真上図の表示用データ（パー・距離・時間帯・旗の位置・着弾の位置）。シードと回転番号から決定的に作る。エンジンの記録ではない（表示専用）。
import { fnv1a } from './hash.js';

function rnd(seed, ...keys) {
  return parseInt(fnv1a(seed + ':' + keys.join(':')), 16) / 0x100000000;
}
const lerp = (a, b, t) => a + (b - a) * t;

export const TIMES = Object.freeze(['朝', '昼', '夕']);

export function holeInfo(seed, n) {
  const p = rnd(seed, 'par', n);
  const par = p < 0.25 ? 3 : p < 0.85 ? 4 : 5;
  const [lo, hi] = par === 3 ? [140, 215] : par === 4 ? [330, 455] : [480, 570];
  const yards = Math.round(lerp(lo, hi, rnd(seed, 'yd', n)) / 5) * 5;
  const time = TIMES[Math.floor(rnd(seed, 'tm', n) * 3)];
  const flagX = Math.round(lerp(192, 226, rnd(seed, 'fx', n)));
  return { par, yards, time, flag: { x: flagX, y: 56 } };
}

// 段階（0〜6）ごとの着弾位置：OB＝右の斜線の帯／ラフ＝左／フェアウェイ＝中央／パーオン＝グリーン／ピン筋＝旗のそば／チップイン＝カップ／奇跡＝旗の向こう
export function landing(seed, n, shot, tier, flag) {
  const r = (k) => rnd(seed, 'ld', n, shot, k);
  switch (tier) {
    case 0: return { x: Math.round(lerp(318, 345, r(1))), y: Math.round(lerp(110, 230, r(2))) };
    case 1: return { x: Math.round(lerp(66, 100, r(1))), y: Math.round(lerp(110, 200, r(2))) };
    case 2: return { x: Math.round(lerp(150, 215, r(1))), y: Math.round(lerp(130, 215, r(2))) };
    case 3: return { x: Math.round(flag.x + lerp(-28, 28, r(1))), y: Math.round(lerp(66, 92, r(2))) };
    case 4: return { x: Math.round(flag.x + (r(1) < 0.5 ? -1 : 1) * lerp(12, 22, r(2))), y: Math.round(flag.y + lerp(10, 18, r(3))) };
    case 5: return { x: flag.x, y: flag.y };
    default: return { x: Math.round(flag.x + lerp(6, 18, r(1))), y: 24 };
  }
}

// 飛球線（二次曲線の制御点つき）
export function trajectory(seed, n, shot, to) {
  const from = { x: 180, y: 290 };
  const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
  const side = rnd(seed, 'tc', n, shot, 1) < 0.5 ? -1 : 1;
  const bend = lerp(15, 55, rnd(seed, 'tc', n, shot, 2));
  const dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy) || 1;
  const cx = mx + side * (-dy / len) * bend, cy = my + side * (dx / len) * bend;
  const f = (v) => Math.round(v * 10) / 10;
  return { d: 'M' + from.x + ',' + from.y + ' Q' + f(cx) + ',' + f(cy) + ' ' + to.x + ',' + to.y };
}
