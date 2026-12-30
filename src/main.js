import { ALL_BREEDS, BREED_INDEX } from './data/breeds.js';
import { profileOf, PROFILE_FIELDS } from './data/breedProfiles.js';
import { renderDog, renderMystery } from './art/dogArt.js';
import { dogPicture } from './art/dogImage.js';
import { matchBreeds } from './logic/genetics.js';

const grid = document.getElementById('breed-grid');
const slotEls = {
  a: document.getElementById('slot-a'),
  b: document.getElementById('slot-b'),
};
const resultEl = document.getElementById('result');
const verdictEl = document.getElementById('verdict');
const tipEl = document.getElementById('lab-tip');
const toastEl = document.getElementById('toast');
const resetBtn = document.getElementById('reset-btn');
const countEl = document.getElementById('breed-count');
const profileEl = document.getElementById('profile');

/** 当前两个方框里的小狗 id */
const state = { a: null, b: null };

/** 拖拽过程中的临时状态 */
let drag = null;

/** toast 的定时器 */
let toastTimer = 0;

/* ---------------- 渲染 ---------------- */

/**
 * 图片加载失败时的兜底：把 `<img>` 换回同风格的 SVG 绘制，
 * 保证即使 `public/dogs/` 缺少某张图，页面也不会出现破图。
 */
function onImageError(event) {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.breed) return;

  const breed = BREED_INDEX.get(img.dataset.breed);
  if (!breed) return;

  const holder = document.createElement('span');
  holder.className = 'dog-art-fallback';
  holder.innerHTML = renderDog(breed, { uid: `fallback-${breed.id}` });
  img.replaceWith(holder);
}

/**
 * 渲染下方的犬种卡片列表。
 */
function renderKennel() {
  const frag = document.createDocumentFragment();

  ALL_BREEDS.forEach((breed) => {
    const card = document.createElement('article');
    card.className = 'dog-card';
    card.dataset.id = breed.id;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute(
      'aria-label',
      `选择 ${breed.zh} ${breed.en}，放入混血实验台`,
    );
    card.innerHTML = `
      <span class="dog-group">${breed.group}</span>
      ${dogPicture(breed)}
      <div class="dog-name">
        <span class="zh">${breed.zh}</span>
        <span class="en">${breed.en}</span>
      </div>
    `;

    card.addEventListener('pointerdown', (event) => onCardPointerDown(event, breed.id, card));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        placeIntoNextEmpty(breed.id);
      }
    });

    frag.appendChild(card);
  });

  grid.appendChild(frag);
  countEl.textContent = String(ALL_BREEDS.length);
}

/** 重新渲染某个方框 */
function renderSlot(slotName) {
  const el = slotEls[slotName];
  const breedId = state[slotName];
  const oldPic = el.querySelector('.mini');
  const oldClear = el.querySelector('.slot-clear');
  oldPic?.remove();
  oldClear?.remove();

  if (!breedId) {
    el.classList.remove('has-dog');
    el.removeAttribute('aria-label');
    el.setAttribute('aria-label', `第${slotName === 'a' ? '一' : '二'}只小狗的位置，空`);
    return;
  }

  const breed = BREED_INDEX.get(breedId);
  el.classList.add('has-dog');
  el.setAttribute('aria-label', `第${slotName === 'a' ? '一' : '二'}只小狗：${breed.zh}`);

  const pic = document.createElement('div');
  pic.className = 'mini';
  pic.innerHTML = `${dogPicture(breed)}
    <span class="mini-label">${breed.zh}</span>`;
  el.appendChild(pic);

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'slot-clear';
  clearBtn.setAttribute('aria-label', `移出 ${breed.zh}`);
  clearBtn.textContent = '×';
  clearBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    state[slotName] = null;
    renderSlot(slotName);
    updateResult();
  });
  el.appendChild(clearBtn);
}

/**
 * 计算结果并渲染右侧问号框。
 */
function updateResult() {
  const { a, b } = state;

  resultEl.classList.remove('is-mix', 'is-pure', 'is-unknown', 'has-dog');
  resultEl.querySelector('.result-name')?.remove();

  if (!a && !b) {
    resultEl.innerHTML = `<div class="result-inner">
        <span class="result-mark">？</span>
        <span class="result-hint">等待结果</span>
      </div>`;
    verdictEl.textContent = '两只小狗的基因正在待命。';
    tipEl.textContent = '先拖一只小狗到左边方框';
    renderProfile(null);
    return;
  }

  if (!a || !b) {
    const seed = BREED_INDEX.get(a ?? b);
    resultEl.innerHTML = `<div class="result-inner">
        <span class="result-mark">？</span>
        <span class="result-hint">再拖一只来配对</span>
      </div>`;
    verdictEl.textContent = `已经放入${seed.zh}，再拖一只进来就能实验了。`;
    tipEl.textContent = a ? '再拖一只小狗到右边方框' : '再拖一只小狗到左边方框';
    renderProfile(null);
    return;
  }

  const outcome = matchBreeds(a, b);
  const dogA = BREED_INDEX.get(a);
  const dogB = BREED_INDEX.get(b);

  resultEl.classList.add('is-revealing');
  window.setTimeout(() => resultEl.classList.remove('is-revealing'), 460);

  if (outcome.status === 'unknown') {
    resultEl.classList.add('is-unknown', 'has-dog');
    resultEl.innerHTML = `<div class="result-inner">${renderMystery()}</div>`;
    addResultName('未知品种', 'Unknown', false);
    verdictEl.textContent = `${dogA.zh} ＋ ${dogB.zh} → ${outcome.reason}`;
    tipEl.textContent = '继续换一只试试，或者清空重来';
    renderProfile(null);
    return;
  }

  const breed = outcome.breed;
  resultEl.classList.add(outcome.status === 'mix' ? 'is-mix' : 'is-pure', 'has-dog');
  resultEl.innerHTML = `<div class="result-inner">${dogPicture(breed, { loading: 'eager' })}</div>`;
  addResultName(breed.zh, breed.en, true);

  verdictEl.textContent = `${dogA.zh} ＋ ${dogB.zh} → ${outcome.reason}`;
  tipEl.textContent = '继续换一只试试，或者清空重来';
  renderProfile(breed);
}

/**
 * 在结论下面渲染犬种小档案：长得什么样、什么性格、怎么养、吃什么。
 * 结果为未知或尚未配对时清空并隐藏。
 */
function renderProfile(breed) {
  const profile = breed ? profileOf(breed.id) : null;

  if (!profile) {
    profileEl.hidden = true;
    profileEl.innerHTML = '';
    return;
  }

  const facts = PROFILE_FIELDS
    .map(({ key, label }) => `<div class="profile-item">
        <dt>${label}</dt>
        <dd>${profile[key]}</dd>
      </div>`)
    .join('');

  profileEl.innerHTML = `
    <div class="profile-head">
      <span class="profile-title">小档案 · ${breed.zh}</span>
      <span class="profile-size">${profile.size}</span>
    </div>
    <dl class="profile-list">${facts}</dl>
  `;
  profileEl.hidden = false;
}

/**
 * 在结果框底部贴一个名字条。
 */
function addResultName(zh, en, showEn) {
  const name = document.createElement('div');
  name.className = 'result-name';
  name.innerHTML = `${zh}${showEn ? `<em>${en}</em>` : `<em>${en}</em>`}`;
  resultEl.appendChild(name);
}

/* ---------------- 交互：放入方框 ---------------- */

/**
 * 把某只小狗放进指定方框。
 */
function setSlot(slotName, breedId) {
  state[slotName] = breedId;
  renderSlot(slotName);
  updateResult();
  showToast(`已放入：${BREED_INDEX.get(breedId).zh}`);
}

/**
 * 点击卡片时，放进第一个空方框；两个都满则替换第二个。
 */
function placeIntoNextEmpty(breedId) {
  if (!state.a) {
    setSlot('a', breedId);
    return;
  }
  if (!state.b) {
    setSlot('b', breedId);
    return;
  }
  setSlot('b', breedId);
  showToast('方框已满，已替换第二个位置');
}

/** 判断某个坐标落在哪个方框上 */
function slotAtPoint(x, y) {
  return Object.entries(slotEls).find(([, el]) => {
    const rect = el.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  })?.[0] ?? null;
}

/** 高亮指针下的方框 */
function highlightSlot(slotName) {
  Object.entries(slotEls).forEach(([name, el]) => {
    el.classList.toggle('is-over', name === slotName);
  });
}

/* ---------------- 交互：拖拽 ---------------- */

function onCardPointerDown(event, breedId, card) {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  drag = {
    breedId,
    card,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
    ghost: null,
    pointerId: event.pointerId,
  };
}

function onPointerMove(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;

  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;

  if (!drag.moved && Math.hypot(dx, dy) < 6) return;

  if (!drag.moved) {
    drag.moved = true;
    drag.card.classList.add('is-dragging');
    drag.ghost = buildGhost(drag.breedId);
    document.body.appendChild(drag.ghost);
  }

  drag.ghost.style.left = `${event.clientX}px`;
  drag.ghost.style.top = `${event.clientY}px`;
  highlightSlot(slotAtPoint(event.clientX, event.clientY));
}

function onPointerUp(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;

  const { moved, ghost, breedId, card } = drag;
  ghost?.remove();
  card.classList.remove('is-dragging');
  highlightSlot(null);
  drag = null;

  if (!moved) {
    placeIntoNextEmpty(breedId);
    return;
  }

  const slotName = slotAtPoint(event.clientX, event.clientY);
  if (slotName) {
    setSlot(slotName, breedId);
  }
}

/**
 * 拖拽时跟随指针的小卡片。
 */
function buildGhost(breedId) {
  const breed = BREED_INDEX.get(breedId);
  const ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.innerHTML = `${dogPicture(breed, { loading: 'eager' })}
    <span>${breed.zh}</span>`;
  return ghost;
}

/* ---------------- 其他 ---------------- */

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 1800);
}

function resetAll() {
  state.a = null;
  state.b = null;
  renderSlot('a');
  renderSlot('b');
  updateResult();
  showToast('实验台已清空');
}

/* ---------------- 启动 ---------------- */

/**
 * 从 URL hash（形如 #a=poodle&b=pug）读取预设组合，方便分享与调试。
 */
function readHash() {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const a = params.get('a');
  const b = params.get('b');
  if (a && BREED_INDEX.has(a)) state.a = a;
  if (b && BREED_INDEX.has(b)) state.b = b;
}

/**
 * 图片加载失败时回退到 SVG。
 * 用捕获阶段统一监听，动态插入的图片也能被覆盖；`error` 事件不冒泡。
 */
document.addEventListener('error', onImageError, true);

renderKennel();
readHash();
renderSlot('a');
renderSlot('b');
updateResult();

document.addEventListener('pointermove', onPointerMove);
document.addEventListener('pointerup', onPointerUp);
document.addEventListener('pointercancel', onPointerUp);
resetBtn.addEventListener('click', resetAll);

/* 拖到方框外松手时，阻止浏览器把指针释放当成滚动 */
document.addEventListener('dragstart', (event) => event.preventDefault());
