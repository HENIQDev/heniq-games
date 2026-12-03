#!/usr/bin/env python3
"""（v3）分かれ道の 4 軸（伸び・試合・リスク・お金）を、エンジン v3 の「対比較」から機械的に導く（P3 承認資料用。推測の数値は使わない）。
同じ seed・同じ他の分かれ道のまま、1 つの分かれ道だけ 0／1 を変えて N 人生ずつ回し、人生ごとの差から平均と標準誤差を出す。
  python3 games/golf-life-slot/docs/p3/derive_fork_axes.py  → fork_axes_result_v3.json を書き、表を出力
指標（エンジンの係数が効く結果）：
  伸び＝到達した能力の合計 Σpeak（追い風 x・得意の偏り vec の結果）
  試合＝プロ入り前に出た大会のラウンド数（出場権 reg・team・経験 exp・受験回数の結果）
  リスク＝★1（D）で終わる確率（v3：ばらつき spr・怪我・スランプの結果。v2 の怪我・スランプの回数ではなく、結果の振るわなさで測る）
  お金＝生涯賞金の平均（万円。prize 係数・プロ入り率の結果）
変換：軸ごとに、全分かれ道のうち統計的に差がある（|差| ≥ 2×標準誤差）最大の |差| を基準 R とし、
  差 d = (選択肢 B の平均 − 選択肢 A の平均)。点 = 3 ± round(2·|d|/R)（大きい方が 3+、小さい方が 3−。差が有意でなければ両方 3）。
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / "docs" / "golf-life-slot" / "engine" / "verify"))
sys.path.insert(0, str(ROOT / "tests"))
import common  # noqa: E402
from test_golf_slot_p1 import IMPORTS  # noqa: E402

N = 6000
JS = """const {cal}=window.__T;const E=await import('/games/golf-life-slot/play/engine_v3/index.js');
const N=%d;const sum=(a)=>a.reduce((x,y)=>x+y,0);const out={};
const met=(L)=>({g:sum(L.peak),m:L.log.reduce((s,e)=>s+(e.type==='stage'&&e.selected?e.rounds:0),0)+4*L.attempts,r:(L.grade==='D'?1:0),y:L.prize||0,pro:L.pro?1:0});
for(const k of 'ABCDEF'){const d={g:[],m:[],r:[],y:[]},a0={g:0,m:0,r:0,y:0,pro:0},a1={g:0,m:0,r:0,y:0,pro:0};
 for(let i=0;i<N;i++){const seed=3000000+i*11;const x=met(E.simulateLife(seed,{[k]:0},cal)),y=met(E.simulateLife(seed,{[k]:1},cal));
  for(const t of ['g','m','r','y']){d[t].push(y[t]-x[t]);}for(const t in a0){a0[t]+=x[t];a1[t]+=y[t];}}
 const st={};for(const t of ['g','m','r','y']){const mu=sum(d[t])/N;const sd=Math.sqrt(sum(d[t].map(v=>(v-mu)**2))/(N-1));st[t]={mean0:a0[t]/N,mean1:a1[t]/N,diff:mu,se:sd/Math.sqrt(N)};}
 st.pro={mean0:a0.pro/N,mean1:a1.pro/N};out[k]=st;}
return out;""" % N


def main():
    with common.JS(port=9367) as js:
        js.call(IMPORTS)
        raw = js.call(JS)
    ax = {"g": "伸び", "m": "試合", "r": "リスク", "y": "お金"}
    ref = {}
    for t in ax:
        sig = [abs(raw[k][t]["diff"]) for k in raw if abs(raw[k][t]["diff"]) >= 2 * raw[k][t]["se"]]
        ref[t] = max(sig) if sig else None
    out = {"N": N, "ref": ref, "forks": {}}
    for k, st in raw.items():
        row = {}
        for t in ax:
            s = st[t]
            sigf = abs(s["diff"]) >= 2 * s["se"]
            if not sigf or not ref[t]:
                pts = [3, 3]
            else:
                k_ = round(2 * min(1.0, abs(s["diff"]) / ref[t]))
                pts = [3 - k_, 3 + k_] if s["diff"] > 0 else [3 + k_, 3 - k_]
            row[ax[t]] = {**s, "significant": sigf, "points": pts}
        row["pro"] = st["pro"]
        out["forks"][k] = row
    (HERE / "fork_axes_result_v3.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("基準 R:", {ax[t]: ref[t] for t in ax})
    for k, row in out["forks"].items():
        print(k, {a: (round(row[a]["mean0"], 2), round(row[a]["mean1"], 2), "差%.2f±%.2f" % (row[a]["diff"], row[a]["se"]), row[a]["points"]) for a in ax.values()})


if __name__ == "__main__":
    main()
