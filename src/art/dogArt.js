/**
 * 卡通小狗 SVG 绘制器（400 × 400 矢量模板）。
 * 依据「可爱卡通坐姿小狗套装」规范绘制：
 *  - 圆润扁平的 Q 版造型，头大身小，正面坐姿、全身完整；
 *  - 统一 6px 深棕黑描边（#3d332e），圆头圆角，轮廓干净，色块平整；
 *  - 低饱和马卡龙配色，方形画布居中，四周留 30～40px 安全边距；
 *  - 背景透明，白底由外层容器提供，方便抠图；
 *  - 品种差异只体现在耳型、口鼻长度、尾巴、毛色与少量配饰上。
 *
 * 图层顺序（从下到上）：尾巴 → 身体（含四肢）→ 耳朵 → 头部 → 五官 → 配饰。
 * 例外：折叠耳与蝙蝠耳需要压在头部之上才有体积感，单独放在头部之后。
 */

const INK = '#3d332e'; // 统一描边色（深棕黑）
const SW = 6; // 统一描边宽度
const SW_THIN = 5; // 五官细节线宽
const TAIL_W = 26; // 尾巴主体宽度（两侧各留 SW 描边，总宽 TAIL_W + 2 * SW）

const ACCESSORY_COLORS = {
  collar: '#8fc9c6',
  bow: '#f3a6c8',
  scarf: '#f3cf7a',
  hat: '#a9b6e0',
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const r1 = (n) => Math.round(n * 10) / 10;

/* ---------------- 颜色工具 ---------------- */

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }

  return { h, s, l };
}

function hslToHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** 把颜色压成低饱和马卡龙色：限制饱和度上限、抬高明度下限 */
function macaron(hex, { maxSat = 0.38, minL = 0.3, maxL = 0.87 } = {}) {
  if (typeof hex !== 'string' || hex[0] !== '#') return hex;
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, Math.min(s, maxSat), clamp(l, minL, maxL));
}

/** 腮红用的更柔和的粉彩色 */
function pastel(hex) {
  return macaron(hex, { maxSat: 0.5, minL: 0.74, maxL: 0.9 });
}

/** 把十六进制颜色往白色方向混合 */
function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const f = (c) => Math.round(c + (255 - c) * amt);
  return `#${((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1)}`;
}

/** 把十六进制颜色往黑色方向混合 */
function darken(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const f = (c) => Math.round(c * (1 - amt));
  return `#${((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1)}`;
}

/** 统一把原始配色处理成柔和的马卡龙色板 */
function buildPalette(palette) {
  return {
    coat: macaron(palette.coat, { maxSat: 0.38, minL: 0.38, maxL: 0.86 }),
    shade: macaron(palette.shade, { maxSat: 0.34, minL: 0.22 }),
    ear: macaron(palette.ear ?? palette.coat, { maxSat: 0.38, minL: 0.38, maxL: 0.86 }),
    nose: palette.nose,
    accent: pastel(palette.accent),
    muzzle: macaron(lighten(palette.coat, 0.5), { maxSat: 0.3, minL: 0.8 }),
  };
}

/* ---------------- 几何 ---------------- */

/**
 * 依据体型参数推算坐标。画布 400 × 400，地面线 y = 356。
 * 所有犬种的头大小与头顶高度保持一致，体型差异只体现在身体宽度。
 */
function buildGeometry(shape) {
  const body = shape.body ?? 1;
  const t = clamp((body - 0.62) / 0.58, 0, 1);
  const snout = shape.snout ?? 1;

  const headCy = 160;
  const headRx = 92;
  const headRy = 91;

  const bodyTop = 208;
  const bodyBottom = 340;
  const muzzleCy = headCy + 44 + (snout - 1) * 4;
  const muzzleRy = 20 + 8 * snout;

  return {
    groundY: 356,
    headCy,
    headRx,
    headRy,
    bodyTop,
    bodyBottom,
    bodyRxTop: 50,
    bodyRxBottom: 66 + 10 * t,
    snout,
    muzzleRx: 38 - 10 * snout,
    muzzleRy,
    muzzleCy,
    noseY: muzzleCy - muzzleRy * 0.48,
    eyeY: headCy - 4,
    eyeX: 33,
  };
}

/** 把三角形按重心缩小，用于内耳 */
function innerTriangle(points, k = 0.55) {
  const cx = (points[0][0] + points[1][0] + points[2][0]) / 3;
  const cy = (points[0][1] + points[1][1] + points[2][1]) / 3;
  return points
    .map(([x, y]) => [r1(cx + (x - cx) * k), r1(cy + (y - cy) * k)])
    .join(' ');
}

/* ---------------- 部件 ---------------- */

/** 统一描边属性，保证全部轮廓线宽一致 */
const STROKE = `stroke="${INK}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"`;

/** 绘制耳朵，返回「头后 / 头前」两层片段 */
function buildEars(shape, geo, palette) {
  const type = shape.ear;
  const es = shape.earSize ?? 1;
  const { headCy, headRx, headRy } = geo;
  const segments = { back: [], front: [] };
  const earFill = palette.ear;
  const innerFill = darken(earFill, 0.16);
  const flat = `${STROKE} fill="${earFill}"`;

  [-1, 1].forEach((side) => {
    if (type === 'drop' || type === 'drop-long') {
      const long = type === 'drop-long';
      const cx = 200 + side * headRx * 0.9;
      const cy = headCy + (long ? 40 : 18);
      const rx = (long ? 22 : 18) * es;
      const ry = (long ? 52 : 34) * es;
      segments.back.push(
        `<g transform="rotate(${r1(-side * 10)} ${r1(cx)} ${r1(cy)})">
          <ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" ${flat} />
          <ellipse cx="${r1(cx + side * 3)}" cy="${r1(cy + ry * 0.2)}" rx="${r1(rx * 0.42)}" ry="${r1(ry * 0.55)}"
            fill="${innerFill}" opacity=".5" stroke="none" />
        </g>`,
      );
    }

    if (type === 'rose') {
      const cx = 200 + side * headRx * 0.88;
      const cy = headCy + 4;
      segments.back.push(
        `<g transform="rotate(${r1(-side * 24)} ${r1(cx)} ${r1(cy)})">
          <ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(16 * es)}" ry="${r1(28 * es)}" ${flat} />
        </g>`,
      );
    }

    if (type === 'fold') {
      const bx = 200 + side * headRx * 0.62;
      const by = headCy - headRy * 0.72;
      const pts = [
        [r1(bx - side * 20), r1(by + 12)],
        [r1(bx + side * 28), r1(by + 28)],
        [r1(bx + side * 16), r1(by + 56)],
        [r1(bx - side * 12), r1(by + 36)],
      ];
      segments.front.push(
        `<path d="M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]} L ${pts[2][0]} ${pts[2][1]} Q ${r1(bx)} ${r1(by + 48)} ${pts[3][0]} ${pts[3][1]} Z" ${flat} />`,
      );
    }

    if (type === 'prick' || type === 'prick-v' || type === 'semi-prick') {
      const narrow = type === 'prick-v';
      const baseY = headCy - headRy * 0.5;
      /* 上限 80 保证耳尖不突破 30px 安全边距；下限 56 保证耳尖高过头顶 */
      const tall = clamp((type === 'semi-prick' ? 52 : 68) * es, 56, 80);
      const outerX = 200 + side * headRx * (narrow ? 0.78 : 0.88);
      const innerX = 200 + side * headRx * (narrow ? 0.34 : 0.22);
      const apex = [r1(200 + side * (headRx * 0.62 + 8 * es)), r1(baseY - tall)];
      const pOuter = [r1(outerX), r1(baseY + (narrow ? 12 : 20))];
      const pInner = [r1(innerX), r1(baseY + 8)];
      let d = `M ${pOuter[0]} ${pOuter[1]} L ${apex[0]} ${apex[1]} L ${pInner[0]} ${pInner[1]} Z`;

      if (type === 'semi-prick') {
        const mid = [r1((pOuter[0] + apex[0]) / 2), r1((pOuter[1] + apex[1]) / 2)];
        const tip = [r1(mid[0] + side * 24), r1(mid[1] + 14)];
        d = `M ${pOuter[0]} ${pOuter[1]} L ${mid[0]} ${mid[1]} Q ${mid[0]} ${r1(mid[1] - 16)} ${tip[0]} ${tip[1]} L ${pInner[0]} ${pInner[1]} Z`;
      }

      segments.back.push(
        `<path d="${d}" ${flat} />
         <path d="M ${innerTriangle([pOuter, apex, pInner], 0.48)} Z" fill="${innerFill}" opacity=".5" stroke="none" />`,
      );
    }

    if (type === 'bat') {
      const bx = 200 + side * headRx * 0.34;
      const by = headCy - headRy * 0.55;
      const w = 52 + 14 * es;
      const h = 46 + 14 * es;
      const d = `M ${r1(bx + side * 16)} ${r1(by + 32)}
        C ${r1(bx + side * w * 0.86)} ${r1(by + 16)} ${r1(bx + side * w)} ${r1(by - h * 0.5)} ${r1(bx + side * w * 0.72)} ${r1(by - h)}
        C ${r1(bx + side * w * 0.38)} ${r1(by - h * 0.95)} ${r1(bx + side * 8)} ${r1(by - h * 0.3)} ${r1(bx + side * 4)} ${r1(by + 4)}
        Z`;
      segments.front.push(
        `<path d="${d}" ${flat} />
         <path d="${d}" fill="${innerFill}" opacity=".45" stroke="none"
           transform="translate(${r1(bx)} ${r1(by)}) scale(.58) translate(${r1(-bx)} ${r1(-by)})" />`,
      );
    }
  });

  return segments;
}

/**
 * 绘制尾巴：自然垂放在身体一侧。
 * 用「粗底色 + 细毛色」两层同心描线画出带轮廓的尾巴，
 * 两层宽度差固定为 2 * SW，保证轮廓厚度与其他部位完全一致。
 */
function buildTail(shape, geo, palette) {
  const { bodyRxBottom, bodyBottom } = geo;
  const type = shape.tail ?? 'straight';
  const x0 = 200 + bodyRxBottom - 8;
  const y0 = bodyBottom - 28;

  const paths = {
    stub: `<circle cx="${r1(x0 + 12)}" cy="${r1(y0 - 4)}" r="14" />`,
    straight: `<path d="M ${r1(x0)} ${r1(y0)} q 44 4 56 28" fill="none" />`,
    up: `<path d="M ${r1(x0)} ${r1(y0)} q 40 -8 32 -60" fill="none" />`,
    plume: `<path d="M ${r1(x0)} ${r1(y0)} q 40 8 44 40 q 0 20 -20 24" fill="none" />`,
    'plume-up': `<path d="M ${r1(x0)} ${r1(y0)} q 52 -8 36 -60 q -8 -24 -32 -16" fill="none" />`,
    curl: `<path d="M ${r1(x0)} ${r1(y0)} q 48 -4 40 -40 q -6 -24 -28 -14 q -12 10 4 16" fill="none" />`,
  };
  const d = paths[type] ?? paths.straight;
  const coat = macaron(palette.coat);
  const inkW = TAIL_W + 2 * SW;

  return `<g stroke-linecap="round" stroke-linejoin="round">
    <g stroke="${INK}" stroke-width="${inkW}" fill="${INK}">${d}</g>
    <g stroke="${coat}" stroke-width="${TAIL_W}" fill="${coat}">${d}</g>
  </g>`;
}

/** 颈饰：项圈 / 领结 / 围巾 */
function buildNeckwear(breed) {
  const kind = breed.accessory;
  if (!kind || kind === 'hat') return '';
  const color = breed.accessoryColor ?? ACCESSORY_COLORS[kind];

  if (kind === 'collar') {
    return `<g stroke-linecap="round">
      <path d="M 148 238 Q 200 274 252 238" fill="none" stroke="${INK}" stroke-width="${12 + 2 * SW}" />
      <path d="M 148 238 Q 200 274 252 238" fill="none" stroke="${color}" stroke-width="12" />
      <circle cx="200" cy="272" r="10" fill="#f6d77a" stroke="${INK}" stroke-width="5" />
    </g>`;
  }

  if (kind === 'bow') {
    return `<g transform="translate(200 260)" ${STROKE}>
      <path d="M -10 0 L -44 -22 Q -54 0 -44 22 Z" fill="${color}" />
      <path d="M 10 0 L 44 -22 Q 54 0 44 22 Z" fill="${color}" />
      <circle cx="0" cy="0" r="13" fill="${darken(color, 0.12)}" />
    </g>`;
  }

  if (kind === 'scarf') {
    return `<g ${STROKE}>
      <path d="M 144 238 Q 200 276 256 238 L 264 262 Q 200 300 136 262 Z" fill="${color}" />
      <path d="M 224 272 l 24 48 l -28 4 l -12 -44 Z" fill="${color}" />
    </g>`;
  }

  return '';
}

/** 小帽子 */
function buildHat(breed) {
  if (breed.accessory !== 'hat') return '';
  const color = breed.accessoryColor ?? ACCESSORY_COLORS.hat;
  return `<g transform="rotate(-10 188 76)" ${STROKE}>
    <ellipse cx="188" cy="76" rx="56" ry="22" fill="${color}" />
    <circle cx="204" cy="44" r="7" fill="${color}" stroke-width="5" />
  </g>`;
}

/* ---------------- 主体 ---------------- */

/**
 * 生成一只小狗的完整 SVG。
 * @param {object} breed 犬种数据
 * @param {{ uid?: string, className?: string }} [options]
 */
export function renderDog(breed, options = {}) {
  const { shape } = breed;
  const palette = buildPalette(breed.palette);
  const geo = buildGeometry(shape);
  const ears = buildEars(shape, geo, palette);
  const tail = buildTail(shape, geo, palette);
  const uid = options.uid ?? '0';
  const headClip = `head-${breed.id}-${uid}`;
  const bodyClip = `body-${breed.id}-${uid}`;
  const {
    groundY,
    headCy,
    headRx,
    headRy,
    bodyTop,
    bodyBottom,
    bodyRxTop,
    bodyRxBottom,
    muzzleRx,
    muzzleRy,
    muzzleCy,
    noseY,
    eyeY,
    eyeX,
  } = geo;

  const bodyPath = [
    `M 200 ${bodyTop}`,
    `C ${r1(200 - bodyRxTop - 20)} ${r1(bodyTop + 24)} ${r1(200 - bodyRxBottom)} ${r1(bodyBottom - 84)} ${r1(200 - bodyRxBottom)} ${r1(bodyBottom - 36)}`,
    `C ${r1(200 - bodyRxBottom)} ${r1(bodyBottom + 8)} ${r1(200 + bodyRxBottom)} ${r1(bodyBottom + 8)} ${r1(200 + bodyRxBottom)} ${r1(bodyBottom - 36)}`,
    `C ${r1(200 + bodyRxBottom)} ${r1(bodyBottom - 84)} ${r1(200 + bodyRxTop + 20)} ${r1(bodyTop + 24)} 200 ${bodyTop}`,
    'Z',
  ].join(' ');

  /* 后腿：藏在身体两侧的圆墩墩脚掌 */
  const hindFeet = [-1, 1]
    .map(
      (side) => `<ellipse cx="${r1(200 + side * (bodyRxBottom + 2))}" cy="${r1(bodyBottom - 16)}"
        rx="28" ry="22" fill="${palette.coat}" ${STROKE} />`,
    )
    .join('');

  /* 前爪：简化成两根圆钝短柱 */
  const pawW = 32;
  const pawOff = 26;
  const pawTop = 272;
  const pawBottom = 338;
  const paws = [-1, 1]
    .map((side) => {
      const cx = 200 + side * pawOff;
      return `<rect x="${r1(cx - pawW / 2)}" y="${pawTop}" width="${pawW}" height="${r1(pawBottom - pawTop)}"
        rx="${pawW / 2}" fill="${palette.coat}" ${STROKE} />`;
    })
    .join('');

  const bib = breed.patches
    ? `<ellipse cx="200" cy="${r1(bodyTop + 60)}" rx="${r1(bodyRxBottom * 0.55)}" ry="54"
        fill="${breed.patches}" stroke="none" clip-path="url(#${bodyClip})" />`
    : '';

  const mask = breed.mask
    ? `<ellipse cx="200" cy="${r1(headCy + 12)}" rx="${r1(headRx * 0.62)}" ry="${r1(headRy * 0.52)}"
        fill="${breed.mask}" opacity=".95" clip-path="url(#${headClip})" stroke="none" />`
    : '';

  const blaze = breed.patches === '#fff9ee' && !breed.mask
    ? `<path d="M 200 ${r1(headCy - headRy + 8)} q 16 ${r1(headRy * 0.5)} 10 ${r1(headRy * 1.05)} q -10 16 -20 0 q -6 -${r1(headRy * 0.55)} 10 -${r1(headRy * 1.05)} Z"
        fill="${breed.patches}" stroke="none" clip-path="url(#${headClip})" />`
    : '';

  const tongue = breed.tongue
    ? `<path d="M 188 ${r1(noseY + 22)} q 12 0 24 0 q 2 18 -12 18 q -14 0 -12 -18 Z"
        fill="#f5adb9" stroke="${INK}" stroke-width="${SW_THIN}" stroke-linejoin="round" />`
    : '';

  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img"
      aria-label="${breed.zh} ${breed.en}" class="${options.className ?? ''}">
    <defs>
      <clipPath id="${headClip}">
        <ellipse cx="200" cy="${r1(headCy)}" rx="${r1(headRx)}" ry="${r1(headRy)}" />
      </clipPath>
      <clipPath id="${bodyClip}">
        <path d="${bodyPath}" />
      </clipPath>
    </defs>

    <ellipse cx="200" cy="${r1(groundY)}" rx="110" ry="12" fill="${INK}" opacity=".1" />

    ${tail}
    ${hindFeet}

    <path d="${bodyPath}" fill="${palette.coat}" ${STROKE} />
    <ellipse cx="200" cy="${r1(bodyBottom - 52)}" rx="${r1(bodyRxBottom * 0.62)}" ry="44"
      fill="${palette.shade}" opacity=".3" stroke="none" clip-path="url(#${bodyClip})" />
    ${bib}

    ${paws}

    ${ears.back.join('')}

    <ellipse cx="200" cy="${r1(headCy)}" rx="${r1(headRx)}" ry="${r1(headRy)}" fill="${palette.coat}" ${STROKE} />
    ${mask}
    ${blaze}

    ${ears.front.join('')}

    <ellipse cx="200" cy="${r1(muzzleCy)}" rx="${r1(muzzleRx)}" ry="${r1(muzzleRy)}"
      fill="${palette.muzzle}" ${STROKE} />
    <path d="M 186 ${r1(noseY - 8)} q 14 -10 28 0 q 6 18 -14 18 q -20 0 -14 -18 Z"
      fill="${palette.nose}" stroke="${INK}" stroke-width="${SW_THIN}" stroke-linejoin="round" />
    <path d="M 200 ${r1(noseY + 12)} v 6 M 200 ${r1(noseY + 18)} q -18 14 -30 2 M 200 ${r1(noseY + 18)} q 18 14 30 2"
      fill="none" stroke="${INK}" stroke-width="${SW_THIN}" stroke-linecap="round" />
    ${tongue}

    <ellipse cx="${r1(200 - headRx * 0.62)}" cy="${r1(muzzleCy - 4)}" rx="16" ry="9"
      fill="${palette.accent}" opacity=".65" stroke="none" />
    <ellipse cx="${r1(200 + headRx * 0.62)}" cy="${r1(muzzleCy - 4)}" rx="16" ry="9"
      fill="${palette.accent}" opacity=".65" stroke="none" />

    <g>
      <ellipse cx="${r1(200 - eyeX)}" cy="${r1(eyeY)}" rx="16.8" ry="17.6" fill="${INK}" />
      <ellipse cx="${r1(200 + eyeX)}" cy="${r1(eyeY)}" rx="16.8" ry="17.6" fill="${INK}" />
      <circle cx="${r1(200 - eyeX - 5.2)}" cy="${r1(eyeY - 6)}" r="5.4" fill="#fff" />
      <circle cx="${r1(200 + eyeX - 5.2)}" cy="${r1(eyeY - 6)}" r="5.4" fill="#fff" />
      <circle cx="${r1(200 - eyeX + 4.4)}" cy="${r1(eyeY + 5.2)}" r="2.6" fill="#fff" opacity=".8" />
      <circle cx="${r1(200 + eyeX + 4.4)}" cy="${r1(eyeY + 5.2)}" r="2.6" fill="#fff" opacity=".8" />
    </g>

    ${buildNeckwear(breed)}
    ${buildHat(breed)}
  </svg>`;
}

/**
 * 「未知品种」占位图：一只灰扑扑、带问号的坐姿小狗剪影。
 */
export function renderMystery() {
  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img"
      aria-label="未知品种" class="dog-art dog-art--mystery">
    <ellipse cx="200" cy="362" rx="110" ry="14" fill="${INK}" opacity=".1" />
    <g ${STROKE}>
      <ellipse cx="116" cy="324" rx="28" ry="22" fill="#d9d3c7" />
      <ellipse cx="284" cy="324" rx="28" ry="22" fill="#d9d3c7" />
      <path d="M 200 208 C 132 208 120 280 120 304 C 120 340 280 340 280 304 C 280 280 268 208 200 208 Z"
        fill="#e2dcd1" />
      <rect x="166" y="272" width="32" height="66" rx="16" fill="#d9d3c7" />
      <rect x="202" y="272" width="32" height="66" rx="16" fill="#d9d3c7" />
      <ellipse cx="200" cy="160" rx="92" ry="91" fill="#e7e1d6" />
      <ellipse cx="110" cy="200" rx="20" ry="36" fill="#cfc8ba" />
      <ellipse cx="290" cy="200" rx="20" ry="36" fill="#cfc8ba" />
    </g>
    <text x="200" y="200" text-anchor="middle" font-family="Archivo Black, Noto Sans SC, sans-serif"
      font-size="92" font-weight="900" fill="${INK}">?</text>
    <g fill="#f3a6c8" stroke="${INK}" stroke-width="5" stroke-linejoin="round">
      <path d="M 88 108 l 12 0 l 0 -12 l 8 0 l 0 12 l 12 0 l 0 8 l -12 0 l 0 12 l -8 0 l 0 -12 l -12 0 Z" transform="rotate(-12 102 112)" />
      <path d="M 316 124 l 8 0 l 0 -8 l 6 0 l 0 8 l 8 0 l 0 6 l -8 0 l 0 8 l -6 0 l 0 -8 l -8 0 Z" transform="rotate(16 324 126)" />
    </g>
  </svg>`;
}
