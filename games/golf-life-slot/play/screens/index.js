// 画面 1〜5 と、節目の結果・人生のおわり（暫定）の登録。
import { S } from '../app/screens.js';
import { mainScreen } from './main_screen.js';
import { drawScreen } from './draw_screen.js';
import { growthScreen } from './growth_screen.js';
import { forkScreen } from './fork_screen.js';
import { protestScreen } from './protest_screen.js';
import { epilogueScreen } from './interlude_screen.js';
import { tournamentScreen } from './tournament_screen.js';
import { cardScreen } from './card_screen.js';
import { collectionScreen } from './collection_screen.js';
import { rareScreen } from './rare_cuts.js';
import { rankingScreen, myRankScreen, registerScreen, monthScreen } from './ranking_screens.js';
import { livesOf } from '../data/local_board.js';

export function lifeScreens(ctx) {
  // 履歴の人生を、エンジンで再計算して表示用に使う（端末内だけ。保存形式は増やさない）
  ctx._lives = (hist, engine = null) => { const c = ctx.state.calibration; return livesOf(hist, c.cal, c.hash, engine); };   // engine を渡すと、その版の人生だけ
  return {
    [S.MAIN]: mainScreen(ctx), [S.DRAW]: drawScreen(ctx), [S.GROWTH]: growthScreen(ctx), [S.FORK]: forkScreen(ctx), [S.PROTEST]: protestScreen(ctx),
    [S.TOURNAMENT]: tournamentScreen(ctx), [S.EPILOGUE]: epilogueScreen(ctx),
    [S.CARD_PRO]: cardScreen(ctx, 'pro'), [S.CARD_AM]: cardScreen(ctx, 'amateur'), [S.COLLECTION]: collectionScreen(ctx), [S.RARE]: rareScreen(ctx), [S.RANKING]: rankingScreen(ctx), [S.MYRANK]: myRankScreen(ctx), [S.REGISTER]: registerScreen(ctx), [S.MONTH]: monthScreen(ctx),
  };
}
