/* Navigation: scrolled state, mobile drawer, scroll-spy, anchors */
(function () {
  "use strict";
  var PFS = window.PFS;
  var nav = document.querySelector(".nav");
  var burger = document.querySelector(".burger");
  var drawer = document.getElementById("drawer");
  var rail = document.querySelector(".rail");
  var lastFocus = null;

  function onScroll() {
    var y = window.scrollY || 0;
    if (nav) nav.classList.toggle("is-scrolled", y > 24);
    if (rail) rail.classList.toggle("is-on", y > window.innerHeight * 0.35);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setDrawer(open) {
    if (!drawer || !burger) return;
    drawer.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.documentElement.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (PFS.lenis) open ? PFS.lenis.stop() : PFS.lenis.start();
    if (open) {
      lastFocus = document.activeElement;
      var first = drawer.querySelector("a");
      if (first) setTimeout(function () { first.focus(); }, 60);
    } else if (lastFocus) { lastFocus.focus(); lastFocus = null; }
    drawer.toggleAttribute("inert", !open);
  }
  if (burger && drawer) {
    drawer.setAttribute("inert", "");
    burger.addEventListener("click", function () { setDrawer(!drawer.classList.contains("is-open")); });
    drawer.addEventListener("click", function (e) { if (e.target.closest("a")) setDrawer(false); });
    document.addEventListener("keydown", function (e) {
      if (!drawer.classList.contains("is-open")) return;
      if (e.key === "Escape") { setDrawer(false); return; }
      if (e.key === "Tab") {
        var f = [burger].concat([].slice.call(drawer.querySelectorAll("a[href]")));
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    window.matchMedia("(min-width:981px)").addEventListener("change", function (m) { if (m.matches) setDrawer(false); });
  }

  /* in-page anchors (home) — Lenis-aware */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"], a[href^="index.html#"], a[href^="./#"]');
    if (!a || !PFS.isHome) return;
    var href = a.getAttribute("href");
    var id = href.slice(href.indexOf("#") + 1);
    if (href.indexOf("#") > 0 && !/^(index\.html|\.\/)#/.test(href)) return;
    var t = id ? document.getElementById(id) : document.body;
    if (!t) return;
    e.preventDefault();
    var off = -(parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 72) + 1;
    if (PFS.lenis) PFS.lenis.scrollTo(id ? t : 0, { offset: id ? off : 0, duration: 1.4 });
    else t.scrollIntoView({ behavior: PFS.reduced ? "auto" : "smooth", block: "start" });
    if (id) history.replaceState(null, "", "#" + id);
    t.setAttribute("tabindex", "-1");
    t.focus({ preventScroll: true });
  });

  /* scroll-spy */
  var spy = [].slice.call(document.querySelectorAll("[data-spy]"));
  if (spy.length && typeof window.IntersectionObserver === "function") {
    var links = [].slice.call(document.querySelectorAll("[data-spylink]"));
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        links.forEach(function (l) {
          var hit = l.getAttribute("data-spylink") === id;
          if (hit) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    spy.forEach(function (s) { so.observe(s); });
  }
})();
