const $ = selector => document.querySelector(selector);
const parts = [...document.querySelectorAll('main section')];
const nav = $('nav');
const compact = matchMedia('(max-width:900px)');
const contents = $('#contents');
const toggle = $('#toggle');
const theme = $('#theme');
const announcement = document.createElement('div');
announcement.setAttribute('role', 'status');
announcement.className = 'sr';
document.body.append(announcement);

function panels(open) {
  contents.hidden = !open;
  $('#shade').hidden = !(open && compact.matches);
  $('main').inert = open && compact.matches;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.title = open ? 'Скрыть содержание' : 'Показать содержание';
  toggle.setAttribute('aria-label', toggle.title);
}
panels(!compact.matches);
toggle.onclick = () => panels(contents.hidden);
$('#shade').onclick = () => panels(false);
compact.onchange = () => panels(!compact.matches);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !contents.hidden) {
    panels(false);
    toggle.focus();
  }
});

function setTheme(mode) {
  document.documentElement.dataset.theme = mode;
  theme.querySelector('use').setAttribute('href', mode === 'light' ? '#moon' : '#sun');
  theme.title = mode === 'light' ? 'Тёмная тема' : 'Светлая тема';
  theme.setAttribute('aria-label', theme.title);
  $('#gallery').hash = 'lesson=chalk&theme=' + mode;
}
setTheme(document.documentElement.dataset.theme);
theme.onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

const items = parts.map((part, index) => {
  const heading = part.querySelector('h2');
  heading.dataset.number = index + 1;
  const button = document.createElement('button');
  button.innerHTML = '<span aria-hidden="true"></span><svg aria-hidden="true"><use href="#lock"/></svg>';
  button.querySelector('span').textContent = index + 1;
  button.append(heading.textContent);
  button.setAttribute('aria-controls', part.id);
  button.disabled = part.hidden;
  button.onclick = () => {
    if (compact.matches) panels(false);
    part.focus({preventScroll: true});
    part.scrollIntoView();
  };
  nav.append(button);
  return button;
});

function updatePosition() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  $('#progress').style.transform = 'scaleX(' + (distance > 0 ? scrollY / distance : 0) + ')';
  const current = parts.findLastIndex(part => !part.hidden && part.getBoundingClientRect().top <= innerHeight * .4);
  const index = (distance > 0 && scrollY >= distance - 2) ? parts.findLastIndex(part => !part.hidden) : Math.max(current, 0);
  items.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updatePosition, {passive:true});
new ResizeObserver(updatePosition).observe($('main'));
const tray = document.createElement('span');
tray.className = 'tray';
tray.setAttribute('aria-hidden', 'true');
parts[0].append(tray);

let passed = 0;
function reveal(gate) {
  if (gate !== passed + 1) return;
  passed = gate;
  for (const element of document.querySelectorAll('[data-gate="' + gate + '"]')) {
    element.hidden = false;
    if (element.matches('section')) {
      items[parts.indexOf(element)].disabled = false;
      announcement.textContent = 'Открыт раздел «' + element.querySelector('h2').textContent + '».';
    }
  }
}

$('[data-action="start"]').onclick = event => {
  reveal(1);
  event.currentTarget.setAttribute('aria-expanded', 'true');
  const target = document.getElementById(event.currentTarget.getAttribute('aria-controls'));
  target.focus({preventScroll:true});
  target.scrollIntoView();
};

for (const button of document.querySelectorAll('.copy')) {
  button.onclick = async () => {
    const code = button.closest('figure').querySelector('code');
    const status = button.parentElement.querySelector('[role="status"]');
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Скопировано';
    } catch {
      const selection = getSelection();
      selection.selectAllChildren(code);
      status.textContent = 'Код выделен. Нажмите Ctrl+C';
    }
  };
}

$('.quiz').onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = form.querySelector('[role="status"]');
  const inputs = [...form.querySelectorAll('input')];
  if (!inputs.some(input => input.checked)) {
    status.textContent = 'Отметьте хотя бы один вариант.';
    return;
  }
  const correct = inputs.every(input => input.checked === input.hasAttribute('data-correct'));
  status.textContent = (correct ? 'Верно! ' : 'Разберём ответ. ') +
    'Список fruits хранит три названия. Второе значение fruit — «груша», а последним выводится «апельсин». Список остаётся целым. Имя переменной можно выбрать другое.';
  reveal(2);
};

$('.count').onsubmit = event => {
  event.preventDefault();
  const status = event.currentTarget.querySelector('[role="status"]');
  const input = $('#answer');
  if (input.value.trim() !== '3') {
    input.setAttribute('aria-invalid', 'true');
    status.textContent = 'Попробуйте ещё раз. С отступом команда повторится для каждого фрукта. Посчитайте их.';
    return;
  }
  input.removeAttribute('aria-invalid');
  status.textContent = 'Верно! Три фрукта, значит, и три повтора.';
  reveal(3);
};

const fruits = ['яблоко', 'груша', 'апельсин'];
const prev = $('[data-action="prev"]');
const next = $('[data-action="next"]');
let step = 0;
function showStep() {
  const last = step === fruits.length;
  document.querySelectorAll('.steps .sketch').forEach((drawing, i) => drawing.classList.toggle('active', i === step - 1));
  $('#current').textContent = step ? 'fruit = "' + fruits[step - 1] + '"' : 'fruit ещё не задана';
  $('#console').textContent = fruits.slice(0, step).join('\n');
  $('#state').textContent = step
    ? 'Шаг ' + step + ' из ' + fruits.length + '. В консоли появилась строка «' + fruits[step - 1] + '».' + (last ? ' Цикл завершён.' : '')
    : 'До начала цикла в консоли пусто.';
  prev.disabled = !step;
  next.disabled = last;
  if (last) reveal(4);
}
prev.onclick = () => { step--; showStep(); };
next.onclick = () => { step++; showStep(); };
showStep();
