// 校正表の度数表（cal_freq.json）から、エンジン v2 が使う校正表（cal）を無損失で復元する。
// 値と出現回数を並べ直すだけで、近似・丸め・補間はしない。エンジン本体は変更しない。
function expand(e) {
  const n = e.c.reduce((a, b) => a + b, 0);
  const out = new Array(n);
  let k = 0;
  for (let i = 0; i < e.v.length; i++) {
    const v = e.v[i];
    for (let j = 0; j < e.c[i]; j++) out[k++] = v;
  }
  return out;
}

export function restoreCal(freq) {
  if (freq.format !== 'heniq-cal-freq-1') throw new Error('未対応の校正表の形式：' + freq.format);
  const cal = { ...freq.scalars };
  cal.tot_sorted = freq.tot_sorted.map(expand);
  cal.am_sorted = expand(freq.am_sorted);
  cal.all_sorted = expand(freq.all_sorted);
  return cal;
}
