// 画面 3 成長・能力・順位：クラブの帯（去年のかげ＋今年の力＋今年の伸び）・総合・順位札・年齢×同い年の位置。
import { h, icon } from '../ui/dom.js';
import { button } from '../ui/components.js';
import { ABILITIES, fmt, rankInfo } from '../data/display.js';
import { shotPill } from '../ui/components.js';
import { lifeHeader, rankPlate, skBefore, sparkSvg } from './parts.js';
import { noLifeScreen } from './main_screen.js';
import { deltaChip } from './draw_screen.js';
import { proceed, SCENE_LABEL } from './nav.js';
import { S } from '../app/screens.js';
import { countUp, halo, growthLevel, GROWTH_SOUND, whenConnected } from '../ui/fx.js';
import { isReducedMotion } from '../ui/motion.js';

export function growthScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const life = state.life;
      const step = life && life.current;
      if (!life || !step || step.kind !== 'spin') return noLifeScreen(ctx, '成長・能力・順位');
      const before = skBefore(life.view, step);
      const prevTotal = before.reduce((a, b) => a + b, 0);
      const peak = Math.max(...before, ...step.sk);
      const scale = Math.max(60, Math.ceil(peak / 10) * 10);          // 帯の拡大表示の上限（60 以上。能力の上限は 100）
      const isFirst = life.view.steps.filter((s) => s.kind === 'spin').indexOf(step) === 0;
      const rows = h('div', { class: 'grow' });
      step.tiers.forEach((tier, i) => {
        const prev = before[i], now = step.sk[i], d = now - prev;
        const pct = (v) => ((v / scale) * 100).toFixed(2);
        const band = h('div', { class: 'band' + (d < 0 ? ' neg' : ''), role: 'img', 'aria-label': ABILITIES[i].name + '：' + (isFirst ? 'はじめ ' : '去年 ') + prev + '、今年 ' + now },
          h('span', { class: 'tk' }), h('span', { class: 'gh' }), h('span', { class: 'cu' }), d > 0 ? h('span', { class: 'ga' }) : h('span', { class: 'zero' }));
        band.style.setProperty('--p', pct(prev));
        band.style.setProperty('--q', pct(now));
        if (d > 0) band.style.setProperty('--g', pct(d));
        const chip = shotPill(tier, d);
        chip.classList.add('chip');
        chip.querySelector('span:not(.ic)').remove();           // 増分チップは「形＋増分」だけ（名前は付けない）
        rows.append(h('div', { class: 'gr s' + tier }, h('span', { class: 'cnum', text: String(i + 1) }), h('span', { class: 'n', text: ABILITIES[i].name }), band, h('span', { class: 'v', text: String(now) }), chip));
      });
      const sheet = h('div', { class: 'sheet' }, h('div', { class: 'sheet-h' }, h('h3', { text: '今年の成長' }), h('span', { text: (isFirst ? 'はじめ ' : '去年 ') + prevTotal + ' → 今年 ' + step.total })),
        h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'lg-gh' }), '去年（かげ）'), h('span', {}, h('i', { class: 'lg-cu' }), '今年の力'), h('span', {}, h('i', { class: 'lg-ga' }), '今年の伸び')),
        rows, h('p', { class: 'cut', text: '帯は 0〜' + scale + ' を拡大表示（能力の上限は 100）' }));
      const tot = h('div', { class: 'tot' }, h('div', {}, h('span', { class: 'k', text: '総合' }), h('span', { class: 'big', text: String(step.total) })),
        h('span', { class: 'from' }, (isFirst ? 'はじめ ' : '昨年 ') + prevTotal + ' ', deltaChip(step.total - prevTotal)),
        h('div', { class: 'r' }, h('span', { class: 'k', text: '6 能力の合計' }), h('b', { text: '0〜600' })));
      const info = rankInfo(life.view, life.pos);
      const body = h('div', { class: 'screen-body' }, lifeHeader(life), sheet, tot, rankPlate(info, { spark: false }));
      if (info.history.length >= 2) {
        const sp = sparkSvg({ history: info.history, w: 334, h: 112, labels: true });
        body.append(h('div', { class: 'sheet' }, h('div', { class: 'sheet-h' }, h('h3', { text: '年齢 × 同い年の位置' }), h('span', { text: '上ほど上位' })), sp));
      }
      // 演出：数字が増える・大きな伸びの光と音（動きを弱める設定では、光と音だけ）
      whenConnected(body, () => {
        const reduce = isReducedMotion(); let maxD = 0;
        [...body.querySelectorAll('.gr')].forEach((row, i) => {
          const d = step.sk[i] - before[i]; if (d > maxD) maxD = d;
          countUp(row.querySelector('.v'), before[i], step.sk[i], { reduce, sound: ctx.sound });
          halo(row.querySelector('.chip'), growthLevel(d), { reduce });
        });
        const big = body.querySelector('.tot .big'); if (big) countUp(big, prevTotal, step.total, { reduce });
        const lv = growthLevel(maxD); if (lv && ctx.sound) ctx.sound.play(GROWTH_SOUND[lv]);
      });
      const next = () => proceed(ctx, S.GROWTH);
      return { el: h('section', { 'aria-label': '成長・能力・順位' }, body, h('div', { class: 'screen-foot' }, button({ label: '次の年へ', onClick: next }))) };
    },
  };
}
