const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 900px)');
const sidebar = $('#sidebar');
const toggle = $('#toggle');
const sections = all('main section');
const header = $('header');
const tracks = sections.map((section, index) => {
  const button = document.createElement('button');
  button.innerHTML = section.querySelector('h2').innerHTML.replace(' /','') + icon(index ? 'lock' : 'equalizer');
  button.disabled = index > 0;
  button.setAttribute('aria-controls', section.id);
  button.onclick = () => {
    if (mobile.matches) showContents(false);
    section.querySelector('h2').focus({preventScroll:true});
    section.scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth'});
  };
  $('nav').append(button);
  return button;
});

function showContents(open) {
  sidebar.inert = !open;
  $('#lesson').inert = mobile.matches && open;
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Скрыть содержание' : 'Показать содержание');
}
showContents(!mobile.matches);
toggle.onclick = () => showContents(sidebar.inert);
$('#shade').onclick = () => showContents(false);
mobile.onchange = () => showContents(!mobile.matches);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !sidebar.inert) {
    showContents(false);
    toggle.focus();
  }
});
function updateTheme() {
  $('#theme').innerHTML = icon(root.dataset.theme === 'light' ? 'moon' : 'sun');
}
updateTheme();
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  updateTheme();
};

let progress = 0;
function refresh() {
  const max = root.scrollHeight - innerHeight;
  const atBottom = max > 1 && scrollY >= max - 2;
  $('#progress').style.width = (max > 1 ? Math.max(0,scrollY/max*100) : 0) + '%';
  const active = sections.findLastIndex(section =>
    !section.hidden && (atBottom || section.getBoundingClientRect().top <= header.offsetHeight + innerHeight * .28));
  tracks.forEach((button,index) => {
    if (Math.max(0,active) === index) button.setAttribute('aria-current','location');
    else button.removeAttribute('aria-current');
  });
}
addEventListener('scroll',refresh,{passive:true});
new ResizeObserver(refresh).observe($('#lesson'));
refresh();

// Each checkpoint is one-way, even after going backwards through the trace.
function pass(number, more) {
  if (progress + 1 !== number) return;
  progress = number;
  $('#count').textContent = progress + ' из 4';
  all('.meter i')[number - 1].classList.add('on');
  const done = tracks[number - 1];
  done.querySelector('svg').outerHTML = icon('check');
  done.setAttribute('aria-label',done.textContent + ', пройдено');
  const next = tracks[number];
  if (next) {
    next.disabled = false;
    next.classList.add('unlocked');
    next.querySelector('svg').outerHTML = icon('equalizer');
  }
  const blocks = [more,sections[number]].filter(Boolean);
  for (const block of blocks) {
    block.hidden = false;
    block.classList.add('opened');
  }
  const first = blocks[0];
  refresh();
  // Keep the student's answer and feedback visible above the reveal.
  const delta = first.getBoundingClientRect().top - Math.max(innerHeight * .43,header.offsetHeight + 135);
  if (delta > 0 && number < 4) scrollBy({top:delta,behavior:reduce.matches ? 'instant' : 'smooth'});
}

$('#discover').onclick = event => {
  const button = event.currentTarget;
  button.setAttribute('aria-expanded','true');
  button.innerHTML = 'Разбор открыт ' + icon('check');
  button.disabled = true;
  pass(1,$('#explain'));
};
$('#choose').onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form).getAll('value');
  const feedback = form.querySelector('[role=status]');
  if (!values.length) {
    feedback.textContent = 'Отметьте хотя бы один вариант.';
    return;
  }
  const correct = values.join('') === '034';
  feedback.textContent = correct ? 'Верно! В список входят все три выбранных звука.' :
    'В переменную попадают только три строки из списка — «Бочка», «Хлопок» и «Хэт». Сверьтесь с таблицей ниже.';
  form.querySelector('fieldset').disabled = true;
  form.querySelector('button').disabled = true;
  pass(2,$('#answers'));
};
$('#write').onsubmit = event => {
  event.preventDefault();
  const field = $('#answer');
  if (!/^0*3$/.test(field.value.trim())) {
    field.setAttribute('aria-invalid','true');
    $('#response').textContent = field.value.trim() ? 'Попробуйте ещё раз. Посчитайте оба удара бочки по отдельности.' : 'Введите число строк.';
    field.focus();
    field.select();
    return;
  }
  field.removeAttribute('aria-invalid');
  $('#response').textContent = 'Верно! Сначала увидим «Бочка» два раза, затем «Хэт».';
  field.readOnly = true;
  $('#write button').disabled = true;
  pass(3);
};
const names = all('.keys button').map(button => button.textContent);
let step = 0;
function trace(n) {
  step = n;
  $('#prev').disabled = n === 0;
  $('#next').disabled = n === names.length;
  all('.tape span, .trace em').forEach((item,i) => item.classList.toggle('on',i % names.length === n-1));
  $('#result').textContent = names.slice(0,n).join('\n');
  $('#step').textContent = n ? 'Шаг ' + n + ' из 3. Сейчас sound = "' + names[n-1] + '".' : 'Список готов. Цикл ещё не начался.';
  if (n === names.length) pass(4,$('#summary'));
}
trace(0);
$('#prev').onclick = () => trace(step-1);
$('#next').onclick = () => trace(step+1);

for (const button of all('.copy')) {
  button.onclick = async () => {
    const code = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.innerHTML = icon('check');
      button.setAttribute('aria-label','Код скопирован');
    } catch {
      const range = new Range();
      range.selectNodeContents(code);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.setAttribute('aria-label','Код выделен. Скопируйте его с клавиатуры');
    }
    setTimeout(() => {
      button.innerHTML = icon('copy');
      button.setAttribute('aria-label','Скопировать код');
    },1500);
  };
}

// Three envelopes on the sampler screen. The seeded variation keeps the drawing stable.
const svgNS = 'http://www.w3.org/2000/svg';
function drawWave(index) {
  const group = document.createElementNS(svgNS,'g');
  let line = '';
  for (let j=0; j<42; j++) {
    const x = 8 + index*180 + j*4;
    const fraction = j/42;
    const jitter = .5 + .5*Math.sin(j*19.7+1.24);
    const heights = [
      (.22+.78*Math.abs(Math.sin(4*fraction + j*.6))) * Math.exp(-3.3*fraction),
      (.28+.72*jitter)*Math.exp(-2.6*fraction)*(j%7 === 0 ? 1.2 : 1),
      (.35+.65*jitter)*Math.exp(-5*fraction)
    ];
    const size = Math.min(39,1+43*heights[index]);
    line += 'M' + x + ' ' + (45-size) + 'v' + (2*size);
  }
  group.innerHTML = '<path d="' + line + '"/>';
  $('#wave').append(group);
  const mini = document.createElementNS(svgNS,'svg');
  mini.setAttribute('viewBox', index*180 + ' 0 180 90');
  mini.append(group.cloneNode(true));
  all('.tape span')[index].prepend(mini);
}
names.forEach((_,i) => drawWave(i));
const pads = all('.keys button');
const wave = all('#wave g');
const volume = $('#volume');
const play = $('#listen');
let context, master, sequence;
let timers = [];
function volumeChanged() {
  $('.knob').style.setProperty('--angle',(volume.value*2.4-120)+'deg');
  volume.setAttribute('aria-valuetext',volume.value + '%');
  if (master) master.gain.setTargetAtTime(volume.value/100,context.currentTime,.01);
}
volume.oninput = volumeChanged;
volumeChanged();

function setupSound() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = volume.value/100;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume().catch(audioError);
}
function audioError() {
  $('#audio-status').textContent = 'Браузер не смог воспроизвести звук. Следите за подсветкой клавиш.';
}
function hit(index) {
  setupSound();
  const t = context.currentTime;
  const envelope = context.createGain();
  envelope.connect(master);
  const level = envelope.gain;
  level.setValueAtTime(.001,t);
  level.linearRampToValueAtTime(index === 0 ? .8 : .45,t+.004);
  level.exponentialRampToValueAtTime(.0001,t+(index === 2 ? .14 : .39));
  if (index === 0) {
    const drum = context.createOscillator();
    drum.frequency.setValueAtTime(155,t);
    drum.frequency.exponentialRampToValueAtTime(50,t+.09);
    drum.connect(envelope);
    drum.start(t);
    drum.stop(t+.4);
  } else {
    const buffer = context.createBuffer(1,Math.ceil(context.sampleRate*.4),context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = index === 1 ? 'bandpass' : 'highpass';
    filter.frequency.value = index === 1 ? 1350 : 7800;
    if (index === 1) {
      for (const offset of [.018,.036]) {
        level.setValueAtTime(.09,t+offset-.002);
        level.linearRampToValueAtTime(.55,t+offset);
      }
    }
    noise.connect(filter).connect(envelope);
    noise.start(t);
  }
}
function illuminate(index) {
  pads.forEach((pad,i) => {
    pad.classList.toggle('on',i === index);
    wave[i].classList.toggle('on',i === index);
  });
  if (index >= 0) {
    $('.machine').style.setProperty('--lamp',getComputedStyle(pads[index]).getPropertyValue('--cap'));
    try {hit(index)} catch {audioError()}
  }
}
function stop() {
  timers.forEach(clearTimeout);
  timers = [];
  sequence = false;
  illuminate(-1);
  play.classList.remove('on');
  play.innerHTML = icon('play') + '<span>Весь ритм</span>';
}
pads.forEach((pad,i) => {
  pad.onclick = () => {
    stop();
    illuminate(i);
    timers.push(setTimeout(stop,330));
  };
});
play.onclick = () => {
  if (sequence) return stop();
  stop();
  sequence = true;
  play.classList.add('on');
  play.innerHTML = icon('stop') + '<span>Стоп</span>';
  illuminate(0);
  for (let i=1; i<names.length; i++) timers.push(setTimeout(() => illuminate(i),i*520));
  timers.push(setTimeout(stop,names.length*520));
};
addEventListener('pagehide',stop);
