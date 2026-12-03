// 人生ポイント（fame）・称号は v2 と同じ規則（ランキング評価式は変えない）。★評価の境界だけ v3（params.js の GRADE_CUTS）。
import { GRADE_CUTS } from './params.js';
export { fame, title, STARS } from '../engine_v2/title.js';
export function gradeOf(fameValue) {
  for (const [g, cut] of GRADE_CUTS) if (fameValue >= cut) return g;
  return 'D';
}
