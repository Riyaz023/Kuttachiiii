/*
 * site.js: the 10-page birthday experience.
 * One page is visible at a time, the person moves with Previous / Next (or arrow keys),
 * and nothing ever advances by itself.
 */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const pages = [...document.querySelectorAll(".page")];
  const stage = $("#stage");
  const TOTAL = pages.length;                       // 10
  const TRANSITION_MS = 850;
  const KINDS = ["zoom", "slide", "rise", "fade", "zoomout", "slide", "zoom", "rise", "fade", "zoomout"];
  const pad = (n) => String(n).padStart(2, "0");
  const rnd = (a, b) => a + Math.random() * (b - a);

  let cur = 0, busy = false;

  // ---------- text splitting (animated words / letters) ----------
  document.querySelectorAll("[data-split='words']").forEach((el) => {
    let i = 0;
    [...el.childNodes].forEach((node) => {
      if (node.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(" ")); return; }
        const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", i++); s.textContent = tok; frag.appendChild(s);
      });
      node.replaceWith(frag);
    });
  });
  (() => {
    let i = 0;
    document.querySelectorAll("[data-chars]").forEach((el) => {
      const txt = el.textContent; el.textContent = "";
      [...txt].forEach((ch) => { const s = document.createElement("span"); s.className = "ch"; s.style.setProperty("--i", i++); s.textContent = ch; el.appendChild(s); });
    });
  })();

  // ---------- decorations built once ----------
  const COLORS = ["#ff7aa8", "#f6dd9b", "#e8366f", "#ffb3cc", "#8fd3ff", "#c9a7ff", "#ffffff", "#e8c27a"];
  function balloons(el, n) {
    el.textContent = "";
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i"); b.className = "balloon";
      const side = i % 3 === 0 ? rnd(40, 70) : i % 2 ? rnd(2, 20) : rnd(76, 92);
      b.style.cssText = `--x:${side}%;--s:${rnd(52, 96).toFixed(0)}px;--c:${COLORS[i % COLORS.length]};--t:${rnd(11, 18).toFixed(1)}s;--dl:${(-rnd(0, 14)).toFixed(1)}s;--w:${rnd(-30, 30).toFixed(0)}`;
      el.appendChild(b);
    }
  }
  (() => {
    const svg = $("#bunting"), cols = ["#e8366f", "#f6dd9b", "#ffb3cc", "#c9a7ff", "#8fd3ff"];
    let out = `<path d="M0 6 Q600 54 1200 6" fill="none" stroke="#e8c27a" stroke-width="2"/>`;
    for (let i = 0; i < 18; i++) {
      const x = 30 + i * 65, y = 6 + 48 * (1 - Math.pow((x - 600) / 600, 2)) * 0.5 * 1.0;
      out += `<g class="flag" style="animation-delay:${(-i * 0.25).toFixed(2)}s"><path d="M${x - 22} ${y} L${x + 22} ${y} L${x} ${y + 52} Z" fill="${cols[i % cols.length]}"/></g>`;
    }
    svg.innerHTML = out;
  })();

  // ---------- page lifecycle ----------
  const hooks = {
    3: { // the ASCII scene is switched on from a button inside this page
      leave() { setAscii(false); },
    },
    4: { enter(p) { balloons($("#balloons5"), innerWidth < 700 ? 6 : 9); } },
    8: { enter() { resetCake(); } },
    9: { enter() { balloons($("#balloons10"), innerWidth < 700 ? 6 : 9); } },
  };
  function enter(i) {
    const p = pages[i];
    FX.start(p, p.dataset.scene);
    hooks[i] && hooks[i].enter && hooks[i].enter(p);
  }
  function leave(i) {
    hooks[i] && hooks[i].leave && hooks[i].leave();
  }

  // ---------- UI state ----------
  const el = { prev: $("#prev"), next: $("#next"), cur: $("#cur"), bar: $("#bar"), title: $("#ptitle"), nl: $("#nextLabel"), ni: $("#nextIcon"), prog: $(".progress") };
  el.cur.nextSibling; $("#tot").textContent = pad(TOTAL);
  function ui(i) {
    el.cur.textContent = pad(i + 1);
    el.cur.classList.remove("tick"); void el.cur.offsetWidth; el.cur.classList.add("tick");
    el.bar.style.transform = `scaleX(${(i + 1) / TOTAL})`;
    el.prog.setAttribute("aria-valuenow", i + 1);
    el.title.textContent = pages[i].dataset.title;
    el.prev.disabled = i === 0;
    const last = i === TOTAL - 1;
    el.nl.textContent = last ? "Replay" : "Next";
    el.next.classList.toggle("replay", last);
    el.next.setAttribute("aria-label", last ? "Replay the surprise" : "Next page");
    el.ni.innerHTML = last ? '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/>' : '<path d="M9 5l7 7-7 7"/>';
    try { history.replaceState(null, "", i === 0 ? location.pathname + location.search : "#" + (i + 1)); } catch (e) { /* file:// */ }
  }

  // ---------- navigation ----------
  function go(n) {
    if (busy || n === cur || n < 0 || n >= TOTAL) return;
    busy = true;
    const from = cur, dir = n > cur ? 1 : -1;
    const out = pages[from], inn = pages[n];
    stage.dataset.dir = dir;
    stage.dataset.fx = dir > 0 ? KINDS[n] : (n === 0 && from === TOTAL - 1 ? "zoomout" : "slide");
    leave(from);
    out.classList.remove("active"); out.classList.add("leaving");
    inn.classList.add("active", "entering");
    cur = n;                                   // the current page is committed up-front, so state survives any animation
    enter(n); ui(n);
    if (from === 0 && n === 1) { const f = $("#flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }
    setTimeout(() => { out.classList.remove("leaving"); inn.classList.remove("entering"); busy = false; }, TRANSITION_MS);
  }
  el.prev.addEventListener("click", () => go(cur - 1));
  el.next.addEventListener("click", () => go(cur === TOTAL - 1 ? 0 : cur + 1));
  $("#open").addEventListener("click", () => go(1));
  $("#replay").addEventListener("click", () => go(0));
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); el.next.click(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); el.prev.click(); }
  });

  // sparkles where you tap
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, .nav") || pages[cur].classList.contains("ascii")) return;
    FX.poke(e.clientX, e.clientY);
  });

  // ---------- page 4: switch between the photo and the animated ASCII portrait ----------
  function setAscii(on) {
    const p = pages[3];
    if (on === p.classList.contains("ascii")) return;
    p.classList.toggle("ascii", on);
    if (on) { AsciiPortrait.show(); } else setTimeout(() => !p.classList.contains("ascii") && AsciiPortrait.hide(), 900);
  }
  $("#asciiOn").addEventListener("click", () => setAscii(true));
  $("#asciiOff").addEventListener("click", () => setAscii(false));

  // ---------- page 9: the cake ----------
  const cake = $("#cake"), blow = $("#blow"), msg = $("#wishmsg");
  function say(t) { msg.style.opacity = 0; setTimeout(() => { msg.textContent = t; msg.style.opacity = 1; }, 300); }
  function resetCake() {
    cake.classList.remove("out");
    blow.firstElementChild.textContent = "Blow Out The Candles";
    msg.textContent = "Hold your wish in your heart, then blow out the candles."; msg.style.opacity = 1;
  }
  blow.addEventListener("click", () => {
    const out = !cake.classList.contains("out");
    cake.classList.toggle("out", out);
    if (out) {
      const r = cake.getBoundingClientRect();
      FX.burst(r.left + r.width / 2, r.top + r.height * 0.25);
      setTimeout(() => FX.burst(innerWidth * 0.2, innerHeight * 0.75), 250);
      setTimeout(() => FX.burst(innerWidth * 0.8, innerHeight * 0.75), 450);
      say("Your wish is on its way. May it come true.");
      blow.firstElementChild.textContent = "Light The Candles Again";
    } else {
      say("Hold your wish in your heart, then blow out the candles.");
      blow.firstElementChild.textContent = "Blow Out The Candles";
    }
  });

  // ---------- start ----------
  const h = parseInt((location.hash || "").slice(1), 10);
  cur = h >= 1 && h <= TOTAL ? h - 1 : 0;
  pages[cur].classList.add("active");
  enter(cur); ui(cur);
  document.addEventListener("visibilitychange", () => { /* canvas loops pause automatically when the tab is hidden */ });
})();
