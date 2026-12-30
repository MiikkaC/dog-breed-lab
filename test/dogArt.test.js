import { describe, it, expect } from 'vitest';
import { renderDog, renderMystery } from '../src/art/dogArt.js';
import { ALL_BREEDS } from '../src/data/breeds.js';

describe('renderDog 卡通小狗绘制', () => {
  it('当传入任一犬种时，应输出合法的 svg 根元素', () => {
    const svg = renderDog(ALL_BREEDS[0]);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox="0 0 400 400"');
    expect(svg.trim().endsWith('</svg>')).toBe(true);
  });

  it('当传入犬种时，应在 aria-label 中包含中英文名', () => {
    const breed = ALL_BREEDS[0];
    const svg = renderDog(breed);
    expect(svg).toContain(breed.zh);
    expect(svg).toContain(breed.en);
  });

  it('当传入不同的 clipId 时，应使用唯一的裁剪 id，避免同页冲突', () => {
    const breed = ALL_BREEDS[0];
    expect(renderDog(breed, { uid: 'a' })).toContain(`head-${breed.id}-a`);
    expect(renderDog(breed, { uid: 'b' })).toContain(`head-${breed.id}-b`);
  });

  it('当为所有犬种绘制时，都应输出且不抛错', () => {
    ALL_BREEDS.forEach((breed) => {
      expect(() => renderDog(breed)).not.toThrow();
      expect(renderDog(breed)).toContain('<svg');
    });
  });

  it('当犬种带有斑块时，应输出斑块配色', () => {
    const border = ALL_BREEDS.find((b) => b.id === 'border-collie');
    expect(renderDog(border)).toContain(border.patches);
  });

  it('当不传 uid 时，应使用默认值生成裁剪 id', () => {
    const breed = ALL_BREEDS[0];
    expect(renderDog(breed)).toContain(`head-${breed.id}-0`);
    expect(renderDog(breed)).toContain(`body-${breed.id}-0`);
  });

  it('当犬种带有舌头标记时，应输出粉色舌头', () => {
    const golden = ALL_BREEDS.find((b) => b.id === 'golden-retriever');
    expect(renderDog(golden)).toContain('fill="#f5adb9"');
  });

  it('当犬种没有舌头标记时，不应输出舌头', () => {
    const labrador = ALL_BREEDS.find((b) => b.id === 'labrador-retriever');
    expect(renderDog(labrador)).not.toContain('fill="#f5adb9"');
  });

  it('当犬种佩戴项圈时，应输出项圈配色', () => {
    const golden = ALL_BREEDS.find((b) => b.id === 'golden-retriever');
    expect(golden.accessory).toBe('collar');
    expect(renderDog(golden)).toContain('#8fc9c6');
  });

  it('当犬种佩戴小帽时，应输出帽子配色', () => {
    const wearer = ALL_BREEDS.find((b) => b.accessory === 'hat');
    expect(renderDog(wearer)).toContain('#a9b6e0');
  });

  it('当犬种没有配饰时，不应输出任何配饰配色', () => {
    const plain = ALL_BREEDS.find((b) => b.accessory === undefined);
    const svg = renderDog(plain);
    ['#8fc9c6', '#f3a6c8', '#f3cf7a', '#a9b6e0'].forEach((color) => {
      expect(svg).not.toContain(color);
    });
  });

  it('当绘制高饱和配色犬种时，应转换成柔和的马卡龙色', () => {
    const pomeranian = ALL_BREEDS.find((b) => b.id === 'pomeranian');
    const svg = renderDog(pomeranian);
    expect(svg).not.toContain(pomeranian.palette.coat);
    expect(svg).not.toContain(pomeranian.palette.accent);
  });
});

describe('ALL_BREEDS 配饰分配', () => {
  it('当统计全部犬种时，应约有三分之一的犬种佩戴配饰', () => {
    const wearers = ALL_BREEDS.filter((b) => b.accessory);
    expect(wearers.length).toBe(Math.floor(ALL_BREEDS.length / 3));
  });

  it('当遍历配饰时，应只使用四种预设配饰', () => {
    const kinds = new Set(ALL_BREEDS.filter((b) => b.accessory).map((b) => b.accessory));
    kinds.forEach((kind) => {
      expect(['collar', 'bow', 'scarf', 'hat']).toContain(kind);
    });
    expect(kinds.size).toBe(4);
  });

  it('当分配配饰时，不应污染原始犬种数据', () => {
    const golden = ALL_BREEDS.find((b) => b.id === 'golden-retriever');
    const labrador = ALL_BREEDS.find((b) => b.id === 'labrador-retriever');
    expect('accessory' in labrador).toBe(false);
    expect('accessory' in golden).toBe(true);
  });
});

describe('renderMystery 未知品种占位图', () => {
  it('当绘制未知占位图时，应包含问号文字', () => {
    const svg = renderMystery();
    expect(svg).toContain('>?</text>');
  });

  it('当绘制未知占位图时，应带有无障碍描述', () => {
    expect(renderMystery()).toContain('aria-label="未知品种"');
  });
});
