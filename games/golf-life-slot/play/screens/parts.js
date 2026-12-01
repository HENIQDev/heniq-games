// 画面 1〜5 の部品（承認済みUIの markup と class をそのまま使う）。文字は textContent、数値だけ SVG の文字列に入れる。
import { h, icon } from '../ui/dom.js';
import { shotPill } from '../ui/components.js';
import { ABILITIES, STAGE_NAMES, abilityGrade, affiliation, ageAt, fmt, initialAbilities, lifeStageIndex, spinsConsumed } from '../data/display.js';
import { COHORT, QUALIFY_RANK } from '../data/derive.js';

export function svgFrom(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}
const n1 = (v) => (Math.round(v * 100) / 100).toString();

// ---- 人生バー（画面上部）。名前は「あなた」、利き手は出さない（U-13） ----
export function lifeHeader(life, name = 'あなた') {
  const i = lifeStageIndex(life.view, life.pos);
  const age = ageAt(life.view, life.pos);
  const club = affiliation(life.forced);
  const done = STAGE_NAMES.slice(0, i), rest = STAGE_NAMES.slice(i + 1);
  const label = '人生の段階：6 段階のうち ' + (i + 1) + ' つ目（' + STAGE_NAMES[i] + '）。' + (done.length ? done.join('と') + 'は終了、' : '') + (rest.length ? rest.join('・') + 'はこれから' : '人生はここまで');
  const holes = h('div', { class: 'holes', role: 'img', 'aria-label': label });
  STAGE_NAMES.forEach((_, k) => holes.append(h('i', { class: k < i ? '' : k === i ? 'now' : 'rest' }, k === i ? icon('fl', 'flag') : null)));
  return h('div', { class: 'life' },
    h('div', { class: 'life-top' }, h('div', { class: 'life-name' }, name, age !== null ? h('small', { text: age + ' 歳' }) : null), h('div', { class: 'life-club', text: club })),
    holes,
    h('div', { class: 'holes-lbl' }, h('span', { text: STAGE_NAMES[0] }), h('span', {}, h('b', { text: STAGE_NAMES[i] }), (age !== null ? '・' + age + ' 歳' : '') + '（' + (i + 1) + '/6）'), h('span', { text: STAGE_NAMES[5] })));
}

// ---- プロテストの帯（U-5：承認済みの文言＋資格ライン外の状態） ----
export function proBar(banner, onClick) {
  let title, sub;
  if (banner.state === 'ok') { title = 'プロテスト　受験資格あり'; sub = fmt(banner.rank) + ' 位／資格ライン ' + fmt(QUALIFY_RANK) + ' 位以内'; }
  else if (banner.state === 'out') { title = 'プロテスト　あと ' + fmt(banner.short) + ' 位で資格ライン'; sub = fmt(banner.rank) + ' 位／資格ライン ' + fmt(QUALIFY_RANK) + ' 位以内'; }
  else { title = 'プロテスト'; sub = '資格ライン ' + fmt(QUALIFY_RANK) + ' 位以内'; }
  const dots = h('span', { class: 'dots', 'aria-label': '挑戦 ' + banner.attempts + ' 回（3 回まで）' }, [0, 1, 2].map((k) => h('i', { class: k < banner.attempts ? 'on' : '' })));
  const b = h('button', { type: 'button', class: 'probar' }, icon('fl'), h('span', { class: 'grow' }, h('b', { text: title }), h('span', { text: sub })), dots, h('span', { class: 'go', 'aria-hidden': 'true', text: '›' }));
  b.addEventListener('click', onClick);
  return b;
}

// ---- コース真上図（画面 1：旗とティーのボール／画面 2：6 打の飛球線と着弾は shots.js が重ねる） ----
export function flagMarkup(flag) {
  return '<ellipse cx="' + flag.x + '" cy="56" rx="5.5" ry="3.2" fill="#12294A"/><line x1="' + flag.x + '" y1="56" x2="' + flag.x + '" y2="28" stroke="#12294A" stroke-width="2" stroke-linecap="round"/><path class="flagwave" d="M' + flag.x + ',28 L' + (flag.x + 19) + ',34 L' + flag.x + ',41 Z" fill="#C23B2E" stroke="#fff" stroke-width="1"/>';
}

export function courseMain(info, holeNo) {
  const fx = info.flag.x;
  const guide = '<path d="M180,288 Q' + (172 + (fx - 208) / 3) + ',170 ' + (fx - 3) + ',70" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="3 7" stroke-linecap="round" opacity=".85"/>';
  const svg = svgFrom('<svg class="cv" viewBox="0 0 358 320" role="img" aria-label="' + holeNo + '番ホールの真上図。手前のティーから奥のグリーンへ"><use href="#course" width="358" height="320"></use>' + guide + flagMarkup(info.flag) + '<circle class="ballidle" cx="180" cy="296" r="5.5" fill="#fff" stroke="#12294A" stroke-width="1.6"></circle></svg>');
  const sun = h('div', { class: 'tag-sun' }, icon('sun'), info.time);
  return h('div', { class: 'course' }, svg, h('div', { class: 'tag-hole' }, '第 ' + holeNo + ' ホール', h('span', { text: 'パー ' + info.par + '・' + info.yards + 'y' })), sun);
}

// ---- 順位札と折れ線（U-15：進路が決まったあとは「進路が決まった時の順位」。現在の順位とは言わない） ----
export function sparkSvg({ history, w, h: hh, labels }) {
  const pts = history;
  if (pts.length < 2) return null;
  const ranks = pts.map((p) => p.rank);
  const lo = Math.log(Math.min(Math.min(...ranks), QUALIFY_RANK) * 0.7), hi = Math.log(Math.max(...ranks) * 1.05);
  const top = labels ? 14 : 6, bottom = hh - (labels ? 18 : 6);
  const x = (k) => (labels ? 8 : 4) + (k * (w - (labels ? 16 : 8))) / (pts.length - 1);
  const y = (r) => top + ((Math.log(r) - lo) / (hi - lo)) * (bottom - top);
  const xy = pts.map((p, k) => n1(x(k)) + ',' + n1(y(p.rank)));
  let s = '<svg class="spark" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '" role="img" aria-label="同い年の中での順位の変化。最新は ' + fmt(ranks[ranks.length - 1]) + ' 位">';
  if (labels) {
    const qy = y(QUALIFY_RANK);
    if (qy > top - 2 && qy < bottom + 2) s += '<line class="q" x1="8" x2="' + (w - 8) + '" y1="' + n1(qy) + '" y2="' + n1(qy) + '"/><text class="qt" x="10" y="' + n1(qy - 4) + '" text-anchor="start">資格ライン ' + fmt(QUALIFY_RANK) + '位</text>';
  }
  s += '<polygon class="area" points="' + xy.join(' ') + ' ' + n1(x(pts.length - 1)) + ',' + (bottom + 2) + ' ' + n1(x(0)) + ',' + (bottom + 2) + '"/><polyline class="ln" points="' + xy.join(' ') + '"/>';
  pts.forEach((p, k) => { s += '<circle class="pt' + (k === pts.length - 1 ? ' now' : '') + '" cx="' + n1(x(k)) + '" cy="' + n1(y(p.rank)) + '" r="' + (k === pts.length - 1 ? 4 : 3) + '"/>'; });
  if (labels) {
    const last = pts.length - 1;
    s += '<text class="b" x="' + n1(Math.min(x(last), w - 8)) + '" y="' + n1(Math.max(11, y(pts[last].rank) - 9)) + '" text-anchor="end">' + fmt(pts[last].rank) + '位</text>';
    const every = Math.ceil(pts.length / 6);
    pts.forEach((p, k) => { if (k % every === 0 || k === last) s += '<text x="' + n1(x(k)) + '" y="' + (hh - 1) + '" text-anchor="' + (k === 0 ? 'start' : k === last ? 'end' : 'middle') + '">' + (p.age === null || p.age === undefined ? '' : p.age + '歳') + '</text>'; });
  }
  return svgFrom(s + '</svg>');
}

export function rankPlate(info, { spark = true } = {}) {
  const cap = (t) => h('span', { class: 'cap', text: t });
  let left, right;
  if (info.kind === 'none') {
    left = h('div', { class: 'l' }, cap('同い年 ' + fmt(COHORT) + ' 人中'), h('span', { class: 'big', text: '—' }));
    right = h('div', { class: 'r' }, cap('ティーアップで計測します'));
  } else if (info.kind === 'career') {
    left = h('div', { class: 'l' }, cap('進路が決まった時の順位'), h('span', { class: 'big' }, fmt(info.rank), h('small', { text: '位' })));
    right = h('div', { class: 'r' }, cap('同い年 ' + fmt(COHORT) + ' 人中'));
  } else {
    left = h('div', { class: 'l' }, cap('同い年 ' + fmt(COHORT) + ' 人中'), h('span', { class: 'big' }, fmt(info.rank), h('small', { text: '位' })));
    const r = h('div', { class: 'r' });
    if (info.delta !== null) {
      r.append(info.delta > 0 ? h('span', { class: 'up' }, h('span', { 'aria-hidden': 'true', text: '▲' }), fmt(info.delta) + ' 上昇')
        : info.delta < 0 ? h('span', { class: 'up down' }, h('span', { 'aria-hidden': 'true', text: '▼' }), fmt(-info.delta) + ' 下降')
          : h('span', { class: 'up down', text: '変わらず' }));
      r.append(cap('昨年 ' + fmt(info.prevRank) + ' 位'));
    } else r.append(cap('はじめての計測'));
    right = r;
  }
  const plate = h('div', { class: 'plate' }, left, right);
  if (spark && info.history.length >= 2) plate.append(sparkSvg({ history: info.history.slice(-5), w: 76, h: 44, labels: false }));
  return plate;
}

// ---- クラブ 6 本 ----
export function clubBag(sk, total) {
  const bag = h('div', { class: 'bag', role: 'list' });
  ABILITIES.forEach((a, k) => {
    const g = abilityGrade(sk[k]);
    bag.append(h('div', { class: 'club', role: 'listitem', 'aria-label': a.name + ' ' + sk[k] + '、等級 ' + g }, icon(a.icon), h('span', { class: 'nm', text: a.name }), h('b', { text: String(sk[k]) }), h('span', { class: 'rk', text: g })));
  });
  return h('div', { class: 'sheet' }, h('div', { class: 'sheet-h' }, h('h3', { text: 'クラブ 6 本' }), h('span', {}, '総合 ', h('b', { class: 'big-num', text: String(total) }), '（6 能力の合計）')), bag);
}

// 回転ごとの能力値（直前の回転との差は有効な差：上限・下限で切れた分は含めない）
export function skBefore(view, step) {
  const spins = view.steps.filter((s) => s.kind === 'spin');
  const k = spins.indexOf(step);
  if (k > 0) return spins[k - 1].sk;
  return initialAbilities(view.result.seed);          // 最初の回転：エンジンの初期値の規則から導く
}

export function currentSk(life) {
  const played = spinsConsumed(life.view, life.pos);
  if (played.length) return played[played.length - 1].sk;
  return initialAbilities(life.view.result.seed);
}

export function tierPill(tier, delta) { return shotPill(tier, delta); }
