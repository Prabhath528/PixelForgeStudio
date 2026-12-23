/* Digital Products (home) + software.html listing — both from data/products.json */
(function () {
  "use strict";
  var PFS = window.PFS;
  var home = document.getElementById("product-list");
  var list = document.getElementById("software-list");
  if (!home && !list) return;

  function primary(p) {
    var x = p.primary;
    if (x.kind === "download")
      return '<a class="btn btn--solid" href="' + PFS.esc(x.href) + '" download rel="noopener">' + PFS.esc(x.label) + PFS.icons.dl + "</a>";
    return '<a class="btn btn--solid" href="' + PFS.esc(p.detailPage) + '#install">' + PFS.esc(x.label) + PFS.icons.arrow + "</a>";
  }

  function homeItem(p) {
    var shot = p.screenshot
      ? '<div class="product__shot">' + PFS.picture(p.screenshot, p.screenshotWidths, p.name + " application window", { sizes: "(min-width:900px) 18vw, 40vw" }) + "</div>" : "";
    return (
      '<article class="product" data-reveal>' +
      '<div class="product__media"><a href="' + PFS.esc(p.detailPage) + '" aria-label="' + PFS.esc(p.name) + ' — product page">' +
      PFS.picture(p.banner, p.bannerWidths, p.name + " banner", { sizes: "(min-width:900px) 56vw, 100vw" }) + "</a>" + shot + "</div>" +
      '<div class="product__info"><p class="product__cat">' + PFS.esc(p.category) + "</p><h3>" + PFS.esc(p.name) + "</h3>" +
      '<div class="product__meta"><span>' + PFS.esc(p.version) + '</span><span class="status status--live">Available</span><span>' + PFS.esc(p.platformLabel) + "</span></div>" +
      "<p>" + PFS.esc(p.description) + "</p>" +
      '<ul class="ticks">' + p.highlights.map(function (h) { return "<li>" + PFS.esc(h) + "</li>"; }).join("") + "</ul>" +
      '<div class="product__actions">' + primary(p) + '<a class="btn btn--ghost" href="' + PFS.esc(p.detailPage) + '">Product details</a>' +
      (p.repo ? '<a class="btn btn--ghost" href="' + PFS.esc(p.repo) + '" target="_blank" rel="noopener">GitHub' + PFS.icons.ext + "</a>" : "") + "</div></div></article>"
    );
  }

  function row(p) {
    var ok = p.status === "available";
    return (
      '<article class="prow" data-reveal><a href="' + PFS.esc(p.detailPage) + '" tabindex="-1" aria-hidden="true">' + PFS.picture(p.banner, p.bannerWidths, "", { sizes: "(min-width:860px) 40vw, 100vw" }) + "</a>" +
      "<div><p class=\"product__cat\">" + PFS.esc(p.category) + "</p><h2>" + PFS.esc(p.name) + '</h2><div class="product__meta"><span>' + PFS.esc(p.version) + "</span><span>" + PFS.esc(p.platformLabel) + "</span></div>" +
      "<p>" + PFS.esc(p.description) + '</p><ul class="tags">' + p.tags.map(function (t) { return '<li class="tag">' + PFS.esc(t) + "</li>"; }).join("") + "</ul></div>" +
      '<div>' + (ok ? '<a class="btn btn--solid" href="' + PFS.esc(p.detailPage) + '">Get software' + PFS.icons.arrow + "</a>" : '<span class="btn" aria-disabled="true">Coming soon</span>') + "</div></article>"
    );
  }

  PFS.json("data/products.json").then(function (d) {
    if (home) { home.innerHTML = d.products.map(homeItem).join(""); PFS.reveal(home); }
    if (list) {
      list.innerHTML = d.products.map(row).join("");
      var n = document.getElementById("product-count");
      if (n) n.textContent = d.products.length + " products · " + d.products.filter(function (p) { return p.status === "available"; }).length + " available";
      PFS.reveal(list);
    }
  }).catch(function () {
    var t = home || list;
    t.innerHTML = '<p class="muted">Products could not be loaded right now. Go straight to <a class="link" href="GitSyncPro.html">GitSync Pro</a> or <a class="link" href="pptx-to-pdf.html">PPTX to PDF Merger</a>.</p>';
  });
})();
