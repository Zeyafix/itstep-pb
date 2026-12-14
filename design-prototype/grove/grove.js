'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const mobile = matchMedia('(max-width: 950px)');
const chapters = $$('main > section');
const notice = $('#notice');
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';

function syncTheme() {
  root.dataset.theme = savedTheme || (systemTheme.matches ? 'dark' : 'light');
  const label = root.dataset.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
  $('#theme').setAttribute('aria-label', label);
  $('#theme').title = label;
}
$('#theme').onclick = () => {
  savedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('grove-theme', savedTheme); } catch {}
  syncTheme();
};
systemTheme.addEventListener('change', syncTheme);
syncTheme();

function menu(open) {
  document.body.classList.toggle('open', open);
  $('#menu').setAttribute('aria-expanded', open);
  $('#menu').setAttribute('aria-label', open ? 'Скрыть содержание' : 'Показать содержание');
  $('#contents').inert = !open;
  $('main').inert = open && mobile.matches;
}
function dismiss() {
  menu(false);
  $('#menu').focus({preventScroll:true});
}
menu(!mobile.matches);
$('#menu').onclick = () => menu(!document.body.classList.contains('open'));
$('.backdrop').onclick = dismiss;
$('.skip').onclick = () => { if (mobile.matches) menu(false); };
mobile.addEventListener('change', () => menu(!mobile.matches));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.body.classList.contains('open')) dismiss();
});

const stops = chapters.map((chapter, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.disabled = chapter.hidden;
  button.setAttribute('aria-controls', chapter.id);
  button.innerHTML = '<span class="pin" aria-hidden="true"><span class="digit">' +
    (i + 1) + '</span><svg class="icon locked"><use href="#lock"/></svg>' +
    '<svg class="icon tick"><use href="#check"/></svg></span>';
  button.append(chapter.querySelector('h2').textContent);
  button.onclick = () => {
    if (mobile.matches) menu(false);
    chapter.focus({preventScroll:true});
    chapter.scrollIntoView();
  };
  $('nav').append(button);
  return button;
});

function track() {
  const range = root.scrollHeight - innerHeight;
  const ratio = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
  $('#progress').style.transform = 'scaleX(' + ratio + ')';
  const threshold = $('header').offsetHeight + 55;
  let current = 0;
  chapters.forEach((chapter,i) => {
    if (!chapter.hidden && (chapter.getBoundingClientRect().top <= threshold || ratio >= .998)) current = i;
  });
  stops.forEach((stop,i) => {
    if (i === current) stop.setAttribute('aria-current','location');
    else stop.removeAttribute('aria-current');
  });
}
addEventListener('scroll', track, { passive:true });
new ResizeObserver(track).observe($('main'));
track();

// A passed checkpoint can only add material. Revisiting a step never removes it.
let passed = 0;
function reveal(number) {
  if (number !== passed + 1) return;
  passed = number;
  stops[number - 1].classList.add('done');
  const additions = $$('[data-after="' + number + '"]');
  additions.forEach(element => { element.hidden = false; });
  if (stops[number]) {
    stops[number].disabled = false;
    notice.textContent = 'Открыт раздел «' + chapters[number].querySelector('h2').textContent + '».';
  } else {
    notice.textContent = 'Открыты итоги урока.';
  }
  track();
  // Leave feedback in view while showing the start of the new fragment.
  if (additions[0].getBoundingClientRect().top > innerHeight - 130) {
    window.scrollBy({top: Math.min(innerHeight * .42, 240)});
  }
}

$('#show').onclick = () => {
  $('#show').setAttribute('aria-expanded','true');
  $('#show').innerHTML = 'Разбор открыт' + icon('check');
  $('#show').disabled = true;
  reveal(1);
};

const choices = $$('#choose input');
const feedback = $('#choose [role="status"]');
function clearMarks() {
  choices.forEach(input => {
    input.parentElement.className = '';
    input.removeAttribute('aria-label');
  });
  feedback.textContent = '';
}
$('#choose').onchange = clearMarks;
$('#choose').onsubmit = e => {
  e.preventDefault();
  const labels = {correct:'Верно', missed:'Пропущен верный вариант', error:'Неверно'};
  let correct = true;
  choices.forEach(input => {
    const right = input.hasAttribute('data-right');
    if (right !== input.checked) correct = false;
    if (!right && !input.checked) return;
    const mark = right ? (input.checked ? 'correct' : 'missed') : 'error';
    input.parentElement.className = mark;
    input.setAttribute('aria-label', input.nextElementSibling.textContent + ' ' + labels[mark]);
  });
  feedback.textContent = (correct ? 'Всё верно! ' : 'Верны варианты 1, 3 и 6. ') +
    'Цикл выводит по одному названию на строке в исходном порядке. Список не меняется.';
  reveal(2);
};
const count = $('#count');
count.oninput = () => {
  count.removeAttribute('aria-invalid');
  $('#result').textContent = '';
};
$('#answer').onsubmit = e => {
  e.preventDefault();
  const correct = count.value.trim() === '3';
  count.setAttribute('aria-invalid', !correct);
  $('#result').textContent = correct ? 'Верно! Три названия — три итерации.' :
    'Посчитайте названия в списке trees. Введите ответ цифрой.';
  if (correct) reveal(3);
  else { count.focus(); count.select(); }
};

const specimens = $$('.sequence code');
let step = 0;
function move(delta) {
  step += delta;
  specimens.forEach((item,i) => item.classList.toggle('active', i === step - 1));
  const printed = specimens.slice(0, step).map(item => item.textContent);
  const last = printed.at(-1);
  $('#value').textContent = step ? '"' + last + '"' : '?';
  $('#output').textContent = printed.join('\n');
  $('#step').textContent = step
    ? 'Шаг ' + step + ' из ' + specimens.length + '. Вывели «' + last + '».' +
      (step === specimens.length ? ' Список пройден.' : '')
    : 'Начало. Python ещё не взял первое название.';
  $('#prev').disabled = step === 0;
  $('#next').disabled = step === specimens.length;
  if (step === specimens.length) reveal(4);
}
$('#prev').onclick = () => move(-1);
$('#next').onclick = () => move(1);

$$('.code').forEach(block => {
  const code = block.querySelector('code');
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'copy';
  copy.title = 'Скопировать код';
  copy.setAttribute('aria-label', copy.title);
  copy.innerHTML = icon('copy');
  block.append(copy);
  let timer;
  copy.onclick = async () => {
    let success = false;
    try {
      await navigator.clipboard.writeText(code.textContent);
      success = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { success = document.execCommand('copy'); } catch {}
      if (success) selection.removeAllRanges();
    }
    copy.innerHTML = success ? icon('check') : icon('copy');
    notice.textContent = success ? 'Код скопирован.' : 'Код выделен. Скопируйте его вручную.';
    clearTimeout(timer);
    timer = setTimeout(() => { copy.innerHTML = icon('copy'); }, 1800);
  };
});
