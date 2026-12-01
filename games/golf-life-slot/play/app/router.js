// 画面遷移基盤。画面 ID で遷移し、不正な遷移・二重タップ・モーダル表示中の遷移を拒否する。履歴は自前の積み（stack）で管理する。
import { isReducedMotion } from '../ui/motion.js';

export const REJECT = Object.freeze({ UNKNOWN: 'UNKNOWN', SAME: 'SAME', FORBIDDEN: 'FORBIDDEN', BUSY: 'BUSY', MODAL: 'MODAL', NO_BACK: 'NO_BACK', EMPTY: 'EMPTY' });

export class Router {
  // screens: { id: { create(ctx) → { el, enter?(params), leave?() } } }。graph／always／noBack は screens.js
  constructor({ host, screens, graph, always = [], noBack = [], isBlocked = () => false, onChange = () => {}, transitionMs = 240, useHistory = false }) {
    Object.assign(this, { host, screens, graph, always, noBack, isBlocked, onChange, transitionMs, useHistory });
    this.stack = [];            // [{id, params}]
    this.busy = false;
    this.cur = null;            // 現在の画面 { id, params, el, inst }
    this.log = [];              // 拒否の記録（テスト・開発用）。直近 50 件
    if (useHistory) {
      this._pop = () => { this.back().then((r) => { if (!r.ok) history.pushState({ gls: this.stack.length }, ''); }); };
      window.addEventListener('popstate', this._pop);
    }
  }

  get currentId() { return this.cur ? this.cur.id : null; }
  get depth() { return this.stack.length; }
  get canBack() { return this.stack.length > 1 && !this.noBack.includes(this.currentId); }

  _reject(code, id) {
    this.log.push({ code, id, from: this.currentId });
    if (this.log.length > 50) this.log.shift();
    return { ok: false, code };
  }

  _allowed(id) {
    if (this.always.includes(id)) return true;
    const to = this.graph[this.currentId];
    return !!to && to.includes(id);
  }

  async start(id, params = {}) {
    if (!this.screens[id]) return this._reject(REJECT.UNKNOWN, id);
    this.stack = [{ id, params }];
    await this._show(id, params, 'none');
    if (this.useHistory) history.replaceState({ gls: 1 }, '');
    return { ok: true };
  }

  // 進む。拒否の理由を code で返す（画面は変わらない）
  async go(id, params = {}) {
    if (!this.screens[id]) return this._reject(REJECT.UNKNOWN, id);
    if (this.busy) return this._reject(REJECT.BUSY, id);
    if (this.isBlocked()) return this._reject(REJECT.MODAL, id);
    if (id === this.currentId) return this._reject(REJECT.SAME, id);
    if (!this._allowed(id)) return this._reject(REJECT.FORBIDDEN, id);
    this.stack.push({ id, params });
    if (this.useHistory) history.pushState({ gls: this.stack.length }, '');
    try { await this._show(id, params, 'forward'); } catch (e) { this.stack.pop(); throw e; }
    return { ok: true };
  }

  // 戻る（履歴の 1 つ前）。戻れない画面・履歴が無いときは拒否
  async back() {
    if (this.busy) return this._reject(REJECT.BUSY, null);
    if (this.isBlocked()) return this._reject(REJECT.MODAL, null);
    if (this.stack.length < 2) return this._reject(REJECT.EMPTY, null);
    if (this.noBack.includes(this.currentId)) return this._reject(REJECT.NO_BACK, this.currentId);
    const popped = this.stack.pop();
    const t = this.stack[this.stack.length - 1];
    try { await this._show(t.id, t.params, 'back'); } catch (e) { this.stack.push(popped); throw e; }
    return { ok: true };
  }

  // 履歴を作らずに置き換える（例：抽選のあとの成長画面）
  async replace(id, params = {}) {
    if (!this.screens[id]) return this._reject(REJECT.UNKNOWN, id);
    if (this.busy) return this._reject(REJECT.BUSY, id);
    if (this.isBlocked()) return this._reject(REJECT.MODAL, id);
    if (id === this.currentId) return this._reject(REJECT.SAME, id);
    if (!this._allowed(id)) return this._reject(REJECT.FORBIDDEN, id);
    this.stack[this.stack.length - 1] = { id, params };
    await this._show(id, params, 'forward');
    return { ok: true };
  }

  // 履歴を捨てて、その画面から始め直す（新しい人生・タイトルへ戻るなど）
  async reset(id, params = {}) {
    if (!this.screens[id]) return this._reject(REJECT.UNKNOWN, id);
    if (this.busy) return this._reject(REJECT.BUSY, id);
    if (this.isBlocked()) return this._reject(REJECT.MODAL, id);
    this.stack = [{ id, params }];
    await this._show(id, params, 'forward');
    return { ok: true };
  }

  async _show(id, params, dir) {
    this.busy = true;
    try {
      const inst = this.screens[id].create({ params, router: this, canBack: this.stack.length > 1 && !this.noBack.includes(id) });
      const el = inst.el;
      el.classList.add('screen');
      el.dataset.screen = id;
      el.setAttribute('tabindex', '-1');
      const old = this.cur;
      const animate = dir !== 'none' && old && !isReducedMotion();
      if (animate) el.classList.add('is-enter');
      this.host.append(el);
      this.cur = { id, params, el, inst };
      if (inst.enter) inst.enter(params);
      if (old) { old.el.setAttribute('inert', ''); if (animate) old.el.classList.add('is-leave'); }
      if (animate) {
        void el.offsetWidth;                         // 次の描画で is-enter を外して動かす
        el.classList.remove('is-enter');
        await new Promise((r) => setTimeout(r, this.transitionMs + 40));
      }
      if (old) { if (old.inst.leave) old.inst.leave(); old.el.remove(); }
      el.focus({ preventScroll: true });
      this.onChange(this.cur, old);
    } finally {
      this.busy = false;
    }
  }

  destroy() { if (this._pop) window.removeEventListener('popstate', this._pop); }
}
