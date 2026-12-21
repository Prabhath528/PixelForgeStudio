/* Selected Works — JSON-driven horizontal showcase, filters, detail dialog */
(function () {
  "use strict";
  var PFS = window.PFS;
  var root = document.getElementById("works");
  if (!root) return;

  var LABEL = { software: "Software", web: "Web Dev", webapp: "Web Apps" };
  var track = root.querySelector(".works__track");
  var vp = root.querySelector(".works__viewport");
  var count = root.querySelector(".works__count");
  var filters = root.querySelector(".filters");
  var dlg = document.getElementById("project-dialog");
  var all = [], active = "all", st = null;

  var cat = function (p) { return String(p.category || "").toLowerCase(); };
  var isExternal = function (u) { return /^https?:/.test(u) && u.indexOf(location.host) === -1; };

  function media(p, sizes) {
    if (p.local) return PFS.picture(p.local, p.localExt, p.name + " — project preview", { sizes: sizes });
    return '<img src="' + PFS.esc(p.img) + '" alt="' + PFS.esc(p.name) + ' — project preview" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
  }
  function fallback(p) { return '<div class="slide__fallback" aria-hidden="true">' + PFS.esc(p.name) + "</div>"; }

  function slide(p) {
    var ext = isExternal(p.link);
    return (
      '<article class="slide" data-id="' + p.id + '" data-reveal>' +
      '<button type="button" class="slide__media" data-open="' + p.id + '" aria-label="Open details for ' + PFS.esc(p.name) + '">' +
      media(p, "(min-width:760px) 860px, 84vw") +
      '<span class="slide__status status status--live">' + PFS.esc(p.status) + "</span></button>" +
      '<div class="slide__row"><div><h3>' + PFS.esc(p.name) + '</h3><p class="meta">' + PFS.esc(LABEL[cat(p)] || p.category) + " · " + PFS.esc(p.year) + "</p>" +
      '<ul class="tags" style="margin-top:.8rem" aria-label="Technologies">' + (p.tech || []).map(function (t) { return '<li class="tag">' + PFS.esc(t) + "</li>"; }).join("") + "</ul></div>" +
      '<div class="slide__actions"><button type="button" class="btn btn--ghost btn--sm" data-open="' + p.id + '">Details</button>' +
      '<a class="btn btn--solid btn--sm" href="' + PFS.esc(p.link) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + (ext ? "Live project" : "View page") + (ext ? PFS.icons.ext : PFS.icons.arrow) + "</a></div></div></article>"
    );
  }

  function render() {
    var list = all.filter(function (p) { return active === "all" || cat(p) === active; });
    track.innerHTML = list.map(slide).join("");
    count.textContent = list.length + (list.length === 1 ? " project" : " projects") + (active === "all" ? "" : " · " + LABEL[active]);
    vp.scrollLeft = 0;
    PFS.reveal(track);
    track.querySelectorAll(".slide__media").forEach(function (m) {
      var img = m.querySelector("img");
      if (!img) return;
      img.addEventListener("error", function () {
        var pic = img.closest("picture") || img;
        pic.insertAdjacentHTML("afterend", fallback({ name: m.getAttribute("aria-label").replace("Open details for ", "") }));
        pic.remove();
      }, { once: true });
    });
    setupPin();
  }

  /* horizontal pin — desktop, motion allowed. Native scroll-snap everywhere else. */
  var mm = window.matchMedia("(min-width:1024px) and (hover:hover)");
  function setupPin() {
    if (st) { st.kill(true); st = null; }
    vp.classList.remove("is-pinned");
    if (window.gsap) gsap.set(track, { clearProps: "transform" });
    if (PFS.reduced || !window.gsap || !window.ScrollTrigger || !mm.matches) return;
    var dist = function () { return Math.max(0, track.scrollWidth - vp.clientWidth); };
    if (dist() < 40) return;
    vp.classList.add("is-pinned");
    var tw = gsap.to(track, {
      x: function () { return -dist(); }, ease: "none",
      scrollTrigger: { trigger: root.querySelector(".works__pin"), start: "top top", end: function () { return "+=" + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    st = tw.scrollTrigger;
    ScrollTrigger.refresh();
  }
  PFS.refreshWorks = setupPin;
  mm.addEventListener("change", setupPin);

  /* keyboard: focusing an off-screen slide while pinned scrolls the page to it */
  track.addEventListener("focusin", function (e) {
    if (!st || !vp.classList.contains("is-pinned")) return;
    vp.scrollLeft = 0;
    var s = e.target.closest(".slide"); if (!s) return;
    var dist = Math.max(1, track.scrollWidth - vp.clientWidth);
    var x = Math.min(dist, Math.max(0, s.offsetLeft - 40));
    var y = st.start + (x / dist) * (st.end - st.start);
    if (PFS.lenis) PFS.lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
  });

  filters.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-f]"); if (!b) return;
    active = b.getAttribute("data-f");
    filters.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    render();
  });

  /* detail dialog */
  function openDetail(id, opener) {
    var p = all.filter(function (x) { return String(x.id) === String(id); })[0]; if (!p || !dlg) return;
    var ext = isExternal(p.link);
    dlg.querySelector(".modal__title").textContent = p.name;
    dlg.querySelector(".modal__body").innerHTML =
      '<div class="pdialog">' + media(p, "(min-width:960px) 900px, 92vw") +
      "<p>" + PFS.esc(p.desc) + "</p>" +
      "<dl><div><dt>Category</dt><dd>" + PFS.esc(LABEL[cat(p)] || p.category) + "</dd></div><div><dt>Year</dt><dd>" + PFS.esc(p.year) + "</dd></div><div><dt>Status</dt><dd>" + PFS.esc(p.status) + "</dd></div></dl>" +
      '<ul class="tags" aria-label="Technologies">' + (p.tech || []).map(function (t) { return '<li class="tag">' + PFS.esc(t) + "</li>"; }).join("") + "</ul>" +
      '<div class="actions"><a class="btn btn--solid" href="' + PFS.esc(p.link) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + (ext ? "Visit live project" : "Open product page") + (ext ? PFS.icons.ext : PFS.icons.arrow) + "</a>" +
      '<button type="button" class="btn btn--ghost" data-close>Close</button></div></div>';
    var im = dlg.querySelector("img");
    if (im) im.addEventListener("error", function () { var pic = im.closest("picture") || im; pic.insertAdjacentHTML("afterend", fallback(p)); pic.remove(); }, { once: true });
    PFS.openDialog(dlg, opener);
  }
  root.addEventListener("click", function (e) {
    var o = e.target.closest("[data-open]"); if (o) openDetail(o.getAttribute("data-open"), o);
  });

  PFS.json("data/projects.json").then(function (data) {
    all = data;
    var cats = [];
    data.forEach(function (p) { if (cats.indexOf(cat(p)) < 0) cats.push(cat(p)); });
    filters.innerHTML = '<button type="button" data-f="all" aria-pressed="true">All</button>' +
      cats.map(function (c) { return '<button type="button" data-f="' + c + '" aria-pressed="false">' + PFS.esc(LABEL[c] || c) + "</button>"; }).join("");
    render();
  }).catch(function () {
    track.innerHTML = '<p class="works__empty">Projects could not be loaded right now. You can browse the work on <a class="link" href="https://github.com/Prabhath528" rel="noopener">GitHub</a>.</p>';
  });
})();
