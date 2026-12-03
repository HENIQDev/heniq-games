// 人生エンジンの版の一覧。v2（原本のまま）と v3（バランス改善）。新しい人生は CURRENT_ENGINE、保存済みの人生・履歴は、記録された版で再計算する（版の記録が無いものは v2）。
import * as V2 from '../engine_v2/index.js';
import * as V3 from '../engine_v3/index.js';
import { FORK_KEYS } from '../engine_v2/params.js';

export const ENGINES = Object.freeze({ v2: V2, v3: V3 });
export const ENGINE_IDS = Object.freeze(['v2', 'v3']);
export const CURRENT_ENGINE = 'v3';
export const LEGACY_ENGINE = 'v2';          // 版の記録が無い保存（v3 以前に保存したもの）は v2
export const ENGINE_LABEL = Object.freeze({ v2: 'v2（旧バランス）', v3: 'v3（現行）' });
export { FORK_KEYS };
export const isEngineId = (x) => ENGINE_IDS.includes(x);
export const engineOf = (rec) => (rec && isEngineId(rec.engine) ? rec.engine : LEGACY_ENGINE);
