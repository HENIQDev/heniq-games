// アプリ全体の表示領域を作る：ヘッダー（人生バーの置き場）・画面の領域・モーダルの層・通知の層。
import { h } from '../ui/dom.js';
import { Overlay } from '../ui/overlay.js';

export function buildShell(root = document.getElementById('app')) {
  root.replaceChildren();
  const header = h('header', { class: 'app-header', id: 'app-header' });
  const screens = h('main', { class: 'app-screens', id: 'app-screens' });
  const overlayEl = h('div', { class: 'app-overlay' });
  const toastEl = h('div', { class: 'app-toasts', 'aria-live': 'polite' });
  root.append(header, screens, overlayEl, toastEl);
  const overlay = new Overlay({ overlayEl, toastEl, inertEls: [header, screens] });
  return { root, header, screens, overlay, setHeader(node) { header.replaceChildren(...(node ? [node] : [])); } };
}
