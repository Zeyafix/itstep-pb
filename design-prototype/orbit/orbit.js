const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const sidebar = $('#contents');
const small = matchMedia('(max-width:1000px)');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const sections = [...document.querySelectorAll('main > section')];
const links = sections.map((section, index) => {
  const button = document.createElement('button');
  button.disabled = index > 0;
  button.innerHTML = '<i><svg aria-hidden="true"><use href="#lock"/></svg></i>';
  button.append(section.querySelector('h2').textContent);
  button.onclick = () => {
    if (small.matches) showNav(false);
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth'});
  };
  $('nav').append(button);
  return button;
});
function showNav(open) {
  document.body.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.title = open ? 'Скрыть содержание' : 'Показать содержание';
  menu.setAttribute('aria-label',menu.title);
  sidebar.inert = !open;
  $('.veil').hidden = !open || !small.matches;
  $('main').inert = open && small.matches;
  $('.skip').inert = open && small.matches;
}
menu.onclick = () => showNav(sidebar.inert);
function closeNav() {
  showNav(false);
  menu.focus();
}
$('.veil').onclick = closeNav;
small.onchange = () => showNav(!small.matches);
showNav(!small.matches);
document.addEventListener('keydown', event => {
  if (sidebar.inert) return;
  if (event.key === 'Escape') closeNav();
  if (small.matches && event.key === 'Tab') {
    const first = $('#theme'), last = $('footer a');
    if (event.shiftKey && document.activeElement === first) {
      last.focus(); event.preventDefault();
    } else if (!event.shiftKey && document.activeElement === last) {
      first.focus(); event.preventDefault();
    }
  }
});
function paintTheme() {
  $('#theme use').setAttribute('href', root.dataset.theme === 'dark' ? '#sun' : '#moon');
}
paintTheme();
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('orbit-theme', root.dataset.theme) } catch {}
  paintTheme();
};

let completed = 0;
function updateProgress() {
  const distance = root.scrollHeight - root.clientHeight;
  $('.progress').style.transform = 'scaleX(' + (distance > 0 ? scrollY/distance : 0) + ')';
  const atEnd = distance - scrollY < 2;
  const active = sections.findLastIndex(section =>
    !section.hidden && (atEnd || section.getBoundingClientRect().top < innerHeight * .32 + 54));
  links.forEach((button,index) => {
    if (index === Math.max(0,active)) button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  });
}
function mark() {
  links[completed].disabled = false;
  links[completed].querySelector('use').setAttribute('href', completed === 4 ? '#done' : '#saturn');
  $('.meter span').style.transform = 'scaleX(' + completed/4 + ')';
  $('#count').textContent = 'Контрольные точки: ' + completed + ' из 4';
  updateProgress();
}
function pass(index) {
  if (completed !== index) return;
  links[completed].querySelector('use').setAttribute('href', '#done');
  completed++;
  const section = sections[completed];
  section.hidden = false;
  links[completed].classList.add('unlocked');
  mark();
  if (index === 0) {
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth'});
  } else {
    const announcement = index === 3 ? $('#current') : sections[index].querySelector('.feedback');
    announcement.tabIndex = -1;
    announcement.focus({preventScroll:true});
    const top = section.getBoundingClientRect().top;
    if (top > innerHeight - 145)
      window.scrollBy({top:top - innerHeight + 145, behavior:reduce.matches ? 'instant' : 'smooth'});
  }
}
mark();
addEventListener('scroll', updateProgress, {passive:true});
new ResizeObserver(updateProgress).observe($('main'));
$('#start').onclick = () => completed ? links[1].click() : pass(0);

$('#copy-code').onclick = async () => {
  const code = $('.editor code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    $('#copy-code use').setAttribute('href','#done');
    setTimeout(() => $('#copy-code use').setAttribute('href','#copy'),1600);
  } catch {
    window.getSelection().selectAllChildren(code);
    $('#copy-code').title = 'Код выделен. Нажмите Ctrl+C для копирования';
  }
};

$('#quiz').onsubmit = event => {
  event.preventDefault();
  if (completed !== 1) return;
  const inputs = [...event.target.querySelectorAll('input')];
  const feedback = $('#quiz .feedback');
  if (!inputs.some(input => input.checked)) {
    feedback.textContent = 'Выберите хотя бы один вариант.';
    inputs[0].focus();
    return;
  }
  let correct = true;
  inputs.forEach(input => {
    const right = ['first','middle','last'].includes(input.value);
    if (input.checked !== right) correct = false;
    if (right) input.parentElement.classList.add('correct');
    else if (input.checked) input.parentElement.classList.add('missed');
  });
  $('fieldset').disabled = true;
  $('#quiz button').hidden = true;
  feedback.textContent = (correct ? 'Верно! ' : 'Сверьте ответ. ') +
    'Цикл выводит Венеру, Сатурн и Нептун в этом порядке, каждую планету с новой строки. Сам список остаётся прежним.';
  pass(1);
};
$('#number').onsubmit = event => {
  event.preventDefault();
  if (completed !== 2) return;
  const input = $('#answer');
  if (input.value.trim() !== '3') {
    $('#hint').textContent = 'Посчитайте строки в таблице без заголовка и попробуйте ещё раз.';
    input.setAttribute('aria-invalid','true');
    input.select();
    return;
  }
  input.removeAttribute('aria-invalid');
  input.readOnly = true;
  $('#number button').hidden = true;
  $('#hint').textContent = 'Верно! Три элемента дают три вызова print().';
  pass(2);
};

const planets = ['Венера','Сатурн','Нептун'];
let step = 0;
function displayStep() {
  const current = planets[step - 1];
  $('#prev').disabled = step === 0;
  $('#next').disabled = step === 4;
  $('#position').textContent = step === 0 ? 'Старт' : current ? 'Итерация ' + step : 'Конец цикла';
  $('#current').textContent = step === 0 ? 'Берём первый элемент списка.' :
    current ? 'planet = "' + current + '"' : 'Элементов больше нет. Цикл завершён.';
  $('.trace pre').textContent = planets.slice(0,step).join('\n');
  $('.lens').style.opacity = current ? '1' : '0';
  if (current) $('.lens').style.left = ['16%','50%','84%'][step - 1];
  if (step === 4) {
    if (completed === 4) $('#prev').focus({preventScroll:true});
    else pass(3);
  }
  if (step === 0 && document.activeElement === $('#prev')) $('#next').focus({preventScroll:true});
}
$('#prev').onclick = () => { step--; displayStep() };
$('#next').onclick = () => { step++; displayStep() };
displayStep();
$('#reset').onclick = () => location.reload();
