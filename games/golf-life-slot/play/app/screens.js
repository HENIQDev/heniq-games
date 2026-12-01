// 画面 ID と、画面どうしの遷移グラフ（docs の 03_NAVIGATION_AND_STATE にもとづく P2 時点の定義。P3 以降で画面を足すときに、ここと tests を更新する）。
// 画面 1〜14 は承認済みUIの番号。未モックの画面（title・name・mode・epilogue・settings・help・odds・dev）は P7 で設計・承認。
export const S = Object.freeze({
  TITLE: 'title', NAME: 'name', MODE: 'mode',
  MAIN: 'main',              // 1 メイン
  DRAW: 'draw',              // 2 抽選・ショット結果
  GROWTH: 'growth',          // 3 成長・能力・順位
  FORK: 'fork',              // 4 分かれ道
  PROTEST: 'protest',        // 5 プロ挑戦
  TOURNAMENT: 'tournament',  // 6 大会結果
  RARE: 'rare',              // 7 レア演出（CUT 01〜04）
  CARD_PRO: 'card-pro',      // 8 結果カード（プロ）
  CARD_AM: 'card-am',        // 9 結果カード（アマ）
  COLLECTION: 'collection',  // 10 称号コレクション
  RANKING: 'ranking',        // 11 ランキング
  MYRANK: 'myrank',          // 12 この人生の順位
  REGISTER: 'register',      // 13 登録の確認
  MONTH: 'month',            // 14 月が替わったとき
  EPILOGUE: 'epilogue', SETTINGS: 'settings', HELP: 'help', ODDS: 'odds', DEV: 'dev',
});

export const ALL_SCREENS = Object.freeze(Object.values(S));
// どの画面からでも開ける（戻ると元の画面へ）
export const ALWAYS = Object.freeze([S.COLLECTION, S.SETTINGS, S.HELP, S.ODDS]);

// from → 進める先（「戻る」はグラフに関係なく、履歴の 1 つ前へ）
export const GRAPH = Object.freeze({
  [S.TITLE]: [S.MODE, S.NAME, S.MAIN, S.RANKING],
  [S.MODE]: [S.NAME, S.TITLE],
  [S.NAME]: [S.MAIN, S.MODE],
  [S.MAIN]: [S.DRAW, S.FORK, S.PROTEST, S.TOURNAMENT, S.RARE, S.EPILOGUE, S.TITLE],
  [S.DRAW]: [S.RARE, S.GROWTH],
  [S.GROWTH]: [S.MAIN, S.FORK, S.PROTEST, S.TOURNAMENT, S.RARE, S.EPILOGUE],
  [S.FORK]: [S.MAIN, S.GROWTH],
  [S.PROTEST]: [S.MAIN, S.GROWTH, S.TOURNAMENT],
  [S.TOURNAMENT]: [S.MAIN, S.GROWTH, S.EPILOGUE],
  [S.RARE]: [S.DRAW, S.GROWTH, S.MAIN],
  [S.EPILOGUE]: [S.CARD_PRO, S.CARD_AM],
  [S.CARD_PRO]: [S.REGISTER, S.TITLE, S.RANKING],
  [S.CARD_AM]: [S.REGISTER, S.TITLE, S.RANKING],
  [S.REGISTER]: [S.MYRANK, S.CARD_PRO, S.CARD_AM],
  [S.MYRANK]: [S.RANKING, S.REGISTER, S.CARD_PRO, S.CARD_AM],
  [S.RANKING]: [S.MYRANK, S.TITLE, S.MONTH],
  [S.MONTH]: [S.RANKING],
  [S.COLLECTION]: [], [S.SETTINGS]: [], [S.HELP]: [], [S.ODDS]: [], [S.DEV]: [],
});

// 戻れない画面（人生の途中の取り消しはしない設計。再開は進行中の人生から）。結果カードからは戻れず、タイトルへ進む
export const NO_BACK = Object.freeze([S.MAIN, S.EPILOGUE, S.CARD_PRO, S.CARD_AM]);
