/* Project scenes: small looping illustrations that act out how each model works.
   Each is driven by the project's own model or data, draws itself in the first time it
   scrolls into view, and only animates while it is on screen. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function el(tag, a, parent) { const e = document.createElementNS(NS, tag); for (const k in a || {}) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
  function label(svg, x, y, anchor, text, extra) {
    const t = el("text", Object.assign({ x, y, "text-anchor": anchor, "font-size": 6.2, "font-family": MONO, fill: "currentColor", class: "fade" }, extra || {}), svg);
    t.textContent = text; return t;
  }
  const delay = (node, ms) => { node.style.setProperty("--d", ms + "ms"); return node; };
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  /* ===================================================================================
     1. Virus: one virion at a time reaches a patch of target cells. Each virion is cleared
        or infects a cell; an infected cell waits out the eclipse, then releases a burst.
        Per-virion odds are tuned so a lineage takes hold 14.6% of the time, as in the model.
     =================================================================================== */
  function virus(svg) {
    const accent = css("--accent"), paper = css("--paper"), ink3 = css("--ink-3");
    const BURST = 6, TARGET = 0.146;
    // solve for the per-virion infection chance that gives TARGET with a geometric burst of mean BURST
    const est = (s) => { let q = 0; for (let i = 0; i < 4000; i++) q = 1 - s + s / (1 + BURST * (1 - q)); return 1 - q; };
    let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; est(m) < TARGET ? (lo = m) : (hi = m); }
    const S_INF = (lo + hi) / 2;
    const r = rng(11);
    const spots = [[78, 26], [100, 18], [124, 28], [146, 20], [70, 50], [94, 44], [118, 52], [142, 46], [84, 72], [108, 76], [132, 70], [150, 86], [96, 92], [122, 92]];
    // entry zone
    const entry = el("path", { d: "M14 30 Q4 50 14 70", fill: "none", stroke: "currentColor", "stroke-opacity": 0.25, "stroke-width": 1, "stroke-dasharray": "2 2", class: "fade" }, svg);
    label(svg, 6, 86, "start", "exposure", { "fill-opacity": 0.55 });
    label(svg, 6, 93, "start", "site", { "fill-opacity": 0.55 });
    const cells = spots.map(([x, y], i) => {
      const g = el("g", { class: "pop" }, svg); delay(g, 150 + i * 35);
      const c = el("circle", { cx: x, cy: y, r: 5.4, fill: paper, stroke: "currentColor", "stroke-opacity": 0.45, "stroke-width": 0.9 }, g);
      const n = el("circle", { cx: x + 1, cy: y - 0.6, r: 1.6, fill: "currentColor", "fill-opacity": 0.18 }, g);
      return { x, y, g, c, n, state: "free", t: 0, left: 0 };
    });
    const layer = el("g", {}, svg);
    const t1 = label(svg, 6, 9, "start", "exposure 1"), t2 = label(svg, 6, 17, "start", "took hold 0 of 0");
    const flash = label(svg, 156, 9, "end", "", { "font-size": 7, "font-weight": 600, stroke: paper, "stroke-width": 2.4, "paint-order": "stroke" });
    let virions = [], exposure = 0, held = 0, phase = "idle", phaseT = 0, last = 0;
    function setCell(cell, state, now) {
      cell.state = state; cell.t = now;
      const c = cell.c;
      if (state === "free") { c.setAttribute("fill", paper); c.setAttribute("stroke", "currentColor"); c.setAttribute("stroke-dasharray", ""); c.setAttribute("stroke-opacity", 0.45); c.setAttribute("r", 5.4); c.setAttribute("fill-opacity", 1); }
      if (state === "eclipse") { c.setAttribute("stroke", accent); c.setAttribute("stroke-opacity", 1); c.setAttribute("stroke-dasharray", "1.6 1.2"); c.setAttribute("fill", accent); c.setAttribute("fill-opacity", 0.12); }
      if (state === "prod") { c.setAttribute("stroke-dasharray", ""); c.setAttribute("fill", accent); c.setAttribute("fill-opacity", 0.85); }
      if (state === "dead") { c.setAttribute("fill", ink3); c.setAttribute("fill-opacity", 0.25); c.setAttribute("stroke", ink3); c.setAttribute("stroke-opacity", 0.3); c.setAttribute("r", 4.2); }
    }
    function spawn(x, y, now) {
      const free = cells.filter((c) => c.state === "free");
      const target = free.length ? free[Math.floor(r() * free.length)] : null;
      const infect = target && r() < S_INF;
      const tx = target ? target.x : x + 30, ty = target ? target.y : y;
      const trail = el("line", { x1: x, y1: y, x2: x, y2: y, stroke: "currentColor", "stroke-opacity": 0.22, "stroke-width": 0.8, "stroke-linecap": "round" }, layer);
      const dot = el("circle", { cx: x, cy: y, r: 1.7, fill: "currentColor" }, layer);
      virions.push({ x0: x, y0: y, tx, ty, target, infect, t0: now, dur: 1100 + r() * 700, stop: infect ? 1 : 0.35 + r() * 0.45, dot, trail, dead: false });
    }
    function clearMark(x, y) {
      const g = el("g", {}, layer);
      el("path", { d: `M${x - 2} ${y - 2} L${x + 2} ${y + 2} M${x + 2} ${y - 2} L${x - 2} ${y + 2}`, stroke: "currentColor", "stroke-width": 0.8, "stroke-opacity": 0.55 }, g);
      g.animate ? g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: "ease-in", fill: "forwards" }).onfinish = () => g.remove() : setTimeout(() => g.remove(), 650);
    }
    function ring(x, y) {
      const c = el("circle", { cx: x, cy: y, r: 5, fill: "none", stroke: accent, "stroke-width": 0.8 }, layer);
      if (c.animate) c.animate([{ r: 5, opacity: 0.9 }, { r: 12, opacity: 0 }], { duration: 700, easing: "ease-out", fill: "forwards" }).onfinish = () => c.remove(); else c.remove();
    }
    function newExposure(now) {
      exposure++; cells.forEach((c) => setCell(c, "free", now)); layer.replaceChildren(); virions = [];
      t1.textContent = "exposure " + exposure; flash.textContent = "";
      spawn(8, 34 + r() * 32, now); phase = "run";
    }
    function step(now) {
      const dt = last ? Math.min(now - last, 60) : 16; last = now;
      if (phase === "idle") { if (!phaseT) phaseT = now + 700; if (now > phaseT) newExposure(now); return; }
      if (phase === "hold") { if (now > phaseT) { phaseT = 0; phase = "idle"; } return; }
      for (const v of virions) {
        if (v.dead) continue;
        const u = clamp((now - v.t0) / v.dur, 0, 1), x = lerp(v.x0, v.tx, u), y = lerp(v.y0, v.ty, u);
        v.dot.setAttribute("cx", x.toFixed(1)); v.dot.setAttribute("cy", y.toFixed(1));
        const tu = Math.max(0, u - 0.18); v.trail.setAttribute("x1", lerp(v.x0, v.tx, tu).toFixed(1)); v.trail.setAttribute("y1", lerp(v.y0, v.ty, tu).toFixed(1)); v.trail.setAttribute("x2", x.toFixed(1)); v.trail.setAttribute("y2", y.toFixed(1));
        if (!v.infect && u >= v.stop) { v.dead = true; v.dot.remove(); v.trail.remove(); clearMark(x, y); }
        if (v.infect && u >= 1) {
          v.dead = true; v.dot.remove(); v.trail.remove();
          if (v.target.state === "free") { setCell(v.target, "eclipse", now); ring(v.target.x, v.target.y); }
        }
      }
      virions = virions.filter((v) => !v.dead);
      for (const c of cells) {
        if (c.state === "eclipse" && now - c.t > 900) {
          setCell(c, "prod", now);
          let k = 0; const p = BURST / (1 + BURST); while (r() < p && k < 14) k++; c.left = k; c.next = now + 120;
          if (!k) setCell(c, "dead", now);
        } else if (c.state === "prod" && now > c.next) {
          if (c.left > 0) { spawn(c.x, c.y, now); c.left--; c.next = now + 230; }
          if (c.left <= 0) setCell(c, "dead", now);
        }
      }
      const infected = cells.filter((c) => c.state !== "free").length;
      const active = virions.length + cells.filter((c) => c.state === "eclipse" || c.state === "prod").length;
      if (infected >= 5) {
        held++; phase = "hold"; phaseT = now + 2300;
        flash.textContent = "took hold"; flash.setAttribute("fill", accent);
        t2.textContent = `took hold ${held} of ${exposure}`;
      } else if (!active) {
        phase = "hold"; phaseT = now + 900;
        flash.textContent = "died out"; flash.setAttribute("fill", "currentColor");
        t2.textContent = `took hold ${held} of ${exposure}`;
      }
    }
    function still() {
      // a frozen mid-infection frame for reduced motion
      [0, 5, 6, 9].forEach((i, k) => setCell(cells[i], k < 2 ? "dead" : k < 3 ? "prod" : "eclipse", 0));
      t1.textContent = "exposure 7"; t2.textContent = "took hold 1 of 7";
    }
    return { step, still };
  }

  /* ---------- mounting and the shared loop ---------- */
  const builders = { virus };
  const live = new Set();
  let raf = 0;
  const tick = (now) => { raf = 0; live.forEach((s) => s.step(now)); if (live.size && !document.hidden) raf = requestAnimationFrame(tick); };
  const kick = () => { if (!raf && live.size) raf = requestAnimationFrame(tick); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
  window.Scenes = {
    mount(box, kind, data) {
      if (!box || !builders[kind]) return;
      box.classList.add("scene");
      const svg = el("svg", { viewBox: "0 0 160 100", role: "img", "aria-label": box.dataset.aria || "Animated illustration" });
      box.replaceChildren(svg);
      const s = builders[kind](svg, data);
      if (reduce.matches || !("IntersectionObserver" in window)) { s.still && s.still(); return; }
      let started = 0;
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) {
          if (!started) started = performance.now();
          const wait = Math.max(0, 900 - (performance.now() - started));
          setTimeout(() => { live.add(s); kick(); }, box.classList.contains("armed") ? wait + 300 : 200);
        } else live.delete(s);
      }), { threshold: 0.2 });
      io.observe(box);
    },
  };
})();
