// 進行・記録の更新（save_store の commit に渡す変更関数）。画面の状態と保存をつなぐ層。
import { HISTORY_MAX } from './save_store.js';

export function beginRun(draft, session) { draft.run = session.serialize(); }
export function saveRunPos(draft, session) { draft.run = session.serialize(); }
export function discardRun(draft) { draft.run = null; }

// 人生が終わったとき：図鑑・自己ベスト・カード番号・履歴を更新し、進行中の記録を消す。day は 'YYYY-MM-DD'（呼び出し側が渡す）
export function finishRun(draft, session, day) {
  const r = session.result;
  if (!r) throw new Error('人生がまだ終わっていません');
  const hadTitle = Object.prototype.hasOwnProperty.call(draft.collection, r.title);
  if (hadTitle) draft.collection[r.title].count += 1;
  else draft.collection[r.title] = { firstDay: day, count: 1 };
  const eng = session.engineId;                  // 自己ベストは版ごと（版をまたいで点を比べない）。別の版の記録は、その版の最初の人生で置き換わる
  const newBest = draft.best === null || (draft.best.engine || 'v2') !== eng || r.fame > draft.best.fame;
  if (newBest) draft.best = { fame: r.fame, title: r.title, seed: r.seed, ...(eng !== 'v2' ? { engine: eng } : {}) };
  draft.cardCount += 1;
  draft.history.unshift({ seed: r.seed, forced: { ...session.forced }, title: r.title, fame: r.fame, grade: r.grade, pro: r.pro, day, mode: session.mode, ...(session.engineId !== 'v2' ? { engine: session.engineId } : {}) });   // v3 以降の人生だけ版を記録（記録の無いものは v2）
  if (draft.history.length > HISTORY_MAX) draft.history.length = HISTORY_MAX;
  draft.run = null;
  return { newTitle: !hadTitle, newBest, cardNo: draft.cardCount };
}
