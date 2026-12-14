const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const sections = $$('main > section');
const overlay = matchMedia('(max-width:1050px)');
const menu = $('#menu');
const sidebar = $('#toc');
const theme = $('#theme');
const start = $('[data-action="start"]');
const action = name => $('[data-action="' + name + '"]');

function label(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function refreshTheme() {
  setTheme();
  const dark = document.documentElement.dataset.theme === 'dark';
  theme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
  label(theme, dark ? 'Включить светлую тему' : 'Включить тёмную тему');
}

theme.onclick = () => {
  pickedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('loom-theme', pickedTheme); } catch {}
  refreshTheme();
};
systemTheme.addEventListener('change', refreshTheme);
refreshTheme();

function openMenu(open) {
  document.body.classList.toggle('open', open);
  sidebar.inert = !open;
  sidebar.setAttribute('aria-hidden', String(!open));
  menu.setAttribute('aria-expanded', String(open));
  label(menu, open ? 'Скрыть содержание' : 'Показать содержание');
  $('main').inert = open && overlay.matches;
}

menu.onclick = () => openMenu(sidebar.inert);
function closeMenu() {
  openMenu(false);
  menu.focus();
}
$('.veil').onclick = closeMenu;
$('.skip').onclick = () => openMenu(false);
overlay.addEventListener('change', () => openMenu(!overlay.matches));
openMenu(!overlay.matches);
document.addEventListener('keydown', event => {
  if (sidebar.inert) return;
  if (event.key === 'Escape') closeMenu();
  if (!overlay.matches || event.key !== 'Tab') return;
  const last = $$('nav a[href]').at(-1);
  if (event.shiftKey && document.activeElement === menu) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    menu.focus();
  }
});

const navLinks = sections.map((section,index) => {
  const link = document.createElement('a');
  const name = section.getAttribute('aria-label');
  link.innerHTML = '<span class="knot" aria-hidden="true">' + (index+1) + '</span>' + name;
  if (section.hidden) {
    link.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#lock"/></svg>');
    link.setAttribute('role','link');
    link.setAttribute('aria-disabled','true');
    link.title = 'Раздел откроется после задания';
  } else link.href = '#' + section.id;
  link.onclick = () => {
    if (!link.hasAttribute('href')) return;
    if (overlay.matches) openMenu(false);
    section.focus({preventScroll:true});
  };
  $('nav').append(link);
  return link;
});

let scheduled = false;
function updateProgress() {
  scheduled = false;
  const height = document.documentElement.scrollHeight - innerHeight;
  const fraction = height > 0 ? Math.min(1, Math.max(0, scrollY/height)) : 0;
  $('.progress').style.transform = 'scaleX(' + fraction + ')';
  const edge = $('header').offsetHeight + 75;
  let active = 0;
  sections.forEach((section, i) => {
    if (!section.hidden && (section.getBoundingClientRect().top < edge || fraction > .995)) active = i;
  });
  navLinks.forEach((link,i) => {
    if (active === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function onScroll() {
  if (!scheduled) requestAnimationFrame(updateProgress);
  scheduled = true;
}
window.addEventListener('scroll', onScroll, {passive:true});
window.addEventListener('resize', onScroll);
new ResizeObserver(onScroll).observe($('main'));
updateProgress();

function reveal(section) {
  if (!section.hidden) return;
  section.hidden = false;
  const link = navLinks[sections.indexOf(section)];
  if (link) {
    link.removeAttribute('aria-disabled');
    link.removeAttribute('title');
    link.querySelector('svg').remove();
    link.href = '#' + section.id;
    link.classList.add('unlocked');
  }
}
start.onclick = () => {
  const example = $('#example');
  reveal(example);
  start.setAttribute('aria-expanded', 'true');
  example.focus({preventScroll:true});
  example.scrollIntoView();
};

// В file:// системный буфер иногда закрыт, поэтому предусмотрено копирование через выделение.
let notice;
async function copy(text,button) {
  let ok;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;left:-100vw;top:0';
    document.body.append(field);
    field.select();
    try { ok = document.execCommand('copy'); } catch {}
    field.remove();
    button.focus({preventScroll:true});
  }
  $('.toast').textContent = ok ? 'Скопировано' : 'Не удалось скопировать. Выделите текст вручную.';
  clearTimeout(notice);
  notice = setTimeout(() => $('.toast').textContent = '', 1900);
}
$$('.copy').forEach(button => {
  button.title = button.getAttribute('aria-label');
  button.onclick = () => copy(button.parentElement.querySelector('pre').textContent,button);
});
$$('code').forEach(code => {
  if (code.closest('pre,label')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'inline';
  label(button, 'Скопировать «' + code.textContent + '»');
  code.replaceWith(button);
  button.append(code);
  button.onclick = () => copy(code.textContent,button);
});

const quiz = $('[data-shot="quiz"]');
const choices = $$('.options input');
const message = $('.response');
quiz.reset();
quiz.onsubmit = event => {
  event.preventDefault();
  if (!choices.some(box => box.checked)) {
    message.textContent = 'Отметьте хотя бы один вариант.';
    choices[0].focus();
    return;
  }
  const correct = choices.every(box => box.checked === box.hasAttribute('data-yes'));
  choices.forEach(box => box.disabled = true);
  quiz.classList.add('reviewed');
  quiz.classList.toggle('passed', correct);
  message.textContent = (correct ? 'Все три ответа верны.' : 'Есть расхождения. Сравните свой выбор с разбором.') +
    ' Открылся раздел «Считаем повторы».';
  action('choice').hidden = true;
  reveal($('#count'));
  quiz.tabIndex = -1;
  quiz.focus({preventScroll:true});
  quiz.scrollIntoView();
};
const number = $('#number');
const rows = $('#rows');
number.reset();
number.onsubmit = event => {
  event.preventDefault();
  if (rows.valueAsNumber !== 3) {
    $('#result').textContent = rows.validity.badInput || !rows.value
      ? 'Введите число итераций.'
      : 'Попробуйте ещё раз. Считайте все элементы списка, даже одинаковые. Семёрка задаёт длину ряда.';
    rows.setAttribute('aria-invalid','true');
    rows.focus();
    rows.select();
    return;
  }
  rows.removeAttribute('aria-invalid');
  rows.readOnly = true;
  number.classList.add('passed');
  $('#result').textContent = 'Верно! Три элемента дают три ряда по семь звёзд. Ниже открылась пошаговая схема.';
  action('answer').hidden = true;
  reveal($('#steps'));
  number.tabIndex = -1;
  number.focus({preventScroll:true});
  number.scrollIntoView();
};

const steps = [
  ['Начало', 'Список готов. Цикл ещё не взял первый элемент.'],
  ['Итерация 1', 'В mark попал первый ромб. Печатаем ряд из пяти ромбов.'],
  ['Итерация 2', 'Теперь в mark звезда. Печатаем ряд из пяти звёзд.'],
  ['Итерация 3', 'В mark снова ромб. Печатаем третий ряд.'],
  ['Конец цикла', 'Элементы закончились. В mark остался последний ромб. Ниже открыт итог урока.']
];
let step = 0;
const marks = $$('.marks li');
const lines = $$('.weft span');
function showStep() {
  marks.forEach((item,i) => {
    if (step === i+1) item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
    lines[i].classList.toggle('woven', i < step);
  });
  $('#value').textContent = step ? '= "' + marks[Math.min(step,marks.length)-1].textContent + '"' : '—';
  $('.step b').textContent = steps[step][0];
  $('.step p').textContent = steps[step][1];
  action('prev').disabled = step === 0;
  action('next').disabled = step === steps.length - 1;
  if (action('next').disabled) reveal($('#summary'));
}
action('next').onclick = () => { step++; showStep(); };
action('prev').onclick = () => { step--; showStep(); };
showStep();
