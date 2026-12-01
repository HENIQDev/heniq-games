# P2（共通UI基盤）作業記録

P2 の範囲のみ。画面 1〜14 の個別実装・ゲーム進行ロジックの変更・エンジン／凍結版／ランキング／禁止語の変更は行っていない。

## 作ったもの（`play/`）
| ファイル | 内容 |
|---|---|
| `index.html`・`main.js` | 起動（外部 CSS 4 本・モジュール JS）。雛形の `platform` 参照は外した。`viewport` から `user-scalable=no` を外し拡大できるようにした |
| `ui/tokens.css` | デザイントークン（色・書体・文字サイズ・余白 4px 単位・角丸・影・動き 120/240/480ms・タップ領域）。承認済みUIの `:root` と一致（テストで照合） |
| `ui/layout.css` | アプリ全体（`#app` 最大 480px・中央寄せ・`100dvh`）、ヘッダー、画面領域、画面本体＋下のボタン領域、セーフエリア、画面切り替え、768px 以上・低い画面 |
| `ui/components.css` | 部品の見た目（tokens の変数だけを使う） |
| `ui/motion.css` | 動きの軽減（OS 設定／ゲーム内設定。`data-motion="reduce\|full\|system"`） |
| `ui/dom.js`・`sprite.js`・`motion.js` | DOM 補助（`textContent` で文字を入れる）・二重タップ防止 `tapGuard`・アイコンのスプライト（承認済みの記号 i0〜i6・ck・fl・ax1〜4。インライン style なし）・動き設定 |
| `ui/components.js` | 共通部品（下表） |
| `ui/overlay.js` | モーダル・確認ダイアログ・通知 |
| `app/screens.js` | 画面 ID（22）と遷移グラフ・どこからでも開ける画面・戻れない画面 |
| `app/router.js` | 画面遷移基盤 |
| `app/app_state.js` | 状態管理（P1 の公開 API だけを通す） |
| `app/shell.js`・`placeholder.js`・`boot.js` | 全体の表示領域・準備中の画面・起動 |
| `docs/p2/gallery.html`＋`gallery.js` | 部品見本（開発用・公開物に含まれない） |

## 共通部品（承認済みUIと照合して必要なものだけ）
| 部品 | 元（承認済みUI） | 備考 |
|---|---|---|
| `button`（`.tee`／`ghost`／`compact`） | TeeButton（高さ 56px のピル） | 二重タップ防止・非同期完了まで `aria-busy`・hint |
| `card`（`.sheet`） | InfoSheet | `aria-labelledby` |
| `shotPill`／`chip` | ShotPill／増分チップ | 形＋色＋文字（色だけで伝えない） |
| `heading`／`note` | 見出し（明朝）／補足 12px | |
| `stat` | RankPlate の数字 | 大きい数字＋単位 |
| `gauge` | 4 軸メーター（セグメント） | `role=meter`・値は文字でも併記 |
| `lifeBar` | LifeBar（6 段階） | ヘッダー用 |
| `Overlay.modal`／`confirm` | （承認済みUIに無いため最小限） | 背面 inert・フォーカス閉じ込め・Escape・フォーカス復帰・2 枚重ね |
| `Overlay.toast` | Toast | 同時 3 件・自動で消える・エラーは `role=alert` |
| `loading`／`emptyState`／`errorBox` | Empty（承認済み）ほか | 読み込み中・データなし・エラー |
| `scrollArea` | — | キーボードでスクロールできる（`tabindex=0`＋名前） |
- 画面ごとの部品（コース図・ClubBag・順位札・分かれ道カード・掲示板など）は P3 以降で、この部品と tokens を使って作る。
- モーダル・確認ダイアログの見た目は承認済みUIに無いため、既存トークン（シート・角丸・影・紙の色）だけで組んだ最小形。見た目の承認が要る場合は P3 でモックを提示する。

## 画面遷移の仕組み
- `Router`：`start/go/back/replace/reset`。画面 ID で遷移し、拒否は `{ok:false, code}` で返す（`UNKNOWN`・`SAME`・`FORBIDDEN`・`BUSY`・`MODAL`・`NO_BACK`・`EMPTY`）。
- **不正な遷移の防止**：遷移グラフ（`GRAPH`）にない遷移は拒否。`ALWAYS`（図鑑・設定・ヘルプ・確率）はどこからでも開ける。
- **二重タップ**：遷移中は `BUSY`。ボタンも `tapGuard`（300ms／非同期は完了まで）。
- **モーダル中**：`isBlocked`（オーバーレイ表示中）は遷移・戻るを拒否（`MODAL`）。背面は inert。
- **戻る**：履歴の 1 つ前。`NO_BACK`（メイン・エピローグ・結果カード）は戻れない（人生の途中の取り消しをしない設計）。ブラウザの戻る（popstate）も同じ規則。
- **切り替えの演出**：入る画面は 8px 下から・透明から（240ms）。動きの軽減（OS／設定）では待たず即時。
- 画面生成が失敗しても、履歴・`busy` を元に戻す。

## P1 との接続
- `AppState` が `createStore`／`LifeSession`／`progress` の公開 API だけを呼ぶ。`life` は読み取り専用のスナップショット（凍結。`engine` を含まない。`view` のみ）。
- `startLife`（練習モード。ランキング用は `UNSUPPORTED_MODE`）・`advance`・`choose`（拒否時は状態を保つ）・`finishLife`・`resumeLife`（不一致は破棄して理由を返す）・`abandonLife`・`setSetting`・`resetAllData`。
- 画面ごとの一時状態は `temp(id)`／`clearTemp(id)`。現在の画面 ID は `setScreen`。

## 検証（`tests/test_golf_slot_p2.py`）
トークンが承認済みUIの `:root` と一致／CSS が定義済みトークンだけを使い色の直書きなし／ダークモード・外部資源なし／部品の単体（二重タップ・非同期・XSS・ARIA）／オーバーレイ（inert・Escape・フォーカス・2 枚重ね・通知）／遷移（拒否 7 種・戻る・置換・失敗時の復元・動きの有無）／状態管理と P1 の接続（保存・再開・破損・選択拒否・設定）／実ページを 360×740・390×844・768×1024・1280×800・844×390 で開いて、横スクロールなし・最大幅 480・中央・ボタン高さ 56px 以上・画面内・左右 16px・12px 未満の文字なし・フォーカス・二重タップ・動きの軽減。
見た目は部品見本をスクリーンショットで確認（承認済みUIと同じ配色・形）。**実機・Safari は P8**。

## 残っている問題・申し送り
- 実機（iPhone・Android）・Safari・OS の「視差効果を減らす」は P8。ブラウザの戻る（popstate）の実機確認も P8。
- 画面 14（月替わり）への入口はランキング（P6）で足す。開発者メニュー（`dev`）は P7。
- `budget_kb`：現在 `play/` 179 KB（P2 で UI 約 51 KB 増）。
- 太字・明朝などは OS 標準フォント（外部フォントなし）。
