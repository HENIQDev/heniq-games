// 未実装の画面（P3 以降で置き換える）。画面名と「準備中」を出し、進める先を（開発用に）並べる。
import { h } from '../ui/dom.js';
import { button, heading, note } from '../ui/components.js';

export function placeholderScreen(id, label) {
  return {
    create({ router, canBack }) {
      const body = h('div', { class: 'screen-body' }, heading(2, label), note('この画面は準備中です。'));
      const foot = h('div', { class: 'screen-foot' });
      if (canBack) foot.append(button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }));
      return { el: h('section', { 'aria-label': label }, body, foot) };
    },
  };
}
