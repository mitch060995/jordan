/* =========================================================
   Full-screen video header on the homepage
   data-video: "portrait" | "landscape" | "auto" (landscape on wide screens, portrait on phones)
   data-lock:  "1" = page can't scroll until the video has played through (Skip always available)
               "0" = video loops quietly behind the header, scroll whenever you like
   ========================================================= */
(function () {
  const hero = document.querySelector(".vhero");
  if (!hero) return;

  const video = hero.querySelector(".vhero-video");
  const backdrop = hero.querySelector(".vhero-backdrop");
  const progress = hero.querySelector(".vhero-progress");
  const skip = hero.querySelector(".vhero-skip");
  const skipTime = hero.querySelector(".vhero-time");
  const pause = hero.querySelector(".vhero-pause");
  const copy = hero.querySelector(".vhero-copy");
  const root = document.documentElement;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const isWide = () => innerWidth / innerHeight > 1;

  let orient = hero.dataset.video;
  if (orient === "auto") orient = isWide() ? "landscape" : "portrait";
  const poster = "videos/hero-" + orient + ".jpg";
  /* Files, best first: AV1 (sharpest for its size) where the device plays it smoothly, then the
     high-quality MP4 every browser plays, then a lighter 720p MP4 (about 3.6 MB). A slow
     connection goes straight to the light file. Any file that errors or stalls falls to the next. */
  const conn = navigator.connection || {};
  const slowNet = /(^|-)2g|3g/.test(conn.effectiveType || "");
  const base = "videos/hero-" + orient;
  const files = slowNet ? [base + ".mp4"] : [base + "-hd.mp4", base + ".mp4"];
  const tall = orient === "portrait";
  const av1Check = slowNet || !navigator.mediaCapabilities ? Promise.resolve(false) :
    navigator.mediaCapabilities.decodingInfo({ type: "file", video: {
      contentType: 'video/mp4; codecs="av01.0.' + (tall ? "12" : "08") + 'M.08"',
      width: tall ? 1440 : 1920, height: tall ? 2560 : 1080, bitrate: 8000000, framerate: 30 } })
      // Phones need hardware AV1 (smooth and easy on the battery); computers just need it smooth.
      .then((r) => r.supported && r.smooth && (r.powerEfficient || isWide()))
      .catch(() => false);
  video.poster = poster;
  backdrop.style.backgroundImage = "url('" + poster + "')";

  /* A portrait video on a wide screen shows as a tall card beside the headline
     (cropping it to fill a wide screen would zoom it 3x and blur it). */
  const updateFit = () => hero.classList.toggle("fit", orient === "portrait" && innerWidth >= 760 && innerHeight >= 560 && innerWidth / innerHeight > 0.95);
  updateFit();
  addEventListener("resize", updateFit, { passive: true });

  // Only lock when it's safe: not for reduced motion / data saver, not when arriving at a #section link.
  // Also only once per visit (not again on reload / Back), and only if the whole header fits on screen
  // (e.g. not on a phone turned sideways, where Skip would be off screen).
  const seenKey = "vhero-seen:" + location.pathname;
  let seen = false; try { seen = !!sessionStorage.getItem(seenKey); } catch (e) {}
  let locked = hero.dataset.lock === "1" && !reduceMotion && !saveData && !location.hash && !seen
    && hero.offsetHeight <= innerHeight + 1;
  const autoplay = !reduceMotion && !saveData;
  const loops = hero.dataset.lock !== "1";

  /* ---------- Copy entrance ---------- */
  let copyShown = false;
  const showCopy = () => { if (!copyShown) { copyShown = true; hero.classList.add("show-copy"); } };
  setTimeout(showCopy, autoplay ? 2600 : 0); // never leave the headline hidden

  /* ---------- Scroll lock ---------- */
  const blockKeys = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "End", "Home", " ", "Spacebar"];
  const stopScroll = (e) => { if (locked) e.preventDefault(); };
  const stopKeys = (e) => {
    if (!locked || !blockKeys.includes(e.key)) return;
    if (e.target.closest("input, textarea, select, button, a")) return; // let buttons/links work
    e.preventDefault();
  };
  let watchdog, hardCap;
  const unlock = () => {
    if (!locked && hero.classList.contains("done")) return;
    locked = false;
    root.classList.remove("vlocked");
    removeEventListener("wheel", stopScroll);
    removeEventListener("touchmove", stopScroll);
    removeEventListener("keydown", stopKeys);
    clearInterval(watchdog); clearTimeout(hardCap);
    hero.classList.add("done");
    progress.style.transform = "scaleX(1)";
    if (skip) skip.hidden = true;
    try { sessionStorage.setItem(seenKey, "1"); } catch (e) {}
    showCopy();
  };
  if (locked) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    scrollTo(0, 0);
    root.classList.add("vlocked");
    addEventListener("wheel", stopScroll, { passive: false });
    addEventListener("touchmove", stopScroll, { passive: false });
    addEventListener("keydown", stopKeys);
    // Tabbing past the header (to the projects etc.) ends the intro instead of scrolling a locked page.
    document.addEventListener("focusin", (e) => {
      if (locked && !hero.contains(e.target) && !e.target.closest(".nav")) { unlock(); e.target.scrollIntoView({ block: "center" }); }
    });
    // Slow connection: if the video has to stop and buffer, don't keep people waiting.
    let started = false;
    video.addEventListener("playing", () => {
      if (started) return; started = true;
      clearTimeout(hardCap);
      hardCap = setTimeout(unlock, ((video.duration || 27) + 3) * 1000);
    });
    let stallTimer, stalls = 0;
    video.addEventListener("waiting", () => {
      if (started && locked && video.currentTime > 0.5 && ++stalls >= 2) return unlock(); // keeps stopping: slow connection
      if (started && locked) { clearTimeout(stallTimer); stallTimer = setTimeout(() => { if (locked && video.readyState < 3) unlock(); }, 2500); }
    });
    video.addEventListener("playing", () => clearTimeout(stallTimer));
    // Menu links (e.g. "Our work") end the intro and go where they point.
    document.querySelectorAll('.nav a[href^="#"], .vhero-down').forEach((a) => a.addEventListener("click", unlock));
    // Safety nets: never trap someone if the video stalls, can't play, or the tab was hidden.
    let last = -1, still = 0;
    watchdog = setInterval(() => {
      if (document.hidden) return;
      still = video.currentTime === last ? still + 1 : 0;
      last = video.currentTime;
      if (still >= 5) unlock();
    }, 1000);
    hardCap = setTimeout(unlock, 12000); // replaced by duration + 3s once it starts playing
  } else if (hero.dataset.lock === "1") {
    hero.classList.add("done");
    if (skip) skip.hidden = true;
  }

  if (skip) skip.addEventListener("click", () => {
    unlock();
    const next = hero.nextElementSibling;
    if (next) next.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ---------- Playback ---------- */
  const fmt = (s) => Math.max(0, Math.ceil(s)) + "s";
  const tick = () => {
    if (video.duration) {
      if (locked) {
        progress.style.transform = "scaleX(" + Math.min(1, video.currentTime / video.duration) + ")";
        if (skipTime) skipTime.textContent = fmt(video.duration - video.currentTime);
      }
    }
    if (!video.paused && !video.ended) requestAnimationFrame(tick);
  };
  video.addEventListener("playing", () => {
    hero.classList.add("ready");
    setTimeout(showCopy, 500);
    requestAnimationFrame(tick);
  });
  // Looping by hand: some Safari versions stop instead of honouring video.loop.
  video.addEventListener("ended", () => {
    if (loops) { video.currentTime = 0; video.play().catch(() => {}); } else unlock();
  });
  const failed = () => { hero.classList.add("no-video"); unlock(); };
  // Fallback: if a file errors or hasn't really started after a few seconds, move to the
  // next one in the list before giving up on video altogether.
  let pick = 0;
  const watch = () => {
    const at = pick;
    setTimeout(() => { if (video.currentTime < 0.2 && !video.paused) next(at); }, 3500);
  };
  // A failing file can report twice (error event and play() rejection): only step down once per file.
  const next = (from = pick) => {
    if (from !== pick) return true;
    if (pick >= files.length - 1) return false;
    pick++;
    video.src = files[pick];
    video.load();
    const at = pick;
    video.play().catch((e) => { if (e && e.name === "AbortError") return; if (!next(at)) failed(); });
    if (pick < files.length - 1) watch();
    return true;
  };
  video.addEventListener("error", () => { if (video.getAttribute("src") && !next()) failed(); });
  if (autoplay) {
    video.muted = true;
    av1Check.then((av1) => {
      if (av1) files.unshift(base + "-av1.mp4");
      video.src = files[0];
      const p = video.play();
      // Low Power Mode etc. refuse autoplay outright (NotAllowedError): show the still. Anything else: try the next file.
      if (p && p.catch) p.catch((e) => { if (e && e.name === "NotAllowedError") failed(); else if (!next(0)) failed(); });
      if (files.length > 1) watch();
    });
  } else {
    hero.classList.add("no-video");
    showCopy();
  }

  /* ---------- Free-scroll pages: pause button, pause when off screen ---------- */
  if (pause && loops) {
    let userPaused = !autoplay;
    const label = () => {
      const paused = userPaused || video.paused;
      pause.setAttribute("aria-label", paused ? "Play video" : "Pause video");
      pause.innerHTML = paused
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
    };
    pause.addEventListener("click", () => {
      if (!video.getAttribute("src")) video.src = files[pick];
      userPaused = !userPaused;
      if (userPaused) video.pause(); else video.play().catch(() => {});
      label();
    });
    video.addEventListener("play", label);
    video.addEventListener("pause", label);
    label();
    let onScreen = true;
    new IntersectionObserver((es) => es.forEach((e) => {
      onScreen = e.isIntersecting;
      if (userPaused || !video.src) return;
      if (onScreen) video.play().catch(() => {}); else video.pause();
    }), { threshold: 0.05 }).observe(hero);
    // If the browser pauses it on its own (not the visitor, not scrolled away), carry on.
    video.addEventListener("pause", () => {
      if (!userPaused && onScreen && !document.hidden && video.src) setTimeout(() => video.play().catch(() => {}), 250);
    });
  }

  /* ---------- White nav over the video; copy eases away as you scroll ---------- */
  const fade = [copy, hero.querySelector(".vhero-ctrl"), hero.querySelector(".vhero-down")].filter(Boolean);
  const onScroll = () => {
    const r = hero.getBoundingClientRect();
    document.body.classList.toggle("over-video", r.bottom > 72);
    if (!reduceMotion && r.bottom > 0 && copyShown) {
      const p = Math.min(1, Math.max(0, -r.top / r.height));
      const o = p ? String(1 - Math.min(1, p * 2.2)) : "";
      fade.forEach((el) => { el.style.opacity = o; el.style.transition = p ? "none" : ""; el.style.pointerEvents = p > 0.3 ? "none" : ""; });
      copy.style.transform = p ? "translateY(" + p * 60 + "px)" : ""; // lags behind the page, never into the menu
    }
  };
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
})();
