// エンジン v4：進路選択の全面見直し。v3（engine_v3/）を原本のまま残し、v3 の係数を複製して、分かれ道の表だけを作り直す。
// 乱数配列の割り当て・集団・★の境界・人生ポイントの式・ランキング評価式は v3 と同じ（画面側の派生データ・ランキングがそのまま使える）。
// 選択肢は 3 択（A 育つ場所・B 腕を磨く・C 高校・D 進路・F 指導者）と 2 択（E ツアー）。選択肢ごとに、効き方の「相性」を持たせた：
//   x＝基本の追い風／spr＝ばらつき（＋で大きく）／tp＝時間軸（＋で後半寄り）
//   ts＝才能との相性（才能が高いほど＋）／ab＝同い年の位置との相性（上位ほど＋。−なら下位ほど有利）／fm＝調子との相性（スランプ中に＋・絶好調で−）
//   fav＝得意な能力をさらに伸ばす／wk＝苦手な能力を補う／bal＝最初の能力のばらつきとの相性（偏りが大きいほど＋）／slm＝スランプの起きやすさの倍率／applyQ・amB＝プロ挑戦の応募ラインとアマの実績の起きやすさ
import * as V2 from '../engine_v2/params.js';
import { PARAMS as P3 } from '../engine_v3/params.js';

export const PRM = { ...P3.PRM, catchup_below: 0.5, catchup_x: 0.3, club_p: 0.6, coach_bloom_p: 0.273, coach_bloom_x: 1.7, coach_fail_x: -0.7, mid_p: 0.5, mid_q: 0.9, rest_bad_x: 0.134, rest_ok_x: -0.1, rest_reb: 3 };
export const FORK_N = { A: 3, B: 3, C: 3, D: 3, E: 2, F: 3 };
const Z = [0, 0, 0, 0, 0, 0];
// x は、各分かれ道の選択肢の平均ポイントがそろうよう、64 通りでなく全 486 通りの比較（analysis/balance/v4_calibrate.mjs）で調整した値
export const FORK = {
  A: [{ ...V2.FORK.A[0], x: 0.635, tp: 0.22, ts: 0.18, spr: 0.0 },                                         // 育成クラブ：成長型（序盤は苦しく、才能が高いほど後半に伸びる）
      { ...V2.FORK.A[1], x: 0.084, tp: 0.0, ts: -0.08, spr: -0.5 },                                      // 地元の練習場：安定型（怪我が少なく、才能が低くても安定）
      { x: -0.473, vec: Z.slice(), burn: 0, inj: 0.8, tp: -0.25, spr: 0.15, fav: 0.3, wk: 0.3, ts: -0.08, bal: 0.22, slm: 0.4 }],       // 自主練：補強型（能力の偏りが大きい人ほど伸びる。調子を崩しにくく、怪我も少ない。能力が整った人には効果が薄い）
  B: [{ ...V2.FORK.B[0], x: -0.163, spr: -0.3, ab: -0.072 },                                                // ゴルフ部：安定型（位置が下位の人ほど助かる）
      { ...V2.FORK.B[1], x: -0.015, spr: 0.45, ab: 0.18 },                                                 // 個人遠征：挑戦型（位置が上位の人ほど伸びる）
      { vec: Z.slice(), x: 0.326, inj: 0.7, exp: 0.0, tp: 0.2, ts: 0.02, spr: 0.0 }],                     // 基礎固め：成長型
  C: [{ ...V2.FORK.C[0], x: 0.227, nonreg_x: -0.20, spr: 0.35, skillreg: true, ts: 0.03, ab: 0.108 },                // 強豪校：挑戦型（レギュラーは実力で決まる）
      { ...V2.FORK.C[1], x: 0.151, spr: -0.30, ab: -0.072 },                                               // 一般校：安定型
      { vec: Z.slice(), x: 0.108, reg_base: 1.0, reg_slope: 0.0, nonreg_x: 0.0, team: 0.0, exp_y: 0.02, inj: 0.9, zone_mult: 1.3, spr: 0.1, wk: 0.75, fav: -0.1 }],   // 個人コーチ：特化型（苦手の補強）
  D: [{ ...V2.FORK.D[0], x: -0.083, tp: 0.18, spr: 0.0, ab: 0.03 },                                                  // 大学・プロ志望：成長型
      { ...V2.FORK.D[1], x: 0.276, tp: 0.0, spr: 0.45, ab: 0.21 },                                        // 研修生：挑戦型（位置が上位の人ほど）
      { x: 0.063, route: 'univ', pro_x: 0.0, tp: 0.0, spr: -0.3, ab: -0.09, applyQ: 0.93, amB: 1.6 }],               // 大学・アマの頂点：安定型（プロ挑戦は上位者だけ。アマの実績が起きやすい）
  E: [V2.FORK.E[0],                                                                                // 国内ツアー：安定型（慣れた土地で、成績が安定）
      { ...V2.FORK.E[1], majors: 3, world: 0.0, adapt: 10, field_off: 7.0, prize: 2.0 }],               // 海外ツアー：挑戦型（最初の 2 年は苦労するが、メジャーの機会は多い。平均は国内と同じで、中央値は低く、上位は高い）
  F: [{ change: false, spr: -0.2 },                                                                    // 続ける：安定型
      { change: true, spr: 0.5, bloomSlump: 0.25, bloomZone: -0.2 },                                   // 替える：挑戦型（調子が悪いほど当たりやすく、絶好調のときは損）
      { rest: true, spr: -0.1, late: 0.22 }],                                                                      // 休養して様子を見る：回復型（スランプ・怪我のときに大きく回復）
};

// v4 の段階の出やすさ（0〜6）：高い段階（5・6）を絞って★5（S）の希少さを保ち、中間の段階（3）を厚くして、★4（A）・★1（D）・プロ入りの割合を保つ。
// ランクの境界・人生ポイントの式は変えず、成長率を一律に下げずに、頂点だけを絞る（analysis/balance/lvl.py で 30,000 人生を測定）
export const TIER_W = [10, 40, 30, 18.7, 4.1, 0.6, 0.04];
export const BAL_MID = 0.9, BAL_HALF = 0.4, BAL_MIN = -0.4;      // 最初の能力のばらつき（最大−最小÷平均）：中央値は約 1.0、偏りの大きい上位 25% は約 1.2 以上
export const PARAMS = { ...P3, PRM, FORK, FORK_N, TIER_W, BAL_MID, BAL_HALF, BAL_MIN };
export const FORK_KEYS = P3.FORK_KEYS;
export const GRADE_CUTS = P3.GRADE_CUTS;      // ★の境界は v3 と同じ（今回は変更しない）
export { P3 };
