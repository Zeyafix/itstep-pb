const $ = selector => document.querySelector(selector);
const sections = [...document.querySelectorAll('main section')];
const menu = $('#menu-toggle');
const sidebar = $('#sidebar');
const compact = matchMedia('(max-width: 960px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const notice = $('#notice');
const themeButton = $('#theme');
const bars = [...document.querySelectorAll('.meter span')];
let completed = 0;

function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  themeButton.title = dark ? 'Светлая тема' : 'Тёмная тема';
  themeButton.setAttribute('aria-label', themeButton.title);
  themeButton.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
}
themeButton.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme();
};
syncTheme();

function setSidebar(open) {
  sidebar.hidden = !open;
  $('.backdrop').hidden = !open || !compact.matches;
  $('main').inert = open && compact.matches;
  menu.setAttribute('aria-expanded', open);
  menu.title = open ? 'Скрыть содержание' : 'Показать содержание';
  menu.setAttribute('aria-label', menu.title);
}
setSidebar(!compact.matches);
compact.addEventListener('change', () => setSidebar(!compact.matches));
menu.onclick = () => setSidebar(sidebar.hidden);
$('.backdrop').onclick = () => setSidebar(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !sidebar.hidden) {
    setSidebar(false);
    menu.focus();
  }
});

function goTo(section) {
  if (compact.matches) setSidebar(false);
  section.focus({ preventScroll:true });
  section.scrollIntoView({ behavior:reduced.matches ? 'instant' : 'smooth', block:'start' });
}

const links = sections.map((section, index) => {
  const button = document.createElement('button');
  button.disabled = section.hidden;
  button.setAttribute('aria-controls', section.id);
  button.innerHTML = '<span class="socket" aria-hidden="true"></span>';
  button.append(section.querySelector('h2').textContent);
  button.onclick = () => goTo(section);
  $('nav').append(button);
  return button;
});

function renderProgress() {
  const bottom = Math.ceil(window.scrollY + innerHeight) >= root.scrollHeight;
  const current = bottom ? completed : sections.findLastIndex(section =>
    !section.hidden && section.getBoundingClientRect().top <= innerHeight * .38);
  links.forEach((link, index) => {
    if (index === Math.max(0,current)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  const depth = scrollY / Math.max(1,root.scrollHeight - innerHeight);
  $('.reading').style.transform = 'scaleX(' + Math.min(1,depth) + ')';
}

function syncLinks() {
  links.forEach((button, index) => {
    button.disabled = sections[index].hidden;
    const symbol = button.disabled ? 'lock' : index < completed ? 'check' : '';
    button.querySelector('.socket').innerHTML = symbol
      ? '<svg><use href="#' + symbol + '"/></svg>' : index + 1;
    button.title = button.disabled ? 'Сначала пройдите предыдущую контрольную точку' : '';
  });
  bars.forEach((bar,index) => bar.classList.toggle('lit', index < completed));
  $('.meter strong').textContent = completed + ' / ' + bars.length;
  renderProgress();
}
window.addEventListener('scroll', renderProgress, { passive:true });
window.addEventListener('resize', renderProgress);
syncLinks();

function unlock(number) {
  if (number !== completed + 1) return;
  completed = number;
  sections[number].hidden = false;
  links[number].classList.add('unlocked');
  syncLinks();
  notice.textContent = 'Открыт раздел «' + links[number].lastChild.textContent + '».';
}

$('[data-action=start]').onclick = () => {
  unlock(1);
  goTo(sections[1]);
};
$('#return').onclick = () => goTo(sections[0]);

$('.copy').onclick = async event => {
  const button = event.currentTarget;
  const code = $('.example code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.querySelector('use').setAttribute('href','#check');
    notice.textContent = 'Код скопирован.';
    setTimeout(() => button.querySelector('use').setAttribute('href','#copy'), 1700);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    notice.textContent = 'Код выделен. Скопируйте его сочетанием клавиш Ctrl + C.';
  }
};

const choices = $('[data-shot=quiz]');
const options = [...choices.querySelectorAll('input')];
const choiceFeedback = choices.querySelector('.feedback');
choices.onchange = () => {
  options.forEach(option => delete option.parentNode.dataset.grade);
  choiceFeedback.textContent = '';
};
choices.onsubmit = event => {
  event.preventDefault();
  if (!options.some(option => option.checked)) {
    choiceFeedback.textContent = 'Отметьте хотя бы один вариант.';
    return;
  }
  let correct = true;
  for (const option of options) {
    const expected = option.hasAttribute('data-correct');
    if (option.checked !== expected) correct = false;
    if (expected) option.parentNode.dataset.grade = 'correct';
    else if (option.checked) option.parentNode.dataset.grade = 'error';
  }
  choiceFeedback.textContent = (correct ? 'Верно! ' : 'Верны пункты 1, 4 и 6. ') +
    'Цикл сохраняет порядок списка. В command по очереди попадают все команды, включая оба «вперёд».';
  unlock(2);
};

const answer = $('#answer');
const answerFeedback = answer.form.querySelector('.feedback');
answer.oninput = () => {
  answer.removeAttribute('aria-invalid');
  answerFeedback.textContent = '';
};
answer.form.onsubmit = event => {
  event.preventDefault();
  const correct = answer.value.trim() === '3';
  answer.setAttribute('aria-invalid', !correct);
  answerFeedback.textContent = correct ? 'Верно! Три команды, три вызова print().' :
    'Попробуйте ещё раз. Посчитайте строки с командами в таблице.';
  if (correct) unlock(3);
};

const route = [
  { command:'вперёд', position:[0,-125,0], description:'Тик проехал одну клетку вверх.' },
  { command:'вправо', position:[0,-125,90], description:'Тик повернул направо и остался на той же клетке.' },
  { command:'вперёд', position:[125,-125,90], description:'Тик проехал одну клетку вправо. Маршрут пройден!' }
];
const robot = $('.stage img');
const motions = ['translateY(-6%)', 'rotate(12deg)', 'translateX(5%)'];
const previews = ['Шаг вверх', 'Поворот на месте', 'Шаг вправо'];
document.querySelectorAll('.keys button').forEach((key,index) => {
  key.onclick = () => {
    $('.reaction').textContent = previews[index];
    robot.getAnimations().forEach(animation => animation.cancel());
    if (!reduced.matches) {
      robot.animate(
        [{transform:'none'}, {transform:motions[index]}, {transform:'none'}],
        {duration:640, easing:'ease-in-out'}
      );
    }
  };
});

const prev = $('[data-action=prev]');
const next = $('[data-action=next]');
const initialDescription = $('#description').textContent;
let step = 0;

function move(delta) {
  step = Math.min(route.length,Math.max(0,step + delta));
  const current = route[step - 1];
  const [x,y,rotation] = current?.position || [0,0,0];
  $('.ticker').style.transform = 'translate(' + x + '%,' + y + '%) rotate(' + rotation + 'deg)';
  $('.trail').style.strokeDashoffset = [2,1,1,0][step];
  $('#counter').textContent = step ? 'Итерация ' + step + ' из ' + route.length : 'Старт';
  $('#value').textContent = current ? '«' + current.command + '»' : '—';
  $('#output').textContent = route.slice(0,step).map(item => item.command).join('\n');
  $('#description').textContent = current?.description || initialDescription;
  prev.disabled = step === 0;
  next.disabled = step === route.length;
  if (next.disabled) unlock(4);
}
prev.onclick = () => move(-1);
next.onclick = () => move(1);
