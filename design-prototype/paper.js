'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const sections = all('main > section');
const mobile = matchMedia('(max-width:960px)');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const sidebar = $('#sidebar');
const toggle = $('#toggle');
let passed = 0;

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
    const last = nav.findLast(link => !link.disabled);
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

const nav = sections.map(section => {
  section.tabIndex = -1;
  const link = document.createElement('button');
  const badge = document.createElement('span');
  badge.setAttribute('aria-hidden', 'true');
  link.append(badge, section.dataset.label);
  link.onclick = () => {
    if (mobile.matches) menu(false);
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth'});
  };
  $('nav').append(link);
  return link;
});
function track() {
  const current = sections.findLastIndex(section => !section.hidden &&
    section.getBoundingClientRect().top < Math.max(innerHeight * .35, 150));
  const atEnd = Math.ceil(scrollY + innerHeight) >= root.scrollHeight;
  const index = atEnd ? Math.min(passed, sections.length - 1) : Math.max(0, current);
  nav.forEach((link, i) => {
    if (index === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function update() {
  nav.forEach((link, i) => {
    const locked = i > passed;
    const done = i < passed;
    if (link.disabled && !locked) link.classList.add('unlock');
    link.disabled = locked;
    const status = locked ? ', заблокировано' : done ? ', пройдено' : '';
    link.setAttribute('aria-label', sections[i].dataset.label + status);
    link.firstChild.innerHTML = locked || done
      ? '<svg><use href="#' + (locked ? 'lock' : 'tick') + '"/></svg>'
      : String(i + 1);
  });
  $('.progress span').textContent = 'Пройдено ' + passed + ' из ' + sections.length;
  all('.progress i').forEach((item,i) => item.classList.toggle('done', i < passed));
  track();
}
update();
window.addEventListener('scroll', track, {passive:true});
window.addEventListener('resize', track);

function reveal(element) {
  element.hidden = false;
  element.classList.add('reveal');
}
function advance(index) {
  if (passed !== index) return;
  passed++;
  const target = sections[passed] || $('.finish');
  reveal(target);
  update();
  const next = index === 0 ? $('#solution') : target;
  next.tabIndex = -1;
  next.focus({preventScroll:true});
  // Keep the answer above the newly opened sheet in view.
  const distance = next.getBoundingClientRect().top - Math.max(175, innerHeight * .34);
  if (distance > 0) scrollBy({top:distance, behavior:reduce.matches ? 'instant' : 'smooth'});
}
$('#explain').onclick = event => {
  reveal($('#solution'));
  event.currentTarget.disabled = true;
  event.currentTarget.setAttribute('aria-expanded','true');
  event.currentTarget.hidden = true;
  advance(0);
};

const choices = all('#choice input');
function feedback(node, message, correct) {
  node.classList.toggle('error', !correct);
  node.textContent = message;
}
$('#choice').onchange = () => { $('#choice .feedback').textContent = '' };
$('#amount').oninput = event => {
  event.target.removeAttribute('aria-invalid');
  $('#result').textContent = '';
};
$('#choice').onsubmit = event => {
  event.preventDefault();
  const result = $('#choice .feedback');
  if (!choices.some(input => input.checked)) {
    feedback(result, 'Отметьте хотя бы одно число.', false);
    return;
  }
  const correct = choices.every(input => input.checked === ['4','9','16'].includes(input.value));
  feedback(result, correct ? 'Верно! Программа выведет 4, 9 и 16.' :
    'Правильный ответ — 4, 9 и 16. В терминал попадают квадраты чисел. Можно идти дальше.', correct);
  advance(1);
};
$('#answer').onsubmit = event => {
  event.preventDefault();
  const field = $('#amount');
  const correct = field.value.trim() === '3';
  field.setAttribute('aria-invalid', String(!correct));
  if (!correct) {
    feedback($('#result'), 'Посчитайте все элементы списка, включая повторяющиеся.', false);
    field.focus();
    field.select();
    return;
  }
  feedback($('#result'), 'Верно! Программа напечатает 4, 9 и ещё раз 9.', true);
  field.readOnly = true;
  $('#answer button').disabled = true;
  advance(2);
};

const sides = [2, 3, 4];
let step = 0;
function draw(change) {
  step = Math.max(0, Math.min(step + change, sides.length));
  const a = sides[step-1];
  all('.trace li').forEach((li,i) => li.classList.toggle('active', i === step - 1));
  $('.square').style.setProperty('--size', (a || 4) * 25 + '%');
  $('.square span').textContent = a ? a + '²' : 'a²';
  $('.output pre').textContent = sides.slice(0,step).map(value => value ** 2).join('\n');
  $('#state').textContent = a ? 'При a = ' + a + ' площадь равна ' + a + ' × ' + a + ' = ' + a*a + '.' :
    'Список готов. Первая сторона равна 2.';
  $('#step').textContent = step + ' из ' + sides.length;
  $('#back').disabled = step === 0;
  $('#next').disabled = step === sides.length;
  if (step === sides.length) advance(3);
}
$('#back').onclick = () => draw(-1);
$('#next').onclick = () => draw(1);
$('#reset').onclick = () => {
  const url = new URL(location.href);
  url.searchParams.set('theme', root.dataset.theme);
  url.hash = '';
  location.replace(url);
};

let timer;
for (const editor of all('.editor')) {
  const button = document.createElement('button');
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
