/* Blog: listing, article rendering, related articles, home insights — all from data/blogs.json */
(function () {
  "use strict";
  var PFS = window.PFS;
  var SITE = "https://pixelforgestudioprabhath.netlify.app/";
  var list = document.getElementById("blog-list");
  var article = document.getElementById("article");
  var latest = document.getElementById("latest-insights");
  if (!list && !article && !latest) return;

  var readTime = function (p) {
    var m = String(p.readTime || "").match(/\d+/);
    if (m) return parseInt(m[0], 10) + " min read";
    var words = 0; (p.content || []).forEach(function (b) { words += String(b.text || "").split(/\s+/).length; });
    return Math.max(1, Math.round(words / 210)) + " min read";
  };
  var href = function (p) { return "blog-post.html?id=" + p.id; };
  var cover = function (p, sizes) {
    return '<img src="' + PFS.esc(p.coverImage) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-cover>';
  };
  function guardCovers(root) {
    root.querySelectorAll("img[data-cover]").forEach(function (img) {
      img.addEventListener("error", function () { img.style.display = "none"; }, { once: true });
    });
  }
  var meta = function (p) {
    return '<div class="bmeta"><span class="cat">' + PFS.esc(p.category) + "</span><span>" + PFS.esc(p.date) + "</span><span>" + PFS.esc(readTime(p)) + "</span></div>";
  };

  PFS.json("data/blogs.json").then(function (posts) {
    posts = posts.slice();
    if (list) renderList(posts);
    if (article) renderArticle(posts);
    if (latest) renderLatest(posts);
  }).catch(function () {
    var t = list || article || latest;
    t.innerHTML = '<p class="bempty">Articles could not be loaded right now. Please try again shortly.</p>';
  });

  function renderList(posts) {
    var fbar = document.getElementById("blog-filters"), active = "all";
    var cats = []; posts.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
    fbar.innerHTML = '<button type="button" data-c="all" aria-pressed="true">All</button>' + cats.map(function (c) { return '<button type="button" data-c="' + PFS.esc(c) + '" aria-pressed="false">' + PFS.esc(c) + "</button>"; }).join("");
    function draw() {
      var items = posts.filter(function (p) { return active === "all" || p.category === active; });
      if (!items.length) { list.innerHTML = '<p class="bempty">No articles in this category yet.</p>'; return; }
      var f = items[0], rest = items.slice(1);
      list.innerHTML =
        '<a class="bfeature" href="' + href(f) + '" data-reveal><div class="cover">' + cover(f) + "</div><div>" + meta(f) + "<h2>" + PFS.esc(f.title) + "</h2><p class=\"muted\">" + PFS.esc(f.excerpt) + '</p><ul class="tags" style="margin-top:1.2rem">' + f.tags.map(function (t) { return '<li class="tag">' + PFS.esc(t) + "</li>"; }).join("") + "</ul></div></a>" +
        rest.map(function (p) { return '<a class="brow" href="' + href(p) + '" data-reveal><div class="cover">' + cover(p) + "</div><div>" + meta(p) + "<h3>" + PFS.esc(p.title) + "</h3><p>" + PFS.esc(p.excerpt) + "</p></div><span class=\"btn btn--ghost btn--sm\" aria-hidden=\"true\">Read" + PFS.icons.arrow + "</span></a>"; }).join("");
      guardCovers(list); PFS.reveal(list);
      var live = document.getElementById("blog-count"); if (live) live.textContent = items.length + (items.length === 1 ? " article" : " articles");
    }
    fbar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-c]"); if (!b) return;
      active = b.getAttribute("data-c");
      fbar.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      draw();
    });
    draw();
  }

  function setMeta(sel, attr, val) { var el = document.querySelector(sel); if (el) el.setAttribute(attr, val); }

  function renderArticle(posts) {
    var q = new URLSearchParams(location.search);
    var id = parseInt(q.get("id"), 10), slug = q.get("slug");
    var p = posts.filter(function (x) { return (slug && x.slug === slug) || (!isNaN(id) && x.id === id); })[0];
    if (!p) {
      article.innerHTML = '<div class="wrap page-hero"><h1>Article not found</h1><p class="lead">That article doesn’t exist or has moved.</p><a class="btn btn--solid" href="blog.html">Back to all articles</a></div>';
      document.title = "Article not found | Pixel Forge Studio";
      return;
    }
    var url = SITE + href(p);
    document.title = p.title + " | Pixel Forge Studio";
    setMeta('meta[name="description"]', "content", p.excerpt);
    setMeta('link[rel="canonical"]', "href", url);
    setMeta('meta[property="og:title"]', "content", p.title);
    setMeta('meta[property="og:description"]', "content", p.excerpt);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[property="og:image"]', "content", /^https?:/.test(p.coverImage) ? p.coverImage : SITE + "og-preview.png");
    setMeta('meta[name="twitter:title"]', "content", p.title);
    setMeta('meta[name="twitter:description"]', "content", p.excerpt);
    var ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.excerpt, image: p.coverImage, author: { "@type": "Person", name: p.author }, publisher: { "@type": "Organization", name: "Pixel Forge Studio", url: SITE }, datePublished: new Date(p.date).toString() === "Invalid Date" ? undefined : new Date(p.date).toISOString().slice(0, 10), mainEntityOfPage: url, keywords: p.tags.join(", ") });
    document.head.appendChild(ld);

    var toc = [], body = (p.content || []).map(function (b) {
      switch (b.type) {
        case "intro": return '<p class="intro">' + PFS.esc(b.text) + "</p>";
        case "heading": var id2 = "h-" + toc.length; toc.push({ id: id2, t: b.text }); return '<h2 id="' + id2 + '">' + PFS.esc(b.text) + "</h2>";
        case "code": return "<pre><code>" + PFS.esc(b.text) + "</code></pre>";
        case "closing": return '<p class="closing">' + PFS.esc(b.text) + "</p>";
        default: return "<p>" + PFS.esc(b.text) + "</p>";
      }
    }).join("");
    var related = posts.filter(function (x) { return x.id !== p.id; }).map(function (x) {
      var shared = x.tags.filter(function (t) { return p.tags.indexOf(t) > -1; }).length + (x.category === p.category ? 2 : 0);
      return { x: x, s: shared };
    }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).map(function (r) { return r.x; });
    var shareText = encodeURIComponent(p.title + " — " + url);

    article.innerHTML =
      '<div class="wrap"><header class="article__head"><nav class="crumb" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="blog.html">Blog</a></nav>' + meta(p) +
      "<h1>" + PFS.esc(p.title) + '</h1><p class="lead">' + PFS.esc(p.excerpt) + '</p><p class="small muted">By ' + PFS.esc(p.author) + "</p></header>" +
      '<div class="article__cover">' + cover(p) + "</div>" +
      '<div class="article__grid"><div class="prose" id="prose">' + body +
      '<div class="share"><span class="muted small">Share</span><a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + shareText + '">WhatsApp</a><a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url) + '">LinkedIn</a></div></div>' +
      (toc.length ? '<nav class="toc" aria-label="In this article"><strong style="color:var(--white)">In this article</strong>' + toc.map(function (t) { return '<a href="#' + t.id + '">' + PFS.esc(t.t) + "</a>"; }).join("") + "</nav>" : "") +
      "</div>" +
      (related.length ? '<section class="related" aria-labelledby="rel-h"><h2 id="rel-h">Keep reading</h2>' + related.map(function (r) { return '<a class="brow" href="' + href(r) + '"><div class="cover">' + cover(r) + "</div><div>" + meta(r) + "<h3>" + PFS.esc(r.title) + "</h3><p>" + PFS.esc(r.excerpt) + '</p></div><span class="btn btn--ghost btn--sm" aria-hidden="true">Read' + PFS.icons.arrow + "</span></a>"; }).join("") + "</section>" : "") + "</div>";
    guardCovers(article);

    var bar = document.querySelector(".progress i"), prose = document.getElementById("prose");
    function upd() {
      var r = prose.getBoundingClientRect(), h = r.height - window.innerHeight * 0.6;
      var pr = Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.3) / Math.max(1, h)));
      if (bar) bar.style.transform = "scaleX(" + pr + ")";
    }
    window.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd); upd();
    var tl = [].slice.call(article.querySelectorAll(".toc a"));
    if (tl.length && typeof window.IntersectionObserver === "function") {
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) tl.forEach(function (a) { a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id); }); });
      }, { rootMargin: "-20% 0px -70% 0px" });
      article.querySelectorAll(".prose h2").forEach(function (h) { o.observe(h); });
    }
  }

  function renderLatest(posts) {
    latest.innerHTML = posts.slice(0, 3).map(function (p) {
      return '<a class="insight" href="' + href(p) + '" data-reveal><div class="cover">' + cover(p) + "</div><div>" + '<p class="meta">' + PFS.esc(p.category) + " · " + PFS.esc(p.date) + " · " + PFS.esc(readTime(p)) + "</p><h3>" + PFS.esc(p.title) + "</h3><p>" + PFS.esc(p.excerpt) + "</p></div></a>";
    }).join("") + '<p style="padding-top:1.2rem;border-top:1px solid var(--line)"><a class="link" href="blog.html">All articles</a></p>';
    guardCovers(latest); PFS.reveal(latest);
  }
})();
