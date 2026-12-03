// 端末への保存（localStorage）。WEB_GAMES/CLAUDE.md の保存ルールの範囲：秘密情報・個人情報は保存しない。
// 形式：{ v: 版, sum: 検査値, data: {...} } を 1 つのキーに保存。版が古ければ順に変換、新しければ上書きしない。
// 破損（JSON 不正・検査値の不一致・内容の不正）は、壊れた原文を別キーに 1 つだけ退避して、初期状態で始める（復旧方針）。
// 保存が使えない（プライベートブラウズ・容量超過など）ときも遊べる：メモリだけで動き、persistent=false を返す。
import { fnv1a } from './hash.js';
import { ENGINE_IDS, forkCount } from './engines.js';

export const SAVE_KEY = 'heniq.golf-life-slot.save';
export const BAD_KEY = SAVE_KEY + '.bad';
export const SAVE_VERSION = 1;
export const HISTORY_MAX = 20;
export const MODES = ['practice', 'ranked'];

export function defaultData() {
  return { settings: { volume: 70, reduceMotion: 'system' }, best: null, collection: {}, cardCount: 0, run: null, history: [] };
}

const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isStr = (x, max) => typeof x === 'string' && x.length > 0 && x.length <= max;
const isDay = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isForced = (f, engine = 'v2') => f && typeof f === 'object' && !Array.isArray(f) && Object.keys(f).every((k) => 'ABCDEF'.includes(k) && k.length === 1 && Number.isInteger(f[k]) && f[k] >= 0 && f[k] < forkCount(engine, k));

function bad(msg) { const e = new Error(msg); e.code = 'INVALID'; throw e; }

// 内容の検査。不正なら例外。正常なら、既知の項目だけを取り出した新しいオブジェクトを返す（余分な項目は捨てる）
export function validate(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) bad('data');
  const s = d.settings;
  if (!s || !isInt(s.volume, 0, 100) || !['system', 'on', 'off'].includes(s.reduceMotion)) bad('settings');
  const out = { settings: { volume: s.volume, reduceMotion: s.reduceMotion }, best: null, collection: {}, cardCount: 0, run: null, history: [] };
  if (d.best !== null) {
    const b = d.best;
    if (!b || !isNum(b.fame) || !isStr(b.title, 40) || !isInt(b.seed, 0, Number.MAX_SAFE_INTEGER) || !(b.engine === undefined || ENGINE_IDS.includes(b.engine))) bad('best');
    out.best = { fame: b.fame, title: b.title, seed: b.seed, ...(b.engine && b.engine !== 'v2' ? { engine: b.engine } : {}) };
  }
  if (!d.collection || typeof d.collection !== 'object' || Array.isArray(d.collection)) bad('collection');
  const keys = Object.keys(d.collection);
  if (keys.length > 100) bad('collection size');
  for (const k of keys) {
    const c = d.collection[k];
    if (!isStr(k, 40) || !c || !isDay(c.firstDay) || !isInt(c.count, 1, 1e9)) bad('collection item');
    out.collection[k] = { firstDay: c.firstDay, count: c.count };
  }
  if (!isInt(d.cardCount, 0, 1e9)) bad('cardCount');
  out.cardCount = d.cardCount;
  if (d.run !== null) {
    const r = d.run;
    if (!r || !ENGINE_IDS.includes(r.engine) || !isInt(r.seed, 0, Number.MAX_SAFE_INTEGER) || !isForced(r.forced, r.engine) || !isInt(r.pos, 0, 1000) || !MODES.includes(r.mode)
      || !(r.calHash === null || isStr(r.calHash, 80)) || !isStr(r.digest, 16)) bad('run');
    out.run = { engine: r.engine, seed: r.seed, forced: { ...r.forced }, pos: r.pos, mode: r.mode, calHash: r.calHash, digest: r.digest };
  }
  if (!Array.isArray(d.history) || d.history.length > HISTORY_MAX) bad('history');
  for (const h of d.history) {
    if (!h || !isInt(h.seed, 0, Number.MAX_SAFE_INTEGER) || !(h.engine === undefined || ENGINE_IDS.includes(h.engine)) || !isForced(h.forced, h.engine || 'v2') || !isStr(h.title, 40) || !isNum(h.fame) || !isStr(h.grade, 2)
      || typeof h.pro !== 'boolean' || !isDay(h.day) || !MODES.includes(h.mode)) bad('history item');
    out.history.push({ seed: h.seed, forced: { ...h.forced }, title: h.title, fame: h.fame, grade: h.grade, pro: h.pro, day: h.day, mode: h.mode, ...(h.engine && h.engine !== 'v2' ? { engine: h.engine } : {}) });   // v3 以降の人生だけ版を記録（記録の無いものは v2）
  }
  return out;
}

// 版ごとの変換（古い版 → 次の版）。今は版 1 だけ。版を上げるときはここに追加し、テストを足す
const MIGRATIONS = {};

export function migrate(env) {
  let { v, data } = env;
  while (v < SAVE_VERSION) {
    if (!MIGRATIONS[v]) bad('no migration from ' + v);
    data = MIGRATIONS[v](data);
    v += 1;
  }
  return data;
}

export function envelope(data) {
  return JSON.stringify({ v: SAVE_VERSION, sum: fnv1a(JSON.stringify(data)), data });
}

export function parseEnvelope(raw) {
  let env;
  try { env = JSON.parse(raw); } catch { bad('json'); }
  if (!env || typeof env !== 'object' || !Number.isInteger(env.v) || env.v < 1 || typeof env.sum !== 'string' || !('data' in env)) bad('envelope');
  if (env.sum !== fnv1a(JSON.stringify(env.data))) bad('checksum');
  return env;
}

export function safeStorage() {
  try {
    const s = globalThis.localStorage;
    const k = SAVE_KEY + '.probe';
    s.setItem(k, '1'); s.removeItem(k);
    return s;
  } catch { return null; }
}

export function createStore(storage = safeStorage()) {
  let data = defaultData();
  let status = 'fresh', persistent = !!storage, readOnly = false;

  function load() {
    data = defaultData(); readOnly = false; persistent = !!storage;
    if (!storage) { status = 'unavailable'; return status; }
    let raw;
    try { raw = storage.getItem(SAVE_KEY); } catch { persistent = false; status = 'unavailable'; return status; }
    if (raw === null) { status = 'fresh'; return status; }
    try {
      const env = parseEnvelope(raw);
      if (env.v > SAVE_VERSION) { status = 'future'; readOnly = true; return status; }   // 新しい版の保存は上書きしない
      data = validate(migrate(env));
      status = 'ok';
    } catch {
      try { storage.setItem(BAD_KEY, raw); } catch { /* 退避できなくても続ける */ }
      data = defaultData();
      status = 'recovered';
    }
    return status;
  }

  function write() {
    if (!storage || readOnly) return false;
    try { storage.setItem(SAVE_KEY, envelope(data)); persistent = true; return true; } catch { persistent = false; return false; }
  }

  // mutator(draft) で変更し、検査してから保存する。検査に通らなければ変更は捨てる（例外を投げる）
  function commit(mutator) {
    const draft = JSON.parse(JSON.stringify(data));
    const result = mutator(draft);
    data = validate(draft);
    const saved = write();
    return { saved, persistent, readOnly, result };
  }

  function reset() {
    data = defaultData(); readOnly = false;
    try { if (storage) { storage.removeItem(SAVE_KEY); storage.removeItem(BAD_KEY); } } catch { /* 無視 */ }
    status = 'fresh';
  }

  return { load, commit, reset, get data() { return data; }, get status() { return status; }, get persistent() { return persistent; }, get readOnly() { return readOnly; } };
}
