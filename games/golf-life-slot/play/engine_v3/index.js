// ゴルフ人生スロット 人生エンジン v3：公開する入り口（v2 の乱数・数学部品を共有。v2 は原本のまま）。
import { makeEngine } from './life.js';
import { PARAMS } from './params.js';
const eng = makeEngine(PARAMS);
export const simulateLife = eng.simulateLife;
export const Pof = eng.Pof;
export { fame, title, gradeOf, STARS } from './title.js';
export { PRM, FORK, AB, N_COHORT, GRADE_CUTS } from './params.js';
export { PyRandom, randomArray } from '../engine_v2/rng.js';
