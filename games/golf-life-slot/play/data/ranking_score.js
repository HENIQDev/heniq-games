// ランキングの評価式（design_v3/ranking/ranking_score.py の JS 版。式・係数は変更しない。Python との一致をテストで確認）。
// 評価値は「1/100 点」の整数（小数第 3 位を四捨五入）で比べる。入力は人生の結果（view.result）。
export const W_WIN = 9, WIN_CAP = 12, W_WIN_OVER = 3, W_MAJOR = 40, SEASON_PT = 1.5, SEASON_CAP = 36, W_PRIZE = 4.0, NAT_OVER = 5, MID_OVER = 3;
const WORLD_PT = [[1, 120], [10, 60], [50, 30], [200, 8]];

export const centi = (x) => Math.floor(x * 100 + 0.5);
export function worldPt(bw) {
  if (bw === null || bw === undefined) return 0;
  for (const [lim, pt] of WORLD_PT) if (bw <= lim) return pt;
  return 0;
}
export const generalScore = (r) => centi(r.fame);
export function proScore(r) {
  if (!r.pro) return null;
  const w = r.wins;
  let s = W_WIN * Math.min(w, WIN_CAP) + W_WIN_OVER * Math.max(0, w - WIN_CAP) + W_MAJOR * r.majors + worldPt(r.bestWorld);
  s += Math.min(SEASON_CAP, SEASON_PT * r.seasonsInTour) + W_PRIZE * Math.sqrt(r.prize / 10000.0);
  return centi(s);
}
export function amateurScore(r) {
  if (r.pro) return null;
  return centi(r.fame + NAT_OVER * Math.max(0, r.natAm - 3) + MID_OVER * Math.max(0, r.midAm - 3));
}
// 並べ替えのキー（大きいほど上。最後はシードの小さい順）
export const keyGeneral = (r) => [generalScore(r), r.pro ? r.majors : 0, r.pro ? r.wins : 0, r.natAm, r.overall, -r.seed];
export const keyPro = (r) => [proScore(r), r.majors, r.wins, -(r.bestWorld === null || r.bestWorld === undefined ? 99999 : r.bestWorld), centi(r.prize / 10000.0), r.overall, -r.seed];
export const keyAmateur = (r) => [amateurScore(r), r.natAm, r.midAm, r.club, r.overall, -r.seed];
export const KEYS = { general: keyGeneral, pro: keyPro, amateur: keyAmateur };
export const SCORES = { general: generalScore, pro: proScore, amateur: amateurScore };
export function cmpKey(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1;
  return 0;
}

// 内訳（画面 12。足し算は評価式と一致する。小数 2 桁の点）
export function proBreakdown(r) {
  const w = r.wins;
  const win = W_WIN * Math.min(w, WIN_CAP) + W_WIN_OVER * Math.max(0, w - WIN_CAP), maj = W_MAJOR * r.majors, wp = worldPt(r.bestWorld), seas = Math.min(SEASON_CAP, SEASON_PT * r.seasonsInTour);
  const total = proScore(r);
  // 小数 2 桁で足したとき、評価値（1/100 点の整数）と必ず一致するよう、端数は賞金の行で合わせる（±0.01 点以内）
  const prizeCenti = total - centi(win) - centi(maj) - centi(wp) - centi(seas);
  return { lines: [['通常ツアー優勝 ' + w + ' 回', win], ['メジャー優勝 ' + r.majors + ' 回', maj],
    [r.bestWorld === null || r.bestWorld === undefined ? '世界ランクの記録なし' : '世界最高 ' + r.bestWorld + ' 位', wp],
    ['賞金 ' + (r.prize / 10000).toFixed(1) + ' 億円（4×√億）', prizeCenti / 100], ['ツアー出場シーズン', seas]], sum: total / 100 };
}
export function amateurBreakdown(r) {
  const nat = (r.natAm ? 40 + 10 * (Math.min(r.natAm, 3) - 1) : 0) + NAT_OVER * Math.max(0, r.natAm - 3);
  const mid = (r.midAm ? 26 + 7 * (Math.min(r.midAm, 3) - 1) : 0) + MID_OVER * Math.max(0, r.midAm - 3);
  const club = Math.min(r.club, 2) * 7;
  const sum = amateurScore(r) / 100;
  return { lines: [['日本アマ優勝 ' + r.natAm + ' 回', nat], ['ミッドアマ優勝 ' + r.midAm + ' 回', mid], ['クラブ選手権 ' + r.club + ' 回（上限 2 回分）', club], ['そのほか（ジュニア・学生の成績、才能の伸びなど）', sum - nat - mid - club]], sum };
}
