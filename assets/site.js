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
