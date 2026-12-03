import * as DM from '../engine_v2/detmath.js';
// ゴルフ人生スロット 人生エンジン v3（v2 の規則に、バランス改善を加えたもの。v2 は原本のまま別に残す）。画面・演出・音は含まない。
// v2 からの変更：①才能の差の圧縮・成長の底上げ・加齢の下り坂（params.js）②怪我・スランプからの挽回と、同い年の下位への追い風（doSpin）③分かれ道の型（ばらつき spr・時間軸 tp）④高校のレギュラーを実力で決める。
// 同じ（シード・分かれ道の指定・較正表）なら、同じ人生になる（試算コード analysis/reference/sim_v3_reference.py と同値）。
//   simulateLife(seed, forced, cal) → 人生の結果（L）。forced＝{A..F: 0|1} で分かれ道を指定（無ければ乱数で決まる）。
//   結果の項目名は試算コードと同じ（snake_case）。UI が使う「人生の記録」は L.log（年・回転・大会・受験・シーズン）。
import { randomArray } from '../engine_v2/rng.js';
import { phi, gauss, pyRound, bisectLeft, sum } from '../engine_v2/mathx.js';
import { fame, title, gradeOf } from './title.js';

const JUNIOR_AGES = [8, 10, 11, 12];       // 表示用の年齢ラベル（抽選には使わない）

// 係数（params）を渡して、エンジンを作る。v3 と v4 は同じ規則で、係数と分かれ道の表だけが違う（v3 の結果は、この形に直しても 1 ビットも変わらない：analysis/balance/v3_snapshot.mjs で確認）。
export function makeEngine(P) {
const { AB, W_P, TIER_W, TIER_BETA, TIER_RNG, SETTING_P, SETTING_X, PRM, OFF, NU, CSTR, FORK, FORK_KEYS, SPREAD_SHAPE, PRO_BLOCKS, AMATEUR_BLOCKS, STAGE_WEIGHT, RESULT_POINTS, RESULT_EXP } = P;
const FORK_N = P.FORK_N || {};                  // 分かれ道ごとの選択肢の数（既定 2）
const nOpt = (k) => FORK_N[k] || 2;
const BAL_MID = P.BAL_MID === undefined ? 0.7 : P.BAL_MID, BAL_HALF = P.BAL_HALF || 0.35, BAL_MIN = P.BAL_MIN === undefined ? -1 : P.BAL_MIN;
function Pof(sk) { let s = 0; for (let i = 0; i < 6; i++) s += W_P[i] * sk[i]; return s; }

function simulateLife(seed, forced = {}, cal = {}) {
  forced = forced || {};
  cal = cal || {};
  for (const k of FORK_KEYS) {
    if (k in forced && !(Number.isInteger(forced[k]) && forced[k] >= 0 && forced[k] < nOpt(k))) throw new RangeError('forced.' + k + ' は 0〜' + (nOpt(k) - 1) + '：' + forced[k]);
  }
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('seed は 0 以上の安全な整数：' + seed);
  const U = randomArray(seed, NU);
  const thr = cal.thr === undefined ? 1e9 : cal.thr;
  const L = { seed, tiers: [0, 0, 0, 0, 0, 0, 0], spins: 0, zone: 0, slump: 0, inj: 0, events: [], nice: 0, pin: 0, comeback: 0 };
  const log = [];

  let setting = 0, acc = 0.0;
  const t = U[0] * 100;                                   // sum(SETTING_P)
  for (let i = 0; i < SETTING_P.length; i++) { acc += SETTING_P[i]; if (t <= acc) { setting = i; break; } }
  L.setting = setting + 1;
  const sk = [];
  for (let i = 0; i < 6; i++) sk.push(3 + Math.trunc(U[1 + i] * 12));
  const fav = [Math.trunc(U[8] * 6) % 6];
  fav.push((fav[0] + 1 + Math.trunc(U[9] * 5)) % 6);
  const rest = [0, 1, 2, 3, 4, 5].filter((i) => !fav.includes(i));
  const weak = rest[Math.trunc(U[10] * 4)];
  const skMean0 = sum(sk) / 6;
  const balN = Math.max(BAL_MIN, Math.min(1, ((Math.max(...sk) - Math.min(...sk)) / Math.max(1, skMean0) - BAL_MID) / BAL_HALF));   // 最初の能力のばらつき（−1：均整〜＋1：偏り大）
  const pick = {};
  FORK_KEYS.forEach((k, j) => { pick[k] = (k in forced) ? forced[k] : Math.trunc(U[12 + j] * nOpt(k)); });
  L.fork = pick;
  const [A, B, C, D, E, F] = FORK_KEYS.map((k) => FORK[k][pick[k]]);

  let spinI = 0, zone = 0, slump = 0, inj = 0;
  let env = 0.0, exp = 0.0, coach = 0.0, injm = 1.0, burnP = 0.0, vec = [0, 0, 0, 0, 0, 0], zmul = 1.0;
  let sprSum = 0.0, tpSum = 0.0, reb = 0;
  let tsSum = 0.0, abSum = 0.0, fmSum = 0.0, favSum = 0.0, wkSum = 0.0, lateSum = 0.0, amB = 1.0, balSum = 0.0, slm = 1.0;   // v4 の分かれ道：才能との相性・同い年の位置との相性・調子との相性・得意／苦手の強調・アマの実績
  const ext = (o) => { tsSum += o.ts || 0; abSum += o.ab || 0; fmSum += o.fm || 0; favSum += o.fav || 0; wkSum += o.wk || 0; lateSum += o.late || 0; balSum += o.bal || 0; if (o.slm) slm *= o.slm; };                 // 分かれ道の型（ばらつき・時間軸）の合計／挽回の残り
  const SPR_W = 0.6;
  const pctSoFar = () => {                                   // いまの能力の合計が、同い年の中のどの位置か（0〜1）
    const tab = cal.tot_sorted;
    if (!tab || tab.length === 0 || ptotals.length === 0) return 0.5;
    const arr = tab[Math.min(ptotals.length - 1, tab.length - 1)];
    return bisectLeft(arr, sum(sk)) / arr.length;
  };
  const ptotals = [], ach = {}, spinlog = [], peak = [0, 0, 0, 0, 0, 0];

  function doSpin(stageX, piEarly, decay = null, shortMat = 0, age = null) {
    const s = spinI;
    const z0 = zone, sl0 = slump, in0 = inj;
    let hiN = 0; const seq = [], incs = [];
    let x = SETTING_X[setting] + stageX + env + coach + exp;
    const tfrac = (Math.min(spinI, 18) / 18 - 0.5) * 2;     // 人生の前半 −1 → 後半 +1
    x += tpSum * tfrac;                                      // 成長型は後半に強く、前半は苦しい
    if (reb > 0) { x += PRM.rebound_x; reb -= 1; }          // 挽回：怪我・スランプが明けた直後の追い風
    if (ptotals.length > 0) { const pc = pctSoFar(); if (pc < PRM.catchup_below) x += PRM.catchup_x * (PRM.catchup_below - pc) / PRM.catchup_below; }   // 同い年の下位への小さな追い風
    if (tsSum) x += tsSum * ((setting - 2) / 3);                                 // 才能との相性（才能が高いほど、＋の人は伸び、−の人は伸びにくい）
    if (abSum && ptotals.length > 0) x += abSum * (pctSoFar() - 0.5) * 2;       // 同い年の位置との相性（上位ほど、＋の人は伸びる）
    if (balSum) x += balSum * balN;                                              // 能力のばらつきとの相性（偏りが大きい人ほど伸びる：弱点を重点的に補強）
    if (lateSum && decay !== null) x += lateSum;                                  // 後半（加齢の時期）に効く追い風：長く現役を続けられる
    if (fmSum) x += fmSum * ((slump > 0 ? 1 : 0) - (zone > 0 ? 1 : 0));          // 調子との相性（スランプ中に強い／絶好調に強い）
    if (zone > 0) { x += 0.8; zone -= 1; }
    else if (piEarly && U[OFF.zone + s] < PRM.zone_p * zmul) { zone = 2; L.zone += 1; }
    if (slump > 0) { x -= 0.7; slump -= 1; }
    else if (U[OFF.slump + s] < Math.max(0.01, PRM.slump_base - sk[5] / 1800) * slm && zone === 0) { slump = 2; L.slump += 1; }
    if (burnP !== 0 && U[OFF.burn + s] < burnP && slump === 0) { slump = 2; L.slump += 1; sk[5] = Math.max(0, sk[5] - 3); }
    let injflag = inj > 0;
    if (inj === 0 && spinI >= 4 && U[OFF.inj + s] < PRM.inj_p * injm) { inj = 2; L.inj += 1; injflag = true; }
    for (let i = 0; i < 6; i++) {
      let xi = x + (fav.includes(i) ? 0.3 : 0) - (i === weak ? 0.3 : 0) + vec[i];
      if (favSum && fav.includes(i)) xi += favSum;                                // 得意を伸ばす（＋）／ならす（−）
      if (wkSum && i === weak) xi += wkSum;                                       // 苦手を補う（＋）
      if (injflag && (i === 0 || i === 1)) xi -= 0.5;
      const wts = [];
      const sp = SPR_W * sprSum;
      for (let k = 0; k < 7; k++) wts.push(TIER_W[k] * DM.exp(TIER_BETA[k] * xi + sp * SPREAD_SHAPE[k]));
      let r = U[OFF.tier + s * 6 + i] * sum(wts), tier = 6;
      for (let k = 0; k < 7; k++) { r -= wts[k]; if (r <= 0) { tier = k; break; } }
      L.tiers[tier] += 1;
      if (tier >= 4) hiN += 1;
      seq.push(tier);
      const lo = TIER_RNG[tier][0], hi = TIER_RNG[tier][1];
      let d = lo + Math.trunc(U[OFF.d + s * 6 + i] * (hi - lo + 1));
      if (sk[i] > PRM.dim_start) d = pyRound(d * Math.max(0.25, 1 - (sk[i] - PRM.dim_start) / PRM.dim_len));
      if (decay !== null) {
        const lo_ = decay[i][0], hi_ = decay[i][1];
        const dr = hi_ > 0 ? lo_ + Math.trunc(U[OFF.drift + s * 6 + i] * (hi_ - lo_ + 1)) : 0;
        d = Math.trunc(d * shortMat) - dr;                // 加齢：成長を減らし、能力ごとの衰えを引く
      }
      sk[i] = Math.max(0, Math.min(100, sk[i] + d));
      incs.push(d);
    }
    if (inj > 0) {
      inj -= 1;
      if (inj === 0 && U[OFF.inj + s] < 0.5) slump = 0;
    }
    if ((sl0 > 0 && slump === 0) || (in0 > 0 && inj === 0)) reb = PRM.rebound_len;
    for (let i = 0; i < 6; i++) peak[i] = Math.max(peak[i], sk[i]);
    let run = 0, bestRun = 0;
    for (const t_ of seq) { run = t_ >= 3 ? run + 1 : 0; bestRun = Math.max(bestRun, run); }
    if (bestRun >= 4) L.nice += 1;
    if (hiN >= 1) L.pin += 1;
    spinI += 1; L.spins += 1;
    ptotals.push(sum(sk));
    spinlog.push([hiN, (zone > 0 && z0 === 0) || (slump > 0 && sl0 === 0) || (inj > 0 && in0 === 0) || (sl0 > 0 && slump === 0)]);
    log.push({ type: 'spin', n: L.spins, age, tiers: seq, inc: incs, sk: sk.slice(), total: ptotals[ptotals.length - 1], state: { zone, slump, inj } });
  }

  function stageEvent(name, rounds, team = 0.0, regular = 1.0, idx = 0) {
    const u1 = U[OFF.stg + idx * 3], u2 = U[OFF.stg + idx * 3 + 1], u3 = U[OFF.stg + idx * 3 + 2];
    const selected = u3 < regular;
    let res = '出場せず';
    if (selected) {
      const mu = (cal.stg_mu && name in cal.stg_mu) ? cal.stg_mu[name] : 20;
      const sd = (cal.stg_sd && name in cal.stg_sd) ? cal.stg_sd[name] : 8;
      const zt = (Pof(sk) - mu) / Math.max(1e-6, sd) + team + 0.8 * gauss(u1, u2);
      res = zt >= 2.3 ? '優勝' : zt >= 1.5 ? '入賞' : zt >= 0.7 ? '上位' : '敗退';
      exp = Math.min(0.15, exp + RESULT_EXP[res]);
      if ((res === '優勝' || res === '入賞') && U[OFF.misc + 10 + idx] < 0.30) L.comeback += 1;
    }
    L.events.push([name, res]);
    ach[name + res] = (ach[name + res] || 0) + 1;
    log.push({ type: 'stage', name, result: res, rounds, selected });
    return [res, rounds];
  }

  let roundsTotal = 0;
  // ----- ジュニア・中学・高校 -----
  env = A.x; burnP = A.burn || 0.0; injm = A.inj; vec = A.vec.slice(); sprSum = A.spr || 0; tpSum = A.tp || 0; ext(A);
  for (let k = 0; k < 4; k++) doSpin(0.0, true, null, 0, JUNIOR_AGES[k]);
  roundsTotal += stageEvent('ジュニア全国', 2, 0.0, 1.0, 0)[1];
  env = B.x; exp += (B.exp || 0.0); injm = B.inj; burnP = 0.0; vec = A.vec.map((a, i) => 0.5 * a + B.vec[i]); sprSum += (B.spr || 0); ext(B);
  for (let k = 0; k < 3; k++) doSpin(0.08, true, null, 0, 13 + k);
  roundsTotal += stageEvent('中学選手権', 2, 0.0, 1.0, 1)[1];
  const pReg = C.skillreg ? Math.max(0.05, Math.min(0.98, 0.15 + 0.9 * pctSoFar())) : Math.min(1.0, C.reg_base + C.reg_slope * setting);   // 強豪校のレギュラーは、才能の運ではなく実力で決まる
  const regFlag = U[OFF.misc + 3] < pReg;
  env = C.x + (regFlag ? 0.0 : C.nonreg_x); injm = C.inj; ext(C);
  vec = [0, 1, 2, 3, 4, 5].map((i) => C.vec[i] + 0.5 * (0.5 * A.vec[i] + B.vec[i])); zmul = C.zone_mult;
  for (let k = 0; k < 3; k++) doSpin(0.15, true, null, 0, 16 + k);
  exp = Math.min(0.15, exp + C.exp_y * 3);
  const hsRes = stageEvent('高校選手権', 3, C.team, regFlag ? 1.0 : 0.0, 2);
  roundsTotal += hsRes[1];
  L.regular = regFlag; vec = [0, 0, 0, 0, 0, 0]; zmul = 1.0;
  const hs_res = hsRes[0];

  // ----- 進路（D）：プロテスト -----
  let pro = false, pro_age = null, attempts = 0;
  const route = D.route;
  const applyThr = D.applyQ === undefined ? PRM.apply_q : D.applyQ;
  let appliedFlag = false;
  const pctNow = () => {
    const tab = cal.tot_sorted;
    if (!tab || tab.length === 0) return 0.5;
    const arr = tab[Math.min(ptotals.length - 1, tab.length - 1)];
    return bisectLeft(arr, sum(sk)) / arr.length;
  };
  const stagePoints = () => {
    let pts = 0.0;
    for (const [nm, res_] of L.events) pts += (STAGE_WEIGHT[nm] || 0.0) * (RESULT_POINTS[res_] || 0);
    return Math.min(6.0, pts);
  };
  const testAttempt = (a) => {
    // 合否スコア＝能力（同い年の中の百分位）＋大会成績＋経験＋精神＋調子＋挑戦回数＋当日の雑音
    const form = zone > 0 ? 1.0 : (slump > 0 ? -1.0 : 0.0);
    const parts = {
      ability: pctNow(),
      stage: PRM.w_stage * stagePoints(),
      exp: PRM.w_exp * exp,
      mental: PRM.w_mental * Math.max(-1.0, Math.min(1.0, (sk[5] - 60) / 40.0)),
      form: PRM.w_form * form,
      attempts: PRM.w_att * a,
      noise: gauss(U[OFF.test + a * 2], U[OFF.test + a * 2 + 1]) * PRM.test_noise_q,
    };
    const z = parts.ability + parts.stage + parts.exp + parts.mental + parts.form + parts.attempts + parts.noise;
    (L.test_scores || (L.test_scores = [])).push(z);
    (L.test_parts || (L.test_parts = [])).push(parts);
    const ok = z > thr;
    log.push({ type: 'test', attempt: a + 1, route, score: z, parts, pass: ok });
    return ok;
  };
  env = D.x; sprSum += (C.spr || 0) + (D.spr || 0); tpSum += (D.tp || 0); ext(D); amB = D.amB || 1.0;
  let stu_res = '—';
  const agesTry = route === 'univ' ? [22, 23, 24] : [19, 20, 21];
  let extraSp = 0;
  if (route === 'univ') {
    for (let k = 0; k < 3; k++) doSpin(0.05, true, null, 0, 19 + k);
    { const r = stageEvent('学生選手権', 3, 0.0, 1.0, 3); roundsTotal += r[1]; stu_res = r[0]; }
    for (let a_i = 0; a_i < 3; a_i++) {
      if (pctNow() < applyThr) break;
      attempts += 1; appliedFlag = true;
      if (testAttempt(a_i)) { pro = true; pro_age = agesTry[a_i]; break; }
      if (a_i < 2) { doSpin(0.0, false, null, 0, 23 + a_i); extraSp += 1; }
    }
  } else {
    for (let a_i = 0; a_i < 3; a_i++) {
      if (a_i === 1) { const r = stageEvent('学生選手権', 3, 0.0, 1.0, 3); roundsTotal += r[1]; stu_res = r[0]; }
      if (pctNow() >= applyThr) {
        attempts += 1; appliedFlag = true;
        if (testAttempt(a_i)) { pro = true; pro_age = agesTry[a_i]; break; }
      }
      doSpin(0.0, true, null, 0, 20 + a_i);
    }
    if (!pro && attempts === 3) {
      env = 0.12;
      doSpin(0.0, true, null, 0, 23); doSpin(0.0, false, null, 0, 24); extraSp += 2;
    }
  }
  roundsTotal += 4 * attempts;
  L.pro = pro; L.attempts = attempts; L.route = route; L.pro_age = pro_age; L.applied = appliedFlag;
  L.test_overall = sum(sk);
  log.push({ type: 'career', pro, attempts, route, pro_age, applied: appliedFlag });

  sprSum += (F.spr || 0); ext(F);
  if (F.rest) {                                    // 休養して様子を見る：調子が悪いときは大きく回復、元気なときは少し損
    if (slump > 0 || inj > 0) { slump = 0; inj = 0; reb = PRM.rest_reb || 3; coach = PRM.rest_bad_x || 0.10; } else { coach = PRM.rest_ok_x || -0.04; }
    injm *= 0.6;
  } else if (F.change) {
    const pb = PRM.coach_bloom_p + (F.bloomSlump && slump > 0 ? F.bloomSlump : 0) + (F.bloomZone && zone > 0 ? F.bloomZone : 0);
    if (U[OFF.coachf] < pb) { coach = PRM.coach_bloom_x; L.bloom = true; } else { coach = PRM.coach_fail_x; slump = 2; }
  } else coach = 0.03;

  let wins = 0, majors = 0, prize = 0.0, best_world = 99999, seasons_in_tour = 0, first_win_age = null, hio = 0;
  let nat_am = 0, mid_am = 0, club = 0, ageshoot = false, retire_age;
  if (pro) {
    const pb = PRO_BLOCKS(route);
    let age = pro_age; env = 0.05;
    const agesCp = [age], cps = [sk.slice()];
    for (let bi = 0; bi < pb.length; bi++) {
      const [yrs, sx, dec, mat] = pb[bi];
      const n = (bi === 0 && route === 'trainee') ? 3 : 1;
      for (let _k = 0; _k < n; _k++) doSpin(sx + (bi === 0 ? (D.pro_x || 0.0) : 0.0), false, dec, mat, age + Math.round(yrs * (_k + 1) / n));
      age += yrs; agesCp.push(age); cps.push(sk.slice());
    }
    const retire = 44 + Math.trunc(U[OFF.misc + 1] * 6);
    retire_age = retire;
    const field = (cal.mu_dom === undefined ? 60.0 : cal.mu_dom) + PRM.win_off;
    const ovs = E.majors === 4;
    L.overseas = ovs;
    let seas = 0, recent = [0, 0];
    L.seasonP = []; L.seasonW = [];
    for (let a_ = pro_age; a_ <= retire; a_++) {
      seas += 1;
      let j = 0;
      while (j + 1 < agesCp.length - 1 && a_ >= agesCp[j + 1]) j += 1;
      const a0 = agesCp[j], a1 = agesCp[j + 1];
      let f = a1 === a0 ? 0 : Math.min(1.0, Math.max(0.0, (a_ - a0) / (a1 - a0)));
      if (j < 2) { const q_ = 1.0 - f; f = 1.0 - q_ * q_; }                   // 伸びる時期（プロ初期）は前半に集中
      const interp = [];
      for (let i = 0; i < 6; i++) interp.push(cps[j][i] * (1 - f) + cps[j + 1][i] * f);
      const P = Pof(interp) - (seas <= 2 ? E.adapt : 0);
      const ci = OFF.career + (seas - 1) * CSTR;
      L.seasonP.push([a_, P]);
      const fld = field + E.field_off;
      const zExp = (P - fld) / PRM.s_field;
      let wThis = 0;
      for (let e = 0; e < 20; e++) {
        const ze = zExp + 0.6 * gauss(U[ci + e * 3], U[ci + e * 3 + 1]);
        const win = U[ci + e * 3 + 2] < DM.powInt(phi(ze), PRM.k_win);
        const rank = win ? 1 : 1 + Math.trunc(119 * (1 - phi(ze)) + 0.5);
        if (win) {
          wThis += 1;
          if ((U[ci + e * 3 + 2] * 1000) % 1 < 0.12) L.comeback += 1;
        }
        const share = rank <= 70 ? 0.18 * DM.powInt(0.82, rank - 1) : 0.0;
        prize += 10000 * E.prize * share;
      }
      wins += wThis;
      L.seasonW.push([a_, wThis]);
      if (wThis && first_win_age === null) first_win_age = a_;
      recent = [recent[1], wThis];
      const mN = (zExp > -0.4 || ovs) ? E.majors : 0;
      let majThis = 0;
      for (let m = 0; m < mN; m++) {
        const zm = (P - field - PRM.major_off) / PRM.s_field + 0.6 * gauss(U[ci + 60 + m * 3], U[ci + 61 + m * 3]);
        if (U[ci + 62 + m * 3] < DM.powInt(phi(zm), PRM.k_major)) { majors += 1; majThis += 1; }
      }
      const zw = (P - field - (ovs ? PRM.world_off_ovs : PRM.world_off_dom)) / PRM.s_world + 0.2 * (recent[0] + recent[1]) + E.world * 0.1;
      const wr = Math.max(1, pyRound(2000 * (1 - phi(zw))));
      best_world = Math.min(best_world, wr);
      if (wr <= 150) seasons_in_tour += 1;
      log.push({ type: 'season', age: a_, wins: wThis, majors: majThis, world_rank: wr, power: P });
    }
    roundsTotal += 6 * 5;
  } else {
    let age = 22 + extraSp; env = 0.0;
    const agesCp = [age], cps = [sk.slice()];
    for (let bi = 0; bi < AMATEUR_BLOCKS.length; bi++) {
      const [yrs, sx, dec, mat] = AMATEUR_BLOCKS[bi];
      doSpin(sx, false, dec, mat, age + yrs);
      age += yrs; agesCp.push(age); cps.push(sk.slice());
    }
    const retire = 58 + Math.trunc(U[OFF.misc + 2] * 8);
    retire_age = retire;
    const sortedAm = (cal.am_sorted && cal.am_sorted.length) ? cal.am_sorted : [40.0];
    let k = 0;
    for (let a_ = agesCp[0]; a_ <= retire; a_++, k++) {
      let j = 0;
      while (j + 1 < agesCp.length - 1 && a_ >= agesCp[j + 1]) j += 1;
      const a0 = agesCp[j], a1 = agesCp[j + 1];
      const f = a1 === a0 ? 0 : Math.min(1.0, Math.max(0.0, (a_ - a0) / (a1 - a0)));
      const interp = [];
      for (let i = 0; i < 6; i++) interp.push(cps[j][i] * (1 - f) + cps[j + 1][i] * f);
      const P = Pof(interp);
      const q = bisectLeft(sortedAm, P) / sortedAm.length;            // アマ集団の中での百分位
      const ai = OFF.am + k * 8;
      if (U[ai] < PRM.club_p * amB * DM.pow15(Math.max(0.0, (q - PRM.club_q) / (1 - PRM.club_q)))) club += 1;
      if (a_ <= 42 && q > PRM.nat_q && U[ai + 1] < PRM.nat_p * amB * DM.powInt((q - PRM.nat_q) / (1 - PRM.nat_q), 2)) { nat_am += 1; log.push({ type: 'amateur', age: a_, event: 'nat_am' }); }
      if (a_ >= 35 && q > PRM.mid_q && U[ai + 2] < PRM.mid_p * amB * DM.powInt((q - PRM.mid_q) / (1 - PRM.mid_q), 2)) { mid_am += 1; log.push({ type: 'amateur', age: a_, event: 'mid_am' }); }
    }
    const ps = Pof(sk), q2 = bisectLeft(sortedAm, ps) / sortedAm.length;
    if (U[OFF.misc] < PRM.ageshoot_base * (0.4 + 2.2 * q2)) ageshoot = true;
    roundsTotal += 3 * 6 + 3 * 3;
  }
  // ホールインワン（記録される「ラウンド」ごとの小確率）
  hio = 0;
  for (let h = 0; h < Math.min(110, Math.trunc(roundsTotal)); h++) if (U[OFF.hio + h] < PRM.hio_round) hio += 1;
  Object.assign(L, {
    sk, overall: sum(sk), wins, majors, prize, best_world: pro ? best_world : null, first_win_age, hio, spinlog,
    nat_am, mid_am, club, ageshoot, hs_res, stu_res, seasons_in_tour, rounds: roundsTotal, ptotals, ach, peak, retire_age,
  });
  const all = (cal.all_sorted && cal.all_sorted.length) ? cal.all_sorted : null;
  L.q_final = all ? bisectLeft(all, sum(sk)) / all.length : bisectLeft([0], sum(sk)) / 1;
  L.fame = fame(L);
  L.title = title(L);
  L.grade = gradeOf(L.fame);
  L.log = log;
  return L;
}

return { simulateLife, Pof };
}
