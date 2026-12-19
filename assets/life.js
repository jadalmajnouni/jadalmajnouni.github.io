/* Background: Conway's Game of Life (B3/S23), drawn faintly behind the page.
   The board drifts a little with scroll, moving the cursor brings a few cells to life,
   and a small pattern is dropped in every few seconds so it never settles.
   The Pause control in the footer stops it, and the choice is remembered. */
(function () {
  const cv = document.getElementById("life");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const btn = document.getElementById("lifeBtn");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(pointer: fine)").matches;

  let INK = "28,28,28", NEW = "26,83,166";     // cell color, and the color of a newborn cell (read from the stylesheet)
  const INK_A = 0.085, NEW_A = 0.22;            // strongest opacity of each
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    INK = cs.getPropertyValue("--life-ink").trim() || INK; NEW = cs.getPropertyValue("--life-new").trim() || NEW;
  }
  const STEP_MS = 190;                          // one generation
  const PATTERNS = [
    [".##", "##.", ".#."],                      // R-pentomino
    [".#.....", "...#...", "##..###"],          // acorn
    [".#.", "..#", "###"],                      // glider
    [".#..#", "#....", "#...#", "####."],       // lightweight spaceship
  ];

  let CELL = 16, cols = 0, rows = 0, W = 0, H = 0;
  let A, B, vis, age;                           // state, scratch, drawn opacity 0..1, generations alive
  let running = true, lastStep = 0, nextDrop = 0, raf = 0, lastT = 0;
  let sy = scrollY, target = scrollY, lastStir = 0;
  try { running = localStorage.getItem("lifePaused") !== "1"; } catch (e) {}

  // A fixed seed, so every visit starts from the same board.
  let seed = 20261219;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  function set(c, r) { if (c >= 0 && r >= 0 && c < cols && r < rows) A[r * cols + c] = 1; }
  function stamp(pat, c0, r0, turns) {
    let g = pat.map((s) => s.split("").map((ch) => ch === "#"));
    for (let k = 0; k < turns; k++) g = g[0].map((_, i) => g.map((row) => row[i]).reverse());
    g.forEach((row, r) => row.forEach((on, c) => { if (on) set(c0 + c, r0 + r); }));
  }
  function soup(cx, cy, rad) {
    for (let r = cy - rad; r <= cy + rad; r++) for (let c = cx - rad; c <= cx + rad; c++) {
      const d = Math.hypot(c - cx, r - cy) / rad;
      if (d < 1 && rnd() < 0.5 * (1 - d * d)) set(c, r);
    }
  }
  // On a wide screen new cells start in the side margins, where the board shows best.
  function column() {
    const side = (W - 760) / 2;
    if (side < 120) return Math.floor(cols * rnd());
    const x = rnd() * side * 2;
    return Math.floor((x < side ? x : W - side * 2 + x) / CELL);
  }

  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CELL = W < 600 ? 13 : 16;
    cols = Math.ceil(W / CELL) + 1; rows = Math.ceil((H * 1.5) / CELL);
    const n = cols * rows;
    A = new Uint8Array(n); B = new Uint8Array(n); vis = new Float32Array(n); age = new Uint16Array(n);
    seed = 20261219;
    const patches = Math.max(3, Math.round((W * H) / 260000));
    for (let k = 0; k < patches; k++) soup(column(), Math.floor(rows * rnd()), 4 + Math.floor(rnd() * 4));
    for (let k = 0; k < patches; k++) stamp(PATTERNS[2 + (k % 2)], column(), Math.floor(rows * rnd()), Math.floor(rnd() * 4));
    for (let k = 0; k < 12; k++) step();        // skip the first busy generations
    for (let i = 0; i < n; i++) vis[i] = A[i];
    nextDrop = performance.now() + 4000;
  }

  function step() {
    for (let r = 0; r < rows; r++) {
      const r0 = r > 0 ? (r - 1) * cols : -1, r1 = r * cols, r2 = r < rows - 1 ? (r + 1) * cols : -1;
      for (let c = 0; c < cols; c++) {
        const cl = c > 0, cr = c < cols - 1;
        let n = 0;
        if (r0 >= 0) { n += A[r0 + c]; if (cl) n += A[r0 + c - 1]; if (cr) n += A[r0 + c + 1]; }
        if (cl) n += A[r1 + c - 1]; if (cr) n += A[r1 + c + 1];
        if (r2 >= 0) { n += A[r2 + c]; if (cl) n += A[r2 + c - 1]; if (cr) n += A[r2 + c + 1]; }
        const i = r1 + c, alive = A[i], next = n === 3 || (alive && n === 2) ? 1 : 0;
        B[i] = next; age[i] = next && alive ? Math.min(age[i] + 1, 999) : 0;
      }
    }
    const t = A; A = B; B = t;
  }

  const drift = () => (sy * 0.15) % (rows * CELL);

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const o = drift(), total = rows * CELL, size = CELL - 3, levels = 5;
    const ink = Array.from({ length: levels }, () => []), fresh = Array.from({ length: levels }, () => []);
    const first = Math.floor(o / CELL), shown = Math.ceil(H / CELL) + 1;
    for (let k = 0; k < shown; k++) {
      const r = (first + k) % rows, y = r * CELL - o + (r < first ? total : 0);
      if (y > H) break;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, v = vis[i];
        if (v < 0.04) continue;
        (A[i] && age[i] < 2 ? fresh : ink)[Math.min(levels - 1, Math.floor(v * levels))].push(c * CELL + 1, y + 1);
      }
    }
    const paint = (lists, rgb, max) => lists.forEach((pts, b) => {
      if (!pts.length) return;
      ctx.fillStyle = `rgba(${rgb},${(((b + 1) / levels) * max).toFixed(3)})`;
      ctx.beginPath(); for (let j = 0; j < pts.length; j += 2) ctx.rect(pts[j], pts[j + 1], size, size); ctx.fill();
    });
    paint(ink, INK, INK_A); paint(fresh, NEW, NEW_A);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(now - lastT, 64); lastT = now;
    sy += (target - sy) * Math.min(1, 0.09 * (dt / 16.7));
    let fading = false;
    if (running) {
      if (now - lastStep > STEP_MS) { step(); lastStep = now; }
      if (now > nextDrop) {
        stamp(PATTERNS[Math.floor(rnd() * PATTERNS.length)], column(), Math.floor(rows * (0.1 + 0.8 * rnd())), Math.floor(rnd() * 4));
        nextDrop = now + 6000 + rnd() * 4000;
      }
    }
    const kIn = 1 - Math.pow(0.72, dt / 16.7), kOut = 1 - Math.pow(0.9, dt / 16.7);
    for (let i = 0; i < A.length; i++) {
      const d = A[i] - vis[i];
      if (d > 0.01 || d < -0.01) { vis[i] += d * (d > 0 ? kIn : kOut); fading = true; } else vis[i] = A[i];
    }
    draw();
    if (!document.hidden && (running || fading || Math.abs(target - sy) > 0.5)) loop();
  }
  const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function start() {
    readColors(); build();
    if (reduce.matches) running = false;
    draw(); sync(); lastT = performance.now(); loop();
  }
  function sync() {
    if (!btn) return;
    btn.textContent = reduce.matches ? "Paused" : running ? "Pause" : "Play";
    btn.disabled = reduce.matches;
    btn.title = reduce.matches ? "Paused because your system asks for reduced motion" : (running ? "Pause" : "Play") + " the background animation";
  }

  start();
  addEventListener("resize", () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) { build(); draw(); loop(); } });
  addEventListener("scroll", () => { target = scrollY; if (reduce.matches) { sy = target; draw(); } else loop(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { lastT = performance.now(); loop(); } });
  reduce.addEventListener("change", () => { try { running = localStorage.getItem("lifePaused") !== "1"; } catch (e) { running = true; } start(); });
  if (fine) addEventListener("pointermove", (e) => {
    const now = performance.now();
    if (!running || now - lastStir < 60) return;
    lastStir = now;
    let y = (e.clientY + drift()) % (rows * CELL); if (y < 0) y += rows * CELL;
    const c = Math.floor(e.clientX / CELL), r = Math.floor(y / CELL);
    for (let k = 0; k < 3; k++) set(c + Math.round((rnd() - 0.5) * 3), r + Math.round((rnd() - 0.5) * 3));
  }, { passive: true });
  new MutationObserver(() => { readColors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (btn) btn.addEventListener("click", () => {
    running = !running;
    try { localStorage.setItem("lifePaused", running ? "0" : "1"); } catch (e) {}
    sync(); loop();
  });
})();
