"use strict";

const $ = selector => document.querySelector(selector);
const route = ["Парк", "Музей", "Порт"];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 900px)");
const sections = [...document.querySelectorAll("main section")];

function syncTheme() {
  const dark = root.dataset.theme === "dark";
  $("#theme use").setAttribute("href", dark ? "#sun" : "#moon");
  $("#theme").title = dark ? "Включить светлую тему" : "Включить тёмную тему";
}

$("#theme").onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(themeKey, root.dataset.theme); } catch {}
  syncTheme();
};
syncTheme();

function sidebar(open) {
  document.body.classList.toggle("open", open);
  $("#sidebar").inert = !open;
  $("#lesson").inert = open && narrow.matches;
  $("#toggle").setAttribute("aria-expanded", String(open));
  $("#toggle").setAttribute("aria-label", open ? "Скрыть содержание" : "Показать содержание");
  if (open && narrow.matches) $("nav button[aria-current]")?.focus();
}

$("#toggle").onclick = () => sidebar($("#sidebar").inert);
$("#shade").onclick = () => {
  sidebar(false);
  $("#toggle").focus();
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !$("#sidebar").inert) $("#shade").click();
});
narrow.onchange = () => sidebar(!narrow.matches);

function goTo(element, block = "start") {
  element.scrollIntoView({block, behavior: reduced.matches ? "instant" : "smooth"});
}

const stops = sections.map((section, i) => {
  const button = document.createElement("button");
  const heading = section.querySelector("h2");
  heading.dataset.number = i + 1;
  heading.tabIndex = -1;
  button.disabled = i !== 0;
  button.setAttribute("aria-controls", section.id);
  button.innerHTML = '<span class="stop" aria-hidden="true"></span><span></span><svg class="lock" aria-hidden="true"><use href="#lock"/></svg>';
  button.firstElementChild.textContent = i + 1;
  button.children[1].textContent = heading.textContent;
  button.onclick = () => {
    if (narrow.matches) sidebar(false);
    heading.focus({preventScroll:true});
    goTo(section);
  };
  $("nav").append(button);
  return button;
});
sidebar(!narrow.matches);

function reading() {
  const height = root.scrollHeight - innerHeight;
  $("#progress").style.transform = "scaleX(" + (height ? Math.min(1, scrollY / height) : 0) + ")";
  const threshold = $("header").offsetHeight + innerHeight * .2;
  let active = 0;
  sections.forEach((section, i) => {
    if (!section.hidden && (section.getBoundingClientRect().top <= threshold || scrollY >= height - 2)) active = i;
  });
  stops.forEach((button, i) => {
    if (i === active) button.setAttribute("aria-current", "location");
    else button.removeAttribute("aria-current");
  });
}
addEventListener("scroll", reading, {passive:true});
new ResizeObserver(reading).observe($("#lesson"));
reading();

function reveal(element) {
  element.hidden = false;
  element.classList.add("reveal");
}

let passed = 0;
function pass(index) {
  if (passed !== index) return;
  const button = stops[passed];
  button.classList.add("complete");
  button.firstElementChild.innerHTML = '<svg><use href="#check"/></svg>';
  button.setAttribute("aria-label", button.children[1].textContent + ", пройдено");
  passed++;
  $("#counter").textContent = "Пройдено " + passed + " из " + stops.length;
  if (passed < stops.length) {
    stops[passed].disabled = false;
    reveal(sections[passed]);
  } else {
    reveal($("#end"));
  }
}

$("#start").onclick = event => {
  event.currentTarget.disabled = true;
  event.currentTarget.querySelector("use").setAttribute("href", "#check");
  reveal($("#explanation"));
  pass(0);
  $("#explanation").focus({preventScroll:true});
  goTo($("#explanation"));
};

const choices = $("#choices");
choices.onchange = () => choices.querySelector("button").disabled = !choices.querySelector(":checked");
choices.onsubmit = event => {
  event.preventDefault();
  if (passed !== 1 || !choices.querySelector(":checked")) return;
  let correct = true;
  for (const input of choices.querySelectorAll("input")) {
    const expected = route.includes(input.value);
    if (expected !== input.checked) correct = false;
    if (expected) input.parentNode.classList.add(input.checked ? "found" : "missing");
    else if (input.checked) input.parentNode.classList.add("extra");
    input.disabled = true;
  }
  choices.querySelector("button").disabled = true;
  choices.querySelector('[role="status"]').textContent =
    (correct ? "Верно! " : "Есть ошибки. ") + "Команда выводит только названия станций по порядку — Парк, Музей, Порт. Следующий раздел открыт.";
  pass(1);
  goTo(choices, "nearest");
};

const number = $("#number");
const feedback = $("#feedback");
number.oninput = () => {
  feedback.textContent = "";
  number.removeAttribute("aria-invalid");
};
$("#count").onsubmit = event => {
  event.preventDefault();
  if (passed !== 2) return;
  const valid = number.value.trim() === String(route.length);
  number.setAttribute("aria-invalid", String(!valid));
  feedback.classList.toggle("error", !valid);
  if (!valid) {
    feedback.textContent = "Посчитайте станции на синей линии. Объявление звучит на каждой из них. Введите ответ цифрой.";
    number.select();
  } else {
    feedback.textContent = "Верно! Команда внутри цикла выполнится три раза. Ниже можно пройти маршрут по шагам.";
    number.readOnly = true;
    $("#count button").disabled = true;
    pass(2);
  }
  goTo($("#count"), "nearest");
};

const track = $("#track");
const length = track.getTotalLength();
const offsets = [0, length - (693 - 391), length];
$("#car").style.offsetPath = 'path("' + track.getAttribute("d") + '")';
let step = 0;
function showStep() {
  $("#prev").disabled = step === 0;
  $("#next").disabled = step === route.length;
  $("#output").textContent = route.slice(0, step).join("\n");
  $("#step").textContent = step
    ? "Итерация " + step + " из " + route.length + ". Переменная stop получила значение «" + route[step - 1] + "»."
    : "До начала цикла. В терминале пока пусто.";
  $("#car").style.offsetDistance = offsets[Math.max(0, step - 1)] + "px";
  $("#car").setAttribute("visibility", step ? "visible" : "hidden");
  if (step === route.length && passed === 3) {
    pass(3);
    goTo($("#end"), "nearest");
  }
}
$("#prev").onclick = () => { step--; showStep(); };
$("#next").onclick = () => { step++; showStep(); };
showStep();

let toastTimer;
async function copy(code) {
  let message = "Код скопирован";
  try {
    await navigator.clipboard.writeText(code.textContent);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    message = "Код выделен. Нажмите Ctrl+C.";
  }
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  toastTimer = setTimeout(() => $("#toast").textContent = "", 2200);
}

for (const code of document.querySelectorAll("code")) {
  if (code.closest("label,legend,th,.note pre")) continue;
  const button = document.createElement("button");
  button.type = "button";
  if (code.closest("pre")) {
    button.className = "icon copy";
    button.innerHTML = '<svg aria-hidden="true"><use href="#copy"/></svg>';
    button.setAttribute("aria-label", "Скопировать код");
    code.closest(".program").append(button);
  } else {
    button.className = "snippet";
    button.setAttribute("aria-label", "Скопировать " + code.textContent);
    code.replaceWith(button);
    button.append(code);
  }
  button.title = "Скопировать";
  button.onclick = () => copy(code);
}
