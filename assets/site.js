/* Light and dark mode. The page head has already set data-theme; this wires up the switch in the header.
   A choice made here is remembered. Without one, the page follows the visitor's system setting. */
(function () {
  const root = document.documentElement, btn = document.getElementById("themeBtn");
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const saved = () => { try { const t = localStorage.getItem("theme"); return t === "dark" || t === "light" ? t : null; } catch (e) { return null; } };
  function show(theme) {
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (!btn) return;
    const other = theme === "dark" ? "Light" : "Dark";
    btn.querySelector("span").textContent = other;
    btn.setAttribute("aria-label", "Switch to " + other.toLowerCase() + " mode");
    btn.hidden = false;
  }
  show(root.dataset.theme === "dark" ? "dark" : "light");
  if (btn) btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch (e) {}
    show(next);
  });
  mq.addEventListener("change", () => { if (!saved()) show(mq.matches ? "dark" : "light"); });
})();

/* Figures, project entries and experience rows fade up once as they are scrolled to,
   and charts draw themselves in. Anything already on screen at load is left alone. */
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    requestAnimationFrame(() => requestAnimationFrame(() => e.target.classList.remove("armed")));
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -7% 0px" });
  document.querySelectorAll("figure.fig, .proj, .cv > div, .side-photo figure").forEach((el) => el.classList.add("reveal"));
  document.querySelectorAll(".reveal, .chart").forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight * 0.92) { el.classList.add("armed"); io.observe(el); }
  });
})();
