/* Motion engine: Lenis smooth scroll ↔ GSAP/ScrollTrigger, hero entrance, process rail.
   The 3D stage reads scroll position itself (three-scenes.js); this file only coordinates page motion. */
(function () {
  "use strict";
  var PFS = window.PFS, html = document.documentElement;
  var steps = [].slice.call(document.querySelectorAll(".step")), proc = document.querySelector(".process");

  function settle() {
    html.classList.remove("motion");
    if (proc) proc.style.setProperty("--p", "1");
    steps.forEach(function (s) { s.classList.add("is-on"); });
    document.querySelectorAll("[data-reveal]").forEach(function (n) { n.classList.add("is-in"); });
  }
  if (PFS.reduced || !window.gsap || !window.ScrollTrigger) { settle(); return; }

  try {
    gsap.registerPlugin(ScrollTrigger);

    /* smooth scroll — desktop wheel only; touch stays native */
    if (window.Lenis) {
      var lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.95 });
      PFS.lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    ScrollTrigger.addEventListener("refresh", function () { if (PFS.stage && PFS.stage.rebuild) PFS.stage.rebuild(); });

    /* hero entrance */
    var tl = gsap.timeline({ defaults: { ease: "power4.out" }, delay: 0.25 });
    tl.to(".hero__kicker", { opacity: 1, duration: 0.8 }, 0)
      .fromTo(".hero__title span>i", { yPercent: 105 }, { yPercent: 0, duration: 1.25, stagger: 0.14 }, 0.1)
      .to(".hero__lead,.hero__cta", { opacity: 1, duration: 0.9, stagger: 0.12 }, 0.8);

    /* hero copy leaves as the Transformation scene takes over */
    if (document.querySelector(".hero")) {
      gsap.to(".hero__copy", { opacity: 0, y: -70, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "38% top", scrub: true } });
    }

    /* process rail draws as you read */
    if (proc) {
      ScrollTrigger.create({ trigger: proc, start: "top 72%", end: "bottom 62%", scrub: true, onUpdate: function (s) { proc.style.setProperty("--p", s.progress.toFixed(3)); } });
      if (typeof window.IntersectionObserver === "function") {
        var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add("is-on"); }); }, { rootMargin: "0px 0px -45% 0px" });
        steps.forEach(function (s) { so.observe(s); });
      } else steps.forEach(function (s) { s.classList.add("is-on"); });
    }

    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  } catch (err) {
    console.warn("Motion engine disabled:", err);
    settle();
  }
})();
