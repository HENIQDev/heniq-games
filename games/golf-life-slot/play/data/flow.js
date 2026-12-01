// LIFE の流れ：いまの位置から、次に出す場面を決める（画面 1→2→3→1。節目の割り込み：分かれ道・プロ挑戦・大会など）。
// 場面は view の構造だけで決まる（エンジンの記録は変えない）。
import { pendingFork } from './forks.js';

// 戻り値：{kind:'end'} ／ {kind:'fork', key} ／ {kind:'spin'} ／ {kind:'protest'}（最初の受験の前に 1 回）／ {kind:'interlude'}（大会・受験・進路・シーズンなど。P4 で画面 6・8・9 に置き換える）
export function nextScene(life, protestShown) {
  if (life.finished) return { kind: 'end' };
  const key = pendingFork(life.view, life.pos, life.forced);
  if (key) return { kind: 'fork', key };
  const s = life.view.steps[life.pos];
  if (s.kind === 'spin') return { kind: 'spin' };
  const testsSeen = life.view.steps.slice(0, life.pos).some((x) => x.kind === 'test');
  if (s.kind === 'test' && !protestShown && !testsSeen) return { kind: 'protest' };
  return { kind: 'interlude' };
}

// 次の回転・分かれ道・最初の受験の前（プロ挑戦）・終わりまで、回転以外の手をまとめて進める。進めた手を返す（AppState の公開 API 経由）
export function consumeInterlude(state) {
  const out = [];
  for (;;) {
    const sc = nextScene(state.life, !!state.temp('flow').protestShown);
    if (sc.kind !== 'interlude') break;
    out.push(state.advance());
  }
  return out;
}
