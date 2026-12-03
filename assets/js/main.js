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
  // The portrait is Dev's existing approved asset, byte for byte: the
  // base64 below decodes to the exact dev-avatar.webp that runs on the
  // 228 Neural Edge card (md5 076d13c44f4f26e0528899bc6e500ef9). It is
  // carried as a data URI because the GitHub snapshot push route is
  // text-only and cannot take the binary .webp in this PR. No rescale,
  // no re-encode, no regeneration — face, hair and suit exactly as-is.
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
