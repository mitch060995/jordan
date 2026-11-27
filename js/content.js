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

  // Photo URL, resized by Netlify's image CDN when live (falls back to the original file)
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:";
  function photo(src, width) {
    if (!src) return "";
    const clean = src.replace(/^\/+/, "");
    if (!S.imageCdn || local || /^https?:/.test(src)) return clean;
    return `/.netlify/images?url=${encodeURIComponent("/" + clean)}&w=${width}&q=75`;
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
  function renderServices(items) {
    const box = document.querySelector(".services");
    if (!box || !Array.isArray(items)) return;
    box.innerHTML = "";
    items.forEach((it, i) => {
      const card = el("article", "service reveal");
      if (i % 3) card.dataset.delay = i % 3;
      const art = el("div", "art");
      if (it.image) {
        const img = el("img");
        img.alt = "";
        img.loading = "lazy";
        setPhoto(img, it.image, 800);
        art.appendChild(img);
      } else {
        const c = el("canvas");
        c.dataset.pattern = it.pattern || "subway";
        c.dataset.seed = 3 + i * 7;
        c.setAttribute("aria-hidden", "true");
        art.appendChild(c);
      }
      const body = el("div", "body");
      body.append(el("h3", null, it.title || ""), el("p", null, it.text || ""));
      card.append(art, body);
      box.appendChild(card);
    });
  }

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
      fig.append(btn, cap);
      box.appendChild(fig);
    });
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
  function apply(settings, data) {
    if (settings) Object.assign(S, settings);
    if (!data) return;
    document.querySelectorAll("[data-c]").forEach((node) => {
      const v = get(data, node.dataset.c);
      if (typeof v === "string") node.textContent = v;
    });
    if (data.seo) {
      if (data.seo.title) document.title = `${S.name || ""} | ${data.seo.title}`;
      const meta = document.querySelector('meta[name="description"]');
      if (meta && data.seo.description) meta.content = data.seo.description;
    }
    if (page === "home") {
      renderServices(get(data, "services.items"));
      S.heroScenes = get(data, "hero.scenes");
    }
    if (page === "projects") renderProjects(data.items);
    if (page === "contact") renderJobTypes(data.jobTypes);
  }

  window.contentReady = Promise.all([getJSON("settings"), page ? getJSON(page) : null])
    .then(([settings, data]) => apply(settings, data))
    .catch((e) => console.warn("Content not loaded, showing built-in text.", e));
})();
