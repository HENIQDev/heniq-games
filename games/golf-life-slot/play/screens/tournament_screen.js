// 画面 6 大会結果：リーダーボード（順位がめくれる）・スコアカード・ベストホール。大会・受験を 1 ページずつ、最後に進路・シーズンの要約。
// 順位・スコア・ホールの値は seed から決定的に作る表示用データ（U-3）。ホールインワンの場面は記録されたラウンドの順から当てはめた演出（U-4）。
import { h } from '../ui/dom.js';
import { button, card, errorBox } from '../ui/components.js';
import { fmt } from '../data/display.js';
import { aceEvents, comebackSteps } from '../data/events.js';
import { aceHole, bestLine, buildTournament, fmtScore } from '../data/tournament_gen.js';
import { nextScene } from '../data/flow.js';
import { S } from '../app/screens.js';
import { lifeHeader, svgFrom } from './parts.js';
import { noLifeScreen } from './main_screen.js';
import { stepLine } from './interlude_screen.js';
import { cutFrame } from './rare_cuts.js';

export const ACE_NOTE = 'ホールインワンの回数はゲームの記録です。起きた場面は、記録された試合の順から当てはめた演出です。';

function boardEl(t) {
  const R = t.rounds;
  const cols = '50px 1fr ' + '32px '.repeat(R) + '52px';
  const board = h('div', { class: 'board go', role: 'table', 'aria-label': t.title });
  board.append(h('div', { class: 'bh' }, h('b', { text: 'リーダーボード' }), h('span', { text: 'Par ' + t.par + ' × ' + R + '日間' })));
  const head = h('div', { class: 'bc', role: 'row' }, h('span', { text: '順位' }), h('span', { text: '選手' }), ...Array.from({ length: R }, (_, i) => h('span', { text: (i + 1) + '日' })), h('span', { text: '通算' }));
  head.style.gridTemplateColumns = cols;
  board.append(head);
  t.rows.forEach((r, i) => {
    if (i > 0 && t.gapAfter[i]) board.append(h('div', { class: 'bgap', 'aria-hidden': 'true', text: '・・・' }));
    const rk = h('span', { class: 'rk' });
    if (r.me) rk.append(h('i', { class: 'old', text: t.before + '位' }));
    rk.append(h('b', { class: 'new', text: r.label + '位' }));
    const up = r.me && t.before !== r.rank ? h('span', { class: 'chip-up' + (t.before < r.rank ? ' down' : ''), text: (t.before > r.rank ? '▲' : '▼') + Math.abs(t.before - r.rank) }) : null;
    const nm = h('span', { class: 'nm' }, h('b', { text: r.name }, up), h('small', { text: r.school }));
    const row = h('div', { class: 'br' + (r.me ? ' me' : ''), role: 'row' }, rk, nm, ...r.days.map((d) => h('span', { class: 'd', text: fmtScore(d) })), h('span', { class: 'tot', text: fmtScore(r.total) }));
    row.style.gridTemplateColumns = cols;
    row.style.setProperty('--i', String(i));
    board.append(row);
  });
  board.append(h('div', { class: 'bnote' }, h('span', { text: (R - 1) + '日目終了時 ' + t.before + '位 → 最終 ' + t.me.label + '位' }), t.comeback ? h('span', { class: 'pill', text: '大逆転' }) : null));
  return board;
}

function holeCell(c) {
  const cls = c.kind === 'ace' || c.kind === 'eg' ? 'eg' : c.kind;
  const lab = { par: 'パー', bd: 'バーディー', bg: 'ボギー', eg: 'イーグル', ace: 'ホールインワン' }[c.kind];
  const t = h('div', { class: 't ' + cls, 'aria-label': lab + ' ' + c.strokes }, c.kind === 'par' ? '' : String(c.strokes));
  if (c.kind === 'par') t.textContent = String(c.strokes);
  return h('span', { class: 'cell' }, t);
}

function scorecardEl(t, school) {
  const sc = h('div', { class: 'sc' }, h('span', { class: 'tape' }), h('h3', {}, 'スコアカード', h('small', { text: (school || '') + (school ? '・' : '') + 'あなた' })));
  [[0, 'OUT'], [9, 'IN']].forEach(([off, lab]) => {
    const half = h('div', { class: 'half' });
    half.append(h('div', { class: 'sg' }, h('span', { class: 'h' }), ...Array.from({ length: 9 }, (_, i) => h('span', { class: 'h', text: String(off + i + 1) })), h('span', { class: 'h', text: lab })));
    const pars = t.card[0].holes.slice(off, off + 9).map((x) => x.par);
    half.append(h('div', { class: 'sg' }, h('span', { class: 'p', text: 'Par' }), ...pars.map((p) => h('span', { class: 'p', text: String(p) })), h('span', { class: 'p', text: String(pars.reduce((a, b) => a + b, 0)) })));
    t.card.forEach((c) => {
      const hs = c.holes.slice(off, off + 9);
      half.append(h('div', { class: 'sg' }, h('span', { class: 'rl', text: c.day + '日' }), ...hs.map(holeCell), h('span', { class: 'sm', text: String(hs.reduce((a, x) => a + x.strokes, 0)) })));
    });
    sc.append(half);
  });
  const kinds = new Set(t.card.flatMap((c) => c.holes.map((x) => x.kind)));
  const leg = h('div', { class: 'legend2' });
  const item = (cls, n, txt) => leg.append(h('span', {}, h('span', { class: 't ' + cls, text: n }), txt));
  if (kinds.has('ace')) item('eg', '1', 'ホールインワン');
  if (kinds.has('eg')) item('eg', '3', 'イーグル');
  item('bd', '3', 'バーディー'); item('bg', '5', 'ボギー'); item('par', '', 'パー（空白）');
  sc.append(leg);
  return sc;
}

function bestSvg(b) {
  const par = b.par;
  const fw = par === 3 ? '' : '<ellipse cx="150" cy="120" rx="26" ry="16" fill="#C6E59C"></ellipse>';
  const pts = par === 3 ? [] : par === 4 ? [[170, 128]] : [[120, 140], [200, 112]];
  let line = '', prev = [40, 114];
  const green = [270, 98];
  const stops = pts.concat(b.kind === 'ace' ? [] : [[218, 128]]);
  const path = (a, c) => 'M' + a[0] + ' ' + a[1] + 'Q' + Math.round((a[0] + c[0]) / 2) + ' ' + Math.round(Math.min(a[1], c[1]) - 50) + ' ' + c[0] + ' ' + c[1];
  const target = b.kind === 'ace' ? green : (par === 3 ? [236, 112] : green);
  const seq = (par === 3 ? [] : pts).concat([target]);
  seq.forEach((p, i) => { line += '<path d="' + path(prev, p) + '" fill="none" stroke="' + (i === seq.length - 1 && b.kind !== 'par' ? '#C23B2E' : '#12294A') + '" stroke-width="2.5" stroke-dasharray="5 5"></path><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="#fff" stroke="#12294A" stroke-width="2"></circle>'; prev = p; });
  return svgFrom('<svg viewBox="0 0 334 190" role="img" aria-label="' + b.hole + '番 パー' + par + ' の真上図"><rect width="334" height="190" fill="#A8D672"></rect><path d="M0 0H334V40C250 52 170 36 90 60C50 72 20 66 0 70Z" fill="#7FBF5A" opacity=".55"></path>' + fw + '<ellipse cx="270" cy="96" rx="52" ry="44" fill="#7FD08A" stroke="#2E6B3A" stroke-width="2"></ellipse><ellipse cx="60" cy="30" rx="34" ry="18" fill="#8EC5F5" stroke="#2B6CC4" stroke-width="1.5"></ellipse><rect x="14" y="107" width="26" height="14" rx="4" fill="#2E6B3A"></rect><text x="27" y="119" font-size="12" font-weight="700" fill="#fff" text-anchor="middle">T</text>' + line + '<line x1="270" y1="98" x2="270" y2="66" stroke="#12294A" stroke-width="2"></line><path d="M270 66L290 73L270 80Z" fill="#C23B2E"></path><circle cx="270" cy="98" r="5" fill="#12294A"></circle></svg>');
}

function boardPage(t, school, notes) {
  const page = h('div', { class: 'v2-page' }, h('h1', { class: 'ttl', text: t.title }), h('p', { class: 'sub', text: t.subtitle }), boardEl(t));
  const bo = page.querySelector('.board');
  page.append(h('button', { type: 'button', class: 'replay', onclick: () => { bo.classList.remove('go'); void bo.offsetWidth; bo.classList.add('go'); }, text: '順位をもう一度めくる' }));
  if (t.card) {
    const sc = scorecardEl(t, school);
    const b = t.best;
    sc.append(h('div', { class: 'best' }, h('h4', { text: 'ベストホール：' + b.day + '日目 ' + b.hole + '番 パー' + b.par }), bestSvg(b), h('p', { text: bestLine(b) })));
    page.append(sc);
  }
  for (const n of notes) page.append(h('p', { class: 'hint', text: n }));
  return page;
}

export function tournamentScreen(ctx) {
  return {
    create({ router, params }) {
      const { state } = ctx;
      const life = state.life;
      if (!life) return noLifeScreen(ctx, '大会結果');
      const steps = (params && params.steps) || [];
      const seed = life.seed, forced = life.forced;
      const comebacks = new Set(comebackSteps(seed, life.view));
      const aces = aceEvents(seed, life.view);
      const pages = [];
      let hasAce = false;
      for (const s of steps) {
        if (s.kind === 'stage') {
          const ace = aces.find((a) => a.kind === 'stage' && a.stepIndex === s.i) || null;
          const t = buildTournament(seed, forced, { name: s.name, result: s.result, rounds: s.rounds, comeback: comebacks.has(s.i), ace, stepIndex: s.i });
          if (!t.played) { pages.push(h('div', { class: 'stack' }, h('h1', { class: 'ttl', text: s.name }), h('p', { class: 'sub', text: '今回は出場できませんでした' }), card({ title: '結果', children: [h('p', { class: 'body-s', text: '出場枠に届きませんでした。人生は続きます。' })] }))); continue; }
          if (ace) { hasAce = true; const ah = t.card[ace.day - 1].holes.findIndex((x) => x.kind === 'ace') + 1; pages.push({ cut: { type: 'ace', where: s.name, day: ace.day, hole: ah } }); }
          pages.push(boardPage(t, t.me.school, []));
        } else if (s.kind === 'test') {
          const ace = aces.find((a) => a.kind === 'test' && a.attempt === s.attempt) || null;
          const t = buildTournament(seed, forced, { name: 'プロテスト', result: s.pass ? '合格' : '不合格', passed: s.pass, rounds: 4, attempt: s.attempt, ace: null });
          if (ace) { hasAce = true; pages.push({ cut: { type: 'ace', where: 'プロテスト 受験 ' + s.attempt + ' 回目', day: ace.day, hole: aceHole(seed, 'プロテスト#' + s.attempt, ace.day) + 1 } }); }
          const pg = boardPage(t, '', ace ? [(ace.day) + '日目にホールインワン（受験 ' + s.attempt + ' 回目）'] : []);
          pg.querySelector('.sub').textContent = '受験 ' + s.attempt + ' 回目：' + (s.pass ? '合格' : '不合格') + '（' + t.me.label + '位）';
          pages.push(pg);
        }
      }
      const rest = steps.filter((s) => !['stage', 'test'].includes(s.kind));
      if (rest.length) {
        const seasonSteps = life.view.steps.filter((q) => q.kind === 'season');
        const careerAces = aces.filter((q) => q.kind === 'career' && (life.view.result.pro ? rest.includes(seasonSteps[q.season]) : rest.some((z) => z.kind === 'career')));
        for (const x of careerAces) { hasAce = true; pages.push({ cut: { type: 'ace', where: life.view.result.pro ? 'プロ ' + x.age + '歳のシーズン' : x.age + '歳のころ', day: 1, hole: aceHole(seed, 'career#' + x.h, 1) + 1 } }); }
        const lines = rest.map((s) => {
          const a = aces.find((x) => x.kind === 'career' && ((s.kind === 'season' && x.season !== null && life.view.steps.filter((q) => q.kind === 'season')[x.season] === s)));
          if (a) hasAce = true;
          return stepLine(s) + (a ? '　ホールインワン' : '');
        });
        const extra = careerAces.filter((x) => x.season === null).map((x) => x.age + '歳のころ：ホールインワン');
        pages.push(h('div', { class: 'stack' }, h('h1', { class: 'ttl', text: '進路・シーズンの要約' }), card({ title: 'ここまでの結果', aside: 'シーズンの記録', children: [h('ul', { class: 'stack' }, [...lines, ...extra].map((t) => h('li', { class: 'body-s', text: t })))] })));
      }
      if (!pages.length) pages.push(h('div', {}, errorBox({ title: '表示できる結果がありません' })));
      let idx = 0;
      const body = h('div', { class: 'screen-body' }, lifeHeader(life));
      const holder = h('div', { class: 'stack' });
      const foot = h('div', { class: 'screen-foot' });
      const show = () => {
        const pg = pages[idx];
        if (pg.cut) { holder.replaceChildren(cutFrame(pg.cut, next)); if (ctx.sound) ctx.sound.play('ace'); } else holder.replaceChildren(pg);
        if (hasAce && idx === pages.length - 1 && !pg.cut) holder.append(h('p', { class: 'hint', text: ACE_NOTE }));
        foot.replaceChildren(button({ label: idx < pages.length - 1 ? 'つぎへ' : 'つづける', onClick: next }));
        body.scrollTop = 0;
      };
      const next = async () => {
        if (idx < pages.length - 1) { idx += 1; show(); return; }
        const scene = nextScene(life, true);
        return scene.kind === 'end' ? router.go(S.EPILOGUE) : router.reset(S.MAIN);
      };
      body.append(holder);
      show();
      return { el: h('section', { class: 'v2', 'aria-label': '大会結果' }, body, foot) };
    },
  };
}
