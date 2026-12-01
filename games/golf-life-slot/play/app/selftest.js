// 自己テスト（?selftest=1）：全ゲーム共通の確認の窓口。結果は <pre id="selftest-result"> に JSON で出す（ヘッドレス Chrome が読む）。
// 実際の保存データには触れず、メモリだけの保存で確かめる。確かめる内容：画面の表示・校正表の復元・エンジンの決定論・人生の完走と記録・画面遷移・モーダル。
import { AppState } from './app_state.js';
import { createStore } from '../data/save_store.js';
import { loadCalibration } from '../data/calibration.js';
import { S } from './screens.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
}

export async function runSelfTest({ router, shell }) {
  const result = { game: 'golf-life-slot', checks: {}, ok: false };
  const check = (name, v) => { result.checks[name] = !!v; };
  try {
    check('title', router.currentId === S.TITLE && !!document.querySelector('h1'));
    const seeds = [1234567, 7654321];
    const mk = async () => { let i = 0; const a = new AppState({ store: createStore(memoryStorage()), loadCalibration: () => loadCalibration(), today: () => '2026-12-01', newSeed: () => seeds[i++ % 2] }); await a.init(); return a; };
    const a = await mk(), b = await mk();
    check('calibration', a.calError === null && a.ready);
    const la = a.startLife(), lb = b.startLife();
    check('deterministic', la.seed === lb.seed && JSON.stringify(la.view) === JSON.stringify(lb.view));
    let n = 0;
    while (!a.life.finished && n < 200) { a.advance(); n += 1; }
    check('life_finishes', a.life.finished && n === a.life.view.stepCount && !!a.life.result.title);
    const fin = a.finishLife();
    check('records', fin.cardNo === 1 && a.progress.cardCount === 1 && !a.hasResume);
    const go = await router.go(S.MAIN);
    check('router_go', go.ok && router.currentId === S.MAIN);
    const bad = await router.go(S.CARD_PRO);
    check('router_rejects_forbidden', !bad.ok && bad.code === 'FORBIDDEN');
    const p = shell.overlay.modal({ title: 'テスト', actions: [{ label: '閉じる', value: 1 }] });
    check('modal_blocks_router', shell.overlay.isModalOpen && (await router.go(S.DRAW)).code === 'MODAL');
    shell.overlay.closeAll();
    await p;
    check('modal_closed', !shell.overlay.isModalOpen);
    result.steps = n;
    result.ok = Object.values(result.checks).every(Boolean);
  } catch (e) {
    result.error = String(e && e.message || e);
  }
  const pre = document.createElement('pre');
  pre.id = 'selftest-result';
  pre.textContent = JSON.stringify(result);
  document.body.append(pre);
}
