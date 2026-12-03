// 演出（光・色・音）。通常の画面はいまのシンプルなまま、特別な瞬間（ランク発表・大きな成長）だけ段階的に豪華にする。
// 光芒型を基本に、S ランクだけ専用のリーチ演出を足す。すべてスキップ可。「動きを弱める」では点滅・回転・紙吹雪をなくし、静止した光と音だけにする。
// 音は Sound（音量 0 なら鳴らさない）。ここでは音を直接作らない。
import { h } from './dom.js';
import { button } from './components.js';
import { isReducedMotion } from './motion.js';

export const SOUND_OF = Object.freeze({ D: 'fD', C: 'fC', B: 'fB', A: 'fA', S: 'fS' });
const STARS = { S: 5, A: 4, B: 3, C: 2, D: 1 };
const rnd = (a, b) => a + Math.random() * (b - a);

// 要素が画面に付くまで待って fn を呼ぶ（画面は作ったあとにルーターが付ける）
export function whenConnected(el, fn, tries = 20) {
  const go = (n) => { if (el.isConnected) fn(); else if (n > 0) requestAnimationFrame(() => go(n - 1)); };
  requestAnimationFrame(() => go(tries));
}

// ランク発表。root を返す（呼び出し側が画面に追加）。終わる（またはスキップ）と root を消して onDone を 1 回だけ呼ぶ。
export function rankReveal({ grade, title, sound, reduce = isReducedMotion(), onDone }) {
  const root = h('div', { class: 'fx-rv rk-' + grade + (reduce ? ' fx-still' : ''), role: 'status', 'aria-label': '人生のランク ' + grade + '（★' + STARS[grade] + '）。' + title });
  const stage = h('div', { class: 'fx-stage' });
  const skip = button({ label: 'スキップ', kind: 'ghost', compact: true, lockMs: 0, onClick: () => finish() });
  skip.classList.add('fx-skip');
  root.append(stage, h('div', { class: 'fx-foot' }, skip));
  const timers = [];
  let ended = false;
  const later = (fn, ms) => { timers.push(setTimeout(() => { if (!ended) fn(); }, ms)); };
  const play = (n) => { if (sound) sound.play(n); };
  const onKey = (ev) => { if (ev.key === 'Escape') finish(); };
  document.addEventListener('keydown', onKey, true);
  function finish() {
    if (ended) return;
    ended = true;
    timers.forEach(clearTimeout);
    document.removeEventListener('keydown', onKey, true);
    root.classList.add('fx-out');
    setTimeout(() => root.remove(), reduce ? 0 : 220);
    if (onDone) onDone();
  }
  root.addEventListener('click', (ev) => { if (!ev.target.closest('.fx-skip')) finish(); });

  const block = () => h('div', { class: 'fx-rank fx-pop' }, h('small', { text: '人生のランク' }), h('span', { class: 'fx-big', text: grade }),
    h('span', { class: 'fx-stars', 'aria-hidden': 'true', text: '★'.repeat(STARS[grade]) + '☆'.repeat(5 - STARS[grade]) }), h('div', { class: 'fx-nm', text: title }));
  const spark = (n) => { if (reduce) return; for (let i = 0; i < n; i++) { const s = h('i', { class: 'fx-spark' }); s.style.left = rnd(10, 90) + '%'; s.style.top = rnd(15, 85) + '%'; s.style.animationDelay = rnd(0, 0.6) + 's'; stage.append(s); later(() => s.remove(), 1800); } };
  const confetti = (n) => { if (reduce) return; const cols = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ffffff']; for (let i = 0; i < n; i++) { const c = h('i', { class: 'fx-conf' }); c.style.left = rnd(0, 100) + '%'; c.style.background = cols[i % cols.length]; c.style.animationDuration = rnd(1.6, 3.2) + 's'; c.style.animationDelay = rnd(0, 0.8) + 's'; stage.append(c); later(() => c.remove(), 4300); } };
  const flash = () => { if (reduce) return; const f = h('div', { class: 'fx-flash' }); stage.append(f); later(() => f.remove(), 700); };
  const vig = (ms) => { if (reduce) return; const v = h('div', { class: 'fx-vig' }); stage.append(v); later(() => v.remove(), ms); };
  const show = (extra) => { stage.replaceChildren(...(extra || []), block()); };
  const rays = () => h('div', { class: 'fx-rays' });

  const start = () => {
    if (reduce) {                                 // 静止した光と音だけ
      show(grade === 'A' || grade === 'S' ? [rays()] : []);
      play(SOUND_OF[grade]);
      later(finish, grade === 'A' || grade === 'S' ? 1500 : 900);
      return;
    }
    if (grade === 'D') { show(); play('fD'); later(finish, 1000); }
    else if (grade === 'C') { show([h('div', { class: 'fx-ring' })]); play('fC'); later(finish, 1300); }
    else if (grade === 'B') { show([h('div', { class: 'fx-glow' })]); play('fB'); later(finish, 1600); }
    else if (grade === 'A') {                      // 予告 → 金の光線
      vig(700); play('riser');
      later(() => { show([rays()]); flash(); spark(12); play('fA'); later(finish, 2200); }, 750);
    } else {                                       // S：リール（リーチ）→ 虹の光線・紙吹雪
      const reels = [0, 1, 2].map(() => { const r = h('div', { class: 'fx-reel' }, h('div', { class: 'fx-strip' }, ['D', 'C', 'B', 'A', 'S', 'D', 'C', 'B', 'A', 'S'].map((x) => h('span', { text: x })))); return r; });
      stage.replaceChildren(h('div', { class: 'fx-ltxt', text: 'LIFE RANK' }), h('div', { class: 'fx-reels' }, reels));
      const stop = (i) => { reels[i].replaceChildren(h('span', { class: 'fx-fin', text: 'S' })); reels[i].classList.add('fx-stop'); play('reel'); };
      later(() => stop(0), 900);
      later(() => stop(1), 1500);
      later(() => { vig(1400); play('reach'); play('riser'); }, 1550);
      later(() => { stop(2); }, 3000);
      later(() => { show([rays()]); stage.classList.add('fx-rainbow'); flash(); spark(18); confetti(46); play('fS'); later(flash, 450); later(finish, 3400); }, 3150);
    }
  };
  setTimeout(() => { if (!ended) start(); }, 30);
  return { el: root, skip: finish, get ended() { return ended; } };
}

// 数字が増える演出。el（本当の数字）には触れず、同じ見た目の「重ねた数字」だけを動かす（文字の取得・読み上げ・スタイルは常に最終値のまま）。
function opaqueBg(el) {
  for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c && c !== 'transparent' && !/rgba\(.*, 0\)$/.test(c)) return c; }
  return '#FBF7EC';
}
export function countUp(el, from, to, { ms = 600, reduce = isReducedMotion(), sound = null } = {}) {
  if (reduce || from === to || !el.isConnected) return;
  const cs = getComputedStyle(el);
  const clone = h('span', { class: 'fx-cnt', 'aria-hidden': 'true', text: String(from) });
  Object.assign(clone.style, { left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px', font: cs.font, color: cs.color, letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight, background: opaqueBg(el.parentElement), justifyContent: cs.textAlign === 'right' || cs.textAlign === 'end' ? 'flex-end' : cs.textAlign === 'center' ? 'center' : 'flex-start' });
  el.parentElement.append(clone);
  const t0 = performance.now(), steps = Math.abs(to - from);
  let last = from;
  const frame = (now) => {
    if (!el.isConnected) { clone.remove(); return; }
    const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    const v = Math.round(from + (to - from) * e);
    if (v !== last) { last = v; clone.textContent = String(v); if (sound && steps >= 5 && v % 2 === 0) sound.play('tick'); }
    if (k < 1) requestAnimationFrame(frame);
    else { clone.classList.add('fx-landed'); setTimeout(() => clone.remove(), 480); }
  };
  requestAnimationFrame(frame);
}

// 大きな伸びのチップの光（チップ自体のスタイルは変えず、重ねた光の輪だけを出す）
export function halo(chip, level, { reduce = isReducedMotion() } = {}) {
  if (!level || level === 's' || !chip.isConnected) return;
  const hl = h('i', { class: 'fx-halo fx-h-' + level + (reduce ? ' fx-still' : ''), 'aria-hidden': 'true' });
  Object.assign(hl.style, { left: chip.offsetLeft - 4 + 'px', top: chip.offsetTop - 4 + 'px', width: chip.offsetWidth + 8 + 'px', height: chip.offsetHeight + 8 + 'px' });
  chip.parentElement.append(hl);
  setTimeout(() => hl.remove(), reduce ? 1800 : 3000);
}

// 伸びの大きさ → 音・光の段階
export const growthLevel = (d) => (d >= 15 ? 'x' : d >= 10 ? 'l' : d >= 5 ? 'm' : d >= 1 ? 's' : null);
export const GROWTH_SOUND = Object.freeze({ s: 'gS', m: 'gM', l: 'gL', x: 'gX' });
