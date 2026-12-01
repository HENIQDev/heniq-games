#!/usr/bin/env python3
"""ストア用の画像を作る（すべて自作：SVG は手書き、PNG はヘッドレス Chrome で、実際のゲームの画面と上の SVG から撮る）。
  python3 games/golf-life-slot/docs/release/make_store_art.py
作るもの（store/art/）：icon.svg（256×256）・card.svg（460×215）・hero.svg（1280×720）・og.png（1200×630）・shot-*.png（スマホの画面 5 枚。ブラウザ上の撮影）"""
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "docs" / "golf-life-slot" / "engine" / "verify"))
sys.path.insert(0, str(ROOT / "tests"))
import common  # noqa: E402
import test_golf_slot_p3 as T3  # noqa: E402

ART = ROOT / "games" / "golf-life-slot" / "store" / "art"
NAVY, PAPER, BRASS, CORAL, FW, FW2, SKY = "#12294A", "#FBF7EC", "#F2C14E", "#C23B2E", "#A8D672", "#7FBF5A", "#D8EBFA"


def scene(w, h, flag_scale=1.0):
    return ('<rect width="%d" height="%d" fill="%s"/><circle cx="%d" cy="%d" r="%d" fill="#FFF3C4"/>' % (w, h, SKY, w * 0.18, h * 0.3, h * 0.12)
            + '<path d="M0 %d Q%d %d %d %d T%d %d V%d H0Z" fill="#CFE6B0"/>' % (h * 0.62, w * 0.25, h * 0.5, w * 0.5, h * 0.6, w, h * 0.55, h)
            + '<path d="M0 %d Q%d %d %d %d V%d H0Z" fill="%s"/>' % (h * 0.78, w * 0.5, h * 0.7, w, h * 0.76, h, FW2)
            + '<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="%d" stroke-linecap="round"/>' % (w * 0.74, h * 0.78, w * 0.74, h * 0.44, NAVY, 3 * flag_scale)
            + '<path d="M%d %d L%d %d L%d %d Z" fill="%s"/>' % (w * 0.74, h * 0.44, w * 0.74 + 52 * flag_scale, h * 0.44 + 16 * flag_scale, w * 0.74, h * 0.44 + 32 * flag_scale, CORAL)
            + '<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="%s"/>' % (w * 0.74, h * 0.79, 22 * flag_scale, 6 * flag_scale, NAVY)
            + '<path d="M%d %d Q%d %d %d %d" fill="none" stroke="#fff" stroke-width="%d" stroke-dasharray="4 10" stroke-linecap="round"/>' % (w * 0.2, h * 0.85, w * 0.45, h * 0.1, w * 0.72, h * 0.78, 4 * flag_scale)
            + '<circle cx="%d" cy="%d" r="%d" fill="#fff" stroke="%s" stroke-width="%d"/>' % (w * 0.2, h * 0.85, 9 * flag_scale, NAVY, 2.5 * flag_scale))


def svg(w, h, body):
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">%s</svg>\n' % (w, h, w, h, body)


def title_text(w, h, size, y):
    return ('<text x="%d" y="%d" text-anchor="middle" font-family="Hiragino Mincho ProN, Yu Mincho, serif" font-weight="700" font-size="%d" fill="%s" letter-spacing="3">Golf Life Slot</text>' % (w / 2, y, size, NAVY)
            + '<text x="%d" y="%d" text-anchor="middle" font-family="system-ui, Hiragino Sans, sans-serif" font-weight="600" font-size="%d" fill="#5B6B80">6 本のクラブで、一生ぶんのゴルフを。</text>' % (w / 2, y + size * 0.6, size * 0.34))


def write_svgs():
    icon = '<rect width="256" height="256" rx="56" fill="%s"/><circle cx="128" cy="128" r="84" fill="none" stroke="%s" stroke-width="12"/><line x1="128" y1="56" x2="128" y2="160" stroke="%s" stroke-width="9" stroke-linecap="round"/><path d="M128 56 L184 76 L128 96 Z" fill="%s"/><circle cx="104" cy="178" r="18" fill="#fff" stroke="%s" stroke-width="5"/><ellipse cx="128" cy="164" rx="30" ry="8" fill="%s" opacity=".9"/>' % (NAVY, BRASS, PAPER, CORAL, BRASS, FW2)
    (ART / "icon.svg").write_text(svg(256, 256, icon), encoding="utf-8")
    (ART / "card.svg").write_text(svg(460, 215, scene(460, 215, 0.6) + '<rect x="0" y="0" width="460" height="215" fill="%s" opacity=".18"/>' % PAPER + title_text(460, 215, 42, 78)), encoding="utf-8")
    (ART / "hero.svg").write_text(svg(1280, 720, scene(1280, 720, 1.6) + title_text(1280, 720, 120, 230)), encoding="utf-8")


def main():
    ART.mkdir(parents=True, exist_ok=True)
    write_svgs()
    with common.JS(port=9419) as js:
        b = js.b
        # og.png（hero の絵を 1200×630 に）
        b.viewport(1200, 630, 1, False)
        html = "/docs/golf-life-slot/design_v3/ui_review/_og.html"
        (ROOT / html.lstrip("/")).write_text('<!doctype html><meta charset=utf-8><body style="margin:0"><img src="/games/golf-life-slot/store/art/hero.svg" style="width:1200px;height:630px;object-fit:cover;display:block">', encoding="utf-8")
        b.open(js.base + html, 1.2)
        b.screenshot(str(ART / "og.png"))
        (ROOT / html.lstrip("/")).unlink()
        # ゲーム画面（実際の画面）
        b.viewport(390, 844, 2, True)
        b.open(js.base + "/tests/blank_mobile.html", 0.3)
        js.call(T3.PAGE_PRE + T3.MODS + T3.MEM + T3.DRIVE + T3.Screens.BOOT % (T3.P, T3.P, 105) + "window.__app=app;window.__sleep=sleep;window.__cur=cur;window.__pick=pickAll;document.documentElement.dataset.motion='reduce';return 1")
        ev = b.eval

        def tap():
            ev("document.querySelector('.screen-foot .tee').click()")
            time.sleep(0.5)
        tap(); tap()
        ev("document.querySelectorAll('.fork')[0].click()"); time.sleep(0.3)
        b.screenshot(str(ART / "shot-fork.png"))
        tap(); time.sleep(0.2)
        b.screenshot(str(ART / "shot-main.png"))
        tap(); time.sleep(0.8)
        b.screenshot(str(ART / "shot-draw.png"))
        # 最後まで進めて、結果カードと称号コレクション
        for _ in range(500):
            cur = ev("window.__cur()")
            if cur == "epilogue":
                break
            if cur == "fork":
                ev("document.querySelectorAll('.fork')[0].click()"); time.sleep(0.1)
            tap()
        tap(); time.sleep(0.9)
        ev("document.querySelector('.holo').scrollIntoView()"); time.sleep(0.3)
        b.screenshot(str(ART / "shot-card.png"))
        ev("window.__app.router.go('collection')"); time.sleep(0.9)
        b.screenshot(str(ART / "shot-collection.png"))
    print([p.name + " " + str(p.stat().st_size) for p in sorted(ART.iterdir())])


if __name__ == "__main__":
    main()
