/* Lead-Free Generation — shared site script (10 Dec 2026).
   Works with JS off: content is visible by default and the contact form
   falls back to its plain POST action (FormSubmit confirmation page). */
(function () {
  "use strict";

  /* ---------- mobile menu (two levels) ---------- */
  var menuBtn = document.querySelector(".menu-btn"),
      mobileMenu = document.getElementById("mobile-menu");
  function closeMenu() {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
  }
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeMenu();
    });
  }
  /* mobile submenu toggle */
  document.querySelectorAll(".mm-sub-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sub = document.getElementById(btn.getAttribute("aria-controls"));
      if (!sub) return;
      var open = sub.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  /* desktop submenu toggle (hover/focus also open it via CSS) */
  document.querySelectorAll(".sub-btn").forEach(function (btn) {
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var wrap = btn.closest(".has-sub");
      if (!wrap) return;
      var open = wrap.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (ev) {
    document.querySelectorAll(".has-sub.open").forEach(function (wrap) {
      if (!wrap.contains(ev.target)) {
        wrap.classList.remove("open");
        var b = wrap.querySelector(".sub-btn");
        if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  });

  /* ---------- toast ---------- */
  var toast = document.getElementById("toast"), toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 5000);
  }

  /* ---------- contact form: preset + FormSubmit ---------- */
  var AS_MAP = {
    partner: "Country partner applicant",
    "country-partner": "Country partner applicant",
    funder: "Funder / sponsor",
    knowledge: "Expert / researcher",
    contributor: "Expert / researcher",
    "knowledge-contributor": "Expert / researcher",
    policy: "International organisation — policy / partnership",
    media: "Media"
  };
  function applyAsParam() {
    var as = null;
    try { as = new URLSearchParams(window.location.search).get("as"); } catch (e) {}
    if (!as) {
      var hash = window.location.hash || "", qi = hash.indexOf("?");
      if (qi >= 0) {
        try { as = new URLSearchParams(hash.slice(qi + 1)).get("as"); } catch (e) {}
      }
    }
    if (!as || !AS_MAP[as]) return;
    var sel = document.getElementById("c-cat");
    if (sel) sel.value = AS_MAP[as];
  }
  applyAsParam();
  window.addEventListener("hashchange", applyAsParam);

  var form = document.getElementById("contact-form");
  if (form) {
    /* _next: send the visitor back to this page with ?sent=1 so we can
       show the on-page thank-you. Built in JS so each page returns to
       itself (home, /contact/, /get-involved/partner/, ...). */
    var nextInput = document.createElement("input");
    nextInput.type = "hidden";
    nextInput.name = "_next";
    try {
      var u = new URL(window.location.href);
      u.searchParams.set("sent", "1");
      nextInput.value = u.toString();
    } catch (e) {
      nextInput.value = window.location.href.split("#")[0] + "?sent=1";
    }
    form.appendChild(nextInput);
    /* thank-you after FormSubmit redirects back here */
    var sent = null;
    try { sent = new URLSearchParams(window.location.search).get("sent"); } catch (e) {}
    if (sent === "1") {
      var thanks = document.getElementById("form-sent");
      if (thanks) thanks.hidden = false;
      showToast("Thank you — your message has been sent.");
    }
    /* Submit via fetch when JS is available: immediate feedback while the
       (slow) form service answers. No-JS browsers still use the plain
       POST + _next redirect above, so the form keeps working with JS off. */
    var btn = document.getElementById("form-submit-btn"),
        status = document.getElementById("form-status"),
        errBox = document.getElementById("form-error"),
        thanksBox = document.getElementById("form-sent"),
        submitting = false, slowTimer = null;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (submitting) return;
      submitting = true;
      if (errBox) errBox.hidden = true;
      if (thanksBox) thanksBox.hidden = true;
      var origLabel = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      if (status) { status.textContent = "Sending your message…"; status.hidden = false; }
      /* After 60s with no answer, say so — but never abort: the
         submission may still complete server-side, and failing early
         risks a duplicate if the visitor resubmits. */
      slowTimer = setTimeout(function () {
        if (status && submitting) status.textContent = "Still sending — the form service is responding slowly. Please wait a little longer.";
      }, 60000);
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { "Accept": "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("FormSubmit HTTP " + res.status);
          return res;
        })
        .then(function () {
          clearTimeout(slowTimer);
          submitting = false;
          if (status) status.hidden = true;
          if (thanksBox) thanksBox.hidden = false;
          form.reset();
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
          showToast("Thank you — your message has been sent.");
          if (thanksBox && thanksBox.scrollIntoView) { try { thanksBox.scrollIntoView({ block: "nearest" }); } catch (e) {} }
        })
        .catch(function () {
          clearTimeout(slowTimer);
          submitting = false;
          if (status) status.hidden = true;
          if (errBox) errBox.hidden = false;
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
        });
    });
  }

  /* ---------- reveal on scroll (visible by default; JS only animates) ---------- */
  function revealAll() {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.05, rootMargin: "0px 0px 500px 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
    window.addEventListener("load", function () { setTimeout(revealAll, 1000); });
    setTimeout(revealAll, 3500);
  } else {
    revealAll();
  }
  window.addEventListener("beforeprint", revealAll);
})();
