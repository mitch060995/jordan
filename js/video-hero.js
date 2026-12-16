/* =========================================================
   Full-screen video header (homepage options, see video-options.html)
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
  // Full HD (about 11 MB) normally; the lighter 720p file (about 3.6 MB) on a slow connection.
  const conn = navigator.connection || {};
  const slowNet = /(^|-)2g|3g/.test(conn.effectiveType || "");
  const videoFile = "videos/hero-" + orient + (slowNet ? "" : "-hd") + ".mp4";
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
  // Fallback: if the HD file errors or hasn't really started after a few seconds,
  // switch to the lighter 720p file before giving up on video altogether.
  const lightFile = "videos/hero-" + orient + ".mp4";
  let usingLight = videoFile === lightFile;
  const toLight = () => {
    if (usingLight) return false;
    usingLight = true;
    video.src = lightFile;
    video.load();
    video.play().catch(failed);
    return true;
  };
  video.addEventListener("error", () => { if (!toLight()) failed(); });
  if (autoplay) {
    video.src = videoFile;
    video.muted = true;
    const p = video.play();
    // Low Power Mode etc. refuse autoplay outright (NotAllowedError): show the still. Anything else: try the light file.
    if (p && p.catch) p.catch((e) => { if (e && e.name === "NotAllowedError") failed(); else if (!toLight()) failed(); });
    setTimeout(() => { if (!usingLight && video.currentTime < 0.2 && !video.paused) toLight(); }, 3500);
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
      if (!video.src) video.src = videoFile;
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
