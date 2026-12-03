// アプリの状態管理。P1 のデータ層（LifeSession・save_store・progress）の「公開 API」だけを通して、画面に値を渡す。
// 画面（UI）は AppState の公開メソッドと読み取り専用のスナップショットだけを使い、エンジン内部（session.engine）には触れない。
import { LifeSession, LifeError } from '../data/life_session.js';
import { newPracticeSeed } from '../data/seed.js';
import * as progress from '../data/progress.js';
import { CURRENT_ENGINE } from '../data/engines.js';

export class AppState {
  // store：createStore() の結果。loadCalibration：校正表を返す非同期関数。today：'YYYY-MM-DD' を返す関数。newSeed：練習シードを作る関数
  constructor({ store, loadCalibration, today = localDay, newSeed = newPracticeSeed, engine = CURRENT_ENGINE }) {
    this._engine = engine;                     // 新しい人生の版（既定は現行の v3。テストなどで v2 を指定できる）
    this._store = store; this._loadCal = loadCalibration; this._today = today; this._newSeed = newSeed;
    this._session = null; this._cal = null; this._calHash = null;
    this._temp = new Map();
    this._subs = new Set();
    this.ready = false; this.calError = null; this.saveStatus = 'fresh'; this.screenId = null; this.notice = null;
  }

  subscribe(fn) { this._subs.add(fn); return () => this._subs.delete(fn); }
  _emit(what) { for (const f of [...this._subs]) f(what, this); }

  async init() {
    this.saveStatus = this._store.load();
    try {
      const c = await this._loadCal();
      this._cal = c.cal; this._calHash = c.hash;
    } catch (e) {
      this.calError = String(e && e.message || e);          // 校正表が読めない：人生は始められない（画面はエラー表示にする）
    }
    this.ready = true;
    this._emit('ready');
    return { saveStatus: this.saveStatus, calError: this.calError };
  }

  // ---- 設定・保存の状態 ----
  get settings() { return { ...this._store.data.settings }; }
  setSetting(key, value) {
    if (!(key in this._store.data.settings)) throw new RangeError('設定の名前が不正：' + key);
    const r = this._store.commit((d) => { d.settings[key] = value; });
    this._emit('settings');
    return r;
  }
  get persistent() { return this._store.persistent; }                 // false なら「保存なし」の警告を出す
  get readOnlySave() { return this._store.readOnly; }
  get progress() { const d = this._store.data; return Object.freeze({ best: d.best, cardCount: d.cardCount, collection: structuredClone(d.collection), history: structuredClone(d.history) }); }
  get calibration() { return { cal: this._cal, hash: this._calHash }; }                // 校正表（履歴の人生の再計算に使う。読み取り専用）
  get hasResume() { return this._store.data.run !== null && this._cal !== null; }

  // ---- 現在の画面・画面ごとの一時状態（画面を出るときに消す） ----
  setScreen(id) { this.screenId = id; this._emit('screen'); }
  temp(screenId) { if (!this._temp.has(screenId)) this._temp.set(screenId, {}); return this._temp.get(screenId); }
  clearTemp(screenId) { this._temp.delete(screenId); }

  // ---- 人生（P1 の公開 API 経由） ----
  get life() {
    const s = this._session;
    if (!s) return null;
    // 読み取り専用のスナップショット。engine（エンジン内部の記録）は含めない
    return Object.freeze({ engineId: s.engineId, seed: s.seed, mode: s.mode, forced: { ...s.forced }, pos: s.pos, finished: s.finished, view: s.view, current: s.current, result: s.result });
  }

  startLife({ mode = 'practice' } = {}) {
    if (this._cal === null) throw new LifeError('NO_CAL', '校正表が読み込めていません');
    if (mode !== 'practice') throw new LifeError('UNSUPPORTED_MODE', 'このモードは P6 以降（サーバー発行のシードが必要）');
    this._session = new LifeSession({ seed: this._newSeed(), mode, cal: this._cal, calHash: this._calHash, engine: this._engine });
    this._temp.clear();
    this._save((d) => progress.beginRun(d, this._session));
    this._emit('life');
    return this.life;
  }

  // 保存した人生を再開。再計算の不一致・版の違いなどは破棄して、理由を返す（呼び出し側が通知を出す）
  resumeLife() {
    const rec = this._store.data.run;
    if (!rec) return { ok: false, code: 'NO_RUN' };
    try {
      this._session = LifeSession.restore(rec, { cal: this._cal, calHash: this._calHash });
    } catch (e) {
      this._session = null;
      this._save((d) => progress.discardRun(d));
      this._emit('life');
      return { ok: false, code: e.code || 'ERROR' };
    }
    this._temp.clear();
    this._emit('life');
    return { ok: true, life: this.life };
  }

  advance() {
    const s = this._need();
    const step = s.advance();
    if (step) this._save((d) => progress.saveRunPos(d, s));
    this._emit('life');
    return step;
  }

  choose(key, value) {
    const s = this._need();
    s.choose(key, value);                                              // 拒否されると LifeError を投げる（状態は元のまま）
    this._save((d) => progress.saveRunPos(d, s));
    this._emit('life');
    return this.life;
  }

  // 人生が終わったとき：図鑑・自己ベスト・カード番号・履歴を更新して、進行中の記録を消す
  finishLife() {
    const s = this._need();
    const r = this._store.commit((d) => progress.finishRun(d, s, this._today()));
    this._emit('life');
    return r.result;
  }

  abandonLife() {
    this._session = null;
    this._save((d) => progress.discardRun(d));
    this._emit('life');
  }

  resetAllData() {
    this._store.reset();
    this._session = null; this._temp.clear();
    this._emit('reset');
  }

  _need() { if (!this._session) throw new LifeError('NO_LIFE', '人生が始まっていません'); return this._session; }
  _save(mutator) { return this._store.commit(mutator); }
}

export function localDay(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
