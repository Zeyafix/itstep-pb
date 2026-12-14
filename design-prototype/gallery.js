const main = document.querySelector('main');
const list = document.querySelector('.variants');
const variants = [...list.querySelectorAll('[data-id]')];
const prototypes = new Map(variants.map(button => [button.dataset.id, {
  title: button.querySelector('strong').textContent,
  defaultTheme: button.dataset.defaultTheme,
  format: button.dataset.format || 'png'
}]));
const parts = [...document.querySelectorAll('[data-part]')];
const themes = [...document.querySelectorAll('[data-theme-choice]')];
const compare = document.querySelector('#compare');
const detail = document.querySelector('#detail');
const guide = document.querySelector('#guide');
const first = document.querySelector('article');
const second = first.cloneNode(true);
second.querySelector('select').setAttribute('aria-label', 'Второй прототип');
first.after(second);

const storageKey = 'pb-design-prototype';
let saved;
try { saved = sessionStorage.getItem(storageKey); } catch {}
const params = new URLSearchParams(saved || '');
const requested = new URLSearchParams(location.hash.slice(1));
// A lesson links back with just its own ID. Keep the other half of the comparison.
if (requested.has('lesson') && requested.get('lesson') === params.get('other')) {
  params.set('other', params.get('lesson'));
}
for (const [key, value] of requested) params.set(key, value);
let fragment = parts.find(button => button.dataset.part === params.get('part')) || parts[0];
let paired = params.get('compare') === '1';
const lessons = ['lesson', 'other'].map((key, index) =>
  prototypes.has(params.get(key)) ? params.get(key) : variants[index].dataset.id
);
const preferred = prototypes.get(lessons[0]).defaultTheme ||
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
let theme = ['light', 'dark'].includes(params.get('theme')) ? params.get('theme') : preferred;

function selectLesson(index, id) {
  if (lessons[1 - index] === id) lessons[1 - index] = lessons[index];
  lessons[index] = id;
  render();
}

const panels = [first, second].map((panel, index) => {
  const select = panel.querySelector('select');
  for (const [id, { title }] of prototypes) select.add(new Option(title, id));
  select.addEventListener('change', () => selectLesson(index, select.value));
  const shot = panel.querySelector('.shot');
  const image = shot.querySelector('img');
  const link = panel.querySelector('a');
  shot.addEventListener('click', () => {
    const full = detail.querySelector('img');
    full.src = image.src;
    full.alt = image.alt;
    detail.showModal();
    detail.scrollTo(0, 0);
  });
  return { select, image, shot, link };
});

function render() {
  if (lessons[0] === lessons[1]) {
    lessons[1] = variants.find(button => button.dataset.id !== lessons[0]).dataset.id;
  }
  document.documentElement.dataset.theme = theme;
  main.classList.toggle('comparing', paired);
  second.hidden = !paired;
  compare.setAttribute('aria-pressed', paired);
  compare.querySelector('span').textContent = paired ? 'Один прототип' : 'Сравнить';
  variants.forEach(button => button.setAttribute('aria-pressed', button.dataset.id === lessons[0]));
  parts.forEach(button => button.setAttribute('aria-pressed', button === fragment));
  themes.forEach(button => button.setAttribute('aria-pressed', button.dataset.themeChoice === theme));
  panels.forEach(({ select, image, shot, link }, index) => {
    if (!paired && index === 1) return;
    const id = lessons[index];
    const { title, format } = prototypes.get(id);
    select.value = id;
    image.src = `previews/${id}-${theme}-${fragment.dataset.part}.${format}`;
    image.alt = '«' + title + '». ' + fragment.textContent;
    shot.setAttribute('aria-label', 'Увеличить снимок. ' + image.alt);
    link.href = id + '/index.html?theme=' + theme;
    link.querySelector('.lesson-name').textContent = ' «' + title + '»';
    link.setAttribute('aria-label', 'Открыть «' + title + '»');
  });
  const state = new URLSearchParams({
    lesson: lessons[0], other: lessons[1], compare: Number(paired), part: fragment.dataset.part, theme
  });
  try { sessionStorage.setItem(storageKey, state); } catch {}
  history.replaceState(null, '', '#' + state);
}

function showSelection() {
  if (!paired && list.scrollHeight > list.clientHeight) {
    list.querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest', container: 'nearest' });
  }
}

variants.forEach(button => button.addEventListener('click', () => {
  selectLesson(0, button.dataset.id);
  showSelection();
}));
parts.forEach(button => button.addEventListener('click', () => { fragment = button; render(); }));
themes.forEach(button => button.addEventListener('click', () => { theme = button.dataset.themeChoice; render(); }));
compare.addEventListener('click', () => {
  paired = !paired;
  render();
  showSelection();
});
document.querySelector('.help').addEventListener('click', () => guide.showModal());
for (const dialog of [detail, guide]) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target === detail.querySelector('img')) dialog.close();
  });
}
render();
showSelection();
