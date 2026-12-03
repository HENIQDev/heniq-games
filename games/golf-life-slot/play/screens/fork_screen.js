// 画面 4 分かれ道：2 つの道を 4 軸で比べる。選ぶ → 確認する（確定）の 2 段階。確定は P1 の choose（すでに進んだ部分が変わる選択は拒否される）。
import { h, icon } from '../ui/dom.js';
import { button, errorBox } from '../ui/components.js';
import { ABILITIES, rankInfo } from '../data/display.js';
import { AXES, FORKS, FORK_NOTE, FORK_NOTE_V3, FORK_NOTE_V4, FORK_SUB, FORK_SUB_V4, TILT_NONE, forkDef } from '../data/forks.js';
import { S } from '../app/screens.js';
import { lifeHeader } from './parts.js';
import { noLifeScreen } from './main_screen.js';

function forkCard(key, idx, opt, selected, onSelect, tab) {
  const letter = idx === 0 ? 'A' : 'B';
  const meters = h('div', { class: 'meters' });
  AXES.forEach((a, k) => {
    const v = opt.axes[k];
    const seg = h('div', { class: 'seg ' + a.cls, role: 'img', 'aria-label': a.name + ' ' + v + ' / 5' }, [0, 1, 2, 3, 4].map((j) => h('i', { class: j < v ? 'on' : '' })));
    meters.append(h('div', { class: 'mt' }, h('span', { class: 'lbl' }, icon(a.icon), a.name), seg, h('span', { class: 'vv', text: v + ' / 5' })));
  });
  const tags = h('div', { class: 'tags' }, opt.style ? [h('span', { class: 'lb', text: '型' }), h('span', { class: 'tag style', text: opt.style })] : null, h('span', { class: 'lb', text: '伸びやすい能力' }),
    opt.tilt ? opt.tilt.map((t) => h('span', { class: 'tag', text: ABILITIES[t].name })) : h('span', { class: 'tag', text: TILT_NONE }));
  const card = h('div', { class: 'fork' + (selected ? ' is-sel' : ''), role: 'radio', tabindex: tab ? '0' : '-1', 'aria-checked': selected ? 'true' : 'false', 'aria-label': letter + '：' + opt.label },
    h('div', { class: 'fork-h' }, h('span', { class: 'lt', text: letter }), h('h4', { text: opt.label }), h('span', { class: 'sel' }, icon('ck'), '選択中')),
    meters, tags, h('p', { class: 'scout' }, h('small', { text: opt.who }), opt.line));
  card.addEventListener('click', () => onSelect(idx));
  return card;
}

// v4 の選択肢カード：型・特徴・メリット・デメリット・向いている人（ことばだけ。結果の数字は出さない）
function forkCard4(idx, opt, selected, onSelect, tab) {
  const letter = 'ABC'[idx];
  const card = h('div', { class: 'fork fork4' + (selected ? ' is-sel' : ''), role: 'radio', tabindex: tab ? '0' : '-1', 'aria-checked': selected ? 'true' : 'false', 'aria-label': letter + '：' + opt.label + '（' + opt.style + '）' },
    h('div', { class: 'fork-h' }, h('span', { class: 'lt', text: letter }), h('h4', { text: opt.label }), h('span', { class: 'sel' }, icon('ck'), '選択中')),
    h('div', { class: 'tags' }, h('span', { class: 'lb', text: '型' }), h('span', { class: 'tag style', text: opt.style })),
    h('p', { class: 'f4-feat', text: opt.feature }),
    h('dl', { class: 'f4' }, h('dt', { class: 'g', text: 'メリット' }), h('dd', { text: opt.merit }), h('dt', { class: 'r', text: 'デメリット' }), h('dd', { text: opt.demerit }), h('dt', { text: '向いている人' }), h('dd', { text: opt.suited })),
    h('p', { class: 'scout' }, h('small', { text: opt.who }), opt.line));
  card.addEventListener('click', () => onSelect(idx));
  return card;
}

// いまの状況（見えている情報だけ：同い年の中での位置・調子）。選択肢との相性を考える手がかり
function situation(life, key) {
  const parts = [];
  if (key === 'A') {
    const sp0 = life.view.steps.find((s) => s.kind === 'spin');
    if (sp0 && sp0.sk && sp0.inc) {
      const sk0 = sp0.sk.map((v, i) => v - sp0.inc[i]);
      const gap = (Math.max(...sk0) - Math.min(...sk0)) / Math.max(1, sk0.reduce((a, b) => a + b, 0) / 6);
      parts.push('能力のバランス：' + (gap < 0.85 ? '整っている' : gap < 1.2 ? 'ややばらつきがある' : '得意と苦手がはっきりしている'));
    }
  }
  if (key === 'B' || key === 'C' || key === 'D') {
    const info = rankInfo(life.view, life.pos);
    if (info.rank !== null && info.rank !== undefined) { const f = info.rank / 20000; parts.push('同い年の中での位置：' + (f < 0.25 ? '上位' : f < 0.6 ? '中位' : '下位')); }
  }
  if (key === 'F') {
    const sp = life.view.steps.slice(0, life.pos).filter((s) => s.kind === 'spin');
    const st = sp.length ? sp[sp.length - 1].state : null;
    parts.push('いまの調子：' + (!st ? '普通' : st.slump > 0 ? 'スランプ中' : st.inj > 0 ? '怪我の影響あり' : st.zone > 0 ? '絶好調' : '普通'));
    const info = rankInfo(life.view, life.pos);
    if (info.rank !== null && info.rank !== undefined) { const f = info.rank / 20000; parts.push('同い年の中での位置：' + (f < 0.25 ? '上位' : f < 0.6 ? '中位' : '下位')); }
  }
  return parts.length ? h('p', { class: 'sit', text: 'いまの状況｜' + parts.join('　') }) : null;
}

export function forkScreen(ctx) {
  return {
    create({ router, params }) {
      const { state, shell } = ctx;
      const life = state.life;
      const key = params && params.key;
      if (!life || !FORKS[key]) return noLifeScreen(ctx, '分かれ道');
      const def = forkDef(key, life.engineId);
      const v4 = life.engineId === 'v4';
      let sel = null, busy = false;
      const cards = h('div', { class: 'stack', role: 'radiogroup', 'aria-label': def.question });
      const steps = h('div', { class: 'steps' });
      const foot = h('div', { class: 'screen-foot' });
      const err = h('div', { 'aria-live': 'polite' });
      const confirmBtn = () => button({
        label: sel === null ? '道を選んでください' : def.options[sel].confirm, disabled: sel === null, lockMs: 600,
        onClick: async () => {
          if (busy || sel === null) return;
          busy = true;
          if (ctx.sound) ctx.sound.play('confirm');
          try {
            state.choose(key, sel);                   // 拒否されると例外（状態は元のまま）
          } catch (e) {
            err.replaceChildren(errorBox({ title: 'この道は選べませんでした', body: e.code === 'PAST_CHANGED' ? 'すでに進んだ部分が変わってしまうため、選べません。' : '選択を確定できませんでした。' }));
            busy = false;
            return;
          }
          await router.reset(S.MAIN);
        },
      });
      const render = () => {
        cards.replaceChildren(...def.options.map((o, i) => (v4 ? forkCard4 : forkCard.bind(null, key))(i, o, sel === i, (k) => { sel = k; if (ctx.sound) ctx.sound.play('tap'); render(); }, sel === i || (sel === null && i === 0))));
        steps.replaceChildren(h('b', { class: sel === null ? 'on' : '', text: '① 道を選ぶ' }), '→', h('b', { class: sel === null ? '' : 'on', text: '② 確認する' }));
        foot.replaceChildren(confirmBtn());
      };
      render();
      // キーボード：矢印で選択を移す
      cards.addEventListener('keydown', (ev) => {
        const k = ev.key;
        if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp' || k === ' ' || k === 'Enter') {
          ev.preventDefault();
          if (k === ' ' || k === 'Enter') { const f = ev.target.closest('.fork'); if (f) f.click(); return; }
          const n = def.options.length, back = k === 'ArrowLeft' || k === 'ArrowUp';
          sel = sel === null ? (back ? n - 1 : 0) : (sel + (back ? n - 1 : 1)) % n;
          render();
          cards.querySelector('.fork.is-sel').focus();
        }
      });
      const sit = v4 ? situation(life, key) : null;
      const body = h('div', { class: 'screen-body' }, lifeHeader(life), h('div', { class: 'hl' }, h('h3', { class: 'fork-q', text: def.question }), h('p', { class: 'hsub', text: v4 ? FORK_SUB_V4 : FORK_SUB })),
        sit, cards, h('p', { class: 'memo', text: v4 ? FORK_NOTE_V4 : life.engineId === 'v3' ? FORK_NOTE_V3 : FORK_NOTE }), steps, err);
      return { el: h('section', { 'aria-label': '分かれ道' }, body, foot) };
    },
  };
}
