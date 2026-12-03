// 画面 1〜5 の表示用の導出（P3 承認資料 P3_APPROVAL.md の承認済み仕様）。エンジンの出力ではなく、view と進行位置から作る表示専用の値。
import { QUALIFY_RANK } from './derive.js';
import { randomArray } from '../engine_v2/rng.js';

export const ABILITIES = Object.freeze([
  { name: '飛距離', icon: 'c1' }, { name: '精度', icon: 'c2' }, { name: '小技', icon: 'c3' },
  { name: 'パット', icon: 'c4' }, { name: '戦略', icon: 'c5' }, { name: '精神', icon: 'c6' },
]);

// U-2 能力の等級（15 刻み。S は使わない）
export function abilityGrade(v) {
  return v >= 90 ? 'A' : v >= 75 ? 'B' : v >= 60 ? 'C' : v >= 45 ? 'D' : v >= 30 ? 'E' : 'F';
}

// U-8 才能の星：内部の区分は 1〜6 のまま、表示は最大 5 個（★5 以上＝内部 5 以上）
export function talentStars(setting) {
  return Math.min(setting, 5);
}

// U-7 仕上がり：0＝まだこれから／1＝もう少し／2＝十分（受験直前の順位の実測の合格率の境目）
export const READINESS_LABELS = Object.freeze(['まだこれから', 'もう少し', '十分']);
export const READINESS_CUTS = Object.freeze([300, 600]);
export function readiness(rank) {
  if (rank === null || rank === undefined) return 0;
  return rank <= READINESS_CUTS[0] ? 2 : rank <= READINESS_CUTS[1] ? 1 : 0;
}

export function fmt(n) {
  return Number(n).toLocaleString('en-US');
}

export const STAGE_NAMES = Object.freeze(['ジュニア', '中学', '高校', '進路', '主戦場', '引退']);

function marks(view) {
  const stages = [];
  view.steps.forEach((s, i) => { if (s.kind === 'stage') stages.push(i); });
  return { stages, career: view.steps.findIndex((s) => s.kind === 'career') };
}

// 人生バーの段階（0〜5）。pos＝再生済みの手数
export function lifeStageIndex(view, pos) {
  const { stages, career } = marks(view);
  if (pos >= view.stepCount) return 5;
  if (pos <= stages[0] + 1) return 0;
  if (pos <= stages[1] + 1) return 1;
  if (pos <= stages[2] + 1) return 2;
  if (pos <= career) return 3;
  return 4;
}

// 年齢の表示（エンジンの年齢ラベル）。次の手が回転で、同じ人生の段階の中なら、その回転のラベル。段階の境目（卒業・進路が決まった時など）では、直前の回転のラベル
export function ageAt(view, pos) {
  const next = view.steps[pos];
  const sameStage = lifeStageIndex(view, pos) === lifeStageIndex(view, Math.min(pos + 1, view.stepCount));
  const prev = view.steps.slice(0, pos).reverse().find((s) => s.kind === 'spin');
  if (next && next.kind === 'spin' && (sameStage || !prev)) return next.age;
  if (prev) return prev.age;
  const first = view.steps.find((s) => s.kind === 'spin');
  return first ? first.age : null;
}

// 所属の表示（プレイヤーが選んだ分かれ道だけから。選んでいない分かれ道は出さない）
export const AFFILIATION = Object.freeze({
  A: ['ジュニア育成クラブ', '地元の練習場', '自主練中心'], B: ['中学ゴルフ部', '個人で遠征', '基礎固め'], C: ['強豪校ゴルフ部', '一般校ゴルフ部', '個人コーチの下'],
  D: ['大学ゴルフ部', '研修生', '大学ゴルフ部（アマの頂点）'], E: ['国内ツアー', '海外ツアー'],
});
export function affiliation(forced) {
  for (const k of ['E', 'D', 'C', 'B', 'A']) if (k in forced) return AFFILIATION[k][forced[k]];
  return '';
}

// 第 N ホール（U-1：エンジンの回転番号。次に打つ回転）
export function holeNumber(view, pos) {
  const consumed = view.steps.slice(0, pos).filter((s) => s.kind === 'spin').length;
  const total = view.steps.filter((s) => s.kind === 'spin').length;
  return Math.min(consumed + 1, total);
}

// 順位の見せ方（U-15）。kind：none（まだ計測なし）／live（進路が決まる前の現在の順位）／career（進路が決まった時の順位。現在の順位ではない）
export function rankInfo(view, pos) {
  const { career } = marks(view);
  const played = view.steps.slice(0, pos).filter((s) => s.kind === 'spin');
  if (played.length === 0) return { kind: 'none', rank: null, prevRank: null, delta: null, qualified: null, history: [] };
  const last = played[played.length - 1];
  const live = played.filter((s) => s.i < career && s.rank !== null);
  const history = live.map((s) => ({ age: s.age, rank: s.rank }));
  if (last.i > career) {
    const at = live[live.length - 1];
    return { kind: 'career', rank: at ? at.rank : null, prevRank: null, delta: null, qualified: null, history };
  }
  return { kind: 'live', rank: last.rank, prevRank: last.prevRank, delta: last.rankDelta, qualified: last.qualified, history };
}

// プロテストの帯（画面 1 のバナー）：進路が決まる前だけ。U-5
export function proBanner(view, pos) {
  const { career } = marks(view);
  if (pos > career) return null;
  const info = rankInfo(view, pos);
  const attempts = view.steps.slice(0, pos).filter((s) => s.kind === 'test').length;
  if (info.kind === 'none') return { state: 'none', attempts, rank: null };
  if (info.rank <= QUALIFY_RANK) return { state: 'ok', attempts, rank: info.rank };
  return { state: 'out', attempts, rank: info.rank, short: info.rank - QUALIFY_RANK };
}

export function spinsConsumed(view, pos) {
  return view.steps.slice(0, pos).filter((s) => s.kind === 'spin');
}

// 最初の回転の前の能力値（エンジンの初期値の規則：3＋乱数×12 の整数部＝3〜14。エンジンの公開の乱数関数から導く。
// 記録（最初の回転の能力値−増分）とは、最初の回転で燃え尽き（精神 −3）が起きたときだけ違うため、記録からは引き算で出せない。テストで記録と照合する）
export function initialAbilities(seed) {
  const U = randomArray(seed, 8);
  return [0, 1, 2, 3, 4, 5].map((i) => 3 + Math.trunc(U[1 + i] * 12));
}
