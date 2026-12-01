// 練習用のシード（端末の乱数）。0 以上の安全な整数（53 ビット未満）。ランキング対象のシードはサーバー発行（P6 以降）で、ここでは作らない。
export function newPracticeSeed(cryptoObj = globalThis.crypto) {
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') throw new Error('乱数を使えません（crypto.getRandomValues が無い）');
  const a = new Uint32Array(2);
  cryptoObj.getRandomValues(a);
  return (a[0] & 0x1fffff) * 4294967296 + a[1];
}

export function isValidSeed(s) {
  return Number.isSafeInteger(s) && s >= 0;
}
