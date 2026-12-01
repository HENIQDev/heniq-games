#!/usr/bin/env python3
"""校正表を無損失の度数表（値と出現回数）へ変換する（P0）。近似・丸め・補間は一切しない。

  python3 games/golf-life-slot/docs/p0/make_cal_freq.py          # 変換して play/data/cal_freq.json を書く
  python3 games/golf-life-slot/docs/p0/make_cal_freq.py --check  # 保存済みの度数表から復元し、元データとビット単位で照合する

変換元：docs/golf-life-slot/analysis/engine_verify/cal_ref_seed11_n12000.json（SHA-256 は出力に記録）。
並びは昇順の整列済み配列。連続する同じ値を (値, 回数) にまとめる。整数と浮動小数の区別も保つ。
"""
import hashlib
import json
import struct
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
SRC = ROOT / "docs" / "golf-life-slot" / "analysis" / "engine_verify" / "cal_ref_seed11_n12000.json"
OUT = ROOT / "games" / "golf-life-slot" / "play" / "data" / "cal_freq.json"
LISTS = ("tot_sorted", "am_sorted", "all_sorted")   # tot_sorted は 24 本の配列（入れ子）


def encode(arr):
    vs, cs = [], []
    for x in arr:
        if vs and type(vs[-1]) is type(x) and vs[-1] == x and (not isinstance(x, float) or struct.pack(">d", vs[-1]) == struct.pack(">d", x)):
            cs[-1] += 1
        else:
            vs.append(x)
            cs.append(1)
    return {"v": vs, "c": cs}


def decode(e):
    out = []
    for x, n in zip(e["v"], e["c"]):
        out.extend([x] * n)
    return out


def build(src_bytes):
    cal = json.loads(src_bytes.decode("utf-8"))
    freq = {"format": "heniq-cal-freq-1", "source": "analysis/engine_verify/cal_ref_seed11_n12000.json",
            "source_sha256": hashlib.sha256(src_bytes).hexdigest(),
            "scalars": {k: v for k, v in cal.items() if k not in LISTS},
            "tot_sorted": [encode(a) for a in cal["tot_sorted"]],
            "am_sorted": encode(cal["am_sorted"]), "all_sorted": encode(cal["all_sorted"])}
    return freq


def restore(freq):
    cal = dict(freq["scalars"])
    cal["tot_sorted"] = [decode(e) for e in freq["tot_sorted"]]
    cal["am_sorted"] = decode(freq["am_sorted"])
    cal["all_sorted"] = decode(freq["all_sorted"])
    return cal


def same_bits(a, b):
    if type(a) is not type(b):
        return False
    if isinstance(a, float):
        return struct.pack(">d", a) == struct.pack(">d", b)
    if isinstance(a, list):
        return len(a) == len(b) and all(same_bits(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        return set(a) == set(b) and all(same_bits(a[k], b[k]) for k in a)
    return a == b


def main():
    src = SRC.read_bytes()
    if "--check" not in sys.argv:
        freq = build(src)
        OUT.write_text(json.dumps(freq, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print("書きました：%s（%d バイト）" % (OUT, OUT.stat().st_size))
    freq = json.loads(OUT.read_text(encoding="utf-8"))
    ok = freq["source_sha256"] == hashlib.sha256(src).hexdigest() and same_bits(restore(freq), json.loads(src.decode("utf-8")))
    print("元データとビット単位で一致" if ok else "不一致")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
