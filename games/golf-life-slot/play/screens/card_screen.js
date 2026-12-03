// 画面 8（プロ）・9（アマの最高峰）結果カード。承認済みUIの markup と class を使う。カード画像は端末内の Canvas で描く（保存・共有）。
import { h } from '../ui/dom.js';
import { button } from '../ui/components.js';
import { ABILITIES, fmt } from '../data/display.js';
import { cardModel, yen } from '../data/card_data.js';
import { aceEvents } from '../data/events.js';
import { cardBlob, saveBlob, shareBlob } from './card_image.js';
import { ACE_NOTE } from './tournament_screen.js';
import { S } from '../app/screens.js';
import { svgFrom } from './parts.js';
import { rankReveal } from '../ui/fx.js';
import { noLifeScreen } from './main_screen.js';

const starsEl = (n) => h('span', { class: 'st', 'aria-label': '星' + n }, h('span', { text: '★'.repeat(n) }), n < 5 ? h('span', { class: 'e', text: '☆'.repeat(5 - n) }) : null);

const EMBLEM = '<svg class="emb" viewBox="0 0 322 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D9B0"></stop><stop offset="1" stop-color="#D8EBFA"></stop></linearGradient></defs><rect width="322" height="96" fill="url(#ep)"></rect><circle cx="82" cy="52" r="30" fill="#FFF3C4"></circle><path d="M0 70Q80 44 170 66T322 56V96H0Z" fill="#CFE6B0"></path><path d="M0 82Q160 62 322 80V96H0Z" fill="#7FBF5A"></path><line x1="240" y1="80" x2="240" y2="20" stroke="#12294A" stroke-width="2.5"></line><path d="M240 20L268 29L240 38Z" fill="#C23B2E"></path><ellipse cx="240" cy="81" rx="12" ry="3.5" fill="#12294A"></ellipse><g fill="#F2C14E" stroke="#7A5C14"><path d="M30 24l3 7 7 1-5 5 2 7-7-4-7 4 2-7-5-5 7-1z"></path><path d="M290 44l2 5 5 1-4 3 1 5-5-3-5 3 1-5-4-3 5-1z"></path></g></svg>';
const LEAF = '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M13 24V13" stroke="#2E6B3A" stroke-width="2.5" stroke-linecap="round"></path><path d="M13 14C13 8 8 5 3 6c0 6 4 9 10 8z" fill="#7FBF5A" stroke="#2E6B3A" stroke-width="1.5"></path><path d="M13 12c0-5 4-8 10-7 0 6-4 9-10 7z" fill="#A8D672" stroke="#2E6B3A" stroke-width="1.5"></path></svg>';
const CROWN = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18l-1-11 6 5 4-8 4 8 6-5-1 11z" fill="#F2C14E" stroke="#7A5C14" stroke-width="1.5" stroke-linejoin="round"></path></svg>';

export function radarSvg(sk) {
  const cx = 130, cy = 112, R = 70, pt = (i, k) => { const a = (-90 + 60 * i) * Math.PI / 180; return [cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]; };
  const f = (n) => n.toFixed(1);
  const poly = (k) => [0, 1, 2, 3, 4, 5].map((i) => pt(i, k).map(f).join(',')).join(' ');
  let s = '<svg class="radar" viewBox="0 0 260 244" role="img" aria-label="能力レーダー：' + ABILITIES.map((a, i) => a.name + ' ' + sk[i]).join('、') + '">';
  [0.25, 0.5, 0.75].forEach((k) => { s += '<polygon points="' + poly(k) + '" fill="none" stroke="#C9B98C" stroke-width="1"></polygon>'; });
  s += '<polygon points="' + poly(1) + '" fill="#FFFDF5" stroke="#C9B98C" stroke-width="1"></polygon>';
  for (let i = 0; i < 6; i++) s += '<line x1="130" y1="112" x2="' + f(pt(i, 1)[0]) + '" y2="' + f(pt(i, 1)[1]) + '" stroke="#D9CDA8"></line>';
  s += '<polygon points="' + sk.map((v, i) => pt(i, v / 100).map(f).join(',')).join(' ') + '" fill="rgba(242,193,78,.55)" stroke="#12294A" stroke-width="2.5" stroke-linejoin="round"></polygon>';
  const lab = [[130, 14, 130, 30, 'middle'], [207.9, 65, 207.9, 81, 'start'], [207.9, 155, 207.9, 171, 'start'], [130, 214, 130, 230, 'middle'], [52.1, 155, 52.1, 171, 'end'], [52.1, 65, 52.1, 81, 'end']];
  sk.forEach((v, i) => {
    const [x, y] = pt(i, v / 100), [lx, ly, vx, vy, an] = lab[i];
    s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="4" fill="#12294A"></circle><text x="' + lx + '" y="' + ly + '" text-anchor="' + an + '" font-size="13" fill="#5B6B80" font-weight="600">' + ABILITIES[i].name + '</text><text x="' + vx + '" y="' + vy + '" text-anchor="' + an + '" font-size="16" fill="#12294A" font-weight="700">' + v + '</text>';
  });
  return svgFrom(s + '</svg>');
}

function stat(k, v, small, wide) {
  return h('div', { class: wide ? 'w' : '' }, h('dt', { text: k }), h('dd', {}, v, small ? h('small', { text: ' ' + small }) : null));
}

export function statsFor(r) {
  if (r.pro) {
    const rows = [stat('プロ入り', 'あり', '（' + r.attempts + '回目で合格）', true), stat('通常ツアー優勝', r.wins + '回'), stat('メジャー優勝', r.majors + '回'),
      h('div', { class: 'w' }, h('dt', { text: '生涯優勝合計（通常ツアー＋メジャー）' }), h('dd', {}, r.lifetimeWins + '回', r.legend ? h('span', { class: 'lgm', text: ' 伝説級' }) : null)),
      stat('ベスト世界ランキング', r.bestWorld === null || r.bestWorld === undefined ? '—' : fmt(r.bestWorld) + '位'), stat('ホールインワン', r.hio + '回'), stat('生涯獲得賞金', yen(r.prize), '（架空）', true)];
    return rows;
  }
  return [stat('プロ入り', 'なし', r.attempts ? '（プロテストは' + r.attempts + '回挑戦）' : '（プロテストは受けていません）', true), stat('日本アマ', r.natAm ? '優勝 ' + r.natAm + '回' : 'なし'), stat('ミッドアマ', r.midAm ? '優勝 ' + r.midAm + '回' : 'なし'),
    stat('クラブ選手権', r.club ? '優勝 ' + r.club + '回' : 'なし', '', true), stat('エージシュート', r.ageshoot ? '達成' : 'なし'), stat('ホールインワン', r.hio + '回')];
}

export function stampText(r) {
  if (r.pro) return r.attempts ? ['プロテスト', r.attempts + '回目で合格'] : null;
  if (r.natAm) return ['アマ日本一', '優勝'];
  if (r.midAm) return ['ミッドアマ', '優勝'];
  if (r.ageshoot) return ['エージシュート', '達成'];
  if (r.hio) return ['ホールインワン', ''];
  if (r.attempts) return ['プロテスト', r.attempts + '回挑戦'];
  return null;
}

export function cardScreen(ctx, kind) {
  return {
    create({ router }) {
      const { state, shell } = ctx;
      const life = state.life;
      if (!life || !life.finished) return noLifeScreen(ctx, '結果カード');
      const r = life.result;
      const flow = state.temp('flow');
      const m = cardModel(r, flow.record ? flow.record.cardNo : state.progress.cardCount);
      const stamp = stampText(r);
      const art = h('article', { class: 'card', 'aria-label': '結果カード ' + r.title },
        h('div', { class: 'ch' }, h('span', { class: 'no', text: 'No. ' + String(m.no).padStart(4, '0') }), h('span', { class: 'rar' }, '称号の希少度 ', starsEl(m.rarity))),
        svgFrom(EMBLEM),
        stamp ? h('div', { class: 'stamp2' }, stamp[0], stamp[1] ? h('br') : null, stamp[1]) : null,
        h('div', { class: 'tt' }, h('small', { text: '最終結果カード' }), h('h3', { text: r.title }), h('p', { text: '引退 ' + m.retire + '歳' })));
      if (r.pro && r.legend) art.append(h('div', { class: 'legend', role: 'note' }, svgFrom(CROWN), h('b', { text: '伝説級' }), h('span', { text: '生涯優勝合計 100 勝以上' })));
      art.append(h('div', { class: 'tal' }, svgFrom(LEAF), h('span', { text: '才能の芽' }), starsEl(m.talent), h('span', { text: '★' + m.talent })),
        radarSvg(r.sk), h('div', { class: 'tot5' }, '総合', h('b', { text: String(r.overall) })), h('dl', { class: 'stats' }, statsFor(r)),
        h('div', { class: 'rate' }, h('div', {}, h('small', { text: '★評価' }), h('b', { text: m.rate })), h('span', { class: 'rs', 'aria-label': '星' + m.stars, text: '★'.repeat(m.stars) + '☆'.repeat(5 - m.stars) })),
        h('div', { class: 'note' }, h('small', { text: '引退後の暮らし' }), h('p', { text: m.life })));
      const hasAce = r.hio > 0 && aceEvents(r.seed, life.view).length > 0;
      const lines = [['称号', r.title], ['総合', String(r.overall)], ...(r.pro ? [['生涯優勝', r.lifetimeWins + '回'], ['ベスト世界ランキング', r.bestWorld ? r.bestWorld + '位' : '—']] : [['日本アマ', r.natAm ? '優勝 ' + r.natAm + '回' : 'なし'], ['クラブ選手権', r.club ? '優勝 ' + r.club + '回' : 'なし']]), ['ホールインワン', r.hio + '回']];
      const name = 'golf-life-slot-card-' + String(m.no).padStart(4, '0') + '.png';
      const guard = async (fn, okText) => { try { const res = await fn(); shell.overlay.toast({ text: okText(res) }); } catch (e) { shell.overlay.toast({ text: '画像を作れませんでした', tone: 'error' }); } };
      const share = h('div', { class: 'share' },
        button({ label: '画像を保存', onClick: () => guard(async () => { await saveBlob(await cardBlob(m, lines), name); return 'saved'; }, () => '画像を保存しました') }),
        button({ label: '共有', kind: 'ghost', onClick: () => guard(async () => shareBlob(await cardBlob(m, lines), name, r.title + ' | Golf Life Slot'), (x) => (x === 'shared' ? '共有しました' : '共有できないため、画像を保存しました')) }));
      share.querySelectorAll('button').forEach((b) => { b.classList.add('btn'); b.classList.remove('tee'); if (b.classList.contains('ghost')) { b.classList.remove('ghost'); b.classList.add('sec'); } });
      const holo = h('div', { class: 'holo' + (m.frame === 'gold' ? ' gold' : '') }, art);
      const body = h('div', { class: 'screen-body' }, holo, share, h('p', { class: 'caption', text: 'カード画像は端末内で描画。名前などは保存されません。' }));
      if (hasAce) body.append(h('p', { class: 'caption', text: ACE_NOTE }));
      body.append(h('div', { class: 'nav-extra' },
        button({ label: '称号コレクション', kind: 'ghost', onClick: () => router.go(S.COLLECTION) }),
        button({ label: 'ランキングに登録', kind: 'ghost', onClick: () => router.go(S.REGISTER) })));
      const foot = h('div', { class: 'screen-foot' }, button({ label: 'タイトルへ', onClick: () => router.reset(S.TITLE) }));
      const sec = h('section', { class: 'v2', 'aria-label': kind === 'pro' ? '結果カード（プロ）' : '結果カード（アマの最高峰）' }, body, foot);
      if (!flow.revealed && r.grade) { flow.revealed = true; sec.append(rankReveal({ grade: r.grade, title: r.title, sound: ctx.sound }).el); }   // ランク発表（1 人生に 1 回。スキップ可）
      return { el: sec };
    },
  };
}
