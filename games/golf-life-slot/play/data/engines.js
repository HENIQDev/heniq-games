// 人生エンジンの版の一覧。v2（原本のまま）と v3（バランス改善）。新しい人生は CURRENT_ENGINE、保存済みの人生・履歴は、記録された版で再計算する（版の記録が無いものは v2）。
import * as V2 from '../engine_v2/index.js';
import * as V3 from '../engine_v3/index.js';
import * as V4 from '../engine_v4/index.js';
import { FORK_KEYS } from '../engine_v2/params.js';

export const ENGINES = Object.freeze({ v2: V2, v3: V3, v4: V4 });
export const ENGINE_IDS = Object.freeze(['v2', 'v3', 'v4']);
export const CURRENT_ENGINE = 'v4';
export const LEGACY_ENGINE = 'v2';          // 版の記録が無い保存（v3 以前に保存したもの）は v2
export const ENGINE_LABEL = Object.freeze({ v2: 'v2（旧バランス）', v3: 'v3（前の版）', v4: 'v4（現行）' });
// 分かれ道ごとの選択肢の数（v2・v3 は 2 択。v4 は 3 択が中心）
export const forkCount = (engine, key) => (engine === 'v4' ? V4.FORK_N[key] || 2 : 2);
export { FORK_KEYS };
export const isEngineId = (x) => ENGINE_IDS.includes(x);
export const engineOf = (rec) => (rec && isEngineId(rec.engine) ? rec.engine : LEGACY_ENGINE);
