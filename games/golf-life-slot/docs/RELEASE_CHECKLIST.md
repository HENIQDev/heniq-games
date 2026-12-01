# Golf Life Slot：リリースチェックリスト（2026-12-01 時点）

「○」は確認済み、「×」は未実施・未確認。根拠は `release/P8_REPORT.md`。

## 実装
- ○ 人生の開始〜引退（プロ・アマ）／称号 48／結果カード／保存・再開
- ○ 画面 1〜14（端末側）／画面 7 の演出・音／ランキングは準備中と明示
- × 未モック 8 画面の本実装（承認待ち）

## 品質
- ○ 全テスト（件数は `PROGRESS.md`）／固定シード／同一性（エンジン・UI 凍結）／破損の復旧／長時間（150 人生）／レスポンシブ（Chrome）／アクセシビリティ（機械）／性能（Mac の Chrome）
- × 実機 iPhone・Android／Safari／音の聞こえ方／画面回転／スクリーンリーダー／人の通しプレイ（`release/DEVICE_CHECK.md`）

## 公開の準備
- ○ ストア素材（icon・card・hero・og・スクリーンショット 5）／説明（`release/STORE_LISTING.md`）／プライバシー（`release/PRIVACY.md`・`game.json` の `data`）／利用規約の判断（`release/TERMS.md`）／素材の台帳（`ASSET_LICENSES.md`）／バージョンとビルド（`release/VERSIONING_AND_BUILD.md`）／既知の問題（`release/KNOWN_ISSUES.md`）
- × `budget_kb` の確定（520 KB を提案）／名称の商標確認／年齢区分の最終確認

## 承認が要る操作（独断で行わない）
- × `status: published`・`release_date`・`indexing`／commit・push／公開／ストアへの提出
