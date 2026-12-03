// 画面 11〜14（端末側）：サーバー未接続のあいだは、この端末の記録だけを表示し、オンラインの順位・登録は「準備中」と明示する。登録できる、とは見せない。
import { h, icon } from '../ui/dom.js';
import { button, errorBox, loading } from '../ui/components.js';
import { loadNameRules, validateName, MESSAGES } from '../data/name_check.js';
import { board, daysToNextMonth, jstParts, line1, line2, livesOf, prevMonth, standing } from '../data/local_board.js';
import { amateurBreakdown, proBreakdown } from '../data/ranking_score.js';
import { S } from '../app/screens.js';
import { svgFrom } from './parts.js';
import { engineOf, CURRENT_ENGINE, ENGINE_LABEL, ENGINE_IDS } from '../data/engines.js';

// エンジンの版ごとにランキングを分ける：v2（旧バランス）と v3（現行）の人生は、同じ表に混ぜない
const engineHist = (hist, eng) => hist.filter((x) => engineOf(x) === eng);
const boardEngine = (hist, params) => (params && ENGINE_IDS.includes(params.engine) ? params.engine : (hist.length ? engineOf(hist[0]) : CURRENT_ENGINE));

// 直前の画面が行き先と同じなら「戻る」で進む（ランキング↔この人生の順位を行き来しても、履歴が積み上がって出られなくならないように）
const open = (router, id) => { const st = router.stack; const prev = st[st.length - 2]; return prev && prev.id === id ? router.back() : router.go(id); };

export const OFFLINE = 'オンラインのランキングは準備中です（サーバー未接続）。ここには、この端末に残っている人生の記録だけを表示しています。';
const DEPT_LABEL = { general: '総合', pro: 'プロ', amateur: 'アマ' };
const MEDAL = ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l9 10-9 10L3 12z"></path></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"></rect></svg>'];
const fmt2 = (n) => n.toFixed(2);
const sign = (n) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(2);
const rt = (pro) => h('span', { class: 'rt ' + (pro ? 'pro' : 'am'), text: pro ? 'プロ' : 'アマ' });

// 最後に終えた人生（いま終えた人生、なければ履歴の先頭）
export function latestLife(state) {
  const hist = state.progress.history;
  return hist.length ? hist[0] : null;
}

function rowEl(x, dept, cls) {
  const medal = x.rank <= 3 ? svgFrom(MEDAL[x.rank - 1]) : null;
  const pl = h('span', { class: 'pl' + (x.rank <= 3 ? ' m' + x.rank : '') }, medal, h('b', { text: String(x.rank) }));
  const tag = dept === 'general' ? [' ', rt(x.r.pro)] : [];
  return h('li', { class: 'rw' + (cls ? ' ' + cls : '') }, pl,
    h('span', { class: 'nm' }, h('b', {}, 'あなた', ...tag, x.r.legend ? h('span', { class: 'lg', text: '伝説級' }) : null), h('small', { text: line1(x.r) + '・' + x.h.day }), h('small', { text: line2(x.r, dept) })),
    h('span', { class: 'sc' }, h('b', { text: fmt2(x.score) }), h('small', { text: '点' }), h('span', { class: 'cg', text: '—' })));
}

function listEl(rows, dept, target) {
  const ol = h('ol', { class: 'list' });
  const top = rows.slice(0, 5);
  top.forEach((x) => ol.append(rowEl(x, dept, x.h === target ? 'you' : '')));
  const me = rows.find((x) => x.h === target);
  if (me && !top.includes(me)) { ol.append(h('li', { class: 'gap', 'aria-hidden': 'true', text: '⋮' })); ol.append(rowEl(me, dept, 'you')); }
  return ol;
}

const DEF = { general: ['人生ポイント', '（プロ・アマ共通。エンジンの値そのまま）'], pro: ['プロ実績点', '（プロ入り後の優勝・メジャー・世界ランク・賞金・シーズン数）'], amateur: ['アマ実績点', '（プロにならなかった人生の日本アマ・ミッドアマ・クラブ・学生〜高校の成績など）'] };

export function rankingScreen(ctx) {
  return {
    create({ router, params }) {
      const { state } = ctx;
      const all = state.progress.history;
      const eng0 = boardEngine(all, params);
      const now = Date.now(), p = jstParts(now), pm = prevMonth(now);
      const wantMonth = params && params.period === 'month';
      const render = (eng) => {
      const hist = engineHist(all, eng);
      const lives = ctx._lives ? ctx._lives(hist, eng) : [];
      const target = all[0] && engineOf(all[0]) === eng ? all[0] : null;
      const pad = h('div', { class: 'pad' });
      pad.append(h('h1', { class: 'ttl', text: 'ランキング' }), h('p', { class: 'sub', text: 'プロにならなかった人生も、ここで並びます。' }),
        h('div', { class: 'state', role: 'status' }, h('b', { text: 'オンライン：準備中（サーバー未接続）' }), 'この端末の記録（' + hist.length + ' 人生）だけを並べています。他の人との順位は、サーバーに接続できるようになったあとの機能です。'));
      const radios = [['d1', 'dept', '総合', true], ['d2', 'dept', 'プロ'], ['d3', 'dept', 'アマ'], ['t1', 'per', '通算', !wantMonth], ['t2', 'per', '月間', wantMonth]];
      radios.forEach(([id, name, label, checked]) => pad.append(h('input', { class: 'vh', type: 'radio', name, id, checked: checked ? true : null, 'aria-label': label })));
      pad.append(h('div', { class: 'seg', role: 'presentation' }, ['d1:総合', 'd2:プロ', 'd3:アマ'].map((x) => h('label', { for: x.split(':')[0], text: x.split(':')[1] }))),
        h('div', { class: 'seg per', role: 'presentation' }, h('label', { for: 't1', text: '通算' }), h('label', { for: 't2', text: '月間（' + p.m + ' 月）' })),
        h('div', { class: 'period' }, h('span', { class: 'chip', text: ENGINE_LABEL[eng] }), h('span', { text: 'この端末の記録（サーバー未接続）' })));
      const panels = h('div', { class: 'panels' });
      panels.append(h('div', { class: 'panel pa' }, h('div', { class: 'ban all' }, h('b', { text: '通算ランキング' }), h('span', { text: 'この端末に残っている人生の記録。オンラインの通算ランキングは準備中です。' }))));
      const past = h('button', { class: 'past', type: 'button', text: '先月（' + pm.m + ' 月）の確定結果 ›' });
      past.addEventListener('click', () => router.go(S.MONTH));
      panels.append(h('div', { class: 'panel pm' }, h('div', { class: 'ban mon' }, h('b', { text: p.y + ' 年 ' + p.m + ' 月の月間ランキング' }), h('span', { text: p.m + '/1 0:00（日本時間）に切り替わります。次の切り替え：あと ' + daysToNextMonth(now) + ' 日。オンラインの月間ランキングは準備中です。' }), past)));
      ['general', 'pro', 'amateur'].forEach((dept, di) => {
        ['all', 'month'].forEach((per) => {
          const rows = board(lives, dept, per, p.ym);
          const panel = h('div', { class: 'panel p' + (di + 1) + (per === 'all' ? 'a' : 'm') });
          panel.append(h('p', { class: 'def' }, h('b', { text: DEF[dept][0] }), DEF[dept][1]));
          if (dept === 'general') {
            const am = board(lives, 'amateur', per, p.ym)[0];
            if (am) panel.append(h('div', { class: 'abest', role: 'note' }, rt(false), h('span', { class: 'ab-t', text: 'アマチュア最高位' }), h('b', { text: am.rank + ' 位' }), h('small', { text: 'あなた ・ ' + fmt2(am.score) + ' 点（この端末の ' + rows.length + ' 人生中）' })));
          }
          panel.append(rows.length ? listEl(rows, dept, target) : h('div', { class: 'empty' }, h('b', { text: 'この端末の記録は、まだありません' }), per === 'month' ? p.m + ' 月に終えた人生がありません。' : '人生を最後まで遊ぶと、ここに並びます。'));
          panels.append(panel);
        });
      });
      pad.append(panels);
      const go = button({ label: '自分の人生の順位を見る', kind: 'ghost', disabled: !target, onClick: () => open(router, S.MYRANK) });
      go.classList.add('btn', 'sec'); go.classList.remove('tee', 'ghost');
      pad.append(go, h('p', { class: 'note', text: '順位は、この端末の記録の中での位置です。同点は補助の記録で並べ、それでも同じなら同順位。バランスの版（v2・v3）が違う人生は、別の表に分けています。' }));
      for (const other of ENGINE_IDS.filter((e) => e !== eng).reverse()) {       // ほかの版の記録（版ごとに別の表。混ぜない）
        const otherN = engineHist(all, other).length;
        if (otherN === 0) continue;
        const sw = h('button', { class: 'past ver', type: 'button', text: ENGINE_LABEL[other] + 'の記録（' + otherN + ' 人生）を見る ›' });
        sw.addEventListener('click', () => body.replaceChildren(render(other)));
        pad.append(sw);
      }
      return pad;
      };
      const body = h('div', { class: 'screen-body' }, render(eng0));
      return { el: h('section', { class: 'v3', 'aria-label': 'ランキング' }, body, h('div', { class: 'screen-foot' }, button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }))) };
    },
  };
}

export function myRankScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const all = state.progress.history;
      const target = all[0];
      const eng = target ? engineOf(target) : CURRENT_ENGINE;
      const hist = engineHist(all, eng);
      const pad = h('div', { class: 'pad' });
      if (!target) {
        pad.append(h('h1', { class: 'ttl', text: 'この人生の順位' }), h('div', { class: 'empty' }, h('b', { text: '終えた人生がまだありません' }), '人生を最後まで遊ぶと、ここで順位を確認できます。'));
        return { el: h('section', { class: 'v3', 'aria-label': 'この人生の順位' }, h('div', { class: 'screen-body' }, pad), h('div', { class: 'screen-foot' }, button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }))) };
      }
      const lives = ctx._lives(hist, eng), now = Date.now(), p = jstParts(now);
      const r = lives.find((x) => x.h === target).r;
      pad.append(h('h1', { class: 'ttl', text: 'この人生の順位' }), h('p', { class: 'sub', text: '結果カードの人生が、3 部門でどこに入るか。' + (eng !== CURRENT_ENGINE ? '（' + ENGINE_LABEL[eng] + ' の記録の中での順位）' : '') }),
        h('div', { class: 'state', role: 'status' }, h('b', { text: 'オンライン：準備中（サーバー未接続）' }), 'ここでの順位は、この端末の記録（' + hist.length + ' 人生）の中での位置です。'));
      pad.append(h('input', { class: 'vh', type: 'radio', name: 'life', id: 'y1', checked: true, 'aria-label': 'この人生' }));
      const q = h('div', { class: 'panel q1' });
      for (const dept of ['general', 'pro', 'amateur']) {
        const ok = dept === 'general' || (dept === 'pro' ? r.pro : !r.pro);
        if (!ok) {
          q.append(h('div', { class: 'card off' }, h('h3', {}, DEPT_LABEL[dept] + ' ', h('span', { class: 'chip', text: '対象外' })),
            h('p', { text: dept === 'pro' ? 'プロ入りしていない人生は、プロ部門には載りません（総合・アマには載ります）。' : 'プロ入りした人生は、アマ部門には載りません（ジュニア〜学生の成績は総合の人生ポイントに入っています）。' })));
          continue;
        }
        const all = standing(lives, target, dept, 'all'), mon = standing(lives, target, dept, 'month', p.ym);
        const card = h('div', { class: 'card' }, h('h3', {}, DEPT_LABEL[dept] + ' ', rt(r.pro)),
          h('div', { class: 'big' }, all.rank + ' 位', h('small', { text: '/ ' + all.of + ' 人生（この端末）' })));
        if (dept === 'general') card.append(h('p', {}, '人生ポイント ', h('b', { text: fmt2(all.score) }), ' 点（★' + r.grade + '）。オンラインでの順位は準備中です。'));
        else {
          const bd = dept === 'pro' ? proBreakdown(r) : amateurBreakdown(r);
          const ul = h('ul', { class: 'bd' }, bd.lines.map(([k, v]) => h('li', {}, h('span', { text: k }), h('b', { text: sign(v) }))));
          ul.append(h('li', { class: 'sum' }, h('span', { text: DEF[dept][0] }), h('b', { text: fmt2(bd.sum) })));
          card.append(ul);
        }
        card.append(h('div', { class: 'mini' }, h('span', { text: '通算 前日比' }), h('span', { class: 'cg', text: '—' })), h('div', { class: 'mini' }, h('span', { text: '今月（' + p.m + ' 月）' }), mon ? h('b', { text: mon.rank + ' 位 / ' + mon.of + ' 人生' }) : h('b', { text: '今月の記録なし' }), h('span', { class: 'cg', text: '—' })));
        q.append(card);
      }
      pad.append(h('div', { class: 'panels' }, q));
      const reg = button({ label: 'ランキングに登録する', onClick: () => router.go(S.REGISTER) });
      reg.classList.add('btn'); reg.classList.remove('tee');
      pad.append(reg, h('p', { class: 'note', text: '順位はこの端末の記録の中での位置です。オンラインに登録できるのは、サーバーに接続できるようになったあとです（準備中）。' }));
      return { el: h('section', { class: 'v3', 'aria-label': 'この人生の順位' }, h('div', { class: 'screen-body' }, pad), h('div', { class: 'screen-foot' }, button({ label: 'ランキングを見る', kind: 'ghost', onClick: () => open(router, S.RANKING) }))) };
    },
  };
}

export function registerScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const hist = state.progress.history;
      const target = hist[0];
      const pad = h('div', { class: 'pad' });
      pad.append(h('h1', { class: 'ttl', text: 'ランキングに登録' }), h('p', { class: 'sub', text: '登録は任意です。登録しなくても、ゲームは遊べます。' }));
      pad.append(h('div', { class: 'state', role: 'status' }, h('b', { text: 'オンライン登録は準備中です（サーバー未接続）' }), 'いまは登録できません。名前の確認だけ、この端末で試せます（最終判定はサーバー）。名前はこの端末に保存しません。'));
      const input = h('input', { type: 'text', id: 'nick', maxlength: '40', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'あなたの名前（2〜12 文字）', placeholder: 'あさがお' });
      pad.append(h('div', { class: 'nick' }, h('span', { text: 'あなたの名前' }), h('span', {}, input, h('small', { text: '（2〜12 文字）' }))));
      const feedback = h('div', { 'aria-live': 'polite' });
      pad.append(feedback, h('p', { class: 'note', text: '使える文字：ひらがな・カタカナ・漢字・英数字、ー ・ _ - 、間の半角スペース 1 つ。名前は 7 日に 1 回変更できます（初めての設定は自由）。' }));
      pad.append(h('ul', { class: 'reg', 'aria-label': '登録できるようになったとき、登録される内容と、登録されない内容' },
        h('li', {}, h('span', { class: 'k ok', 'aria-hidden': 'true', text: '○' }), h('span', {}, h('b', { text: '登録される' }), '：名前、人生の記録（シード・版・分かれ道の選び方）、評価値、登録した日時')),
        h('li', {}, h('span', { class: 'k ok', 'aria-hidden': 'true', text: '○' }), h('span', {}, h('b', { text: '端末に残る' }), '：ランダムな匿名の識別子（本人確認ではありません。消すと、過去の登録と結びつかなくなります）')),
        h('li', {}, h('span', { class: 'k ng', 'aria-hidden': 'true', text: '×' }), h('span', {}, h('b', { text: '登録されない' }), '：本名・メール・位置・端末の情報'))));
      if (target && engineOf(target) !== CURRENT_ENGINE) pad.append(h('div', { class: 'state' }, h('b', { text: '前の版（' + engineOf(target) + '）の人生です' }), 'ランキングの対象は、現行（' + CURRENT_ENGINE + '）で始めた人生だけです。この人生は、この端末の前の版の表にだけ載ります。'));
      pad.append(h('div', { class: 'state' }, h('b', { text: '練習モードの人生です' }), 'いま遊んでいる人生は、この端末の乱数で始めた練習の人生です。ランキングの対象にするには、サーバーが発行したシードで始める必要があります（サーバーは準備中です）。'));
      const reg = h('button', { class: 'btn', type: 'button', disabled: true, text: '登録する（準備中）' });
      const no = h('button', { class: 'btn sec', type: 'button', text: '登録しない（人生は手帳に残ります）' });
      no.addEventListener('click', () => router.back());
      pad.append(reg, no);
      const loadingEl = loading('名前の確認を準備しています');
      feedback.append(loadingEl);
      let rules = null;
      const show = () => {
        if (!rules) return;
        const v = input.value;
        if (!v) { feedback.replaceChildren(); return; }
        const res = validateName(v, rules);
        feedback.replaceChildren(res.ok ? h('div', { class: 'state info' }, h('b', { text: 'この名前は、端末での確認を通りました' }), '最終的な判定はサーバーで行います。オンライン登録は準備中のため、まだ登録はできません。') : h('div', { class: 'state', role: 'alert' }, h('b', { text: MESSAGES[res.code] }), 'どの言葉かは表示しません（判定はサーバーで行います）。'));
      };
      input.addEventListener('input', show);
      loadNameRules().then((r) => { rules = r; feedback.replaceChildren(); show(); }).catch(() => { feedback.replaceChildren(errorBox({ title: '名前の確認を準備できませんでした', body: 'ページを開き直してください。' })); });
      return { el: h('section', { class: 'v3', 'aria-label': 'ランキングに登録' }, h('div', { class: 'screen-body' }, pad), h('div', { class: 'screen-foot' }, button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }))) };
    },
  };
}

export function monthScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const all = state.progress.history;
      const eng = all[0] ? engineOf(all[0]) : CURRENT_ENGINE;
      const hist = engineHist(all, eng), lives = ctx._lives(hist, eng);
      const now = Date.now(), p = jstParts(now), pm = prevMonth(now);
      const pad = h('div', { class: 'pad' });
      pad.append(h('h1', { class: 'ttl', text: p.m + ' 月がはじまりました' }), h('p', { class: 'sub', text: p.m + '/1 0:00（日本時間）に、月間ランキングが切り替わっています。' }),
        h('div', { class: 'state', role: 'status' }, h('b', { text: 'オンライン：準備中（サーバー未接続）' }), '先月の確定結果（他の人との順位）は、サーバーに接続できるようになったあとの機能です。ここには、この端末の記録を出しています。'));
      const ul = h('ul', { class: 'bd' });
      for (const dept of ['general', 'pro', 'amateur']) {
        const rows = board(lives, dept, 'month', pm.ym);
        ul.append(h('li', {}, h('span', { text: DEPT_LABEL[dept] + '・月間（この端末）' }), h('b', { text: rows.length ? '1 位 / ' + rows.length + ' 人生（' + fmt2(rows[0].score) + ' 点）' : '記録なし' })));
      }
      pad.append(h('div', { class: 'card' }, h('h3', {}, pm.m + ' 月の記録', h('span', { class: 'chip', text: 'この端末' })), ul, h('p', { text: '通算ランキングの記録は消えません（この端末の履歴にも残っています）。' })));
      pad.append(h('div', { class: 'ban mon' }, h('b', { text: p.y + ' 年 ' + p.m + ' 月の月間ランキング' }), h('span', { text: '終えた日が ' + p.m + '/1 以降の人生だけを集計します。次の切り替え：あと ' + daysToNextMonth(now) + ' 日' })));
      const cur = board(lives, 'general', 'month', p.ym);
      if (!cur.length) pad.append(h('div', { class: 'empty' }, h('b', { text: p.m + ' 月の記録は、まだありません' }), '人生を最後まで遊ぶと、ここに並びます。'));
      const a = button({ label: p.m + ' 月のランキングを見る', onClick: () => router.go(S.RANKING, { period: 'month' }) });
      const b = button({ label: '通算ランキングを見る', kind: 'ghost', onClick: () => router.go(S.RANKING, { period: 'all' }) });
      [a, b].forEach((x) => { x.classList.add('btn'); x.classList.remove('tee'); if (x.classList.contains('ghost')) { x.classList.remove('ghost'); x.classList.add('sec'); } });
      pad.append(a, b);
      return { el: h('section', { class: 'v3', 'aria-label': '月が替わったとき' }, h('div', { class: 'screen-body' }, pad), h('div', { class: 'screen-foot' }, button({ label: 'もどる', kind: 'ghost', onClick: () => router.back() }))) };
    },
  };
}
