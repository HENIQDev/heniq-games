// Python の random.Random(seed)（MT19937・init_by_array・genrand_res53）と同じ列を作る乱数。
// 試算コード（Python）と同じシードから同じ乱数列を得るための、互換の実装。外部ライブラリなし。
const N = 624, M = 397, MATRIX_A = 0x9908b0df, UPPER = 0x80000000, LOWER = 0x7fffffff;

function initGenrand(mt, s) {
  mt[0] = s >>> 0;
  for (let i = 1; i < N; i++) {
    const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
    mt[i] = (Math.imul(1812433253, p) + i) >>> 0;
  }
}

function initByArray(mt, key) {
  initGenrand(mt, 19650218);
  let i = 1, j = 0;
  let k = Math.max(N, key.length);
  for (; k; k--) {
    const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
    mt[i] = ((mt[i] ^ Math.imul(p, 1664525)) + key[j] + j) >>> 0;
    i++; j++;
    if (i >= N) { mt[0] = mt[N - 1]; i = 1; }
    if (j >= key.length) j = 0;
  }
  for (k = N - 1; k; k--) {
    const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
    mt[i] = ((mt[i] ^ Math.imul(p, 1566083941)) - i) >>> 0;
    i++;
    if (i >= N) { mt[0] = mt[N - 1]; i = 1; }
  }
  mt[0] = 0x80000000;
}

// Python の seed(int)：絶対値を 32 ビットずつ（下位から）に分けた配列を鍵にする
function keyFromSeed(seed) {
  let n = BigInt(seed);
  if (n < 0n) n = -n;
  const key = [];
  if (n === 0n) key.push(0);
  while (n > 0n) { key.push(Number(n & 0xffffffffn)); n >>= 32n; }
  return key;
}

export class PyRandom {
  constructor(seed) {
    this.mt = new Uint32Array(N);
    this.idx = N;
    initByArray(this.mt, keyFromSeed(seed));
  }
  _gen() {
    const mt = this.mt;
    if (this.idx >= N) {
      let kk = 0, y;
      for (; kk < N - M; kk++) {
        y = (mt[kk] & UPPER) | (mt[kk + 1] & LOWER);
        mt[kk] = mt[kk + M] ^ (y >>> 1) ^ ((y & 1) ? MATRIX_A : 0);
      }
      for (; kk < N - 1; kk++) {
        y = (mt[kk] & UPPER) | (mt[kk + 1] & LOWER);
        mt[kk] = mt[kk + (M - N)] ^ (y >>> 1) ^ ((y & 1) ? MATRIX_A : 0);
      }
      y = (mt[N - 1] & UPPER) | (mt[0] & LOWER);
      mt[N - 1] = mt[M - 1] ^ (y >>> 1) ^ ((y & 1) ? MATRIX_A : 0);
      this.idx = 0;
    }
    let y = mt[this.idx++];
    y ^= (y >>> 11);
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= (y >>> 18);
    return y >>> 0;
  }
  // Python の random.random()（53 ビット）
  random() {
    const a = this._gen() >>> 5, b = this._gen() >>> 6;
    return (a * 67108864.0 + b) * (1.0 / 9007199254740992.0);
  }
}

export function randomArray(seed, n) {
  const r = new PyRandom(seed);
  const u = new Float64Array(n);
  for (let i = 0; i < n; i++) u[i] = r.random();
  return u;
}
