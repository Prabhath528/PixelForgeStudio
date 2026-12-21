/* Resume dialog, copy buttons, inquiry composer */
(function () {
  "use strict";
  var PFS = window.PFS;

  /* generic dialog open/close with focus return + scroll lock via native <dialog> */
  PFS.openDialog = function (dlg, opener) {
    if (!dlg || dlg.open) return;
    dlg._opener = opener || document.activeElement;
    dlg.showModal();
    if (PFS.lenis) PFS.lenis.stop();
  };
  PFS.closeDialog = function (dlg) { if (dlg && dlg.open) dlg.close(); };
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-close]");
    if (c) { PFS.closeDialog(c.closest("dialog")); return; }
    var d = e.target;
    if (d.tagName === "DIALOG" && d.classList.contains("modal")) {
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    }
  });
  document.addEventListener("close", function (e) {
    if (e.target.tagName !== "DIALOG") return;
    if (PFS.lenis && !document.querySelector("dialog[open]") && !document.documentElement.classList.contains("menu-open")) PFS.lenis.start();
    var o = e.target._opener; if (o && o.focus) o.focus();
  }, true);

  /* resume */
  var rd = document.getElementById("resume-dialog");
  if (rd) {
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-open-resume]");
      if (b) { e.preventDefault(); PFS.openDialog(rd, b); }
    });
    var tabs = rd.querySelectorAll("[data-rtab]");
    var panes = rd.querySelectorAll("[data-rpane]");
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        var k = t.getAttribute("data-rtab");
        tabs.forEach(function (x) { x.setAttribute("aria-pressed", x === t ? "true" : "false"); });
        panes.forEach(function (p) { p.hidden = p.getAttribute("data-rpane") !== k; });
        if (k === "pdf") {
          var o = rd.querySelector("object[data-src]");
          if (o && !o.getAttribute("data")) o.setAttribute("data", o.getAttribute("data-src"));
        }
      });
    });
  }

  /* copy-to-clipboard */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (!b) return;
    var text = document.getElementById(b.getAttribute("data-copy"));
    text = text ? text.textContent.trim() : "";
    var done = function (ok) {
      var old = b.getAttribute("data-label") || b.textContent;
      b.setAttribute("data-label", old);
      b.textContent = ok ? "Copied" : "Press Ctrl+C";
      b.classList.toggle("copied", ok);
      setTimeout(function () { b.textContent = old; b.classList.remove("copied"); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (x) {}
      document.body.removeChild(ta); done(ok);
    }
  });

  /* inquiry composer — builds a message and hands it to the visitor's own WhatsApp / mail app.
     Nothing is sent from this page, so no success state is ever shown for a "submission". */
  var form = document.getElementById("compose");
  if (form) {
    var out = form.querySelector("[aria-live]");
    var WA = form.getAttribute("data-wa"), MAIL = form.getAttribute("data-mail");
    var build = function () {
      var f = new FormData(form);
      var name = (f.get("name") || "").toString().trim(), email = (f.get("email") || "").toString().trim();
      var type = (f.get("type") || "").toString(), msg = (f.get("message") || "").toString().trim();
      var lines = ["Hello Pixel Forge Studio,", "", "I'd like to discuss a project.", ""];
      if (name) lines.push("Name: " + name);
      if (email) lines.push("Reply to: " + email);
      if (type) lines.push("Project type: " + type);
      if (msg) lines.push("", msg);
      return { name: name, text: lines.join("\n"), type: type };
    };
    var check = function () {
      if (!form.checkValidity()) { form.reportValidity(); return false; }
      return true;
    };
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    form.querySelector("[data-send=wa]").addEventListener("click", function () {
      if (!check()) return;
      window.open(WA + "?text=" + encodeURIComponent(build().text), "_blank", "noopener");
      PFS.toast(out, "Opening WhatsApp — press send there to deliver your message.");
    });
    form.querySelector("[data-send=mail]").addEventListener("click", function () {
      if (!check()) return;
      var b = build();
      window.location.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Project inquiry" + (b.type ? " — " + b.type : "") + (b.name ? " — " + b.name : "")) + "&body=" + encodeURIComponent(b.text);
      PFS.toast(out, "Opening your email app — press send there to deliver your message.");
    });
  }
})();
