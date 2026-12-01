// LIFE の遷移：いまの位置から次の場面を決めて、画面を移る。
import { nextScene, consumeInterlude } from '../data/flow.js';
import { S } from '../app/screens.js';

export const SCENE_LABEL = { spin: 'ティーアップ', fork: '分かれ道へ', protest: 'プロテストへ', interlude: 'つぎへ', end: '人生をふりかえる' };

export function sceneNow(state) {
  return nextScene(state.life, !!state.temp('flow').protestShown);
}

// from：'main'（画面 1）または他の画面。回転なら 1 手進めて画面 2 へ。それ以外は節目の画面へ
export async function proceed({ state, router }, from) {
  if (router.busy || router.isBlocked()) return { ok: false, code: 'BUSY' };      // 遷移できない状態で、先に人生を進めてしまわない
  const scene = sceneNow(state);
  switch (scene.kind) {
    case 'spin':
      if (from !== S.MAIN) return router.reset(S.MAIN);
      state.advance();
      return router.go(S.DRAW);
    case 'fork': return router.go(S.FORK, { key: scene.key });
    case 'protest': return router.go(S.PROTEST, { auto: true });
    case 'interlude': {
      const steps = consumeInterlude(state);
      return router.go(S.TOURNAMENT, { steps });
    }
    default: return router.go(S.EPILOGUE);
  }
}
