#!/usr/bin/env python3
"""P3 承認資料の根拠（U-2 能力等級・U-7 仕上がり・U-15 順位の null・U-6 分かれ道の位置）を、エンジン v2＋P1 のデータ層で再現する。読み取りだけ（何も書かない）。
  python3 games/golf-life-slot/docs/p3/analysis_u2_u7_u15.py"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "docs" / "golf-life-slot" / "engine" / "verify"))
sys.path.insert(0, str(ROOT / "tests"))
import common  # noqa: E402
from test_golf_slot_p1 import IMPORTS  # noqa: E402

U2 = """const {S,cal,hash}=window.__T;const g=(v)=>v>=90?'A':v>=75?'B':v>=60?'C':v>=45?'D':v>=30?'E':'F';
const pts=[0,3,7,10,13];const o={};let mx=0;const fin={};
for(let i=0;i<3000;i++){const s=new S.LifeSession({seed:600000+i*19,cal,calHash:hash});const sp=s.view.steps.filter(x=>x.kind==='spin');
 for(const k of pts){const x=sp[Math.min(k,sp.length-1)];o[k]=o[k]||{};for(const v of x.sk){const l=g(v);o[k][l]=(o[k][l]||0)+1;}}
 for(const v of s.view.result.sk){mx=Math.max(mx,v);fin[g(v)]=(fin[g(v)]||0)+1;}}
const pct=(m)=>{const t=Object.values(m).reduce((a,b)=>a+b,0);return Object.fromEntries(Object.entries(m).map(([l,c])=>[l,+(100*c/t).toFixed(1)]));};
const by={};for(const k in o)by[k]=pct(o[k]);return {gradeShareBySpinIndex:by,gradeShareFinal:pct(fin),maxFinalAbility:mx};"""
U7 = """const {S,cal,hash}=window.__T;const bands=[[1,300],[301,600],[601,1200],[1201,1800],[1801,2400]];const o=bands.map(b=>({band:b,n:0,pass:0}));
for(let i=0;i<40000;i++){const s=new S.LifeSession({seed:400000+i*3,cal,calHash:hash});let last=null;
 for(const x of s.view.steps){if(x.kind==='spin'&&x.rank!==null)last=x.rank;if(x.kind==='test'&&x.attempt===1){const bi=bands.findIndex(b=>last>=b[0]&&last<=b[1]);if(bi>=0){o[bi].n++;if(x.pass)o[bi].pass++;}}}}
return o.map(r=>({...r,rate:r.n?+(r.pass/r.n).toFixed(3):null}));"""
U15 = """const {S,cal,hash}=window.__T;const o={lives:0,withNull:0,pro:0,proWithNull:0,nullBeforeCareer:0};
for(let i=0;i<3000;i++){const s=new S.LifeSession({seed:90000+i*17,cal,calHash:hash});const st=s.view.steps;const ci=st.findIndex(x=>x.kind==='career');
 const nn=st.filter(x=>x.kind==='spin'&&x.rank===null);o.lives++;if(s.view.result.pro)o.pro++;if(nn.length){o.withNull++;if(s.view.result.pro)o.proWithNull++;}if(nn.some(x=>x.i<ci))o.nullBeforeCareer++;}
return o;"""


def main():
    with common.JS(port=9370) as js:
        js.call(IMPORTS)
        for name, code in (("U-2 能力等級の分布", U2), ("U-7 受験の合格率（初回・直前の順位帯）", U7), ("U-15 rank=null の発生", U15)):
            print("==", name)
            print(json.dumps(js.call(code), ensure_ascii=False))


if __name__ == "__main__":
    main()
