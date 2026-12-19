'use strict';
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

const checkpoints = all('[data-checkpoint]');
const gated = $('#checkpoints').nextElementSibling;
const links = sections.map((section, index) => {
  const heading = section.querySelector('h2');
  section.tabIndex = 0;
  section.setAttribute('aria-label', heading.textContent);
  const link = document.createElement('button');
  link.setAttribute('aria-controls', section.id);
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
  if (section === gated) circle.append($('#lock').content.cloneNode(true));
  return {link, circle};
});

function openSection(index, focus = true) {
  if (links[index].circle.disabled) return;
  sections.forEach((section, i) => {
    section.hidden = i !== index;
    for (const button of [links[i].link, links[i].circle]) {
      if (i === index) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    }
  });
  showTitles(false);
  links[index].link.scrollIntoView({block:'nearest'});
  if (focus) sections[index].focus({preventScroll:true});
}
openSection(0, false);
$('.skip').onclick = event => {
  event.preventDefault();
  $('section:not([hidden])').focus({preventScroll:true});
};

const resetSteps = [];
const progressKey = 'paper-checkpoints-v1:' + location.pathname;
let passed = 0;
try {
  const saved = Number(localStorage.getItem(progressKey));
  if (Number.isInteger(saved) && saved >= 0 && saved <= checkpoints.length) passed = saved;
} catch {}

function updateProgress(animate = false) {
  checkpoints.forEach((point, index) => {
    point.hidden = index > passed;
    point.classList.toggle('passed', index < passed);
  });
  $('#open-diagram').disabled = passed > 0;
  $('#open-diagram span').textContent = passed > 0 ? 'Схема открыта' : 'Открыть схему';
  $('#open-diagram').setAttribute('aria-expanded', String(passed > 0));
  const complete = passed === checkpoints.length;
  $('.finish').hidden = !complete;
  const {link, circle} = links[sections.indexOf(gated)];
  const line = circle.previousElementSibling;
  line.style.setProperty('--progress', (100 * passed / checkpoints.length) + '%');
  circle.disabled = link.hidden = !complete;
  circle.setAttribute('aria-label', complete ? circle.title :
    circle.title + '. Закрыто. Пройдено точек ' + passed + ' из ' + checkpoints.length);
  circle.classList.toggle('unlock', animate && complete);
  link.classList.toggle('unlock', animate && complete);
  if (animate && complete) link.scrollIntoView({block:'nearest'});
}
updateProgress();

function advance(point) {
  if (!point || checkpoints[passed] !== point) return;
  passed++;
  try { localStorage.setItem(progressKey, String(passed)) } catch {}
  updateProgress(true);
  const target = checkpoints[passed] || $('.finish');
  target.classList.add('reveal');
  target.tabIndex = -1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest', behavior:reduce.matches ? 'instant' : 'smooth'});
}
$('#open-diagram').onclick = () => advance(checkpoints[0]);
$('#reset').onclick = () => {
  try { localStorage.removeItem(progressKey) } catch {}
  passed = 0;
  updateProgress();
  for (const reset of resetSteps) reset();
  $('#open-diagram').focus();
};

function addSteps(block, first, last, render) {
  const point = block.closest('[data-checkpoint]');
  const controls = $('#steps').content.firstElementChild.cloneNode(true);
  block.append(controls);
  const back = controls.querySelector('.back');
  const next = controls.querySelector('.next');
  const status = controls.querySelector('.step');
  if (block.hasAttribute('data-diagram')) status.className = 'sr';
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
  if (point) resetSteps.push(() => show(first));
  show(point?.classList.contains('passed') ? last : first);
}

for (const figure of all('[data-diagram]')) {
  figure.prepend($('#stamps').content.cloneNode(true));
  const mode = figure.dataset.diagram;
  if (mode === 'static') continue;
  const squares = [...figure.querySelectorAll('.squares > g')];
  const labels = [...figure.querySelectorAll('.pen[text-anchor] text')];
  function highlight(step) {
    squares.forEach((square, index) => {
      square.classList.toggle('active', index === step - 1);
      labels[index].classList.toggle('active', index === step - 1);
    });
    return labels[step - 1].textContent;
  }
  if (mode === 'manual') {
    addSteps(figure, 1, squares.length, highlight);
    continue;
  }
  let current = 1;
  let interval;
  highlight(current);
  function syncAnimation() {
    clearInterval(interval);
    if (reduce.matches) return;
    interval = setInterval(() => {
      current = current % squares.length + 1;
      highlight(current);
    }, 1500);
  }
  reduce.addEventListener('change', syncAnimation);
  syncAnimation();
}

for (const walk of all('.walk')) {
  const lines = [...walk.querySelectorAll('[data-output]')];
  const output = walk.querySelector('.terminal pre');
  output.style.minHeight = lines.length + 'lh';
  addSteps(walk, 0, lines.length, step => {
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
  status.textContent = labels[verdict] + (scored ? ' · ' + grade + '/12 баллов' : '');
}

function question(form, check, reset = () => {}) {
  const action = form.querySelector('.answer button');
  const status = form.querySelector('.feedback');
  const controls = form.querySelectorAll('input, button[type=button]');
  const slips = form.querySelectorAll('[draggable]');
  form.autocomplete = 'off';
  form.onsubmit = event => {
    event.preventDefault();
    const reviewing = form.classList.toggle('reviewing');
    action.dataset.previous = action.textContent;
    action.firstElementChild.textContent = reviewing ? 'Сбросить' : 'Ответить';
    for (const control of controls) control.disabled = reviewing;
    for (const slip of slips) slip.draggable = !reviewing;
    if (reviewing) {
      result(form, check());
      action.focus({preventScroll:true});
      action.parentElement.scrollIntoView({block:'nearest'});
    } else {
      form.reset();
      form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
      form.querySelectorAll('.correction').forEach(mark => mark.remove());
      status.textContent = '';
      delete status.dataset.verdict;
      reset();
      form.querySelector('input, button[type=button]:enabled:not(.copy)').focus();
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

for (const form of [$('#single'), $('#multiple')]) {
  const list = form.querySelector('.options');
  const options = [...list.querySelectorAll('input')];
  for (const label of list.children) label.append($('#oval').content.cloneNode(true));
  function shuffleOptions() {
    list.append(...shuffled(list.children));
  }
  shuffleOptions();
  const correct = options.filter(input => input.hasAttribute('data-correct'));
  question(form, () => {
    for (const input of options) {
      showMark(input.parentElement, correct.includes(input), input.checked);
    }
    const hits = correct.filter(input => input.checked).length;
    if (form.id === 'single') return hits === 1;
    const mistakes = options.filter(input => input.checked).length - hits;
    return points(hits, correct.length, mistakes, options.length - correct.length);
  }, shuffleOptions);
}

const mark = $('#mark');
question($('#entry'), () => {
  const correct = mark.value.trim() === mark.dataset.answer;
  if (!correct) mark.setAttribute('aria-invalid', 'true');
  return correct;
});

// The same placement action works by click, keyboard or dragging.
function placements(form, source, target, move) {
  let selected;
  function select(item) {
    selected?.setAttribute('aria-pressed', 'false');
    selected = item;
    selected?.setAttribute('aria-pressed', 'true');
    form.querySelector('.feedback').textContent = '';
  }
  function place(destination) {
    if (form.classList.contains('reviewing')) return;
    if (!selected) {
      form.querySelector('.feedback').textContent = 'Сначала выберите карточку.';
      return;
    }
    const item = selected;
    select(null);
    move(item, destination);
    item.focus({preventScroll:true});
  }
  for (const item of form.querySelectorAll(source)) {
    item.setAttribute('aria-pressed', 'false');
    item.onclick = () => select(selected === item ? null : item);
    item.draggable = true;
    item.ondragend = () => { if (selected) select(null) };
    item.ondragstart = event => {
      select(item);
      event.dataTransfer.setData('text/plain', item.textContent);
    };
  }
  for (const destination of form.querySelectorAll(target)) {
    destination.onclick = event => {
      if (!event.target.closest(source)) place(destination);
    };
    destination.ondragover = event => {
      if (selected) event.preventDefault();
    };
    destination.ondrop = event => {
      event.preventDefault();
      if (selected) place(destination);
    };
  }
  return () => select(null);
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

const groups = $('#groups');
const groupItems = all('[data-group]');
const clearGroup = placements(groups, '[data-group]', '[data-bin]', (item, bin) => bin.append(item));
question(groups, () => {
  clearGroup();
  return gradeItems(groupItems, item => item.dataset.group === item.parentElement.dataset.bin);
}, () => groups.querySelector('.pool').append(...groupItems));

const pairs = $('#pairs');
const matches = pairs.querySelector('.matches');
const rows = [...matches.children];
const colors = all('[data-color]');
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

const order = $('#order');
const sequence = order.querySelector('ol');
function updateArrows() {
  for (const row of sequence.children) {
    row.querySelector('.up').disabled = !row.previousElementSibling;
    row.querySelector('.down').disabled = !row.nextElementSibling;
  }
}
for (const row of sequence.children) {
  const text = row.textContent;
  for (const direction of ['up', 'down']) {
    const up = direction === 'up';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon ' + direction;
    button.setAttribute('aria-label', text + (up ? ' вверх' : ' вниз'));
    button.innerHTML = '<svg><use href="#arrow"/></svg>';
    button.onclick = () => {
      if (up) row.previousElementSibling.before(row);
      else row.nextElementSibling.after(row);
      updateArrows();
      (button.disabled ? row.querySelector(':enabled') : button).focus();
    };
    row.append(button);
  }
}
function shuffleSequence() {
  sequence.append(...shuffled(sequence.children));
  updateArrows();
}
shuffleSequence();
question(order, () => gradeItems([...sequence.children],
  (row, index) => Number(row.dataset.position) === index + 1), shuffleSequence);

// Only add a tab stop when a table or code block actually scrolls sideways.
const overflow = new ResizeObserver(entries => {
  for (const {target} of entries) {
    if (target.scrollWidth > target.clientWidth) target.tabIndex = 0;
    else target.removeAttribute('tabindex');
  }
});
for (const block of all('.table-wrap, pre')) overflow.observe(block);

let timer;
for (const editor of all('.editor')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon copy';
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
    $('.toast').textContent = success ? 'Код скопирован' : 'Скопируйте выделенный код вручную';
    clearTimeout(timer);
    timer = setTimeout(() => $('.toast').textContent = '', 2100);
  };
  editor.append(button);
}
