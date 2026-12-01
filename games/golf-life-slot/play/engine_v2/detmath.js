// 試作：環境によらず同じ結果（ビットまで同じ）になる数学部品。使うのは + − × ÷ √ とビット操作だけ（IEEE 754 で正しく丸められる演算）。
// libm・Math.exp/log/cos/pow は使わない。精度は数 ulp（遊びの判定には十分）。調査用の試作であり、エンジンには入れていない。
const LN2_HI = 6.93147180369123816490e-01, LN2_LO = 1.90821492927058770002e-10, INV_LN2 = 1.44269504088896338700e+00;
const PIO2_1 = 1.57079632673412561417e+00, PIO2_1T = 6.07710050650619224932e-11, TWO_OVER_PI = 6.36619772367581382433e-01;
const SQRT2 = 1.4142135623730951;
const f64 = new Float64Array(1), u64 = new BigUint64Array(f64.buffer);

export function exp(x) {
  if (x !== x) return x;
  if (x > 709.0) return Infinity;
  if (x < -745.0) return 0.0;
  const k = Math.floor(x * INV_LN2 + 0.5);
  const r = (x - k * LN2_HI) - k * LN2_LO;
  let s = 1.0;
  for (let n = 14; n >= 1; n--) s = 1.0 + (r / n) * s;
  let res = s;
  if (k > 0) for (let i = 0; i < k; i++) res *= 2.0; else for (let i = 0; i < -k; i++) res *= 0.5;
  return res;
}
export function log(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  f64[0] = x;
  const bits = u64[0];
  let e = Number((bits >> 52n) & 0x7ffn) - 1023;
  u64[0] = (bits & 0xfffffffffffffn) | (1023n << 52n);
  let m = f64[0];
  if (m > SQRT2) { m *= 0.5; e += 1; }
  const s = (m - 1.0) / (m + 1.0), s2 = s * s;
  let acc = 0.0;
  for (let n = 17; n >= 0; n--) acc = acc * s2 + 1.0 / (2 * n + 1);
  const lm = 2.0 * s * acc;
  return e * LN2_HI + (lm + e * LN2_LO);
}
function sinCosSmall(r) {                      // |r| <= π/4
  const r2 = r * r;
  let c = 1.0, s = 1.0;
  for (let n = 10; n >= 1; n--) { c = 1.0 - (r2 / ((2 * n - 1) * (2 * n))) * c; s = 1.0 - (r2 / ((2 * n) * (2 * n + 1))) * s; }
  return [r * s, c];
}
export function cos(x) {                       // 0 <= x < 8 を想定（gauss の 2π·u）
  const k = Math.floor(x * TWO_OVER_PI + 0.5);
  const r = (x - k * PIO2_1) - k * PIO2_1T;
  const [s, c] = sinCosSmall(r);
  const q = ((k % 4) + 4) % 4;
  return q === 0 ? c : q === 1 ? -s : q === 2 ? -c : s;
}
export function powInt(x, n) {                 // 整数乗：二乗と掛け算だけ
  let result = 1.0, base = x, e = n;
  while (e > 0) { if (e & 1) result *= base; base *= base; e >>= 1; }
  return result;
}
export const pow15 = (q) => q * Math.sqrt(q);
export const sqrt = Math.sqrt;
