/* =========================================================================
   DEADSHIFT — main.js
   Page chrome, motion, galleries, feed and microinteractions.
   ========================================================================= */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var docEl = document.documentElement;
  var header = document.getElementById("site-header");
  var progress = document.getElementById("scroll-progress");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a"));

  docEl.classList.add("reveal-ready");

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  /* ------------------------------------------------------------- scroll UI */
  var scrollQueued = false;

  function updateScrollUi() {
    scrollQueued = false;
    var y = window.scrollY || window.pageYOffset;
    var max = docEl.scrollHeight - window.innerHeight;
    if (progress) {
      progress.style.transform = "scaleX(" + (max > 0 ? clamp(y / max, 0, 1) : 0) + ")";
    }
    if (header) header.classList.toggle("is-scrolled", y > 28);
    updateActiveNav(y);
  }

  function queueScrollUi() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateScrollUi);
  }

  var navSections = ["brief", "chapters", "arsenal", "field-test", "archive", "download"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function updateActiveNav(y) {
    if (!navLinks.length) return;
    var current = "";
    var mark = y + window.innerHeight * 0.38;
    for (var i = 0; i < navSections.length; i++) {
      if (navSections[i].offsetTop <= mark) current = navSections[i].id;
    }
    if (window.innerHeight + y >= docEl.scrollHeight - 40) current = "download";
    navLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + current);
    });
  }

  window.addEventListener("scroll", queueScrollUi, { passive: true });
  window.addEventListener("resize", queueScrollUi);
  updateScrollUi();

  /* --------------------------------------------------------------- mobile */
  var menu = document.getElementById("mobile-menu");
  var menuToggle = document.getElementById("menu-toggle");
  var menuClose = document.getElementById("menu-close");
  var lastMenuFocus = null;

  function setMenu(open) {
    if (!menu || !menuToggle) return;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("no-scroll", open);
    if (open) {
      lastMenuFocus = document.activeElement;
      window.setTimeout(function () {
        if (menuClose) menuClose.focus();
      }, 120);
    } else if (lastMenuFocus && lastMenuFocus.focus) {
      lastMenuFocus.focus();
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      setMenu(!menu.classList.contains("is-open"));
    });
  }
  if (menuClose) {
    menuClose.addEventListener("click", function () { setMenu(false); });
  }
  if (menu) {
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menu && menu.classList.contains("is-open")) {
      setMenu(false);
    }
    if (event.key === "Tab" && menu && menu.classList.contains("is-open")) {
      var focusables = menu.querySelectorAll("a[href], button:not([disabled])");
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 1080 && menu && menu.classList.contains("is-open")) setMenu(false);
  });

  /* --------------------------------------------------------------- reveal */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

  document.querySelectorAll(".arsenal__grid, .pillars, .archive__grid").forEach(function (group) {
    group.querySelectorAll("[data-reveal]").forEach(function (el, index) {
      el.style.setProperty("--reveal-delay", (index * 0.06).toFixed(2) + "s");
    });
  });

  function animateCount(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target)) return;
    if (reduceMotion) {
      el.textContent = String(target);
      return;
    }
    var start = performance.now();
    var duration = 1250;
    function tick(now) {
      var t = clamp((now - start) / duration, 0, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        entry.target.querySelectorAll("[data-count]").forEach(animateCount);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
      el.querySelectorAll("[data-count]").forEach(animateCount);
    });
  }

  /* ------------------------------------------------------------- scramble */
  var scrambleItems = Array.prototype.slice.call(document.querySelectorAll(".scramble"));

  function scramble(el) {
    if (el.dataset.scrambled) return;
    el.dataset.scrambled = "1";
    var finalText = el.getAttribute("data-text") || el.textContent;
    if (reduceMotion) {
      el.textContent = finalText;
      return;
    }
    var glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+—";
    var start = performance.now();
    var duration = 620;
    function step(now) {
      var t = clamp((now - start) / duration, 0, 1);
      var stable = Math.floor(finalText.length * t);
      var out = finalText.slice(0, stable);
      for (var i = stable; i < finalText.length; i++) {
        out += finalText[i] === " " ? " " : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.textContent = out;
      if (t < 1) window.requestAnimationFrame(step);
      else el.textContent = finalText;
    }
    window.requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window && !reduceMotion) {
    var scrambleObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        scramble(entry.target);
        scrambleObserver.unobserve(entry.target);
      });
    }, { threshold: 0.7 });
    scrambleItems.forEach(function (el) { scrambleObserver.observe(el); });
  } else {
    scrambleItems.forEach(function (el) {
      el.textContent = el.getAttribute("data-text") || el.textContent;
    });
  }

  /* ---------------------------------------------------------- hero parallax */
  var hero = document.querySelector(".hero");
  var skyline = hero ? hero.querySelector(".hero__skyline") : null;
  var moon = hero ? hero.querySelector(".hero__moon") : null;
  var spot = hero ? hero.querySelector(".hero__spot") : null;
  var parallaxQueued = false;
  var mouseX = 0;
  var mouseY = 0;

  function applyParallax() {
    parallaxQueued = false;
    if (skyline) {
      skyline.style.transform = "translateX(calc(-50% + " + (mouseX * 8).toFixed(2) + "px)) translateY(" + (mouseY * 4).toFixed(2) + "px)";
    }
    if (moon) moon.style.transform = "translate(" + (mouseX * 12).toFixed(2) + "px, " + (mouseY * 8).toFixed(2) + "px)";
    if (spot) spot.style.transform = "translate(" + (mouseX * -16).toFixed(2) + "px, " + (mouseY * -6).toFixed(2) + "px)";
  }

  if (hero && finePointer && !reduceMotion) {
    hero.addEventListener("pointermove", function (event) {
      var rect = hero.getBoundingClientRect();
      mouseX = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5) * 2;
      mouseY = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5) * 2;
      if (!parallaxQueued) {
        parallaxQueued = true;
        window.requestAnimationFrame(applyParallax);
      }
    }, { passive: true });
    hero.addEventListener("pointerleave", function () {
      mouseX = 0;
      mouseY = 0;
      if (!parallaxQueued) {
        parallaxQueued = true;
        window.requestAnimationFrame(applyParallax);
      }
    });
  }

  /* ------------------------------------------------------------------ rain */
  var rainCanvas = document.getElementById("hero-rain");
  var rainCtx = rainCanvas ? rainCanvas.getContext("2d") : null;
  var rainDrops = [];
  var rainWidth = 0;
  var rainHeight = 0;
  var rainRunning = false;
  var rainFrameId = 0;
  var rainLast = 0;

  function sizeRain() {
    if (!rainCanvas || !rainCtx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    rainWidth = rainCanvas.clientWidth;
    rainHeight = rainCanvas.clientHeight;
    rainCanvas.width = Math.max(1, Math.round(rainWidth * dpr));
    rainCanvas.height = Math.max(1, Math.round(rainHeight * dpr));
    rainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.round(rainWidth / 11);
    rainDrops = [];
    for (var i = 0; i < count; i++) {
      rainDrops.push({
        x: Math.random() * rainWidth,
        y: Math.random() * rainHeight,
        len: 6 + Math.random() * 15,
        speed: 180 + Math.random() * 240,
        alpha: 0.08 + Math.random() * 0.26
      });
    }
  }

  function drawRain(now) {
    if (!rainRunning || !rainCtx) return;
    var delta = rainLast ? Math.min((now - rainLast) / 1000, 0.05) : 0.016;
    rainLast = now;
    rainCtx.clearRect(0, 0, rainWidth, rainHeight);
    rainCtx.lineWidth = 1;
    for (var i = 0; i < rainDrops.length; i++) {
      var drop = rainDrops[i];
      drop.y += drop.speed * delta;
      drop.x += drop.speed * 0.13 * delta;
      if (drop.y > rainHeight + 24) {
        drop.y = -24;
        drop.x = Math.random() * rainWidth;
      }
      if (drop.x > rainWidth + 24) drop.x = -24;
      rainCtx.strokeStyle = "rgba(168, 188, 198, " + drop.alpha + ")";
      rainCtx.beginPath();
      rainCtx.moveTo(drop.x, drop.y);
      rainCtx.lineTo(drop.x - 2.2, drop.y + drop.len);
      rainCtx.stroke();
    }
    rainFrameId = window.requestAnimationFrame(drawRain);
  }

  function startRain() {
    if (!rainCtx || reduceMotion || rainRunning) return;
    rainRunning = true;
    rainLast = 0;
    rainFrameId = window.requestAnimationFrame(drawRain);
  }

  function stopRain() {
    rainRunning = false;
    window.cancelAnimationFrame(rainFrameId);
  }

  if (rainCanvas && rainCtx) {
    sizeRain();
    if (!reduceMotion) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) startRain();
          else stopRain();
        }, { threshold: 0.02 }).observe(rainCanvas);
      } else {
        startRain();
      }
    }
    window.addEventListener("resize", sizeRain);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopRain();
    else if (rainCanvas && rainCanvas.getBoundingClientRect().bottom > 0) startRain();
  });

  /* ------------------------------------------------------------------ feed */
  var feedData = [
    { cam: "CAM 01", caption: "NIGHT 01 / QUARANTINE ZONE", time: "00:00:17" },
    { cam: "CAM 02", caption: "OUTPOST 17 / EAST FENCE", time: "00:14:02" },
    { cam: "CAM 03", caption: "THE WARDEN / CONTACT", time: "00:39:48" }
  ];
  var feedTabs = Array.prototype.slice.call(document.querySelectorAll(".feed__tab"));
  var feedShots = Array.prototype.slice.call(document.querySelectorAll(".feed__shot"));
  var feedCam = document.getElementById("feed-cam");
  var feedCaption = document.getElementById("feed-caption");
  var feedTime = document.getElementById("feed-time");
  var feedStage = document.getElementById("feed-stage");
  var activeFeed = 0;
  var feedTimer = 0;
  var feedPaused = false;

  function setFeed(index) {
    if (!feedTabs.length) return;
    activeFeed = (index + feedTabs.length) % feedTabs.length;
    feedTabs.forEach(function (tab, i) {
      var active = i === activeFeed;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    feedShots.forEach(function (shot, i) {
      shot.classList.toggle("is-active", i === activeFeed);
    });
    var data = feedData[activeFeed];
    if (feedCam) feedCam.textContent = data.cam;
    if (feedCaption) feedCaption.textContent = data.caption;
    if (feedTime) feedTime.textContent = data.time;
  }

  function scheduleFeed() {
    window.clearTimeout(feedTimer);
    if (feedPaused || reduceMotion) return;
    feedTimer = window.setTimeout(function () {
      setFeed(activeFeed + 1);
      scheduleFeed();
    }, 6200);
  }

  feedTabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      setFeed(index);
      scheduleFeed();
    });
  });
  if (feedTabs.length) {
    var tablist = feedTabs[0].parentElement;
    tablist.addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = activeFeed + 1;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = activeFeed - 1;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = feedTabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      setFeed(next);
      feedTabs[activeFeed].focus();
      scheduleFeed();
    });
    tablist.addEventListener("focusin", function () {
      feedPaused = true;
      window.clearTimeout(feedTimer);
    });
    tablist.addEventListener("focusout", function (event) {
      if (tablist.contains(event.relatedTarget)) return;
      feedPaused = false;
      scheduleFeed();
    });
    if (feedStage) {
      feedStage.addEventListener("click", function () {
        setFeed(activeFeed + 1);
        scheduleFeed();
      });
      feedStage.addEventListener("pointerenter", function () {
        feedPaused = true;
        window.clearTimeout(feedTimer);
      });
      feedStage.addEventListener("pointerleave", function () {
        feedPaused = false;
        scheduleFeed();
      });
    }
    scheduleFeed();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) window.clearTimeout(feedTimer);
    else scheduleFeed();
  });

  /* -------------------------------------------------------------- cursor */
  var cursor = document.getElementById("cursor");
  if (cursor && finePointer && !reduceMotion) {
    var cursorDot = cursor.querySelector(".cursor__dot");
    var cursorRing = cursor.querySelector(".cursor__ring");
    var cursorX = window.innerWidth / 2;
    var cursorY = window.innerHeight / 2;
    var ringX = cursorX;
    var ringY = cursorY;
    var cursorFrame = 0;

    function renderCursor() {
      ringX += (cursorX - ringX) * 0.18;
      ringY += (cursorY - ringY) * 0.18;
      if (cursorRing) {
        cursorRing.style.transform = "translate(" + ringX.toFixed(2) + "px," + ringY.toFixed(2) + "px) translate(-50%, -50%) rotate(45deg)";
      }
      cursorFrame = window.requestAnimationFrame(renderCursor);
    }

    document.addEventListener("pointermove", function (event) {
      cursorX = event.clientX;
      cursorY = event.clientY;
      if (cursorDot) {
        cursorDot.style.transform = "translate(" + cursorX + "px," + cursorY + "px) translate(-50%, -50%)";
      }
      if (!cursor.classList.contains("is-on")) {
        cursor.classList.add("is-on");
        document.body.classList.add("has-cursor");
        if (!cursorFrame) cursorFrame = window.requestAnimationFrame(renderCursor);
      }
    }, { passive: true });

    document.addEventListener("pointerover", function (event) {
      var target = event.target.closest ? event.target.closest("a, button, .feed__stage, .archive__item, .chapter") : null;
      cursor.classList.toggle("is-active", Boolean(target));
    });
    document.addEventListener("pointerdown", function () { cursor.classList.add("is-down"); });
    document.addEventListener("pointerup", function () { cursor.classList.remove("is-down"); });
    document.addEventListener("mouseleave", function () {
      cursor.classList.remove("is-on");
      document.body.classList.remove("has-cursor");
      window.cancelAnimationFrame(cursorFrame);
      cursorFrame = 0;
    });
    document.addEventListener("mouseenter", function () {
      cursor.classList.add("is-on");
      document.body.classList.add("has-cursor");
      if (!cursorFrame) cursorFrame = window.requestAnimationFrame(renderCursor);
    });
  }

  /* ------------------------------------------------------------- magnetism */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = "translate(" + (x * 7).toFixed(2) + "px," + (y * 5 - 1).toFixed(2) + "px)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });

    var tiltFrame = document.querySelector("[data-tilt]");
    if (tiltFrame) {
      var maxTilt = parseFloat(tiltFrame.getAttribute("data-tilt-max")) || 3;
      tiltFrame.addEventListener("pointermove", function (event) {
        var rect = tiltFrame.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        tiltFrame.classList.add("is-tilting");
        tiltFrame.style.transform = "perspective(900px) rotateX(" + (-y * maxTilt).toFixed(2) + "deg) rotateY(" + (x * maxTilt).toFixed(2) + "deg)";
      });
      tiltFrame.addEventListener("pointerleave", function () {
        tiltFrame.classList.remove("is-tilting");
        tiltFrame.style.transform = "";
      });
    }
  }

  /* -------------------------------------------------------------- lightbox */
  var galleries = {
    archive: [
      { src: "assets/img/screens/defense.webp", meta: "CHAPTER 02 / THE YARD", caption: "HOLD THE YARD", alt: "The survivor holding the yard against the 88-zombie horde." },
      { src: "assets/img/screens/breach.webp", meta: "CHAPTER 02 / THE FENCE", caption: "THE BREACH", alt: "A column of zombies pushing through the torn outpost fence." },
      { src: "assets/img/screens/landing_crop.webp", meta: "CHAPTER 02 / EXTRACTION", caption: "LAST BIRD OUT", alt: "The extraction helicopter touching down on the outpost pad." },
      { src: "assets/img/screens/extracted.webp", meta: "CHAPTER 01 / NIGHT 10", caption: "EXTRACTED", alt: "The extracted victory screen after clearing night ten." }
    ],
    nightfall: [
      { src: "assets/img/screens/nightfall.webp", meta: "CHAPTER 01 / NIGHT 01", caption: "NIGHTFALL", alt: "Night one at a rain-soaked crosswalk in the quarantine zone." },
      { src: "assets/img/screens/extracted.webp", meta: "CHAPTER 01 / NIGHT 10", caption: "EXTRACTED", alt: "The extracted victory screen after clearing night ten." }
    ],
    outpost: [
      { src: "assets/img/screens/warden.webp", meta: "CHAPTER 02 / THE WARDEN", caption: "CONTACT", alt: "The survivor facing the Warden at a burning military outpost." },
      { src: "assets/img/screens/breach.webp", meta: "CHAPTER 02 / THE FENCE", caption: "THE BREACH", alt: "A column of zombies pushing through the torn outpost fence." },
      { src: "assets/img/screens/defense.webp", meta: "CHAPTER 02 / THE YARD", caption: "88 HOSTILES", alt: "The survivor holding the yard against the 88-zombie horde." },
      { src: "assets/img/screens/landing_crop.webp", meta: "CHAPTER 02 / EXTRACTION", caption: "LAST BIRD OUT", alt: "The extraction helicopter touching down on the outpost pad." }
    ]
  };
  var lightbox = document.getElementById("lightbox");
  var lightboxImage = document.getElementById("lightbox-image");
  var lightboxIndex = document.getElementById("lightbox-index");
  var lightboxMeta = document.getElementById("lightbox-meta");
  var lightboxCaption = document.getElementById("lightbox-caption");
  var lightboxClose = document.getElementById("lightbox-close");
  var lightboxPrev = document.getElementById("lightbox-prev");
  var lightboxNext = document.getElementById("lightbox-next");
  var activeGallery = [];
  var activeGalleryIndex = 0;
  var lightboxReturnFocus = null;

  function renderGallery() {
    if (!activeGallery.length || !lightboxImage) return;
    var item = activeGallery[activeGalleryIndex];
    lightboxImage.style.opacity = "0";
    lightboxImage.src = item.src;
    lightboxImage.alt = item.alt;
    if (lightboxIndex) lightboxIndex.textContent = pad(activeGalleryIndex + 1) + " / " + pad(activeGallery.length);
    if (lightboxMeta) lightboxMeta.textContent = item.meta;
    if (lightboxCaption) lightboxCaption.textContent = item.caption;
    window.requestAnimationFrame(function () {
      lightboxImage.style.opacity = "1";
    });
  }

  function openGallery(name, index, trigger) {
    if (!lightbox) return;
    activeGallery = galleries[name] || galleries.archive;
    activeGalleryIndex = clamp(index || 0, 0, activeGallery.length - 1);
    lightboxReturnFocus = trigger || document.activeElement;
    lightbox.hidden = false;
    document.body.classList.add("no-scroll");
    renderGallery();
    if (lightboxClose) lightboxClose.focus();
  }

  function closeGallery() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.classList.remove("no-scroll");
    if (lightboxReturnFocus && lightboxReturnFocus.focus) lightboxReturnFocus.focus();
  }

  function stepGallery(direction) {
    if (!activeGallery.length) return;
    activeGalleryIndex = (activeGalleryIndex + direction + activeGallery.length) % activeGallery.length;
    renderGallery();
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest ? event.target.closest("[data-gallery]") : null;
    if (!trigger) return;
    var name = trigger.getAttribute("data-gallery");
    var index = parseInt(trigger.getAttribute("data-gallery-index") || "0", 10) || 0;
    openGallery(name, index, trigger);
  });
  if (lightboxClose) lightboxClose.addEventListener("click", closeGallery);
  if (lightboxPrev) lightboxPrev.addEventListener("click", function () { stepGallery(-1); });
  if (lightboxNext) lightboxNext.addEventListener("click", function () { stepGallery(1); });
  if (lightbox) {
    lightbox.addEventListener("click", function (event) {
      if (event.target.hasAttribute("data-lightbox-close")) closeGallery();
    });
    var swipeStart = null;
    lightbox.addEventListener("touchstart", function (event) {
      swipeStart = event.changedTouches[0].clientX;
    }, { passive: true });
    lightbox.addEventListener("touchend", function (event) {
      if (swipeStart === null) return;
      var delta = event.changedTouches[0].clientX - swipeStart;
      if (Math.abs(delta) > 55) stepGallery(delta < 0 ? 1 : -1);
      swipeStart = null;
    }, { passive: true });
    lightbox.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeGallery();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepGallery(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepGallery(1);
      } else if (event.key === "Tab") {
        var focusables = [lightboxClose, lightboxPrev, lightboxNext].filter(Boolean);
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* --------------------------------------------------------------- toast */
  var toast = document.getElementById("toast");
  var toastTitle = toast ? toast.querySelector(".toast__copy b") : null;
  var toastSub = toast ? toast.querySelector(".toast__copy small") : null;
  var toastTimer = 0;

  function showToast(title, sub) {
    if (!toast) return;
    if (toastTitle && title) toastTitle.textContent = title;
    if (toastSub && sub) toastSub.textContent = sub;
    window.clearTimeout(toastTimer);
    toast.classList.remove("is-open");
    void toast.offsetWidth;
    toast.classList.add("is-open");
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-open");
    }, 3400);
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest("a[download]") : null;
    if (!link) return;
    var small = link.querySelector(".btn__text small");
    showToast("TRANSMISSION STARTING", small ? small.textContent : "DEADSHIFT-win64.zip · 46 MB");
    if (window.DSAudio && window.DSAudio.isEnabled()) {
      window.DSAudio.sfx("radio_call", { volume: 0.22, rate: 0.98 });
    }
  });

  /* ------------------------------------------------------------- checksum */
  var copyChecksum = document.getElementById("copy-checksum");
  var checksum = document.getElementById("checksum");
  if (copyChecksum && checksum) {
    copyChecksum.addEventListener("click", function () {
      var value = checksum.textContent.trim();
      function done() {
        copyChecksum.textContent = "COPIED TO CLIPBOARD";
        window.setTimeout(function () {
          copyChecksum.textContent = "COPY CHECKSUM";
        }, 2200);
      }
      function fallback() {
        var area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try { document.execCommand("copy"); } catch (err) { /* clipboard blocked */ }
        document.body.removeChild(area);
        done();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  /* -------------------------------------------------------------- to top */
  var toTop = document.getElementById("to-top");
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------------------------------------------------------------- misc */
  var downloadLinks = document.querySelectorAll("[download]");
  downloadLinks.forEach(function (link) {
    link.addEventListener("auxclick", function (event) {
      if (event.button === 1) showToast("TRANSMISSION STARTING", "DEADSHIFT-win64.zip · 46 MB");
    });
  });

  window.addEventListener("load", updateScrollUi);
})();
