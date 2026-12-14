"use strict";

const $ = selector => document.querySelector(selector);
const sections = [...document.querySelectorAll("main > section")];
const mobile = matchMedia("(max-width: 960px)");
const announce = message => { $("#announcer").textContent = message };

function themeLabel() {
  $("#theme").title = page.dataset.theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
  $("#theme").setAttribute("aria-label", $("#theme").title);
}
themeLabel();
$("#theme").onclick = () => {
  page.dataset.theme = page.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem(themeKey, page.dataset.theme) } catch {}
  themeLabel();
};

function showMenu(open) {
  document.body.classList.toggle("open", open);
  $("#menu").setAttribute("aria-expanded", String(open));
  $("#menu").setAttribute("aria-label", open ? "Скрыть содержание" : "Показать содержание");
  $("#sidebar").inert = !open;
  $("#lesson").inert = mobile.matches && open;
  $("#shade").hidden = !(mobile.matches && open);
}
showMenu(!mobile.matches);
mobile.onchange = () => showMenu(!mobile.matches);
$("#menu").onclick = () => showMenu(!document.body.classList.contains("open"));
$("#shade").onclick = () => showMenu(false);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.body.classList.contains("open")) {
    showMenu(false);
    $("#menu").focus();
  }
});

const links = sections.map(section => {
  const link = document.createElement("a");
  const title = section.querySelector("h2");
  link.innerHTML = title.innerHTML +
    '<svg class="icon lock" aria-hidden="true"><use href="#lock"/></svg>' +
    '<svg class="icon check" aria-hidden="true"><use href="#check"/></svg>';
  if (section.hidden) {
    link.setAttribute("role", "link");
    link.setAttribute("aria-disabled", "true");
    link.title = "Пройдите предыдущий раздел";
  } else {
    link.href = "#" + section.id;
  }
  link.onclick = event => {
    event.preventDefault();
    if (section.hidden) return;
    if (mobile.matches) showMenu(false);
    title.focus({preventScroll: true});
    section.scrollIntoView();
  };
  $("nav").append(link);
  return link;
});

let active = -1;
function updateReading() {
  const distance = page.scrollHeight - innerHeight;
  const read = distance > 0 ? Math.max(0, Math.min(scrollY / distance, 1)) : 0;
  $("#reading").style.transform = "scaleX(" + read + ")";
  const open = sections.filter(section => !section.hidden);
  const index = read > .999 ? open.length - 1 :
    Math.max(0, open.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .33));
  if (active === index) return;
  links[active]?.removeAttribute("aria-current");
  links[index].setAttribute("aria-current", "location");
  active = index;
}
addEventListener("scroll", updateReading, {passive: true});
addEventListener("resize", updateReading);
new ResizeObserver(updateReading).observe($("#lesson"));
updateReading();

function reveal(element) {
  element.hidden = false;
  element.classList.add("reveal");
}

// A completed checkpoint never locks again when a student revisits a previous step.
function complete(index) {
  if (links[index].classList.contains("done")) return;
  links[index].classList.add("done");
  const next = sections[index + 1];
  if (!next) {
    reveal($("#finish"));
    announce("Урок пройден. Ниже открылись итоги.");
    return;
  }
  reveal(next);
  const link = links[index + 1];
  link.removeAttribute("aria-disabled");
  link.removeAttribute("role");
  link.removeAttribute("title");
  link.href = "#" + next.id;
  announce("Открыт раздел «" + next.querySelector("h2").lastChild.textContent + "».");
}

$("#explain").onclick = event => {
  const button = event.currentTarget;
  button.setAttribute("aria-expanded", "true");
  button.innerHTML = 'Разбор открыт<svg class="icon" aria-hidden="true"><use href="#check"/></svg>';
  button.disabled = true;
  reveal($("#detail"));
  complete(0);
  button.scrollIntoView({block: "center"});
};

$("#choices").onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget;
  const answers = new Set(["1", "3", "6"]);
  let correct = true;
  for (const item of form.querySelectorAll("input")) {
    const expected = answers.has(item.value);
    if (item.checked !== expected) correct = false;
    item.disabled = true;
    if (expected) item.parentElement.classList.add("correct");
    else if (item.checked) item.parentElement.classList.add("incorrect");
  }
  const feedback = form.querySelector('[role="status"]');
  feedback.classList.toggle("ok", correct);
  feedback.textContent = correct
    ? "Верно! Каждый город по очереди попадает в city, и обе команды выполняются трижды."
    : "Правильные ответы отмечены галочками. Цикл идёт от Баку к Еревану и трижды выполняет обе команды. Сам список остаётся без изменений.";
  form.querySelector('[type="submit"]').disabled = true;
  complete(1);
  feedback.scrollIntoView({block: "nearest"});
};

$("#number").onsubmit = event => {
  event.preventDefault();
  const input = $("#answer");
  const value = input.value.trim();
  const feedback = $("#feedback");
  if (value !== "3") {
    input.setAttribute("aria-invalid", "true");
    feedback.textContent = value ? "Посчитайте все элементы списка, включая повторы." : "Введите ответ цифрой.";
    input.focus();
    input.select();
    return;
  }
  input.removeAttribute("aria-invalid");
  input.readOnly = true;
  feedback.classList.add("ok");
  feedback.textContent = "Верно! Два письма в Баку и одно в Ереван дают три итерации.";
  event.currentTarget.querySelector('[type="submit"]').disabled = true;
  complete(2);
  feedback.scrollIntoView({block: "nearest"});
};

const places = [...document.querySelectorAll(".cities span")];
let step = 0;
function trace() {
  const end = places.length + 1;
  $("#prev").disabled = step === 0;
  $("#next").disabled = step === end;
  places.forEach((place, index) => place.classList.toggle("current", step === index + 1));
  $("#position").textContent = step === 0 ? "До цикла" : step === end ? "Конец цикла" : "Итерация " + step;
  $("#action").textContent = step === 0 ? "Список готов. Python ещё не выбрал первый город."
    : step === end ? "Городов больше нет. Все три письма обработаны."
    : "Переменная city получает значение «" + places[step-1].textContent + "». Команда print(city) выводит его в терминал.";
  $("#log").textContent = places.slice(0, step).map(place => place.textContent).join("\n");
  if (step === end) complete(3);
}
$("#prev").onclick = () => { step--; trace() };
$("#next").onclick = () => { step++; trace() };
trace();

for (const button of document.querySelectorAll(".copy")) {
  button.onclick = async () => {
    const code = button.nextElementSibling.querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      if (!document.execCommand("copy")) {
        announce("Код выделен. Скопируйте его вручную.");
        return;
      }
      selection.removeAllRanges();
    }
    button.querySelector("use").setAttribute("href", "#check");
    announce("Код скопирован.");
    setTimeout(() => button.querySelector("use").setAttribute("href", "#copy"), 1600);
  };
}
