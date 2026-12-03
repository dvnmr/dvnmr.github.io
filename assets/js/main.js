/* ============================================================
   MOORE ELECTRIC — phoenix-oct7 interactions
   Power-on sequence · kinetic type · scroll reveals · lightbox
   Vanilla + optional GSAP. Respects prefers-reduced-motion.
   ============================================================ */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE_POINTER = window.matchMedia("(pointer: fine)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  if (hasGSAP && typeof window.ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
  } else {
    hasGSAP = false;
  }

  var PHONE_TEL = "tel:+12282249150";

  /* ---------------- kinetic split ---------------- */
  function splitWords(el) {
    var fullText = el.textContent.trim().replace(/\s+/g, " ");
    el.setAttribute("aria-label", fullText);
    // walk child nodes so inner spans (e.g. .stroke) survive the split
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.textContent = "";
    function maskWord(word, parent) {
      var mask = document.createElement("span");
      mask.className = "k-mask";
      mask.setAttribute("aria-hidden", "true");
      var w = document.createElement("span");
      w.className = "k-word";
      w.textContent = word;
      mask.appendChild(w);
      parent.appendChild(mask);
    }
    nodes.forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.trim().replace(/\s+/g, " ").split(" ").forEach(function (word, i, arr) {
          if (!word) return;
          maskWord(word, el);
          el.appendChild(document.createTextNode(" "));
        });
      } else if (node.nodeType === 1) {
        var clone = node.cloneNode(false);
        clone.removeAttribute("data-kinetic");
        node.textContent.trim().replace(/\s+/g, " ").split(" ").forEach(function (word) {
          if (!word) return;
          maskWord(word, clone);
          clone.appendChild(document.createTextNode(" "));
        });
        el.appendChild(clone);
        el.appendChild(document.createTextNode(" "));
      }
    });
  }

  function playKinetic(scope) {
    var words = scope.querySelectorAll(".k-word");
    if (!words.length || REDUCED) return;
    if (hasGSAP) {
      gsap.set(words, { yPercent: 110 });
      gsap.to(words, { yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.045, delay: 0.15 });
    } else {
      words.forEach(function (w, i) {
        setTimeout(function () { w.style.transform = "translateY(0)"; w.style.transition = "transform .7s cubic-bezier(.2,.8,.2,1)"; }, 150 + i * 45);
      });
    }
  }

  /* ---------------- power-on sequence ---------------- */
  var powerDone = false; var PO_STRINGS = { vi: { label: "Bật cầu dao", aria: "Bật cầu dao để khởi động trang", off: "TẮT", on: "BẬT" }, es: { label: "Activa el interruptor", aria: "Activa el interruptor para encender el sitio", off: "APAGADO", on: "ENCENDIDO" } }; var PO_DEFAULT = { label: "Flip the breaker", aria: "Flip the breaker to power on the site", off: "OFF", on: "ON" }; function poStrings() { var l = (document.documentElement.lang || "en").toLowerCase().slice(0, 2); return PO_STRINGS[l] || PO_DEFAULT; }
  function buildPowerOn() {
    if (REDUCED || powerDone) return;
    // only run on the homepage hero
    if (!document.querySelector(".hero[data-poweron]")) return;
    powerDone = true;

    var veil = document.createElement("div");
    veil.className = "flash-veil";
    document.body.appendChild(veil);

    var po = document.createElement("div");
    po.className = "poweron"; var T = poStrings();
    po.setAttribute("role", "button");
    po.setAttribute("tabindex", "0");
    po.setAttribute("aria-label", "Flip the breaker to power on the site");
    po.removeAttribute("role");
    po.removeAttribute("tabindex");
    po.removeAttribute("aria-label");
    po.innerHTML =
      '<svg class="po-bolt" viewBox="0 0 72 110" aria-hidden="true"><path d="M40 4 L14 62 L32 62 L28 106 L58 44 L38 44 Z"/></svg>' +
      '<button class="po-flip" type="button" aria-label="' + T.aria + '"><span class="breaker" aria-hidden="true"><span class="slot"><span class="lever">' + T.off + '</span></span></span></button>' +
      '<div class="po-label" aria-hidden="true">' + T.label + '</div>' +
      '<a class="po-builtby" href="https://228neuraledge.dev" target="_blank" rel="noopener">Built by 228neuraledge.dev</a>';
    document.body.appendChild(po);
    // non-blocking: overlay is click-through except its own controls;
    // the visitor can tap call links behind it immediately. No scroll lock.

    var boltPath = po.querySelector(".po-bolt path");
    var len = boltPath.getTotalLength();
    boltPath.style.strokeDasharray = len;
    boltPath.style.strokeDashoffset = len;

    function ignite() {
      if (po.classList.contains("lit")) return;
      po.classList.add("lit");
      po.querySelector(".breaker").classList.add("on");
      po.querySelector(".lever").textContent = T.on;
      // bolt draws
      if (hasGSAP) {
        gsap.to(boltPath, { strokeDashoffset: 0, duration: 0.5, ease: "power2.in" });
      } else {
        boltPath.style.transition = "stroke-dashoffset .5s ease-in";
        boltPath.style.strokeDashoffset = "0";
      }
      setTimeout(function () {
        // white flash + lift
        if (hasGSAP) {
          gsap.to(veil, { opacity: 1, duration: 0.08 });
          gsap.to(veil, { opacity: 0, duration: 0.5, delay: 0.1 });
          gsap.to(po, {
            yPercent: -100, duration: 0.9, ease: "power4.inOut", delay: 0.12,
            onComplete: function () { po.remove(); veil.remove(); }
          });
        } else {
          veil.style.transition = "opacity .1s"; veil.style.opacity = "1";
          setTimeout(function () { veil.style.transition = "opacity .5s"; veil.style.opacity = "0"; }, 120);
          po.style.transition = "transform .9s cubic-bezier(.7,0,.3,1)"; po.style.transform = "translateY(-100%)";
          setTimeout(function () { po.remove(); veil.remove(); }, 1100);
        }
        // hero flicker-in then kinetic type
        var hero = document.querySelector(".hero");
        hero.classList.add("power-flash");
        setTimeout(function () { hero.classList.remove("power-flash"); }, 600);
        playKinetic(hero);
      }, 620);
    }

    function dismiss() {
      if (document.body.contains(po)) { po.remove(); }
      if (document.body.contains(veil)) { veil.remove(); }
      playKinetic(document.querySelector(".hero") || document);
    }
    po.querySelector(".po-flip").addEventListener("click", ignite);
    // auto-ignite after 2.5s so nobody waits
    setTimeout(function () { if (document.body.contains(po) && !po.classList.contains("lit")) ignite(); }, 2500);
    // escape hatch
    setTimeout(dismiss, 9000);
  }

  /* ---------------- scroll reveals ---------------- */
  function initReveals() {
    var els = document.querySelectorAll(".rv");
    if (!els.length) return;
    if (REDUCED || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  function initParallax() {
    if (REDUCED || !hasGSAP) return;
    document.querySelectorAll("[data-parallax]").forEach(function (el) {
      gsap.to(el, {
        yPercent: parseFloat(el.getAttribute("data-parallax")) || -12,
        ease: "none",
        scrollTrigger: { trigger: el.closest("section") || el, scrub: true, start: "top bottom", end: "bottom top" }
      });
    });
  }

  /* ---------------- nav + callbar ---------------- */
  function initChrome() {
    var nav = document.querySelector(".nav");
    var bar = document.querySelector(".callbar");
    var hero = document.querySelector(".hero, .subhero");
    function onScroll() {
      var y = window.scrollY;
      if (nav) nav.classList.toggle("scrolled", y > 40);
      if (bar) {
        var past = hero ? y > hero.offsetHeight * 0.55 : y > 500;
        bar.classList.toggle("show", past);
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- custom cursor + magnetic ---------------- */
  function initCursor() {
    if (!FINE_POINTER || REDUCED) return;
    var dot = document.createElement("div"); dot.className = "cursor-dot";
    var ring = document.createElement("div"); ring.className = "cursor-ring";
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx = -100, my = -100, rx = -100, ry = -100;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + "px"; dot.style.top = my + "px";
    });
    (function loop() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.left = rx + "px"; ring.style.top = ry + "px";
      requestAnimationFrame(loop);
    })();
    document.querySelectorAll("a, button, .shot, .faq-q").forEach(function (el) {
      el.addEventListener("mouseenter", function () { ring.classList.add("hovering"); });
      el.addEventListener("mouseleave", function () { ring.classList.remove("hovering"); });
    });
    // magnetic buttons
    if (hasGSAP) {
      document.querySelectorAll(".btn").forEach(function (btn) {
        btn.addEventListener("mousemove", function (e) {
          var r = btn.getBoundingClientRect();
          gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.28, duration: 0.3 });
        });
        btn.addEventListener("mouseleave", function () { gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,.4)" }); });
      });
    }
  }

  /* ---------------- gallery lightbox ---------------- */
  function initLightbox() {
    var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
    if (!shots.length) return;
    var lb = document.createElement("div");
    lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Photo viewer");
    lb.innerHTML =
      '<button class="lb-btn lb-close" aria-label="Close viewer">✕</button>' +
      '<img alt="">' +
      '<div class="lb-cap"></div>' +
      '<div class="lb-nav"><button class="lb-btn lb-prev" aria-label="Previous photo">←</button>' +
      '<span class="lb-count"></span>' +
      '<button class="lb-btn lb-next" aria-label="Next photo">→</button></div>';
    document.body.appendChild(lb);
    var img = lb.querySelector("img"), cap = lb.querySelector(".lb-cap"), count = lb.querySelector(".lb-count");
    var idx = 0, lastFocus = null;

    function show(i) {
      idx = (i + shots.length) % shots.length;
      var sImg = shots[idx].querySelector("img");
      img.src = sImg.src; img.alt = sImg.alt;
      var fc = shots[idx].querySelector("figcaption");
      cap.textContent = fc ? fc.textContent : sImg.alt;
      count.textContent = (idx + 1) + " / " + shots.length;
    }
    var pageRoots = [];
    function setInert(on) {
      if (on) {
        pageRoots = Array.prototype.slice.call(document.querySelectorAll("header.nav, main, footer, .callbar, .poweron"));
        pageRoots.forEach(function (el) { el.setAttribute("inert", ""); el.setAttribute("aria-hidden", "true"); });
      } else {
        pageRoots.forEach(function (el) { el.removeAttribute("inert"); el.removeAttribute("aria-hidden"); });
        pageRoots = [];
      }
    }
    function focusables() {
      return Array.prototype.slice.call(lb.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])"))
        .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i); lb.classList.add("open");
      document.body.style.overflow = "hidden";
      setInert(true);
      lb.querySelector(".lb-close").focus();
    }
    function close() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
      setInert(false);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    shots.forEach(function (s, i) {
      s.addEventListener("click", function () { open(i); });
      s.setAttribute("tabindex", "0");
      s.setAttribute("role", "button");
      s.setAttribute("aria-label", "View photo: " + s.querySelector("img").alt);
      s.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
      });
    });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", function (e) { e.stopPropagation(); show(idx - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function (e) { e.stopPropagation(); show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { close(); return; }
      if (e.key === "ArrowLeft") { show(idx - 1); return; }
      if (e.key === "ArrowRight") { show(idx + 1); return; }
      if (e.key !== "Tab") return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    // touch swipe
    var tx = 0;
    lb.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------------- FAQ accordion ---------------- */
  function initFaq() {
    // native details/summary: accessible + no-JS readable by default.
    // JS only adds accordion behavior (close others when one opens).
    document.querySelectorAll("details.faq-item").forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        document.querySelectorAll("details.faq-item[open]").forEach(function (o) {
          if (o !== item) o.removeAttribute("open");
        });
      });
    });
  }

  /* ---------------- dev mark: owner avatar square ---------------- */
  // Experiment (Dev's order, Dec 2 2026): a small square fixed at the
  // bottom left carrying Dev's portrait — the same approved asset the
  // 228 Neural Edge card uses — with a hand-drawn SVG tool belt across
  // its bottom band. Injected here, like the lightbox and cursor, so
  // every page that loads main.js gets it (404/Safety pages don't).
  // The portrait is a faithful 264px copy of the real asset, carried as
  // a data URI because the GitHub snapshot push route is text-only and
  // cannot take the binary .webp in this PR. The likeness itself is
  // untouched: no regeneration, no edits to face, hair or suit.
  var DEVMARK_IMG = "data:image/webp;base64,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";
  var DEVMARK_BELT = '<svg viewBox="0 0 264 66" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="dm-leather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4b2c"/><stop offset="1" stop-color="#41301d"/></linearGradient><linearGradient id="dm-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecc95c"/><stop offset="1" stop-color="#bd8f27"/></linearGradient><linearGradient id="dm-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs><rect x="0" y="0" width="264" height="18" fill="url(#dm-fade)"/><path d="M40 30 L31 7" stroke="#ffd400" stroke-width="6" stroke-linecap="round"/><path d="M56 30 L65 7" stroke="#ffd400" stroke-width="6" stroke-linecap="round"/><path d="M31 7 L28 1" stroke="#c9ced8" stroke-width="3.5" stroke-linecap="round"/><path d="M65 7 L68 1" stroke="#c9ced8" stroke-width="3.5" stroke-linecap="round"/><rect x="203" y="1" width="10" height="17" rx="4" fill="#ffd400"/><path d="M208 18 L208 32" stroke="#c9ced8" stroke-width="3.5" stroke-linecap="round"/><rect x="225" y="3" width="8" height="15" rx="3" fill="#ffd400"/><path d="M229 18 L229 29" stroke="#2a2a2e" stroke-width="3.5" stroke-linecap="round"/><path d="M0 15 Q132 25 264 15 L264 66 L0 66 Z" fill="url(#dm-leather)"/><path d="M0 15 Q132 25 264 15" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/><path d="M2 23 Q132 33 262 23" fill="none" stroke="#e6c88f" stroke-width="1.6" stroke-dasharray="5 4" opacity=".7"/><path d="M2 59 Q132 66 262 59" fill="none" stroke="#e6c88f" stroke-width="1.4" stroke-dasharray="5 4" opacity=".45"/><rect x="103" y="12" width="9" height="38" rx="3" fill="#54391f"/><rect x="152" y="12" width="9" height="38" rx="3" fill="#54391f"/><rect x="115" y="17" width="34" height="29" rx="5" fill="none" stroke="url(#dm-brass)" stroke-width="5"/><path d="M132 21 L132 41" stroke="url(#dm-brass)" stroke-width="3.5" stroke-linecap="round"/><rect x="84" y="25" width="25" height="27" rx="6" fill="#1b1b1f" stroke="#3a3a40" stroke-width="1"/><circle cx="96.5" cy="38.5" r="6" fill="#ffd400"/><rect x="17" y="27" width="58" height="39" rx="6" fill="#5d3f24"/><path d="M17 33 Q46 25 75 33 L75 45 Q46 38 17 45 Z" fill="#6e4b2c"/><circle cx="46" cy="41" r="3" fill="url(#dm-brass)"/><rect x="189" y="27" width="58" height="39" rx="6" fill="#5d3f24"/><path d="M189 33 Q218 25 247 33 L247 45 Q218 38 189 45 Z" fill="#6e4b2c"/><circle cx="218" cy="41" r="3" fill="url(#dm-brass)"/></svg>';

  function initDevMark() {
    if (document.querySelector(".devmark")) return;
    var wrap = document.createElement("div");
    wrap.className = "devmark";
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", "Devin Moore, owner of Moore Electric");
    var img = document.createElement("img");
    img.src = DEVMARK_IMG;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.decoding = "async";
    wrap.appendChild(img);
    var holder = document.createElement("span");
    holder.innerHTML = DEVMARK_BELT;
    if (holder.firstChild) wrap.appendChild(holder.firstChild);
    document.body.appendChild(wrap);
    // On phones the sticky call bar slides into this same corner once
    // the visitor scrolls; lift the square above it while it is shown.
    var bar = document.querySelector(".callbar");
    if (bar && "MutationObserver" in window) {
      var sync = function () { wrap.classList.toggle("lift", bar.classList.contains("show")); };
      new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ["class"] });
      sync();
    }
    // At the very bottom of the page the centered Built-by pill crosses
    // this corner (and the lifted square would sit on it). The mark is
    // decorative, so it politely fades out for the last stretch.
    var onScrollMark = function () {
      var nearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
      wrap.classList.toggle("bye", nearBottom);
    };
    window.addEventListener("scroll", onScrollMark, { passive: true });
    onScrollMark();
  }

  /* ---------------- boot ---------------- */
  document.querySelectorAll("[data-kinetic]").forEach(splitWords);

  if (REDUCED) {
    document.querySelectorAll(".k-word").forEach(function (w) { w.style.transform = "none"; });
  }

  initReveals();
  initParallax();
  initChrome();
  initCursor();
  initLightbox();
  initFaq();
  initDevMark();

  // power-on runs after first paint; kinetic for subpages plays immediately
  if (document.querySelector(".hero[data-poweron]")) {
    window.addEventListener("load", function () { setTimeout(buildPowerOn, 350); });
    // fallback if load already fired
    if (document.readyState === "complete") setTimeout(buildPowerOn, 350);
  } else {
    playKinetic(document);
  }

  // SAFETY NET: force kinetic words visible after 4s if animation never completed
  // (protects against CDN failures, JS errors, or animation stalls).
  // NOTE: never clearProps the transform here — the CSS base state of
  // .k-word is translateY(115%) (hidden inside its mask), so stripping the
  // inline transform after a completed GSAP reveal drops the word back
  // into the mask and the headline vanishes again. The inline
  // translateY(0) below is sufficient on its own.
  setTimeout(function () {
    document.querySelectorAll(".k-word").forEach(function (w) {
      w.style.transform = "translateY(0)";
      w.style.transition = "transform .5s ease-out";
    });
  }, 4000);

  // footer year
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();
})();

/* ---- SHARE (2026-10): native sheet first, clipboard fallback ---- */
(function () {
  var SHARE = { title: 'Moore Electric', text: 'Moore Electric — electrician in Biloxi & Gulfport. Real work, real photos:', url: 'https://228mooreelectric.com/' };
  function feedback(btn, msg) {
    if (!btn) return;
    var old = btn.textContent;
    btn.textContent = msg;
    setTimeout(function () { btn.textContent = old; }, 2200);
  }
  function copyLink(btn) {
    function done() { feedback(btn, '✓ Link copied'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SHARE.url).then(done, function () { window.prompt('Copy this link:', SHARE.url); });
    } else { window.prompt('Copy this link:', SHARE.url); }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-share],[data-copy-link]');
    if (!t) return;
    if (t.hasAttribute('data-share') && navigator.share) {
      navigator.share(SHARE).catch(function () {});
    } else {
      copyLink(t);
    }
  });
})();
