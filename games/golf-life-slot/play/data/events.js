// エンジンの記録に「回数だけ」残っている出来事（大逆転・ホールインワン）が、いつ起きたかを、エンジンと同じ seed の乱数配列から読み取る（U-4・U-3 の大逆転）。
// 新しい乱数は使わない。エンジンの式と定数（OFF・PRM）と、公開の乱数関数 randomArray だけを使う。表示用で、保存しない。結果カードの回数はエンジンの記録。
import { randomArray } from '../engine_v2/rng.js';
import { NU, OFF, PRM } from '../engine_v2/params.js';

const STAGE_IDX = Object.freeze({ 'ジュニア全国': 0, '中学選手権': 1, '高校選手権': 2, '学生選手権': 3 });

// 大逆転が起きた大会（log の stage の添字 i の配列）。エンジンの条件：出場して「優勝か入賞」かつ U[misc+10+大会番号] < 0.30
export function comebackSteps(seed, view) {
  const U = randomArray(seed, NU);
  return view.steps.filter((s) => s.kind === 'stage' && s.selected && (s.result === '優勝' || s.result === '入賞') && U[OFF.misc + 10 + STAGE_IDX[s.name]] < 0.30).map((s) => s.i);
}

// 記録されたラウンドの総数と順（エンジンの数え方：大会のラウンド（ログの順）→ 受験（回数×4）→ 進路のあと（プロ 30・アマ 27））
export function roundPlan(view) {
  const stages = view.steps.filter((s) => s.kind === 'stage');
  const career = view.steps.find((s) => s.kind === 'career');
  const stageRounds = stages.reduce((a, s) => a + s.rounds, 0);
  const testRounds = 4 * career.attempts;
  const tail = career.pro ? 30 : 27;
  return { stages, career, stageRounds, testRounds, tail, total: stageRounds + testRounds + tail };
}

// ホールインワンが起きたラウンドの一覧と、その場面
//   {h, kind:'stage', stepIndex, day} ／ {h, kind:'test', attempt, day} ／ {h, kind:'career', season?, age?}
export function aceEvents(seed, view) {
  const U = randomArray(seed, NU);
  const plan = roundPlan(view);
  const n = Math.min(110, Math.trunc(plan.total));
  const out = [];
  for (let h = 0; h < n; h++) {
    if (!(U[OFF.hio + h] < PRM.hio_round)) continue;
    if (h < plan.stageRounds) {
      let off = 0;
      for (const s of plan.stages) {
        if (h < off + s.rounds) { out.push({ h, kind: 'stage', stepIndex: s.i, day: h - off + 1 }); break; }
        off += s.rounds;
      }
    } else if (h < plan.stageRounds + plan.testRounds) {
      const k = h - plan.stageRounds;
      out.push({ h, kind: 'test', attempt: Math.floor(k / 4) + 1, day: (k % 4) + 1 });
    } else {
      const k = h - plan.stageRounds - plan.testRounds;
      if (plan.career.pro) {
        const seasons = view.steps.filter((s) => s.kind === 'season');
        const si = Math.min(seasons.length - 1, Math.floor((k * seasons.length) / plan.tail));
        out.push({ h, kind: 'career', season: si, age: seasons[si] ? seasons[si].age : null });
      } else {
        const retire = view.result.retireAge || 58;
        out.push({ h, kind: 'career', season: null, age: 22 + Math.floor((k * (retire - 22 + 1)) / plan.tail) });
      }
    }
  }
  return out;
}
