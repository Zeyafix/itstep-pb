'use strict';

const root = document.documentElement;
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const themeButton = $('#theme');
function updateTheme() {
  const dark = root.dataset.theme === 'dark';
  themeButton.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
  themeButton.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  themeButton.setAttribute('aria-label', themeButton.title);
}
themeButton.onclick = () => {
  theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = theme;
  try { localStorage.setItem('dialogue-theme', theme); } catch {}
  updateTheme();
};
systemTheme.onchange = () => {
  if (!theme) {
    root.dataset.theme = systemTheme.matches ? 'dark' : 'light';
    updateTheme();
  }
};
updateTheme();

const sections = $$('main > section');
const nav = $('nav');
const menu = $('#toggle');
const overlay = matchMedia('(max-width:1050px)');
const links = sections.map((section, index) => {
  const link = document.createElement('a');
  link.innerHTML = '<b>' + (index + 1) + '</b><span></span><svg aria-hidden="true"><use href="#lock"/></svg>';
  link.querySelector('span').textContent = section.getAttribute('aria-label');
  if (section.hidden) {
    link.setAttribute('role', 'link');
    link.setAttribute('aria-disabled', 'true');
    link.title = 'Сначала пройди предыдущую часть';
  } else link.href = '#' + section.id;
  nav.append(link);
  return link;
});

function setMenu(open) {
  document.body.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.title = open ? 'Скрыть содержание' : 'Показать содержание';
  menu.setAttribute('aria-label', menu.title);
  $('#contents').inert = !open;
  $('#lesson').inert = open && overlay.matches;
  $('.skip').inert = open && overlay.matches;
}
function dismissMenu() {
  setMenu(false);
  menu.focus({preventScroll:true});
}
menu.onclick = () => setMenu(!document.body.classList.contains('open'));
$('#shade').onclick = dismissMenu;
overlay.onchange = () => setMenu(!overlay.matches);
setMenu(!overlay.matches);
document.addEventListener('keydown', event => {
  if (!document.body.classList.contains('open')) return;
  if (event.key === 'Escape') dismissMenu();
  if (event.key !== 'Tab' || !overlay.matches) return;
  const last = $$('nav a[href]').at(-1);
  if (event.shiftKey && document.activeElement === menu) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    menu.focus();
  }
});
nav.onclick = event => {
  if (event.target.closest('a[href]') && overlay.matches) setMenu(false);
};

let unlocked = 0;
function readProgress() {
  const max = root.scrollHeight - innerHeight;
  const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  $('#reading').style.transform = 'scaleX(' + ratio + ')';
  let current = 0;
  const threshold = $('header').getBoundingClientRect().bottom + 60;
  for (let i = 1; i <= unlocked; i++) {
    if (sections[i].getBoundingClientRect().top <= threshold || ratio >= .995) current = i;
  }
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
new IntersectionObserver(([title]) => {
  $(".course").textContent = title.boundingClientRect.bottom <= 68 ? title.target.textContent.trim() : "Python Bootcamp";
}, {rootMargin:"-68px 0px 0px 0px"}).observe($("h1"));
new ResizeObserver(readProgress).observe($('main'));
window.addEventListener('scroll', readProgress, {passive:true});
window.addEventListener('resize', readProgress);
readProgress();

function reveal(element) {
  element.hidden = false;
  element.classList.add('reveal');
}
function unlock(index) {
  if (index <= unlocked) return;
  unlocked = index;
  const link = links[index];
  reveal(sections[index]);
  link.href = '#' + sections[index].id;
  link.removeAttribute('aria-disabled');
  link.removeAttribute('title');
  link.classList.add('released');
  $$('.stages i')[index - 1].classList.add('passed');
  $('#counter').textContent = 'Пройдено ' + index + ' из 4';
  readProgress();
}
const start = $('[data-action="start"]');
start.onclick = () => {
  if ($('#example').hidden) {
    reveal($('#example'));
    start.setAttribute('aria-expanded', 'true');
    unlock(1);
  }
  $('#example').focus({preventScroll:true});
  $('#example').scrollIntoView();
};

let copyTimer;
async function copy(code, button) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(code.textContent);
    copied = true;
  } catch {
    const clipboard = document.createElement('textarea');
    clipboard.value = code.textContent;
    clipboard.style.cssText = 'position:fixed;top:0;left:-9999px';
    document.body.append(clipboard);
    clipboard.select();
    try { copied = document.execCommand('copy'); } catch {}
    clipboard.remove();
    button.focus({preventScroll:true});
  }
  if (!copied) {
    const selection = getSelection();
    const range = document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();
    selection.addRange(range);
  }
  clearTimeout(copyTimer);
  $('#message').textContent = copied ? 'Скопировано' : 'Код выделен. Скопируй его через меню браузера.';
  copyTimer = setTimeout(() => { $('#message').textContent = ''; }, 2400);
}
$$('.copy').forEach(button => button.onclick = () => copy(button.parentNode.querySelector('code'), button));
$$('code').forEach(code => {
  if (code.closest('pre, label, button')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-inline';
  button.title = 'Скопировать ' + code.textContent;
  button.setAttribute('aria-label', button.title);
  code.replaceWith(button);
  button.append(code);
  button.onclick = () => copy(code, button);
});

const quiz = $('#choice');
const choices = $$('#choice label');
const choiceButton = $('[data-action="choice"]');
function resetChoice() {
  quiz.reset();
  quiz.classList.remove('checked');
  choices.forEach(label => {
    label.querySelector('input').disabled = false;
    label.querySelector('small b')?.remove();
  });
  for (let i = choices.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [choices[other], choices[i]] = [choices[i], choices[other]];
  }
  quiz.querySelector('fieldset').append(...choices);
  $('#choice .result').textContent = '';
  choiceButton.textContent = 'Ответить';
}
resetChoice();
quiz.onsubmit = event => {
  event.preventDefault();
  if (quiz.classList.contains('checked')) {
    resetChoice();
    $('#choice input').focus();
    return;
  }
  const result = $('#choice .result');
  if (!choices.some(label => label.querySelector('input').checked)) {
    result.textContent = 'Выбери хотя бы один вариант.';
    $('#choice input').focus();
    return;
  }
  let correct = true;
  choices.forEach(label => {
    const input = label.querySelector('input');
    const right = label.hasAttribute('data-right');
    const status = document.createElement('b');
    if (right === input.checked) status.className = 'right';
    else correct = false;
    status.textContent = right
      ? input.checked ? 'Верный выбор. ' : 'Пропущен верный ответ. '
      : input.checked ? 'Ошибочный выбор. ' : 'Верно пропущено. ';
    label.querySelector('small').prepend(status);
    input.disabled = true;
  });
  quiz.classList.add('checked');
  result.textContent = correct ? 'Верно! Все три заметки выбраны.' : 'Есть ошибки. Сравни свой ответ с разбором под каждой заметкой.';
  choiceButton.textContent = 'Сбросить';
  unlock(2);
  quiz.scrollIntoView();
};

const answer = $('#answer');
const numberButton = $('[data-action="answer"]');
const feedback = $('#feedback');
$('#number').reset();
$('#number').onsubmit = event => {
  event.preventDefault();
  if (answer.disabled) {
    answer.disabled = false;
    answer.value = '';
    answer.removeAttribute('aria-invalid');
    feedback.textContent = '';
    numberButton.textContent = 'Ответить';
    answer.focus();
    return;
  }
  const correct = answer.value === '3';
  answer.setAttribute('aria-invalid', String(!correct));
  feedback.classList.toggle('success', correct);
  if (correct) {
    feedback.textContent = 'Верно! Для каждого из трёх элементов программа напечатает одну строку.';
    answer.disabled = true;
    numberButton.textContent = 'Сбросить';
    unlock(3);
    feedback.scrollIntoView({block:'nearest'});
  } else {
    feedback.textContent = 'Посчитай каждое имя в списке, даже если оно повторяется. Введи ответ одной цифрой.';
    answer.select();
    answer.focus();
  }
};

const names = ['Ира','Ира','Мая'];
const post = $('.post');
const letters = names.map(name => {
  const letter = document.createElement('div');
  letter.innerHTML = '<svg viewBox="0 0 64 48"><use href="#envelope"/></svg><span></span>';
  letter.querySelector('span').textContent = name;
  post.append(letter);
  return letter;
});
const prev = $('[data-action="prev"]');
const next = $('[data-action="next"]');
const last = names.length + 1;
function renderStep(step) {
  prev.disabled = step === 0;
  next.disabled = step === last;
  prev.onclick = () => renderStep(step - 1);
  next.onclick = () => renderStep(step + 1);
  letters.forEach((letter, i) => {
    letter.classList.toggle('active', i === step - 1);
    letter.classList.toggle('sent', i < step - 1);
  });
  $$('.demo code span').forEach((line, i) => {
    line.classList.toggle('current', step < last && i === (step === 0 ? 0 : 1));
  });
  $('.demo .output pre').textContent = names.slice(0, step).join('\n');
  $('.trace strong').textContent = step === 0 ? 'Старт' : step === last ? 'Готово' : 'Итерация ' + step + ' из 3';
  $('.trace p').textContent = [
    'Python начинает перебор списка. В консоли пока пусто.',
    'Первое имя «Ира» попадает в name. Команда print(name) печатает его.',
    'Теперь в name снова «Ира». Это второй элемент, и в консоли появляется вторая строка.',
    'В name попадает «Мая». Печатается третья строка.',
    'Больше имён нет. Цикл завершён, и итог урока открыт ниже.'
  ][step];
  if (step === last) unlock(4);
}
renderStep(0);
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
