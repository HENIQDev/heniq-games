// エンジンの出力（L）と、画面表示用データ（view）を分ける。view は L から作る読み取り専用の値で、エンジンの記録にない値は含めない
// （大会の順位・ホールインワンの時期などは P4 で別の決定的な派生として作る）。
import { cohortRank, isLegend, lifetimeWins, QUALIFY_RANK } from './derive.js';
import { STARS } from '../engine_v2/title.js';

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
}

export function buildView(L, cal) {
  let prevRank = null, spinIdx = 0;
  const steps = L.log.map((e, i) => {
    const { type, ...rest } = e;
    if (type !== 'spin') return { i, kind: type, ...rest };
    const rank = cohortRank(cal, spinIdx, e.total);
    const s = { i, kind: 'spin', ...rest, spinIndex: spinIdx, rank, prevRank, rankDelta: rank !== null && prevRank !== null ? prevRank - rank : null, qualified: rank !== null ? rank <= QUALIFY_RANK : null };
    prevRank = rank;
    spinIdx += 1;
    return s;
  });
  const result = {
    seed: L.seed, fork: { ...L.fork }, pro: !!L.pro, title: L.title, fame: L.fame, grade: L.grade, stars: STARS[L.grade],
    sk: L.sk.slice(), overall: L.overall, wins: L.wins, majors: L.majors, lifetimeWins: lifetimeWins(L), legend: isLegend(L),
    prize: L.prize, bestWorld: L.best_world, retireAge: L.retire_age, setting: L.setting, hio: L.hio,
    attempts: L.attempts, natAm: L.nat_am, midAm: L.mid_am, club: L.club, ageshoot: !!L.ageshoot, route: L.route, proAge: L.pro_age, firstWinAge: L.first_win_age, seasonsInTour: L.seasons_in_tour,
  };
  return deepFreeze({ steps, result, stepCount: steps.length });
}
