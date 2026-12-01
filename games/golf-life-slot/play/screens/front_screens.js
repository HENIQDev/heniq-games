// β 版（Web プレリリース）に必要な画面：タイトル・遊び方（注意事項・既知の問題・問い合わせ）・設定。P7 のモック（design_v3/ui_p7）の 1・5・6 を、共通部品で実装。
import { h, icon } from '../ui/dom.js';
import { button, heading, note } from '../ui/components.js';
import { applyMotion } from '../ui/motion.js';
import { S } from '../app/screens.js';
import { VERSION, TITLES_TOTAL, mailto } from '../app/version.js';

const LIMIT = 20;

function hero() {
  const t = document.createElement('template');
  t.innerHTML = '<div class="hero"><svg viewBox="0 20 358 200" role="img" aria-label="コースの真上図"><use href="#course" width="358" height="320"></use></svg></div>';
  return t.content.firstElementChild;
}
const sheet = (title, aside, ...kids) => h('div', { class: 'sheet' }, h('div', { class: 'sheet-h' }, h('h3', { text: title }), aside ? h('span', { text: aside }) : null), ...kids);
const link = (label, onClick) => { const a = h('button', { type: 'button', class: 'lk', text: label }); a.addEventListener('click', onClick); return a; };
export function reportLink(label = '不具合・ご意見を送る') { return h('a', { class: 'tee ghost mail', href: mailto(), text: label, rel: 'noopener' }); }

export function titleScreen(ctx) {
  return {
    create({ router }) {
      const { state, shell } = ctx;
      const start = async () => { state.startLife(); return router.reset(S.MAIN); };
      const resume = async () => {
        const r = state.resumeLife();
        if (!r.ok) { shell.overlay.toast({ text: '続きから遊べませんでした', sub: '新しく始めます', tone: 'error' }); return; }
        return router.reset(S.MAIN);
      };
      const foot = h('div', { class: 'screen-foot' });
      if (state.hasResume) foot.append(button({ label: 'つづきから', icon: 'tb', onClick: resume }));
      foot.append(button({ label: state.hasResume ? '新しく始める' : 'はじめる', icon: state.hasResume ? undefined : 'fl', kind: state.hasResume ? 'ghost' : 'tee', onClick: start }));
      foot.append(h('div', { class: 'two' }, button({ label: '称号コレクション', kind: 'ghost', compact: true, onClick: () => router.go(S.COLLECTION) }), button({ label: 'ランキング', kind: 'ghost', compact: true, onClick: () => router.go(S.RANKING) })));
      foot.append(h('div', { class: 'mini-links' }, link('設定', () => router.go(S.SETTINGS)), link('遊び方・お知らせ', () => router.go(S.HELP)), h('a', { class: 'lk', href: mailto(), text: '不具合報告', rel: 'noopener' })));
      const body = h('div', { class: 'screen-body' },
        h('div', { class: 'logo' }, h('small', { text: 'HENIQ GAMES' }), h('div', { class: 'ttlrow' }, h('h1', { text: 'Golf Life Slot' }), h('span', { class: 'beta', text: 'β版' })), h('p', { text: '6 本のクラブで、一生ぶんのゴルフを。' })),
        hero(),
        h('p', { class: 'betanote' }, h('b', { text: 'β版（試遊版）です。' }), 'ご意見・不具合のご報告をお待ちしています。オンラインのランキング・登録は、まだありません（記録はこの端末だけ）。'),
        !state.persistent ? note('このブラウザでは保存できません。続きから遊ぶことはできません。') : null,
        h('p', { class: 'ver', text: 'バージョン ' + VERSION + '・保存：この端末のブラウザ' }));
      return { el: h('section', { 'aria-label': 'タイトル' }, body, foot) };
    },
  };
}

export function helpScreen(ctx) {
  return {
    create({ router, canBack }) {
      const li = (n, b, s) => h('li', {}, h('i', { text: n }), h('div', {}, h('b', { text: b }), h('span', { text: s })));
      const dt = (k, v) => [h('dt', { text: k }), h('dd', { class: 'plain', text: v })];
      const pad = h('div', { class: 'pad' },
        h('h1', { class: 'ttl', text: '遊び方・お知らせ' }),
        sheet('1 回の流れ', null, h('ol', { class: 'steps3' },
          li('1', 'ティーアップ', '6 本のクラブ（能力）が、それぞれ 1 打ずつ。着弾の場所で伸びが決まる。'),
          li('2', '伸びを見る', '能力の合計と、同い年 20,000 人の中での順位が動く。'),
          li('3', '節目で道を選ぶ', '進路や環境の分かれ道。どちらを選んでも、人生は続く。'),
          li('4', '引退して、結果カード', '称号（48 種）が決まる。カードは画像で保存・共有できる。'))),
        sheet('操作', 'スマホ・PC', h('p', { class: 'p13', text: 'スマホ：ボタンをタップ。ボールを後ろへ引いて離しても打てます。PC：マウスのクリック、または Enter／Space で決定、Tab で移動、矢印キーで分かれ道を選べます。' })),
        sheet('ことば', null, h('dl', { class: 'kv wide' },
          ...dt('段階', 'OB・ラフ・フェアウェイ・パーオン・ピン筋・チップイン・奇跡の一打の 7 つ。形・色・文字で見分けられます。'),
          ...dt('才能の芽', '★1〜5。人生の最後まで、ひみつ。'),
          ...dt('人生ポイント', 'プロ・アマ共通の総合の点。ランキングの基本。'))),
        sheet('β版について', 'お願い',
          h('p', { class: 'p13', text: 'これは試遊用のβ版です。内容・数値・画面は、ご意見をもとに変わることがあります。ご意見・不具合の報告は、下のボタン（メール）から。' }),
          h('ul', { class: 'bl' },
            h('li', { text: 'オンラインのランキング・ユーザー登録はありません。ランキング画面は、この端末に残っている人生の記録だけを並べます。' }),
            h('li', { text: '課金・広告・ログインはありません。ゲームの進行で外部と通信しません。' }))),
        sheet('保存データ・対応ブラウザ', null,
          h('ul', { class: 'bl' },
            h('li', { text: '記録・称号・進行中の人生は、この端末のブラウザの中だけに保存されます（別の端末・別のブラウザには引き継げません）。' }),
            h('li', { text: 'ブラウザのサイトデータを消す・プライベートモードを使う・容量が足りないときは、保存が消える／できないことがあります。' }),
            h('li', { text: '対応：iPhone・iPad の Safari、Android の Chrome、PC の最新の Chrome・Edge・Safari・Firefox。古いブラウザでは一部の表示が出ないことがあります。' }),
            h('li', { text: 'データを消したいときは、設定の「進行データを消す」から。' }))),
        sheet('既知の問題', null,
          h('ul', { class: 'bl' },
            h('li', { text: '1 文字の姓（関・辻など）の名前は、まだ使えません。' }),
            h('li', { text: '一部の古いブラウザでは、飛球線のボールの動きが出ません（線と着弾は出ます）。' }),
            h('li', { text: '大会の順位・スコアの細かい表示は、演出用に作ったものです（実際の記録は結果の値）。' }),
            h('li', { text: '音は、端末やブラウザの設定で鳴らないことがあります（設定で音量を確認できます）。' }))),
        sheet('お知らせ', null, h('p', { class: 'p13', text: '登場する選手・学校・大会の名前は、すべて架空です。実在の人物・団体とは関係ありません。' })),
        h('p', { class: 'ver', text: 'バージョン ' + VERSION }));
      const foot = h('div', { class: 'screen-foot' }, reportLink());
      if (canBack) foot.append(button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }));
      return { el: h('section', { 'aria-label': '遊び方・お知らせ' }, h('div', { class: 'screen-body' }, pad), foot) };
    },
  };
}

export function settingsScreen(ctx) {
  return {
    create({ router, canBack }) {
      const { state, shell } = ctx;
      const st = state.settings;
      const val = h('b', { class: 'vol-v', text: String(st.volume) });
      const range = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(st.volume), id: 'vol', 'aria-label': '効果音の大きさ（0〜100）' });
      range.addEventListener('input', () => { val.textContent = range.value; });
      range.addEventListener('change', () => { state.setSetting('volume', Number(range.value)); });
      const OPT = [['system', '端末に従う'], ['on', '弱める'], ['off', 'そのまま']];
      const seg = h('div', { class: 'choice3', role: 'group', 'aria-label': '動きの量' });
      const paint = () => { for (const b of seg.children) { const on = b.dataset.v === state.settings.reduceMotion; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); } };
      for (const [v, label] of OPT) {
        const b = h('button', { type: 'button', 'data-v': v, text: label });
        b.addEventListener('click', () => { state.setSetting('reduceMotion', v); applyMotion(v); paint(); });
        seg.append(b);
      }
      paint();
      const p = state.progress;
      const found = Object.keys(p.collection || {}).length;
      const del = button({ label: '進行データを消す', kind: 'ghost', onClick: async () => {
        const ok = await shell.overlay.confirm({ title: '進行データを消しますか', message: '称号・自己ベスト・人生の記録・進行中の人生が消えます。元に戻せません。', okLabel: '消す', cancelLabel: 'やめる' });
        if (!ok) return;
        state.resetAllData();
        shell.overlay.toast({ text: '進行データを消しました' });
        return router.reset(S.TITLE);
      } });
      del.classList.add('danger');
      const pad = h('div', { class: 'pad' }, h('h1', { class: 'ttl', text: '設定' }),
        sheet('音', '効果音（0〜100）', h('div', { class: 'slider' }, range, val)),
        sheet('演出', '動きの量', seg, note('「弱める」と、動く演出は最終のコマだけを静止して表示します。')),
        sheet('この端末のデータ', '保存状況', h('dl', { class: 'kv' },
          h('dt', { text: '保存' }), h('dd', { text: state.persistent ? 'できています' : 'できません（このブラウザ）' }),
          h('dt', { text: '称号' }), h('dd', { text: found + ' / ' + TITLES_TOTAL + ' 種' }),
          h('dt', { text: '人生の記録' }), h('dd', { text: p.history.length + ' 件（最大 ' + LIMIT + ' 件）' })), del,
          note('消すと元に戻せません。押すと、もう一度確認します。')),
        sheet('このゲームについて', 'β版', h('dl', { class: 'kv' }, h('dt', { text: 'バージョン' }), h('dd', { text: VERSION }), h('dt', { text: 'エンジン' }), h('dd', { text: 'v2' }), h('dt', { text: '外部との通信' }), h('dd', { text: 'なし' }))));
      const foot = h('div', { class: 'screen-foot' });
      if (canBack) foot.append(button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }));
      return { el: h('section', { 'aria-label': '設定' }, h('div', { class: 'screen-body' }, pad), foot) };
    },
  };
}

export function frontScreens(ctx) { return { [S.TITLE]: titleScreen(ctx), [S.HELP]: helpScreen(ctx), [S.SETTINGS]: settingsScreen(ctx) }; }
