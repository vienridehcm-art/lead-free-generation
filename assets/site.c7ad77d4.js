/* Lead-Free Generation — shared site script (10 Dec 2026).
   Works with JS off: content is visible by default and the contact form
   falls back to its plain mailto action. */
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

  /* ---------- contact form: preset + mailto ---------- */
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

  function openMail(url) {
    var a = document.createElement("a");
    a.href = url; a.style.display = "none";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var cat = document.getElementById("c-cat").value,
          name = document.getElementById("c-name").value.trim(),
          email = document.getElementById("c-email").value.trim(),
          country = document.getElementById("c-country").value.trim(),
          msg = document.getElementById("c-msg").value.trim(),
          langEl = document.getElementById("c-lang"),
          lang = langEl ? langEl.value : "";
      var subject = encodeURIComponent("[Lead-Free Generation] " + cat + " — " + name + " (" + country + ")");
      var b = encodeURIComponent("From: " + name + " <" + email + ">\nCountry: " + country + "\nCategory: " + cat + "\nPreferred language: " + lang + "\n\n" + msg);
      openMail("mailto:contact@leadfreegeneration.org?subject=" + subject + "&body=" + b);
      showToast("Your email app should open — if nothing happens, write to contact@leadfreegeneration.org");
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
