import { BREED_ORIGINS, BREED_INDEX } from '../data/breeds.js';

/**
 * 把两个品种 id 规范化成与顺序无关的 key。
 */
export function pairKey(idA, idB) {
  return [idA, idB].sort().join('|');
}

/**
 * 判断某犬种是否是「由两个品种杂交而来的混血品种」。
 */
export function isMixBreed(breed) {
  return Boolean(breed && Array.isArray(breed.parents) && breed.parents.length === 2);
}

/**
 * 配对两只小狗，给出问号处的结果。
 * 规则：
 *  1. 双方是同一品种 → 生出的仍是同一品种（纯种繁育）
 *  2. 该组合在血缘表中有记录 → 显示对应的真实混血品种
 *  3. 其余情况 → 未知
 *
 * @param {string} idA
 * @param {string} idB
 * @returns {{ status: 'pure'|'mix'|'unknown', breed: object|null, reason: string }}
 */
export function matchBreeds(idA, idB) {
  if (!BREED_INDEX.has(idA) || !BREED_INDEX.has(idB)) {
    return { status: 'unknown', breed: null, reason: '查无此犬' };
  }

  if (idA === idB) {
    const breed = BREED_INDEX.get(idA);
    return {
      status: 'pure',
      breed,
      reason: `两只${breed.zh}生出的小狗，仍然是${breed.zh}。`,
    };
  }

  const mixId = BREED_ORIGINS[pairKey(idA, idB)];
  if (mixId && BREED_INDEX.has(mixId)) {
    const breed = BREED_INDEX.get(mixId);
    return {
      status: 'mix',
      breed,
      reason: `这个组合有公认的品种名：${breed.zh}（${breed.en}）。`,
    };
  }

  return {
    status: 'unknown',
    breed: null,
    reason: '这个组合目前没有公认的、稳定遗传的品种名，所以只能算「未知」。',
  };
}

/**
 * 找出某个品种可以由哪些父母组合产生，用于详情提示。
 */
export function originsOf(breedId) {
  return Object.entries(BREED_ORIGINS)
    .filter(([, mixId]) => mixId === breedId)
    .map(([key]) => key.split('|').map((id) => BREED_INDEX.get(id)).filter(Boolean));
}
