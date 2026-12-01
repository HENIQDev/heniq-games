// 画面 7 レア演出（CUT 01 チップイン・02 奇跡の一打・03 ホールインワン・04 ゾーン）。承認済みUIの絵と文言を使い、1 回だけ再生する。スキップできる。
import { h } from '../ui/dom.js';
import { SCENE_CHIP, SCENE_MIRACLE, SCENE_ACE, SCENE_ZONE } from '../ui/cut_scenes.js';
import { ABILITIES } from '../data/display.js';
import { isReducedMotion } from '../ui/motion.js';
import { button } from '../ui/components.js';
import { S } from '../app/screens.js';
import { svgFrom } from './parts.js';
import { noLifeScreen } from './main_screen.js';

const fmtGain = (n) => (n >= 0 ? '+' : '−') + Math.abs(n);
export const CUT_MS = Object.freeze({ chip: 1200, miracle: 3000, ace: 3000, zone: 1500 });
const SUN = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="4" fill="#F2C14E" stroke="#7A5C14" stroke-width="1.5"></circle><path d="M9 1v3M9 14v3M1 9h3M14 9h3M3.5 3.5l2 2M12.5 12.5l2 2M3.5 14.5l2-2M12.5 5.5l2-2" stroke="#7A5C14" stroke-width="1.5"></path></svg>';

// 1 回転から、再生するカットの一覧（金→虹→ゾーンの順）。値はエンジンの記録（tiers・sk・state.zone）だけから
export function cutsForSpin(step, before, holeNo) {
  const out = [];
  const i5 = step.tiers.indexOf(5), i6 = step.tiers.indexOf(6);
  if (i5 >= 0) out.push({ type: 'chip', hole: holeNo, ability: ABILITIES[i5].name, gain: step.sk[i5] - before[i5] });
  if (i6 >= 0) out.push({ type: 'miracle', hole: holeNo, ability: ABILITIES[i6].name, gain: step.sk[i6] - before[i6] });
  if (step.state && step.state.zone === 2) out.push({ type: 'zone', hole: holeNo });
  return out;
}

function applyData(svg) {
  svg.querySelectorAll('[data-delay]').forEach((e) => e.style.setProperty('animation-delay', e.dataset.delay + 's'));
  svg.querySelectorAll('[data-offset]').forEach((e) => e.style.setProperty('offset-path', "path('" + e.dataset.offset + "')"));
  return svg;
}

// 1 つのカットの枠（.fr）。onSkip：スキップが押されたとき
export function cutFrame(cut, onSkip) {
  const skip = h('button', { type: 'button', class: 'skip' + (cut.type === 'ace' ? ' low' : ''), 'aria-label': '演出をスキップ', text: 'スキップ ▶▶', onclick: onSkip });
  const telop = (big, b, small, em) => h('div', { class: 'telop' + (big ? ' big' : '') }, h('span', { class: 'tag', text: '中継' }), h('div', {}, h('b', { text: b }), h('small', { text: small })), em ? h('em', { text: em }) : null);
  const fr = h('div', { class: 'fr cut-' + cut.type, role: 'img' });
  if (cut.type === 'chip') {
    fr.setAttribute('aria-label', 'チップイン。' + cut.ability + 'のショットがそのままカップへ入りました');
    fr.append(applyData(svgFrom(SCENE_CHIP)), h('div', { class: 'lbl' }, h('span', { class: 'gold', text: '◆' }), '金'), skip, telop(false, 'チップイン！', '第 ' + cut.hole + ' ホール・' + cut.ability + 'がそのままカップへ', fmtGain(cut.gain)));
  } else if (cut.type === 'miracle') {
    fr.setAttribute('aria-label', '奇跡の一打。' + cut.ability + 'の一打が旗のすぐ横へ');
    fr.append(applyData(svgFrom(SCENE_MIRACLE)), h('div', { class: 'lbl' }, h('span', { class: 'rbt', text: '✦' }), '虹'), skip, telop(true, '奇跡の一打！', '第 ' + cut.hole + ' ホール・' + cut.ability + 'が旗のすぐ横へ', fmtGain(cut.gain)));
  } else if (cut.type === 'ace') {
    fr.setAttribute('aria-label', 'ホールインワン。' + cut.where + ' ' + cut.day + '日目 ' + cut.hole + '番、ティーショットで直接カップへ');
    const strip = h('div', { class: 'hio-strip' }, h('span', { class: 'hl' }, cut.day + '日目の', h('br'), 'ラウンド'));
    for (let k = -2; k <= 2; k++) {
      const hn = cut.hole + k;
      if (hn < 1 || hn > 18) { strip.append(h('div', { class: 'ht' })); continue; }
      strip.append(k === 0 ? h('div', { class: 'ht hit' }, '1', h('small', { text: hn + '番' })) : h('div', { class: 'ht' }, String(hn), h('small', { text: 'パー' })));
    }
    fr.append(strip, applyData(svgFrom(SCENE_ACE)), h('div', { class: 'stamp', text: 'HOLE IN ONE' }), skip, telop(false, 'ホールインワン！', cut.where + ' ' + cut.day + '日目 ' + cut.hole + '番・ティーショットで直接カップへ'));
  } else {
    fr.setAttribute('aria-label', 'ゾーンに入りました');
    fr.append(applyData(svgFrom(SCENE_ZONE)), h('div', { class: 'zlab' }, svgFrom(SUN), 'ゾーン'), skip);
  }
  return fr;
}

export const SOUND_OF = Object.freeze({ chip: 'chip', miracle: 'miracle', ace: 'ace', zone: 'zone' });

// 画面 7：spin のあとに、カットを続けて再生して、終わったら成長（画面 3）へ。reduce-motion のときは最終のコマを静止して、自動では進まない
export function rareScreen(ctx) {
  return {
    create({ router, params }) {
      const { state } = ctx;
      const life = state.life;
      const cuts = (params && params.cuts) || [];
      if (!life || !cuts.length) return noLifeScreen(ctx, 'レア演出');
      let idx = 0, timer = null, done = false;
      const body = h('div', { class: 'screen-body' });
      const foot = h('div', { class: 'screen-foot' });
      const holder = h('div', {});
      body.append(holder);
      const finish = () => { if (done) return; done = true; clearTimeout(timer); router.replace(S.GROWTH); };
      const next = () => { clearTimeout(timer); if (idx < cuts.length - 1) { idx += 1; show(); } else finish(); };
      const show = () => {
        const cut = cuts[idx];
        holder.replaceChildren(cutFrame(cut, next));
        foot.replaceChildren(button({ label: idx < cuts.length - 1 ? 'つぎの演出へ' : 'つづける', kind: 'ghost', onClick: next, lockMs: 200 }));
        if (ctx.sound) ctx.sound.play(SOUND_OF[cut.type]);
        if (!isReducedMotion()) timer = setTimeout(next, CUT_MS[cut.type]);
      };
      show();
      return { el: h('section', { class: 'v2', 'aria-label': 'レア演出' }, body, foot), leave() { clearTimeout(timer); done = true; } };
    },
  };
}
