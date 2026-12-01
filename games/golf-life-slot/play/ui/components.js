// 共通部品。承認済みUIの部品（TeeButton・InfoSheet・ShotPill・LifeBar・gauge など）に対応する。画面ごとの部品（コース図・順位札・分かれ道カードなど）は各画面で、ここの部品と tokens を使って作る。
import { h, icon, tapGuard, uid } from './dom.js';
import { TIERS } from './sprite.js';

// ボタン：kind 'tee'（主操作）／'ghost'（副操作）。onClick が Promise を返すと完了まで押せない。二重タップは無視する
export function button({ label, icon: ic, kind = 'tee', compact = false, onClick, disabled = false, ariaLabel, hint, lockMs = 300 } = {}) {
  const b = h('button', { type: 'button', class: ['tee', kind === 'ghost' ? 'ghost' : '', compact ? 'compact' : ''].filter(Boolean).join(' '), 'aria-label': ariaLabel });
  if (ic) b.append(icon(ic));
  b.append(h('span', { text: label }));
  if (disabled) { b.disabled = true; }
  const run = onClick ? tapGuard(async (ev) => {
    b.setAttribute('aria-busy', 'true');
    try { await onClick(ev); } finally { b.removeAttribute('aria-busy'); }
  }, { lockMs }) : null;
  b.addEventListener('click', (ev) => { if (!b.disabled && run) run(ev); });
  if (!hint) return b;
  return h('div', {}, b, h('p', { class: 'tee-hint', text: hint }));
}

export function card({ title, aside, children = [] } = {}) {
  const el = h('section', { class: 'sheet' });
  if (title) {
    const id = uid('card');
    el.setAttribute('aria-labelledby', id);
    el.append(h('div', { class: 'sheet-h' }, h('h3', { id, text: title }), aside ? h('span', { text: aside }) : null));
  }
  el.append(...[].concat(children));
  return el;
}

export function heading(level, text) {
  const lv = Math.min(3, Math.max(1, level));
  return h('h' + (lv + 0), { class: 'h' + lv, text });
}

export function note(text) { return h('p', { class: 'memo', text }); }

// 段階ピル（形＋色＋文字）。tier 0〜6、value は「+N」の数字（任意）
export function shotPill(tier, value) {
  const t = TIERS[tier];
  if (!t) throw new RangeError('段階は 0〜6：' + tier);
  const el = h('span', { class: 'sp s' + tier }, icon(t.id), h('span', { text: t.name }));
  if (value !== undefined && value !== null) el.append(h('em', { text: (value >= 0 ? '+' : '') + value }));
  return el;
}

export function chip(text, tone = '') { return h('span', { class: ('chip ' + tone).trim(), text }); }

// 数値表示：見出し（小）＋大きい数字＋単位
export function stat({ caption, value, unit } = {}) {
  const big = h('span', { class: 'big' }, String(value), unit ? h('small', { text: unit }) : null);
  return h('div', { class: 'stat' }, caption ? h('span', { class: 'cap', text: caption }) : null, big);
}

// ゲージ（セグメント）：値は文字でも併記する。role=meter で読み上げ可能。tone：g（紺）／e（青）／r（珊瑚）／m（金茶）
export function gauge({ label, value, max = 5, tone = 'g', iconId, unitText } = {}) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError('max が不正');
  const v = Math.min(max, Math.max(0, Math.round(value)));
  const seg = h('div', { class: 'seg ' + tone, role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': v, 'aria-label': label });
  for (let i = 0; i < max; i++) seg.append(h('i', { class: i < v ? 'on' : '' }));
  return h('div', { class: 'mt' }, h('span', { class: 'lbl' }, iconId ? icon(iconId) : null, label), seg, h('span', { class: 'vv', text: unitText || (v + ' / ' + max) }));
}

// 人生バー（ヘッダー）：6 段階（ジュニア・中学・高校・進路・主戦場・引退）と現在位置。stage は 0〜5
export const LIFE_STAGES = ['ジュニア', '中学', '高校', '進路', '主戦場', '引退'];
export function lifeBar({ name, sub, stage, ageText } = {}) {
  if (!Number.isInteger(stage) || stage < 0 || stage > 5) throw new RangeError('段階は 0〜5：' + stage);
  const holes = h('div', { class: 'holes', role: 'img', 'aria-label': '人生の段階 ' + (stage + 1) + ' / 6：' + LIFE_STAGES[stage] });
  LIFE_STAGES.forEach((_, i) => holes.append(h('i', { class: i < stage ? '' : i === stage ? 'now' : 'rest' }, i === stage ? icon('fl', 'flag') : null)));
  return h('div', { class: 'life' },
    h('div', { class: 'life-top' }, h('div', { class: 'life-name' }, name || '', sub ? h('small', { text: sub }) : null)),
    holes,
    h('div', { class: 'holes-lbl' }, h('span', { text: LIFE_STAGES[0] }), h('span', {}, h('b', { text: LIFE_STAGES[stage] }), ageText ? ' · ' + ageText : ''), h('span', { text: LIFE_STAGES[5] })));
}

export function loading(text = '読み込み中') {
  return h('div', { class: 'loading', role: 'status', 'aria-live': 'polite' }, h('i'), h('i'), h('i'), h('span', { text }));
}

export function emptyState({ title, body } = {}) {
  return h('div', { class: 'empty' }, h('b', { text: title || '' }), body || '');
}

// エラー表示（role=alert）。action があれば再試行などのボタンを付ける
export function errorBox({ title = 'うまくいきませんでした', body = '', actionLabel, onAction } = {}) {
  const el = h('div', { class: 'errbox', role: 'alert' }, h('b', { text: title }), body ? h('p', { class: 'body-s', text: body }) : null);
  if (actionLabel && onAction) el.append(button({ label: actionLabel, kind: 'ghost', compact: true, onClick: onAction }));
  return el;
}

// スクロール領域：キーボードでもスクロールできるよう tabindex=0 と名前を付ける
export function scrollArea({ label, children = [], maxHeight } = {}) {
  const el = h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': label || 'スクロールできる領域' }, ...[].concat(children));
  if (maxHeight) el.style.maxHeight = maxHeight;
  return el;
}
