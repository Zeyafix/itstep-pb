'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const themeButton = $('.theme');
function setTheme(value) {
  document.documentElement.dataset.theme = value;
  themeButton.innerHTML = icon(value === 'light' ? 'moon' : 'sun');
  themeButton.title = value === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему';
}
setTheme(document.documentElement.dataset.theme);
themeButton.onclick = () => {
  savedTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  setTheme(savedTheme);
  try { localStorage.setItem(themeKey, savedTheme); } catch {}
};
systemTheme.onchange = e => { if (!savedTheme) setTheme(e.matches ? 'dark' : 'light'); };

const overlay = matchMedia('(max-width: 960px)');
const menu = $('.burger');
function sidebar(open) {
  document.body.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Скрыть содержание' : 'Показать содержание');
  $('#sidebar').inert = !open;
  $('.workspace').inert = open && overlay.matches;
  $('.skip').inert = open && overlay.matches;
}
overlay.onchange = () => sidebar(!overlay.matches);
sidebar(!overlay.matches);
menu.onclick = () => sidebar(!document.body.classList.contains('open'));
$('#veil').onclick = () => sidebar(false);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.body.classList.contains('open')) {
    sidebar(false);
    menu.focus();
  }
});

const sections = all('main section');
const links = sections.map((section, index) => {
  const title = section.querySelector('h2');
  const number = String(index + 1).padStart(2, '0');
  const link = document.createElement('a');
  link.innerHTML = '<span>' + number + '</span>' + title.textContent + icon('lock');
  link.setAttribute('role', 'link');
  if (section.hidden) {
    link.setAttribute('aria-disabled', 'true');
    link.title = 'Сначала пройдите предыдущий раздел';
  } else link.href = '#' + section.id;
  link.onclick = e => {
    if (section.hidden) return;
    e.preventDefault();
    if (overlay.matches) sidebar(false);
    section.focus({preventScroll: true});
    section.scrollIntoView();
  };
  section.tabIndex = -1;
  $('nav').append(link);
  title.insertAdjacentHTML('afterbegin', '<span>' + number + ' /</span>');
  return link;
});
for (const title of all('.note h3')) {
  title.innerHTML = '<span>' + title.textContent + '</span>';
}
function updateReading() {
  let active = 0;
  const range = document.documentElement.scrollHeight - innerHeight;
  sections.forEach((section, index) => {
    if (!section.hidden && (section.getBoundingClientRect().top < innerHeight * .35 || scrollY >= range - 2)) active = index;
  });
  links.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  $('#reading').style.transform = 'scaleX(' + (range > 0 ? Math.min(1, scrollY / range) : 0) + ')';
}
addEventListener('scroll', updateReading, {passive: true});
new ResizeObserver(updateReading).observe($('main'));

function complete(index, extra) {
  const current = links[index];
  if (current.hasAttribute('data-done')) return;
  current.dataset.done = '';
  current.querySelector('use').setAttribute('href', '#check');
  if (extra) {
    extra.hidden = false;
    extra.classList.add('revealed');
  }
  const section = sections[index + 1];
  if (section) {
    section.hidden = false;
    section.classList.add('revealed');
    const link = links[index + 1];
    link.href = '#' + section.id;
    link.removeAttribute('aria-disabled');
    link.removeAttribute('title');
    link.classList.add('unlock');
    $('#status').textContent = 'Открыт раздел «' + section.querySelector('h2').lastChild.textContent + '».';
  } else $('#status').textContent = 'Урок пройден. Открыты итоги.';
  // Keep the response and the start of the next passage in view together.
  const next = extra || section;
  if (next.getBoundingClientRect().top > innerHeight * .74) {
    window.scrollBy({top: next.getBoundingClientRect().top - innerHeight * .4});
  }
}
function passed(button, text) {
  button.disabled = true;
  button.classList.add('passed');
  button.innerHTML = icon('check') + text;
}
$('#explain').onclick = event => {
  passed(event.currentTarget, 'Разбор открыт');
  complete(0, $('#explanation'));
};
$('#choose').onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget;
  let correct = true;
  for (const input of form.querySelectorAll('input')) {
    const right = input.hasAttribute('data-right');
    if (input.checked !== right) correct = false;
    input.disabled = true;
    if (right) {
      input.parentElement.insertAdjacentHTML('beforeend', icon('check') + '<span class="sr">Верный вариант</span>');
    }
  }
  const result = form.querySelector('.result');
  result.classList.toggle('good', correct);
  result.textContent = correct ? 'Все три утверждения выбраны верно.' : 'Есть расхождения. Галочками справа отмечены три верных утверждения.';
  passed(form.querySelector('button.primary'), 'Ответ принят');
  complete(1, $('#answers'));
};
$('#number').onsubmit = event => {
  event.preventDefault();
  const input = $('#answer');
  const feedback = $('#feedback');
  if (input.value.trim() !== '3') {
    feedback.textContent = input.value.trim()
      ? 'Попробуйте ещё раз. Оба числа 10 попадут в терминал, каждое на своей строке.'
      : 'Введите количество строк.';
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  input.removeAttribute('aria-invalid');
  input.readOnly = true;
  feedback.textContent = 'Верно! В списке три элемента, поэтому команда print() выполнится три раза.';
  feedback.classList.add('good');
  passed(event.currentTarget.querySelector('button.primary'), 'Ответ принят');
  complete(2);
};

// Project the faces of a toothed wheel onto the drawing plane.
function wheel(teeth, radius, rotation) {
  const points = [];
  for (let i = 0; i < teeth; i++) {
    for (const [angle, size] of [[-.33,.82],[-.18,1],[.18,1],[.33,.82]]) {
      const theta = (i + angle) * Math.PI * 2 / teeth + rotation;
      points.push([Math.cos(theta) * radius * size, Math.sin(theta) * radius * size * .63]);
    }
  }
  const outline = 'M' + points.join('L') + 'Z';
  const sides = points.map(([x, y], i) => {
    const [a,b] = points[(i + 1) % points.length];
    if (a >= x) return '';
    const shade = Math.atan2(b - y, x - a);
    const opacity = Math.abs(Math.sin(shade)) * .45;
    const face = 'M' + x + ',' + y + 'L' + a + ',' + b + 'v17L' + x + ',' + (y+17) + 'Z';
    return '<path d="' + face + '" fill="var(--sidewall)"/><path d="' + face +
      '" fill="' + (shade > 0 ? '#fff' : '#061f4f') + '" opacity="' + opacity + '"/>';
  }).join('');
  return `<g stroke="var(--edge-line)" stroke-width="1.35" stroke-linejoin="round">
    <path d="${outline}" transform="translate(0,17)" fill="var(--sidewall)"/>
    ${sides}
    <path d="${outline}" fill="var(--top)"/>
    <g transform="scale(1 .63)">
      <circle r="${radius*.72}" fill="none" opacity=".6"/>
      <circle r="${radius*.69}" fill="none" stroke="#fff" opacity=".5"/>
      <circle r="${radius*.53}" fill="none" stroke-dasharray="3 5" opacity=".7"/>
      <circle r="29" fill="var(--sidewall)"/>
      <circle r="29" cy="-9" fill="var(--top)"/>
      <circle r="16" cy="-9" fill="var(--edge-line)"/>
      <path d="M-15 -5 Q0 -17 15 -5 A16 16 0 0 1 -15 -5" fill="var(--drawing)"/>
    </g>
  </g>`;
}
$('.symbols').insertAdjacentHTML('beforeend', `<defs>
  <linearGradient id="metal" x2="80%" y2="100%">
    <stop stop-color="#fff"/><stop offset=".5" stop-color="#d6e5fa"/><stop offset="1" stop-color="#99b5dc"/>
  </linearGradient>
  <linearGradient id="blue" x2="92%" y2="80%">
    <stop stop-color="#91ccff"/><stop offset=".5" stop-color="#558cff"/><stop offset="1" stop-color="#2852d7"/>
  </linearGradient>
</defs>`);
const gears = [wheel(12, 74, .13), wheel(14, 84, .11), wheel(11, 68, .27)];
function draw(svg) {
  svg.innerHTML = `<path d="M30 91H690" stroke="var(--accent)" stroke-dasharray="10 5 2 5" opacity=".5"/>
    <path d="M209 91h42m-9-7 9 7-9 7m217-7h42m-9-7 9 7-9 7" stroke="var(--accent)" stroke-width="2.5" fill="none"/>` +
    gears.map((part, i) => `<g class="wheel" transform="translate(${128+232*i} 82)">
      <path d="M0-67V78" stroke="var(--accent)" stroke-dasharray="10 5 2 5" opacity=".5"/>
      <ellipse cy="31" rx="72" ry="41" fill="#193574" opacity=".13"/>
      <g class="body">${part}</g>
      <g transform="translate(0 98)">
        <rect class="tag" x="-67" y="-15" width="134" height="30" rx="4"/>
        <text text-anchor="middle" dominant-baseline="central"></text>
      </g>
    </g>`).join('');
}
function highlight(svg, current) {
  svg.querySelectorAll('.wheel').forEach((gear, i) => {
    const active = current === i + 1;
    gear.classList.toggle('active', active);
    gear.querySelector('text').textContent = active ? 'number = ' + current : i + 1;
  });
}
all('.parts').forEach(draw);
highlight($('figure .parts'), 2);
const phases = [
  'До запуска цикла терминал пуст. Первым Python возьмёт число 1.',
  'Первая итерация. Переменная number получает значение 1, и print() выводит его.',
  'Вторая итерация. Теперь number равна 2. В терминале появилась вторая строка.',
  'Третья итерация. Python печатает число 3. Больше элементов нет, и цикл завершается.'
];
function trace(step) {
  const diagram = $('.simulator .parts');
  highlight(diagram, step);
  diagram.setAttribute('aria-label', step ? 'Текущая шестерня № ' + step : 'Три шестерни до начала цикла');
  $('#prev').disabled = step === 0;
  $('#next').disabled = step === 3;
  $('#prev').onclick = () => trace(step - 1);
  $('#next').onclick = () => trace(step + 1);
  $('#counter').textContent = step + ' / 3';
  $('#step').textContent = phases[step];
  $('#output').textContent = [1,2,3].slice(0,step).join('\n');
  if (step === 3) complete(3, $('#summary'));
}
trace(0);

let toastTimer;
const toast = document.createElement('div');
toast.className = 'toast';
toast.role = 'status';
document.body.append(toast);
async function copy(text) {
  let success = false;
  try {
    await navigator.clipboard.writeText(text);
    success = true;
  } catch {
    const field = document.createElement('textarea');
    const previous = document.activeElement;
    field.value = text;
    field.className = 'sr';
    document.body.append(field);
    field.select();
    try { success = document.execCommand('copy'); } catch {}
    field.remove();
    previous.focus({preventScroll: true});
  }
  toast.textContent = success ? 'Код скопирован' : 'Выделите код и скопируйте вручную';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2100);
}
for (const editor of all('.editor')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy';
  button.innerHTML = icon('copy');
  button.title = 'Скопировать код';
  button.setAttribute('aria-label', button.title);
  button.onclick = () => copy(editor.querySelector('code').textContent);
  editor.append(button);
}
for (const code of all(':not(pre) > code')) {
  code.className = 'copy-inline';
  code.tabIndex = 0;
  code.setAttribute('role', 'button');
  code.title = 'Скопировать ' + code.textContent;
  code.onclick = () => copy(code.textContent);
  code.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      code.click();
    }
  };
}
