// 人生の実行管理。エンジン（v2／v3。engines.js）の simulateLife を呼び、記録（view）を 1 手ずつ進める。
// - 同じ seed・同じ forced なら同じ人生（決定論）。分かれ道の選択は forced に足して同じ seed で再計算する。
// - 選択のあとで、すでに進んだ部分（pos より前）が変わるなら、その選択は拒否して元に戻す（巻き戻し・取り消しはしない）。
// - 保存は {seed, forced, pos, mode, calHash, digest} だけ。再開はエンジンの再計算で復元し、digest で一致を確かめる。
import { ENGINES, FORK_KEYS, LEGACY_ENGINE, isEngineId, forkCount } from './engines.js';
import { buildView } from './life_view.js';
import { isValidSeed } from './seed.js';
import { fnv1a } from './hash.js';

export const ENGINE_ID = LEGACY_ENGINE;   // 版を指定しないときの既定（v2）。新しい人生の版は AppState が指定する（engines.js の CURRENT_ENGINE）。保存済みの人生は、記録された版で再開する
export const MODES = ['practice', 'ranked'];     // ranked は P6 以降（サーバー発行のシード）。P1 では practice だけを使う

export class LifeError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// 人生の結果の指紋（離散値と人生ポイントのビット列）。記録・再開の整合確認用
export function lifeDigest(L) {
  const f = new Float64Array(2);
  f[0] = L.fame; f[1] = L.prize;
  const bits = Array.from(new Uint32Array(f.buffer)).join(',');
  return fnv1a([L.seed, L.title, L.pro ? 1 : 0, L.overall, L.wins, L.majors, L.log.length, JSON.stringify(L.fork), bits].join('|'));
}

function checkForced(forced, engine) {
  const out = {};
  for (const k of Object.keys(forced || {})) {
    if (!FORK_KEYS.includes(k)) throw new LifeError('BAD_FORCED', '分かれ道の記号が不正：' + k);
    if (!Number.isInteger(forced[k]) || forced[k] < 0 || forced[k] >= forkCount(engine, k)) throw new LifeError('BAD_FORCED', '分かれ道の値が範囲外：' + k);
    out[k] = forced[k];
  }
  return out;
}

export class LifeSession {
  constructor({ seed, forced = {}, pos = 0, mode = 'practice', cal, calHash, engine = ENGINE_ID }) {
    if (!isEngineId(engine)) throw new LifeError('BAD_ENGINE', 'エンジンの版が不正：' + engine);
    this.engineId = engine;
    if (!isValidSeed(seed)) throw new LifeError('BAD_SEED', 'seed が不正');
    if (!MODES.includes(mode)) throw new LifeError('BAD_MODE', 'モードが不正：' + mode);
    if (!cal) throw new LifeError('NO_CAL', '校正表がありません');
    this.seed = seed; this.mode = mode; this.cal = cal; this.calHash = calHash || null;
    this.forced = checkForced(forced, engine);
    this._run();
    if (!Number.isInteger(pos) || pos < 0 || pos > this.view.stepCount) throw new LifeError('BAD_POS', '再生位置が不正');
    this.pos = pos;
  }

  _run() {
    const L = ENGINES[this.engineId].simulateLife(this.seed, this.forced, this.cal);
    this.engine = L;                                   // エンジンの出力（読み取り専用として扱う）
    this.view = buildView(L, this.cal);                // 画面表示用データ（エンジンの出力とは別）
    this.digest = lifeDigest(L);
  }

  get finished() { return this.pos >= this.view.stepCount; }
  get current() { return this.pos > 0 ? this.view.steps[this.pos - 1] : null; }     // 直前に再生した 1 手
  get result() { return this.finished ? this.view.result : null; }                  // 結果は最後まで進めたあとだけ

  // 1 手進める（終わっていれば何もしない）。進めた手を返す
  advance() {
    if (this.finished) return null;
    const s = this.view.steps[this.pos];
    this.pos += 1;
    return s;
  }

  // 分かれ道を決める。すでに決めた記号・すでに進んだ部分が変わる選択は拒否する
  choose(key, value) {
    if (!FORK_KEYS.includes(key) || !Number.isInteger(value) || value < 0 || value >= forkCount(this.engineId, key)) throw new LifeError('BAD_FORCED', '分かれ道の指定が不正');
    if (this.finished) throw new LifeError('FINISHED', '人生が終わったあとは分かれ道を選べない');
    if (key in this.forced) throw new LifeError('ALREADY_CHOSEN', '決めた分かれ道は変えられない：' + key);
    const prev = { engine: this.engine, view: this.view, digest: this.digest, forced: this.forced };
    this.forced = { ...this.forced, [key]: value };
    this._run();
    const a = JSON.stringify(prev.engine.log.slice(0, this.pos)), b = JSON.stringify(this.engine.log.slice(0, this.pos));
    if (a !== b || this.view.stepCount < this.pos) {
      Object.assign(this, prev);
      throw new LifeError('PAST_CHANGED', 'この選択は、すでに進んだ部分を変えてしまうため選べません');
    }
    return this.view;
  }

  serialize() {
    return { engine: this.engineId, seed: this.seed, forced: { ...this.forced }, pos: this.pos, mode: this.mode, calHash: this.calHash, digest: this.digest };
  }

  // 保存した記録から再開する。エンジン・校正表の版が違う／再計算の指紋が違うときはエラー（呼び出し側が破棄して新しく始める）
  static restore(rec, { cal, calHash }) {
    if (!rec || typeof rec !== 'object') throw new LifeError('BAD_RECORD', '記録が不正');
    if (!isEngineId(rec.engine)) throw new LifeError('ENGINE_MISMATCH', 'エンジンの版が違います');
    if ((rec.calHash || null) !== (calHash || null)) throw new LifeError('CAL_MISMATCH', '校正表の版が違います');
    const s = new LifeSession({ seed: rec.seed, forced: rec.forced, pos: rec.pos, mode: rec.mode, cal, calHash, engine: rec.engine });
    if (s.digest !== rec.digest) throw new LifeError('DIGEST_MISMATCH', '再計算の結果が記録と一致しません');
    return s;
  }
}
