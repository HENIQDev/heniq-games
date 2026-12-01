import * as DM from './detmath.js';
// 人生ポイント・称号・★評価（人生評価）。試算コード v3.3 の fame() / title() と同じ規則。
// 調整項目（独断で変えない）：希少すぎる称号 8 件（世界の頂点などの最上位は意図した希少さ）。条件を変える場合は設計の承認を得る。
import { TOP_TITLES_BY_ABILITY, GRADE_CUTS } from './params.js';

export function fame(L) {
  let f = 0.0;
  if (L.pro) {
    const bw = L.best_world;
    f += Math.min(L.wins, 12) * 9 + L.majors * 40 + (bw === 1 ? 120 : bw <= 10 ? 60 : bw <= 50 ? 30 : bw <= 200 ? 8 : 0) + 45 + Math.min(36, 1.5 * L.seasons_in_tour);
  }
  f += (L.nat_am ? 40 + 10 * (Math.min(L.nat_am, 3) - 1) : 0) + (L.mid_am ? 26 + 7 * (Math.min(L.mid_am, 3) - 1) : 0) + Math.min(L.club, 2) * 7 + (L.ageshoot ? 20 : 0);
  f += ({ '優勝': 18, '入賞': 9 }[L.stu_res] || 0) + ({ '優勝': 20, '入賞': 8 }[L.hs_res] || 0);
  f += Math.min(L.comeback, 2) * 8 + (L.pro && (L.pro_age || 99) <= 20 ? 10 : 0) + ((!L.pro) && L.route === 'trainee' && L.attempts >= 2 ? 6 : 0);
  f += Math.min(L.hio, 2) * 15;
  f += 25 * DM.powInt(L.q_final === undefined ? 0.5 : L.q_final, 3) + (L.bloom ? 6 : 0) + (L.inj && L.overall > 330 ? 4 : 0) + 3 * Math.min(L.zone, 3);
  return f;
}

export function title(L) {
  const pro = L.pro, w = L.wins, m = L.majors, fk = L.fork;
  if (pro && L.best_world === 1) return '世界の頂点';
  if (pro && m >= 1) return 'メジャーチャンピオン';
  if (pro && w >= 1 && L.setting >= 5) return '天才ゴルファー';
  if (pro && w >= 3 && L.overseas) return '海を渡ったエース';
  if (pro && w >= 3) return '国内ツアーの星';
  if (pro && w >= 1 && (L.first_win_age || 0) >= 32) return '遅咲きの英雄';
  if (pro && w >= 1 && (L.pro_age || 99) <= 20) return '10代プロの成功者';
  if (pro && w >= 1 && L.bloom) return '師との出会いで開花した人';
  if (pro && w >= 1 && L.attempts >= 3) return '三度目の正直';
  if (pro && w >= 1) return 'ツアー優勝者';
  if (pro && L.setting <= 2) return '努力のゴルファー';
  if (pro && fk.A === 1 && fk.C === 1) return '叩き上げのプロ';
  if (pro && L.seasons_in_tour >= 12) return 'ツアーの苦労人';
  if (pro) return '下部ツアーの職人';
  if (L.nat_am >= 1) return 'アマ日本一';
  if (L.hio >= 1 && L.fame >= 20) return '奇跡のホールインワン';
  if (L.ageshoot) return 'エージシュートの達人';
  if (L.mid_am >= 1) return 'ミッドアマの星';
  if (L.stu_res === '優勝') return L.route === 'univ' ? '学生王者' : '研修生ツアーの王者';
  if (L.attempts >= 3) return '挑戦をやめなかった人';
  if (L.setting >= 4 && L.attempts >= 1) return '未完の大器';
  if (L.attempts >= 2) return 'あと一歩のプロ志望';
  if (L.club >= 5) return '地元の英雄';
  if (L.club >= 2) return 'クラブの顔';
  if (L.hs_res === '優勝') return 'ジュニアの星';
  if (L.comeback >= 2) return '大逆転の人';
  if (L.hio >= 1) return 'ホールインワンの人';
  if (L.hs_res === '入賞') return '全国の舞台に立った人';
  if (L.route === 'univ' && L.stu_res === '入賞') return '大学ゴルフの星';
  if (L.bloom && L.fame >= 25) return '指導者との出会いで変わった人';
  if (fk.A === 0 && fk.B === 0 && fk.C === 0 && L.fame >= 18) return '王道を歩んだ人';
  if (fk.B === 1 && L.hs_res === '入賞') return '遠征の申し子';
  if (L.stu_res === '入賞') return '学生ゴルフの名脇役';
  if (L.zone >= 3) return 'ゾーンの申し子';
  if (L.inj >= 2 && L.overall > 320) return '怪我を越えた人';
  const sk = L.sk;
  if (sk[2] >= 68 && sk[3] >= 68) return 'グリーン周りの職人';
  if (sk[4] >= 68 && sk[5] >= 68) return '冷静沈着の人';
  if (L.slump >= 2 && L.overall >= 360) return 'スランプを抜けた人';
  if (L.inj === 0 && L.slump === 0 && L.overall >= 375) return '安定の人';
  const mean = (sk[0] + sk[1] + sk[2] + sk[3] + sk[4] + sk[5]) / 6.0;
  let top = 0, best = sk[0] - mean;
  for (let i = 1; i < 6; i++) { const v = sk[i] - mean; if (v > best) { best = v; top = i; } }   // 同点は先の能力（Python の max と同じ）
  if (sk[top] - mean >= 9 && sk[top] >= 55) return TOP_TITLES_BY_ABILITY[top];
  if (L.setting <= 2 && L.overall > 330) return '努力の人';
  if (L.club >= 1) return 'クラブの人気者';
  return '週末ゴルファー';
}

export function gradeOf(fameValue) {
  for (const [g, cut] of GRADE_CUTS) if (fameValue >= cut) return g;
  return 'D';
}
export const STARS = { S: 5, A: 4, B: 3, C: 2, D: 1 };
