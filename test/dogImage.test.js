import { describe, it, expect } from 'vitest';
import { dogImageSrc, dogPicture } from '../src/art/dogImage.js';
import { ALL_BREEDS } from '../src/data/breeds.js';

describe('dogImageSrc 小狗图片地址', () => {
  it('当传入犬种时，应按 id 生成 dogs 目录下的 png 路径', () => {
    expect(dogImageSrc({ id: 'poodle' })).toBe('/dogs/poodle.png');
  });

  it('当遍历所有犬种时，都应生成以 /dogs/ 开头的 png 地址', () => {
    ALL_BREEDS.forEach((breed) => {
      const src = dogImageSrc(breed);
      expect(src.startsWith('/dogs/')).toBe(true);
      expect(src.endsWith(`${breed.id}.png`)).toBe(true);
    });
  });
});

describe('dogPicture 小狗图片片段', () => {
  const breed = { id: 'corgi', zh: '威尔士柯基犬', en: 'Pembroke Welsh Corgi' };

  it('当生成图片片段时，应输出 img 标签并指向对应图片', () => {
    const html = dogPicture(breed);
    expect(html.startsWith('<img')).toBe(true);
    expect(html).toContain('src="/dogs/corgi.png"');
  });

  it('当生成图片片段时，应在 alt 中包含中英文名', () => {
    const html = dogPicture(breed);
    expect(html).toContain(`alt="${breed.zh} ${breed.en}"`);
  });

  it('当生成图片片段时，应带上犬种 id 以便加载失败回退', () => {
    expect(dogPicture(breed)).toContain('data-breed="corgi"');
  });

  it('当不传选项时，应使用默认类名与懒加载', () => {
    const html = dogPicture(breed);
    expect(html).toContain('class="dog-art"');
    expect(html).toContain('loading="lazy"');
  });

  it('当传入自定义类名时，应覆盖默认类名', () => {
    const html = dogPicture(breed, { className: 'mini-art' });
    expect(html).toContain('class="mini-art"');
    expect(html).not.toContain('class="dog-art"');
  });

  it('当传入 eager 时，应立即加载图片', () => {
    expect(dogPicture(breed, { loading: 'eager' })).toContain('loading="eager"');
  });

  it('当生成图片片段时，应禁止浏览器原生拖拽干扰自定义拖拽', () => {
    expect(dogPicture(breed)).toContain('draggable="false"');
  });
});
