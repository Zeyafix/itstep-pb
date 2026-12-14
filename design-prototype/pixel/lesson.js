const $ = selector => document.querySelector(selector);
const sections = [...document.querySelectorAll('main section')];
const menu = $('#menu'), sidebar = $('#sidebar');
const mobile = matchMedia('(max-width: 890px)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const items = ['ягода','самоцвет','ключ'];
let progress = 0, step = 0;

function showMenu(open) {
  sidebar.hidden = !open;
  $('#shade').hidden = !mobile.matches || !open;
  document.body.classList.toggle('closed', !open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? 'Скрыть содержание' : 'Показать содержание');
  $('main').inert = mobile.matches && open;
  $('.skip').inert = mobile.matches && open;
}
showMenu(!mobile.matches);
mobile.addEventListener('change', () => showMenu(!mobile.matches));
menu.onclick = () => showMenu(sidebar.hidden);
$('#shade').onclick = () => showMenu(false);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !sidebar.hidden) {
    showMenu(false);
    menu.focus();
  }
});

function sprite(key, className) {
  const image = document.createElement('canvas');
  image.setAttribute('aria-hidden','true');
  image.width = image.height = sprites[key].length;
  if (className) image.className = className;
  stamp(image.getContext('2d'),key);
  return image;
}

const buttons = sections.map((section,i) => {
  section.tabIndex = -1;
  const title = section.querySelector('h2');
  title.dataset.level = String(i+1).padStart(2,'0');
  const button = document.createElement('button');
  button.disabled = i > 0;
  button.setAttribute('aria-controls', section.id);
  const icon = document.createElement('span');
  icon.className = 'node';
  icon.append(sprite(['fox','berry','key','flag'][i]),sprite('lock','padlock'));
  button.append(icon,title.textContent);
  button.onclick = () => {
    if (mobile.matches) showMenu(false);
    section.focus({preventScroll:true});
    section.scrollIntoView({behavior:motion.matches?'instant':'smooth'});
  };
  $('nav').append(button);
  return button;
});

function track() {
  const remaining = root.scrollHeight - innerHeight;
  $('#reader').style.width = remaining>0 ? Math.min(100,scrollY/remaining*100)+'%' : '0';
  let here = 0;
  sections.forEach((section,i) => {
    if (!section.hidden && section.getBoundingClientRect().top <= innerHeight * .36) here = i;
  });
  if (remaining>0 && scrollY>=remaining-1) here=Math.min(progress,sections.length-1);
  buttons.forEach((button,i)=>{
    if (i===here) button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',track,{passive:true});
new ResizeObserver(track).observe($('main'));

function pass(number) {
  if (number !== progress+1) return;
  progress = number;
  const reveal = [];
  if (number===1) reveal.push($('#example'));
  if (number<sections.length) {
    reveal.push(sections[number]);
    buttons[number].disabled = false;
    $('#notice').textContent = 'Открыт раздел «'+buttons[number].textContent+'».';
  } else {
    reveal.push($('#end'));
    $('#notice').textContent = 'Уровень пройден!';
  }
  for(const element of reveal) {
    element.hidden = false;
    element.classList.add('opened');
  }
  track();
}

$('#start').onclick = e => {
  e.target.hidden = true;
  pass(1);
  const example = $('#example');
  example.tabIndex = -1;
  example.focus({preventScroll:true});
  example.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
};
function revealAnswer(form) {
  form.querySelector('[role=status]').scrollIntoView({
    block:'nearest', behavior:motion.matches?'instant':'smooth'
  });
}
$('#pick').onsubmit = e => {
  e.preventDefault();
  const chosen = [...e.target.querySelectorAll(':checked')].map(input=>input.value);
  const output = e.target.querySelector('[role=status]');
  if (!chosen.length) {
    output.textContent = 'Выберите хотя бы один вариант.';
    revealAnswer(e.target);
    return;
  }
  const correct = chosen.length === items.length && items.every(item=>chosen.includes(item));
  output.textContent = correct ? 'Верно! В терминале появятся все три названия в порядке списка.' :
    'В терминале появятся «ягода», «самоцвет» и «ключ». Команда print(item) выводит значение переменной. Можно исправить ответ или идти дальше.';
  pass(2);
  revealAnswer(e.target);
};
$('#count').onsubmit = e => {
  e.preventDefault();
  const ok = $('#value').value.trim() === '3';
  $('#value').setAttribute('aria-invalid', !ok);
  $('#hint').textContent = ok ? 'Верно! Три находки, три прибавления единицы. Теперь пройдите тропу вместе с Фином.' :
    'Попробуйте ещё раз. Начните с нуля и добавьте по единице за каждый элемент списка.';
  if (ok) pass(3);
  else $('#value').select();
  revealAnswer(e.target);
};

const inventory = $('.bag .slots');
const inline = $('[data-view=loop] .slots');
for (const slot of inventory.children) {
  const copy = document.createElement('span');
  copy.append(sprite(slot.firstElementChild.dataset.sprite));
  inline.append(copy);
}
function drawStep() {
  landscape($('#way'),step);
  for(const row of [inventory,inline]) {
    [...row.children].forEach((slot,i) => {
      slot.classList.toggle('full',i<step);
      slot.setAttribute('aria-hidden',i>=step);
    });
  }
  $('#bag-caption').textContent = !step ? 'Пока пусто' : 'Собрано '+step+' из 3';
  $('#counter').textContent = 'count = '+step;
  $('#step').textContent = step===0 ? 'Фин в начале пути. Счётчик равен нулю.' :
    'Шаг '+step+' из 3. Сейчас item = «'+items[step-1]+'», count = '+step+'.';
  $('#prev').disabled = step===0;
  $('#next').disabled = step===items.length;
}
function moveBy(delta) {
  step+=delta;
  drawStep();
  if (step === items.length) pass(4);
}
$('#prev').onclick = () => moveBy(-1);
$('#next').onclick = () => moveBy(1);
$('#restart').onclick = () => location.reload();

function paint() {
  landscape($('#landscape'));
  drawStep();
}
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark':'light';
  paint();
};
paint();

$('#copy').onclick = async e => {
  const button = e.currentTarget;
  const code = button.nextElementSibling;
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.textContent = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    button.textContent = 'Нажмите Ctrl+C';
  }
  setTimeout(()=>button.textContent='Копировать',2200);
};
