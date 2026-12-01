// ゴルフ人生スロット 人生エンジン：設計 v3.1（試算 v3.3）の係数。
// 係数はすべて「案」。ゲーム上の仮定であり、現実の統計ではない。**未解決の調整項目は、ここを書き換えれば調整できる**（現時点では試算コードと同じ値のまま。独断で変えない）。
//   調整項目：希少すぎる称号（title.js の条件）／メジャー優勝率（major_off）／飛距離の S（W_P・加齢の衰え）／研修生と大学の初回合格率（FORK.D・w_*）／終盤の見どころ（設計：UI 側）
export const AB = ['飛距離', '精度', '小技', 'パット', '戦略', '精神'];
export const W_P = [0.22, 0.22, 0.16, 0.22, 0.10, 0.08];
export const TIER_W = [10, 40, 29, 14, 4.2, 1.1, 0.10];
export const TIER_BETA = [-0.9, -0.35, 0.0, 0.4, 0.8, 1.0, 1.2];
export const TIER_RNG = [[0, 0], [1, 2], [3, 4], [5, 6], [8, 10], [12, 15], [18, 24]];
export const SETTING_P = [20, 30, 28, 15, 5, 2];
export const SETTING_X = [-0.22, -0.08, 0.0, 0.14, 0.32, 0.50];
export const N_COHORT = 20000;          // 同い年の競技ゴルファー（ゲーム上の仮定。現実の数字ではない）

export const PRM = {
  zone_p: 0.10, slump_base: 0.07, inj_p: 0.03, dim_start: 50, dim_len: 60,
  apply_q: 0.88, w_stage: 0.0035, w_exp: 0.03, w_mental: 0.0025, w_form: 0.004, w_att: 0.0008,
  pro_target: 0.02,                      // プロ入り率のゲーム上の目標（約 2%）
  test_noise: 9.0, test_noise_q: 0.006,
  s_field: 7.0, win_off: -3.2, major_off: 3.0, world_off_dom: 1.0, world_off_ovs: -0.5, k_win: 90, k_major: 115, s_world: 5.5,
  hio_round: 0.0007, ageshoot_base: 0.02,
  club_p: 0.30, club_q: 0.70, nat_p: 0.25, nat_q: 0.985, mid_p: 0.15, mid_q: 0.95,
};

// 乱数配列の割り当て（人生ごとに固定の配列。分かれ道の選択が変わっても同じ位置の乱数を使う＝同じ初期条件で選択だけを比べられる）
export const OFF = { tier: 20, d: 260, zone: 500, slump: 540, inj: 580, burn: 620, coachf: 660, test: 670, hio: 700, stg: 820, career: 900, am: 3400, misc: 3800, drift: 3880 };
export const NU = 4140;
export const CSTR = 80;

// 分かれ道の効果。x＝その段階の成長の追い風、vec＝能力ごとの得意、inj＝怪我の倍率、burn＝燃え尽き（スランプ）の確率
export const FORK = {
  A: [{ x: 0.05, vec: [0.5, 0.5, 0, 0, 0, 0], burn: 0.07, inj: 1.0 }, { x: 0.05, vec: [0, 0, 0, 0.33, 0.33, 0.33], burn: 0.0, inj: 0.6 }],
  B: [{ x: 0.03, vec: [0, 0, 0, 0, 0.5, 0.5], exp: 0.05, inj: 1.0 }, { x: 0.12, vec: [0.33, 0, 0.33, 0.33, 0, 0], exp: 0.0, inj: 1.5 }],
  C: [{ x: 0.32, vec: [0.40, 0.40, 0, 0, 0, 0], reg_base: 0.30, reg_slope: 0.12, nonreg_x: -0.40, team: 0.35, exp_y: 0.0, inj: 1.0, zone_mult: 1.6 },
      { x: 0.08, vec: [0, 0, 0.27, 0.27, 0.27, 0], reg_base: 1.0, reg_slope: 0.0, nonreg_x: 0.0, team: 0.0, exp_y: 0.04, inj: 0.8, zone_mult: 1.0 }],
  D: [{ x: 0.10, route: 'univ', pro_x: 0.0 }, { x: 0.16, route: 'trainee', pro_x: 0.25 }],
  E: [{ prize: 0.8, adapt: 0, majors: 2, world: 0.0, field_off: 0.0 }, { prize: 2.0, adapt: 2, majors: 4, world: 2.0, field_off: 1.5 }],
  F: [{ change: false }, { change: true }],
};
export const FORK_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

// プロ編・アマ編のブロック（年数, 追い風, 能力ごとの衰え[下限,上限], 成長の残り率）
export const PRO_BLOCKS = (route) => [
  [route === 'trainee' ? 6 : 3, 0.95, null, 1.0],
  [3, 0.30, null, 1.0],
  [5, -0.40, [[1, 3], [0, 1], [0, 0], [0, 0], [0, 0], [0, 0]], 0.5],
  [6, -0.55, [[2, 5], [1, 3], [0, 1], [0, 1], [0, 0], [0, 0]], 0.5],
  [6, -0.65, [[3, 6], [2, 4], [1, 2], [1, 2], [0, 1], [0, 1]], 0.5],
];
export const AMATEUR_BLOCKS = [
  [6, -0.10, null, 1.0],
  [8, -0.15, [[0, 1], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], 0.7],
  [10, -0.25, [[1, 3], [0, 1], [0, 1], [0, 1], [0, 0], [0, 0]], 0.7],
];

export const STAGE_WEIGHT = { 'ジュニア全国': 0.5, '中学選手権': 0.75, '高校選手権': 1.0, '学生選手権': 1.0 };
export const RESULT_POINTS = { '優勝': 3, '入賞': 2, '上位': 1, '敗退': 0, '出場せず': -1 };
export const RESULT_EXP = { '優勝': 0.06, '入賞': 0.04, '上位': 0.02, '敗退': 0.0 };
export const TOP_TITLES_BY_ABILITY = ['飛ばし屋', '精密機械', '小技の魔術師', 'パットの名手', 'コースの賢者', '鋼のメンタル'];

// 人生評価（★）：人生ポイントの境界
export const GRADE_CUTS = [['S', 160], ['A', 90], ['B', 52], ['C', 28]];
