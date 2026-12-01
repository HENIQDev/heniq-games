// モーダル・確認ダイアログ・通知。モーダルの表示中は、背面を inert にして操作できなくし、フォーカスを閉じ込める（Tab の循環・Escape・閉じたら元の位置へ）。
import { h, icon, uid } from './dom.js';
import { button } from './components.js';

export class Overlay {
  // overlayEl：モーダルを置く層／toastEl：通知を置く層／inertEls：モーダル表示中に操作を止める要素
  constructor({ overlayEl, toastEl, inertEls = [] }) {
    this.overlayEl = overlayEl; this.toastEl = toastEl; this.inertEls = inertEls;
    this.stack = [];
    this.toasts = [];
    this._onKey = (ev) => this._key(ev);
    document.addEventListener('keydown', this._onKey, true);
  }

  get isModalOpen() { return this.stack.length > 0; }

  destroy() { document.removeEventListener('keydown', this._onKey, true); }

  _sync() {
    const open = this.isModalOpen;
    for (const el of this.inertEls) { if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }
    this.stack.forEach((m, i) => { m.scrim.hidden = i !== this.stack.length - 1; });
  }

  // モーダルを開く。{title, body(要素 or 文字), actions:[{label, kind, value}], dismissible} → 閉じたときの値の Promise
  modal({ title, body, actions = [], dismissible = true, role = 'dialog' } = {}) {
    return new Promise((resolve) => {
      const id = uid('dlg');
      const content = h('div', { class: 'dialog', role, 'aria-modal': 'true', 'aria-labelledby': id + '-t', tabindex: '-1' },
        h('h2', { class: 'h2', id: id + '-t', text: title || '' }),
        body ? (typeof body === 'string' ? h('p', { class: 'body-s', text: body }) : body) : null);
      const entry = { scrim: h('div', { class: 'scrim' }, content), content, dismissible, resolve, opener: document.activeElement, done: false };
      const close = (value) => {
        if (entry.done) return;
        entry.done = true;
        this.stack = this.stack.filter((m) => m !== entry);
        entry.scrim.remove();
        this._sync();
        const back = entry.opener && entry.opener.isConnected ? entry.opener : null;
        if (back && !back.closest('[inert]')) back.focus();
        resolve(value);
      };
      entry.close = close;
      if (actions.length) {
        const bar = h('div', { class: 'dialog-actions' + (actions.length === 2 ? ' row' : '') });
        for (const a of actions) bar.append(button({ label: a.label, kind: a.kind || 'tee', onClick: () => close(a.value), lockMs: 0 }));
        content.append(bar);
      }
      if (dismissible) entry.scrim.addEventListener('click', (ev) => { if (ev.target === entry.scrim) close(undefined); });
      this.stack.push(entry);
      this.overlayEl.append(entry.scrim);
      this._sync();
      const first = content.querySelector('button') || content;
      first.focus();
    });
  }

  // 確認ダイアログ：はい／いいえ → Promise<boolean>。誤操作を避けるため、既定のフォーカスは「やめる」側
  async confirm({ title, message, okLabel = 'OK', cancelLabel = 'やめる' } = {}) {
    const r = await this.modal({ title, body: message, role: 'alertdialog', dismissible: true,
      actions: [{ label: cancelLabel, kind: 'ghost', value: false }, { label: okLabel, kind: 'tee', value: true }] });
    return r === true;
  }

  closeAll() { for (const m of [...this.stack].reverse()) m.close(undefined); }

  _key(ev) {
    const top = this.stack[this.stack.length - 1];
    if (!top) return;
    if (ev.key === 'Escape') { if (top.dismissible) { ev.preventDefault(); top.close(undefined); } return; }
    if (ev.key !== 'Tab') return;
    const f = Array.from(top.content.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((e) => !e.disabled);
    if (!f.length) { ev.preventDefault(); top.content.focus(); return; }
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (ev.shiftKey && (a === first || a === top.content)) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && a === last) { ev.preventDefault(); first.focus(); }
    else if (!top.content.contains(a)) { ev.preventDefault(); first.focus(); }
  }

  // 通知（短いお知らせ）。同時に 3 件まで（古いものから消える）。tone 'error' で赤。ms 後に消える
  toast({ text, sub, tone = '', ms = 3500, iconId = 'ck' } = {}) {
    const el = h('div', { class: 'toast' + (tone === 'error' ? ' is-error' : ''), role: tone === 'error' ? 'alert' : 'status' }, icon(iconId), h('div', {}, text, sub ? h('small', { text: sub }) : null));
    this.toasts.push(el);
    this.toastEl.append(el);
    while (this.toasts.length > 3) this.toasts.shift().remove();
    const t = setTimeout(() => { el.remove(); this.toasts = this.toasts.filter((x) => x !== el); }, ms);
    el._timer = t;
    return () => { clearTimeout(t); el.remove(); this.toasts = this.toasts.filter((x) => x !== el); };
  }
}
