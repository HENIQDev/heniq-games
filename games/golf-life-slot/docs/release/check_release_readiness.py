#!/usr/bin/env python3
"""公開の関門（tools/catalog.py の release_blockers）を、「公開済みだったら」と仮定して、メモリの上だけで確かめる（ファイルは変えない）。
  python3 games/golf-life-slot/docs/release/check_release_readiness.py   → 問題があれば一覧して終了コード 1"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "tools"))
import catalog  # noqa: E402


def main():
    site = catalog.load_site()
    genres = catalog.load_genres()
    games = catalog.load_games(genres)
    g = next(x for x in games if x["id"] == "golf-life-slot")
    problems = catalog.validate({k: v for k, v in g.items() if not k.startswith("_")}, g["_store"], g["_dir"], {x["id"] for x in genres})
    sim = dict(g, status="published", release_date=g.get("release_date") or "2099-01-01")
    blockers = catalog.release_blockers([sim], site)
    print("検証（メタデータ・ストア素材・容量）：", problems or "問題なし")
    print("公開の関門（公開済みと仮定）：", blockers or "問題なし")
    print("実際の status：", g["status"], "／ release_date：", g.get("release_date"), "／ budget_kb：", g["budget_kb"], "／ play/ の実容量 KB：", round(catalog.dir_size_kb(g["_dir"] / "play"), 1))
    sys.exit(1 if problems or blockers else 0)


if __name__ == "__main__":
    main()
