"use strict";
const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const root = document.documentElement;
const header = $("header");
const main = $("main");
const sidebar = $("#sidebar");
const toggle = $("#toggle");
const compact = matchMedia("(max-width: 970px)");
const sections = all("main > section");
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';

function describe(element, name) {
  element.title = name;
  element.setAttribute("aria-label", name);
}

function updateTheme() {
  applyTheme();
  const dark = root.dataset.theme === "dark";
  $("#theme use").setAttribute("href", dark ? "#sun" : "#moon");
  describe($("#theme"), dark ? "Включить светлую тему" : "Включить тёмную тему");
}
$("#theme").onclick = () => {
  theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("relay-theme", theme); } catch {}
  updateTheme();
};
systemTheme.addEventListener("change", updateTheme);
updateTheme();

// Build navigation from the material. Locked entries have no link target.
const links = sections.map((section, index) => {
  const link = document.createElement("a");
  const name = $("h2", section).textContent;
  link.title = name;
  const prefix = document.createElement("b");
  prefix.textContent = String(index + 1).padStart(2, "0");
  link.append(prefix, name);
  if (section.hidden) {
    link.setAttribute("aria-disabled", "true");
    link.setAttribute("role", "link");
    link.insertAdjacentHTML("beforeend", icon("lock"));
  } else link.href = "#" + section.id;
  link.addEventListener("click", () => {
    if (section.hidden) return;
    if (compact.matches) setMenu(false);
    section.focus({preventScroll: true});
  });
  $("nav").append(link);
  return link;
});

function setMenu(open) {
  document.body.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  describe(toggle, open ? "Скрыть содержание" : "Показать содержание");
  sidebar.inert = !open;
  main.inert = compact.matches && open;
}
function closeMenu() {
  setMenu(false);
  toggle.focus();
}
toggle.onclick = () => setMenu(sidebar.inert);
$(".scrim").onclick = closeMenu;
$(".skip").onclick = $(".lesson-link").onclick = () => {
  if (compact.matches) setMenu(false);
};
compact.addEventListener("change", () => setMenu(!compact.matches));
setMenu(!compact.matches);
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if ($("#toast").textContent) $("#toast").textContent = "";
    else if (!sidebar.inert) closeMenu();
  }
  if (event.key !== "Tab" || !main.inert) return;
  const last = $("nav").querySelectorAll("[href]");
  const end = last[last.length - 1];
  if (event.shiftKey && document.activeElement === toggle) {
    event.preventDefault();
    end.focus();
  } else if (!event.shiftKey && document.activeElement === end) {
    event.preventDefault();
    toggle.focus();
  }
});

function measureReading() {
  const distance = root.scrollHeight - root.clientHeight;
  const ratio = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
  $(".reading").style.transform = "scaleX(" + ratio + ")";
  const threshold = header.offsetHeight + 62;
  let current = 0;
  sections.forEach((section, i) => {
    if (!section.hidden && (section.getBoundingClientRect().top <= threshold || ratio >= .995))
      current = i;
  });
  links.forEach((link, i) => {
    if (i === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", measureReading, {passive: true});
new ResizeObserver(measureReading).observe(main);
measureReading();

// Copy snippets and inline expressions. Clipboard access varies on file://.
let toastTimer;
async function copy(source, button) {
  const text = source.textContent;
  if (!text) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const field = document.createElement("textarea");
    field.style.cssText = "position:fixed;top:0;left:-9999px";
    field.value = text;
    document.body.append(field);
    field.select();
    try { copied = document.execCommand("copy"); } catch {}
    field.remove();
    button.focus({preventScroll: true});
  }
  if (!copied) {
    const range = document.createRange();
    range.selectNodeContents(source);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  }
  $("#toast").textContent = copied ? "Скопировано" : "Текст выделен. Нажмите Ctrl+C";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").textContent = "", 2000);
}

all("pre").forEach(pre => {
  const output = !pre.querySelector("code");
  const frame = document.createElement("div");
  frame.className = "snippet";
  const panel = document.createElement("div");
  panel.innerHTML = icon(output ? "console" : "brackets");
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = icon("copy");
  describe(button, output ? "Скопировать вывод" : "Скопировать код");
  button.onclick = () => copy(pre, button);
  panel.append(button);
  pre.replaceWith(frame);
  frame.append(panel, pre);
});

all(":not(pre) > code").forEach(code => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "inline";
  describe(button, "Скопировать «" + code.textContent + "»");
  button.onclick = () => copy(code, button);
  code.replaceWith(button);
  button.append(code);
});

// Unlocking is permanent for this visit, even after a retry or a step back.
const checkpoints = [$("#example"), ...sections.slice(1)];
function complete(point) {
  const target = checkpoints[point - 1];
  if (!target.hidden) return;
  target.hidden = false;
  target.classList.add("reveal");
  $(".laps b").textContent = point;
  $(".lanes").children[point - 1].classList.add("done");
  if (point > 1) {
    const link = links[point - 1];
    link.removeAttribute("aria-disabled");
    link.removeAttribute("role");
    link.href = "#" + target.id;
    $("svg", link).remove();
    link.classList.add("unlocked");
  }
  measureReading();
}

const start = $("[data-action=start]");
start.onclick = () => {
  complete(1);
  start.setAttribute("aria-expanded", "true");
  const example = $("#example");
  example.focus({preventScroll: true});
  example.scrollIntoView();
};

const quiz = $("[data-shot=quiz]");
const choose = $("[data-action=choice]");
const count = $("#count");
const answer = $("[data-action=answer]");
const message = $("#message");
function resetForm(form, button) {
  form.reset();
  form.classList.remove("review");
  all("input", form).forEach(input => {
    input.disabled = false;
    input.removeAttribute("aria-invalid");
  });
  $("[role=status]", form).textContent = "";
  all("small b", form).forEach(label => label.remove());
  button.textContent = "Ответить";
  $("input", form).focus();
}

quiz.onsubmit = event => {
  event.preventDefault();
  if (quiz.classList.contains("review")) return resetForm(quiz, choose);
  const status = $("[role=status]", quiz);
  if (!$(":checked", quiz)) {
    status.textContent = "Отметьте хотя бы один вариант.";
    $("input", quiz).focus();
    return;
  }
  let correct = true;
  all("label", quiz).forEach(option => {
    const input = $("input", option);
    const right = option.hasAttribute("data-right");
    correct &&= input.checked === right;
    const label = document.createElement("b");
    label.textContent = right
      ? input.checked ? "Верный ответ. " : "Пропущен верный ответ. "
      : input.checked ? "Ошибка. " : "Неверный вариант. ";
    $("small", option).prepend(label);
    input.disabled = true;
  });
  quiz.classList.add("review");
  status.textContent = (correct ? "Все ответы верны." : "Есть ошибки. Посмотрите разбор выше.") +
    " Далее — «Номера кругов».";
  choose.textContent = "Сбросить";
  complete(2);
  choose.scrollIntoView({block: "nearest"});
};

$("#number").onsubmit = event => {
  event.preventDefault();
  if (count.disabled) return resetForm($("#number"), answer);
  const correct = count.value === "3";
  message.classList.toggle("error", !correct);
  count.setAttribute("aria-invalid", String(!correct));
  if (!correct) {
    message.textContent = "Попробуйте ещё раз. Перечислите целые числа от 2 до 5, исключая 5. Запишите ответ одной цифрой.";
    count.focus();
    count.select();
    return;
  }
  count.disabled = true;
  message.textContent = "Верно! Сигнал прозвучит для чисел 2, 3 и 4.";
  answer.textContent = "Сбросить";
  complete(3);
  message.scrollIntoView({block: "nearest"});
};

const states = [
  "До цикла переменная lap ещё не получила значение.",
  "В lap записывается 1. Команда print() выводит первую строку.",
  "Теперь lap равна 2. К первой строке добавляется вторая.",
  "Значение lap меняется на 3. В консоли уже три строки.",
  "Число 4 в диапазон не входит. Цикл завершён, в lap осталось число 3."
];
const prev = $("[data-action=prev]");
const next = $("[data-action=next]");
let step = 0;
function showStep(index) {
  step = index;
  $(".track").style.setProperty("--step", step);
  $(".competitor").textContent = index === 0 ? "lap" : "lap=" + Math.min(3, step);
  $("#step").textContent = "Шаг " + (index + 1) + " из " + states.length;
  $("#explain").textContent = states[step];
  $("#result").textContent = ["Круг 1", "Круг 2", "Круг 3"].slice(0, step).join("\n");
  $("#result").parentNode.querySelector("button").hidden = !step;
  prev.disabled = step === 0;
  next.disabled = step === states.length - 1;
  if (next.disabled) complete(4);
}
prev.onclick = () => showStep(step - 1);
next.onclick = () => showStep(step + 1);
showStep(0);
