"""公開前の最終QA：固定シードで最初から最後まで実際に操作し（タップ）、画面が初めて出るたびに 360px（スマホ）と 1280px（PC）でスクリーンショットを撮り、はみ出し・小さな文字・タップ領域・横スクロールを計測する。
実行：PYTHONUTF8=1 python3 games/golf-life-slot/docs/release/qa/final_qa.py   → docs/golf-life-slot/design_v3/impl_shots/final_qa/shots/{360,pc}/ と qa_result.json・qa_through.json
（テストではなく手順書つきの検査スクリプト。全体テストの実行中は、時間制限の都合で同時に動かさないこと）"""
import json
import sys
from pathlib import Path

SELF = Path(__file__).resolve().parent
ROOT = SELF.parents[4]
HERE = ROOT / "docs" / "golf-life-slot" / "design_v3" / "impl_shots" / "final_qa"      # 画像・結果は games/ の外（公開物ではないため）
sys.path.insert(0, str(ROOT / "tests"))
sys.path.insert(0, str(ROOT / "docs" / "golf-life-slot" / "engine" / "verify"))
sys.path.insert(0, str(ROOT / "docs" / "golf-life-slot" / "design_v3" / "ranking"))
import common  # noqa: E402
import test_golf_slot_p3 as T3  # noqa: E402
import test_golf_slot_p6 as T6  # noqa: E402

P = T3.P
SIZES = {"360": (360, 740, True), "pc": (1280, 800, False)}
EXTRA = ["title", "help", "settings", "collection", "ranking", "myrank", "register", "month"]

CRAWL = """const seen=window.__seen=window.__seen||[];const stuck=window.__stuck=window.__stuck||{n:0,last:''};
const MODE=%s;if(MODE==='reduce')document.documentElement.dataset.motion='reduce';
const t0=Date.now();let steps=0;
while(Date.now()-t0<38000){const c=cur();
 if(!seen.includes(c)){seen.push(c);return {new:c,seen,done:false};}
 if(c==='card-pro'||c==='card-am')return {done:true,seen,cur:c};
 if(c==='fork'){const f=document.querySelectorAll('.fork');if(f.length)f[window.__pick%%f.length].click();await sleep(40);}
 const sk=document.querySelector('.skip');if(sk&&sk.offsetParent){sk.click();await sleep(120);}
 const b=[...document.querySelectorAll('.screen-foot .tee')].find(x=>!x.disabled);if(!b)return {err:'no-button',cur:c,seen};
 const sig=c+'|'+document.querySelector('.screen').innerText.length;if(stuck.last===sig)stuck.n++;else{stuck.n=0;stuck.last=sig;}
 if(stuck.n>60)return {err:'stuck',cur:c,seen};
 b.click();steps++;await sleep(MODE==='reduce'?70:(c==='draw'?3700:c==='tournament'?2800:520));}
return {more:true,seen,cur:cur(),steps};"""


class QA(T3.Js):
    PORT_OFF = 60

    def boot(self, w, h, mobile, seed, pick):
        self.js.b.viewport(w, h, 1, mobile)
        self.js.b.open(self.js.base + "/tests/blank_mobile.html", 0.3)
        self.call(T6.BOOT6 % (P, json.dumps([seed])) + T3.MEASURE + "window.__seen=[];window.__stuck={n:0,last:''};window.__pick=%d;window.__A=app;return 1;" % pick)

    def stepjs(self, body):
        # BOOT を再実行せずに、保持した app を使う
        return self.js.call("const app=window.__A;const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));const cur=()=>document.querySelector('.screen')&&document.querySelector('.screen').dataset.screen;" + T3.MEASURE + body)

    def shot(self, key, name, rec):
        d = HERE / "shots" / key
        d.mkdir(parents=True, exist_ok=True)
        m = self.stepjs("return measure('x');")
        body = self.stepjs("const b=document.querySelector('.screen-body');return [b.scrollHeight,b.clientHeight];")
        rec[name] = {"sw": m["sw"], "iw": m["iw"], "wide": m["wide"], "small": m["small"], "taps": [t for t in m["taps"] if "vh" not in t[0]], "clipped": m["clipped"], "scrollable": body[0] > body[1] + 1}
        self.js.b.screenshot(str(d / ("%s.png" % name)))
        if body[0] > body[1] + 1:
            self.stepjs("const b=document.querySelector('.screen-body');b.scrollTop=b.scrollHeight;return 1;")
            self.js.b.screenshot(str(d / ("%s_bottom.png" % name)))
            self.stepjs("document.querySelector('.screen-body').scrollTop=0;return 1;")

    def play(self, key, seed, pick, mode, rec, label):
        w, h, mobile = SIZES[key]
        self.boot(w, h, mobile, seed, pick)
        n = 0
        self.stepjs("document.querySelector('.screen')&&0;return 1;")
        while True:
            r = self.stepjs(CRAWL % json.dumps(mode))
            if r.get("err"):
                rec["error"] = r
                return
            if r.get("new"):
                n += 1
                self.shot(key, "%s_%02d_%s" % (label, n, r["new"]), rec)
                continue
            if r.get("done"):
                self.stepjs("await sleep(900);return 1;")
                n += 1
                self.shot(key, "%s_%02d_%s" % (label, n, r["cur"]), rec)
                break
        rec["_screens"] = r["seen"]
        for sid in EXTRA:
            self.stepjs("await app.router.reset('%s');await sleep(700);return 1;" % sid)
            n += 1
            self.shot(key, "%s_%02d_%s" % (label, n, sid), rec)
        rec["_errs"] = self.stepjs("return window.__errs;")

    def test_run(self):
        result = {}
        for key in SIZES:
            for label, seed, pick, mode in (("pro", 105, 0, "reduce"), ("am", 5, 1, "reduce")):
                rec = result.setdefault("%s-%s" % (key, label), {})
                self.play(key, seed, pick, mode, rec, label)
        (HERE / "qa_result.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
        bad = {k: {s: v for s, v in r.items() if isinstance(v, dict) and (v["sw"] > v["iw"] or v["wide"] or v["small"] or v["taps"] or v["clipped"])} for k, r in result.items()}
        print(json.dumps({k: [x for x in r] for k, r in bad.items()}, ensure_ascii=False))


CRAWL2 = """const cap=%d;let steps=0;const t0=Date.now();document.documentElement.dataset.motion='reduce';
while(Date.now()-t0<40000&&steps<cap){const c=cur();if(c==='card-pro'||c==='card-am')return {done:true,cur:c,steps};
 if(c==='fork'){const f=document.querySelectorAll('.fork');f[steps%%f.length].click();await sleep(40);}
 const sk=document.querySelector('.skip');if(sk&&sk.offsetParent){sk.click();await sleep(120);}
 const b=[...document.querySelectorAll('.screen-foot .tee')].find(x=>!x.disabled);if(!b)return {err:'no-button',cur:c};b.click();steps++;await sleep(70);}
return {done:false,cur:cur(),steps};"""


class Through(T3.Js):
    PORT_OFF = 61

    def test_two_lives_save_resume_new_life(self):
        self.js.b.viewport(360, 740, 1, True)
        self.js.b.open(self.js.base + "/tests/blank_mobile.html", 0.3)
        S = "const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));const cur=()=>document.querySelector('.screen')&&document.querySelector('.screen').dataset.screen;"
        out = {}
        self.call(T6.BOOT6 % (P, json.dumps([105, 5, 148])) + "window.__A=app;return 1;")
        step = lambda body: self.js.call("const app=window.__A;" + S + body)
        # 1 人目（シード 105）：タイトルの「はじめる」から最後まで
        step("[...document.querySelectorAll('.screen button')].find(b=>b.textContent.trim()==='はじめる').click();await sleep(500);return 1;")
        for _ in range(8):
            r = step(CRAWL2 % 400)
            if r.get("done") or r.get("err"):
                break
        out["life1"] = r
        out["after1"] = step("return [app.state.progress.history.length,app.state.progress.cardCount,app.state.hasResume,Object.keys(app.state.progress.collection).length,window.__errs];")
        # 新しい人生（シード 5）：結果カード → タイトル → はじめる → 途中まで
        step("[...document.querySelectorAll('.screen-foot .tee')].pop().click();await sleep(700);return 1;")
        out["toTitle"] = step("return cur();")
        step("[...document.querySelectorAll('.screen button')].find(b=>b.textContent.trim()==='はじめる').click();await sleep(500);return 1;")
        out["mid"] = step(CRAWL2 % 25)
        snap = step("return [JSON.stringify([app.state.life.seed,app.state.life.forced,app.state.life.pos,app.state.life.finished]),cur(),document.querySelector('.life-name')&&document.querySelector('.life-name').textContent];")
        # 保存・再開：ブラウザを開き直す（同じ保存）
        self.js.call("window.__errs=[];" + "document.body.replaceChildren();const r2=document.createElement('div');r2.id='app';document.body.append(r2);window.__A=await (await import('%sapp/boot.js')).boot({root:r2,useHistory:false,newSeed:()=>148});return 1;" % P)
        out["resumeLabels"] = step("return [...document.querySelectorAll('.screen button')].map(b=>b.textContent.trim()).slice(0,2);")
        step("[...document.querySelectorAll('.screen button')].find(b=>b.textContent.trim()==='つづきから').click();await sleep(700);return 1;")
        snap2 = step("return [JSON.stringify([app.state.life.seed,app.state.life.forced,app.state.life.pos,app.state.life.finished]),cur(),document.querySelector('.life-name')&&document.querySelector('.life-name').textContent];")
        out["resume_snap"] = [snap[0] and snap[0][:80], snap2[0] and snap2[0][:80], snap[1], snap2[1]]
        out["same_after_resume"] = snap[0] is not None and snap[0] == snap2[0]
        for _ in range(8):
            r = step(CRAWL2 % 400)
            if r.get("done") or r.get("err"):
                break
        out["life2"] = r
        out["after2"] = step("return [app.state.progress.history.length,app.state.progress.cardCount,app.state.hasResume,Object.keys(app.state.progress.collection).length,window.__errs||[]];")
        (HERE / "qa_through.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
        self.assertTrue(out["life1"].get("done") and out["life2"].get("done"))
        self.assertEqual(out["after1"][:3], [1, 1, False])
        self.assertEqual(out["toTitle"], "title")
        self.assertEqual(out["resumeLabels"], ["つづきから", "新しく始める"])
        self.assertTrue(out["same_after_resume"])
        self.assertEqual(out["after2"][:3], [2, 2, False])
        self.assertEqual(out["after1"][4] + out["after2"][4], [])


if __name__ == "__main__":
    import unittest
    unittest.main()
