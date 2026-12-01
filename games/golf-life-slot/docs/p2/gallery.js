// 共通部品の見本（開発用。公開物には含まれない：docs/ 配下）。承認済みUI（design_system.html）の「部品」と見比べるための一覧。
import { installSprite } from '../../play/ui/sprite.js';
import { h } from '../../play/ui/dom.js';
import { button, card, chip, emptyState, errorBox, gauge, heading, lifeBar, loading, note, scrollArea, shotPill, stat } from '../../play/ui/components.js';
import { buildShell } from '../../play/app/shell.js';

installSprite();
const shell = buildShell();
shell.setHeader(lifeBar({ name: '青木 ほまれ', sub: '右打ち', stage: 2, ageText: '16 歳（3/6）' }));
const body = h('div', { class: 'screen-body' },
  heading(1, '見出し 1（明朝）'), heading(2, '見出し 2'), note('補足 12px：昨年 1,980 位'),
  card({ title: '今年の伸び', aside: '補足 12px', children: [h('p', { class: 'body-s', text: '本文 14px。紙の上の白いカードに、紺の文字。' })] }),
  h('div', { class: 'stack' }, ...[0, 1, 2, 3, 4, 5, 6].map((t) => h('div', {}, shotPill(t, [0, 2, 4, 6, 9, 12, 18][t])))),
  h('div', {}, chip('▲ 740 上昇', 'up'), ' ', chip('▼ 130 下降', 'down'), ' ', chip('あなた', 'gold')),
  card({ title: '数値表示', children: [stat({ caption: '同い年 20,000 人中', value: '1,240', unit: '位' })] }),
  card({ title: 'ゲージ', children: [gauge({ label: '伸び', value: 3, max: 5, tone: 'e', iconId: 'ax1' }), gauge({ label: '試合', value: 2, max: 5, tone: 'g', iconId: 'ax2' }), gauge({ label: 'リスク', value: 4, max: 5, tone: 'r', iconId: 'ax3' }), gauge({ label: 'お金', value: 1, max: 5, tone: 'm', iconId: 'ax4' })] }),
  loading(), emptyState({ title: 'まだありません', body: '最初の 1 人になれます。' }),
  errorBox({ title: '読み込めませんでした', body: 'もう一度お試しください。', actionLabel: '再試行', onAction: () => {} }),
  scrollArea({ label: '一覧の例', maxHeight: '80px', children: Array.from({ length: 8 }, (_, i) => h('p', { class: 'body-s', text: '行 ' + (i + 1) })) }));
const foot = h('div', { class: 'screen-foot' },
  button({ label: 'ティーアップ', icon: 'fl', hint: '主操作は画面下の 1 ボタン', onClick: () => shell.overlay.toast({ text: 'プロテストの受験資格を得ました', sub: '同い年の上位 約 12% に入りました' }) }),
  button({ label: '確認ダイアログ', kind: 'ghost', onClick: async () => { const ok = await shell.overlay.confirm({ title: 'この人生を終えますか', message: '終えると、続きからは遊べません。', okLabel: '終える' }); shell.overlay.toast({ text: ok ? '終えました' : 'やめました' }); } }));
const screen = h('section', { class: 'screen', 'aria-label': '部品見本' }, body, foot);
shell.screens.append(screen);
