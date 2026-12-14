"use strict";
const root = document.documentElement;
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const themeButton = $("#theme");
const menu = $("#toggle");
const sidebar = $("#sidebar");
const main = $("main");
const mobile = matchMedia("(max-width: 1050px)");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const sections = $$("main > section");
const icon = (id, cls = "") =>
  '<svg aria-hidden="true" class="icon ' + cls + '"><use href="#' + id + '"/></svg>';
const label = (button, text) => {
  button.setAttribute("aria-label", text);
  button.title = text;
};

function setTheme(theme) {
  root.dataset.theme = theme;
  themeButton.innerHTML = icon(theme === "light" ? "moon" : "sun");
  label(themeButton, theme === "light" ? "Включить тёмную тему" : "Включить светлую тему");
}
setTheme(root.dataset.theme);
themeButton.onclick = () => {
  savedTheme = root.dataset.theme === "light" ? "dark" : "light";
  setTheme(savedTheme);
  try { localStorage.setItem("iris-theme", savedTheme); } catch {}
};
systemTheme.onchange = () => {
  if (!savedTheme) setTheme(systemTheme.matches ? "dark" : "light");
};

const links = sections.map((section, index) => {
  const a = document.createElement("a");
  a.innerHTML = "<span>" + String(index+1).padStart(2,"0") + "</span>" + section.querySelector("h2").textContent
    + icon("lock", "lock") + icon("check", "done");
  section.tabIndex = -1;
  if (section.hidden) {
    a.setAttribute("aria-disabled", "true");
    a.title = "Пройдите предыдущий раздел";
  } else {
    a.href = "#" + section.id;
  }
  a.onclick = event => {
    if (section.hidden) return;
    event.preventDefault();
    if (mobile.matches) setMenu(false);
    section.focus({preventScroll:true});
    section.scrollIntoView({block:"start"});
  };
  $("nav").append(a);
  return a;
});

function setMenu(open) {
  document.body.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  label(menu, open ? "Скрыть содержание" : "Показать содержание");
  sidebar.inert = !open;
  main.inert = open && mobile.matches;
  $(".skip").inert = main.inert;
}
menu.onclick = () => setMenu(sidebar.inert);
$("#shade").onclick = () => { setMenu(false); menu.focus(); };
mobile.onchange = () => setMenu(!mobile.matches);
setMenu(!mobile.matches);
document.addEventListener("keydown", event => {
  if (sidebar.inert) return;
  if (event.key === "Escape") { setMenu(false); menu.focus(); }
  if (event.key === "Tab" && main.inert) {
    const last = $("footer a");
    if (event.shiftKey && document.activeElement === menu) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      menu.focus();
    }
  }
});

function scrollState() {
  const max = root.scrollHeight - root.clientHeight;
  const ratio = max > 0 ? Math.min(1,Math.max(0,window.scrollY / max)) : 0;
  $("#reading").style.transform = "scaleX(" + ratio + ")";
  const anchor = $(".top").offsetHeight + 70;
  let active = 0;
  sections.forEach((section,index) => {
    if (!section.hidden && (section.getBoundingClientRect().top <= anchor || ratio > .995)) active = index;
  });
  links.forEach((link,index) => {
    if (index === active) link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  });
}
new ResizeObserver(scrollState).observe(main);
window.addEventListener("scroll", scrollState, {passive:true});
window.addEventListener("resize", scrollState);
scrollState();

// A checkpoint can expose a block in the current section, the next section, or both.
let passed = 0;
function advance(step, block) {
  if (step !== passed + 1) return;
  passed = step;
  const next = sections[step];
  const first = block || next;
  const message = [];
  links[step-1].classList.add("completed");
  if (block) {
    block.hidden = false;
    block.classList.add("revealed");
    message.push("Продолжение открыто.");
  }
  if (next) {
    next.hidden = false;
    next.classList.add("revealed");
    const link = links[step];
    link.href = "#" + next.id;
    link.removeAttribute("aria-disabled");
    link.removeAttribute("title");
    link.classList.add("unlocked");
    message.push("Открыт раздел «" + next.querySelector("h2").textContent + "».");
  }
  $("#notice").textContent = message.join(" ");
  requestAnimationFrame(() => {
    // Keep the answer in view and reveal just enough of the new material to guide reading.
    const top = first.getBoundingClientRect().top;
    const offset = top - innerHeight * .72;
    if (offset > 0) window.scrollBy({top:offset, behavior:reduce.matches ? "instant" : "smooth"});
    scrollState();
  });
}

$("#explain").onclick = event => {
  if (passed > 0) return;
  const button = event.currentTarget;
  button.setAttribute("aria-expanded","true");
  button.setAttribute("aria-disabled","true");
  button.innerHTML = "Как это работает?" + icon("check");
  advance(1, $("#inside"));
};

const quiz = $("#quiz");
const options = $$(".options input");
quiz.reset();
quiz.onsubmit = event => {
  event.preventDefault();
  let correct = true;
  options.forEach(input => {
    const right = input.hasAttribute("data-right");
    if (input.checked !== right) correct = false;
    const row = input.parentElement;
    row.toggleAttribute("data-correct", right);
    row.toggleAttribute("data-wrong", input.checked && !right);
    input.disabled = true;
  });
  const feedback = quiz.querySelector(".result");
  feedback.textContent = (correct ? "Верно! " : "Правильные варианты — 1, 3 и 6. ")
    + "Первым идёт «Ирис». За три итерации программа напечатает три названия и три разделителя, всего шесть строк.";
  quiz.querySelector("button").disabled = true;
  advance(2);
};

const answer = $("#answer");
answer.reset();
answer.onsubmit = event => {
  event.preventDefault();
  const input = $("#times");
  const success = input.value.trim() === "3";
  const feedback = $("#outcome");
  feedback.classList.toggle("error",!success);
  input.setAttribute("aria-invalid", String(!success));
  if (!success) {
    feedback.textContent = "Посчитайте все названия в списке. Каждый из двух маков получит отдельную этикетку.";
    input.focus({preventScroll:true});
    input.select();
    return;
  }
  feedback.textContent = "Верно! В списке три элемента, поэтому цикл выполнит три итерации.";
  input.readOnly = true;
  answer.querySelector("button").disabled = true;
  advance(3);
};

const flowers = $$(".strip div").map(el => el.textContent);
let step = 0;
function draw() {
  $$(".strip div").forEach((item,index) => item.classList.toggle("current", index === step-1));
  $("#printed").textContent = flowers.slice(0,step).join("\n");
  $("#stage").textContent = step
    ? "Итерация " + step + " из 3. Переменная flower получила значение «" + flowers[step-1] + "»."
    : "Цикл ещё не начался. В терминале пока пусто.";
  $("#prev").disabled = step === 0;
  $("#next").disabled = step === flowers.length;
  if (step === flowers.length) advance(4, $("#finish"));
}
$("#prev").onclick = () => { step--; draw(); };
$("#next").onclick = () => { step++; draw(); };
draw();

$$(".sample").forEach(sample => {
  const code = sample.querySelector("code");
  const button = document.createElement("button");
  button.className = "copy";
  button.innerHTML = icon("copy");
  label(button,"Копировать код");
  button.onclick = async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(code.textContent);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { copied = document.execCommand("copy"); } catch {}
      if (copied) selection.removeAllRanges();
    }
    const result = copied ? "Код скопирован" : "Код выделен. Скопируйте его вручную.";
    $("#notice").textContent = result;
    label(button, result);
    if (copied) button.innerHTML = icon("check");
    setTimeout(() => {
      button.innerHTML = icon("copy");
      label(button,"Копировать код");
    },1800);
  };
  sample.append(button);
});
