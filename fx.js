/*
 * fx.js: lightweight canvas scenes for the birthday pages.
 * Only ONE scene runs at a time (the page on screen), so the site stays smooth on phones.
 * Scenes: gold (stars + gold dust), hearts, flowers, confetti, stars, fireflies, wish, fireworks, embers, bloom
 */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const GOLD = ["#fff3c9", "#f6dd9b", "#e8c27a", "#d4a24c"];
  const PINK = ["#ffb3cc", "#ff7aa8", "#e8366f", "#ffd6e4"];
  const MIX = ["#f6dd9b", "#ff7aa8", "#ffffff", "#e8c27a", "#ff9ec0", "#8fd3ff", "#c9a7ff"];

  // ---------- drawing helpers ----------
  const sprites = {};
  function glow(color, size = 40) {          // soft round glow, drawn once and reused
    const k = color + size;
    if (sprites[k]) return sprites[k];
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(0.3, color + "aa");
    grad.addColorStop(1, color + "00");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return (sprites[k] = c);
  }
  function blob(c, color, x, y, r, a) {
    c.globalAlpha = a;
    c.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
  }
  function sparkle(c, x, y, r, rot, color, a) {
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = color;
    const k = r * 0.14;
    c.beginPath();
    c.moveTo(0, -r); c.quadraticCurveTo(k, -k, r, 0); c.quadraticCurveTo(k, k, 0, r);
    c.quadraticCurveTo(-k, k, -r, 0); c.quadraticCurveTo(-k, -k, 0, -r); c.fill();
    c.restore();
  }
  function heart(c, x, y, s, rot, color, a) {
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, s * 0.4);
    c.bezierCurveTo(-s * 1.1, -s * 0.2, -s * 0.55, -s * 0.95, 0, -s * 0.4);
    c.bezierCurveTo(s * 0.55, -s * 0.95, s * 1.1, -s * 0.2, 0, s * 0.4);
    c.fill(); c.restore();
  }
  function flower(c, x, y, r, rot, color, a) {
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = a; c.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      c.beginPath(); c.ellipse(0, -r * 0.52, r * 0.33, r * 0.56, 0, 0, TAU); c.fill();
    }
    c.fillStyle = "#f6dd9b"; c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.fill();
    c.restore();
  }
  const density = (w, h) => Math.max(0.35, Math.min(1, (w * h) / (1280 * 720))) * (reduce ? 0.4 : 1);

  // ---------- spark helper (clicks, bursts, wands) ----------
  function Sparks() {
    const a = [];
    return {
      add(x, y, n, colors, o = {}) {
        for (let i = 0; i < n; i++) {
          const ang = rnd(0, TAU), sp = rnd(0.3, 1) * (o.speed || 3);
          a.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (o.lift || 0), g: o.g ?? 0.06,
                   life: rnd(0.6, 1) * (o.life || 1), max: o.life || 1, s: rnd(0.6, 1.4) * (o.size || 6), c: pick(colors) });
        }
      },
      step(dt) {
        const f = dt * 60;
        for (let i = a.length - 1; i >= 0; i--) {
          const p = a[i];
          p.vy += p.g * f; p.vx *= 0.99; p.x += p.vx * f; p.y += p.vy * f; p.life -= dt;
          if (p.life <= 0) a.splice(i, 1);
        }
      },
      draw(c) {
        c.globalCompositeOperation = "lighter";
        for (const p of a) blob(c, p.c, p.x, p.y, p.s * (0.5 + 0.5 * (p.life / p.max)), Math.max(0, p.life / p.max));
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      },
    };
  }

  // ---------- scenes ----------
  // gold / stars / fireflies / embers / bloom all share this twinkling-dust scene
  function dustScene(w, h, o) {
    const n = Math.max(28, Math.round(o.count * density(w, h)));
    const sp = Sparks();
    const parts = Array.from({ length: n }, () => ({
      x: rnd(0, w), y: rnd(0, h), r: rnd(0.7, 2.6) * (o.size || 1),
      vx: rnd(-0.12, 0.12), vy: o.rise ? -rnd(0.12, 0.55) : rnd(-0.06, 0.06),
      ph: rnd(0, TAU), sp: rnd(0.6, 2.2), c: pick(o.colors), star: Math.random() < (o.stars ?? 0.15),
    }));
    const bokeh = Array.from({ length: o.bokeh ? Math.round(o.bokeh * density(w, h)) : 0 }, () => ({
      x: rnd(0, w), y: rnd(0, h), r: rnd(18, 60), vy: -rnd(0.05, 0.2), ph: rnd(0, TAU), c: pick(o.colors),
    }));
    let shoot = null, nextShoot = rnd(1.5, 4);
    return {
      step(dt, t) {
        const f = dt * 60;
        for (const p of parts) {
          if (o.wander) { p.x += Math.cos(t * 0.5 + p.ph) * 0.35 * f; p.y += Math.sin(t * 0.43 + p.ph * 2) * 0.3 * f; }
          else { p.x += p.vx * f; p.y += p.vy * f; }
          if (p.y < -10) { p.y = h + 10; p.x = rnd(0, w); }
          if (p.y > h + 10) p.y = -10;
          if (p.x < -10) p.x = w + 10;
          if (p.x > w + 10) p.x = -10;
        }
        for (const b of bokeh) { b.y += b.vy * f; if (b.y < -80) { b.y = h + 80; b.x = rnd(0, w); } }
        if (o.shoot && !reduce) {
          nextShoot -= dt;
          if (nextShoot <= 0 && !shoot) {
            shoot = { x: rnd(w * 0.3, w), y: rnd(0, h * 0.4), life: 1 }; nextShoot = rnd(3, 6);
          }
          if (shoot) { shoot.x -= 14 * f; shoot.y += 6 * f; shoot.life -= dt * 1.4; if (shoot.life <= 0) shoot = null; }
        }
        sp.step(dt);
      },
      draw(c, t) {
        c.globalCompositeOperation = "lighter";
        for (const b of bokeh) blob(c, b.c, b.x, b.y, b.r, 0.07 + 0.05 * Math.sin(t * 0.7 + b.ph));
        for (const p of parts) {
          const tw = 0.5 + 0.5 * Math.sin(t * p.sp + p.ph);
          if (p.star) sparkle(c, p.x, p.y, p.r * 4.5 * (0.6 + 0.4 * tw), t * 0.2 + p.ph, p.c, 0.35 + 0.65 * tw);
          else blob(c, p.c, p.x, p.y, p.r * (o.wander ? 7 : 4), (o.wander ? 0.25 : 0.2) + 0.7 * tw);
        }
        if (shoot) {
          const g = c.createLinearGradient(shoot.x, shoot.y, shoot.x + 90, shoot.y - 38);
          g.addColorStop(0, "rgba(255,243,201," + shoot.life + ")"); g.addColorStop(1, "rgba(255,243,201,0)");
          c.globalAlpha = 1; c.strokeStyle = g; c.lineWidth = 2; c.beginPath();
          c.moveTo(shoot.x, shoot.y); c.lineTo(shoot.x + 90, shoot.y - 38); c.stroke();
        }
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        sp.draw(c);
      },
      poke(x, y) { sp.add(x, y, 22, o.colors, { speed: 3.2, life: 1.1, g: 0.03, size: 9 }); },
      burst(x, y) { sp.add(x, y, 60, o.colors, { speed: 5, life: 1.6, g: 0.04, size: 12 }); },
    };
  }

  function heartsScene(w, h) {
    const n = Math.max(12, Math.round(26 * density(w, h)));
    const mk = (init) => ({
      x: rnd(0, w), y: init ? rnd(0, h) : h + rnd(10, 80), s: rnd(7, 24), v: rnd(0.35, 1.1), sw: rnd(10, 40),
      ph: rnd(0, TAU), c: pick([...PINK, "#f6dd9b"]), rot: rnd(-0.4, 0.4),
    });
    const parts = Array.from({ length: n }, () => mk(true));
    const sp = Sparks();
    return {
      step(dt, t) {
        const f = dt * 60;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i]; p.y -= p.v * f;
          if (p.y < -40) parts[i] = mk(false);
        }
        sp.step(dt);
      },
      draw(c, t) {
        for (const p of parts) {
          const x = p.x + Math.sin(t * 0.8 + p.ph) * p.sw;
          const fade = Math.min(1, p.y / (h * 0.25), (h - p.y) / 60 + 0.3);
          c.globalCompositeOperation = "lighter"; blob(c, p.c, x, p.y, p.s * 2.2, 0.28 * Math.max(0, fade));
          c.globalCompositeOperation = "source-over";
          heart(c, x, p.y, p.s, p.rot + Math.sin(t + p.ph) * 0.25, p.c, 0.8 * Math.max(0, Math.min(1, fade)));
        }
        c.globalAlpha = 1; sp.draw(c);
      },
      poke(x, y) { for (let i = 0; i < 5; i++) parts.push({ ...parts[0], x: x + rnd(-30, 30), y: y + rnd(-10, 20), s: rnd(8, 20), v: rnd(0.8, 1.6) }); if (parts.length > n + 30) parts.splice(0, 5); sp.add(x, y, 14, PINK, { speed: 2.4, life: 0.9, g: 0 }); },
    };
  }

  function flowersScene(w, h) {
    const n = Math.max(10, Math.round(22 * density(w, h)));
    const cols = ["#ff7aa8", "#ffb3cc", "#f6dd9b", "#e8366f", "#ffd6e4", "#ffc2d6"];
    const mk = (init) => ({
      x: rnd(0, w), y: init ? rnd(-20, h) : rnd(-90, -20), r: rnd(10, 27), v: rnd(0.45, 1.2), sw: rnd(14, 46),
      ph: rnd(0, TAU), rot: rnd(0, TAU), vr: rnd(-0.02, 0.02), c: pick(cols),
    });
    const parts = Array.from({ length: n }, () => mk(true));
    const dust = dustScene(w, h, { count: 60, colors: GOLD, stars: 0.4, rise: true, size: 0.9 });
    return {
      step(dt, t) {
        const f = dt * 60;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i]; p.y += p.v * f; p.rot += p.vr * f;
          if (p.y > h + 40) parts[i] = mk(false);
        }
        dust.step(dt, t);
      },
      draw(c, t) {
        dust.draw(c, t);
        for (const p of parts) {
          const sq = 0.65 + 0.35 * Math.cos(t * 1.1 + p.ph);     // gentle tumble
          c.save(); c.translate(p.x + Math.sin(t * 0.7 + p.ph) * p.sw, p.y); c.scale(1, sq);
          flower(c, 0, 0, p.r, p.rot, p.c, 0.92); c.restore();
        }
        c.globalAlpha = 1;
      },
      poke: (x, y) => dust.poke(x, y),
      burst: (x, y) => dust.burst(x, y),
    };
  }

  function confettiScene(w, h, o = {}) {
    const n = o.rain === false ? 0 : Math.max(24, Math.round((o.count || 90) * density(w, h)));
    const cols = MIX.concat(["#e8366f", "#f6dd9b"]);
    const mk = (init) => ({
      x: rnd(0, w), y: init ? rnd(-h, h) : rnd(-60, -10), w: rnd(6, 13), h: rnd(3, 7), v: rnd(1, 2.6), vx: rnd(-0.4, 0.4),
      rot: rnd(0, TAU), vr: rnd(-0.1, 0.1), fl: rnd(0, TAU), c: pick(cols),
    });
    const rain = Array.from({ length: n }, () => mk(true));
    const shots = [];
    const sp = Sparks();
    const draw1 = (c, p, a = 1) => {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.fl));
      c.globalAlpha = a; c.fillStyle = p.c; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
    };
    const cannon = (x, y, n2, dir) => {
      for (let i = 0; i < n2; i++) {
        const ang = dir + rnd(-0.6, 0.6), s = rnd(7, 17);
        shots.push({ x, y, w: rnd(6, 12), h: rnd(3, 7), vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, rot: rnd(0, TAU),
                     vr: rnd(-0.25, 0.25), fl: rnd(0, TAU), c: pick(cols), life: rnd(2.6, 4) });
      }
    };
    return {
      step(dt) {
        const f = dt * 60;
        for (let i = 0; i < rain.length; i++) {
          const p = rain[i]; p.y += p.v * f; p.x += (p.vx + Math.sin(p.fl) * 0.3) * f; p.rot += p.vr * f; p.fl += 0.08 * f;
          if (p.y > h + 20) rain[i] = mk(false);
        }
        for (let i = shots.length - 1; i >= 0; i--) {
          const p = shots[i]; p.vy += 0.28 * f; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx * f; p.y += p.vy * f;
          p.rot += p.vr * f; p.fl += 0.12 * f; p.life -= dt;
          if (p.life <= 0 || p.y > h + 30) shots.splice(i, 1);
        }
        sp.step(dt);
      },
      draw(c) {
        for (const p of rain) draw1(c, p, 0.95);
        for (const p of shots) draw1(c, p, Math.min(1, p.life));
        c.globalAlpha = 1; sp.draw(c);
      },
      burst(x, y) { cannon(x ?? w / 2, y ?? h * 0.6, Math.round(70 * density(w, h) + 20), -Math.PI / 2); sp.add(x ?? w / 2, y ?? h * 0.6, 30, GOLD, { speed: 4, life: 1.2, g: 0.02 }); },
      poke(x, y) { cannon(x, y, 26, -Math.PI / 2); sp.add(x, y, 12, GOLD, { speed: 3, life: 1, g: 0.03 }); },
      cannons() { cannon(0, h, 60, -Math.PI / 3); cannon(w, h, 60, (-2 * Math.PI) / 3); },
    };
  }

  function fireworksScene(w, h) {
    const rockets = [], sparks = [];
    const confetti = confettiScene(w, h, { count: 50 });
    const sparklesBg = dustScene(w, h, { count: 70, colors: GOLD, stars: 0.35, rise: true });
    const palettes = [
      ["#fff3c9", "#f6dd9b", "#e8c27a"], ["#ffb3cc", "#ff7aa8", "#fff3c9"], ["#ffffff", "#f6dd9b", "#ffcf66"],
      ["#ff7aa8", "#e8366f", "#f6dd9b"], ["#fff3c9", "#ffb3cc", "#ffffff"],
    ];
    let timer = 0.4;
    const maxSparks = reduce ? 160 : 700;
    const explode = (x, y, kind) => {
      const pal = pick(palettes);
      const count = Math.round((kind === "ring" ? 46 : 70) * Math.max(0.55, density(w, h) + 0.2));
      const sp = rnd(3.2, 5.4) * Math.max(0.7, Math.min(1.25, w / 900));
      for (let i = 0; i < count && sparks.length < maxSparks; i++) {
        const ang = (i / count) * TAU + rnd(-0.05, 0.05);
        const s = kind === "ring" ? sp : sp * Math.sqrt(rnd(0.15, 1));
        sparks.push({ x, y, px: x, py: y, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, life: rnd(1.1, 1.8), max: 1.8,
                      c: pick(pal), g: kind === "willow" ? 0.05 : 0.035, drag: kind === "willow" ? 0.975 : 0.965 });
      }
    };
    const launch = (tx, ty) => {
      const x0 = tx ?? rnd(w * 0.12, w * 0.88), y0 = h - 70;
      const ty2 = ty ?? rnd(h * 0.14, h * 0.5);
      rockets.push({ x: x0, y: y0, vy: -Math.sqrt(2 * 0.12 * (y0 - ty2)), ty: ty2, vx: rnd(-0.4, 0.4), kind: pick(["peony", "ring", "willow", "peony"]) });
    };
    return {
      start() { setTimeout(() => launch(w * 0.5, h * 0.3), 250); setTimeout(() => launch(w * 0.22, h * 0.36), 700); setTimeout(() => launch(w * 0.78, h * 0.34), 1100); setTimeout(() => confetti.cannons(), 900); },
      step(dt, t) {
        const f = dt * 60;
        timer -= dt;
        if (timer <= 0) { launch(); if (Math.random() < 0.4) launch(); timer = rnd(0.7, 1.4); }
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i]; r.vy += 0.12 * f; r.x += r.vx * f; r.y += r.vy * f;
          if (r.y <= r.ty || r.vy >= -0.5) { explode(r.x, r.y, r.kind); rockets.splice(i, 1); }
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i]; s.px = s.x; s.py = s.y; s.vx *= s.drag; s.vy = s.vy * s.drag + s.g * f; s.x += s.vx * f; s.y += s.vy * f; s.life -= dt;
          if (s.life <= 0) sparks.splice(i, 1);
        }
        confetti.step(dt); sparklesBg.step(dt, t);
      },
      draw(c, t) {
        sparklesBg.draw(c, t);
        c.globalCompositeOperation = "lighter"; c.lineCap = "round";
        for (const r of rockets) { c.globalAlpha = 1; c.strokeStyle = "#fff3c9"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x - r.vx * 5, r.y - r.vy * 5); c.stroke(); }
        for (const s of sparks) {
          const a = Math.max(0, s.life / s.max);
          c.globalAlpha = Math.min(1, a * 1.4); c.strokeStyle = s.c; c.lineWidth = 1 + 2.2 * a;
          c.beginPath(); c.moveTo(s.px, s.py); c.lineTo(s.x, s.y); c.stroke();
          blob(c, s.c, s.x, s.y, 5 + 6 * a, a * 0.6);
        }
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        confetti.draw(c);
      },
      poke(x, y) { explode(x, y, pick(["peony", "ring"])); confetti.poke(x, y); },
      burst() { launch(w * 0.5, h * 0.3); },
    };
  }

  const make = {
    gold:      (w, h) => dustScene(w, h, { count: 150, colors: GOLD, stars: 0.22, rise: true, bokeh: 6, shoot: true }),
    embers:    (w, h) => dustScene(w, h, { count: 90, colors: [...GOLD, "#ff9ec0"], stars: 0.25, rise: true, bokeh: 5 }),
    bloom:     (w, h) => dustScene(w, h, { count: 80, colors: ["#ffb3cc", "#ff7aa8", "#f6dd9b", "#ffffff"], stars: 0.3, rise: true, bokeh: 8 }),
    stars:     (w, h) => dustScene(w, h, { count: 170, colors: ["#ffffff", "#f6dd9b", "#cfe3ff", "#ffd6e4"], stars: 0.3, bokeh: 3, shoot: true }),
    fireflies: (w, h) => dustScene(w, h, { count: 36, colors: ["#ffd98a", "#ffb870", "#ffe9b0"], stars: 0, wander: true, size: 1.2 }),
    wish:      (w, h) => { const d = dustScene(w, h, { count: 120, colors: [...GOLD, "#ffb3cc", "#cfe3ff"], stars: 0.3, bokeh: 10, shoot: true }); const cf = confettiScene(w, h, { rain: false });
                           return { step: (dt, t) => { d.step(dt, t); cf.step(dt); }, draw: (c, t) => { d.draw(c, t); cf.draw(c); },
                                    burst: (x, y) => { cf.burst(x, y); d.burst(x, y); }, poke: (x, y) => d.poke(x, y) }; },
    hearts: heartsScene,
    flowers: flowersScene,
    confetti: (w, h) => confettiScene(w, h),
    fireworks: fireworksScene,
  };

  // ---------- runner ----------
  const FX = (() => {
    let canvas, c, scene, raf = 0, last = 0, t = 0, w = 0, h = 0, name = "", running = false;
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.offsetWidth || innerWidth; h = canvas.offsetHeight || innerHeight;   // layout size, unaffected by page transitions
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
      scene.step(dt, t);
      c.clearRect(0, 0, w, h);
      c.globalAlpha = 1;
      scene.draw(c, t);
    }
    return {
      start(page, scene_) {
        this.stop();
        canvas = page.querySelector("canvas.fx");
        if (!canvas || !make[scene_]) return;
        c = canvas.getContext("2d");
        name = scene_; t = 0; size();
        scene = make[scene_](w, h);
        if (scene.start) scene.start();
        last = performance.now(); running = true; raf = requestAnimationFrame(loop);
      },
      stop() { running = false; cancelAnimationFrame(raf); },
      poke(x, y) { if (running && scene.poke) { const r = canvas.getBoundingClientRect(); scene.poke(x - r.left, y - r.top); } },
      burst(x, y) { if (running && scene.burst) { const r = canvas.getBoundingClientRect(); scene.burst(x == null ? undefined : x - r.left, y == null ? undefined : y - r.top); } },
      resize() { if (running) { size(); scene = make[name](w, h); } },
      get running() { return running; },
    };
  })();
  let rz;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => FX.resize(), 200); });
  window.FX = FX;
})();
