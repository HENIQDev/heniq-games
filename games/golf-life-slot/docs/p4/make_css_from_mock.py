#!/usr/bin/env python3
"""承認済みUI（凍結版）の画面別 CSS を、実装用の外部 CSS に転記する（凍結版は読むだけ）。
- 画面の外枠（端末の枠・ステータスバー・見本ページの装飾）は取り込まない。
- すべてのセレクタに接頭辞（.v2／.v3）を付けて、画面 1〜5 の CSS と衝突しないようにする。
- 色の直書きは、既存のトークンと同じ値ならその変数に、無ければ新しいトークン（--x-…）にして tokens.css の生成ブロックへ書く。
  python3 games/golf-life-slot/docs/p4/make_css_from_mock.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
FROZEN = ROOT / "docs" / "golf-life-slot" / "design_v3" / "ui_approved" / "frozen"
PLAY = ROOT / "games" / "golf-life-slot" / "play" / "ui"
JOBS = [("final_part2.html", ".v2", "screens_v2.css"), ("final_part3.html", ".v3", "screens_v3.css")]
DROP = re.compile(r"^(\*|body|\.intro|\.wrap|\.scr\b|\.lab|\.phone|\.sb\b|\.pad\b|#lg|\.cv\b|\.cv\.|:root|\.strip|\.device|html)")
DROP_V2_ONLY = re.compile(r"^(\.seg2|#y[12]|#lg)")            # 画面 8 の見本の切り替え（実装では使わない）。.seg2 は画面 12 の部品なので、v3 では残す
GEN_BEGIN, GEN_END = "/* GEN:BEGIN 画面 6〜14 の色（make_css_from_mock.py が生成。手で直さない） */", "/* GEN:END */"


def blocks(css):
    """トップレベルの {} を (先頭, 中身) に分ける"""
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        head = css[i:j].strip()
        d, k = 1, j + 1
        while k < n and d:
            d += {"{": 1, "}": -1}.get(css[k], 0)
            k += 1
        out.append((head, css[j + 1:k - 1]))
        i = k
    return out


def main():
    tokens_path = PLAY / "tokens.css"
    tokens = tokens_path.read_text(encoding="utf-8")
    base = tokens.split(GEN_BEGIN)[0]
    known = {}
    for name, val in re.findall(r"(--[a-z0-9-]+):\s*([^;]+);", base):
        v = re.sub(r"\s+", "", val).lower()
        if v.startswith("#") or v.startswith("rgba"):
            known.setdefault(v, name)
    new_tokens = {}

    def tok(m):
        lit = re.sub(r"\s+", "", m.group(0)).lower()
        if lit in ("#fff", "#ffffff"):
            return "#fff"
        if lit in known:
            return "var(%s)" % known[lit]
        if lit not in new_tokens:
            new_tokens[lit] = "--x-" + re.sub(r"[^a-z0-9]+", "-", lit).strip("-")
        return "var(%s)" % new_tokens[lit]

    for src, prefix, out in JOBS:
        html = (FROZEN / src).read_text(encoding="utf-8")
        css = html[html.index("<style>") + 7:html.index("</style>")]
        css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
        res = []
        for head, body in blocks(css):
            if head.startswith("@media") or head.startswith("@property"):
                continue
            if head.startswith("@keyframes"):
                res.append(head + "{" + body + "}")
                continue
            sels = [x.strip() for x in head.split(",")]
            sels = [x for x in sels if not DROP.match(x) and not (prefix == ".v2" and DROP_V2_ONLY.match(x))]
            if not sels:
                continue
            res.append(",".join(prefix + " " + s for s in sels) + "{" + body + "}")
        text = "\n".join(res)
        text = re.sub(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba\([^)]*\)", tok, text)
        # @property --a（ホログラムの回転）は mock のまま使う
        prop = re.search(r"@property --a\{[^}]*\}", html)
        head = "/* %s の画面別 CSS を転記（接頭辞 %s）。承認済みUIの値のまま、色だけトークンへ置換。make_css_from_mock.py で生成。手で直さない */\n" % (src, prefix)
        if prop and prefix == ".v2":
            head += prop.group(0) + "\n"
        (PLAY / out).write_text(head + text.replace("}", "}\n") + "\n", encoding="utf-8")
        print(out, len(text))
    gen = GEN_BEGIN + "\n:root {\n" + "".join("  %s: %s;\n" % (n, lit) for lit, n in sorted(new_tokens.items(), key=lambda x: x[1])) + "}\n" + GEN_END + "\n"
    tokens_path.write_text(base.rstrip("\n") + "\n\n" + gen, encoding="utf-8")
    print("新しいトークン", len(new_tokens))


if __name__ == "__main__":
    main()
