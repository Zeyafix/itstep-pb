'use strict';
(() => {
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const sections = all('main > section');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');

function setTheme() {
  const dark = root.dataset.theme === 'dark';
  $('#theme use').setAttribute('href', dark ? '#sun' : '#moon');
  $('#theme').title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  $('#theme').setAttribute('aria-label', $('#theme').title);
}
setTheme();
$('#theme').onclick = () => {
  theme = root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('paper-theme', theme) } catch {}
  setTheme();
};
favorite.addEventListener('change', () => {
  if (theme) return;
  root.dataset.theme = favorite.matches ? 'dark' : 'light';
  setTheme();
});

const tabs = $('.tabs');
const expand = $('#expand');
function showTitles(open) {
  expand.setAttribute('aria-expanded', String(open));
}
expand.onclick = () => showTitles(expand.getAttribute('aria-expanded') !== 'true');
tabs.onkeydown = event => {
  if (event.key === 'Escape' && expand.getAttribute('aria-expanded') === 'true') {
    showTitles(false);
    expand.focus();
  }
};
tabs.onfocusout = event => {
  if (!tabs.contains(event.relatedTarget)) showTitles(false);
};

// Keep the same section buttons and settings when the phone rotates.
const mobile = matchMedia('(max-width:700px), (max-width:1020px) and (max-height:500px)');
const menu = $('#lesson-menu');
const openMenu = $('#open-menu');
const credit = $('.credit');
const resetProgress = $('#reset-progress');
const unlockAll = document.createElement('button');
unlockAll.id = 'unlock-all';
unlockAll.className = 'icon';
unlockAll.append($('#lock').content.cloneNode(true));
resetProgress.before(unlockAll);
function layoutNavigation() {
  showTitles(false);
  openMenu.hidden = !mobile.matches;
  if (mobile.matches) {
    const actions = $('.menu-actions');
    actions.before(tabs);
    actions.append($('#theme'), unlockAll, resetProgress, credit);
  } else {
    menu.close();
    $('#lesson').before(tabs);
    $('header').append(unlockAll, resetProgress, $('#theme'));
    $('.notebook').after(credit);
  }
}
mobile.addEventListener('change', layoutNavigation);
if (mobile.matches) layoutNavigation();
openMenu.onclick = () => {
  menu.showModal();
  $('#titles [aria-current]').scrollIntoView({block:'nearest'});
};
async function closeMenu() {
  // Keep the modal and its backdrop visible until the slide finishes.
  menu.inert = true;
  await Promise.allSettled(menu.getAnimations().map(animation => animation.finished));
  menu.close();
  menu.inert = false;
}
$('#close-menu').onclick = closeMenu;
menu.oncancel = event => {
  event.preventDefault();
  closeMenu();
};
menu.onclick = event => {
  if (event.target === menu && event.clientX < menu.getBoundingClientRect().left) closeMenu();
};

// Bend the printed content and the paper together. The map includes the SVG
// filter margins. Red shortens the raised edge, green lifts it off the page.
function bendMap(profile) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const context = canvas.getContext('2d');
  const map = context.createImageData(canvas.width, canvas.height);
  for (let row = 0; row < map.height; row++) {
    const y = 1.5 * (row + .5) / map.height - .25;
    for (let col = 0; col < map.width; col++) {
      const x = 1.3 * (col + .5) / map.width - .15;
      const lift = Math.max(0, profile(x, y));
      const i = 4 * (row * map.width + col);
      map.data[i] = 128 + (x - .5) * 60 * lift;
      map.data[i + 1] = 128 + 108 * lift;
      map.data[i + 3] = 255;
    }
  }
  context.putImageData(map, 0, 0);
  return canvas.toDataURL();
}

const bends = [
  bendMap((x, y) => x ** 3 * (.56 + .58 * y)),
  bendMap((x, y) => (1 - x) ** 4 * (.82 - .36 * y)),
  bendMap((x, y) => Math.sin(x * Math.PI) * (.48 + .48 * y)),
  bendMap((x, y) => (x - .58) ** 2 * (1.5 + 1.8 * y))
];
const sheets = all('section > .note, section > figure, .flow > figure, .flow .editor');
const sheetKey = 'paper-sheets:' + location.pathname;
const sheetIds = new Map(sheets.map((sheet, i) =>
  [sheet, sheet.id || sheet.closest('section').id + ':' + i]));
const landed = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(sheetKey));
  if (Array.isArray(saved)) saved.forEach(id => landed.add(id));
} catch {}
const visibleSheets = new Set();
let placing = null;

function settle(sheet, remember = true) {
  if (remember && (sheet === placing || sheet.matches('.waiting:focus-within'))) {
    landed.add(sheetIds.get(sheet));
    try { localStorage.setItem(sheetKey, JSON.stringify([...landed])) } catch {}
  }
  arrivals.unobserve(sheet);
  visibleSheets.delete(sheet);
  sheet.classList.remove('waiting', 'placing', 'bending');
  if (placing === sheet) placing = null;
}

function placeNext() {
  if (placing || reduce.matches) return;
  // Intersection records can arrive in any order. Read the page top to bottom.
  const sheet = sheets.find(item => visibleSheets.has(item) && !item.closest('[hidden], [inert], .reserved'));
  if (!sheet) return;
  placing = sheet;
  $('#bend-map').setAttribute('href', bends[sheets.indexOf(sheet) % bends.length]);
  sheet.classList.replace('waiting', 'placing');
  sheet.classList.add('bending');

  // Use the landing's clock so a slow first paint cannot flatten the paper early.
  const motion = sheet.getAnimations().find(animation => animation.animationName === 'place-sheet');
  if (!motion) {
    settle(sheet);
    placeNext();
    return;
  }
  const depth = $('#bend-depth').scale;
  const shadow = $('#bend-shadow').slope;
  const lift = Math.min(130, sheet.offsetWidth * .23, sheet.offsetHeight * .52);
  function unbend() {
    if (placing !== sheet) return;
    const t = Math.min(1, motion.currentTime / 560);
    const remaining = (1 - t) ** 2 * (1 + 2 * t);
    depth.baseVal = lift * remaining;
    shadow.baseVal = .24 * remaining;
    if (t < 1) requestAnimationFrame(unbend);
    else sheet.classList.remove('bending');
  }
  unbend();
}

const arrivals = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) {
      if (placing === target) settle(target);
      else visibleSheets.delete(target);
    } else if (target.classList.contains('waiting')) {
      visibleSheets.add(target);
    }
  }
  placeNext();
});
for (const type of ['animationend', 'animationcancel']) {
  document.addEventListener(type, event => {
    if (event.animationName !== 'place-sheet' || event.target !== placing) return;
    settle(placing);
    placeNext();
  });
}
// Keyboard navigation should never have to wait for a visual effect.
document.addEventListener('focusin', event => {
  const sheet = event.target.closest('.waiting, .placing');
  if (sheet && event.target !== sheet) {
    settle(sheet);
    placeNext();
  }
});
function prepareSheets(items) {
  for (const sheet of items) {
    settle(sheet, false);
    if (reduce.matches || landed.has(sheetIds.get(sheet))) continue;
    sheet.classList.add('waiting');
    arrivals.observe(sheet);
  }
}
prepareSheets(sheets);
reduce.addEventListener('change', () => {
  if (reduce.matches) for (const sheet of sheets) settle(sheet);
});

const progressKey = 'paper-checkpoints-v2:' + location.pathname;
const accessKey = 'paper-unlocked:' + location.pathname;
let unlocked = false;
try { unlocked = localStorage.getItem(accessKey) === 'true' } catch {}
const sequential = all('section[data-sequential]');
const stickers = all('.checkpoint-note > .complete');
// Enlarge lettering without adding lines or changing the fixed fold and stamp.
function fitSticker(face) {
  if (!face.offsetWidth) return;
  const text = face.querySelector('.sticker-text');
  text.style.removeProperty('font-size');
  const style = getComputedStyle(face);
  const available = face.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  const lettering = getComputedStyle(text);
  const baseSize = parseFloat(lettering.fontSize);
  if (text.offsetHeight > available) {
    let size = baseSize;
    while (text.offsetHeight > available && size > 12) {
      text.style.fontSize = --size + 'px';
    }
    return;
  }
  const lines = () => Math.round(text.offsetHeight / parseFloat(lettering.lineHeight));
  const maxLines = lines();
  for (let size = 30; size > baseSize; size--) {
    text.style.fontSize = size + 'px';
    if (text.offsetHeight <= available && lines() <= maxLines) return;
  }
  text.style.removeProperty('font-size');
}
const stickerSize = new ResizeObserver(entries => {
  for (const entry of entries) fitSticker(entry.target);
});
document.fonts.ready.then(() => stickers.forEach(button => fitSticker(button.firstElementChild)));
for (const button of stickers) {
  const face = button.firstElementChild;
  const text = document.createElement('span');
  text.className = 'sticker-text';
  while (face.firstChild && !face.firstChild.matches?.('svg')) text.append(face.firstChild);
  face.prepend(text);
  // Responsive padding can change the usable width while the button stays fixed.
  stickerSize.observe(face);
  const point = button.closest('[data-checkpoint]');
  if (point !== button.closest('section').lastElementChild) continue;
  const stamp = document.createElement('span');
  stamp.className = 'stamp';
  stamp.textContent = 'Пройдено!';
  button.before(stamp);
}
const resetSteps = [];
const completed = new Set();
let saved = [];
try {
  const data = JSON.parse(localStorage.getItem(progressKey));
  if (Array.isArray(data)) saved = data;
} catch {}

const links = sections.map((section, index) => {
  const heading = section.querySelector('h2');
  const points = [...section.querySelectorAll('[data-checkpoint]')];
  for (const point of points) {
    if (saved.includes(point.id)) completed.add(point.id);
  }
  section.tabIndex = 0;
  // Scroll keys can activate :focus-visible without moving focus after a click.
  section.onfocus = () => {
    if (!section.matches(':focus-visible')) section.classList.add('pointer-focus');
  };
  section.onpointerdown = () => {
    if (document.activeElement === section) section.classList.add('pointer-focus');
  };
  section.onblur = () => {
    // Switching browser tabs blurs the section but leaves it active in this document.
    if (document.activeElement !== section) section.classList.remove('pointer-focus');
  };
  section.setAttribute('aria-label', heading.textContent);
  const link = document.createElement('button');
  link.setAttribute('aria-controls', section.id);
  link.style.setProperty('--depth', index);
  const badge = document.createElement('span');
  badge.textContent = index + 1;
  const title = document.createElement('span');
  title.textContent = heading.textContent;
  link.append(badge, title);
  heading.prepend(badge.cloneNode(true));
  link.onclick = () => openSection(index);
  $('#titles').append(link);
  const circle = document.createElement('button');
  circle.setAttribute('aria-controls', section.id);
  circle.title = (index + 1) + '. ' + title.textContent;
  circle.setAttribute('aria-label', circle.title);
  circle.append(badge.cloneNode(true));
  circle.onclick = link.onclick;
  const route = $('#route');
  if (index) route.append(document.createElement('span'));
  route.append(circle);
  if (index) circle.append($('#lock').content.cloneNode(true));
  return {link, circle, points};
});

let pageFade;
let pendingReveal;
async function openSection(index, focus = true) {
  if (links[index].circle.disabled) return;
  if (menu.open) await closeMenu();
  const previous = sections.find(section => !section.hidden);
  const next = sections[index];
  const fade = focus && !reduce.matches && previous !== next;
  const opacity = getComputedStyle(previous).opacity;
  pageFade?.cancel();
  pageFade = null;
  previous.inert = false;
  finishReveal();
  showTitles(false);
  if (fade) {
    previous.inert = true;
    const exit = previous.animate({opacity:[opacity, 0]}, {duration:180, easing:'ease-in', fill:'forwards'});
    pageFade = exit;
    await exit.finished.catch(() => {});
    if (pageFade !== exit) return;
    exit.cancel();
    previous.inert = false;
  }
  sections.forEach((section, i) => {
    section.hidden = i !== index;
    for (const button of [links[i].link, links[i].circle]) {
      if (i === index) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    }
  });
  // Hidden sections only accept a scroll position once they have a layout.
  if (next.hasAttribute('data-restart')) {
    next.scrollTop = 0;
    next.removeAttribute('data-restart');
  }
  links[index].link.classList.remove('unlock');
  for (const block of next.querySelectorAll('.table-wrap, pre')) updateTabStop(block);
  links[index].link.scrollIntoView({block:'nearest'});
  if (focus) next.focus({preventScroll:true});
  if (fade && !reduce.matches) pageFade = next.animate({opacity:[0, 1]}, {duration:320, easing:'ease-out'});
  // Returning during a fade can reactivate a sheet without a new intersection.
  placeNext();
}

$('.skip').onclick = event => {
  event.preventDefault();
  $('section:not([hidden])').focus({preventScroll:true});
};

function updateProgress(animate = false) {
  unlockAll.title = unlocked ? 'Вернуть пошаговое прохождение' : 'Открыть все разделы урока';
  unlockAll.setAttribute('aria-label', unlockAll.title);
  unlockAll.classList.toggle('unlocked', unlocked);
  let available = true;
  links.forEach(({link, circle, points}, index) => {
    const unlock = animate && link.hidden && available;
    link.hidden = circle.disabled = !available;
    link.classList.toggle('unlock', unlock);
    circle.classList.toggle('unlock', unlock);
    if (unlock) {
      link.scrollIntoView({block:'nearest'});
      $('#announcement').textContent = 'Открыт раздел ' + circle.title;
    }
    const count = points.filter(point => completed.has(point.id)).length;
    const next = links[index + 1];
    if (!next) return;
    available = unlocked || (available && count === points.length);
    next.circle.previousElementSibling.style.setProperty('--progress', (points.length ? 100 * count / points.length : 100) + '%');
    next.circle.setAttribute('aria-label', available ? next.circle.title :
      next.circle.title + '. Закрыто. Пройдено точек ' + count + ' из ' + points.length);
  });

  // Keep the first unanswered checkpoint and all preceding material visible.
  for (const section of sequential) {
    let blocked = false;
    for (const block of section.children) {
      block.hidden = blocked;
      if (!unlocked && block.hasAttribute('data-checkpoint') && (!completed.has(block.id) ||
          block.matches('.checkpoint-note:has(> .complete[aria-disabled]:not([hidden]))'))) blocked = true;
    }
  }
  for (const button of stickers) {
    const done = completed.has(button.closest('[data-checkpoint]').id);
    if (!done) button.removeAttribute('aria-disabled');
    // Keep the imprint under the lifted corner, but announce it only after completion.
    button.parentElement.querySelector('.stamp')?.setAttribute('aria-hidden', String(!done));
    const expanded = done || (unlocked && button.hasAttribute('aria-controls'));
    button.hidden = expanded && !button.hasAttribute('aria-disabled');
    if (button.hasAttribute('aria-controls')) button.setAttribute('aria-expanded', String(expanded));
  }
}
updateProgress();
openSection(0, false);

function saveProgress() {
  try { localStorage.setItem(progressKey, JSON.stringify([...completed])) } catch {}
}

function showBlocks(blocks) {
  let fade;
  for (const block of blocks) {
    block.classList.remove('reserved');
    // Paper inserts have their own placement animation.
    if (!reduce.matches && !block.matches('.waiting,.placing')) {
      fade = block.animate({opacity:[0, 1]}, {duration:300, easing:'ease-out'});
    }
  }
  placeNext();
  return fade;
}

function finishReveal() {
  if (!pendingReveal) return;
  const {blocks, frame, step} = pendingReveal;
  pendingReveal = null;
  cancelAnimationFrame(frame);
  cancelAnimationFrame(step);
  showBlocks(blocks);
}

// Wheel input takes over the scroll, but leaves the reveal in reading order.
document.addEventListener('wheel', () => {
  if (!pendingReveal?.frame) return;
  cancelAnimationFrame(pendingReveal.frame);
  pendingReveal.frame = null;
  if (!pendingReveal.blocks.length) pendingReveal = null;
}, {capture:true, passive:true});
for (const type of ['pointerdown', 'keydown']) {
  document.addEventListener(type, finishReveal, {capture:true, passive:true});
}
reduce.addEventListener('change', () => {
  if (reduce.matches) {
    finishReveal();
    pageFade?.finish();
  }
});

function revealAfter(point) {
  if (unlocked) return;
  const section = point.parentElement;
  const target = point.nextElementSibling;
  if (!target || target.hidden || section.hidden || section.inert) return;
  finishReveal();
  const blocks = [];
  for (let block = target; block && !block.hidden; block = block.nextElementSibling) {
    blocks.push(block);
    block.classList.add('reserved');
  }
  const reveal = pendingReveal = {blocks};
  const start = section.scrollTop;
  const offset = target.getBoundingClientRect().top - section.getBoundingClientRect().top;
  const end = Math.min(section.scrollHeight - section.clientHeight,
    Math.max(start, start + offset - section.clientHeight * .2));
  const started = performance.now();
  const duration = Math.min(650, 280 + (end - start) * .5);
  // Keep the separator in the reveal, but send keyboard focus to its heading.
  const focus = target.matches('hr') && blocks[1]?.matches('h3,h4') ? blocks[1] : target;
  function nextBlock() {
    if (pendingReveal !== reveal) return;
    const block = blocks.shift();
    const group = [block];
    if (block.matches('hr') && blocks[0]?.matches('h3,h4')) group.push(blocks.shift());
    const fade = showBlocks(group);
    if (blocks.length) {
      // Wait for the actual paper landing, whose duration depends on the sheet.
      // Offscreen sheets will land when they enter the viewport.
      function waitForLanding() {
        const landing = block.getAnimations().find(a => a.animationName === 'place-sheet');
        if (landing) landing.finished.then(nextBlock, nextBlock);
        else if (block.matches('.waiting') && (visibleSheets.has(block) || reveal.frame)) {
          reveal.step = requestAnimationFrame(waitForLanding);
        } else nextBlock();
      }
      if (fade) fade.finished.then(nextBlock, nextBlock);
      else reveal.step = requestAnimationFrame(waitForLanding);
    } else if (!reveal.frame) pendingReveal = null;
  }
  if (!reduce.matches && end !== start) reveal.frame = requestAnimationFrame(scroll);
  if (reduce.matches) finishReveal();
  else nextBlock();
  if (focus.matches('form')) $('#announcement').textContent = 'Открыт следующий вопрос';
  else {
    focus.tabIndex = -1;
    focus.focus({preventScroll:true});
  }
  if (reduce.matches) section.scrollTop = end;
  function scroll(now) {
    const t = Math.max(0, Math.min(1, (now - started) / duration));
    section.scrollTop = start + (end - start) * t * t * (3 - 2 * t);
    if (t < 1) reveal.frame = requestAnimationFrame(scroll);
    else {
      reveal.frame = null;
      if (!blocks.length) pendingReveal = null;
    }
  }
}

function advance(point) {
  if (!point?.hasAttribute('data-checkpoint') || completed.has(point.id)) return;
  // Submissions are validated before grading and may finish on another page.
  if (!point.matches('form') && point.closest('[hidden]')) return;
  completed.add(point.id);
  saveProgress();
  updateProgress(true);
  if (!point.matches('.checkpoint-note') && point.parentElement.hasAttribute('data-sequential')) revealAfter(point);
}
// A lesson-specific demonstration signals only its own explicit checkpoint.
for (const point of all('[data-checkpoint="custom"]')) {
  point.addEventListener('lesson-complete', () => advance(point));
  resetSteps.push(() => point.dispatchEvent(new Event('lesson-reset')));
}
for (const button of stickers) {
  button.onclick = async () => {
    if (button.closest('[hidden]') || button.hasAttribute('aria-disabled')) return;
    const point = button.closest('[data-checkpoint]');
    const section = button.closest('section');
    const next = sections.indexOf(section) + 1;
    // Save immediately, keeping the note on the page until it lifts away.
    button.setAttribute('aria-disabled', 'true');
    const lift = button.getAnimations().find(animation => animation.animationName === 'lift-note');
    advance(point);
    // A manual page change or lesson reset cancels the pending jump.
    const finished = !lift || await lift.finished.then(() => true, () => false);
    const atEnd = section.lastElementChild === point;
    if (finished && completed.has(point.id) && !section.hidden && !section.inert && atEnd && sections[next]) {
      await openSection(next);
    }
    button.removeAttribute('aria-disabled');
    const done = completed.has(point.id);
    if (!atEnd && done && section.hasAttribute('data-sequential')) {
      // Show the next blocks before hiding the sticker to avoid clamping scrollTop.
      updateProgress();
      revealAfter(point);
    } else button.hidden = done;
  };
}
function setUnlocked(value) {
  unlocked = value;
  try {
    if (unlocked) localStorage.setItem(accessKey, 'true');
    else localStorage.removeItem(accessKey);
  } catch {}
}
unlockAll.onclick = () => {
  finishReveal();
  setUnlocked(!unlocked);
  updateProgress();
  if (!unlocked) {
    const current = sections.findIndex(section => !section.hidden);
    const last = links.findLastIndex(({circle}) => !circle.disabled);
    if (current > last || sections[current].inert) openSection(Math.min(current, last), false);
  }
  $('#announcement').textContent = unlocked ? 'Все разделы урока открыты' : 'Включено пошаговое прохождение';
};
const resetDialog = $('#reset-dialog');
resetProgress.onclick = () => resetDialog.showModal();
$('#cancel-reset').onclick = () => resetDialog.close();
$('#confirm-reset').onclick = () => {
  finishReveal();
  resetDialog.close();
  setUnlocked(false);
  completed.clear();
  try { localStorage.removeItem(progressKey) } catch { saveProgress() }
  for (const form of all('form.question')) form.reset();
  for (const reset of resetSteps) reset();
  landed.clear();
  try { localStorage.removeItem(sheetKey) } catch {}
  prepareSheets(sheets);
  for (const section of sections) section.setAttribute('data-restart', '');
  updateProgress();
  openSection(0);
  $('#announcement').textContent = 'Прогресс урока сброшен';
};

function addSteps(block, template, first, last, render) {
  const point = block.closest('[data-checkpoint=""]');
  const controls = $(template).content.firstElementChild.cloneNode(true);
  block.append(controls);
  const back = controls.querySelector('.back');
  const next = controls.querySelector('.next');
  const status = controls.querySelector('[role=status]');
  let step;
  function show(value) {
    step = value;
    back.disabled = step === first;
    next.disabled = step === last;
    const detail = render(step);
    status.textContent = step + ' из ' + last + (detail ? ' · ' + detail : '');
  }
  back.onclick = () => {
    show(step - 1);
    if (back.disabled) next.focus({preventScroll:true});
  };
  next.onclick = () => {
    show(step + 1);
    if (next.disabled) {
      back.focus({preventScroll:true});
      advance(point);
    }
  };
  resetSteps.push(() => show(first));
  show(completed.has(point?.id) ? last : first);
}

for (const figure of all('[data-diagram]')) {
  if (figure.dataset.template) {
    figure.prepend(document.getElementById(figure.dataset.template).content.cloneNode(true));
  }
  const mode = figure.dataset.diagram;
  if (mode === 'static') continue;
  const steps = [...figure.querySelectorAll('[data-step]')];
  const labels = [...figure.querySelectorAll('[data-step-label]')];
  function highlight(step) {
    steps.forEach((item, i) => item.classList.toggle('active', i === step - 1));
    labels.forEach(item => item.classList.toggle('active', Number(item.dataset.stepLabel) === step));
    return labels.find(item => Number(item.dataset.stepLabel) === step)?.textContent;
  }
  if (mode === 'manual') {
    addSteps(figure, '#steps', 1, steps.length, highlight);
    continue;
  }
  let current = 1;
  let interval, delay, visible = false;
  highlight(current);
  function syncAnimation() {
    clearInterval(interval);
    clearTimeout(delay);
    if (!visible || document.hidden || reduce.matches || sheet.matches('.waiting,.placing')) return;
    delay = setTimeout(() => {
      interval = setInterval(() => {
        current = current % steps.length + 1;
        highlight(current);
      }, 1500);
    }, 300);
  }
  const sheet = figure.closest('.note') || figure;
  new MutationObserver(syncAnimation).observe(sheet, {attributes:true, attributeFilter:['class']});
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(figure);
  document.addEventListener('visibilitychange', syncAnimation);
  reduce.addEventListener('change', syncAnimation);
  syncAnimation();
}

// Set up after diagram templates have supplied their static artwork.
function setupImageViewer(viewer) {
  if (!viewer) return;
  const stage = viewer.querySelector('.image-stage');
  const detail = viewer.querySelector('.image-detail');
  const shade = viewer.querySelector('.image-shade');
  const close = viewer.querySelector('.image-close');
  const timing = {duration:240, easing:'cubic-bezier(.22,.7,.25,1)'};
  let trigger, closing = false;

  // Only the backdrop and close control fade. Keep the picture fully opaque.
  function transition(opening) {
    for (const layer of [shade, close]) {
      const from = opening ? 0 : Number(getComputedStyle(layer).opacity);
      layer.getAnimations().forEach(animation => animation.cancel());
      layer.animate({opacity:[from, opening ? 1 : 0]}, {...timing, fill:'forwards'});
    }

    // Preserve the notebook's clipping when only part of the picture is visible.
    const page = trigger.closest('section').getBoundingClientRect();
    const area = stage.getBoundingClientRect();
    const edges = [page.top - area.top, area.right - page.right,
                   area.bottom - page.bottom, page.left - area.left];
    const sheet = 'inset(' + edges.map(edge => edge + 'px').join(' ') + ')';
    const screen = `inset(-${area.top}px 0px)`;
    const current = getComputedStyle(stage).clipPath;
    stage.getAnimations().forEach(animation => animation.cancel());
    const start = opening ? sheet : current === 'none' ? screen : current;
    stage.animate({clipPath:[start, opening ? screen : sheet]}, {...timing, fill:opening ? 'none' : 'forwards'});
  }

  function move(from, destination) {
    detail.getAnimations().forEach(animation => animation.cancel());
    const base = detail.getBoundingClientRect();
    function transform(rect) {
      const x = rect.left + rect.width / 2 - base.left - base.width / 2;
      const y = rect.top + rect.height / 2 - base.top - base.height / 2;
      return `translate(${x}px,${y}px) scale(${rect.width / base.width})`;
    }
    return detail.animate([
      {transform:transform(from)},
      {transform:transform(destination || base)}
    ], {...timing, fill:destination ? 'forwards' : 'none'});
  }

  for (const figure of all('#lesson figure[data-viewer]')) {
    if (figure.dataset.diagram && figure.dataset.diagram !== 'static') continue;
    const image = figure.querySelector(':scope > :is(img, svg, .sketch)');
    if (!image || figure.closest('button, a, label, .options') ||
        image.querySelector('a, button, input, [tabindex]')) continue;
    const visual = image.querySelector('svg') || image;
    const label = visual.alt || visual.getAttribute('aria-label') ||
      figure.querySelector('figcaption')?.textContent || 'Изображение';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'image-open';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'Рассмотреть — ' + label);
    image.replaceWith(button);
    button.append(image);

    button.onclick = () => {
      const bounds = image.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      trigger = button;
      // Reserve the original space while moving the actual image into the dialog.
      button.style.aspectRatio = bounds.width / bounds.height;
      detail.style.setProperty('--ratio', bounds.width / bounds.height);
      viewer.setAttribute('aria-label', label);
      detail.replaceChildren(image);
      viewer.showModal();
      if (!reduce.matches) {
        transition(true);
        move(bounds);
      }
    };
  }

  async function dismiss() {
    if (closing) return;
    closing = true;
    if (!reduce.matches) {
      const current = detail.getBoundingClientRect();
      transition(false);
      await move(current, trigger.getBoundingClientRect()).finished.catch(() => {});
    }
    trigger.append(detail.firstElementChild);
    trigger.style.removeProperty('aspect-ratio');
    viewer.close();
    for (const layer of [shade, close, stage, detail]) {
      layer.getAnimations().forEach(animation => animation.cancel());
    }
    trigger.focus({preventScroll:true});
    closing = false;
  }
  viewer.oncancel = event => { event.preventDefault(); dismiss(); };
  detail.onclick = dismiss;
  close.onclick = dismiss;
  viewer.onclick = event => {
    if (event.target === viewer || event.target === stage) dismiss();
  };
}
setupImageViewer($('#image-viewer'));

for (const walk of all('.walk')) {
  const lines = [...walk.querySelectorAll('[data-output]')];
  const output = walk.querySelector('.terminal pre');
  output.style.minHeight = lines.length + 'lh';
  addSteps(walk.querySelector('.editor'), '#code-steps', 0, lines.length, step => {
    lines.forEach((line, index) => line.classList.toggle('active', index === step - 1));
    output.textContent = lines.slice(0, step).map(line => line.dataset.output).join('\n');
    return lines[step - 1]?.dataset.output;
  });
}

// Round once, after all credit and penalties have been combined.
function points(correct, total, mistakes = 0, distractors = 0) {
  const raw = distractors
    ? 12 * (correct * distractors - mistakes * total) / (total * distractors)
    : 12 * correct / total;
  return Math.max(1, Math.min(12, Math.floor(raw)));
}

function result(form, grade) {
  const status = form.querySelector('.feedback');
  const scored = typeof grade === 'number';
  const verdict = scored ? (grade === 12 ? 'right' : grade >= 7 ? 'partial' : 'wrong')
    : (grade ? 'right' : 'wrong');
  const labels = {right:'Верно', partial:'Почти', wrong:'Неверно'};
  status.dataset.verdict = verdict;
  if (scored) {
    const score = document.createElement('small');
    score.textContent = grade + ' из 12 баллов';
    status.replaceChildren(labels[verdict] + ' ', score);
  } else {
    status.textContent = labels[verdict];
  }
}

function question(form, check, reset = () => {}, {reviewed, onReview} = {}) {
  const action = form.querySelector('.answer button');
  const label = action.firstElementChild;
  const status = form.querySelector('.feedback');
  const controls = form.querySelectorAll('input, button[type=button]:not(.image-open)');
  const answers = () => [...form.querySelectorAll(
    '.options label, [data-answer], [data-group], [data-bin] > span, [data-pair], .sequence li'
  )];
  let animations = [];

  // Use the current reading order, including shuffled answers and moved slips.
  async function stagger(items, frames, duration, interval) {
    const batch = items.map((item, index) => item.animate(frames, {
      duration, delay:index * interval, easing:'ease-out', fill:'both'
    }));
    animations = batch;
    action.setAttribute('aria-disabled', 'true');
    await Promise.allSettled(batch.map(animation => animation.finished));
    if (animations !== batch) return false; // The whole lesson was reset.
    stopAnimations();
    return true;
  }

  function stopAnimations() {
    for (const animation of animations) animation.cancel();
    animations = [];
    action.removeAttribute('aria-disabled');
  }

  function review() {
    form.classList.add('reviewing');
    action.dataset.previous = label.textContent;
    label.textContent = 'Сбросить';
    for (const control of controls) control.disabled = true;
    return check();
  }

  form.autocomplete = 'off';
  // Rebuild feedback without submitting, moving focus or advancing a checkpoint.
  if (reviewed) result(form, review());
  form.onreset = () => {
    stopAnimations();
    form.classList.remove('reviewing');
    label.textContent = 'Ответить';
    for (const control of controls) control.disabled = false;
    form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
    form.querySelectorAll('.correction').forEach(mark => mark.remove());
    status.textContent = '';
    delete status.dataset.verdict;
    reset();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.closest('[hidden]') || animations.length) return;
    action.focus({preventScroll:true});
    if (!form.classList.contains('reviewing')) {
      const grade = review();
      const marks = [...form.querySelectorAll('.correction')];
      if (!reduce.matches && marks.length) {
        const written = await stagger(marks, {clipPath:['inset(0 100% 0 0)', 'inset(0)']}, 200, 135);
        if (!written) return;
      }
      result(form, grade);
      onReview?.();
      const reveal = form.nextElementSibling?.hidden;
      if (form.dataset.checkpoint === '' ||
          (form.dataset.checkpoint === 'correct' && (grade === true || grade === 12))) advance(form);
      if (!reveal && document.activeElement === action) action.parentElement.scrollIntoView({block:'nearest'});
    } else {
      if (!reduce.matches) {
        const erased = await stagger([status, ...answers(), action], {
          opacity:[1, 0], translate:['0', '0 -4px']
        }, 160, 65);
        if (!erased) return;
      }
      form.reset();
      if (!reduce.matches) {
        for (const control of controls) control.disabled = true;
        const restored = await stagger([...answers(), action], {
          opacity:[0, 1], translate:['0 4px', '0']
        }, 180, 65);
        if (!restored) return;
        for (const control of controls) control.disabled = false;
      }
      if (document.activeElement !== action) return;
      const first = form.querySelector('input, button[type=button]:enabled:not(.copy,.image-open)');
      first.focus({preventScroll:true});
      first.scrollIntoView({block:'nearest', behavior:reduce.matches ? 'instant' : 'smooth'});
    }
  };
}

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showMark(item, correct, selected = true) {
  const sign = document.createElement('span');
  sign.className = 'correction';
  sign.dataset.correct = correct;
  sign.setAttribute('role', 'img');
  sign.setAttribute('aria-label', correct ? 'Правильно' : 'Неправильно');
  sign.textContent = selected ? (correct ? '✓' : '✗') : (correct ? '+' : '−');
  item.prepend(sign);
}

function loadChoices(key, captions) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(data?.order) || data.order.length !== captions.length ||
        !Array.isArray(data.checked) || typeof data.reviewed !== 'boolean') return;
    // Ignore stale choices if the lesson author changed or reordered the options.
    const positions = new Set(data.order);
    if (captions.every((text, i) => positions.has(i) && data.captions?.[i] === text &&
        typeof data.checked[i] === 'boolean')) return data;
  } catch {}
}

for (const form of all('form.question:has(.options)')) {
  const list = form.querySelector('.options');
  const options = [...list.querySelectorAll('input')];
  // Use source positions, since display letters change on every retry.
  const labels = [...list.children];
  const indices = labels.map((_, index) => index);
  const captions = labels.map(label => label.textContent.trim());
  const key = 'paper-choices:' + location.pathname + '#' + (form.id || sheetIds.get(form));
  const saved = loadChoices(key, captions);
  let order = saved?.order ?? shuffled(indices);
  function saveChoices(reviewed) {
    const checked = options.map(input => input.checked);
    try {
      localStorage.setItem(key, JSON.stringify({order, captions, checked, reviewed}));
    } catch {}
  }
  list.addEventListener('change', () => saveChoices(false));

  // Older lessons nest the illustration and caption in one span.
  const illustrated = !!list.querySelector('img,svg');
  list.classList.remove('pictures');
  list.classList.toggle('illustrated', illustrated);
  for (const label of labels) {
    const ring = document.createElement('span');
    ring.className = 'choice-ring';
    const value = document.createElement('span');
    value.className = 'choice-value';
    const input = label.querySelector('input');
    const picture = label.querySelector('img,svg');
    if (picture) label.insertBefore(picture, input);
    const caption = illustrated ? value : document.createElement('span');
    while (input.nextSibling) caption.append(input.nextSibling);
    if (illustrated) label.classList.add('slip');
    else label.append(caption);
    ring.append(value, $('#oval').content.cloneNode(true));
    input.after(ring);
  }
  function displayOptions() {
    list.append(...order.map(i => labels[i]));
    if (illustrated) return;
    // Letters belong to display positions, even after retrying a question.
    [...list.children].forEach((label, index) => {
      let letter = '';
      for (let n = index + 1; n; n = Math.floor((n - 1) / 26)) {
        letter = String.fromCharCode(65 + (n - 1) % 26) + letter;
      }
      label.querySelector('.choice-value').textContent = letter;
    });
  }
  displayOptions();
  if (saved) options.forEach((input, i) => input.checked = saved.checked[i]);
  const correct = options.filter(input => input.hasAttribute('data-correct'));
  question(form, () => {
    for (const input of options) {
      showMark(input.nextElementSibling, correct.includes(input), input.checked);
    }
    const hits = correct.filter(input => input.checked).length;
    if (options[0].type === 'radio') return hits === 1;
    const mistakes = options.filter(input => input.checked).length - hits;
    return points(hits, correct.length, mistakes, options.length - correct.length);
  }, () => {
    try { localStorage.removeItem(key) } catch {}
    order = shuffled(indices);
    displayOptions();
  }, {reviewed:saved?.reviewed, onReview:() => saveChoices(true)});
}

for (const form of all('form.question:has([data-answer])')) {
  const mark = form.querySelector('[data-answer]');
  question(form, () => {
    const correct = mark.value.trim() === mark.dataset.answer;
    if (!correct) mark.setAttribute('aria-invalid', 'true');
    return correct;
  });
}

// Preview the drop without moving the actual answers until release.
function placements(form, source, target, move) {
  const items = [...form.querySelectorAll(source)];
  const destinations = () => [...form.querySelectorAll(target)];
  const sequence = form.querySelector('.sequence');
  const status = form.querySelector('.feedback');
  const section = form.closest('section');
  let drag;

  function copy(item, name) {
    const slip = document.createElement('span');
    slip.className = 'slip ' + name;
    slip.setAttribute('aria-hidden', 'true');
    slip.textContent = item.textContent;
    return slip;
  }

  // Track the visible piece of paper even when a preview stands in for its button.
  function visible(item) {
    if (item === drag?.item) return drag.floating || drag.preview || item;
    if (item === drag?.partner) return drag.swap;
    return item;
  }

  function positions() {
    if (reduce.matches) return;
    return items.map(item => {
      const paper = visible(item);
      const rect = paper.getBoundingClientRect();
      const start = {x:rect.x + rect.width / 2, y:rect.y + rect.height / 2, width:paper.offsetWidth};
      if (paper.matches('.floating,.held')) {
        const {rotate, scale, filter} = getComputedStyle(paper);
        start.lift = {rotate, scale, filter};
      }
      return start;
    });
  }

  function settlePapers(before) {
    if (!before) return;
    const timing = {id:'slide-paper', duration:200, easing:'cubic-bezier(.2,.75,.35,1)'};
    items.forEach((item, index) => {
      const paper = visible(item);
      if (paper === drag?.floating) return;
      for (const motion of paper.getAnimations({subtree:true})) if (motion.id === timing.id) motion.cancel();
      const rect = paper.getBoundingClientRect();
      const from = before[index];
      const dx = from.x - rect.x - rect.width / 2;
      const dy = from.y - rect.y - rect.height / 2;
      if (!paper.offsetWidth) return;
      // Only the paper changes width when it fills a column. Keep the lettering intact.
      if (from.width !== paper.offsetWidth) {
        paper.animate([{scale:`${from.width / paper.offsetWidth} 1`}, {scale:'1'}],
          {...timing, pseudoElement:'::before'});
      }
      if (from.lift || Math.abs(dx) + Math.abs(dy) >= 1) {
        paper.animate([{transform:`translate(${dx}px,${dy}px)`, ...from.lift}, {transform:'none'}], timing);
      }
    });
  }

  function clearPreview() {
    form.querySelectorAll('.ghost').forEach(ghost => ghost.remove());
    if (sequence) drag.item.parentElement.style.removeProperty('grid-row');
    drag.destination?.classList.remove('receiving');
    drag.destination = null;
    drag.preview = drag.partner = drag.swap = null;
  }

  function preview(destination) {
    const {item} = drag;
    if (destination === item.parentElement) destination = null;
    if (destination === drag.destination) return;
    const before = positions();
    clearPreview();
    if (drag.keyboard) {
      item.classList.toggle('held', !destination);
      item.classList.toggle('lifted', !!destination);
    }
    if (!destination) {
      if (drag.keyboard) status.textContent = 'Исходная позиция';
      settlePapers(before);
      return;
    }
    drag.destination = destination;
    drag.preview = copy(item, drag.keyboard ? 'ghost held' : 'ghost slot');
    if (sequence) {
      // Let grid flow the other rows around the preview. DOM order stays stable until drop.
      const row = item.parentElement;
      const position = destinations().indexOf(destination) + 1;
      row.style.gridRow = position;
      row.append(drag.preview);
      settlePapers(before);
      if (drag.keyboard) {
        status.textContent = 'Позиция ' + position;
        row.scrollIntoView({block:'nearest'});
      }
      return;
    }
    destination.classList.add('receiving');
    drag.partner = destination.querySelector('[data-color]');
    if (drag.partner) {
      drag.swap = copy(drag.partner, 'ghost');
      item.parentElement.append(drag.swap);
    }
    destination.append(drag.preview);
    settlePapers(before);
    if (drag.keyboard) {
      status.textContent = 'Переместить к ' + destination.firstElementChild.textContent;
      destination.scrollIntoView({block:'nearest'});
    }
  }

  function finish(drop) {
    if (!drag) return;
    const {item, destination, floating, frame, keyboard} = drag;
    const before = positions();
    cancelAnimationFrame(frame);
    clearPreview();
    floating?.remove();
    item.classList.remove('lifted', 'held');
    drag = null;
    status.textContent = '';
    if (drop && destination) {
      move(item, destination);
      if (keyboard) status.textContent = sequence
        ? 'Лист перемещён на позицию ' + (destinations().indexOf(item.parentElement) + 1)
        : 'Карточка перемещена к ' + destination.firstElementChild.textContent;
    }
    if (drop) item.focus({preventScroll:!keyboard});
    settlePapers(before);
  }

  function locate() {
    const {x, y} = drag;
    if (sequence) {
      const {left, right, top, bottom, height} = sequence.getBoundingClientRect();
      if (x < left || x > right || y < top || y >= bottom) return preview(null);
      // Hit-test fixed slots, including the gaps, even when the preview shifts a row.
      const rows = destinations();
      return preview(rows[Math.floor((y - top) * rows.length / height)]);
    }
    const zone = document.elementFromPoint(x, y)?.closest(target);
    preview(form.contains(zone) ? zone : null);
  }

  function scroll() {
    const {top, bottom} = section.getBoundingClientRect();
    const step = drag.y < top + 36 ? -9 : drag.y > bottom - 36 ? 9 : 0;
    if (!step) return;
    const previous = section.scrollTop;
    section.scrollTop += step;
    if (section.scrollTop === previous) return;
    locate();
    drag.frame = requestAnimationFrame(scroll);
  }

  for (const item of items) {
    item.classList.add('slip');
    item.setAttribute('aria-describedby', 'drag-help');
    item.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0 || drag || item.disabled) return;
      item.focus({preventScroll:true});
      item.setPointerCapture(event.pointerId);
      const {left, top, width, height} = item.getBoundingClientRect();
      const x = event.clientX, y = event.clientY;
      const grabX = x - left, grabY = y - top;
      const floating = copy(item, 'floating');
      const {fontSize, padding} = getComputedStyle(item);
      // Pivot at the actual grab point, keeping even a long sheet at its full size.
      const tilt = (0.5 - grabX / width) * 6;
      Object.assign(floating.style, {
        width:width + 'px', height:height + 'px', fontSize, padding,
        translate:`${left}px ${top}px`, transformOrigin:`${grabX}px ${grabY}px`,
        rotate:reduce.matches ? 'none' : tilt + 'deg'
      });
      document.body.append(floating);
      item.classList.add('lifted');
      drag = {item, floating, grabX, grabY, tilt, id:event.pointerId, x, y, destination:null};
    };
    item.onpointermove = event => {
      if (drag?.id !== event.pointerId) return;
      const {clientX:x, clientY:y} = event;
      if (!drag.moved) {
        if (Math.hypot(x - drag.x, y - drag.y) < 5) return;
        drag.moved = true;
      }
      const style = drag.floating.style;
      style.translate = `${x - drag.grabX}px ${y - drag.grabY}px`;
      if (!reduce.matches) style.rotate = drag.tilt + Math.max(-3, Math.min(3, (x - drag.x) / 4)) + 'deg';
      drag.x = x;
      drag.y = y;
      locate();
      cancelAnimationFrame(drag.frame);
      scroll();
    };
    item.onpointerup = event => {
      if (drag?.id !== event.pointerId) return;
      if (drag.moved) {
        drag.x = event.clientX;
        drag.y = event.clientY;
        locate();
      }
      finish(drag.moved);
    };
    item.onpointercancel = item.onlostpointercapture = event => {
      if (drag?.id === event.pointerId) finish(false);
    };
    item.onkeydown = event => {
      if (event.key === 'Escape') return finish(false);
      if (drag && !drag.keyboard) return;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (event.repeat) return;
        if (drag) return finish(true);
        drag = {item, keyboard:true, index:destinations().indexOf(item.parentElement)};
        item.classList.add('held');
        status.textContent = 'Выберите место стрелками. Пробел — отпустить.';
      } else if (drag && event.key.startsWith('Arrow')) {
        event.preventDefault();
        const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
        const zones = destinations();
        const count = zones.length;
        if (drag.index < 0 && step < 0) drag.index = 0;
        drag.index = sequence ? Math.max(0, Math.min(count - 1, drag.index + step))
          : (drag.index + count + step) % count;
        preview(zones[drag.index]);
      }
    };
    item.onblur = () => { if (drag?.keyboard) finish(false) };
  }
  window.addEventListener('blur', () => finish(false));
  return () => finish(false);
}

function gradeItems(items, matches, markTarget = item => item) {
  let correct = 0;
  items.forEach((item, index) => {
    const match = matches(item, index);
    showMark(markTarget(item), match);
    if (match) correct++;
  });
  return points(correct, items.length);
}

for (const groups of all('form.question:has(.bins)')) {
  const groupItems = [...groups.querySelectorAll('[data-group]')];
  const clearGroup = placements(groups, '[data-group]', '[data-bin]', (item, bin) => bin.append(item));
  question(groups, () => {
    clearGroup();
    return gradeItems(groupItems, item => item.dataset.group === item.parentElement.dataset.bin);
  }, () => groups.querySelector('.pool').append(...groupItems));
}

for (const pairs of all('form.question:has(.matches)')) {
  const matches = pairs.querySelector('.matches');
  const rows = [...matches.children];
  const colors = [...pairs.querySelectorAll('[data-color]')];
  function shufflePairs() {
    matches.append(...shuffled(rows));
    const slips = shuffled(colors);
    [...matches.children].forEach((row, i) => row.append(slips[i]));
  }
  shufflePairs();
  const clearPair = placements(pairs, '[data-color]', '[data-pair]', (item, row) => {
    const original = item.parentElement;
    if (row === original) return;
    original.append(row.querySelector('[data-color]'));
    row.append(item);
  });
  question(pairs, () => {
    clearPair();
    return gradeItems(rows,
      row => row.dataset.pair === row.querySelector('[data-color]').dataset.color,
      row => row.firstElementChild);
  }, shufflePairs);
}

for (const order of all('form.question:has(.sequence)')) {
  const sequence = order.querySelector('.sequence');
  const clearOrder = placements(order, '.sequence button', '.sequence li', (item, destination) => {
    const row = item.parentElement;
    if (row.compareDocumentPosition(destination) & Node.DOCUMENT_POSITION_FOLLOWING) destination.after(row);
    else destination.before(row);
  });
  function shuffleSequence() {
    clearOrder();
    sequence.append(...shuffled(sequence.children));
  }
  shuffleSequence();
  question(order, () => {
    clearOrder();
    return gradeItems([...sequence.children],
      (row, index) => Number(row.dataset.position) === index + 1, row => row.firstElementChild);
  }, shuffleSequence);
}

// Only add a tab stop when a table or code block actually scrolls sideways.
function updateTabStop(block) {
  if (block.scrollWidth > block.clientWidth) block.tabIndex = 0;
  else block.removeAttribute('tabindex');
}
const overflow = new ResizeObserver(entries => {
  for (const entry of entries) updateTabStop(entry.target);
});
for (const block of all('.table-wrap, pre')) overflow.observe(block);

let timer;
for (const editor of all('.editor')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'primary copy';
  button.title = 'Скопировать код';
  button.setAttribute('aria-label',button.title);
  button.innerHTML = '<svg><use href="#copy"/></svg>';
  button.onclick = async () => {
    const code = editor.querySelector('pre code');
    let success = true;
    try { await navigator.clipboard.writeText(code.textContent) }
    catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      success = document.execCommand('copy');
      if (success) selection.removeAllRanges();
    }
    const toast = $('.toast');
    toast.classList.add('visible');
    toast.textContent = success ? 'Код скопирован' : 'Скопируйте выделенный код вручную';
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('visible'), 2100);
  };
  (editor.querySelector('.editor-actions') || editor).append(button);
}
})();
