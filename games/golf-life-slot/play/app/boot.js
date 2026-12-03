// 起動：スプライト・動きの設定・状態管理・画面遷移をつなぐ。画面 1〜14 の実装は P3 以降（いまは準備中の画面）。
import { installSprite } from '../ui/sprite.js';
import { applyMotion } from '../ui/motion.js';
import { buildShell } from './shell.js';
import { AppState } from './app_state.js';
import { Router } from './router.js';
import { ALL_SCREENS, ALWAYS, GRAPH, NO_BACK, S } from './screens.js';
import { placeholderScreen } from './placeholder.js';
import { lifeScreens } from '../screens/index.js';
import { frontScreens } from '../screens/front_screens.js';
import { createStore } from '../data/save_store.js';
import { loadCalibration } from '../data/calibration.js';
import { h } from '../ui/dom.js';
import { Sound } from '../ui/audio.js';
import { errorBox, heading, loading } from '../ui/components.js';

const LABELS = { title: 'タイトル', name: '名前入力', mode: 'モード選択', main: 'メイン画面', draw: '抽選・ショット結果', growth: '成長・能力・順位', fork: '分かれ道', protest: 'プロ挑戦', tournament: '大会結果', rare: 'レア演出', 'card-pro': '結果カード（プロ）', 'card-am': '結果カード（アマ）', collection: '称号コレクション', ranking: 'ランキング', myrank: 'この人生の順位', register: '登録の確認', month: '月が替わったとき', epilogue: 'エピローグ', settings: '設定', help: 'ヘルプ', odds: '確率のしくみ', dev: '開発者メニュー' };

export async function boot({ root = document.getElementById('app'), useHistory = true, newSeed, engine } = {}) {
  installSprite();
  const shell = buildShell(root);
  shell.screens.append(h('div', { class: 'screen' }, h('div', { class: 'screen-body' }, loading('はじめています'))));
  const state = new AppState({ store: createStore(), loadCalibration: () => loadCalibration(), ...(newSeed ? { newSeed } : {}), ...(engine ? { engine } : {}) });
  const { calError } = await state.init();
  applyMotion(state.settings.reduceMotion);
  shell.screens.replaceChildren();

  const sound = new Sound({ getVolume: () => state.settings.volume });
  addEventListener('pointerdown', () => sound.unlock(), { capture: true });
  addEventListener('keydown', () => sound.unlock(), { capture: true });
  const ctx = { state, shell, router: null, sound };
  const screens = {};
  for (const id of ALL_SCREENS) screens[id] = placeholderScreen(id, LABELS[id] || id);
  if (calError) {
    screens[S.TITLE] = { create: () => ({ el: h('section', { 'aria-label': 'エラー' }, h('div', { class: 'screen-body' }, heading(2, 'Golf Life Slot'),
      errorBox({ title: 'データを読み込めませんでした', body: '通信やブラウザの状態を確かめて、もう一度開いてください。', actionLabel: '再読み込み', onAction: () => location.reload() })))}) };
  } else {
    Object.assign(screens, frontScreens(ctx));
    Object.assign(screens, lifeScreens(ctx));
  }
  const router = new Router({ host: shell.screens, screens, graph: GRAPH, always: ALWAYS, noBack: NO_BACK, useHistory,
    isBlocked: () => shell.overlay.isModalOpen, onChange: (cur) => state.setScreen(cur.id) });
  ctx.router = router;
  await router.start(S.TITLE);
  if (/[?&]selftest=1/.test(location.search)) import('./selftest.js').then((m) => m.runSelfTest({ router, shell }));
  return { state, router, shell };
}
