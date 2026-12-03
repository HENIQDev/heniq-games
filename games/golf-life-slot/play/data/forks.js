// 分かれ道（U-6）：名称・文言・4 軸・効果。承認済みの P3_APPROVAL.md §1 が基準。
// 4 軸 [伸び, 試合, リスク, お金] は docs/p3/derive_fork_axes.py（エンジン v2 の対比較・6,000 人生ずつ）の結果 fork_axes_result.json と同じ値（テストで照合）。
// 内部の記号 A〜F は画面に出さない（保存・ランキングの forced にだけ使う）。選択肢 0／1 を、カードの「A」「B」として表示する。
export const FORK_ORDER = Object.freeze(['A', 'B', 'C', 'D', 'F', 'E']);
export const AXES = Object.freeze([
  { key: 'g', name: '伸び', icon: 'ax1', cls: 'g' }, { key: 'm', name: '試合（経験）', icon: 'ax2', cls: 'e' },
  { key: 'r', name: 'リスク', icon: 'ax3', cls: 'r' }, { key: 'y', name: 'お金', icon: 'ax4', cls: 'm' },
]);
export const TILT_NONE = '能力の偏りなし';
export const FORK_NOTE = '差はこのカードの中での比べ方です。';
export const FORK_SUB = 'どちらを選んでも、人生は続く。';

export const FORKS = Object.freeze({
  A: { question: 'どこで育つ？', options: [
    { label: 'ジュニア育成クラブに入る', confirm: '育成クラブに入る', who: 'コーチ', line: '「基本から徹底的に。厳しいぞ。」', axes: [1, 3, 5, 3], tilt: [0, 1] },
    { label: '地元の練習場で続ける', confirm: '地元で続ける', who: 'コーチ', line: '「楽しみながら、自分のペースで。」', axes: [5, 3, 1, 3], tilt: [3, 4, 5] }] },
  B: { question: 'どこで腕を磨く？', options: [
    { label: '中学のゴルフ部に入る', confirm: 'ゴルフ部に入る', who: '顧問', line: '「仲間と試合を重ねよう。」', axes: [4, 3, 3, 3], tilt: [4, 5] },
    { label: '個人で遠征に出る', confirm: '遠征に出る', who: '遠征コーチ', line: '「強い相手を探しに行こう。」', axes: [2, 3, 3, 3], tilt: [0, 2, 3] }] },
  C: { question: 'どの高校へ？', options: [
    { label: '強豪校ゴルフ部に入る', confirm: '強豪校に進む', who: '監督', line: '「レギュラー争いは厳しい。」', axes: [2, 1, 3, 4], tilt: [0, 1] },
    { label: '地元の一般校に進む', confirm: '一般校に進む', who: '先生', line: '「試合には毎回出られるぞ。」', axes: [4, 5, 3, 2], tilt: [2, 3, 4] }] },
  D: { question: '高校を卒業。次の道は？', options: [
    { label: '大学ゴルフ部へ進む', confirm: '大学へ進む', who: '大学の監督', line: '「4 年かけてじっくり磨こう。試合の数が君を強くする。」', axes: [4, 3, 3, 5], tilt: null },
    { label: 'プロに挑戦する（研修生）', confirm: '研修生に挑戦する', who: 'プロのコーチ', line: '「近道はない。でも、伸びる人はここで伸びる。」', axes: [2, 3, 3, 1], tilt: null }] },
  F: { question: '指導者をどうする？', options: [
    { label: 'いまの指導者を続ける', confirm: '指導者を続ける', who: 'コーチ', line: '「このまま積み上げよう。」', axes: [5, 3, 3, 3], tilt: null },
    { label: '新しい指導者に替える', confirm: '指導者を替える', who: '新コーチ', line: '「うまくいくかは、運しだいだ。」', axes: [1, 3, 3, 3], tilt: null }] },
  E: { question: 'どこで戦う？', options: [
    { label: '国内ツアーを主戦場にする', confirm: '国内で戦う', who: 'マネージャー', line: '「慣れた土地で、勝ち数を重ねよう。」', axes: [3, 3, 3, 2], tilt: null },
    { label: '海外ツアーに挑戦する', confirm: '海外に挑戦する', who: 'マネージャー', line: '「最初は苦労する。メジャーと賞金を狙おう。」', axes: [3, 3, 3, 4], tilt: null }] },
});

// ---- エンジン v3 の分かれ道：4 軸は v3 の対比較（docs/p3/derive_fork_axes_v3.py → fork_axes_result_v3.json。テストで照合）、型（安定・成長・挑戦）は設計 ----
export const AXES_V3 = Object.freeze({
  A: [[2, 2, 4, 4], [4, 4, 2, 2]], B: [[5, 3, 1, 1], [1, 3, 5, 5]], C: [[1, 1, 5, 4], [5, 5, 1, 2]],
  D: [[2, 2, 4, 4], [4, 4, 2, 2]], E: [[3, 3, 3, 1], [3, 3, 3, 5]], F: [[4, 3, 3, 3], [2, 3, 3, 3]],
});
export const STYLE_V3 = Object.freeze({ A: ['成長型', '安定型'], B: ['安定型', '挑戦型'], C: ['挑戦型', '安定型'], D: ['成長型', '挑戦型'], E: ['安定型', '挑戦型'], F: ['安定型', '挑戦型'] });
export const FORK_NOTE_V3 = '差はこのカードの中での比べ方です。型：安定＝ばらつきが小さい／成長＝後半に強い／挑戦＝当たれば大きい。';
// 人生のエンジンの版に合わせた分かれ道の定義（v2 は従来どおり）
export function forkDef(key, engine) {
  const d = FORKS[key];
  if (!d || engine !== 'v3') return d;
  return { ...d, options: d.options.map((o, i) => ({ ...o, axes: AXES_V3[key][i], style: STYLE_V3[key][i] })) };
}

// いま分かれ道のカードを出す位置か。位置はログの構造で決める（年齢ではない）：
//  A＝最初／B＝ジュニア全国の直後／C＝中学選手権の直後／D＝高校選手権の直後／F＝進路（career）の直後（全員）／E＝同じ位置（プロ入りした人だけ）
export function forkPoints(view) {
  const stages = [];
  view.steps.forEach((s, i) => { if (s.kind === 'stage') stages.push(i); });
  const ci = view.steps.findIndex((s) => s.kind === 'career');
  return { A: 0, B: stages[0] + 1, C: stages[1] + 1, D: stages[2] + 1, F: ci + 1, E: ci >= 0 && view.steps[ci].pro ? ci + 1 : -1 };
}

export function pendingFork(view, pos, forced) {
  const pts = forkPoints(view);
  for (const k of FORK_ORDER) if (!(k in forced) && pts[k] === pos) return k;
  return null;
}
