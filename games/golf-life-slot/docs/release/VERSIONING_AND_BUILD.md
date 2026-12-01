# バージョン管理とビルド手順

## バージョン
- ゲームのバージョン：セマンティック（`0.1.0`＝公開前）。`game.json` には版の項目が無いため、`docs/PROGRESS.md` と本ファイルで管理する（ストアの表示は P9 の承認時に決める）。
- エンジン：`v2`（保存の記録に `engine: v2`）。校正表：元データの SHA-256 を `cal_freq.json` に記録（保存の再開で照合）。
- 保存の版：`SAVE_VERSION = 1`（変更は承認事項）。

## ビルド
```bash
python3 tools/build.py            # 開発用（draft も dist/ に出す）
python3 tools/build.py --release  # 公開用の関門（published だけ。外部 URL・容量・素材の台帳・保存の記載を検査）
python3 -m unittest discover -s tests   # 全テスト（約 17 分）
```
- 公開の承認後に `status: published`・`release_date`・`indexing` を変える（独断で変えない）。
- `play/` の容量：圧縮前の実バイトで `budget_kb`（暫定 450）と比較。
