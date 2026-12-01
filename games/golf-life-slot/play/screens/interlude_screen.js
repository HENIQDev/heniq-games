// 節目の結果（大会・受験・進路・シーズン）と人生のおわり。P4 で画面 6（大会結果）・8・9（結果カード）・エピローグに置き換える暫定の表示（文字だけ）。
import { h } from '../ui/dom.js';
import { button, card, heading, note } from '../ui/components.js';
import { fmt } from '../data/display.js';
import { nextScene } from '../data/flow.js';
import { S } from '../app/screens.js';
import { lifeHeader } from './parts.js';
import { noLifeScreen } from './main_screen.js';

export function stepLine(s) {
  switch (s.kind) {
    case 'stage': return s.name + '：' + s.result;
    case 'test': return 'プロテスト ' + s.attempt + ' 回目：' + (s.pass ? '合格' : '不合格');
    case 'career': return s.pro ? 'プロ入り（' + s.pro_age + ' 歳）' : 'プロにはなれませんでした（アマの道へ）';
    case 'season': return s.age + ' 歳のシーズン：優勝 ' + s.wins + '・メジャー ' + s.majors + '・世界 ' + fmt(s.world_rank) + ' 位';
    case 'amateur': return s.age + ' 歳：' + (s.event === 'nat_am' ? '日本アマ優勝' : 'ミッドアマ優勝');
    default: return '';
  }
}

export function interludeScreen(ctx) {
  return {
    create({ router, params }) {
      const { state } = ctx;
      const life = state.life;
      if (!life) return noLifeScreen(ctx, 'ここまでの結果');
      const steps = (params && params.steps) || [];
      const list = h('ul', { class: 'stack' }, steps.map((s) => h('li', { class: 'body-s', text: stepLine(s) })));
      const body = h('div', { class: 'screen-body' }, lifeHeader(life), card({ title: 'ここまでの結果', aside: '要点', children: [list] }));
      const next = async () => {
        const scene = nextScene(life, true);
        return scene.kind === 'end' ? router.go(S.EPILOGUE) : router.reset(S.MAIN);
      };
      return { el: h('section', { 'aria-label': 'ここまでの結果' }, body, h('div', { class: 'screen-foot' }, button({ label: 'つづける', onClick: next }))) };
    },
  };
}

export function epilogueScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const life = state.life;
      if (!life || !life.finished) return noLifeScreen(ctx, '人生のおわり');
      const flow = state.temp('flow');
      if (!flow.finished) { flow.record = state.finishLife(); flow.finished = true; }      // 図鑑・自己ベスト・履歴の更新（1 回だけ）
      const r = life.result;
      const lines = [['称号', r.title], ['総合', String(r.overall)], ['プロ入り', r.pro ? 'あり' : 'なし'], ['通常ツアー優勝', r.wins + ' 回'], ['メジャー優勝', r.majors + ' 回']];
      const body = h('div', { class: 'screen-body' }, heading(2, '人生のおわり'), note('お疲れさまでした。この人生の結果です。このあと、結果カードを見られます。'),
        card({ title: 'この人生', children: [h('ul', { class: 'stack' }, lines.map(([k, v]) => h('li', { class: 'body-s' }, h('b', { text: k + '：' }), v)))] }));
      return { el: h('section', { 'aria-label': '人生のおわり' }, body, h('div', { class: 'screen-foot' }, button({ label: '結果カードを見る', onClick: () => router.go(r.pro ? S.CARD_PRO : S.CARD_AM) }))) };
    },
  };
}
