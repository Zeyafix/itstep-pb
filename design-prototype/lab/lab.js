const root = document.documentElement;
const $ = selector => document.querySelector(selector);
const sections = [...document.querySelectorAll('section')];
const mobile = matchMedia('(max-width: 940px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
let stage = 0;

function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon');
  $('#theme').title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  $('#theme').setAttribute('aria-label', $('#theme').title);
}
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme();
};
syncTheme();

function setMenu(open) {
  $('#contents').hidden = !open;
  $('#shade').hidden = !(open && mobile.matches);
  $('main').inert = open && mobile.matches;
  $('#menu').setAttribute('aria-expanded', open);
  $('#menu').title = open ? 'Скрыть содержание' : 'Показать содержание';
  $('#menu').setAttribute('aria-label', $('#menu').title);
}
setMenu(!mobile.matches);
mobile.addEventListener('change', () => setMenu(!mobile.matches));
$('#menu').onclick = () => setMenu($('#contents').hidden);
$('#shade').onclick = () => setMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#contents').hidden) {
    setMenu(false);
    $('#menu').focus();
  }
});

const nav = sections.map((section, index) => {
  const button = document.createElement('button');
  button.innerHTML = `
    <svg class="vial" viewBox="0 0 24 40" aria-hidden="true">
      <path d="M4 2h16M6 3v28a6 6 0 0 0 12 0V3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <path class="liquid" d="M8 16q3-2 8 0v15a4 4 0 0 1-8 0Z"/>
      <path d="M14 9h4m-4 4h4m-4 4h4" stroke="currentColor" stroke-width="1.4"/>
    </svg><span></span><span class="state"></span>`;
  button.querySelector('span').textContent = section.dataset.nav || section.querySelector('h2').textContent;
  button.disabled = section.hidden;
  button.querySelector('.state').innerHTML = icon(button.disabled ? 'lock' : 'next');
  button.addEventListener('click', () => {
    if (mobile.matches) setMenu(false);
    moveTo(section);
  });
  $('nav').append(button);
  return button;
});

function moveTo(element) {
  element.tabIndex = -1;
  element.focus({preventScroll:true});
  element.scrollIntoView({behavior:reduced.matches ? 'instant' : 'smooth'});
}

function updateReading() {
  const distance = root.scrollHeight - innerHeight;
  const bottom = distance > 0 && scrollY >= distance - 2;
  const active = sections.findLastIndex(section => !section.hidden &&
    (bottom || section.getBoundingClientRect().top <= innerHeight * .35));
  nav.forEach((button, index) => {
    if (index === Math.max(active, 0)) button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  });
  const fraction = distance > 0 ? Math.min(1, scrollY / distance) : 0;
  $('#reading').style.transform = 'scaleX(' + fraction + ')';
}
window.addEventListener('scroll', updateReading, {passive:true});
new ResizeObserver(updateReading).observe($('main'));

function unlock(next) {
  if (stage + 1 !== next) return;
  stage = next;
  const elements = [...document.querySelectorAll('[data-stage="' + stage + '"]')];
  for (const element of elements) {
    element.hidden = false;
    element.classList.add('opened');
  }
  nav[stage - 1].querySelector('.state').innerHTML = icon('check');
  const current = nav[stage];
  current.disabled = false;
  current.querySelector('.state').innerHTML = icon(stage === 4 ? 'check' : 'next');
  current.classList.add('opened');
  $('.meter i:nth-child(' + stage + ')').classList.add('done');
  $('#count').textContent = stage + ' из 4';
  $('#notice').textContent = 'Открыт раздел «' + current.textContent.trim() + '». Пройдено точек ' + stage + ' из 4.';
}

$('[data-action=start]').onclick = event => {
  unlock(1);
  event.currentTarget.setAttribute('aria-expanded', 'true');
  moveTo($('#explanation'));
};

const choice = $('#choice');
choice.onsubmit = event => {
  event.preventDefault();
  const fields = [...choice.querySelectorAll('input')];
  const message = choice.querySelector('[role=status]');
  if (!fields.some(field => field.checked)) {
    message.textContent = 'Выберите хотя бы один вариант.';
    fields[0].focus();
    return;
  }
  let correct = true;
  fields.forEach(field => {
    const right = field.hasAttribute('data-correct');
    if (field.checked !== right) correct = false;
    if (field.checked || right) field.parentElement.dataset.right = right;
    field.disabled = true;
  });
  message.textContent = (correct ? 'Верно! ' : 'Сверьте свой выбор с результатом. ') +
    'Программа выводит 8, затем 12 и 6 на отдельных строках. Значения в списке сохраняются.';
  $('[data-action=choice]').disabled = true;
  unlock(2);
};

const quantity = $('#quantity');
$('#answer').onsubmit = event => {
  event.preventDefault();
  if (quantity.value.trim() !== '3') {
    $('#result').textContent = 'Посчитайте пробирки в штативе. На каждую приходится один вызов print().';
    quantity.setAttribute('aria-invalid','true');
    quantity.focus();
    quantity.select();
    return;
  }
  quantity.removeAttribute('aria-invalid');
  quantity.readOnly = true;
  $('#result').textContent = 'Верно! Для трёх элементов будет три итерации. Ниже можно пройти их по очереди.';
  $('[data-action=answer]').disabled = true;
  unlock(3);
};

const values = [...document.querySelectorAll('.instrument b')];
let step = 0;
function showStep() {
  const current = values[step - 1]?.textContent;
  $('[data-action=prev]').disabled = step === 0;
  $('[data-action=next]').disabled = step === values.length;
  $('.cursor').hidden = step === 0;
  $('.cursor').style.setProperty('--position', [0,27.8,48.4,69][step] + '%');
  values.forEach((value, index) => value.classList.toggle('active', index === step - 1));
  $('#output').textContent = values.slice(0,step).map(value => value.textContent).join('\n');
  $('#variable').textContent = step ? 'ml = ' + current : 'ml ещё не задана';
  $('#observation').textContent = step
    ? 'Шаг ' + step + ' из 3. В переменную ml записано ' + current + '. В консоли появилась строка ' + current + '.'
    : 'Список готов. Пока цикл не запущен, в консоли пусто.';
  if (step === values.length) unlock(4);
}
$('[data-action=prev]').onclick = () => { step--; showStep(); };
$('[data-action=next]').onclick = () => { step++; showStep(); };
showStep();

$('.copy').onclick = async event => {
  const button = event.currentTarget;
  const code = $('.example code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.dataset.message = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    button.dataset.message = 'Код выделен. Нажмите Ctrl+C';
  }
  $('#notice').textContent = button.dataset.message;
  setTimeout(() => delete button.dataset.message, 2400);
};
