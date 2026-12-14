"use strict";
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#" + name);
  svg.append(use);
  return svg;
}

function label(control, name) {
  control.title = name;
  control.setAttribute("aria-label", name);
}

function setTheme(value) {
  document.documentElement.dataset.theme = value;
  const dark = value === "dark";
  label($("#theme"), dark ? "Включить светлую тему" : "Включить тёмную тему");
  $("#theme").replaceChildren(icon(dark ? "sun" : "moon"));
}
setTheme(document.documentElement.dataset.theme);
$("#theme").onclick = () => {
  theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try { localStorage.setItem("prism-theme", theme); } catch {}
};
systemTheme.onchange = () => {
  if (!theme) setTheme(systemTheme.matches ? "dark" : "light");
};

const overlay = matchMedia("(max-width: 1000px)");
const menu = $("#menu");
const contents = $("#contents");
function showContents(open) {
  document.body.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  label(menu, open ? "Скрыть содержание" : "Показать содержание");
  contents.inert = !open;
  $("main").inert = open && overlay.matches;
}
menu.onclick = () => showContents(contents.inert);
$(".backdrop").onclick = () => {
  showContents(false);
  menu.focus();
};
$(".skip").onclick = () => showContents(false);
overlay.onchange = () => showContents(!overlay.matches);
showContents(!overlay.matches);

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    $("#notice").textContent = "";
    if (!contents.inert) {
      showContents(false);
      menu.focus();
    }
  }
  if (event.key === "Tab" && !contents.inert && overlay.matches) {
    const last = $$("nav a[href]").at(-1);
    if (event.shiftKey && document.activeElement === menu) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      menu.focus();
    }
  }
});

const sections = $$("main > section");
const links = sections.map(section => {
  section.tabIndex = -1;
  const link = document.createElement("a");
  const name = section.querySelector("h2").textContent;
  link.textContent = name;
  if (section.hidden) {
    link.setAttribute("role", "link");
    link.setAttribute("aria-disabled", "true");
    label(link, name + " — раздел пока закрыт");
    link.append(icon("lock"));
  } else {
    link.href = "#" + section.id;
  }
  link.onclick = () => {
    if (section.hidden) return;
    if (overlay.matches) showContents(false);
    section.focus({preventScroll:true});
  };
  $("nav").append(link);
  return link;
});

const progress = $(".progress");
const header = $("header");
function trackReading() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  const ratio = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
  progress.style.transform = "scaleX(" + ratio + ")";
  const active = sections.findLastIndex(section => !section.hidden &&
    (ratio >= .995 || section.getBoundingClientRect().top <= header.offsetHeight + 60));
  links.forEach((link, i) => {
    if (i === Math.max(0, active)) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
addEventListener("scroll", trackReading, {passive:true});
addEventListener("resize", trackReading);
new ResizeObserver(trackReading).observe($("main"));
trackReading();

function reveal(block, scroll = false) {
  if (!block.hidden) return;
  block.hidden = false;
  const link = links[sections.indexOf(block)];
  if (link) {
    link.removeAttribute("aria-disabled");
    link.removeAttribute("aria-label");
    link.removeAttribute("title");
    link.href = "#" + block.id;
    const padlock = icon("unlock");
    padlock.classList.add("unlocked");
    link.querySelector("svg").replaceWith(padlock);
    padlock.onanimationend = () => padlock.remove();
  }
  if (!reducedMotion.matches) {
    block.animate([{opacity:0, transform:"translateY(18px)"}, {opacity:1, transform:"none"}],
      {duration:520, easing:"ease-out"});
  }
  const done = $$(".stages .done").length;
  $$(".stages i")[done].classList.add("done");
  $("#count").textContent = (done + 1) + " из 4";
  if (scroll) {
    block.tabIndex = -1;
    block.focus({preventScroll:true});
    block.scrollIntoView();
  }
}

for (const heading of $$("section h3")) {
  heading.prepend(icon(heading.parentElement.className));
}

let noticeTimer;
async function copyText(pre) {
  let notice = "Код скопирован";
  try {
    await navigator.clipboard.writeText(pre.textContent);
  } catch {
    const selection = getSelection();
    selection.selectAllChildren(pre);
    let copied = false;
    try { copied = document.execCommand("copy"); } catch {}
    if (copied) selection.removeAllRanges();
    else notice = "Код выделен. Скопируйте его вручную.";
  }
  $("#notice").textContent = notice;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => $("#notice").textContent = "", 2300);
}
for (const figure of $$("figure")) {
  const [source, result] = figure.querySelectorAll("pre");
  const copy = document.createElement("button");
  copy.className = "copy";
  copy.type = "button";
  label(copy, "Скопировать код");
  copy.append(icon("copy"));
  copy.onclick = () => copyText(source);
  source.tabIndex = 0;
  source.setAttribute("aria-label", "Код на Python");
  source.before(icon("source"));
  source.after(copy);
  if (result) {
    const output = document.createElement("div");
    output.className = "output";
    result.tabIndex = 0;
    result.setAttribute("aria-label", "Консоль");
    output.append(icon("console"), result);
    figure.append(output);
  }
}

const start = $('[data-action="start"]');
start.onclick = () => {
  if ($("#example").hidden) {
    start.setAttribute("aria-expanded", "true");
    reveal($("#example"), true);
  } else {
    $("#example").scrollIntoView();
  }
};

const choice = $("#choice");
const answer = $("#answer");
function reset(form) {
  form.reset();
  form.classList.remove("review");
  const button = form.querySelector("button");
  button.classList.remove("retry");
  button.textContent = "Ответить";
  form.querySelectorAll("input").forEach(input => {
    input.disabled = false;
    input.removeAttribute("aria-invalid");
  });
  form.querySelector("[role=status]").textContent = "";
  form.querySelector("input").focus();
}
function finish(form, feedback, error) {
  form.classList.add("review");
  form.querySelectorAll("input").forEach(input => input.disabled = true);
  const button = form.querySelector("button");
  button.classList.add("retry");
  button.textContent = "Сбросить";
  const status = form.querySelector("[role=status]");
  status.classList.toggle("error", error);
  status.textContent = feedback;
}
choice.onsubmit = event => {
  event.preventDefault();
  if (choice.classList.contains("review")) return reset(choice);
  let allCorrect = true;
  for (const option of $$("#choice label")) {
    const correct = option.hasAttribute("data-correct");
    const selected = option.querySelector("input").checked;
    if (selected !== correct) allCorrect = false;
    const explanation = option.querySelector("small");
    const state = explanation.querySelector("strong") || document.createElement("strong");
    state.classList.toggle("mistake", selected !== correct);
    state.textContent = correct
      ? selected ? "Верно. " : "Пропущен верный ответ. "
      : selected ? "Выбран неверный ответ. " : "Вы правильно пропустили этот вариант. ";
    explanation.prepend(state);
  }
  finish(choice, allCorrect ? "Верно. Вы нашли все три ответа." : "Есть ошибки. Сверьтесь с пояснениями к вариантам.", !allCorrect);
  reveal($("#counting"));
  choice.tabIndex = -1;
  choice.focus({preventScroll:true});
  choice.scrollIntoView();
};

const times = $("#times");
answer.onsubmit = event => {
  event.preventDefault();
  if (answer.classList.contains("review")) return reset(answer);
  if (times.valueAsNumber !== 3) {
    times.setAttribute("aria-invalid", "true");
    $("#feedback").textContent = "Начните с 2 и остановитесь перед 5. Сколько чисел вы назвали?";
    $("#feedback").classList.add("error");
    times.focus();
    times.select();
    return;
  }
  finish(answer, "Верно. Числа 2, 3 и 4 дают три повторения.", false);
  reveal($("#trace"));
  answer.scrollIntoView();
};

const colors = $$(".spectrum li");
const steps = [
  "Список готов. Python возьмёт первый элемент.",
  "В color записано «красный». Первая строка появилась в консоли.",
  "Теперь в color записано «зелёный». В консоли две строки.",
  "В color записано «синий». Python вывел последний цвет.",
  "Элементы закончились. Цикл завершён после трёх итераций."
];
const prev = $('[data-action="prev"]');
const next = $('[data-action="next"]');
let step = 0;
function trace() {
  prev.disabled = step === 0;
  next.disabled = step === steps.length - 1;
  colors.forEach((item, i) => item.classList.toggle("active", i === step - 1));
  $(".trace .output pre").textContent = colors.slice(0, step).map(item => item.textContent).join("\n") || "Пока пусто";
  $(".description").textContent = steps[step];
  $(".arrows span").textContent = (step + 1) + " из " + steps.length;
  if (next.disabled) reveal($("#summary"));
}
prev.onclick = () => { step--; trace(); };
next.onclick = () => { step++; trace(); };
trace();
