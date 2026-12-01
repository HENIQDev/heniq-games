// 画面 10 称号コレクション：48 種。発見した称号は色つき・発見日、未発見は影絵・「？？？」・条件。発見は人生の結果の称号で記録（端末内）。
import { h, icon } from '../ui/dom.js';
import { button } from '../ui/components.js';
import { RARITY, TITLES } from '../data/titles.js';

const dayLabel = (d) => d.slice(5, 7) + '/' + d.slice(8, 10) + ' 発見';

export function collectionScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const col = state.progress.collection;
      const found = TITLES.filter((t) => col[t.name]).length;
      const total = TITLES.length;
      const pct = Math.round((found / total) * 100);
      const bar = h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': found, 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-label': '発見した称号' }, h('i'));
      bar.firstChild.style.width = pct + '%';
      const body = h('div', { class: 'screen-body' }, h('h1', { class: 'ttl', text: '称号コレクション' }), h('p', { class: 'sub', text: '人生ごとに、新しい称号が見つかる。' }),
        h('div', { class: 'prog' }, h('div', { class: 'pt' }, h('span', { text: '発見 ' + found + '／' + total + '（' + pct + '%）' }), h('b', { text: pct + '%' })), bar),
        h('p', { class: 'cnt', text: '発見 ' + found + ' ＋ 未発見 ' + (total - found) + ' ＝ ' + total + ' 種' }),
        h('div', { class: 'lg' }, RARITY.slice(1).map((r) => h('span', {}, h('u', { class: r.sw }), '★' + r.n + ' ' + r.label))));
      for (const r of RARITY.slice(1)) {
        const list = TITLES.filter((t) => t.rarity === r.n);
        const f = list.filter((t) => col[t.name]).length;
        body.append(h('h3', { class: 'gh', text: '★' + r.n + ' ' + r.label + '　' + list.length + ' 種（発見 ' + f + '・未発見 ' + (list.length - f) + '）' }));
        body.append(h('ul', { class: 'grid' }, list.map((t) => {
          const got = col[t.name];
          const li = h('li', { class: 'cc r' + t.rarity + (got ? '' : ' u'), tabindex: '0', 'aria-label': got ? t.name + '、希少度 星' + t.rarity + '、' + dayLabel(got.firstDay) : '未発見、希少度 星' + t.rarity + '、条件：' + t.cond },
            h('span', { class: 'cg' }, icon(t.icon)), h('span', { class: 'cn', text: got ? t.name : '？？？' }), h('span', { class: 'cs', 'aria-label': '希少度 星' + t.rarity, text: '★'.repeat(t.rarity) }), h('span', { class: 'cd', text: got ? dayLabel(got.firstDay) : '条件：' + t.cond }));
          return li;
        })));
      }
      return { el: h('section', { class: 'v2', 'aria-label': '称号コレクション' }, body, h('div', { class: 'screen-foot' }, button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }))) };
    },
  };
}
