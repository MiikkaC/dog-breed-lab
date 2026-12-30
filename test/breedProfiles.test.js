import { describe, it, expect } from 'vitest';
import { BREED_PROFILES, PROFILE_FIELDS, profileOf } from '../src/data/breedProfiles.js';
import { ALL_BREEDS } from '../src/data/breeds.js';

describe('PROFILE_FIELDS 档案字段', () => {
  it('当按顺序取出字段时，应依次为长相、性格、习惯、饮食', () => {
    expect(PROFILE_FIELDS.map((field) => field.label)).toEqual(['长相', '性格', '习惯', '饮食']);
  });

  it('当取出字段 key 时，应与档案对象的属性名一致', () => {
    expect(PROFILE_FIELDS.map((field) => field.key)).toEqual(['look', 'temper', 'habit', 'diet']);
  });
});

describe('profileOf 取犬种档案', () => {
  it('当传入已知犬种时，应返回对应的档案', () => {
    const profile = profileOf('corgi');
    expect(profile).not.toBeNull();
    expect(profile.temper).toContain('聪明');
  });

  it('当传入不存在的 id 时，应返回 null', () => {
    expect(profileOf('not-a-dog')).toBeNull();
  });

  it('当传入原型链上的属性名时，应返回 null 而不是把它当成档案', () => {
    expect(profileOf('constructor')).toBeNull();
  });
});

describe('档案完整性', () => {
  it('当遍历所有犬种时，每一个都应有档案', () => {
    const missing = ALL_BREEDS.filter((breed) => !profileOf(breed.id)).map((breed) => breed.id);
    expect(missing).toEqual([]);
  });

  it('当遍历所有档案时，四个维度都应是填好的非空文本', () => {
    Object.entries(BREED_PROFILES).forEach(([id, profile]) => {
      PROFILE_FIELDS.forEach(({ key }) => {
        expect(typeof profile[key], `${id}.${key}`).toBe('string');
        expect(profile[key].trim().length, `${id}.${key}`).toBeGreaterThan(0);
      });
    });
  });

  it('当遍历所有档案时，都应给出体型说明', () => {
    Object.entries(BREED_PROFILES).forEach(([id, profile]) => {
      expect(profile.size, id).toMatch(/约 /);
    });
  });
});
