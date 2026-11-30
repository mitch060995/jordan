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
      // "See our work" link: opens Past projects filtered to this card's category (or all projects)
      const more = el("a", "service-link", "See our work");
      more.href = "projects.html" + (it.category ? "?type=" + encodeURIComponent(it.category) : "");
      more.setAttribute("aria-label", "See our " + (it.title || "") + " work");
      body.appendChild(more);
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
      fig.dataset.type = (it.category || "").trim().toLowerCase();
      fig.append(btn, cap);
      box.appendChild(fig);
    });
    renderFilters(box, items);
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
  function apply(settings, data) {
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
      renderServices(get(data, "services.items"));
      addSchema();
    }
    if (page === "projects") renderProjects(data.items);
    if (page === "contact") renderJobTypes(data.jobTypes);
  }

  window.contentReady = Promise.all([getJSON("settings"), page ? getJSON(page) : null])
    .then(([settings, data]) => apply(settings, data))
    .catch((e) => console.warn("Content not loaded, showing built-in text.", e));
})();
