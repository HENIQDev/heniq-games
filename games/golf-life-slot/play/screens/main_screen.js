// 画面 1 メイン：人生バー・プロテストの帯・コース真上図・順位札・クラブ 6 本・ティーアップ。
import { h, icon } from '../ui/dom.js';
import { button, errorBox, heading } from '../ui/components.js';
import { holeNumber, proBanner, rankInfo } from '../data/display.js';
import { holeInfo } from '../data/course_gen.js';
import { S } from '../app/screens.js';
import { clubBag, courseMain, currentSk, lifeHeader, proBar, rankPlate } from './parts.js';
import { SCENE_LABEL, proceed, sceneNow } from './nav.js';

export function noLifeScreen(ctx, label) {
  const { router } = ctx;
  return { el: h('section', { 'aria-label': label }, h('div', { class: 'screen-body' }, heading(2, label), errorBox({ title: '人生が始まっていません', body: 'タイトルから始めてください。' })),
    h('div', { class: 'screen-foot' }, button({ label: 'タイトルへ', kind: 'ghost', onClick: () => router.reset(S.TITLE) }))) };
}

export function mainScreen(ctx) {
  return {
    create({ router }) {
      const { state } = ctx;
      const life = state.life;
      if (!life) return noLifeScreen(ctx, 'メイン画面');
      const scene = sceneNow(state);
      const holeNo = holeNumber(life.view, life.pos);
      const info = holeInfo(life.seed, holeNo);
      const sk = currentSk(life);
      const total = sk.reduce((a, b) => a + b, 0);
      const body = h('div', { class: 'screen-body' }, lifeHeader(life));
      const banner = proBanner(life.view, life.pos);
      if (banner) body.append(proBar(banner, () => router.go(S.PROTEST, { auto: false })));
      const course = courseMain(info, holeNo);
      body.append(course, rankPlate(rankInfo(life.view, life.pos)), clubBag(sk, total));
      const tee = button({ label: SCENE_LABEL[scene.kind], icon: scene.kind === 'spin' ? 'tb' : undefined, hint: scene.kind === 'spin' ? 'ボールを後ろへ引いて離しても打てます' : undefined, onClick: () => proceed(ctx, S.MAIN) });
      const teeBtn = tee.querySelector ? (tee.tagName === 'BUTTON' ? tee : tee.querySelector('button')) : tee;
      // ボールを後ろ（下）へ引いて離すと打てる（ボタンと同じ処理）
      if (scene.kind === 'spin') {
        let y0 = null;
        course.addEventListener('pointerdown', (ev) => { y0 = ev.clientY; });
        const up = (ev) => { if (y0 !== null && ev.clientY - y0 >= 36) teeBtn.click(); y0 = null; };
        course.addEventListener('pointerup', up);
        course.addEventListener('pointercancel', () => { y0 = null; });
      }
      return { el: h('section', { 'aria-label': 'メイン画面' }, body, h('div', { class: 'screen-foot' }, tee)) };
    },
  };
}
