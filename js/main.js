/* Pixel Forge Studio 2.0 — shared core */
(function () {
  "use strict";
  var PFS = (window.PFS = window.PFS || {});
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  PFS.reduced = mq.matches;
  PFS.isHome = document.body.hasAttribute("data-home");

  PFS.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  PFS.json = function (path) {
    return fetch(path, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(path + " → " + r.status);
      return r.json();
    });
  };

  /* <picture> for locally optimised assets: base-<w>.avif / .webp */
  PFS.picture = function (base, widths, alt, o) {
    o = o || {};
    var set = function (ext) {
      return widths.map(function (w) { return base + "-" + w + "." + ext + " " + w + "w"; }).join(", ");
    };
    var big = widths[widths.length - 1];
    return (
      "<picture>" +
      '<source type="image/avif" srcset="' + set("avif") + '" sizes="' + (o.sizes || "100vw") + '">' +
      '<source type="image/webp" srcset="' + set("webp") + '" sizes="' + (o.sizes || "100vw") + '">' +
      '<img src="' + base + "-" + big + '.webp" alt="' + PFS.esc(alt) + '" loading="' + (o.eager ? "eager" : "lazy") +
      '" decoding="async"' + (o.w ? ' width="' + o.w + '" height="' + o.h + '"' : "") + ">" +
      "</picture>"
    );
  };

  /* device tier: decides 3D budget */
  PFS.tier = function () {
    var w = window.innerWidth, mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    var coarse = window.matchMedia && matchMedia("(pointer:coarse)").matches;
    if (w < 768 || mem <= 3 || cores <= 3) return { name: "low", dpr: 1.5, dust: 150, shadows: false, aa: false, fps: 30 };
    if (w < 1100 || coarse || mem <= 4 || cores <= 4) return { name: "mid", dpr: 1.75, dust: 420, shadows: false, aa: true, fps: 60 };
    return { name: "high", dpr: 2, dust: 900, shadows: true, aa: true, fps: 60 };
  };

  /* reveal-on-view for any [data-reveal] / [data-in] node, including ones rendered later */
  var io = null;
  PFS.reveal = function (root) {
    var nodes = (root || document).querySelectorAll("[data-reveal]:not(.is-in)");
    if (!(typeof window.IntersectionObserver === "function")) { nodes.forEach(function (n) { n.classList.add("is-in"); }); return; }
    io = io || new IntersectionObserver(function (es) {
      es.forEach(function (e, i) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--d", Math.min(i, 4) * 0.08 + "s");
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    nodes.forEach(function (n) { io.observe(n); });
  };

  PFS.toast = function (el, msg) {
    if (!el) return;
    el.textContent = msg;
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.textContent = ""; }, 3500);
  };

  PFS.icons = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* Motion class: set by the inline <head> script; removed here if the engine is missing */
  window.addEventListener("load", function () {
    if (!window.gsap && document.documentElement.classList.contains("motion")) {
      document.documentElement.classList.remove("motion");
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    PFS.reveal(document);
    document.querySelectorAll("[data-year]").forEach(function (n) { n.textContent = new Date().getFullYear(); });
  });
})();
