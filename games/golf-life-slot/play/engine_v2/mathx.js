import * as DM from './detmath.js';
// Python 互換の小さな数学部品（Python の組み込み・math と同じ結果になるようにしたもの）。外部ライブラリなし。

// 誤差関数 erf：正の項だけの級数（打ち消しが無く、相対誤差が数 ulp）
//   erf(x) = 2/√π · e^(−x²) · Σ 2^n x^(2n+1) / (2n+1)!!
const TWO_OVER_SQRT_PI = 1.1283791670955126;
export function erf(x) {
  if (x !== x) return x;
  const ax = Math.abs(x);
  if (ax === 0) return x;
  if (ax >= 6.0) return x < 0 ? -1.0 : 1.0;
  let term = ax, sum = ax;
  const x2 = ax * ax;
  for (let n = 1; n < 400; n++) {
    term *= 2.0 * x2 / (2 * n + 1);
    sum += term;
    if (term < sum * 1e-17) break;
  }
  const v = TWO_OVER_SQRT_PI * DM.exp(-x2) * sum;
  const r = v > 1.0 ? 1.0 : v;
  return x < 0 ? -r : r;
}
export function phi(x) { return 0.5 * (1.0 + erf(x / 1.4142135623730951)); }

// Box–Muller の片側（試算コードの g()）
export function gauss(u1, u2) {
  return Math.sqrt(-2.0 * DM.log(Math.max(u1, 1e-12))) * DM.cos(6.283185307179586 * u2);
}

// Python 3 の round()（四捨五入ではなく「偶数への丸め」）
export function pyRound(x) {
  const fl = Math.floor(x), diff = x - fl;
  if (diff < 0.5) return fl;
  if (diff > 0.5) return fl + 1;
  return (fl % 2 === 0) ? fl : fl + 1;
}

// bisect.bisect_left
export function bisectLeft(arr, x) {
  let lo = 0, hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

export function sum(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }   // Python 3.9 の sum と同じ（左から順に加算）
