'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const sections = all('main section');
const toc = $('nav');
const toggle = $('#toggle');
const mobile = matchMedia('(max-width: 900px)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const notice = $('#notice');
const progress = $('.progress');
const themeButton = $('#theme');

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  svg.classList.add('icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#' + name);
  svg.append(use);
  return svg;
}

function label(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function updateTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  label(themeButton, dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  themeButton.replaceChildren(icon(dark ? 'sun' : 'moon'));
}
themeButton.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateTheme();
});
updateTheme();

function setMenu(open) {
  $('.desk').classList.toggle('closed', !open);
  label(toggle, open ? 'Скрыть содержание' : 'Показать содержание');
  toggle.setAttribute('aria-expanded', open);
  $('.shade').hidden = !mobile.matches || !open;
  $('#lesson').inert = open && mobile.matches;
}
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') === 'false';
  setMenu(open);
  if (mobile.matches && open) toc.querySelector('[aria-current]').focus();
});
mobile.addEventListener('change', () => setMenu(!mobile.matches));
$('.shade').addEventListener('click', () => {
  setMenu(false);
  toggle.focus();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
setMenu(!mobile.matches);

function moveTo(target) {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'start' });
}

const entries = sections.map((section, index) => {
  const link = document.createElement('button');
  const number = document.createElement('span');
  number.textContent = index + 1;
  link.append(number, section.dataset.title, icon(section.hidden ? 'lock' : 'open-book'));
  link.setAttribute('aria-controls', section.id);
  link.disabled = section.hidden;
  link.addEventListener('click', () => {
    if (mobile.matches) setMenu(false);
    moveTo(section);
  });
  toc.append(link);
  return link;
});

let previous = -1;
function updateReading() {
  const height = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + (height > 0 ? Math.min(1, Math.max(0, scrollY / height)) : 0) + ')';
  const cutoff = Math.max(135, innerHeight * .32);
  const atEnd = height > 0 && scrollY >= height - 2;
  const current = sections.findLastIndex(section => !section.hidden && (atEnd || section.getBoundingClientRect().top <= cutoff));
  if (current !== previous && current >= 0) {
    entries[previous]?.removeAttribute('aria-current');
    entries[current].setAttribute('aria-current', 'location');
    previous = current;
  }
}
window.addEventListener('scroll', updateReading, { passive: true });
new ResizeObserver(updateReading).observe(document.body);
updateReading();

let completed = 0;
function reveal(node) {
  node.hidden = false;
  node.classList.add('revealed');
}
function complete(number) {
  if (number !== completed + 1) return;
  completed = number;
  const section = sections[number];
  const entry = entries[number];
  reveal(section);
  entry.disabled = false;
  entry.classList.add('unlocked');
  entry.querySelector('svg').replaceWith(icon('open-book'));
  entries[number - 1].querySelector('svg').replaceWith(icon('check'));
  const mark = $('.marks').children[number - 1];
  mark.classList.add('filled');
  mark.append(icon('check'));
  $('#count').textContent = number + ' из 4';
  notice.textContent = 'Открыт раздел «' + section.dataset.title + '».';
}

const start = $('[data-action="start"]');
start.addEventListener('click', () => {
  if (!completed) {
    reveal($('#example'));
    start.setAttribute('aria-expanded', 'true');
    start.querySelector('svg').replaceWith(icon('check'));
    complete(1);
  }
  moveTo($('#example'));
});

$('.copy').addEventListener('click', async event => {
  const button = event.currentTarget;
  const source = button.parentElement.querySelector('code');
  try {
    await navigator.clipboard.writeText(source.textContent);
    button.replaceChildren(icon('check'));
    notice.textContent = 'Код скопирован.';
    setTimeout(() => button.replaceChildren(icon('copy')), 1700);
  } catch {
    window.getSelection().selectAllChildren(source);
    notice.textContent = 'Код выделен. Нажмите Ctrl+C или ⌘C для копирования.';
  }
});

$('[data-shot="quiz"]').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (completed >= 2) return;
  const feedback = form.querySelector('.feedback');
  const inputs = Array.from(form.querySelectorAll('input'));
  if (!inputs.some(input => input.checked)) {
    feedback.textContent = 'Сначала отметьте хотя бы один вариант.';
    inputs[0].focus();
    return;
  }
  for (const input of inputs) {
    const correct = input.hasAttribute('data-correct');
    input.disabled = true;
    input.parentElement.append(icon(correct ? 'check' : 'cross'));
    input.parentElement.classList.toggle('mismatch', !correct);
    const result = document.createElement('span');
    result.className = 'visually-hidden';
    result.textContent = correct ? ' Верное утверждение.' : ' Неверное утверждение.';
    input.parentElement.append(result);
  }
  const perfect = inputs.every(input => input.checked === input.hasAttribute('data-correct'));
  feedback.textContent = (perfect ? 'Всё верно! ' : 'Галочками отмечены верные утверждения. ') +
    'В списке три названия. Одна команда выводит их по очереди, от «Моря» до «Космоса». Порядок книг сохраняется.';
  form.querySelector('button').disabled = true;
  complete(2);
});

$('#number').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#answer');
  const correct = input.value.trim() === '3';
  input.setAttribute('aria-invalid', !correct);
  if (!correct) {
    $('#response').textContent = 'Посчитайте названия в списке. Для каждого названия выполняется один вызов print().';
    input.select();
    return;
  }
  $('#response').textContent = 'Верно! Три книги — три вызова print(). Откройте схему ниже и проверьте себя.';
  input.readOnly = true;
  $('[data-action="answer"]').disabled = true;
  complete(3);
});

const books = ['Море', 'Лес', 'Космос'];
const covers = all('#trace .cover');
const next = $('[data-action="next"]');
const prev = $('[data-action="prev"]');
let step = 0;

function renderStep() {
  covers.forEach((cover, index) => cover.classList.toggle('selected', index + 1 === step));
  $('.variable').textContent = step ? 'book = "' + books[step - 1] + '"' : 'Цикл ещё не начался';
  $('#trace pre').textContent = books.slice(0, step).join('\n');
  $('#step').textContent = 'Шаг ' + step + ' из ' + books.length;
  prev.disabled = step === 0;
  next.disabled = step === books.length;
  if (step === books.length) complete(4);
}
prev.addEventListener('click', () => { step--; renderStep(); });
next.addEventListener('click', () => { step++; renderStep(); });
renderStep();
