// この端末の記録だけで作る順位表（サーバー未接続のあいだの表示）。保存してある人生（seed と選んだ分かれ道）をエンジンで再計算して、評価式（ranking_score）で並べる。
// 保存形式は増やさない（履歴の seed・forced から毎回求める）。オンラインの順位ではない。
import { LifeSession } from './life_session.js';
import { engineOf } from './engines.js';
import { KEYS, SCORES, cmpKey } from './ranking_score.js';

const JST = 9 * 3600 * 1000;
export function jstParts(ms = Date.now()) {
  const d = new Date(ms + JST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), ym: d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') };
}
export function prevMonth(ms = Date.now()) {
  const p = jstParts(ms);
  const y = p.m === 1 ? p.y - 1 : p.y, m = p.m === 1 ? 12 : p.m - 1;
  return { y, m, ym: y + '-' + String(m).padStart(2, '0') };
}
// 次の切り替え（翌月 1 日 0:00 JST）までの日数（切り上げ）
export function daysToNextMonth(ms = Date.now()) {
  const p = jstParts(ms);
  const ny = p.m === 12 ? p.y + 1 : p.y, nm = p.m === 12 ? 1 : p.m + 1;
  const next = Date.UTC(ny, nm - 1, 1) - JST;
  return Math.max(1, Math.ceil((next - ms) / 86400000));
}

// 履歴の人生を、それぞれの記録の版（無ければ v2）のエンジンで再計算する。engine を渡すと、その版の人生だけ（版をまたいで混ぜない）
export function livesOf(history, cal, calHash, engine = null) {
  return history.filter((h) => !engine || engineOf(h) === engine)
    .map((h) => ({ h, r: new LifeSession({ seed: h.seed, forced: h.forced, cal, calHash, engine: engineOf(h) }).view.result }));
}

export const DEPTS = ['general', 'pro', 'amateur'];
const eligible = (dept, r) => dept === 'general' || (dept === 'pro' && r.pro) || (dept === 'amateur' && !r.pro);

// 部門・期間（'all' | 'month'。month は 'YYYY-MM'）の順位表。同順位は、評価値と補助キー（シード以外）が同じもの
export function board(lives, dept, period, month) {
  const rows = lives.filter(({ h, r }) => eligible(dept, r) && (period !== 'month' || h.day.startsWith(month)))
    .map(({ h, r }) => ({ h, r, key: KEYS[dept](r), score: SCORES[dept](r) / 100 }));
  rows.sort((a, b) => cmpKey(b.key, a.key) || (a.h.day < b.h.day ? -1 : a.h.day > b.h.day ? 1 : 0));
  let rank = 0, prev = null;
  rows.forEach((x, i) => { const k = JSON.stringify(x.key.slice(0, -1)); if (k !== prev) { rank = i + 1; prev = k; } x.rank = rank; });
  return rows;
}

export function standing(lives, target, dept, period, month) {
  const rows = board(lives, dept, period, month);
  const me = rows.find((x) => x.h === target);
  return me ? { rank: me.rank, of: rows.length, score: me.score } : null;
}

export function line1(r) { return r.title + '（' + r.retireAge + '歳）'; }
export function line2(r, dept) {
  if (dept === 'amateur') return '日本アマ ' + r.natAm + '・ミッドアマ ' + r.midAm + '・クラブ ' + r.club + (r.ageshoot ? '・エージシュート' : '');
  if (!r.pro) return '日本アマ ' + r.natAm + '・ミッドアマ ' + r.midAm + '・引退 ' + r.retireAge + '歳';
  const base = 'ツアー ' + r.wins + '・メジャー ' + r.majors + '（計 ' + r.lifetimeWins + '）';
  return dept === 'pro' ? base + '・世界最高 ' + (r.bestWorld ?? '—') + ' 位・賞金 ' + (r.prize / 10000).toFixed(1) + ' 億' : base + '・引退 ' + r.retireAge + '歳';
}
