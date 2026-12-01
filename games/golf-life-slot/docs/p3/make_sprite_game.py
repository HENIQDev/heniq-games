#!/usr/bin/env python3
"""承認済みUI（凍結版 final_part1.html）から、画面 1〜5 で使う図形（コース・クラブ・ティー・トロフィー・太陽と、コースの模様）を取り出し、
play/ui/sprite_game.js に書く（凍結版は読むだけ）。インライン style を含む図形は取り込まない。
  python3 games/golf-life-slot/docs/p3/make_sprite_game.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
SRC = ROOT / "docs" / "golf-life-slot" / "design_v3" / "ui_approved" / "frozen" / "final_part1.html"
OUT = ROOT / "games" / "golf-life-slot" / "play" / "ui" / "sprite_game.js"
SYMS = ["tb", "tr", "sun", "c1", "c2", "c3", "c4", "c5", "c6", "course"]
SRC2 = ROOT / "docs" / "golf-life-slot" / "design_v3" / "ui_approved" / "frozen" / "final_part2.html"      # 称号のアイコン（画面 10）
SYMS2 = ["g-flag", "g-club", "g-ball", "g-star", "g-trophy", "g-sun", "g-bolt", "g-book", "g-heart", "g-tree", "g-target", "g-wave", "g-leaf", "g-crown", "g-cross", "g-globe"]
DEFS = ["fwclip", "dots", "hatch"]


def main():
    s = SRC.read_text(encoding="utf-8")
    out = []
    for d in DEFS:
        m = re.search(r'<(clipPath|pattern) id="%s".*?</\1>' % d, s, re.S)
        out.append(m.group(0))
    for sy in SYMS:
        m = re.search(r'<symbol id="%s".*?</symbol>' % sy, s, re.S)
        out.append(m.group(0))
    s2 = SRC2.read_text(encoding="utf-8")
    for sy in SYMS2:
        out.append(re.search(r'<symbol id="%s".*?</symbol>' % sy, s2, re.S).group(0))
    body = "\n".join(out)
    assert "style=" not in body, "インライン style を含む"
    OUT.write_text("// 画面 1〜5 の図形（承認済みUIの凍結版から取り出したもの。make_sprite_game.py で生成。手で直さない）\nexport const GAME_SYMBOLS = `\n%s`;\n" % body, encoding="utf-8")
    print("書きました", OUT, len(body))


if __name__ == "__main__":
    main()
