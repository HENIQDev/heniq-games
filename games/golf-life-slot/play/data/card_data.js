// 結果カード（画面 8・9）の表示用データ。結果（view.result）から作る。★評価の一言・引退後の暮らしは、等級と seed から決める自作の文（表示専用）。
import { fnv1a } from './hash.js';
import { talentStars } from './display.js';
import { rarityOf } from './titles.js';

export const RATING_PHRASE = Object.freeze({ S: '伝説の人生', A: '誇れる人生', B: '充実した人生', C: '実りのある人生', D: 'ゴルフを愛した人生' });
export const RETIRE_LIFE = Object.freeze({
  pro: Object.freeze({
    S: ['世界のコースを巡り、設計に携わった', '後進のために財団を作り、ジュニアを支えている', '母校のコースで、今も子どもたちに教えている'],
    A: ['ジュニアのためのアカデミーを開いた', '解説者として、試合の楽しさを伝えている', 'ツアーの運営に加わり、選手を支えている'],
    B: ['地元でレッスンを開き、笑顔で教えている', '練習場を営み、毎朝ボールを打っている', '後輩の相談に乗りながら、ゆっくり暮らしている'],
    C: ['小さなゴルフショップを開いた', '地元のクラブでコーチを務めている', '畑を耕しながら、休日はラウンドしている'],
    D: ['のんびり旅をしながら、各地のコースを回っている', '孫とパターで遊ぶのが日課になった', '庭に小さなグリーンを作った'],
  }),
  amateur: Object.freeze({
    S: ['毎週、地元のコースで仲間とラウンドしている', '大会の運営を手伝い、後輩を見守っている', '日本一の経験を、子どもたちに話している'],
    A: ['毎週、地元のコースで仲間とラウンドしている', 'クラブの顔として、新入会の人を案内している', '仲間と年に一度の遠征を楽しんでいる'],
    B: ['休日は朝から練習場へ。仲間と笑っている', '地元のコンペの幹事を続けている', '家族と一緒にラウンドするのが楽しみ'],
    C: ['週末のラウンドが、いちばんの楽しみ', '練習の合間に、庭の手入れをしている', 'ゆっくりしたペースで、コースを歩いている'],
    D: ['のんびり、ゴルフのある暮らしを続けている', '孫とパターで遊ぶのが日課になった', '近所の仲間と、朝のハーフラウンドを楽しんでいる'],
  }),
});
export const RATING_LINE = Object.freeze({ S: '世界の頂点に立った、伝説の人生', A: '胸を張れる、誇らしい人生', B: '仲間と笑える、充実した人生', C: '一歩ずつ実った、あたたかい人生', D: 'ゴルフを愛し続けた人生' });

const pickBy = (seed, key, arr) => arr[Math.min(arr.length - 1, Math.floor((parseInt(fnv1a(seed + ':' + key), 16) / 0x100000000) * arr.length))];

export function yen(man) {                       // 万円 → 「○億○万円」
  const m = Math.round(man), oku = Math.floor(m / 10000), rest = m % 10000;
  if (!oku) return rest.toLocaleString('en-US') + '万円';
  return oku + '億' + (rest ? rest.toLocaleString('en-US') + '万円' : '円');
}

export function cardModel(r, cardNo) {
  const grade = r.grade;
  const pro = r.pro;
  return {
    no: cardNo, title: r.title, rarity: rarityOf(r.title), grade, stars: ({ S: 5, A: 4, B: 3, C: 2, D: 1 })[grade], talent: talentStars(r.setting), talentInternal: r.setting,
    retire: r.retireAge, sk: r.sk, overall: r.overall, pro,
    rate: RATING_LINE[grade], phrase: RATING_PHRASE[grade], life: pickBy(r.seed, 'life', (pro ? RETIRE_LIFE.pro : RETIRE_LIFE.amateur)[grade]),
    frame: pro ? 'rainbow' : 'gold',                // 承認済みUI：プロ＝虹の縁（画面 8）、アマの最高峰＝金の縁（画面 9）
  };
}
