// DOM の小さな道具。文字は必ず textContent／属性で入れる（innerHTML に外部の文字を入れない）。
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c === undefined || c === null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

// スプライト（sprite.js）の記号を使う。装飾なので読み上げない（意味は隣の文字で伝える）。id は英数字とハイフンだけ
export function icon(id, cls = '') {
  if (!/^[a-z][a-z0-9-]*$/.test(id) || !/^[a-z0-9 -]*$/.test(cls)) throw new RangeError('アイコン名が不正：' + id);
  const t = document.createElement('template');
  t.innerHTML = '<svg class="ic ' + cls + '" aria-hidden="true" focusable="false"><use href="#' + id + '"></use></svg>';
  return t.content.firstElementChild;
}

// 二重タップ防止：処理が終わるまで（非同期なら完了まで）／最短 lockMs のあいだ、次の呼び出しを無視する
export function tapGuard(fn, { lockMs = 300, now = () => performance.now() } = {}) {
  let busyUntil = 0, pending = false;
  const g = function (...args) {
    const t = now();
    if (pending || t < busyUntil) return undefined;
    busyUntil = t + lockMs;
    let r;
    try { r = fn.apply(this, args); } catch (e) { busyUntil = 0; throw e; }
    if (r && typeof r.then === 'function') {
      pending = true;
      return r.finally(() => { pending = false; });
    }
    return r;
  };
  return g;
}

export function uid(prefix = 'u') {
  uid.n = (uid.n || 0) + 1;
  return prefix + '-' + uid.n;
}
