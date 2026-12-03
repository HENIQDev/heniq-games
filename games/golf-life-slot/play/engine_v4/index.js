// ゴルフ人生スロット 人生エンジン v4：公開する入り口（規則の本体は engine_v3/life.js の makeEngine。v2・v3 は原本のまま）。
import { makeEngine } from '../engine_v3/life.js';
import { PARAMS } from './params.js';
const eng = makeEngine(PARAMS);
export const simulateLife = eng.simulateLife;
export const Pof = eng.Pof;
export { fame, title, gradeOf, STARS } from '../engine_v3/title.js';
export { PRM, FORK, FORK_N, GRADE_CUTS } from './params.js';
export { AB, N_COHORT } from '../engine_v3/params.js';
export { PyRandom, randomArray } from '../engine_v2/rng.js';
