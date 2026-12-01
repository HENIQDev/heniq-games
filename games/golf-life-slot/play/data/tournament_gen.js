// 大会結果の表示用データ（U-3）。seed と大会から決定的に作る（エンジンの記録・ランキング評価には影響しない。保存しない）。仕様：docs/P4_SPEC_U3_U4.md
import { fnv1a } from './hash.js';
import { GIVEN, SCHOOL_PREFIX, SCHOOL_SUFFIX, SURNAMES } from './name_pool.js';
import { affiliation } from './display.js';

export const FIELD = Object.freeze({ 'ジュニア全国': 40, '中学選手権': 60, '高校選手権': 80, '学生選手権': 100, 'プロテスト': 300 });
export const PAR = 72;
// コースのパー配置（OUT 36・IN 36）
export const LAYOUTS = Object.freeze([
  [[4, 4, 3, 5, 4, 4, 3, 5, 4], [4, 5, 4, 4, 3, 4, 5, 3, 4]],
  [[5, 4, 3, 4, 4, 3, 5, 4, 4], [4, 4, 5, 3, 4, 4, 4, 5, 3]],
  [[4, 3, 5, 4, 4, 5, 3, 4, 4], [3, 4, 4, 5, 4, 4, 3, 5, 4]],
]);

export const rnd = (seed, ...keys) => parseInt(fnv1a(seed + ':' + keys.join(':')), 16) / 0x100000000;
const pick = (seed, keys, n) => Math.min(n - 1, Math.floor(rnd(seed, ...keys) * n));

// 結果 → 最終順位の範囲
export function rankBand(result, field, passed) {
  if (result === '優勝') return [1, 1];
  if (result === '入賞') return [2, 5];
  if (result === '上位') return [6, 15];
  if (result === '敗退') return [16, field];
  if (passed === true) return [1, 30];
  if (passed === false) return [31, field];
  return null;
}

export function finalRank(seed, key, band) {
  return band[0] + Math.min(band[1] - band[0], Math.floor(rnd(seed, key, 'rank') * (band[1] - band[0] + 1)));
}

// 順位 1〜upTo の通算（par との差）。上位 5 位は同点なし（単調に増える）。それ以降は、ゆるやかに増える（同点あり＝「T」表示）
export function totals(seed, key, R, upTo) {
  const W = -(3 * R - 1 + pick(seed, [key, 'w'], 3));
  const out = [W];
  for (let k = 2; k <= upTo; k++) {
    const target = W + Math.floor(1.8 * Math.sqrt(k - 1) + (rnd(seed, key, 'jit', k) - 0.5) * 0.9);
    out.push(Math.max(out[k - 2] + (k <= 5 ? 1 : 0), target));
  }
  return out;
}

// 通算を R 日に分ける（各日の合計＝通算）
export function splitRounds(seed, key, total, R) {
  const base = Math.trunc(total / R);
  const days = new Array(R).fill(base);
  let rem = total - base * R;
  const order = [...Array(R).keys()].sort((a, b) => rnd(seed, key, 'ord', a) - rnd(seed, key, 'ord', b));
  for (let i = 0; rem !== 0; i = (i + 1) % R) { days[order[i]] += rem > 0 ? 1 : -1; rem += rem > 0 ? -1 : 1; }
  if (R >= 2 && rnd(seed, key, 'pair') < 0.7) {
    const i = pick(seed, [key, 'pi'], R), j = (i + 1 + pick(seed, [key, 'pj'], R - 1)) % R;
    if (Math.abs(days[i] + 1) <= 6 && Math.abs(days[j] - 1) <= 6) { days[i] += 1; days[j] -= 1; }
  }
  return days;
}

export function fmtScore(n) { return n === 0 ? '±0' : n > 0 ? '+' + n : '−' + Math.abs(n); }

export function layoutOf(seed, key) {
  const l = LAYOUTS[pick(seed, [key, 'layout'], LAYOUTS.length)];
  return [...l[0], ...l[1]];
}

// 1 日のホールごとの打数（par との差の配置）。合計＝dayScore。ace（ホール番号）があれば、そのパー 3 を 1 打（−2）にして、合計を保つ
export function holeDeltas(seed, key, day, dayScore, pars, ace) {
  const d = new Array(18).fill(0);
  if (ace !== undefined && ace !== null) d[ace] = -2;
  const order = [...Array(18).keys()].filter((i) => i !== ace).sort((a, b) => rnd(seed, key, 'h', day, a) - rnd(seed, key, 'h', day, b));
  let need = dayScore - (ace !== undefined && ace !== null ? -2 : 0), used = 0;
  const sign = need >= 0 ? 1 : -1;
  for (let n = 0; need !== 0 && n < order.length * 2; n++) { d[order[n % order.length]] += sign; need -= sign; }
  used = Math.min(order.length, Math.abs(dayScore) + 0);
  // 自然なばらつき：−1 と +1 を対で足す（合計は変わらない）
  const pairs = pick(seed, [key, 'np', day], 3);
  for (let p = 0; p < pairs && used + 1 < order.length; p++) { d[order[used++]] -= 1; d[order[used++]] += 1; }
  return d;
}

// ホールインワンのホール（パー 3 のうちの 1 つ。seed・大会・日から決定的）
export function aceHole(seed, key, day) {
  const pars = layoutOf(seed, key);
  const par3 = pars.map((p, i) => (p === 3 ? i : -1)).filter((i) => i >= 0);
  return par3[pick(seed, [key, 'ace', day - 1], par3.length)];
}

export function kindOf(delta, strokes) {
  if (strokes === 1) return 'ace';
  return delta <= -2 ? 'eg' : delta === -1 ? 'bd' : delta === 0 ? 'par' : 'bg';
}

export function opponentName(seed, key, rank, used) {
  for (let t = 0; t < 20; t++) {
    const s = SURNAMES[pick(seed, [key, 'sn', rank, t], SURNAMES.length)], g = GIVEN[pick(seed, [key, 'gn', rank, t], GIVEN.length)];
    const n = s + ' ' + g;
    if (!used.has(n)) { used.add(n); return n; }
  }
  return SURNAMES[rank % SURNAMES.length] + ' ' + GIVEN[(rank * 7) % GIVEN.length];
}

export function schoolName(seed, key, rank, name) {
  return SCHOOL_PREFIX[pick(seed, [key, 'sc', rank], SCHOOL_PREFIX.length)] + SCHOOL_SUFFIX[name];
}

// 自分の所属（選んだ分かれ道から。選んでいなければ空）
export function mySchool(seed, name, forced) {
  const pre = SCHOOL_PREFIX[pick(seed, [name, 'mine'], SCHOOL_PREFIX.length)];
  if (name === 'ジュニア全国') return forced.A === 0 ? pre + 'ジュニアクラブ' : forced.A === 1 ? '地元の練習場' : '';
  if (name === '中学選手権') return forced.B === 0 ? pre + '中学校' : forced.B === 1 ? '個人参加' : '';
  if (name === '高校選手権') return forced.C === 0 ? pre + '高校（強豪校）' : forced.C === 1 ? pre + '高校' : '';
  if (name === '学生選手権') return forced.D === 0 ? pre + '大学' : forced.D === 1 ? '研修生' : '';
  return '';
}

// 掲示板・スコアカード・ベストホールを作る。
//   spec: {name（大会名）, result（優勝/入賞/上位/敗退/出場せず。受験は passed）, rounds, passed, comeback（大逆転か）, ace:{day, ...}|null, stepIndex}
export function buildTournament(seed, forced, spec) {
  const { name, result, rounds: R } = spec;
  const key = name + '#' + (spec.stepIndex ?? spec.attempt ?? 0);
  const field = FIELD[name] ?? 100;
  const band = rankBand(result, field, spec.passed);
  const title = name === 'プロテスト' ? 'プロテスト 最終日' : name + ' 最終結果';
  if (!band) return { name, title, key, played: false, rounds: R };
  const rank = finalRank(seed, key, band);
  const upTo = Math.min(field, Math.max(8, rank + 2));
  const tot = totals(seed, key, R, upTo);
  const used = new Set();
  const rows = [];
  const labelOf = (k) => { let st = k; while (st > 1 && tot[st - 2] === tot[k - 1]) st -= 1; const tie = (k < upTo && tot[k] === tot[k - 1]) || st !== k; return (tie ? 'T' : '') + st; };
  for (let k = 1; k <= upTo; k++) {
    const me = k === rank;
    rows.push({ rank: k, label: labelOf(k), me, name: me ? 'あなた' : opponentName(seed, key, k, used), school: me ? mySchool(seed, name, forced) : schoolName(seed, key, k, name), total: tot[k - 1], days: splitRounds(seed, key, tot[k - 1], R) });
  }
  // (R−1) 日目終了時の順位（大逆転ならずっと下から）
  const before = spec.comeback ? Math.min(field, rank + 4 + pick(seed, [key, 'cb'], 5)) : Math.max(1, Math.min(field, rank + pick(seed, [key, 'bf'], 5) - 2));
  const me = rows[rank - 1];
  // 表示する行：上位 5 位＋自分（6 位以下なら、区切りと自分の前後 1 行）
  const show = new Set([1, 2, 3, 4, 5]);
  [rank - 1, rank, rank + 1].forEach((r) => { if (r >= 1 && r <= upTo) show.add(r); });
  const list = [...show].sort((a, b) => a - b);
  // スコアカード（自分の各日）
  const pars = layoutOf(seed, key);
  const par3 = pars.map((p, i) => (p === 3 ? i : -1)).filter((i) => i >= 0);
  const card = me.days.map((score, di) => {
    const ace = spec.ace && spec.ace.day === di + 1 ? aceHole(seed, key, di + 1) : null;
    const dl = holeDeltas(seed, key, di + 1, score, pars, ace);
    const holes = dl.map((x, i) => { const strokes = pars[i] + x; return { par: pars[i], strokes, delta: x, kind: kindOf(x, strokes) }; });
    return { day: di + 1, score, holes, out: holes.slice(0, 9).reduce((a, h) => a + h.strokes, 0), in: holes.slice(9).reduce((a, h) => a + h.strokes, 0) };
  });
  // ベストホール：ホールインワン→最終日で最も良いホール→ほかの日
  let best = null;
  const cands = [];
  card.forEach((c, di) => c.holes.forEach((h, i) => cands.push({ day: di + 1, hole: i + 1, ...h })));
  const aceCand = cands.find((c) => c.kind === 'ace');
  if (aceCand) best = aceCand;
  else {
    const lastDay = cands.filter((c) => c.day === R);
    const pool = lastDay.some((c) => c.delta < 0) ? lastDay : cands;
    const minD = Math.min(...pool.map((c) => c.delta));
    const tied = pool.filter((c) => c.delta === minD);
    best = tied[pick(seed, [key, 'best'], tied.length)];
  }
  return { name, title, key, played: true, rounds: R, par: PAR, field, rank, before, comeback: !!spec.comeback, rows: list.map((r) => rows[r - 1]), gapAfter: list.map((r, i) => (i > 0 && r - list[i - 1] > 1)), me, subtitle: R + '日間 通算 ' + fmtScore(me.total) + '・' + me.label + '位（' + me.days.map((d, i) => (i + 1) + '日目 ' + fmtScore(d)).join('／') + '）', card, best, ace: spec.ace || null, passed: spec.passed };
}

export function bestLine(best) {
  const p = best.par, d = best.delta;
  if (best.kind === 'ace') return '1 打目がそのままカップへ入りました';
  if (d <= -2) return 'ティーショットからの流れで、イーグルを決めました';
  if (d === -1) return p === 3 ? 'ティーショットをピンそばへ。パットを沈めてバーディー' : p === 4 ? '2 打目をピンそばへ。パットを沈めてバーディー' : '3 打目をピンそばへ。パットを沈めてバーディー';
  return 'パーでしのぎました';
}
