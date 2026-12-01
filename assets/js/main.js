/* =============================================================================
   Emilie Baleste — portfolio interactions
   No framework, no build step. Everything degrades gracefully:
   email, phone, LinkedIn and the CV are plain links in the HTML and work without JS.
   ========================================================================== */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const params = new URLSearchParams(window.location.search);
  const captureMode = params.has("capture");

  /* sessionStorage can throw (private mode, sandboxed frames): never let it break the page. */
  const store = {
    get(key) { try { return window.sessionStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { window.sessionStorage.setItem(key, value); } catch { /* ignore */ } }
  };

  /* ── Intro veil ────────────────────────────────────────────────────────── */
  const intro = $("#intro");
  if (captureMode) document.documentElement.classList.add("capture");

  function dismissIntro() {
    if (!intro || intro.classList.contains("is-done")) return;
    intro.classList.add("is-done");
    document.body.classList.remove("intro-active");
    store.set("eb-intro-seen", "1");
    window.setTimeout(() => { intro.hidden = true; }, 700);
  }

  if (intro) {
    if (captureMode) {
      intro.remove();
      document.body.classList.remove("intro-active");
    } else if (reduceMotion || store.get("eb-intro-seen") === "1") {
      intro.hidden = true;
      intro.classList.add("is-done");
      document.body.classList.remove("intro-active");
    } else {
      window.setTimeout(dismissIntro, 1400);
      intro.addEventListener("click", dismissIntro);
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" || e.key === "Enter" || e.key === " ") dismissIntro();
      }, { once: true });
    }
  }

  if (captureMode && params.get("scroll")) {
    window.setTimeout(() => {
      const target = document.getElementById(params.get("scroll"));
      if (target) window.scrollTo({ top: Math.max(0, target.offsetTop - 76), behavior: "auto" });
    }, 120);
  }

  /* ── Header state + hero parallax ──────────────────────────────────────── */
  const header = $("#siteHeader");
  const scene = $(".scene");
  const sceneLayers = scene
    ? [[$(".scene__far", scene), 0.06], [$(".scene__mid", scene), 0.12], [$(".scene__near", scene), 0.2]]
    : [];
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 24);
    if (!reduceMotion && y < window.innerHeight * 1.2) {
      sceneLayers.forEach(([el, k]) => { if (el) el.style.transform = `translateY(${(y * k).toFixed(1)}px)`; });
    }
  }
  onScroll();
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });

  /* ── Mobile navigation ─────────────────────────────────────────────────── */
  const nav = $("#nav");
  const navToggle = $("#navToggle");

  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  if (nav && navToggle) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$("a", nav).forEach((link) => link.addEventListener("click", closeNav));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(); });
  }

  /* ── Active section in navigation ──────────────────────────────────────── */
  const sectionIds = ["reel", "craft", "about", "skills", "contact"];
  const navLinks = $$(".nav a");
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });
    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ── Embers (hero only: they rise from the horizon and stop when off-screen) */
  const canvas = $("#embers");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    const hero = canvas.closest(".hero");
    const COLORS = ["255, 200, 110", "240, 138, 48", "255, 227, 161"];
    let width = 0, height = 0, particles = [], raf = null, last = 0, visible = true;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(34, Math.max(14, Math.round(width / 46)));
      particles = Array.from({ length: count }, () => spawn(true));
    }

    function spawn(initial) {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: initial ? height * (0.35 + Math.random() * 0.65) : height + 10,
        r: 0.7 + depth * 1.8,
        speed: 0.16 + depth * 0.4,
        drift: (Math.random() - 0.5) * 0.28,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + depth * 0.6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]
      };
    }

    function draw(now) {
      const dt = Math.min(48, now - last || 16);
      last = now;
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        p.phase += 0.0014 * dt;
        p.y -= p.speed * (dt / 16);
        p.x += Math.sin(p.phase) * p.drift;
        if (p.y < height * 0.12) Object.assign(p, spawn(false));
        const flicker = 0.7 + Math.sin(p.phase * 2.3) * 0.3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha * flicker})`;
        ctx.fill();
      });
      raf = window.requestAnimationFrame(draw);
    }

    const start = () => { if (raf === null && visible && !document.hidden) { last = performance.now(); raf = window.requestAnimationFrame(draw); } };
    const stop = () => { if (raf !== null) { window.cancelAnimationFrame(raf); raf = null; } };

    resize();
    start();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    if (hero && "IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visible ? start() : stop(); }).observe(hero);
    }
  }

  /* ── Toast (styled as an in-game achievement) ──────────────────────────── */
  const toast = $("#toast");
  const toastMsg = $("#toastMsg");
  let toastTimer = null;

  function showToast(message) {
    if (!toast || !toastMsg) return;
    toastMsg.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
  }

  /* ── Quest objectives tick themselves ──────────────────────────────────── */
  const completeObjective = (key) => {
    const item = $(`[data-quest="${key}"]`);
    if (item) item.classList.add("is-done");
  };

  /* ── Reel player ───────────────────────────────────────────────────────── */
  const reelVideo = $("#reelVideo");
  const reelPlay = $("#reelPlay");
  const reelPlayer = $("#reelPlayer");
  const chapterButtons = $$(".chapter-list button");
  let reelUnavailable = false;

  const formatTime = (seconds) => {
    const total = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  };

  function seekToChapter(id) {
    const reel = $("#reel");
    if (reel) reel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    const button = chapterButtons.find((b) => b.dataset.chapter === id);
    if (!reelVideo || reelUnavailable || !button) return;
    const time = Number(button.dataset.time || 0);
    const go = () => {
      reelVideo.currentTime = Math.min(time, Math.max(0, (reelVideo.duration || time + 1) - 0.15));
      const play = reelVideo.play();
      if (play && typeof play.catch === "function") play.catch(() => {});
    };
    if (reelVideo.readyState >= 1) go();
    else { reelVideo.addEventListener("loadedmetadata", go, { once: true }); reelVideo.load(); }
  }

  if (reelVideo) {
    const markUnavailable = () => {
      reelUnavailable = true;
      const note = $("#reelUnavailable");
      if (note) note.hidden = false;
      if (reelPlay) reelPlay.style.display = "none";
      reelVideo.removeAttribute("controls");
    };

    const reelSource = reelVideo.querySelector("source");
    if (reelSource) reelSource.addEventListener("error", markUnavailable);
    reelVideo.addEventListener("error", markUnavailable);

    if (reelPlay) {
      reelPlay.addEventListener("click", () => {
        const play = reelVideo.play();
        if (play && typeof play.catch === "function") play.catch(() => {});
      });
    }

    reelVideo.addEventListener("play", () => {
      if (reelPlayer) reelPlayer.classList.add("is-playing", "has-started");
      completeObjective("watch");
    });
    reelVideo.addEventListener("pause", () => reelPlayer && reelPlayer.classList.remove("is-playing"));
    reelVideo.addEventListener("ended", () => reelPlayer && reelPlayer.classList.remove("is-playing"));

    chapterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (reelUnavailable) return;
        const time = Number(button.dataset.time || 0);
        if (Number.isFinite(reelVideo.duration)) {
          reelVideo.currentTime = Math.min(time, Math.max(0, reelVideo.duration - 0.15));
        }
        const play = reelVideo.play();
        if (play && typeof play.catch === "function") play.catch(() => {});
      });
    });

    reelVideo.addEventListener("timeupdate", () => {
      const t = reelVideo.currentTime;
      let active = 0;
      chapterButtons.forEach((button, index) => {
        if (Number(button.dataset.time || 0) <= t + 0.2) active = index;
      });
      chapterButtons.forEach((button, index) => button.classList.toggle("is-active", index === active));
    });

    /* If the integration script generated real chapter timings, use them. */
    fetch("assets/video/chapters.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.chapters)) return;
        chapterButtons.forEach((button) => {
          const chapter = data.chapters.find((entry) => entry.id === button.dataset.chapter);
          if (!chapter || typeof chapter.time !== "number") return;
          button.dataset.time = String(chapter.time);
          const timeLabel = $(".chapter-list__time", button);
          if (timeLabel) timeLabel.textContent = formatTime(chapter.time);
        });
      })
      .catch(() => {});
  }

  /* "Watch it in …" buttons on the craft section jump to the right chapter */
  $$("[data-seek]").forEach((button) => {
    button.addEventListener("click", () => seekToChapter(button.dataset.seek));
  });

  /* ── CV: read in a framed window, download from anywhere ───────────────── */
  const cvDialog = $("#cvDialog");
  const cvOpen = $("#cvOpen");
  const cvRead = $("#cvRead");
  const cvClose = $("#cvClose");

  function openCv() {
    if (!cvDialog || typeof cvDialog.showModal !== "function") return false;
    if (!cvDialog.open) cvDialog.showModal();
    const scroller = $(".cv-dialog__scroll", cvDialog);
    if (scroller) scroller.scrollTop = 0;
    completeObjective("cv");
    return true;
  }

  if (cvDialog) {
    /* Without <dialog> support the link simply opens the PDF in a new tab. */
    if (cvOpen) cvOpen.addEventListener("click", (event) => { if (openCv()) event.preventDefault(); });
    if (cvRead) cvRead.addEventListener("click", () => { if (!openCv()) window.open(cvOpen.href, "_blank", "noopener"); });
    if (cvClose) cvClose.addEventListener("click", () => cvDialog.close());
    /* A click on the dimmed backdrop (the dialog element itself) closes it. */
    cvDialog.addEventListener("click", (event) => { if (event.target === cvDialog) cvDialog.close(); });
  }
  $$("[data-cv]").forEach((link) => link.addEventListener("click", () => completeObjective("cv")));
  $$("#cvDownload").forEach((link) => link.addEventListener("click", () => completeObjective("cv")));

  /* ── Contact ───────────────────────────────────────────────────────────── */
  $$("[data-contact]").forEach((link) => link.addEventListener("click", () => completeObjective("contact")));

  /* The email address is a normal mailto link; JS only adds a "Copy" shortcut. */
  const copyButton = $("#copyEmail");
  const emailLink = $("#contactEmail");
  if (copyButton && emailLink) {
    const email = emailLink.getAttribute("href").replace(/^mailto:/i, "").split("?")[0];
    copyButton.hidden = false;
    copyButton.addEventListener("click", async () => {
      completeObjective("contact");
      try {
        await navigator.clipboard.writeText(email);
        showToast("Email address copied");
      } catch {
        const area = document.createElement("textarea");
        area.value = email;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try { document.execCommand("copy"); showToast("Email address copied"); }
        catch { showToast(email); }
        area.remove();
      }
    });
  }

  /* Optional extras from donnees/contact.js (ArtStation, online demo reel). Left empty = row stays hidden. */
  const extras = window.EMILIE_CONTACT || {};
  [["artstation", "#artstationLink", "#artstationRow"], ["reel", "#reelLink", "#reelRow"]].forEach(([key, linkSel, rowSel]) => {
    const link = $(linkSel);
    const row = $(rowSel);
    const value = extras[key];
    if (!link || !row || typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) return;
    link.href = value.trim();
    row.hidden = false;
  });

  /* ── Portrait quote reveal ─────────────────────────────────────────────── */
  const portrait = $("#portrait");
  if (portrait) {
    portrait.addEventListener("click", () => {
      const open = portrait.classList.toggle("is-revealed");
      portrait.setAttribute("aria-pressed", String(open));
    });
    portrait.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      portrait.classList.remove("is-revealed");
      portrait.setAttribute("aria-pressed", "false");
    });
    if (captureMode && params.get("portrait") === "open") {
      portrait.classList.add("is-revealed");
      portrait.setAttribute("aria-pressed", "true");
    }
  }

  if (captureMode && params.get("cv") === "open") window.setTimeout(openCv, 150);
})();
