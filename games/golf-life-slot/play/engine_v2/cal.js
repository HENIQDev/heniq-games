// 較正表（calibrate）：同い年の分布・大会の基準・プロテストの合格ライン・場の強さなど。試算コードの calibrate() と同じ手順。
// 製品では、この結果を「配布する定数表」として固定する想定（ここでは検証のため、実行して作る）。
import { PRM } from './params.js';
import { simulateLife, Pof } from './life.js';
import { sum } from './mathx.js';

const numSort = (arr) => Array.from(Float64Array.from(arr).sort());

export function calibrate(seed, n = 12000) {
  const cal = { thr: 1e9 };
  let Ls = [];
  for (let i = 0; i < n; i++) Ls.push(simulateLife(seed * 100003 + i, null, cal));
  const ps = Ls.map((L) => Pof(L.sk));
  const mu = sum(ps) / ps.length;
  const sd = Math.sqrt(sum(ps.map((p) => (p - mu) * (p - mu))) / ps.length);
  cal.stg_mu = { 'ジュニア全国': mu * 0.45, '中学選手権': mu * 0.62, '高校選手権': mu * 0.80, '学生選手権': mu * 0.95 };
  cal.stg_sd = { 'ジュニア全国': sd * 0.5, '中学選手権': sd * 0.6, '高校選手権': sd * 0.8, '学生選手権': sd * 0.95 };
  cal.tot_sorted = [];
  for (let i = 0; i < 24; i++) cal.tot_sorted.push(numSort(Ls.filter((L) => L.ptotals.length > i).map((L) => L.ptotals[i])));
  // プロテストの合格ライン：保存した得点から二分探索
  Ls = [];
  for (let i = 0; i < n * 2; i++) Ls.push(simulateLife(seed * 100003 + i, null, cal));
  const scores = Ls.map((L) => L.test_scores || [0]);
  let lo = 0.0, hi = 1.3;
  for (let it = 0; it < 40; it++) {
    const mid = (lo + hi) / 2;
    let cnt = 0;
    for (const s of scores) { for (const v of s) if (v > mid) { cnt++; break; } }
    const rate = cnt / scores.length;
    if (rate > PRM.pro_target) lo = mid; else hi = mid;
  }
  cal.thr = (lo + hi) / 2;
  Ls = [];
  for (let i = 0; i < n * 2; i++) Ls.push(simulateLife(seed * 100003 + i, null, cal));
  const pros = Ls.filter((L) => L.pro);
  cal.mu_dom = pros.length ? sum(pros.map((L) => sum(L.seasonP.map((x) => x[1])) / L.seasonP.length)) / Math.max(1, pros.length) - 1.0 : 60.0;
  cal.pro_rate_cal = pros.length / Ls.length;
  const ams = numSort(Ls.filter((L) => !L.pro).map((L) => Pof(L.sk)));
  cal.mu_am = ams[Math.trunc(0.5 * ams.length)];
  cal.am_sorted = ams;
  cal.all_sorted = numSort(Ls.map((L) => sum(L.sk)));
  return cal;
}
