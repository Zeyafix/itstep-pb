(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 1230px)");
  const mobile = matchMedia("(max-width: 800px)");
  const sections = all("article > section");
  const menu = $("#toggle");
  const themeButton = $("#theme");
  const action = name => $('[data-action="' + name + '"]');
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  function title(button,text) {
    button.title = text;
    button.setAttribute("aria-label",text);
  }
  function reflectTheme() {
    const dark = root.dataset.theme === "dark";
    themeButton.innerHTML = icon(dark ? "sun" : "moon");
    title(themeButton,dark ? "Включить светлую тему" : "Включить тёмную тему");
  }
  themeButton.onclick = () => {
    theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try { localStorage.setItem("dock-theme",theme); } catch {}
    reflectTheme();
  };
  systemTheme.addEventListener("change",e => {
    if (!theme) {
      root.dataset.theme = e.matches ? "dark" : "light";
      reflectTheme();
    }
  });
  reflectTheme();

  const links = sections.map(section => {
    const link = document.createElement("a");
    link.innerHTML = icon("lock")+'<span>'+section.dataset.label+'</span>';
    link.setAttribute("role","link");
    link.setAttribute("aria-disabled","true");
    link.title = "Сначала пройдите предыдущий этап";
    $("nav").append(link);
    return link;
  });
  function unlock(section) {
    const link = links[sections.indexOf(section)];
    link.href = "#"+section.id;
    link.removeAttribute("aria-disabled");
    link.title = section.dataset.label;
    link.querySelector("use").setAttribute("href", "#anchor");
    if (section!==sections[0]) link.classList.add("unlocked");
  }
  unlock(sections[0]);
  function sidebar(open, focus=false) {
    document.body.classList.toggle("open",open);
    $("#contents").inert = !open;
    $("#lesson").inert = open && narrow.matches;
    menu.setAttribute("aria-expanded",open);
    title(menu,open?"Скрыть содержание":"Показать содержание");
    if (focus) menu.focus({preventScroll:true});
  }
  sidebar(!narrow.matches);
  narrow.addEventListener("change",() => sidebar(!narrow.matches));
  menu.onclick = () => sidebar(!document.body.classList.contains("open"));
  $(".shade").onclick = () => sidebar(false,true);
  $(".skip").onclick = () => { if (narrow.matches) sidebar(false); };
  document.addEventListener("keydown", e => {
    if (!document.body.classList.contains("open")) return;
    if (e.key==="Escape") sidebar(false,true);
    if (narrow.matches && e.key==="Tab") {
      const last = $("footer a");
      if (e.shiftKey && document.activeElement===menu) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement===last) {
        e.preventDefault();
        menu.focus();
      }
    }
  });
  function scrollToBlock(target) {
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"});
  }
  for (const link of [...links,$(".back")]) {
    link.onclick = e => {
      if (!link.hash) return;
      e.preventDefault();
      if (narrow.matches) sidebar(false);
      scrollToBlock($(link.hash));
    };
  }

  let step = 0;
  let scheduled = false;
  function reading() {
    scheduled = false;
    const max = root.scrollHeight - innerHeight;
    const progress = max>0 ? Math.min(1,Math.max(0,scrollY/max)) : 0;
    $(".reading").style.transform = 'scaleX('+progress+')';
    const visible = sections.filter(section=>!section.hidden);
    const current = progress>=.996 ? visible.at(-1) :
      visible.findLast(section=>section.getBoundingClientRect().top<=$("header").offsetHeight+68) || visible[0];
    links.forEach((link,i)=>{
      if (sections[i]===current) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    });
  }
  function schedule() {
    if (!scheduled) requestAnimationFrame(reading);
    scheduled = true;
  }
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  new ResizeObserver(schedule).observe($("article"));
  reading();

  // A mobile layout keeps the illustration next to the relevant explanation.
  const overview = $("#art").innerHTML.replaceAll(/id="([^"]+)"/g, 'id="intro-$1"').replaceAll("url(#","url(#intro-");
  function placeScene() {
    const art = $("#art");
    if (mobile.matches) {
      $("#mobile-art").innerHTML = "";
      $("#mobile-art").append(art);
      if (!$("#steps").hidden) {
        $("#mobile-art").innerHTML = '<div class="overview">'+overview+'</div>';
        $("#mobile-steps").append(art);
      }
    } else {
      $("#scene").prepend(art);
      $("#mobile-art").replaceChildren();
    }
  }
  placeScene();
  mobile.addEventListener("change",placeScene);

  function reveal(target,focus=false) {
    if (target.hidden) {
      target.hidden = false;
      target.classList.add("reveal");
      target.addEventListener("animationend",()=>target.classList.remove("reveal"),{once:true});
      if (sections.includes(target)) unlock(target);
    }
    if (focus) scrollToBlock(target);
  }
  action("start").onclick = () => {
    reveal($("#details"),true);
    action("start").setAttribute("aria-expanded","true");
  };
  action("start").setAttribute("aria-expanded","false");
  action("start").setAttribute("aria-controls","details");

  const options = [
    ["Первым появится число 1.",true,"Первый элемент списка — единица."],
    ["box хранит весь список.",false,"Весь список хранится в cargo. В box попадает один номер за раз."],
    ["Отступ перед print можно убрать.",false,"Без отступа у цикла не будет тела. Python сообщит об ошибке."],
    ["На каждом проходе box получает очередной номер.",true,"Сначала это 1, затем 2, затем 3."],
    ["Номера выводятся в обратном порядке.",false,"Перебор этого списка идёт слева направо."],
    ["После последнего номера цикл завершится.",true,"Когда элементы закончатся, Python выйдет из цикла."],
    ["Для каждого номера нужна отдельная строка с print в коде.",false,"Одна строка внутри цикла выполнится для каждого номера."]
  ];
  const choice = $("#choice");
  const feedback = $("#choice .result");
  function resetChoice() {
    const entries = options.slice();
    for (let i=entries.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [entries[i],entries[j]] = [entries[j],entries[i]];
    }
    $(".options").innerHTML = entries.map(([text,yes,why]) =>
      '<label data-correct="'+yes+'"><input type="checkbox"><span>'+text+'</span><small hidden>'+why+'</small></label>').join("");
    feedback.textContent = "";
    action("choice").textContent = "Ответить";
  }
  resetChoice();
  choice.onsubmit = e => {
    e.preventDefault();
    if (choice.querySelector("input").disabled) {
      resetChoice();
      choice.querySelector("input").focus();
      return;
    }
    let correct = true;
    for (const label of all(".options label")) {
      const selected = label.querySelector("input").checked;
      const truth = label.dataset.correct==="true";
      const match = truth===selected;
      correct &&= match;
      label.querySelector("input").disabled = true;
      const why = label.querySelector("small");
      const state = document.createElement("b");
      state.textContent = truth ? (selected?"Верно. ":"Пропущен верный ответ. ") :
        (selected?"Неверно. ":"Верно пропущен. ");
      state.className = match ? "good-text" : "bad-text";
      why.prepend(state);
      why.hidden = false;
    }
    feedback.textContent = correct ? "Верно! Вы нашли все три ответа." : "Есть ошибки. Под каждым вариантом появился разбор.";
    feedback.className = "result "+(correct?"ok":"error");
    action("choice").textContent="Сбросить";
    reveal($("#count"));
    choice.tabIndex=-1;
    scrollToBlock(choice);
  };
  const input = $("#answer");
  const result = $("#feedback");
  $("#number").reset();
  $("#number").onsubmit = e => {
    e.preventDefault();
    if (input.disabled) {
      input.disabled=false;
      input.value="";
      result.textContent="";
      action("answer").textContent="Ответить";
      input.focus();
      return;
    }
    const correct = input.value === "3";
    input.setAttribute("aria-invalid",!correct);
    input.disabled = correct;
    result.className = "result "+(correct?"ok":"error");
    if (correct) {
      result.textContent = "Верно! Каждый из трёх номеров даёт одну итерацию.";
      action("answer").textContent="Сбросить";
      if ($("#steps").hidden) {
        reveal($("#steps"));
        placeScene();
        port(0);
      }
      scrollToBlock($("#steps"));
    } else {
      result.textContent = "Пересчитайте элементы в квадратных скобках и запишите ответ одной цифрой.";
      input.focus();
      input.select();
    }
  };

  function drawStep() {
    $(".status h3").textContent = ["Старт","Итерация 1","Итерация 2","Итерация 3","Финиш"][step];
    $(".status p").textContent = [
      "Создаём список cargo. Пока консоль пуста.",
      "В box попадает 1. Команда print выводит первый номер.",
      "Теперь box равно 2. В консоли появляется вторая строка.",
      "Теперь box равно 3. Выводим последний номер.",
      "В списке больше нет элементов. Python выходит из цикла."
    ][step];
    $(".output").textContent = [1,2,3].slice(0,step).join("\n");
    all(".track span").forEach((marker,i)=>{
      marker.classList.toggle("current",step===i);
      marker.classList.toggle("past",step>i);
    });
    all(".manifest pre span").forEach((line,i)=>line.classList.toggle("now",step===0?i===0:step===4?i===1:i>0));
    action("prev").disabled = step===0;
    action("next").disabled = step===4;
  }
  drawStep();
  function changeStep(delta) {
    step += delta;
    drawStep();
    port(step,delta>0);
    if (step===4) {
      reveal($("#end"));
      action("prev").focus({preventScroll:true});
    }
    if (!step) action("next").focus({preventScroll:true});
  }
  action("next").onclick = () => changeStep(1);
  action("prev").onclick = () => changeStep(-1);

  let timer;
  async function copy(source,button) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(source.textContent);
      copied = true;
    } catch {
      const buffer = document.createElement("textarea");
      buffer.style.cssText = "position:fixed;left:-9999px;top:0";
      buffer.value = source.textContent;
      document.body.append(buffer);
      buffer.select();
      try { copied = document.execCommand("copy"); } catch {}
      buffer.remove();
      button.focus({preventScroll:true});
    }
    if (!copied) {
      const range = document.createRange();
      range.selectNodeContents(source);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
    $("#toast").textContent = copied ? "Скопировано" : "Текст выделен. Нажмите Ctrl+C.";
    clearTimeout(timer);
    timer = setTimeout(()=>$("#toast").textContent="",2000);
  }
  for (const code of all("code")) {
    if (code.closest("pre,label")) continue;
    const button = document.createElement("button");
    button.type="button";
    button.className="inline";
    title(button,"Скопировать «"+code.textContent+"»");
    code.replaceWith(button);
    button.append(code);
    button.onclick=()=>copy(code,button);
  }
  for (const button of all(".copy")) button.onclick = ()=>copy(button.previousElementSibling,button);
  history.scrollRestoration="manual";
  scrollTo(0,0);
})();
