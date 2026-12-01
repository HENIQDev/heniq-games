#!/usr/bin/env python3
"""承認済みUI（凍結版 final_part2.html）の画面 7（レア演出）の絵（CUT 01〜04 の SVG）を、実装用の JS 文字列として取り出す（凍結版は読むだけ）。
インライン style（animation-delay・offset-path）は、data 属性に置き換える（実装側が CSSOM で設定する）。
  python3 games/golf-life-slot/docs/p5/make_cut_scenes.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
SRC = ROOT / "docs" / "golf-life-slot" / "design_v3" / "ui_approved" / "frozen" / "final_part2.html"
OUT = ROOT / "games" / "golf-life-slot" / "play" / "ui" / "cut_scenes.js"


def clean(svg):
    svg = re.sub(r'style="animation-delay:\s*([0-9.]+)s"', r'data-delay="\1"', svg)
    svg = re.sub(r'style="animation-delay:\s*(\.[0-9]+)s"', r'data-delay="0\1"', svg)
    svg = re.sub(r'style="offset-path:path\(\'([^\']+)\'\)"', r'data-offset="\1"', svg)
    svg = svg.replace('style="animation:none;stroke-dasharray:6 7;stroke-dashoffset:0;opacity:.85"', 'data-static="1"')   # ゾーンの光の筋（動かさない点線）
    assert "style=" not in svg, svg[:200]
    return svg


def main():
    s = SRC.read_text(encoding="utf-8")
    sec = re.findall(r'<section class="scr">.*?</section>', s, re.S)[1]
    svgs = [clean(m) for m in re.findall(r'<svg width="358" height="300".*?</svg>', sec, re.S)]
    assert len(svgs) == 4, len(svgs)
    names = ["CHIP", "MIRACLE", "ACE", "ZONE"]
    body = "// 画面 7（レア演出）の絵。承認済みUIの凍結版から取り出したもの（make_cut_scenes.py で生成。手で直さない）\n"
    for n, v in zip(names, svgs):
        body += "export const SCENE_%s = `%s`;\n" % (n, v)
    OUT.write_text(body, encoding="utf-8")
    print("書きました", OUT, [len(v) for v in svgs])


if __name__ == "__main__":
    main()
