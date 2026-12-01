// エンジンの結果から、画面表示用の値を導く（エンジンは変更しない。表示用であり、エンジンの記録ではない）。
import { bisectLeft, pyRound } from '../engine_v2/mathx.js';
import { N_COHORT, PRM } from '../engine_v2/params.js';

export const COHORT = N_COHORT;                                   // 同い年の競技ゴルファー数（ゲーム上の仮定）
export const QUALIFY_RANK = Math.floor(COHORT * (1 - PRM.apply_q) + 1e-9);   // プロテストを受けられる順位（上位 12% ＝ 2,400 位）

// 回転ごとの同い年の順位。校正表の回転別の分布（tot_sorted[min(i, 23)]）を使う（エンジンの合否判定 pctNow と同じ表）。
// 表が空の回転（16 回転目以降）は null（U-15。画面側の扱いは P3 で決める）。
export function cohortRank(cal, spinIndex, total) {
  const tab = cal && cal.tot_sorted;
  if (!tab || tab.length === 0) return null;
  const arr = tab[Math.min(spinIndex, tab.length - 1)];
  if (!arr || arr.length === 0) return null;
  const pct = bisectLeft(arr, total) / arr.length;
  return Math.max(1, pyRound(COHORT * (1 - pct)));
}

// 生涯優勝合計と「伝説級」（通常ツアー＋メジャー ≥ 100。表示専用）
export function lifetimeWins(L) {
  return (L.wins || 0) + (L.majors || 0);
}
export function isLegend(L) {
  return lifetimeWins(L) >= 100;
}
