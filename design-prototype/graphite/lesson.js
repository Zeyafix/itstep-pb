'use strict';
const $ = query => document.querySelector(query);
const all = query => [...document.querySelectorAll(query)];
const sections = all('main > section');
const narrow = matchMedia('(max-width:930px)');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const frames = ['Старт','Подъём','Полёт'];
let passed = 0;
let step = 0;

function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  $('#theme use').setAttribute('href',dark ? '#sun' : '#moon');
  $('#theme').title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
}
syncTheme();
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try {localStorage.setItem('graphite-theme',root.dataset.theme)} catch {}
  syncTheme();
};

function toggle(open) {
  const overlay = open && narrow.matches;
  document.body.classList.toggle('open',open);
  $('#sidebar').inert = !open;
  $('#lesson').inert = $('.skip').inert = overlay;
  $('.shade').hidden = !overlay;
  $('#menu').setAttribute('aria-expanded',open);
  $('#menu').setAttribute('aria-label',open ? 'Скрыть содержание' : 'Показать содержание');
  if(overlay) $('nav button[aria-current]')?.focus();
}
function closeMenu() {
  toggle(false);
  $('#menu').focus();
}
$('#menu').onclick = () => toggle($('#sidebar').inert);
$('.shade').onclick = closeMenu;
narrow.onchange = () => toggle(!narrow.matches);
toggle(!narrow.matches);
document.addEventListener('keydown',e => {
  if($('#sidebar').inert) return;
  if(e.key === 'Escape') closeMenu();
  if(narrow.matches && e.key === 'Tab') {
    if(document.activeElement === $('footer a') && !e.shiftKey) {
      e.preventDefault(); $('#menu').focus();
    } else if(document.activeElement === $('#menu') && e.shiftKey) {
      e.preventDefault(); $('footer a').focus();
    }
  }
});

function scrollToElement(el,block='start') {
  el.scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth',block});
}
const buttons = sections.map((section,i) => {
  const button = document.createElement('button');
  button.innerHTML = '<span class="thumb" aria-hidden="true"><canvas width="400" height="172"></canvas><svg><use href="#lock"/></svg></span>';
  const [shot,zoom] = [[1,1],[0,1.6],[1,2.3],[2,1]][i];
  film.draw(button.querySelector('canvas'),shot,zoom);
  button.append((i+1) + '. ' + section.dataset.title);
  button.disabled = i>0;
  button.setAttribute('aria-controls',section.id);
  button.onclick = () => {
    if(narrow.matches) toggle(false);
    section.focus({preventScroll:true});
    scrollToElement(section);
  };
  $('nav').append(button);
  return button;
});
function track() {
  const distance = root.scrollHeight-innerHeight;
  const reachedBottom = distance-scrollY<2;
  const current = sections.findLastIndex(el => !el.hidden &&
    (reachedBottom || el.getBoundingClientRect().top<Math.max(160,innerHeight*.29)));
  buttons.forEach((button,i) => {
    if(i === Math.max(0,current)) button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  });
  $('#progress').style.transform = 'scaleX(' + (distance>0 ? scrollY/distance : 0) + ')';
}
function updateMeter() {
  $('.meter span').textContent = 'Пройдено ' + passed + ' из 4';
  all('.meter i').forEach((item,i)=>item.classList.toggle('done',i<passed));
  track();
}
updateMeter();
addEventListener('scroll',track,{passive:true});
new ResizeObserver(track).observe($('main'));

function show(el) {
  el.hidden = false;
  el.classList.add('appear');
}
function pass(point) {
  if(point !== passed+1) return;
  passed = point;
  if(point === 1) show($('#example'));
  if(point < sections.length) {
    show(sections[point]);
    buttons[point].disabled = false;
    buttons[point].classList.add('unlocked');
  } else {
    show($('#end'));
    scrollToElement($('#end h3'),'nearest');
  }
  updateMeter();
}
$('#start').onclick = () => {
  pass(1);
  $('#start').setAttribute('aria-expanded','true');
  $('#example').focus({preventScroll:true});
  scrollToElement($('#example'));
};

function feedback(form,message,error=false) {
  const result = form.querySelector('.feedback');
  result.textContent = message;
  result.classList.toggle('error',error);
  scrollToElement(result,'nearest');
}
$('#quiz').onsubmit = e => {
  e.preventDefault();
  const chosen = all('#quiz input:checked').map(input=>input.value);
  if(!chosen.length) {
    feedback(e.currentTarget,'Выберите хотя бы один вариант.',true);
    return;
  }
  const right = chosen.length === frames.length && frames.every(value=>chosen.includes(value));
  pass(2);
  feedback(e.currentTarget,right ?
    'Верно! В терминале появятся «Старт», «Подъём» и «Полёт».' :
    'Команда выводит значения переменной — «Старт», «Подъём» и «Полёт». Можно исправить ответ или продолжить урок.');
};
$('#number').onsubmit = e => {
  e.preventDefault();
  const input = $('#answer');
  if(input.value.trim() !== String(frames.length)) {
    input.setAttribute('aria-invalid','true');
    feedback(e.currentTarget,'Посчитайте все элементы, включая оба дубля подъёма.',true);
    input.select();
    return;
  }
  input.removeAttribute('aria-invalid');
  input.readOnly = true;
  $('#number button').disabled = true;
  pass(3);
  feedback(e.currentTarget,'Верно! В первой строке появится «Старт», а в двух следующих — «Подъём».');
};

function render() {
  film.draw($('#monitor'),Math.max(0,step-1));
  $('#monitor').style.opacity = step ? '1' : '.28';
  $('#counter').textContent = step + ' / ' + frames.length;
  $('#current').textContent = step ? 'frame = "' + frames[step-1] + '"' : 'Цикл ещё не начался';
  $('#lines').textContent = frames.slice(0,step).join('\n');
  all('.strip canvas').forEach((cell,i)=>cell.classList.toggle('active',i===step-1));
  $('#prev').disabled = !step;
  $('#next').disabled = step === frames.length;
  if(step === frames.length) pass(4);
}
render();
$('#prev').onclick = () => {step--;render()};
$('#next').onclick = () => {step++;render()};
$('#reset').onclick = () => location.reload();

let toast;
for(const button of all('.copy')) {
  button.onclick = async () => {
    const code = button.nextElementSibling.querySelector('code');
    try {
      await navigator.clipboard.writeText(code.textContent);
      $('#notice').textContent = 'Код скопирован';
    } catch {
      getSelection().selectAllChildren(code);
      $('#notice').textContent = 'Код выделен. Нажмите Ctrl+C.';
    }
    clearTimeout(toast);
    toast = setTimeout(()=>$('#notice').textContent='',1800);
  };
}
