'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const icons = {
  panel: 'M3 4h18v16H3zM9 4v16',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  expand: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  shrink: 'M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20.5 14.2A9 9 0 1 1 9.8 3.5a7.5 7.5 0 0 0 10.7 10.7Z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20',
  file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',
  lock:'M6 10h12v10H6zM8 10V7a4 4 0 1 1 8 0v3',
  keyboard:'M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15h6',
  back:'M20 12H4m7-7-7 7 7 7', right:'m9 6 6 6-6 6', left:'m15 6-6 6 6 6', down:'m6 9 6 6 6-6',
  downArrow:'M12 4v16m-6-6 6 6 6-6',
  bug:'M6 11q0-3 3-3h6q3 0 3 3v4a6 6 0 0 1-12 0zM9 8V6a3 3 0 0 1 6 0v2M12 13v8M3 6l4 4m10 0 4-4M2 13h4m12 0h4M3 20l4-3m10 0 4 3M8 2l2 2m4 0 2-2',
  restart:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
  play:'M6 4 20 12 6 20z', pause:'M8 5v14M16 5v14', step:'M3 6l10 6-10 6zM18 5v14',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  code:'m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
  terminal:'m4 5 7 7-7 7m9 0h7', edit:'M4 16 16 4q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  copy:'M9 9h11v12H9zM5 15H3V3h11v2',
  alert:'M12 3 2 21h20zM12 10v4m0 3v.2', check:'M4 12l5 5L20 6', cross:'M5 5l14 14M5 19 19 5',
  question:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2.3Q12 12 12 14m0 3v.1',
  bulb:'M9 18q0-3-2-5a7 7 0 1 1 10 0q-2 2-2 5ZM10 21h4'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}
function tool(button, name, title) {
  button.innerHTML = icon(name);
  button.title = title;
  button.setAttribute('aria-label', title);
}
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
$$('button[aria-label]').forEach(el => el.title = el.getAttribute('aria-label'));

// Both views use the same board. Each SVG instance needs its own paint server IDs.
const colors = ['red','green','blue'];
const dyes = [
  ['#ff9a94','#fc4e5e','#a71640'],
  ['#a3ffda','#2bdb97','#087a60'],
  ['#91dfff','#4397ff','#3141bc']
];
function board(container, interactive) {
  const id = container.id;
  const chips = colors.map((name, i) => {
    const [shine, hue, dark] = dyes[i];
    const x = 128 + 192*i;
    const key = id+i;
    const points = '0,-47 81,0 0,47 -81,0';
    const contacts = Array.from({length:9}, (_,n) => `<path transform="translate(${9+n*7.7} ${46-n*4.46})" d="M-2 0v10l7 4 4-2.4-6-3.5V-3" fill="url(#${id}-pin)" stroke="#262930" stroke-width=".7"/>`).join('');
    return `
      <defs>
        <linearGradient id="${key}-cap" x1=".1" y1=".05" x2=".75" y2="1">
          <stop stop-color="${shine}"/><stop offset=".52" stop-color="${hue}"/><stop offset="1" stop-color="${dark}"/>
        </linearGradient>
        <radialGradient id="${key}-glow"><stop stop-color="${hue}" stop-opacity=".9"/><stop offset="1" stop-color="${hue}" stop-opacity="0"/></radialGradient>
      </defs>
      <g transform="translate(${x},115)">
        <ellipse cy="33" rx="99" ry="54" fill="url(#${id}-shade)"/>
        <polygon points="${points}" fill="#0e1117" stroke="#535865" stroke-width="5" transform="translate(0 18)"/>
        <g transform="translate(0,9)">${contacts}<g transform="scale(-1 1)">${contacts}</g></g>
        <g class="chip">
          <ellipse class="light" cy="18" rx="125" ry="98" fill="url(#${key}-glow)"/>
          <path d="M-80 0V14L0 61 80 14V0" fill="#222631" stroke="#0e1116" stroke-width="3"/>
          <path d="M0 47V61L80 14V0" fill="#444a56"/>
          <path d="M-80 10 0 57 80 10" stroke="${hue}" stroke-width="3"/>
          <path class="light" d="M-80 10 0 57 80 10" stroke="${shine}" stroke-width="5"/>
          <polygon points="${points}" stroke="#818797" fill="url(#${id}-metal)" stroke-width="2"/>
          <polygon points="${points}" stroke="#10131a" fill="#141921" transform="scale(.89)" stroke-width="2"/>
          <path d="M-63-7V1L0 38 63 1V-7" fill="${dark}" stroke="${hue}" stroke-width="1.5"/>
          <g transform="translate(0 -7) scale(.78)">
            <polygon points="${points}" stroke="${shine}" fill="url(#${key}-cap)" stroke-width="2"/>
            <polygon points="${points}" stroke="#fff" stroke-opacity=".38" transform="scale(.9)"/>
            <path fill="white" fill-opacity=".13" d="M-80 0 0-46 27-30-55 14z"/>
            <g transform="matrix(1 .57 -1 .57 0 0)">
              <text y="17" text-anchor="middle" fill="#141721" fill-opacity=".8" font-size="51" font-weight="700">${name[0].toUpperCase()}</text>
            </g>
          </g>
          <circle cx="-69" r="2.4" fill="${shine}"/>
          <circle cx="69" r="2.4" fill="#aaaeb7"/>
          <g class="base-label"><text y="105" text-anchor="middle" font-size="18" fill="var(--dim)">"${name}"</text></g>
          <g class="selected">
            <path d="M0 71v15" stroke="var(--${i===0?'red':i===1?'green':'accent'})" stroke-width="1.7"/>
            <rect x="-48" y="86" width="96" height="35" rx="6" fill="var(--bar)" stroke="var(--${i===0?'red':i===1?'green':'accent'})" stroke-width="1.5"/>
            <text y="110" text-anchor="middle" font-size="18" fill="var(--${i===0?'red':i===1?'green':'accent'})">"${name}"</text>
          </g>
        </g>
      </g>`;
  }).join('');
  const wiring = `<g stroke="var(--trace)" stroke-width="1.45">
    <path d="M0 98h23l34 20h520l39-23h24M0 108h20l35 20h524l37-22h24M0 118h18l34 20h537l30-18h21"/>
    <path d="M0 35h47l101 58m-56-70 71 41 37-21h61l61 35m-163 25 65-38h32l61 35M0 78h19l37-21"/>
    <path d="M640 42h-39l-60 35m99-21h-36l-60 35M370 0v24l46 27h39l41 24m-178 4 59-34 31 18h41l37 21M511 0v55"/>
    <path d="M0 221h32l56-32v-35m66 8 48 28h40l51-30m-146-2 53 42h46l65-38M227 260v-37l102-59"/>
    <path d="M355 145l94 55v60m-80-117 76 44 42-24m153 50h-43l-56-32v-29m99 50h-40l-51-30v-25"/>
    <g fill="var(--bg)">${[[92,23],[200,43],[224,65],[416,51],[511,55],[602,42],[32,221],[202,190],[227,223],[246,200],[445,187],[597,213]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>
  </g>`;
  container.innerHTML = `<div class="board-art">
    <svg viewBox="0 0 640 260" class="circuit" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-pin" x2=".7" y2="1"><stop stop-color="#444a54"/><stop offset=".5" stop-color="#dfe3ed"/><stop offset="1" stop-color="#777f8b"/></linearGradient>
        <linearGradient id="${id}-metal" x2="1" y2=".3"><stop stop-color="#383d47"/><stop offset=".5" stop-color="#818997"/><stop offset="1" stop-color="#333740"/></linearGradient>
        <radialGradient id="${id}-shade"><stop stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      </defs>${wiring}${chips}
    </svg>
    ${interactive ? colors.map((c,i)=>`<button class="chip-target" style="left:${5.5+30*i}%" aria-label="Выбрать ${c}" title="Выбрать ${c}"></button>`).join('') : ''}
  </div>`;
}
board($('#board'),true);
board($('#traceBoard'),false);
$('#items').innerHTML = colors.map((color,i)=>`<button data-color="${color}"><span>[${i}]</span>"${color}"</button>`).join('');

let active = 0;
let interval;
function showChip(index) {
  active = (index+colors.length)%colors.length;
  $$('#board .chip').forEach((chip,i)=>chip.classList.toggle('on',i===active));
  for (const selector of ['.chip-target','#items button']) {
    $$(selector).forEach((button,i)=>button.setAttribute('aria-pressed',i===active));
  }
  $('#counter').textContent = `Итерация ${active+1} из 3`;
  $('#current').textContent = JSON.stringify(colors[active]);
  $('#current').dataset.color = colors[active];
}
function stop() {
  clearInterval(interval);
  interval = null;
  tool($('#play'),'play','Запустить перебор');
}
function selectChip(index) {
  stop();
  showChip(index);
}
for (const selector of ['.chip-target','#items button']) {
  $$(selector).forEach((button,i)=>button.onclick = ()=>selectChip(i));
}
$('#restart').onclick = ()=>selectChip(0);
$('#step').onclick = ()=>selectChip(active+1);
$('#play').onclick = ()=>{
  if (interval) return stop();
  if (active===colors.length-1) showChip(0);
  tool($('#play'),'pause','Пауза');
  interval = setInterval(()=>{
    showChip(active+1);
    if (active===2) stop();
  },1150);
};
$('#preview').onkeydown = event=>{
  if (['ArrowLeft','ArrowRight'].includes(event.key)) {
    event.preventDefault();
    selectChip(active+(event.key==='ArrowRight'?1:-1));
  } else if (event.key===' ' && event.target===$('#preview')) {
    event.preventDefault();
    $('#play').click();
  }
};
showChip(0);


// Panel, reading progress and section locks
const sections = $$('main > section');
const compact = matchMedia('(max-width:1000px)');
function panel(open) {
  document.body.classList.toggle('open',open);
  $('#sidebar').inert = !open;
  $('main').inert = compact.matches && open;
  $('.shade').hidden = !open || !compact.matches;
  $('#toggle').setAttribute('aria-expanded',open);
  tool($('#toggle'),'panel',open?'Скрыть содержание':'Показать содержание');
}
function jump(target) {
  if (compact.matches) panel(false);
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
const links = sections.map((section,i)=>{
  const button = document.createElement('button');
  button.disabled = section.hidden;
  button.innerHTML = `<i>${icon(['file','restart','bug','check'][i])}</i>${section.dataset.title}<i>${section.hidden?icon('lock'):''}</i>`;
  button.setAttribute('aria-controls',section.id);
  button.onclick = ()=>jump(section);
  $('nav').append(button);
  return button;
});
function updateReading() {
  const height = root.scrollHeight-innerHeight;
  const progress = height>0 ? Math.min(1,Math.max(0,scrollY/height)) : 0;
  $('#reading').style.transform = `scaleX(${progress})`;
  const activeSection = sections.findLastIndex(section=>!section.hidden &&
    (progress>=.995 || section.getBoundingClientRect().top<120));
  links.forEach((link,i)=>{
    if (i===Math.max(0,activeSection)) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
$('#toggle').onclick = ()=>panel(!document.body.classList.contains('open'));
$('.shade').onclick = ()=>{panel(false);$('#toggle').focus()};
$('.skip').onclick = ()=>panel(false);
compact.onchange = ()=>panel(!compact.matches);
panel(!compact.matches);
window.addEventListener('scroll', updateReading,{passive:true});
window.addEventListener('resize',updateReading);
new ResizeObserver(updateReading).observe($('main'));
function theme(name) {
  root.dataset.theme = name;
  const light = name==='light';
  tool($('#theme'),light?'moon':'sun',light?'Включить тёмную тему':'Включить светлую тему');
}
$('#theme').onclick = ()=>theme(root.dataset.theme==='dark'?'light':'dark');
theme(root.dataset.theme);
$('#focus').hidden = !document.fullscreenEnabled;
$('#focus').onclick = async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen();
  } catch { message('Полноэкранный режим недоступен'); }
};
document.onfullscreenchange = ()=>tool($('#focus'),document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран');

const dialog = $('dialog');
function modal(id,title) {
  for (const child of $$('dialog > :not(.modal-head)')) child.hidden = child.id!==id;
  $('#dialogTitle').textContent = title;
  dialog.showModal();
  document.getElementById(id).querySelector('input,button')?.focus();
}
$('#close').onclick = ()=>dialog.close();
$('#hotkeys').onclick = ()=>modal('keys','Горячие клавиши');
$('#font').onclick = ()=>modal('size','Размер текста');
function resize(percent) {
  root.style.fontSize = percent+'%';
  $('#resetSize').textContent = percent+'%';
  $('#smaller').disabled = percent<=90;
  $('#larger').disabled = percent>=125;
}
$('#smaller').onclick = ()=>resize(parseInt($('#resetSize').textContent)-5);
$('#larger').onclick = ()=>resize(parseInt($('#resetSize').textContent)+5);
$('#resetSize').onclick = ()=>resize(100);

function search() {
  const query = $('#query').value.toLowerCase().trim();
  const found = query ? $$('main h1,main h2,main h3,main p,main li,main tr,main pre,main legend,main label')
    .filter(el=>!el.closest('[hidden]') && el.innerText.toLowerCase().includes(query)) : sections.filter(s=>!s.hidden);
  $('#hits').replaceChildren();
  if (!found.length) $('#hits').textContent = 'Совпадений нет. Попробуйте другое слово.';
  for (const target of found) {
    const button = document.createElement('button');
    button.textContent = target.dataset.title || target.innerText.trim();
    button.onclick = ()=>{
      dialog.close();
      jump(target);
      target.classList.add('found');
      setTimeout(()=>target.classList.remove('found'),1800);
    };
    $('#hits').append(button);
  }
}
$('#query').oninput = search;
$('#query').onkeydown = event=>{
  if (event.key==='Escape') {
    event.preventDefault();
    event.stopPropagation();
    dialog.close();
  }
};
$('#search').onclick = ()=>{
  $('#query').value = '';
  search();
  modal('find','Поиск по уроку');
};

let notice;
function message(text) {
  clearTimeout(notice);
  $('#toast').textContent = text;
  notice = setTimeout(()=>$('#toast').textContent='',2300);
}
async function copy(target) {
  try {
    await navigator.clipboard.writeText(target.textContent);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(target);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    if (!document.execCommand('copy')) return message('Текст выделен. Нажмите Ctrl+C.');
    selection.removeAllRanges();
  }
  message('Скопировано');
}
$$('[data-copy]').forEach(button=>button.onclick = ()=>copy(document.getElementById(button.dataset.copy)));
$$('code:not(pre code, label code)').forEach(token=>{
  const button = document.createElement('button');
  button.className = 'copy-token';
  button.type = 'button';
  button.title = 'Скопировать '+token.textContent;
  button.setAttribute('aria-label',button.title);
  token.replaceWith(button);
  button.append(token);
  button.onclick = ()=>copy(token);
});

// Only the list is editable. Render its strings as text and never execute user input.
function source(target,list) {
  target.innerHTML = '<span class="line" data-n="1">colors = [<span class="string"></span>]</span>\n'+
    '<span class="line" data-n="2"><span class="kw">for</span> color <span class="kw">in</span> colors:</span>\n'+
    '<span class="line" data-n="3">    <span class="fn">print</span>(color)</span>';
  target.querySelector('.string').textContent = list.map(s=>JSON.stringify(s)).join(', ');
}
let edited;
function run(list) {
  edited = list;
  source($('#source'),list);
  $('#result').textContent = list.join('\n');
  $('[data-copy=result]').disabled = !list.length;
  $('#undo').disabled = JSON.stringify(list)===JSON.stringify(colors);
}
run(colors);
source($('#questionCode'),colors);
source($('#numberCode'),['red','red','blue']);
source($('#traceCode'),colors);
$('#undo').onclick = ()=>run(colors);
$('#download').onclick = ()=>{
  const file = new Blob([$('#source').textContent+'\n'],{type:'text/plain;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'colors.py';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
$('#edit').onclick = ()=>{
  $('#values').value = edited.join(', ');
  $('#values').setCustomValidity('');
  modal('editList','Изменить список colors');
};
$('#again').onclick = ()=>{jump($('[data-shot=code]'));$('#edit').click()};
$('#values').oninput = ()=>$('#values').setCustomValidity('');
$('#editList').onsubmit = event=>{
  event.preventDefault();
  const list = $('#values').value.split(',').map(item=>item.trim()).filter(Boolean);
  if (list.length>10) {
    $('#values').setCustomValidity('Оставьте не больше 10 цветов.');
    return $('#values').reportValidity();
  }
  run(list);
  dialog.close();
  jump($('#editor'));
};

// A checkpoint only exposes its immediate successor. A rewind never hides material.
let passed = 0;
function reveal(step) {
  if (passed+1!==step) return;
  passed = step;
  const target = step===1 ? $('#details') : sections[step-1];
  target.hidden = false;
  target.classList.add('reveal');
  if (step>1) {
    const link = links[step-1];
    link.disabled = false;
    link.lastElementChild.innerHTML = '';
    link.classList.add('unlocked');
  }
  $$('.segments i')[step-1].classList.add('done');
  $('#count').textContent = step+' / 4';
  $('#announce').textContent = step===1 ? 'Открыт пример кода и задание.' : 'Открыт раздел «'+target.dataset.title+'».';
  updateReading();
}
$('[data-action=start]').onclick = ()=>{
  stop();
  reveal(1);
  jump($('#details'));
};
const options = ['red','color','green','colors','blue','"red"','RGB'];
for (const value of options) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.value = value;
  label.append(input,value,document.createElement('small'));
  $('#options').append(label);
}
const choices = $$('#options input');
const submitChoices = $('[data-action=choice]');
$('#quiz').onchange = ()=>submitChoices.disabled = !choices.some(el=>el.checked);
$('#quiz').onsubmit = event=>{
  event.preventDefault();
  if (!choices.some(el=>el.checked) || passed!==1) return;
  let correct = true;
  for (const input of choices) {
    const valid = colors.includes(input.value);
    const result = input.nextElementSibling;
    result.textContent = valid ? (input.checked?'Верно':'Пропущено') : (input.checked?'Лишний выбор':'Нет в выводе');
    result.className = valid===input.checked ? (valid?'yes':'muted') : 'no';
    if (valid!==input.checked) correct = false;
    input.disabled = true;
  }
  submitChoices.hidden = true;
  $('#analysis').textContent = (correct?'Всё верно! ':'')+'В консоли появятся red, green и blue. Команда print выводит значения строк без кавычек. Имена переменных в вывод не попадают.';
  reveal(2);
  $('#analysis').tabIndex = -1;
  $('#analysis').focus({preventScroll:true});
  $('#analysis').scrollIntoView({block:'nearest'});
};
const answer = $('#answer');
answer.oninput = ()=>{
  answer.removeAttribute('aria-invalid');
  $('#feedback').textContent = '';
};
$('#number').onsubmit = event=>{
  event.preventDefault();
  if (passed!==2) return;
  const correct = answer.valueAsNumber===3;
  $('#feedback').className = correct?'yes':'no';
  $('#feedback').textContent = correct ? 'Верно! Два раза появится red и ещё один раз blue.' :
    answer.value ? 'Попробуйте ещё раз. Оба вхождения red считаются отдельно.' : 'Введите число повторов.';
  if (!correct) {
    answer.setAttribute('aria-invalid','true');
    answer.focus();
    return;
  }
  answer.readOnly = true;
  $('[data-action=answer]').disabled = true;
  reveal(3);
  jump($('#trace'));
};
let position = 0;
const prev = $('[data-action=prev]');
const next = $('[data-action=next]');
function trace(index) {
  position = index;
  const atEnd = index===colors.length;
  const output = colors.slice(0,index);
  $$('#traceBoard .chip').forEach((chip,i)=>chip.classList.toggle('on',i===index-1));
  $$('#traceCode .line').forEach((line,i)=>line.classList.toggle('highlight',i===(index?2:0)));
  $('#traceCount').textContent = 'Шаг '+index+' из 3';
  $('#state').textContent = index ? `color = "${output.at(-1)}". Команда print вывела ${output.at(-1)}.${atEnd?' Список закончился.':''}` : 'Список готов. Переменная color ещё не получила значение.';
  $('#out').textContent = output.join('\n');
  $('[data-copy=out]').disabled = !position;
  prev.disabled = !position;
  $('#rewind').disabled = !position;
  next.disabled = atEnd;
  if (atEnd) reveal(4);
  if (passed>=3 && document.activeElement===document.body) {
    (atEnd?prev:next).focus({preventScroll:true});
  }
}
prev.onclick = ()=>trace(position-1);
next.onclick = ()=>trace(position+1);
$('#rewind').onclick = ()=>trace(0);
trace(0);

document.addEventListener('keydown',event=>{
  if (dialog.open) return;
  if ((event.ctrlKey || event.metaKey) && event.code==='KeyK') {
    event.preventDefault();
    $('#search').click();
  }
  if (event.key==='Escape' && document.body.classList.contains('open')) {
    panel(false);
    $('#toggle').focus();
  }
  if (compact.matches && document.body.classList.contains('open')) {
    if (event.key==='Tab') {
      const first = $('#toggle');
      const last = $('.side-bottom a');
      if (event.shiftKey && document.activeElement===first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement===last) {
        event.preventDefault();
        first.focus();
      }
    }
    return;
  }
  if (event.key==='F10' && passed>=3) {
    event.preventDefault();
    (event.shiftKey?prev:next).click();
    $('#debugger').scrollIntoView({block:'nearest'});
  }
});
