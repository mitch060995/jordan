/* =========================================================
   Page content — loaded from /content/*.json (edited via /admin)
   The HTML keeps the same wording as a fallback, so the page still
   reads properly if the content files can't be loaded.
   ========================================================= */
(function () {
  const S = (window.SITE = window.SITE || {});
  const page = document.body.dataset.page; // "home" | "projects" | "contact"

  const getJSON = (name) =>
    fetch(`content/${name}.json`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

  const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

  // Photo URL, resized by Cloudflare when switched on in js/config.js (falls back to the original file)
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:";
  function photo(src, width) {
    if (!src) return "";
    const clean = src.replace(/^\/+/, "");
    if (S.imageCdn !== "cloudflare" || local || /^https?:/.test(src)) return clean;
    return `/cdn-cgi/image/width=${width},quality=75,format=auto/${clean}`;
  }
  function setPhoto(img, src, width) {
    img.src = photo(src, width);
    img.onerror = () => { img.onerror = null; img.src = src.replace(/^\/+/, ""); };
  }
  S.photo = photo;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- Repeating sections ---------- */
  function renderProjects(items) {
    const box = document.querySelector(".projects");
    if (!box || !Array.isArray(items)) return;
    box.innerHTML = "";
    if (!items.length) {
      box.appendChild(el("p", "lead", "New projects coming soon."));
      return;
    }
    items.forEach((it) => {
      if (!it.image) return;
      const fig = el("figure", "project reveal");
      const btn = el("button", "project-img");
      btn.type = "button";
      btn.dataset.full = photo(it.image, 1800);
      btn.dataset.original = it.image.replace(/^\/+/, "");
      btn.setAttribute("aria-label", "View larger photo: " + (it.title || "project"));
      const img = el("img");
      img.alt = it.alt || it.title || "";
      img.loading = "lazy";
      img.width = 700;
      img.height = 875;
      setPhoto(img, it.image, 800);
      btn.appendChild(img);
      const cap = el("figcaption");
      if (it.category) cap.appendChild(el("span", "tag", it.category));
      cap.appendChild(el("h3", null, it.title || ""));
      if (it.description) cap.appendChild(el("p", null, it.description));
      fig.dataset.type = (it.category || "").trim().toLowerCase();
      fig.append(btn, cap);
      box.appendChild(fig);
    });
    renderFilters(box, items);
  }

  // Homepage slideshow: one project at a time, caption below changes with the photo
  function renderSlideshow(items) {
    const show = document.querySelector(".slideshow");
    items = (Array.isArray(items) ? items : []).filter((it) => it.image);
    if (!show || !items.length) return;
    const track = show.querySelector(".slides");
    const cap = show.querySelector(".slide-caption");
    const dots = show.querySelector(".slide-dots");
    let count = show.querySelector(".slide-count");
    if (!count) { count = el("span", "slide-count"); dots.after(count); }
    track.innerHTML = "";
    dots.innerHTML = "";
    items.forEach((it, i) => {
      const fig = el("figure", "slide");
      fig.setAttribute("aria-roledescription", "slide");
      fig.setAttribute("aria-label", `${i + 1} of ${items.length}`);
      const frame = el("div", "slide-frame");
      const img = el("img");
      img.alt = it.alt || it.title || "";
      img.width = 1400;
      img.height = 1050;
      if (i > 1) img.loading = "lazy";
      img.className = "slide-photo";
      setPhoto(img, it.image, 1200);
      // Blurred copy of the same photo fills the frame behind it, so the real photo is never cropped
      const bg = el("img", "slide-bg");
      bg.alt = "";
      bg.setAttribute("aria-hidden", "true");
      if (i > 1) bg.loading = "lazy";
      setPhoto(bg, it.image, 1200);
      frame.append(bg, img);
      fig.appendChild(frame);
      track.appendChild(fig);
      const d = el("button");
      d.type = "button";
      d.setAttribute("aria-label", `Show project ${i + 1}: ${it.title || ""}`);
      d.addEventListener("click", () => { stop(); go(i); });
      dots.appendChild(d);
    });
    const single = items.length < 2;
    show.classList.toggle("single", single);

    let cur = -1;
    const setCaption = (i) => {
      if (i === cur) return;
      cur = i;
      const it = items[i];
      cap.innerHTML = "";
      if (it.category) cap.appendChild(el("span", "tag", it.category));
      cap.appendChild(el("h3", null, it.title || ""));
      if (it.description) cap.appendChild(el("p", null, it.description));
      [...dots.children].forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
      count.textContent = `${i + 1} / ${items.length}`;
    };
    const go = (i, smooth = true) => {
      const n = (i + items.length) % items.length;
      track.scrollTo({ left: n * track.clientWidth, behavior: smooth ? "smooth" : "auto" });
      setCaption(n);
    };
    // Swiping / scrolling the photos updates the caption
    let t;
    track.addEventListener("scroll", () => {
      clearTimeout(t);
      t = setTimeout(() => setCaption(Math.round(track.scrollLeft / track.clientWidth)), 60);
    }, { passive: true });
    show.querySelector(".prev").addEventListener("click", () => { stop(); go(cur - 1); });
    show.querySelector(".next").addEventListener("click", () => { stop(); go(cur + 1); });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); stop(); go(cur + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); stop(); go(cur - 1); }
    });
    ["pointerdown", "touchstart", "wheel"].forEach((ev) => track.addEventListener(ev, stop, { passive: true }));
    addEventListener("resize", () => go(cur, false));

    // Gentle auto-advance while on screen; stops for good once the visitor takes over
    let timer = null, stopped = single || matchMedia("(prefers-reduced-motion: reduce)").matches, paused = false, onScreen = false;
    function stop() { stopped = true; clearInterval(timer); timer = null; }
    const tick = () => { if (!paused && onScreen && !document.hidden) go(cur + 1); };
    if (!stopped) {
      timer = setInterval(tick, 6000);
      new IntersectionObserver((es) => (onScreen = es[0].isIntersecting), { threshold: 0.5 }).observe(track);
      show.addEventListener("mouseenter", () => (paused = true));
      show.addEventListener("mouseleave", () => (paused = false));
      show.addEventListener("focusin", () => (paused = true));
      show.addEventListener("focusout", () => (paused = false));
    }
    setCaption(0);
  }

  // Filter buttons above the projects (All / Outdoor / Bathroom …), driven by ?type= in the address
  function renderFilters(box, items) {
    const cats = [];
    items.forEach((it) => {
      const c = (it.category || "").trim();
      if (it.image && c && !cats.some((x) => x.toLowerCase() === c.toLowerCase())) cats.push(c);
    });
    document.querySelector(".filters")?.remove();
    if (cats.length < 2) return;
    const bar = el("div", "filters");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Show projects by type");
    box.before(bar);
    const figs = [...box.querySelectorAll(".project")];
    const select = (type, push) => {
      const t = (type || "").toLowerCase();
      const valid = !t || cats.some((c) => c.toLowerCase() === t);
      const want = valid ? t : "";
      figs.forEach((f) => { f.hidden = !!want && f.dataset.type !== want; });
      bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === want)));
      if (push) {
        const url = new URL(location.href);
        want ? url.searchParams.set("type", want) : url.searchParams.delete("type");
        history.replaceState(null, "", url);
      }
    };
    [["All", ""], ...cats.map((c) => [c, c.toLowerCase()])].forEach(([label, type]) => {
      const b = el("button", null, label);
      b.type = "button";
      b.dataset.type = type;
      b.addEventListener("click", () => select(type, true));
      bar.appendChild(b);
    });
    select(new URLSearchParams(location.search).get("type"), false);
  }

  // Short lists of plain lines (e.g. the trust points under the hero)
  function renderLines(box, list) {
    if (!box || !Array.isArray(list)) return;
    box.innerHTML = "";
    list.forEach((line) => box.appendChild(el("li", null, fill(line))));
  }

  // Numbered steps (How we work)
  function renderSteps(box, list) {
    if (!box || !Array.isArray(list) || !list.length) return;
    box.innerHTML = "";
    list.forEach((st, i) => {
      const li = el("li");
      const body = el("div");
      body.append(el("h3", null, st.title || ""), el("p", null, st.text || ""));
      li.append(el("span", "n", String(i + 1).padStart(2, "0")), body);
      box.appendChild(li);
    });
  }

  // {area}, {phone}, {name} in any text are replaced with the business details
  const fill = (t) => String(t).replace(/\{(area|phone|name|email)\}/g, (_, k) => S[k] || "");

  // Structured data so Google understands the business (kept in sync with Business details)
  function addSchema() {
    if (!S.name || document.getElementById("ld-business")) return;
    const base = location.origin + location.pathname.replace(/[^/]*$/, "");
    const data = {
      "@context": "https://schema.org",
      "@type": ["HomeAndConstructionBusiness", "LocalBusiness"],
      name: S.name,
      url: base,
      telephone: S.phone,
      email: S.email,
      image: base + "images/projects/crazy-pave-1400.jpg",
      logo: base + "images/icons/icon-512.png",
      areaServed: S.area,
      priceRange: "$$",
      makesOffer: ["Bathroom tiling", "Pool tiling", "Outdoor & crazy pave", "Floor tiling", "Kitchen & laundry splashbacks", "Tile repairs & regrouting"]
        .map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n } })),
    };
    if (S.abn) data.identifier = { "@type": "PropertyValue", name: "ABN", value: S.abn };
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.id = "ld-business";
    tag.textContent = JSON.stringify(data);
    document.head.appendChild(tag);
  }

  function renderJobTypes(list) {
    const box = document.querySelector(".chips");
    if (!box || !Array.isArray(list) || !list.length) return;
    box.innerHTML = "";
    list.forEach((name) => {
      const label = el("label");
      const input = el("input");
      input.type = "checkbox";
      input.name = "job";
      input.value = name;
      label.append(input, el("span", null, name));
      box.appendChild(label);
    });
  }

  /* ---------- Fill the page ---------- */
  function apply(settings, data, projects) {
    if (settings) Object.assign(S, settings);
    if (!data) { if (page === "home") addSchema(); return; }
    document.querySelectorAll("[data-c]").forEach((node) => {
      const v = get(data, node.dataset.c);
      if (typeof v === "string") node.textContent = fill(v);
    });
    document.querySelectorAll("img[data-img]").forEach((img) => {
      const src = get(data, img.dataset.img);
      if (typeof src === "string" && src) {
        img.removeAttribute("srcset");
        setPhoto(img, src, 1000);
      }
      const alt = img.dataset.alt && get(data, img.dataset.alt);
      if (typeof alt === "string") img.alt = alt;
    });
    document.querySelectorAll("[data-list]").forEach((box) => {
      const list = get(data, box.dataset.list);
      if (box.classList.contains("steps")) renderSteps(box, list);
      else renderLines(box, list);
    });
    if (data.seo) {
      if (data.seo.title) document.title = `${S.name || ""} | ${data.seo.title}`;
      const meta = document.querySelector('meta[name="description"]');
      if (meta && data.seo.description) meta.content = data.seo.description;
    }
    if (page === "home") {
      if (projects) renderSlideshow(projects.items);
      addSchema();
    }
    if (page === "projects") renderProjects(data.items);
    if (page === "contact") renderJobTypes(data.jobTypes);
  }

  window.contentReady = Promise.all([getJSON("settings"), page ? getJSON(page) : null, page === "home" ? getJSON("projects") : null])
    .then(([settings, data, projects]) => apply(settings, data, projects))
    .catch((e) => console.warn("Content not loaded, showing built-in text.", e));
})();
