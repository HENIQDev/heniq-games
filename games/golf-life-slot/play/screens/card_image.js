// 結果カードの画像（端末内の Canvas で描く。サーバーへは送らない）。保存はダウンロード、共有は Web Share API（使えないときは保存）。
import { ABILITIES } from '../data/display.js';

const W = 780, H = 1200;
const SERIF = '"Hiragino Mincho ProN","Yu Mincho",serif', SANS = 'system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif';

export function radarPoints(sk, cx = 390, cy = 560, r = 190) {
  return sk.map((v, i) => { const a = (-90 + 60 * i) * Math.PI / 180; return [cx + Math.cos(a) * r * v / 100, cy + Math.sin(a) * r * v / 100]; });
}

export function drawCard(canvas, c, lines) {
  const g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  const frame = g.createLinearGradient(0, 0, W, H);
  (c.frame === 'gold' ? ['#F2C14E', '#FFF3C4', '#C99A2E', '#F7D77A', '#8A6416'] : ['#ff5f6d', '#ffc371', '#f2ec6b', '#6be585', '#5bc8f5', '#9b7bff']).forEach((col, i, a) => frame.addColorStop(i / (a.length - 1), col));
  g.fillStyle = frame; g.fillRect(0, 0, W, H);
  g.fillStyle = '#FBF7EC'; roundRect(g, 24, 24, W - 48, H - 48, 36); g.fill();
  g.fillStyle = '#12294A'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = '700 30px ' + SERIF; roundRect(g, 56, 56, 190, 52, 26); g.fill(); g.fillStyle = '#F2C14E'; g.fillText('No. ' + String(c.no).padStart(4, '0'), 78, 92);
  g.fillStyle = '#7A5C14'; g.textAlign = 'right'; g.font = '600 26px ' + SANS; g.fillText('称号の希少度 ' + '★'.repeat(c.rarity) + '☆'.repeat(5 - c.rarity), W - 56, 92);
  g.textAlign = 'center'; g.fillStyle = '#5B6B80'; g.font = '600 24px ' + SANS; g.fillText('最終結果カード', W / 2, 190);
  g.fillStyle = '#12294A'; g.font = '700 76px ' + SERIF; g.fillText(c.title, W / 2, 275, W - 120);
  g.fillStyle = '#5B6B80'; g.font = '400 28px ' + SANS; g.fillText('引退 ' + c.retire + '歳', W / 2, 322);
  g.fillStyle = '#12294A'; g.font = '700 28px ' + SANS; g.fillText('才能の芽 ' + '★'.repeat(c.talent) + '☆'.repeat(5 - c.talent), W / 2, 380);
  const pts = radarPoints(c.sk);
  g.strokeStyle = '#C9B98C'; g.lineWidth = 2;
  [0.25, 0.5, 0.75, 1].forEach((k) => { g.beginPath(); radarPoints(c.sk.map(() => 100 * k)).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); });
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = 'rgba(242,193,78,.55)'; g.fill(); g.strokeStyle = '#12294A'; g.lineWidth = 5; g.stroke();
  ABILITIES.forEach((a, i) => { const [x, y] = radarPoints([118, 118, 118, 118, 118, 118])[i]; g.fillStyle = '#5B6B80'; g.font = '600 24px ' + SANS; g.fillText(a.name, x, y - 6); g.fillStyle = '#12294A'; g.font = '700 30px ' + SANS; g.fillText(String(c.sk[i]), x, y + 28); });
  g.fillStyle = '#5B6B80'; g.font = '600 26px ' + SANS; g.fillText('総合', W / 2, 800);
  g.fillStyle = '#12294A'; g.font = '700 72px ' + SERIF; g.fillText(String(c.overall), W / 2, 870);
  g.textAlign = 'left'; g.font = '600 26px ' + SANS;
  lines.slice(0, 6).forEach(([k, v], i) => { const x = i % 2 ? 410 : 70, y = 930 + Math.floor(i / 2) * 64; g.fillStyle = '#5B6B80'; g.font = '600 22px ' + SANS; g.fillText(k, x, y); g.fillStyle = '#12294A'; g.font = '700 28px ' + SANS; g.fillText(v, x, y + 30, 300); });
  g.textAlign = 'center'; g.fillStyle = '#12294A'; g.font = '700 30px ' + SANS; g.fillText(c.rate, W / 2, 1140, W - 110);
  return canvas;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function cardBlob(c, lines) {
  const canvas = document.createElement('canvas');
  drawCard(canvas, c, lines);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('画像を作れませんでした'))), 'image/png'));
}

export async function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function shareBlob(blob, name, text) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; }
  await saveBlob(blob, name);
  return 'saved';
}
