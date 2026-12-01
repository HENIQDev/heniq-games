// アイコンのスプライト（承認済みUIの記号を、インライン style を使わない形で作り直したもの）。
// 色は currentColor。段階の縁は CSS（.ic.mk の stroke）で付ける。段階 7 種は「形＋色＋文字」で伝える。
import { GAME_SYMBOLS } from './sprite_game.js';
const SYMBOLS = `
<linearGradient id="rb"><stop offset="0" stop-color="#E0443A"/><stop offset=".2" stop-color="#F2A33A"/><stop offset=".4" stop-color="#F2D84E"/><stop offset=".6" stop-color="#3AA55D"/><stop offset=".8" stop-color="#2B6CC4"/><stop offset="1" stop-color="#7C4CC0"/></linearGradient>
<symbol id="i0" viewBox="-14 -14 28 28"><rect x="-10" y="-10" width="20" height="20" rx="3" fill="currentColor"/></symbol>
<symbol id="i1" viewBox="-14 -14 28 28"><path d="M0,-12 L12.5,10 L-12.5,10 Z" fill="currentColor"/></symbol>
<symbol id="i2" viewBox="-14 -14 28 28"><circle r="11" fill="currentColor"/></symbol>
<symbol id="i3" viewBox="-14 -14 28 28"><path d="M0,-13 L13,0 L0,13 L-13,0 Z" fill="currentColor"/></symbol>
<symbol id="i4" viewBox="-14 -14 28 28"><polygon points="0.00,-13.00 11.30,-6.50 11.30,6.50 0.00,13.00 -11.30,6.50 -11.30,-6.50" fill="currentColor"/></symbol>
<symbol id="i5" viewBox="-14 -14 28 28"><polygon points="0.00,-13.00 3.17,-4.37 12.36,-4.02 5.14,1.67 7.64,10.52 0.00,5.40 -7.64,10.52 -5.14,1.67 -12.36,-4.02 -3.17,-4.37" fill="currentColor"/></symbol>
<symbol id="i6" viewBox="-14 -14 28 28"><polygon points="0.00,-13.50 3.29,-7.95 9.55,-9.55 7.95,-3.29 13.50,0.00 7.95,3.29 9.55,9.55 3.29,7.95 0.00,13.50 -3.29,7.95 -9.55,9.55 -7.95,3.29 -13.50,0.00 -7.95,-3.29 -9.55,-9.55 -3.29,-7.95" fill="url(#rb)" stroke="#12294A" stroke-width="1.6" stroke-linejoin="round"/></symbol>
<symbol id="ck" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="fl" viewBox="0 0 18 18"><path d="M3 1v16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 1.5L16 5.5L3 10Z" fill="currentColor"/></symbol>
<symbol id="ax1" viewBox="0 0 16 16"><path d="M2 13L8 7l3 3 4-6M10 4h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
<symbol id="ax2" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 4v4l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
<symbol id="ax3" viewBox="0 0 16 16"><path d="M8 2L15 14H1Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 6.5v3.5M8 12v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
<symbol id="ax4" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 5.5L8 9l2.5-3.5M5.5 9h5M5.5 11h5M8 9v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></symbol>`;

// 段階 0〜6 の記号 ID と名前（ShotPill）
export const TIERS = [
  { id: 'i0', name: 'OB' }, { id: 'i1', name: 'ラフ' }, { id: 'i2', name: 'フェアウェイ' }, { id: 'i3', name: 'パーオン' },
  { id: 'i4', name: 'ピン筋' }, { id: 'i5', name: 'チップイン' }, { id: 'i6', name: '奇跡の一打' },
];

export function installSprite(doc = document) {
  if (doc.getElementById('gls-sprite')) return;
  const t = doc.createElement('template');
  t.innerHTML = '<svg id="gls-sprite" class="sr" aria-hidden="true" width="0" height="0"><defs>' + SYMBOLS + GAME_SYMBOLS + '</defs></svg>';
  doc.body.prepend(t.content.firstElementChild);
}
