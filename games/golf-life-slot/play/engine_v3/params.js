// エンジン v3 の係数。v2（engine_v2/）を原本のまま残し、v2 の係数を複製して、バランス改善に必要な項目だけを上書きする。
// 乱数配列の割り当て（OFF・NU）・集団の人数・プロの目標率・イベントの確率は v2 と同じ（画面側の派生データ events/derive が v2 の定数を使うため。テストで同値を確認）。
import * as V2 from '../engine_v2/params.js';

export const AB = V2.AB;
export const W_P = V2.W_P;
export const TIER_BETA = V2.TIER_BETA;
export const TIER_RNG = V2.TIER_RNG;
export const SETTING_P = V2.SETTING_P;
export const N_COHORT = V2.N_COHORT;
export const OFF = V2.OFF;
export const NU = V2.NU;
export const CSTR = V2.CSTR;
export const STAGE_WEIGHT = V2.STAGE_WEIGHT;
export const RESULT_POINTS = V2.RESULT_POINTS;
export const RESULT_EXP = V2.RESULT_EXP;
export const TOP_TITLES_BY_ABILITY = V2.TOP_TITLES_BY_ABILITY;
export const FORK_KEYS = V2.FORK_KEYS;
export const PRO_BLOCKS = V2.PRO_BLOCKS;
export const AMATEUR_BLOCKS = V2.AMATEUR_BLOCKS;

// ---- v3 で変えた項目 ----
// ① 成長の底上げ：高い段階（パーオン以上＝段階 3〜6）の出やすさ ×1.2
export const GROWTH_UP = 1.12;       // 最初は 1.2 で試算 → 3,000〜20,000 シードの比較で、ランク分布の目標（S 約 3%・A 約 10%・D 約 37%）に合わせて調整
export const TIER_W = V2.TIER_W.map((w, k) => (k >= 3 ? w * GROWTH_UP : w));
// ② 才能（設定）の差を 0.6 倍に圧縮
export const SETTING_X = V2.SETTING_X.map((x) => x * 0.6);
// ③ 係数の上書き（加齢の下り坂は 55 から。アマの実績の起きやすさ。挽回の追い風）
export const PRM = {
  ...V2.PRM,
  dim_start: 55,
  club_p: 0.45, nat_p: 0.45, nat_q: 0.975, mid_p: 0.30, mid_q: 0.93,
  rebound_x: 0.30, rebound_len: 2,         // 怪我・スランプが明けた直後の追い風
  catchup_x: 0.12, catchup_below: 0.40,    // 同い年の中の位置が下位 40% 未満のとき、最大で追い風 +0.12（下がるほど強い）
  coach_bloom_p: 0.433, coach_bloom_x: 0.30, coach_fail_x: -0.15,   // 指導者を替える賭け
};
// ④ 分かれ道の型（安定・成長・挑戦）。spr＝ばらつき（＋で大きく・−で小さく）／tp＝成長の時間軸（＋で後半寄り・−で前半寄り）／x＝追い風
//    各 2 択の平均ポイントがそろうよう、x を 64 通りの比較（analysis/balance/v3_calibrate.mjs）で調整した値
export const FORK = {
  A: [{ ...V2.FORK.A[0], x: 0.154, tp: 0.18, spr: 0.0 },           // 育成クラブ＝成長型（序盤は苦しく、中盤から強い）
      { ...V2.FORK.A[1], x: -0.034, tp: 0.0, spr: -0.35 }],         // 地元の練習場＝安定型
  B: [{ ...V2.FORK.B[0], x: 0.036, spr: -0.30, tp: 0.0 },          // ゴルフ部＝安定型
      { ...V2.FORK.B[1], x: 0.114, spr: 0.45, tp: 0.0 }],          // 個人遠征＝挑戦型
  C: [{ ...V2.FORK.C[0], x: 0.237, nonreg_x: -0.20, spr: 0.35, tp: 0.0, skillreg: true },     // 強豪校＝挑戦型
      { ...V2.FORK.C[1], x: 0.183, spr: -0.30, tp: 0.0 }],                    // 一般校＝安定型
  D: [{ ...V2.FORK.D[0], x: -0.091, tp: 0.18, spr: 0.0 },           // 大学＝成長型
      { ...V2.FORK.D[1], x: 0.351, tp: 0.0, spr: 0.45 }],          // 研修生＝挑戦型
  E: V2.FORK.E,
  F: [{ change: false, spr: -0.20 }, { change: true, spr: 0.50 }], // 続ける＝安定型／替える＝挑戦型（賭け）
};
// ばらつきの形：段階ごとに重みへ掛ける exp(spr × SPREAD_SHAPE[k])。＋で OB と高い段階が増え、中間が減る
export const SPREAD_SHAPE = [1.0, 0.2, -0.4, -0.4, 0.4, 0.8, 1.0];
export const FORK_NAME = { A: '育つ場所', B: '腕を磨く', C: '高校', D: '進路', F: '指導者', E: 'ツアー' };

// ★（人生評価）の境界：人口の上位 3%／13%／33%／63% が目安（シミュレーションで調整）
export const GRADE_CUTS = [['S', 160], ['A', 70], ['B', 35], ['C', 13]];

// エンジン（life.js の makeEngine）に渡す係数一式
export const PARAMS = { AB, W_P, TIER_W, TIER_BETA, TIER_RNG, SETTING_P, SETTING_X, PRM, OFF, NU, CSTR, FORK, FORK_KEYS, SPREAD_SHAPE, PRO_BLOCKS, AMATEUR_BLOCKS, STAGE_WEIGHT, RESULT_POINTS, RESULT_EXP };
