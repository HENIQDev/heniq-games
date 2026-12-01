// β 版の表示用の情報。問い合わせ先は catalog/site.json の support_email（HENIQ GAMES の公開の連絡先）と同じ（テストで一致を確認）。
export const VERSION = '0.1.0-beta.1';
export const SUPPORT_EMAIL = 'heniq.support@gmail.com';
export const TITLES_TOTAL = 48;
export function mailto() {
  const subject = 'Golf Life Slot β版 ' + VERSION + '：ご意見・不具合の報告';
  const body = '【どんなことが起きましたか】\n\n【どの画面ですか】\n\n【お使いの端末・ブラウザ（例：iPhone Safari）】\n\n';
  return 'mailto:' + SUPPORT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}
