# 素材・ライブラリの権利情報（ASSET_LICENSES.md）

HENIQ の知的財産権・著作権管理ルールに基づく台帳。**ゲームを追加・更新するたびに、そのゲームの節（`## <id>`）を更新する。公開の関門（`build.py --release`）は、published のゲームの節がないと止まる。**

## ルール
- 画像・音・フォント・ライブラリ・外部コードを使うときは、**出典・作者・ライセンス・入手元・使った場所・確認日**を記録する。
- 外部の素材・コードは、ライセンスが商用利用・再配布・改変を許し、帰属表示などの条件を守れるものだけ使う。ライセンスが不明なものは使わない。
- 参考ゲームは着想だけ。ソースコード・画像・音・キャラクター・デザイン・文章・数値は写さない。
- 生成 AI で作った素材を使う場合は、その旨とツール名・利用条件を記録する（現時点では使っていない）。
- 有料素材・要登録のサービスは、導入前に必ず相談する。

## 共通（全ゲーム）
| 項目 | 内容 | 出典・ライセンス | 確認日 |
|---|---|---|---|
| `platform/core/*.js`・`platform/ui/*`・`store/*`・`tools/*`（`cdp.py`・`perf_runs.py` を含む）・`tests/*` | 共通基盤・ストア・ビルド。**すべて HENIQ（このプロジェクト）が書いたコード** | 自作 | 2026-11-22 |
| 乱数（`platform/core/rng.js`） | mulberry32 というパブリックドメインの小さな乱数のアルゴリズムを、自分で実装 | アルゴリズムはパブリックドメイン。コードは自作 | 2026-11-22 |
| コントラスト計算（`tools/catalog.py`） | WCAG の公開された式 | 公開された規格の式。コードは自作 | 2026-11-22 |
| HENIQ のロゴ（ストアのヘッダー） | `store/heniq-logo.png`（元：公式サイトのリポジトリの `assets/images/logo-small.png`、276×34） | HENIQ（オーナー）のブランドのロゴ。公式サイトで使っているものと同じ（コピー）。HP のロゴの元データには手を加えていない | HENIQ のブランド資産（自社） | 2026-11-22 |
| 外部ライブラリ・CDN・外部コード | **使っていない**（Python 標準機能のみ。JS は素のブラウザ機能のみ。ビルドが外部 URL を禁止して検査） | — | 2026-11-22 |
| フォント | **フォントファイルは同梱・配信していない。** CSS は OS 標準のフォントを指定するだけ（閲覧者の端末のフォントを使う） | — | 2026-11-22 |
| 開発ツール | Google Chrome（ヘッドレス）をテストと画像の生成に使用。成果物には含まれない | — | 2026-11-22 |

**注意（要判断）**：下のスクリーンショット・共有用画像（PNG）には、Mac の OS 標準フォント（ヒラギノ丸ゴ ProN）で描いた文字が、画像として含まれる。画像としての利用は一般的だが、Apple のフォントの利用条件の最終確認はオーナーの判断とする。気になる場合は、OFL ライセンスのフォント（例：M PLUS Rounded 1c）を入手して差し替える（導入前に相談）。

## ball-dodge
| 素材 | 場所 | 作者・作り方 | ライセンス／権利 | 確認日 |
|---|---|---|---|---|
| ゲーム内の絵（ボール・キャラクター・背景・演出） | `games/ball-dodge/play/main.js` | HENIQ が Canvas の描画コードで生成。外部画像なし | 自作 | 2026-11-22 |
| 効果音（開始・ニアミス・波の警告・マイルストーン・ゲームオーバー） | `play/main.js`（`audio.tone` の呼び出し） | WebAudio の発振器で合成。録音・サンプルなし | 自作 | 2026-11-22 |
| BGM（8 小節のループ） | `play/main.js` の `BGM` | 単純な音階の並びを自作。**既存の曲を参照・転用していない**（ありふれた音階の上昇・下降のみ） | 自作 | 2026-11-22 |
| キービジュアル・カード画像 | `store/art/hero.svg`・`card.svg` | HENIQ が SVG を手書き | 自作 | 2026-11-22 |
| 共有用画像 | `store/art/og.png` | 上の `hero.svg` ＋ 題名の文字を、`docs/art-src/og.html` から Chrome で書き出し（文字はヒラギノ丸ゴ ProN。上の注意を参照） | 自作（フォントは要判断） | 2026-11-22 |
| スクリーンショット 3 枚 | `store/art/shot-*.png` | 自分のゲームを、ボットで再生して自動撮影（`?shot=`） | 自作（文字のフォントは要判断） | 2026-11-22 |
| 詳細ページの配色・装飾 | `store/theme.css` | HENIQ が作成。外部のテンプレートなし | 自作 | 2026-11-22 |
| 外部素材・外部コード | なし | — | — | 2026-11-22 |

## stone-dash（iOS）
**素材はすべて HENIQ の iOS ゲーム「STONE DASH!」（`~/Documents/HENIQ/GAME/飛び石`）の自作の物と、ライセンスが明確なフォント（SIL OFL 1.1）だけ。Mac の標準フォントで描いた文字は使っていない。** Unity 側の素材台帳は飛び石の `Documents/ASSET_LICENSES.md`。
| 素材 | 場所 | 作者・作り方 | ライセンス／権利 | 確認日 |
|---|---|---|---|---|
| スクリーンショット 6 枚 | `games/stone-dash/store/art/shot-1-chase.jpg`・`shot-2-speedrun.jpg`・`shot-3-speedup.jpg`・`shot-4-caught.jpg`・`shot-5-revive.jpg`・`shot-6-achievements.jpg` | 飛び石の `Advertising/AppStore/_raw/ja/` の撮影（Simulator で実際のゲームを動かした画面）を、上の Dynamic Island と下の広告の帯・開発ビルドの表示を外して切り抜き、540×1002 に縮小しただけ（文字の合成なし）。メタデータを除去 | 自作。画面の中の文字は、ゲームが iOS の標準フォントで表示した物（下の注意） | 2026-11-26 |
| キービジュアル・共有用画像・カード画像 | `store/art/hero.jpg`・`og.jpg`・`card.jpg` | 実際のゲームの画面 3 枚（上と同じ撮影。切り抜き・縮小だけ）とアプリのアイコン（`Assets/Tobiishi/Art/Icon/app_icon.png`、自作。ロゴの書体は Inter＝OFL）を、黒の背景に並べ、題名を描いた（CoreGraphics。スクリプトは作業用で非公開） | 自作。題名の書体：**Inter**（英字）・**Noto Sans CJK**（日本語）。どちらも **SIL Open Font License 1.1**（Blender 5.2 に同梱のファイル `datafiles/fonts/Inter.woff2`・`Noto Sans CJK Regular.woff2` を読み込んで描画。権利表記は Blender の `text/license/license.md`：Inter＝Copyright 2020 The Inter Project Authors、Noto＝Copyright 2018 The Noto Project Authors）。フォントのファイルは同梱・配信しない | 2026-11-26 |
| 詳細ページの配色・装飾 | `store/theme.css` | HENIQ が作成 | 自作 | 2026-11-26 |
| 外部素材・外部コード・外部ライブラリ | なし | — | — | 2026-11-26 |

注意：スクリーンショットとキービジュアルの中のゲームの画面には、ゲームが実行中に iOS の標準フォントで表示した文字（ボタンの「左・中・右」、タイム、案内の文など）が写っている。これはアプリの画面そのもの（App Store の掲載画像と同じ）で、こちらで文字を合成した物ではない。Mac の標準フォントの利用条件（macOS の使用許諾契約 E 項）は「Apple ソフトウェアの実行中の表示と印刷」だけを明記しているため、**合成する文字には使わない**ことにした（2026-11-26）。

## crowd-sprint
2D の比較版（Canvas 2D の疑似 3D）。完成版は下の `crowd-sprint-3d`。

| 素材 | 場所 | 作者・作り方 | ライセンス／権利 | 確認日 |
|---|---|---|---|---|
| ランナーのスプライト（色違い 6＋プレイヤー × 7 ポーズ） | `games/crowd-sprint/play/sprites.js` | HENIQ が Canvas の図形で起動時に描画。外部画像なし。参考ゲームのキャラクターは使っていない（人型の単純な図形） | 自作 | 2026-11-22 |
| ゲーム内の背景・トラック・ゴール・HUD | `play/main.js` | HENIQ が Canvas の描画コードで生成 | 自作 | 2026-11-22 |
| 効果音（カウントダウン・衝突・転倒・ジャンプ・ダッシュ・追い抜き・順位の桁・ゴール） | `play/main.js`（`audio.tone`／`audio.noise`） | WebAudio の発振器と、数式で作ったノイズで合成。録音・サンプルなし | 自作 | 2026-11-22 |
| BGM（ドラムとメロディの 32 ステップのループ） | `play/main.js` の `BGM` | 単純な音階の並びとリズムを自作。**既存の曲を参照・転用していない** | 自作 | 2026-11-22 |
| キービジュアル・カード画像 | `store/art/hero.svg`・`card.svg` | `docs/art-src/make_art.py`（HENIQ が書いた生成スクリプト）で、図形だけを描いて生成 | 自作 | 2026-11-22 |
| 共有用画像 | `store/art/og.jpg` | 上の `hero.svg` ＋ 題名の文字を、`docs/art-src/og.html` から Chrome で書き出し（文字はヒラギノ丸ゴ ProN。上の注意を参照）。macOS の `sips` で JPEG に変換 | 自作（フォントは要判断） | 2026-11-22 |
| スクリーンショット 3 枚 | `store/art/shot-run.jpg`・`shot-goal.jpg`・`shot-result.jpg` | 自分のゲームを、ボットで再生して自動撮影（`?shot=`）。`sips` で JPEG に変換 | 自作（文字のフォントは要判断） | 2026-11-22 |
| 詳細ページの配色・装飾 | `store/theme.css` | HENIQ が作成 | 自作 | 2026-11-22 |
| 参考ゲーム（581万人100m走・爆走キックボード） | — | 仕組みの考え方だけを研究（`games/crowd-sprint/docs/RESEARCH.md`）。**ソースコード・画像・音・キャラクター・デザイン・文章・数値は使っていない。** 順位の仕組み・ドラフト・ダッシュ中の横移動の制限などは独自の設計。演出の人数（8,888,888）も参考の数字とは別 | — | 2026-11-22 |
| 外部素材・外部コード | なし | — | — | 2026-11-22 |

## crowd-sprint-3d
完成版（3D）。**外部のライブラリ・3D モデル・テクスチャ・フォント・画像は一切使っていない。** WebGL2 はブラウザ標準の API。
| 素材 | 場所 | 作者・作り方 | ライセンス／権利 | 確認日 |
|---|---|---|---|---|
| ランナーの 3D モデル（LOD0／1／2） | `games/crowd-sprint-3d/play/gl/model.js` | HENIQ が、箱と球の座標をコードで生成（外部のモデルファイルなし）。形は一般的な人型の単純化で、参考ゲームのキャラクターは使っていない | 自作 | 2026-11-22 |
| ランナーの動き（走り・転倒・ジャンプなど） | `play/gl/renderer.js`（頂点シェーダー） | HENIQ が数式で作成（モーションデータなし） | 自作 | 2026-11-22 |
| 地面・空・影・シェーダー全般 | `play/gl/renderer.js` | HENIQ が GLSL で記述。テクスチャなし | 自作 | 2026-11-22 |
| 柵・観客席と観客・ゴールゲート・遠景のビル | `play/gl/world.js` | HENIQ が、箱の座標をコードで生成（乱数の種を固定） | 自作 | 2026-11-22 |
| 行列・WebGL のヘルパー | `play/gl/math.js` | 標準的な 4×4 行列の式を、自分で実装 | 公開された数学の式。コードは自作 | 2026-11-22 |
| 効果音・BGM | `play/main.js`（`audio.tone`／`audio.noise`） | WebAudio で合成（2D 版と同じ作り。録音・サンプルなし）。既存の曲を参照・転用していない | 自作 | 2026-11-22 |
| ゲーム内の HUD | `play/main.js` | Canvas 2D で描画（数字・文字・バー・ボタンのみ） | 自作 | 2026-11-22 |
| スクリーンショット 4 枚 | `store/art/shot-run.jpg`・`shot-late.jpg`・`shot-goal.jpg`・`shot-result.jpg` | 自分の 3D ゲームを、ボットで再生して自動撮影（`?shot=`）。`sips` で JPEG に変換 | 自作（文字のフォントは要判断） | 2026-11-22 |
| キービジュアル・共有用画像・カード画像 | `store/art/hero.jpg`・`og.jpg`・`card.jpg` | 上のスクリーンショットを、`docs/art-src/hero.html`・`og.html`・`card.html` で組み合わせ、題名の文字（ヒラギノ ProN。上の注意を参照）を重ねて Chrome で書き出し | 自作（フォントは要判断） | 2026-11-22 |
| 詳細ページの配色・装飾 | `store/theme.css` | HENIQ が作成（2D 版と同じデザイン） | 自作 | 2026-11-22 |
| 参考ゲーム（581万人100m走・爆走キックボード） | — | 仕組みの考え方だけを研究（`games/crowd-sprint-3d/docs/RESEARCH.md`）。**コード・画像・音・キャラクター・デザイン・文章・数値は使っていない** | — | 2026-11-22 |
| 外部素材・外部コード・外部ライブラリ（three.js など） | なし | 検討したが不採用（`docs/TECH_DESIGN.md`） | — | 2026-11-22 |

## butt-sumo
**外部のライブラリ・3D モデル・テクスチャ・フォント・画像・音声・コードは一切使っていない。** WebGL2・WebAudio・WebSocket はブラウザ標準の API。サーバー側（`server/butt-sumo/`）も、Cloudflare Workers の標準 API だけ（外部パッケージなし）。
| 素材 | 場所 | 作者・作り方 | ライセンス／権利 | 確認日 |
|---|---|---|---|---|
| 10 体のキャラクターの 3D モデル（おじさん・ニワトリ・ゴリラ・カエル・ハンバーガー・プリン・寿司・ロボット・巨大な赤ちゃん・謎の生物） | `games/butt-sumo/play/gl/models.js` | HENIQ が、球・箱・円柱・円錐の座標と色をコードで書いた（外部のモデルファイルなし）。参考ゲームのキャラクターは使っていない（一般的な題材の、独自の造形） | 自作 | 2026-11-23 |
| 基本形状（球・箱・円柱・円錐・円盤）の生成 | `play/gl/mesh.js` | HENIQ が数式で生成 | 自作 | 2026-11-23 |
| キャラクターの動き（歩き・突進・踏ん張り・チャージ・スタン・転倒・勝利） | `play/gl/gfx.js` | HENIQ が数式で作成（モーションデータなし） | 自作 | 2026-11-23 |
| 土俵・観客席・観客・ちょうちん・10 テーマの背景（公園・銭湯・神社・海辺・宇宙・氷・火山・ネオン街・食卓・天空） | `play/gl/world.js` | HENIQ が、図形の座標と色をコードで生成（乱数の種を固定）。テクスチャなし | 自作 | 2026-11-23 |
| シェーダー（階調のライティング・輪郭線・影・空・土俵の模様・粒子） | `play/gl/gfx.js` | HENIQ が GLSL で記述 | 自作 | 2026-11-23 |
| 行列の計算 | `play/gl/mat.js` | 標準的な 4×4 行列の式を、自分で実装 | 公開された数学の式。コードは自作 | 2026-11-23 |
| 効果音（突進・衝突・踏ん張り・必殺・場外・勝敗ほか）と BGM（メニュー・戦闘・ボス） | `play/sfx.js`（`platform/core/audio.js` の合成機能を使用） | WebAudio の発振器とノイズで合成。録音・サンプルなし。BGM の音階・リズムは自作で、既存の曲を参照・転用していない | 自作 | 2026-11-23 |
| メニュー・HUD・ロゴ・ボタンのデザイン | `play/butt.css`・`play/screens.js`・`play/battle.js` | HENIQ が作成。フォントは OS 標準（ファイルは同梱しない） | 自作 | 2026-11-23 |
| ゲームのロジック・AI・100 ステージの設定・オンライン対戦のサーバー | `play/sim.js`・`ai.js`・`stages.js`・`chars.js`・`server/butt-sumo/*` | HENIQ が作成 | 自作 | 2026-11-23 |
| スクリーンショット 6 枚 | `store/art/shot-fight.jpg`・`shot-special.jpg`・`shot-boss.jpg`・`shot-chars.jpg`・`shot-stages.jpg`・`shot-result.jpg` | 自分のゲームを、AI が操作して実際に動かして撮影（`docs/art-src/shoot.py`）。`sips` で JPEG に変換し、メタデータを除去 | 自作（文字のフォントは要判断：上の注意） | 2026-11-23 |
| キービジュアル・共有用画像・カード画像 | `store/art/hero.jpg`・`og.jpg`・`card.jpg` | 上の撮影画面に、題名の文字（ヒラギノ丸ゴ ProN）を重ねて Chrome で書き出し（`docs/art-src/compose.py`） | 自作（フォントは要判断） | 2026-11-23 |
| 詳細ページの配色・装飾 | `store/theme.css` | HENIQ が作成（このゲーム独自のデザイン） | 自作 | 2026-11-23 |
| 参考ゲーム（お尻・相撲系の対戦ゲーム全般） | — | 参照していない（今回の指示に具体的な参考ゲームの指定はなく、仕組みも名前・見た目も独自に設計）。 | — | 2026-11-23 |
| 外部素材・外部コード・外部ライブラリ | なし（ゲームに同梱されるものはすべて自作） | — | — | 2026-11-23 |
| 開発・配備ツール：Node.js v24（nodejs.org の公式配布）と wrangler 4.166.0（Cloudflare 公式の CLI。npm で `server/butt-sumo` に版を固定） | `server/butt-sumo/package.json`・`package-lock.json`（`node_modules` は Git に含めない） | オンライン対戦サーバーを Cloudflare にデプロイするためだけに使用。**成果物（ゲーム・サーバーのコード）には含まれない**（Worker は wrangler が自作コードをまとめるだけ） | Node.js：MIT 等／wrangler：MIT または Apache-2.0（公式リポジトリの表記） | 2026-11-23 |

## golf-life-slot（published・Web β 版。公開用は `games/golf-life-slot/`、設計・検証の資料は `docs/golf-life-slot/`）
素材・コード・リスト・音はすべて HENIQ の自作。外部のライブラリ・画像・音・フォント・辞書は取り込んでいない（有料素材・外部サービスなし）。
| 素材 | 場所 | 作者・作り方 | ライセンス／権利 | 確認日 |
|---|---|---|---|---|
| ゲームのコード・画面（HTML／CSS／JS／SVG） | `games/golf-life-slot/play/` | HENIQ が作成。画面の絵・CSS は、承認済みの UI モック（HENIQ 自作）から、生成スクリプトで転記（`docs/p3/make_sprite_game.py`・`docs/p4/make_css_from_mock.py`・`docs/p5/make_cut_scenes.py`） | 自作 | 2026-12-01 |
| 効果音 15 種 | `play/ui/audio.js` | WebAudio の発振器・ノイズをコードで合成（録音・サンプル・外部音源なし） | 自作 | 2026-12-01 |
| 人生エンジン v2・校正表の度数表 | `play/engine_v2/`・`play/data/cal_freq.json` | HENIQ が自作（乱数は Python と同じ MT19937 のアルゴリズムの自前実装）。度数表は自作の校正表を無損失で変換したもの | 自作 | 2026-12-01 |
| 名前の禁止語リスト v0.2.0・判定の JS 版 | `play/data/name_rules/*.tsv`・`play/data/name_check.js` | **HENIQ が自作**（外部の辞書・サービスは使っていない）。TSV は `docs/golf-life-slot/design_v3/ranking/name_rules/` の複製（同一） | 自作 | 2026-12-01 |
| 大会の対戦相手の名前・学校名の素材 | `play/data/name_pool.js` | HENIQ が新規に作成（姓 60・名 60・学校 24）。実在の人物・団体とは関係なし。禁止語リストでテスト | 自作 | 2026-12-01 |
| アイコン・ストアの絵 | `store/art/icon.svg`・`store/art/card.svg`・`store/art/hero.svg` | HENIQ が SVG を手書き（`docs/release/make_store_art.py`） | 自作 | 2026-12-01 |
| 共有用画像 | `store/art/og.png` | 上の `hero.svg` をヘッドレス Chrome で書き出し。文字は OS 標準のフォントで描いた画像（共通の注意を参照） | 自作 | 2026-12-01 |
| スクリーンショット 5 枚 | `store/art/shot-main.png`・`shot-draw.png`・`shot-fork.png`・`shot-card.png`・`shot-collection.png` | 実際のゲーム画面をヘッドレス Chrome で撮影（ブラウザ上の撮影で、実機ではない）。文字は OS 標準のフォント | 自作 | 2026-12-01 |
| 結果カードの画像（保存・共有） | `play/screens/card_image.js` | 端末内の Canvas に、コードで描く。フォントは OS 標準 | 自作 | 2026-12-01 |
| UI モック 14 画面・未モック 8 画面のモック | `docs/golf-life-slot/design_v3/ui/`・`ui_approved/`・`ui_p7/` | HENIQ が作成。外部画像・フォントなし | 自作 | 2026-12-01 |
| 参考ゲーム（野球人生スロット） | — | 着想（人生をスロットで進める仕組み）だけ。**文章・画像・音・コード・数値は使っていない** | — | 2026-12-01 |
| 外部素材・外部コード・外部ライブラリ | なし | — | — | 2026-12-01 |
