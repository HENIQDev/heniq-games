// 校正表の読み込み（度数表 cal_freq.json → エンジン v2 が使う cal）。表の版（元データの SHA-256）を返す。
import { restoreCal } from './cal_restore.js';

export async function loadCalibration(fetchFn = globalThis.fetch.bind(globalThis), url = new URL('./cal_freq.json', import.meta.url)) {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error('校正表を読み込めません：' + res.status);
  const freq = await res.json();
  return { cal: restoreCal(freq), hash: freq.source_sha256, format: freq.format };
}
