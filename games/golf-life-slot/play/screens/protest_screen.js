// 画面 5 プロ挑戦：資格・いまの位置・挑戦回数・仕上がり（確率は出さない）。U-5・U-7。
import { h, icon } from '../ui/dom.js';
import { button } from '../ui/components.js';
import { READINESS_LABELS, fmt, proBanner, rankInfo, readiness } from '../data/display.js';
import { QUALIFY_RANK } from '../data/derive.js';
import { S } from '../app/screens.js';
import { lifeHeader } from './parts.js';
import { noLifeScreen } from './main_screen.js';
import { proceed } from './nav.js';

const FLOW = [['4 日間のリーダーボード', '毎日の順位が掲示板に出ます'], ['最終日の順位発表', '上位が合格。手帳にスタンプが押されます'], ['不合格でも続く', 'のこりの挑戦、またはアマの道へ']];

export function protestScreen(ctx) {
  return {
    create({ router, params }) {
      const { state, shell } = ctx;
      const life = state.life;
      if (!life) return noLifeScreen(ctx, 'プロ挑戦');
      const auto = !!(params && params.auto);
      const banner = proBanner(life.view, life.pos) || { state: 'ok', attempts: life.view.steps.slice(0, life.pos).filter((s) => s.kind === 'test').length, rank: rankInfo(life.view, life.pos).rank };
      const info = rankInfo(life.view, life.pos);
      const rank = banner.rank !== undefined && banner.rank !== null ? banner.rank : info.rank;
      const ok = banner.state === 'ok';
      const head = h('div', { class: 'pro-h' }, icon('fl'), h('h3', { text: 'プロテスト' }),
        banner.state === 'none' ? null : h('span', { class: 'ok' }, icon(ok ? 'ck' : 'ax3'), ok ? '受験資格あり' : '資格ライン外'));
      const leftPct = rank === null ? 0 : Math.min(100, Math.max(0, ((4000 - rank) / 4000) * 100));
      const pos = h('div', { class: 'pos', role: 'img', 'aria-label': rank === null ? '資格ラインは ' + fmt(QUALIFY_RANK) + ' 位' : '現在 ' + fmt(rank) + ' 位。資格ラインは ' + fmt(QUALIFY_RANK) + ' 位' },
        h('span', { class: 'track' }), h('span', { class: 'zone' }), h('span', { class: 'line' }));
      if (rank !== null) {
        const l2 = h('span', { class: 'l2', text: 'いまここ ' + fmt(rank) + ' 位' });
        l2.style.left = Math.min(80, Math.max(20, leftPct)) + '%';
        const me = h('span', { class: 'me' }, h('i'));
        me.style.left = leftPct + '%';
        pos.append(l2, me);
      }
      pos.append(h('span', { class: 'l0', text: '4,000 位' }), h('span', { class: 'l1', text: '資格ライン ' + fmt(QUALIFY_RANK) + ' 位' }), h('span', { class: 'l3', text: '1 位' }));
      const attempts = banner.attempts;
      const forcedD = life.forced.D;
      const nextTest = forcedD === 0 || forcedD === 2 ? '22 歳（大学）' : forcedD === 1 ? '19 歳（研修生）' : '19 歳（研修生）／22 歳（大学）';
      const dots = h('span', { class: 'dots' }, [0, 1, 2].map((k) => h('i', { class: k < attempts ? 'on' : '' })));
      const lv = readiness(rank);
      const gauge = h('div', { class: 'gauge', role: 'img', 'aria-label': '仕上がり 3 段階のうち ' + (lv + 1) + ' 段階目：' + READINESS_LABELS[lv] }, [0, 1, 2].map((k) => h('div', { class: k <= lv ? 'on' : '' })));
      const glabel = h('div', { class: 'gauge-l' }, READINESS_LABELS.map((t, k) => (k === lv ? h('b', { text: t }) : h('span', { text: t }))));
      const pro = h('div', { class: 'pro' }, head, h('div', { class: 'pro-b' },
        h('p', { class: 'rule' }, '受験資格：', h('b', { text: '同い年の上位 約 12%（' + fmt(QUALIFY_RANK) + ' 位以内）' })),
        pos,
        h('div', { class: 'row' },
          h('div', { class: 'cell' }, h('span', { class: 'k', text: '挑戦回数' }), h('span', { class: 'v', 'data-col': '' }, dots, h('span', { text: attempts === 0 ? '3 回まで（まだ受験していません）' : attempts + ' 回受験（3 回まで）' }))),
          h('div', { class: 'cell' }, h('span', { class: 'k', text: '次の受験' }), h('span', { class: 'v', text: nextTest }))),
        h('div', {}, h('div', { class: 'sub' }, 'いまの仕上がり：', h('b', { text: READINESS_LABELS[lv] })), gauge, glabel),
        h('p', { class: 'sub', text: '正確な合格の確率は表示しません。' })));
      const am = h('button', { type: 'button', class: 'amcard' }, icon('tr'), h('span', {}, h('b', { text: 'アマ日本一の道もある' }), h('span', { text: '日本アマ・ミッドアマ。プロだけが道じゃない。' })), h('span', { class: 'go', 'aria-hidden': 'true', text: '›' }));
      am.addEventListener('click', () => shell.overlay.modal({ title: 'アマ日本一の道もある', body: 'プロテストに受からなくても、日本アマやミッドアマで頂点に立つ人生があります。進路はテストの結果で決まり、どちらでも人生は続きます。', actions: [{ label: '閉じる', value: true }] }));
      const flow = h('ul', { class: 'flow' }, FLOW.map(([b, s], k) => h('li', {}, h('i', { text: String(k + 1) }), h('div', {}, h('b', { text: b }), h('span', { text: s })))));
      const body = h('div', { class: 'screen-body' }, lifeHeader(life), pro, am, h('div', { class: 'sheet' }, h('div', { class: 'sheet-h' }, h('h3', { text: '受験の流れ' }), h('span', { text: '年表' })), flow));
      const foot = h('div', { class: 'screen-foot' });
      if (auto) foot.append(button({ label: '受験に進む', onClick: () => { state.temp('flow').protestShown = true; return proceed(ctx, S.PROTEST); } }));
      else foot.append(button({ label: 'コースへもどる', kind: 'ghost', onClick: () => router.reset(S.MAIN) }));
      return { el: h('section', { 'aria-label': 'プロ挑戦' }, body, foot) };
    },
  };
}
