// 効果音（すべて、コードで合成したオリジナル。外部の音源・ライブラリは使わない）。音量は設定（0〜100）。0 なら鳴らさない。
// 実際の再生は WebAudio。テストでは OfflineAudioContext で同じ処理を描き出して、無音でない・割れない・長さが範囲内を確かめる。
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);        // MIDI 番号 → 周波数

function env(g, t, a, d, peak, end = 0.0001) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function tone(c, out, t, type, f0, f1, dur, peak, attack = 0.005) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, attack, dur, peak);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + attack + dur + 0.05);
}
function noise(c, out, t, dur, peak, freq, kind = 'highpass') {
  const n = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 0xffffffff) * 2 - 1; }
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = kind; f.frequency.value = freq;
  env(g, t, 0.002, dur, peak);
  src.connect(f).connect(g).connect(out);
  src.start(t); src.stop(t + dur + 0.05);
}

// 効果音の定義：(c, out, t) → 長さ（秒）
export const EFFECTS = {
  tap: (c, o, t) => { tone(c, o, t, 'sine', 880, 660, 0.06, 0.5); return 0.12; },
  tee: (c, o, t) => { noise(c, o, t, 0.05, 0.5, 1800); tone(c, o, t, 'sine', 240, 90, 0.09, 0.7); return 0.2; },
  shot0: (c, o, t) => { tone(c, o, t, 'triangle', 150, 70, 0.14, 0.5); return 0.25; },
  shot1: (c, o, t) => { tone(c, o, t, 'triangle', NOTE(57), NOTE(55), 0.14, 0.4); return 0.25; },
  shot2: (c, o, t) => { tone(c, o, t, 'sine', NOTE(64), NOTE(64), 0.16, 0.45); return 0.28; },
  shot3: (c, o, t) => { tone(c, o, t, 'sine', NOTE(67), NOTE(67), 0.2, 0.45); tone(c, o, t + 0.04, 'sine', NOTE(72), NOTE(72), 0.18, 0.3); return 0.34; },
  shot4: (c, o, t) => { [72, 76].forEach((n, i) => tone(c, o, t + i * 0.06, 'triangle', NOTE(n), NOTE(n), 0.2, 0.45)); return 0.4; },
  shot5: (c, o, t) => { [72, 76, 79, 84].forEach((n, i) => tone(c, o, t + i * 0.07, 'triangle', NOTE(n), NOTE(n), 0.22, 0.45)); return 0.6; },
  shot6: (c, o, t) => { tone(c, o, t, 'sawtooth', 220, 1760, 0.5, 0.18); [84, 88, 91].forEach((n) => tone(c, o, t + 0.5, 'sine', NOTE(n), NOTE(n), 0.6, 0.35)); return 1.2; },
  chip: (c, o, t) => { [72, 76, 79, 84].forEach((n, i) => tone(c, o, t + i * 0.08, 'triangle', NOTE(n), NOTE(n), 0.3, 0.5)); noise(c, o, t + 0.5, 0.08, 0.15, 6000); return 0.95; },
  miracle: (c, o, t) => { tone(c, o, t, 'sawtooth', 200, 2400, 1.2, 0.2); [72, 76, 79, 84, 88].forEach((n, i) => tone(c, o, t + 1.2 + i * 0.1, 'sine', NOTE(n), NOTE(n), 1.0, 0.35)); return 2.9; },
  ace: (c, o, t) => { [67, 72, 76, 79].forEach((n, i) => { tone(c, o, t + i * 0.12, 'square', NOTE(n), NOTE(n), 0.35, 0.22); }); [79, 84, 88].forEach((n) => tone(c, o, t + 0.6, 'triangle', NOTE(n), NOTE(n), 1.4, 0.35)); noise(c, o, t + 0.6, 0.3, 0.12, 7000); return 2.3; },
  zone: (c, o, t) => { [440, 443, 660].forEach((f) => tone(c, o, t, 'sine', f, f, 1.2, 0.2, 0.4)); return 1.7; },
  confirm: (c, o, t) => { [64, 71].forEach((n, i) => tone(c, o, t + i * 0.09, 'sine', NOTE(n), NOTE(n), 0.2, 0.45)); return 0.4; },
  card: (c, o, t) => { [60, 67, 72].forEach((n, i) => tone(c, o, t + i * 0.12, 'triangle', NOTE(n), NOTE(n), 0.5, 0.4)); return 0.9; },
};

// 演出用の効果音（v3 で追加。同じく、コードで合成したオリジナル）。成長・期待感・ランク別のファンファーレ。既存の EFFECTS とは別に持つ（既存の 15 種は変えない）
const chord = (c, o, t, ns, type, dur, peak, spread = 0) => ns.forEach((n, i) => tone(c, o, t + i * spread, type, NOTE(n), NOTE(n), dur, peak));
export const FX_EFFECTS = {
  tick: (c, o, t) => { tone(c, o, t, 'triangle', 1200, 1400, 0.03, 0.25); return 0.08; },
  gS: (c, o, t) => { tone(c, o, t, 'sine', NOTE(67), NOTE(67), 0.18, 0.4); return 0.3; },
  gM: (c, o, t) => { chord(c, o, t, [67, 72], 'triangle', 0.22, 0.42, 0.06); return 0.4; },
  gL: (c, o, t) => { chord(c, o, t, [72, 76, 79], 'triangle', 0.26, 0.42, 0.06); noise(c, o, t + 0.18, 0.08, 0.15, 6000); return 0.55; },
  gX: (c, o, t) => { chord(c, o, t, [72, 76, 79, 84], 'triangle', 0.32, 0.45, 0.07); chord(c, o, t + 0.3, [88, 91], 'sine', 0.6, 0.3, 0.08); noise(c, o, t + 0.3, 0.2, 0.2, 7000); return 1.0; },
  riser: (c, o, t) => { tone(c, o, t, 'sawtooth', 180, 1500, 0.9, 0.16); noise(c, o, t, 0.9, 0.08, 2500); return 1.0; },
  reel: (c, o, t) => { noise(c, o, t, 0.04, 0.5, 2200); tone(c, o, t, 'square', 220, 110, 0.07, 0.3); return 0.15; },
  reach: (c, o, t) => { tone(c, o, t, 'sine', 90, 80, 0.2, 0.7); tone(c, o, t + 0.35, 'sine', 90, 80, 0.2, 0.7); tone(c, o, t + 0.1, 'triangle', NOTE(84), NOTE(84), 0.7, 0.2); return 0.9; },
  fD: (c, o, t) => { tone(c, o, t, 'sine', NOTE(60), NOTE(60), 0.5, 0.35); return 0.6; },
  fC: (c, o, t) => { chord(c, o, t, [60, 67], 'sine', 0.5, 0.4, 0.12); return 0.75; },
  fB: (c, o, t) => { chord(c, o, t, [60, 64, 67, 72], 'triangle', 0.7, 0.4, 0.08); return 1.0; },
  fA: (c, o, t) => { chord(c, o, t, [67, 72, 76, 79, 84], 'triangle', 0.4, 0.42, 0.09); chord(c, o, t + 0.5, [72, 76, 79, 84], 'sawtooth', 1.1, 0.12); noise(c, o, t + 0.5, 0.3, 0.2, 7000); return 1.7; },
  fS: (c, o, t) => { chord(c, o, t, [60, 64, 67, 72, 76, 79], 'triangle', 0.34, 0.45, 0.08); chord(c, o, t + 0.55, [72, 76, 79, 84, 88, 91], 'triangle', 0.5, 0.45, 0.07); chord(c, o, t + 1.15, [76, 79, 84, 88, 91, 96], 'sine', 1.6, 0.4, 0.06); chord(c, o, t + 1.1, [72, 79, 84], 'sawtooth', 1.8, 0.12); noise(c, o, t + 1.15, 0.5, 0.25, 6500); return 3.0; },
};
const ALL_EFFECTS = { ...EFFECTS, ...FX_EFFECTS };

export class Sound {
  constructor({ getVolume = () => 70, AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
    this.getVolume = getVolume; this.AudioCtx = AudioCtx; this.ctx = null; this.master = null; this.log = [];
  }
  // ユーザーの操作の中で呼ぶ（ブラウザの規則で、操作の前は鳴らせない）
  unlock() {
    if (!this.AudioCtx) return false;
    if (!this.ctx) { try { this.ctx = new this.AudioCtx(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); } catch { return false; } }
    if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
    return true;
  }
  get volume() { return Math.max(0, Math.min(100, this.getVolume())) / 100; }
  play(name, delay = 0) {
    this.log.push(name);
    const fx = ALL_EFFECTS[name];
    const v = this.volume;
    if (!fx || v <= 0 || !this.ctx) return 0;
    this.master.gain.value = v * 0.5;
    return fx(this.ctx, this.master, this.ctx.currentTime + delay);
  }
}

// テスト・確認用：効果音を OfflineAudioContext で描き出す（サンプルの配列を返す）
export async function renderEffect(name, sampleRate = 22050) {
  const probe = new OfflineAudioContext(1, sampleRate, sampleRate);
  const len = ALL_EFFECTS[name](probe, probe.createGain(), 0);
  const oc = new OfflineAudioContext(1, Math.ceil((len + 0.3) * sampleRate), sampleRate);
  const m = oc.createGain();
  m.gain.value = 0.5;
  m.connect(oc.destination);
  const dur = ALL_EFFECTS[name](oc, m, 0);
  const buf = await oc.startRendering();
  return { samples: buf.getChannelData(0), duration: dur, sampleRate };
}
