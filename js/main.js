/* =========================================================
   Shared site behaviour
   ========================================================= */
(window.contentReady || Promise.resolve()).then(function () {
  const S = window.SITE || {};

  /* ---------- Fill in business details from config.js ---------- */
  const telHref = "tel:" + (S.phone || "").replace(/[^\d+]/g, "");
  document.querySelectorAll("[data-site]").forEach((el) => {
    const key = el.dataset.site;
    if (S[key]) el.textContent = S[key];
  });
  document.querySelectorAll("[data-tel]").forEach((a) => (a.href = telHref));
  document.querySelectorAll("[data-mail]").forEach((a) => (a.href = "mailto:" + S.email));
  document.querySelectorAll("[data-abn]").forEach((el) => {
    if (S.abn) el.textContent = "ABN " + S.abn; else el.remove();
  });
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Nav ---------- */
  const nav = document.querySelector(".nav");
  const onScrollNav = () => nav && nav.classList.toggle("scrolled", window.scrollY > 30);
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });
  const toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open);
    });
    nav.querySelectorAll(".nav-links a").forEach((a) =>
      a.addEventListener("click", () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", false); })
    );
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Pattern canvases (lazy) ---------- */
  const drawn = new WeakSet();
  const drawCanvas = (c) => {
    if (!window.TilePatterns || drawn.has(c)) return;
    drawn.add(c);
    c.dataset.w = c.clientWidth;
    TilePatterns.draw(c, c.dataset.pattern, { seed: +c.dataset.seed || 11, scale: +c.dataset.scale || 1 });
  };
  const cio = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { drawCanvas(e.target); cio.unobserve(e.target); } }),
    { rootMargin: "300px" }
  );
  document.querySelectorAll("canvas[data-pattern]").forEach((c) => cio.observe(c));
  let rT;
  window.addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => document.querySelectorAll("canvas[data-pattern]").forEach((c) => {
      if (drawn.has(c) && +c.dataset.w !== c.clientWidth) { drawn.delete(c); drawCanvas(c); }
    }), 250);
  });

  /* ---------- Project photo lightbox ---------- */
  const box = document.querySelector(".lightbox");
  if (box && box.showModal) {
    const img = box.querySelector("img");
    document.querySelectorAll("[data-full]").forEach((btn) =>
      btn.addEventListener("click", () => {
        img.onerror = () => { img.onerror = null; img.src = btn.dataset.original || btn.dataset.full; };
        img.src = btn.dataset.full;
        img.alt = btn.querySelector("img").alt;
        box.showModal();
      })
    );
    box.querySelector(".lightbox-close").addEventListener("click", () => box.close());
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  }

  /* ---------- "How we work" demo: only animate while it's on screen ---------- */
  const demo = document.querySelector(".demo");
  if (demo) {
    new IntersectionObserver((es) => es.forEach((e) => demo.classList.toggle("playing", e.isIntersecting)),
      { threshold: 0.2 }).observe(demo);
  }

  /* ---------- Phones: show the Call / Quote bar once the hero buttons are off screen ---------- */
  const bar = document.querySelector(".mobile-bar");
  const heroCta = document.querySelector(".hero-cta");
  const vhero = document.querySelector(".vhero");
  if (bar && vhero) {
    // Video header: show the bar once most of the video (and its buttons) has scrolled away
    new IntersectionObserver((es) => es.forEach((e) =>
      bar.classList.toggle("show", e.intersectionRatio < 0.3 && e.boundingClientRect.top < 0)
    ), { threshold: [0, 0.3, 1] }).observe(vhero);
  } else if (bar && heroCta) {
    new IntersectionObserver((es) => es.forEach((e) =>
      bar.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < 0)
    )).observe(heroCta);
  } else if (bar) bar.classList.add("show");
});
