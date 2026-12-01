// 端末での名前の事前確認（禁止語リスト v0.2.0）。design_v3/ranking/ranking_name.py（基準実装）と同じ判定の JS 版。リストは name_rules/ の TSV（変更なしの複製。SHA-256 をテストで確認）。
// ここでの判定は補助：最終判定はサーバー（未接続のあいだは登録できない）。どの禁止語に当たったかは、本人には出さない（カテゴリの文言だけ）。
export const NAME_MIN = 2, NAME_MAX = 12;
export const CATEGORY_CODE = { IMPERSONATION: 'NAME_IMPERSONATION', PERSONAL_INFO: 'NAME_PERSONAL_INFO', DISCRIMINATION: 'NAME_DISCRIMINATION', INAPPROPRIATE: 'NAME_INAPPROPRIATE', OTHER: 'NAME_OTHER' };
const CATEGORY_ORDER = ['IMPERSONATION', 'PERSONAL_INFO', 'DISCRIMINATION', 'INAPPROPRIATE', 'OTHER'];
export const MESSAGES = Object.freeze({
  NAME_TOO_SHORT: '名前は 2 文字以上にしてください。',
  NAME_TOO_LONG: '名前は 12 文字までです。',
  NAME_BAD_CHAR: '使えない文字が含まれています。ひらがな・カタカナ・漢字・英数字と、ー ・ _ - 、間の半角スペース 1 つが使えます。',
  NAME_PERSONAL_INFO: '電話番号・メールアドレス・URL・連絡先のような表現は使えません。本名や連絡先は入れないでください。',
  NAME_IMPERSONATION: '運営や公式と間違えやすい名前は使えません。',
  NAME_DISCRIMINATION: '人を傷つけるおそれのある言葉が含まれています。別の名前にしてください。',
  NAME_INAPPROPRIATE: '公開の名前にふさわしくない言葉が含まれています。別の名前にしてください。',
  NAME_OTHER: 'ランキングの名前として使えない言葉が含まれています。別の名前にしてください。',
});
const ALLOWED = /^[ぁ-ゖァ-ヺー・゛゜一-鿿々〆ヶA-Za-z0-9_\- ]+$/;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const SEP = /[ \-_・]/g;
const isAscii = (s) => /^[\x00-\x7F]*$/.test(s);
const cpLen = (s) => [...s].length;

export function normalize(name) {
  return (name || '').normalize('NFKC').trim().replace(/ {2,}/g, ' ');
}
function base(s) {
  return [...s.normalize('NFKC').toLowerCase()].map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c)).join('');
}
const collapse = (s) => s.replace(/(.)\1+/gu, '$1');
const leet = (s) => [...s].map((c) => (c in LEET ? LEET[c] : c)).join('');
export const foldJp = (s) => collapse(base(s).replace(SEP, '').replace(/[0-9]/g, ''));
export const foldEn = (s) => collapse(leet(base(s).replace(SEP, '')));
export const foldEnNd = (s) => collapse(base(s).replace(SEP, '').replace(/[0-9]/g, ''));
const foldFor = (term) => (isAscii(term) ? foldEn(term) : foldJp(term));

function tsv(text) {
  return text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.split('\t'));
}

export function parseRules(blockText, allowText, patText, metaText) {
  const rows = tsv(blockText), head = rows[0];
  const block = rows.slice(1).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
  const ar = tsv(allowText), ah = ar[0];
  const allow = ar.slice(1).map((r) => Object.fromEntries(ah.map((k, i) => [k, r[i]])));
  const patterns = tsv(patText).map((r) => [r[0], new RegExp(r[1]), r[2]]);
  const allowSub = allow.filter((a) => a.mode === 'sub' && a.status === 'active').map((a) => [foldFor(a.term), a]).sort((x, y) => y[0].length - x[0].length);
  const allowExact = new Set(allow.filter((a) => a.mode === 'exact' && a.status === 'active').map((a) => base(a.term)));
  return { block, allow, patterns, allowSub, allowExact, meta: metaText ? JSON.parse(metaText) : {} };
}

export async function loadNameRules(fetchFn = globalThis.fetch.bind(globalThis), baseUrl = new URL('./name_rules/', import.meta.url)) {
  const get = async (f) => { const r = await fetchFn(new URL(f, baseUrl)); if (!r.ok) throw new Error('禁止語リストを読み込めません：' + f); return r.text(); };
  const [b, a, p, m] = await Promise.all([get('blocklist.tsv'), get('allowlist.tsv'), get('personal_info_patterns.tsv'), get('meta.json')]);
  return parseRules(b, a, p, m);
}

function hit(entry, n, rules) {
  const { term, mode } = entry;
  const asciiTerm = isAscii(term), ft = foldFor(term);
  if (mode === 'word') {
    for (const t of base(n).split(/[ \-_・]+/).filter((x) => x)) {
      const t2 = t.replace(/^[0-9]+|[0-9]+$/g, '');
      if ((foldEn(t2) === ft || foldEnNd(t2) === ft) && !rules.allowExact.has(t2)) return true;
    }
    return foldEn(n) === ft || foldEnNd(n) === ft;
  }
  if (mode === 'exact') {
    const stripped = base(n).replace(/^[ 0-9\-_・]+|[ 0-9\-_・]+$/g, '');
    if (asciiTerm) return foldEn(stripped) === ft || foldEnNd(stripped) === ft || foldEn(base(n)) === ft;
    return foldJp(stripped) === ft;
  }
  let fs = asciiTerm ? [foldEn(n), foldEnNd(n)] : [foldJp(n)];
  for (const [a] of rules.allowSub) if (a && isAscii(a) === asciiTerm) fs = fs.map((f) => f.split(a).join('\x00'));
  return fs.some((f) => f.includes(ft));
}

// 内部の確認用：当たった禁止語の id とカテゴリ（本人には見せない）
export function explain(name, rules) {
  const n = normalize(name);
  if (rules.allowExact.has(base(n))) return [];
  return rules.block.filter((e) => e.status === 'active' && hit(e, n, rules)).map((e) => [e.id, e.category]);
}

// → { ok, code, norm }。ok のとき code='OK'
export function validateName(name, rules) {
  const n = normalize(name);
  if (cpLen(n) < NAME_MIN) return { ok: false, code: 'NAME_TOO_SHORT', norm: n };
  const low = n.toLowerCase();
  if (rules.patterns.some(([, p]) => p.test(low))) return { ok: false, code: 'NAME_PERSONAL_INFO', norm: n };
  if (cpLen(n) > NAME_MAX) return { ok: false, code: 'NAME_TOO_LONG', norm: n };
  if (!ALLOWED.test(n)) return { ok: false, code: 'NAME_BAD_CHAR', norm: n };
  if ([...n].filter((c) => /[\p{L}\p{N}]/u.test(c) || (c >= 'ぁ' && c <= '鿿')).length < 2) return { ok: false, code: 'NAME_TOO_SHORT', norm: n };
  const cats = new Set(explain(n, rules).map(([, c]) => c));
  for (const c of CATEGORY_ORDER) if (cats.has(c)) return { ok: false, code: CATEGORY_CODE[c], norm: n };
  return { ok: true, code: 'OK', norm: n };
}
