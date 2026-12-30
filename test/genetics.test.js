import { describe, it, expect } from 'vitest';
import { pairKey, isMixBreed, matchBreeds, originsOf } from '../src/logic/genetics.js';
import { ALL_BREEDS, BREED_INDEX, BREED_ORIGINS, MIXES } from '../src/data/breeds.js';

describe('pairKey 组合键', () => {
  it('当传入的两个 id 顺序不同时，应生成相同的组合键', () => {
    expect(pairKey('poodle', 'pug')).toBe(pairKey('pug', 'poodle'));
  });

  it('当传入两个相同时，应生成同一个 id 重复的组合键', () => {
    expect(pairKey('pug', 'pug')).toBe('pug|pug');
  });
});

describe('isMixBreed 混血品种判断', () => {
  it('当犬种带有两个父本时，应判定为混血品种', () => {
    expect(isMixBreed(BREED_INDEX.get('labradoodle'))).toBe(true);
  });

  it('当犬种是纯种时，应判定为不是混血品种', () => {
    expect(isMixBreed(BREED_INDEX.get('poodle'))).toBe(false);
  });

  it('当传入空值时，应安全返回 false', () => {
    expect(isMixBreed(null)).toBe(false);
  });
});

describe('matchBreeds 配对结果', () => {
  it('当拉布拉多与贵宾配对时，应生出拉布拉多贵宾犬', () => {
    const result = matchBreeds('labrador-retriever', 'poodle');
    expect(result.status).toBe('mix');
    expect(result.breed.id).toBe('labradoodle');
  });

  it('当父母顺序颠倒时，应得到相同结果', () => {
    expect(matchBreeds('poodle', 'labrador-retriever').breed.id).toBe('labradoodle');
  });

  it('当巴哥与比格配对时，应生出巴哥比格犬', () => {
    expect(matchBreeds('pug', 'beagle').breed.id).toBe('puggle');
  });

  it('当两只相同的纯种配对时，应保持同一品种', () => {
    const result = matchBreeds('shiba-inu', 'shiba-inu');
    expect(result.status).toBe('pure');
    expect(result.breed.id).toBe('shiba-inu');
  });

  it('当两只不同品种没有公认品种名时，应返回未知', () => {
    const result = matchBreeds('shiba-inu', 'corgi');
    expect(result.status).toBe('unknown');
    expect(result.breed).toBeNull();
  });

  it('当传入不存在的品种 id 时，应返回未知而不抛错', () => {
    expect(matchBreeds('not-a-dog', 'pug').status).toBe('unknown');
  });
});

describe('数据完整性', () => {
  it('当检查血缘表时，所有目标品种都应存在', () => {
    Object.values(BREED_ORIGINS).forEach((mixId) => {
      expect(BREED_INDEX.has(mixId)).toBe(true);
    });
  });

  it('当检查血缘表时，所有父本品种都应存在', () => {
    Object.keys(BREED_ORIGINS).forEach((key) => {
      key.split('|').forEach((id) => expect(BREED_INDEX.has(id)).toBe(true));
    });
  });

  it('当检查犬种时，每个品种都应有中英文名与配色', () => {
    ALL_BREEDS.forEach((breed) => {
      expect(breed.zh).toBeTruthy();
      expect(breed.en).toBeTruthy();
      expect(breed.palette.coat).toMatch(/^#[0-9a-f]{6}$/i);
    });
  });

  it('当检查血缘表时，每个 key 都应是排序后的组合键', () => {
    Object.keys(BREED_ORIGINS).forEach((key) => {
      const [first, second] = key.split('|');
      expect(key).toBe(pairKey(first, second));
    });
  });

  it('当检查血缘表时，不应有两条记录指向同一个品种', () => {
    const mixIds = Object.values(BREED_ORIGINS);
    expect(new Set(mixIds).size).toBe(mixIds.length);
  });

  it('当检查混血犬种时，每个都应能被血缘表反查到', () => {
    MIXES.forEach((mix) => {
      expect(Object.values(BREED_ORIGINS)).toContain(mix.id);
    });
  });

  it('当检查混血犬种时，parents 应与血缘表记录一致', () => {
    MIXES.forEach((mix) => {
      expect(BREED_ORIGINS[pairKey(...mix.parents)]).toBe(mix.id);
    });
  });

  it('当检查全部犬种时，id 不应重复', () => {
    const ids = ALL_BREEDS.map((breed) => breed.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('originsOf 反查父母', () => {
  it('当查询拉布拉多贵宾犬时，应返回拉布拉多与贵宾的组合', () => {
    const pairs = originsOf('labradoodle');
    expect(pairs).toHaveLength(1);
    expect(pairs[0].map((b) => b.id).sort()).toEqual(['labrador-retriever', 'poodle']);
  });

  it('当查询纯种犬时，应返回空数组', () => {
    expect(originsOf('poodle')).toEqual([]);
  });
});

describe('贵宾系混血配对', () => {
  it('当马尔济斯与贵宾配对时，应生出马尔泰犬', () => {
    expect(matchBreeds('maltese', 'poodle').breed.id).toBe('maltipoo');
  });

  it('当比熊与贵宾配对时，应生出比熊贵宾犬', () => {
    expect(matchBreeds('bichon-frise', 'poodle').breed.id).toBe('poochon');
  });

  it('当伯恩山与贵宾配对时，应生出伯恩贵宾犬', () => {
    expect(matchBreeds('bernese-mountain-dog', 'poodle').breed.id).toBe('bernedoodle');
  });

  it('当古代英国牧羊犬与贵宾配对时，应生出古代英国牧羊贵宾犬', () => {
    expect(matchBreeds('old-english-sheepdog', 'poodle').breed.id).toBe('sheepadoodle');
  });

  it('当澳洲牧羊犬与贵宾配对时，应生出澳牧贵宾犬', () => {
    expect(matchBreeds('australian-shepherd', 'poodle').breed.id).toBe('aussiedoodle');
  });

  it('当边境牧羊犬与贵宾配对时，应生出边牧贵宾犬', () => {
    expect(matchBreeds('border-collie', 'poodle').breed.id).toBe('bordoodle');
  });

  it('当西高地白梗与贵宾配对时，应生出西高地贵宾犬', () => {
    expect(matchBreeds('west-highland-white-terrier', 'poodle').breed.id).toBe('westiepoo');
  });

  it('当吉娃娃与贵宾配对时，应生出吉娃娃贵宾犬', () => {
    expect(matchBreeds('chihuahua', 'poodle').breed.id).toBe('chipoo');
  });

  it('当北京犬与贵宾配对时，应生出北京贵宾犬', () => {
    expect(matchBreeds('pekingese', 'poodle').breed.id).toBe('pekepoo');
  });

  it('当圣伯纳与贵宾配对时，应生出圣伯纳贵宾犬', () => {
    expect(matchBreeds('saint-bernard', 'poodle').breed.id).toBe('saint-berdoodle');
  });

  it('当哈瓦那犬与贵宾配对时，应生出哈瓦那贵宾犬', () => {
    expect(matchBreeds('havanese', 'poodle').breed.id).toBe('havapoo');
  });

  it('当大丹犬与贵宾配对时，应生出大丹贵宾犬', () => {
    expect(matchBreeds('great-dane', 'poodle').breed.id).toBe('danoodle');
  });
});

describe('非贵宾系混血配对', () => {
  it('当吉娃娃与腊肠配对时，应生出吉娃娃腊肠犬', () => {
    expect(matchBreeds('chihuahua', 'dachshund').breed.id).toBe('chiweenie');
  });

  it('当柯基与腊肠配对时，应生出柯基腊肠犬', () => {
    expect(matchBreeds('corgi', 'dachshund').breed.id).toBe('dorgi');
  });

  it('当约克夏梗与吉娃娃配对时，应生出约克夏吉娃娃', () => {
    expect(matchBreeds('yorkshire-terrier', 'chihuahua').breed.id).toBe('chorkie');
  });

  it('当马尔济斯与约克夏梗配对时，应生出马尔济斯约克夏', () => {
    expect(matchBreeds('maltese', 'yorkshire-terrier').breed.id).toBe('morkie');
  });

  it('当西施犬与约克夏梗配对时，应生出西施约克夏', () => {
    expect(matchBreeds('shih-tzu', 'yorkshire-terrier').breed.id).toBe('shorkie');
  });

  it('当西施犬与马尔济斯配对时，应生出西施马尔济斯', () => {
    expect(matchBreeds('shih-tzu', 'maltese').breed.id).toBe('malshi');
  });

  it('当骑士查理王与比熊配对时，应生出骑士比熊犬', () => {
    expect(matchBreeds('cavalier-king-charles-spaniel', 'bichon-frise').breed.id).toBe('cavachon');
  });

  it('当比格犬与骑士查理王配对时，应生出比格骑士犬', () => {
    expect(matchBreeds('beagle', 'cavalier-king-charles-spaniel').breed.id).toBe('beaglier');
  });

  it('当巴哥与骑士查理王配对时，应生出巴哥骑士犬', () => {
    expect(matchBreeds('pug', 'cavalier-king-charles-spaniel').breed.id).toBe('pugalier');
  });

  it('当杰克罗素梗与巴哥配对时，应生出杰克巴哥犬', () => {
    expect(matchBreeds('jack-russell-terrier', 'pug').breed.id).toBe('jug');
  });

  it('当法国斗牛犬与波士顿梗配对时，应生出法斗波士顿梗', () => {
    expect(matchBreeds('french-bulldog', 'boston-terrier').breed.id).toBe('frenchton');
  });

  it('当法国斗牛犬与巴哥配对时，应生出法斗巴哥犬', () => {
    expect(matchBreeds('french-bulldog', 'pug').breed.id).toBe('frug');
  });

  it('当巴哥与吉娃娃配对时，应生出巴哥吉娃娃', () => {
    expect(matchBreeds('pug', 'chihuahua').breed.id).toBe('chug');
  });

  it('当德国牧羊犬与西伯利亚哈士奇配对时，应生出德牧哈士奇', () => {
    expect(matchBreeds('german-shepherd', 'husky').breed.id).toBe('gerberian-shepsky');
  });

  it('当阿拉斯加雪橇犬与西伯利亚哈士奇配对时，应生出阿拉斯加哈士奇', () => {
    expect(matchBreeds('alaskan-malamute', 'husky').breed.id).toBe('alusky');
  });

  it('当金毛与拉布拉多配对时，应生出金毛拉布拉多', () => {
    expect(matchBreeds('golden-retriever', 'labrador-retriever').breed.id).toBe('goldador');
  });

  it('当拳师犬与拉布拉多配对时，应生出拳师拉布拉多', () => {
    expect(matchBreeds('boxer', 'labrador-retriever').breed.id).toBe('boxador');
  });
});
