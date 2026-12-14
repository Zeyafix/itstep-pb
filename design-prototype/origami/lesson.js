const root = document.documentElement;
const sections = [...document.querySelectorAll('main section')];
const nav = document.querySelector('nav');
const statusText = document.querySelector('#status');
const mobile = matchMedia('(max-width: 880px)');
const menu = document.querySelector('#menu');
const contents = document.querySelector('#contents');
const shade = document.querySelector('#shade');
const theme = document.querySelector('#theme');
const progress = document.querySelector('.progress strong');
const marks = document.querySelectorAll('.progress i');
const reading = document.querySelector('.reading');
const lesson = document.querySelector('main');

function setLabel(button, label) {
  button.title = label;
  button.setAttribute('aria-label', label);
}

function setIcon(button, id) {
  button.querySelector('use').setAttribute('href', '#i-' + id);
}

function themeButton() {
  const dark = root.dataset.theme === 'dark';
  setLabel(theme, dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  setIcon(theme, dark ? 'sun' : 'moon');
}
themeButton();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  themeButton();
});

function setMenu(open) {
  const modal = mobile.matches && open;
  contents.hidden = !open;
  shade.hidden = !modal;
  lesson.inert = modal;
  menu.setAttribute('aria-expanded', open);
  setLabel(menu, open ? 'Скрыть содержание' : 'Показать содержание');
  setIcon(menu, modal ? 'cross' : 'menu');
  updatePosition();
}
menu.addEventListener('click', () => setMenu(contents.hidden));
mobile.addEventListener('change', () => setMenu(!mobile.matches));
shade.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !contents.hidden) {
    setMenu(false);
    menu.focus();
  }
});

function visit(section) {
  if (mobile.matches) setMenu(false);
  section.focus({preventScroll: true});
  section.scrollIntoView({block: 'start'});
}

let completed = 0;
const links = sections.map(section => {
  section.tabIndex = -1;
  const button = document.createElement('button');
  button.innerHTML = '<span class="marker" aria-hidden="true"></span>';
  button.append(section.dataset.name);
  button.setAttribute('aria-controls', section.id);
  button.addEventListener('click', () => visit(section));
  nav.append(button);
  return button;
});

function updateNav() {
  links.forEach((button, index) => {
    button.disabled = sections[index].hidden;
    const marker = button.querySelector('.marker');
    const icon = button.disabled ? 'lock' : index < completed ? 'check' : null;
    if (icon) {
      marker.innerHTML = '<svg><use href="#i-' + icon + '"/></svg>';
    } else {
      marker.textContent = String(index + 1).padStart(2, '0');
    }
  });
  progress.textContent = completed + ' из ' + marks.length;
  marks.forEach((mark, index) => mark.classList.toggle('done', index < completed));
}

function updatePosition() {
  const distance = root.scrollHeight - innerHeight;
  const atEnd = distance > 0 && scrollY >= distance - 2;
  const current = atEnd ? completed : sections.findLastIndex(section =>
    !section.hidden && section.getBoundingClientRect().top <= innerHeight * .36);
  links.forEach((link, i) => {
    if (i === Math.max(0, current)) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  reading.style.transform = 'scaleX(' + (distance > 0 ? Math.min(1, scrollY / distance) : 0) + ')';
}

function unlock(index) {
  if (index !== completed + 1) return;
  completed = index;
  const section = sections[index];
  section.hidden = false;
  section.classList.add('new');
  links[index].classList.add('new');
  updateNav();
  updatePosition();
  statusText.textContent = 'Открыт раздел «' + section.dataset.name + '».';
}

updateNav();
setMenu(!mobile.matches);
window.addEventListener('scroll', updatePosition, {passive: true});
window.addEventListener('resize', updatePosition);
document.fonts.ready.then(updatePosition);
history.scrollRestoration = 'manual';
window.scrollTo({top: 0, behavior: 'instant'});

const start = document.querySelector('[data-action=start]');
start.addEventListener('click', () => {
  unlock(1);
  start.setAttribute('aria-expanded', 'true');
  visit(sections[1]);
});

const copy = document.querySelector('#copy');
let resetCopy;
copy.addEventListener('click', async () => {
  const code = document.querySelector('[data-shot=code] code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    setIcon(copy, 'check');
    statusText.textContent = 'Код скопирован.';
    clearTimeout(resetCopy);
    resetCopy = setTimeout(() => setIcon(copy, 'copy'), 1600);
  } catch {
    window.getSelection().selectAllChildren(code);
    setLabel(copy, 'Код выделен. Скопируйте его вручную.');
    statusText.textContent = copy.title;
  }
});

const choice = document.querySelector('#choice');
const feedback = choice.querySelector('[role=status]');
choice.addEventListener('change', () => { feedback.textContent = ''; });
choice.addEventListener('submit', event => {
  event.preventDefault();
  const selected = choice.querySelector('input:checked');
  feedback.classList.toggle('error', !selected);
  if (!selected) {
    feedback.textContent = 'Отметьте хотя бы один вариант.';
    choice.querySelector('input').focus();
    return;
  }
  const correct = [...choice.querySelectorAll('input')].every(input =>
    input.checked === input.hasAttribute('data-correct'));
  feedback.classList.toggle('error', !correct);
  feedback.textContent = (correct ? 'Верно! ' : 'Сверьте ответ с выводом. ') +
    'Команда print(figure) печатает значения переменной по порядку — лиса, заяц, журавль.';
  unlock(2);
});

const number = document.querySelector('#number');
const answer = document.querySelector('#answer');
const hint = document.querySelector('#hint');
answer.addEventListener('input', () => {
  answer.removeAttribute('aria-invalid');
  hint.textContent = '';
});
number.addEventListener('submit', event => {
  event.preventDefault();
  const correct = answer.value.trim() === '3';
  hint.classList.toggle('error', !correct);
  answer.setAttribute('aria-invalid', !correct);
  if (!correct) {
    hint.textContent = 'Попробуйте ещё раз. Посчитайте строки с фигурками в таблице.';
    answer.select();
    return;
  }
  hint.textContent = 'Верно! Для каждой из трёх фигурок команда выполнится один раз.';
  unlock(3);
});

const prev = document.querySelector('[data-action=prev]');
const next = document.querySelector('[data-action=next]');
const animals = [...document.querySelectorAll('[data-shot=loop] .animals > div')];
const names = animals.map(div => div.textContent.trim());
const caption = document.querySelector('figcaption');
const before = caption.textContent;
let step = 0;

function move(delta) {
  step = Math.max(0, Math.min(step + delta, names.length));
  animals.forEach((div, index) => {
    div.classList.toggle('printed', index < step);
    div.classList.toggle('current', index === step - 1);
  });
  document.querySelector('#printed').textContent = names.slice(0, step).join('\n');
  document.querySelector('#step').textContent = step + ' / ' + names.length;
  caption.textContent = step ? 'Шаг ' + step + '. Переменная figure получила значение «' +
    names[step - 1] + '». В консоли появилась новая строка.' : before;
  prev.disabled = step === 0;
  next.disabled = step === names.length;
  if (next.disabled) unlock(4);
}
prev.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));
