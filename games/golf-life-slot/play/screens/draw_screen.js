// 画面 2 抽選・ショット結果：6 打の飛球線と着弾（1 回だけ再生。「つづける」でいつでも先へ進める＝スキップ。結果は変わらない）。
import { h, icon } from '../ui/dom.js';
import { button } from '../ui/components.js';
import { ABILITIES, fmt, holeNumber, rankInfo } from '../data/display.js';
import { holeInfo, landing, trajectory } from '../data/course_gen.js';
import { isReducedMotion } from '../ui/motion.js';
import { S } from '../app/screens.js';
import { flagMarkup, lifeHeader, rankPlate, skBefore, svgFrom } from './parts.js';
import { noLifeScreen } from './main_screen.js';
import { proceed } from './nav.js';
import { cutsForSpin } from './rare_cuts.js';
import { shotPill } from '../ui/components.js';

const STEP = 0.4;            // 1 打ごとの時差（秒）。6 打で約 3 秒

export function shotsSvg(seed, holeNo, step) {
  const info = holeInfo(seed, holeNo);
  let body = '<use href="#course" width="358" height="320"></use>' + flagMarkup(info.flag) + '<circle cx="180" cy="296" r="5.5" fill="#fff" stroke="#12294A" stroke-width="1.6"></circle>';
  const shots = step.tiers.map((tier, i) => {
    const to = landing(seed, holeNo, i, tier, info.flag);
    const tr = trajectory(seed, holeNo, i, to);
    return { tier, to, d: tr.d, i };
  });
  for (const s of shots) body += '<path class="tr cs" data-shot="' + s.i + '" pathLength="1" d="' + s.d + '"></path>';
  for (const s of shots) body += '<path class="tr ln s' + s.tier + '" data-shot="' + s.i + '" pathLength="1" d="' + s.d + '"></path>';
  for (const s of shots) body += '<circle class="ballc" data-shot="' + s.i + '" data-path="' + s.d + '" r="4.2" fill="#fff" stroke="#12294A" stroke-width="1.6"></circle>';
  for (const s of shots) body += '<g transform="translate(' + s.to.x + ',' + s.to.y + ')" class="s' + s.tier + '" data-shot="' + s.i + '"><circle class="ring" r="15" fill="none" stroke="var(--c)" stroke-width="3"></circle><g class="pop"><use class="mk" href="#i' + s.tier + '" x="-14" y="-14" width="28" height="28"></use><text class="mn">' + (s.i + 1) + '</text></g></g>';
  const svg = svgFrom('<svg class="cv" viewBox="0 15 358 290" role="img" aria-label="6打の飛球線と着弾位置">' + body + '</svg>');
  svg.querySelectorAll('[data-shot]').forEach((el) => {
    el.style.setProperty('--d', (Number(el.dataset.shot) * STEP).toFixed(2) + 's');
    if (el.dataset.path) el.style.setProperty('offset-path', "path('" + el.dataset.path + "')");
  });
  return svg;
}

export function deltaChip(delta) {
  if (delta > 0) return h('span', { class: 'up' }, h('span', { 'aria-hidden': 'true', text: '▲' }), '+' + delta);
  if (delta < 0) return h('span', { class: 'up down' }, h('span', { 'aria-hidden': 'true', text: '▼' }), String(delta));
  return h('span', { class: 'up down', text: '±0' });
}

export function drawScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const life = state.life;
      const step = life && life.current;
      if (!life || !step || step.kind !== 'spin') return noLifeScreen(ctx, '抽選・ショット結果');
      const holeNo = step.n;
      const before = skBefore(life.view, step);
      const prevTotal = before.reduce((a, b) => a + b, 0);
      const course = h('div', { class: 'course' }, shotsSvg(life.seed, holeNo, step), h('div', { class: 'tag-hole' }, '第 ' + holeNo + ' ホール', h('span', { text: '6 打の結果' })));
      const rows = h('div', { class: 'rows' });
      step.tiers.forEach((tier, i) => {
        const d = step.sk[i] - before[i];
        const row = h('div', { class: 'rw' }, h('span', { class: 'cnum', text: String(i + 1) }), icon(ABILITIES[i].icon, 'g'), h('span', { class: 'n', text: ABILITIES[i].name }), h('span', { class: 'v', text: String(step.sk[i]) }), shotPill(tier, d));
        row.style.setProperty('--d', (i * STEP).toFixed(2) + 's');
        rows.append(row);
      });
      const sheet = h('div', { class: 'sheet' }, h('div', { class: 'sheet-h' }, h('h3', { text: '今年の 6 打' }), h('span', { text: '第 ' + holeNo + ' ホール' })), rows);
      const count = h('span', { class: 'count', 'aria-hidden': 'true', text: String(prevTotal) });
      const info = rankInfo(life.view, life.pos);
      const right = h('div', { class: 'r' });
      if (info.kind === 'live') {
        right.append(h('span', { class: 'k', text: '同い年 20,000 人中' }), h('b', { text: fmt(info.rank) + ' 位' }));
        if (info.delta !== null && info.delta !== 0) right.append(info.delta > 0 ? h('span', { class: 'up' }, h('span', { 'aria-hidden': 'true', text: '▲' }), fmt(info.delta) + ' 上昇') : h('span', { class: 'up down' }, h('span', { 'aria-hidden': 'true', text: '▼' }), fmt(-info.delta) + ' 下降'));
      } else right.append(h('span', { class: 'k', text: '進路が決まった時の順位' }), h('b', { text: fmt(info.rank) + ' 位' }));
      const isFirst = life.view.steps.filter((s) => s.kind === 'spin').indexOf(step) === 0;
      const tot = h('div', { class: 'tot total-anim' }, h('div', {}, h('span', { class: 'k', text: '総合' }), h('span', { class: 'big' }, count, h('span', { class: 'sr', text: String(step.total) }))),
        h('span', { class: 'from' }, (isFirst ? 'はじめ ' : '昨年 ') + prevTotal + ' ', deltaChip(step.total - prevTotal)), right);
      const body = h('div', { class: 'screen-body' }, lifeHeader(life), course, sheet, tot);
      const el = h('section', { 'aria-label': '抽選・ショット結果' }, body, h('div', { class: 'screen-foot' }, button({ label: 'つづける', onClick: () => { const cuts = cutsForSpin(step, before, holeNo); return cuts.length ? router.replace(S.RARE, { cuts }) : router.replace(S.GROWTH); } })));
      return {
        el,
        enter() {
          const root = el;
          if (ctx.sound) { ctx.sound.play('tee'); step.tiers.forEach((t, i) => ctx.sound.play('shot' + t, i * STEP + 0.35)); }
          if (isReducedMotion()) { count.textContent = String(step.total); return; }
          root.classList.add('shot-live');
          const t0 = performance.now(), delay = 2400, dur = 700;
          const tick = (t) => {
            const k = Math.min(1, Math.max(0, (t - t0 - delay) / dur));
            count.textContent = String(Math.round(prevTotal + (step.total - prevTotal) * k));
            if (k < 1 && root.isConnected) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        },
      };
    },
  };
}
