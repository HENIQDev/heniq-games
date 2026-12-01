# 別課題：`tools/new_game.py` の雛形に noindex が無い

- **症状**：`new_game.py` で作った新規ゲームの `play/index.html` に `<meta name="robots" content="noindex">` が入らない。そのため `tests/test_build.py::test_not_indexable_until_approved`（非掲載中は全 `index.html` に noindex）が失敗する。公開済みの既存ゲームの `play/index.html` には、手で入っている。
- **原因**：`tools/new_game.py` の `PLAY_HTML` に該当の 1 行が無い（既存ゲームは後から手で足した）。
- **今回の対応**：golf-life-slot の `play/index.html` にだけ 1 行を足した（ツールは無変更）。
- **修正案（承認後）**：`PLAY_HTML` の viewport の次の行に `<meta name="robots" content="noindex">` を足す。公開（indexing: true）のときのビルドが noindex を外す仕組みの有無を `build.py` で確認し、あれば同じ扱いにする。`tests/` に「新規ゲームの雛形でも `test_build` が通る」確認を足す。
- **影響**：既存ゲーム・公開物には影響しない。ツール変更のため、ユーザーの承認を待つ。
