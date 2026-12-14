"use strict";
const $ = selector => document.querySelector(selector);
const sections = [...document.querySelectorAll("main > section")];
const mobile = matchMedia("(max-width: 960px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function icon(name) {
  return '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
}

function updateTheme() {
  const dark = root.dataset.theme === "dark";
  $("#theme").innerHTML = icon(dark ? "sun" : "moon");
  $("#theme").ariaLabel = $("#theme").title = dark ? "Включить светлую тему" : "Включить тёмную тему";
}
$("#theme").onclick = () => {
  theme = root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(themeKey, theme) } catch {}
  updateTheme();
};
systemTheme.onchange = () => {
  if (theme) return;
  root.dataset.theme = systemTheme.matches ? "dark" : "light";
  updateTheme();
};
updateTheme();

function showMenu(open) {
  document.body.classList.toggle("open", open);
  $("#sidebar").inert = !open;
  $("main").inert = mobile.matches && open;
  $("#toggle").ariaExpanded = String(open);
  $("#toggle").ariaLabel = $("#toggle").title = open ? "Скрыть содержание" : "Показать содержание";
}
$("#toggle").onclick = () => showMenu(!document.body.classList.contains("open"));
$("#scrim").onclick = () => { showMenu(false); $("#toggle").focus() };
$(".skip").onclick = () => showMenu(false);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.body.classList.contains("open")) {
    showMenu(false);
    $("#toggle").focus();
  }
});
mobile.onchange = () => showMenu(!mobile.matches);
showMenu(!mobile.matches);

const links = sections.map(section => {
  const link = document.createElement("a");
  const heading = section.querySelector("h2");
  const number = heading.querySelector("span").textContent.split(" ")[0];
  link.innerHTML = "<span>" + number + "</span>" + heading.lastChild.textContent + icon("lock");
  if (section.hidden) {
    link.ariaDisabled = "true";
    link.setAttribute("role", "link");
    link.title = "Сначала пройдите предыдущий раздел";
  } else link.href = "#" + section.id;
  link.addEventListener("click", event => {
    if (section.hidden || !mobile.matches) return;
    event.preventDefault();
    showMenu(false);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.scrollIntoView();
  });
  $("nav").append(link);
  return link;
});

function scrollProgress() {
  const height = root.scrollHeight - root.clientHeight;
  const ratio = height > 0 ? Math.min(1, Math.max(0, scrollY / height)) : 0;
  $("#progress").style.transform = "scaleX(" + ratio + ")";
  const threshold = $("header").offsetHeight + 60;
  let active = 0;
  sections.forEach((section, index) => {
    if (section.hidden) return;
    if (section.getBoundingClientRect().top <= threshold || ratio >= .998) active = index;
  });
  links.forEach((link, index) => {
    if (active === index) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
addEventListener("scroll", scrollProgress, { passive: true });
new ResizeObserver(scrollProgress).observe($("main"));
scrollProgress();

// Checkpoints form a one-way sequence. Replaying an example never hides an unlocked section.
let completed = 0;
function advance(index, tail) {
  if (completed !== index) return;
  const current = links[index];
  current.querySelector("use").setAttribute("href", "#check");
  current.classList.add("done");
  completed++;
  const next = links[completed];
  if (next) {
    next.href = "#" + sections[completed].id;
    next.removeAttribute("aria-disabled");
    next.removeAttribute("title");
    next.removeAttribute("role");
  }
  const additions = [tail, sections[completed]].filter(Boolean);
  for (const item of additions) {
    item.hidden = false;
    item.classList.add("revealed");
  }
  $("#status").textContent = next ? "Открыт раздел " + sections[completed].querySelector("h2").textContent : "Урок пройден";
  if (tail && tail.getBoundingClientRect().top > innerHeight - 120) {
    scrollBy({ top: tail.getBoundingClientRect().top - innerHeight * .52, behavior: reduced.matches ? "instant" : "smooth" });
  }
  scrollProgress();
}
$("#explain").onclick = event => {
  const button = event.currentTarget;
  button.ariaExpanded = "true";
  button.disabled = true;
  button.innerHTML = icon("check") + "Пример открыт";
  advance(0, $("#explanation"));
};
$("#choice").onsubmit = event => {
  event.preventDefault();
  const options = [...event.currentTarget.querySelectorAll("input")];
  const exact = options.every(box => box.checked === box.hasAttribute("data-right"));
  const feedback = event.currentTarget.querySelector(".feedback");
  feedback.classList.toggle("success", exact);
  feedback.textContent = (exact ? "Верно! " : "Верны утверждения 1, 3 и 6. ") +
    "Цикл проходит по списку три раза и печатает 4, 7 и 5 в исходном порядке, каждое число с новой строки.";
  advance(1);
};
$("#answer").onsubmit = event => {
  event.preventDefault();
  const field = $("#count");
  const correct = field.value.trim() === "3";
  $("#reply").classList.toggle("success", correct);
  $("#reply").textContent = correct ? "Верно! Числа 4, 5 и 6 займут три строки." :
    "Попробуйте ещё раз. Начните с 4 и остановитесь перед 7. Сколько чисел получилось?";
  field.setAttribute("aria-invalid", String(!correct));
  if (!correct) {
    field.focus();
    field.select();
    return;
  }
  advance(2);
};
$("#count").oninput = () => {
  $("#count").removeAttribute("aria-invalid");
  $("#reply").textContent = "";
};

const values = [4, 7, 5];
const last = values.length * 2 + 1;
let step = 0;
function displayStep() {
  const finished = step === last;
  const current = finished ? values.length - 1 : Math.floor((step - 1) / 2);
  const printing = step > 0 && step % 2 === 0;
  const value = values[current] ?? "—";
  const lines = values.slice(0, Math.floor(step / 2));
  document.querySelectorAll(".station span").forEach((element, index) => {
    element.classList.toggle("current", index === current && !finished);
  });
  $("#value").textContent = value;
  $("#printed").textContent = printing ? value : "—";
  $("#loop-line").classList.toggle("current", !printing && !finished && step > 0);
  $("#print-line").classList.toggle("current", printing);
  $("#log").textContent = lines.join("\n");
  const description = finished ? "Список закончился. Python выходит из цикла." :
    step === 0 ? "До начала цикла переменная temp ещё не получила значение." :
    printing ? "Команда print(temp) выводит " + value + " в терминал." :
    "Станция № " + (current + 1) + ". Переменная temp получает значение " + value + ".";
  $("#step").textContent = "Шаг " + (step + 1) + " из " + (last + 1) + ". " + description;
  $("#prev").disabled = step === 0;
  $("#next").disabled = finished;
  if (finished) advance(3, $("#summary"));
}
$("#prev").onclick = () => { step--; displayStep() };
$("#next").onclick = () => { step++; displayStep() };
displayStep();

document.querySelectorAll(".sample").forEach(sample => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy";
  button.ariaLabel = button.title = "Копировать код";
  button.innerHTML = icon("copy");
  let reset;
  button.onclick = async () => {
    const code = sample.querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.innerHTML = icon("check");
      $("#status").textContent = button.title = "Код скопирован";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      $("#status").textContent = button.title = "Код выделен. Нажмите Ctrl+C";
      button.textContent = "Ctrl+C";
    }
    clearTimeout(reset);
    reset = setTimeout(() => {
      button.innerHTML = icon("copy");
      button.title = "Копировать код";
    }, 1800);
  };
  sample.append(button);
});
