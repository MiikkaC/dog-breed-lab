/**
 * 小狗位图资源的路径与片段生成。
 *
 * 图片由 AI 文生图产出，放在 `public/dogs/` 目录下，文件名与 `breeds.js` 的 id
 * 一一对应（例如 `poodle` → `public/dogs/poodle.png`）。Vite 会把 `public/`
 * 映射到站点根路径，因此页面里用 `<base>/dogs/<id>.png` 读取。
 *
 * 位图加载失败时，由 `main.js` 回退到 `dogArt.js` 的 SVG 绘制器，保证不会出现破图。
 */

/** Vite 的 base 路径，始终以 `/` 结尾；测试环境取不到时退回根路径 */
const BASE_URL = import.meta.env?.BASE_URL ?? '/';

/**
 * 取得某只小狗图片的地址。
 * @param {{ id: string }} breed 犬种数据
 * @returns {string} 形如 `/dogs/poodle.png`
 */
export function dogImageSrc(breed) {
  return `${BASE_URL}dogs/${breed.id}.png`;
}

/**
 * 生成小狗图片的 HTML 片段。
 * `data-breed` 记录犬种 id，图片加载失败时据此回退成 SVG。
 * @param {{ id: string, zh: string, en: string }} breed 犬种数据
 * @param {{ className?: string, loading?: 'lazy' | 'eager' }} [options]
 * @returns {string} `<img>` 标签字符串
 */
export function dogPicture(breed, options = {}) {
  const className = options.className ?? 'dog-art';
  const loading = options.loading ?? 'lazy';

  return `<img class="${className}" src="${dogImageSrc(breed)}" alt="${breed.zh} ${breed.en}"
    data-breed="${breed.id}" loading="${loading}" decoding="async" draggable="false" />`;
}
