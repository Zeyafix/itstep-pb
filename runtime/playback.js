'use strict';

// The same controls run inside the notebook and inside the CPU lab's shadow roots.
const playbackTemplate = document.createElement('template');
playbackTemplate.innerHTML = `
  <style>
    :host{display:block;container-type:inline-size;margin:12px auto 8px;max-width:600px}
    .bar{display:grid;align-items:center;grid-template-columns:42px 42px 1fr auto;gap:8px;color:var(--pen)}
    button{display:grid;place-items:center;height:42px;padding:0;cursor:pointer;touch-action:manipulation;
      border:1px solid var(--line);border-radius:6px;background:var(--paper);color:inherit;transition:background .18s}
    button:hover{background:var(--marker)}
    svg{width:21px;height:21px;fill:currentColor;stroke:currentColor;stroke-width:1.5;stroke-linejoin:round}
    path{transition:opacity .15s}
    .playing .play,button:not(.playing) .pause{opacity:0}
    input{width:100%;min-width:0;margin:0;height:36px;accent-color:currentColor;color:inherit;cursor:pointer}
    span{font:500 14px/1.4 system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;
      color:var(--ink);text-align:right;min-width:13ch}
    :focus-visible{outline:2px solid var(--pen);outline-offset:2px}
    @container(max-width:360px){
      .bar{grid-template-columns:42px 42px 1fr;row-gap:0}
      input{grid-column:1/-1;grid-row:2}
    }
    @media(prefers-reduced-motion:reduce){button,path{transition:none}}
  </style>
  <div class="bar" role="group" aria-label="Воспроизведение анимации">
    <button type="button" title="Старт" aria-label="Старт">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path class="play" d="M6 4L19 12L6 20Z"/>
        <path class="pause" d="M6 5H9V19H6ZM15 5H18V19H15Z"/>
      </svg>
    </button>
    <button type="button" title="Стоп" aria-label="Стоп">
      <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="1"/></svg>
    </button>
    <input type="range" min="0" max="1000" value="0" aria-label="Время анимации">
    <span aria-hidden="true"></span>
  </div>`;

// Durations and positions are in milliseconds. Each scene has one clock.
function createPaperPlayback(figure, {duration, render, loop = false, onStop}) {
  const host = document.createElement('div');
  host.className = 'playback';
  const panel = host.attachShadow({mode:'open'});
  panel.append(playbackTemplate.content.cloneNode(true));
  figure.insertBefore(host, figure.querySelector(':scope > figcaption'));
  const [toggle, stop] = panel.querySelectorAll('button');
  const range = panel.querySelector('input');
  const time = panel.querySelector('span');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed = 0, limit = duration, playing = false, visible = false;
  let frame, last, scrubbing = false;

  function seconds(ms) {
    return (ms / 1000).toFixed(2).replace('.', ',');
  }
  function draw() {
    const position = seconds(elapsed);
    const total = seconds(duration);
    if (!scrubbing) range.value = Math.round(elapsed / duration * 1000);
    range.setAttribute('aria-valuetext', position + ' с из ' + total + ' с');
    time.textContent = position + ' / ' + total + ' с';
    render(elapsed);
  }
  function tick(now) {
    if (last !== undefined) elapsed += Math.min(100, now - last);
    last = now;
    if (elapsed >= limit) {
      if (loop && !reduced.matches) elapsed %= duration;
      else {
        elapsed = loop ? 0 : limit;
        playing = false;
        sync();
        return;
      }
    }
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = undefined;
    toggle.classList.toggle('playing', playing);
    toggle.title = playing ? 'Пауза' : 'Старт';
    toggle.setAttribute('aria-label', toggle.title);
    draw();
    if (playing && visible && !scrubbing && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function seek(ms) {
    playing = false;
    elapsed = ms;
    limit = duration;
    sync();
  }
  function reset() {
    onStop?.();
    seek(0);
  }
  function playTo(end) {
    if (elapsed >= duration) elapsed = 0;
    limit = end;
    playing = true;
    sync();
  }
  toggle.onclick = () => {
    if (!playing) return playTo(duration);
    playing = false;
    sync();
  };
  stop.onclick = reset;
  range.onpointerdown = event => {
    if (event.button !== 0) return;
    range.setPointerCapture(event.pointerId);
    scrubbing = true;
    sync();
  };
  range.onlostpointercapture = () => {
    scrubbing = false;
    sync();
  };
  range.oninput = () => {
    elapsed = range.valueAsNumber / 1000 * duration;
    limit = duration;
    sync();
  };
  reduced.addEventListener('change', () => {
    if (reduced.matches) playing = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
  sync();
  return {
    reset, seek,
    step(size) {
      if (elapsed >= duration) elapsed = 0;
      playTo(Math.min(duration, (Math.floor(elapsed / size) + 1) * size));
    },
    setDuration(ms) {
      duration = limit = ms;
      elapsed = 0;
      sync();
    }
  };
}
