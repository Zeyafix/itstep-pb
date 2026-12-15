'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const sections = all('main > section');
const mobile = matchMedia('(max-width:960px)');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const sidebar = $('#sidebar');
const toggle = $('#toggle');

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

function menu(open) {
  document.body.classList.toggle('open', open);
  sidebar.inert = !open;
  $('main').inert = open && mobile.matches;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.title = open ? 'Скрыть содержание' : 'Показать содержание';
  toggle.setAttribute('aria-label', toggle.title);
}
menu(!mobile.matches);
toggle.onclick = () => menu(sidebar.inert);
mobile.addEventListener('change', () => menu(!mobile.matches));
$('.shade').onclick = () => { menu(false); toggle.focus() };
document.addEventListener('keydown', event => {
  if (sidebar.inert) return;
  if (event.key === 'Escape') {
    menu(false);
    toggle.focus();
  } else if (event.key === 'Tab' && mobile.matches) {
    const last = nav.at(-1);
    if (document.activeElement === last && !event.shiftKey) {
      event.preventDefault();
      toggle.focus();
    } else if (document.activeElement === toggle && event.shiftKey) {
      event.preventDefault();
      last.focus();
    }
  }
});
$('.skip').onclick = () => { if (mobile.matches) menu(false) };

const nav = sections.map((section, index) => {
  section.tabIndex = -1;
  const heading = section.querySelector('h2');
  const link = document.createElement('button');
  const badge = document.createElement('span');
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = index + 1;
  link.append(badge, heading.textContent);
  heading.prepend(badge.cloneNode(true));
  link.onclick = () => {
    if (mobile.matches) menu(false);
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth'});
  };
  $('nav').append(link);
  return link;
});

function track() {
  const current = sections.findLastIndex(section =>
    section.getBoundingClientRect().top < Math.max(innerHeight * .35, 150));
  const atEnd = Math.ceil(scrollY + innerHeight) >= root.scrollHeight;
  const index = atEnd ? sections.length - 1 : Math.max(0, current);
  nav.forEach((link, i) => {
    if (index === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', track, {passive:true});
window.addEventListener('resize', track);

// Only the last section gates content. Its progress is independent of the examples.
const checkpoints = all('[data-checkpoint]');
const resetSteps = [];
const progressKey = 'paper-checkpoints-v1:' + location.pathname;
let passed = 0;
try {
  const saved = Number(localStorage.getItem(progressKey));
  if (Number.isInteger(saved) && saved >= 0 && saved <= checkpoints.length) passed = saved;
} catch {}

function updateProgress() {
  checkpoints.forEach((point, index) => {
    point.hidden = index > passed;
    point.classList.toggle('passed', index < passed);
  });
  $('#open-diagram').disabled = passed > 0;
  $('#open-diagram span').textContent = passed > 0 ? 'Схема открыта' : 'Открыть схему';
  $('#open-diagram').setAttribute('aria-expanded', String(passed > 0));
  $('.finish').hidden = passed !== checkpoints.length;
  track();
}
updateProgress();

function advance(point) {
  if (!point || checkpoints[passed] !== point) return;
  passed++;
  try { localStorage.setItem(progressKey, String(passed)) } catch {}
  updateProgress();
  const target = checkpoints[passed] || $('.finish');
  target.classList.add('reveal');
  target.tabIndex = -1;
  target.focus({preventScroll:true});
  const distance = target.getBoundingClientRect().top - Math.max(175, innerHeight * .34);
  if (distance > 0) scrollBy({top:distance, behavior:reduce.matches ? 'instant' : 'smooth'});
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

function feedback(form, message, correct = false) {
  const status = form.querySelector('.feedback');
  status.classList.toggle('error', !correct);
  status.textContent = message;
}

function question(form, check) {
  form.oninput = () => {
    feedback(form, '');
    form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  };
  form.onsubmit = event => {
    event.preventDefault();
    const error = check();
    feedback(form, error || 'Верно!', !error);
  };
}

for (const form of [$('#single'), $('#multiple')]) {
  const options = [...form.querySelectorAll('input')];
  const multiple = options[0].type === 'checkbox';
  question(form, () => {
    const count = options.filter(input => input.checked).length;
    if (!count) return multiple ? 'Выберите хотя бы одну метку.' : 'Выберите цвет.';
    if (multiple && count < options.filter(input => input.hasAttribute('data-correct')).length)
      return 'Выбраны не все метки. Найдите три подходящие.';
    if (options.some(input => input.checked !== input.hasAttribute('data-correct')))
      return multiple ? 'Проверьте метки по списку штампов.' : 'Посмотрите на цвет квадрата M.';
  });
}

const mark = $('#mark');
question($('#entry'), () => {
  const value = mark.value.trim();
  if (value === mark.dataset.answer) return;
  mark.setAttribute('aria-invalid', 'true');
  mark.focus();
  return value ? 'Проверьте регистр букв и дефис. Кавычки не нужны.' : 'Введите метку.';
});

// The same placement action works by click, keyboard or dragging.
function placements(form, source, target, move) {
  let selected;
  function select(item) {
    selected?.setAttribute('aria-pressed', 'false');
    selected = item;
    selected?.setAttribute('aria-pressed', 'true');
    feedback(form, '');
  }
  function place(destination) {
    if (!selected) return feedback(form, 'Сначала выберите карточку.');
    const item = selected;
    select(null);
    move(item, destination);
    item.focus({preventScroll:true});
  }
  for (const item of form.querySelectorAll(source)) {
    item.setAttribute('aria-pressed', 'false');
    item.onclick = () => select(selected === item ? null : item);
    item.draggable = true;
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
}

const groups = $('#groups');
placements(groups, '[data-group]', '[data-bin]', (item, bin) => bin.append(item));
question(groups, () => {
  if (groups.querySelector('.pool button')) return 'Распределите все карточки.';
  if (all('[data-group]').some(item => item.dataset.group !== item.parentElement.dataset.bin))
    return 'Проверьте размеры. В одном сантиметре 10 мм.';
});

const pairs = $('#pairs');
placements(pairs, '[data-color]', '[data-pair]', (item, row) => {
  const original = item.parentElement;
  if (row === original) return;
  original.append(row.querySelector('[data-color]'));
  row.append(item);
});
question(pairs, () => {
  if (all('[data-color]').some(item => item.dataset.color !== item.parentElement.dataset.pair))
    return 'Цвета пока не совпадают. Сверьтесь со схемой в первом вопросе.';
});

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
      feedback(order, '');
    };
    row.append(button);
  }
}
updateArrows();
question(order, () => {
  if ([...sequence.children].some((row, i) => Number(row.dataset.position) !== i + 1))
    return 'Начните с листа 01 и проверьте порядок номеров.';
});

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
