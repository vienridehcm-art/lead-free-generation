/* Lead-Free Generation — shared site script (10 Dec 2026).
   Works with JS off: content is visible by default and the contact form
   falls back to its plain POST action (which returns you to the page with a confirmation). */
(function () {
  "use strict";

  /* ---------- mobile menu (two levels) ---------- */
  var menuBtn = document.querySelector(".menu-btn"),
      mobileMenu = document.getElementById("mobile-menu");
  function closeMenu() {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Ouvrir le menu");
  }
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    });
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { closeMenu(); if (menuBtn) menuBtn.focus(); }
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

  /* ---------- contact form: preset + submit ---------- */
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
    /* thank-you / failure after the plain-POST redirect back here
       (?sent=1 / ?send=failed from /api/contact) */
    var sent = null, sendFailed = null;
    try {
      var qs = new URLSearchParams(window.location.search);
      sent = qs.get("sent");
      sendFailed = qs.get("send");
    } catch (e) {}
    if (sent === "1") {
      var thanks = document.getElementById("form-sent");
      if (thanks) thanks.hidden = false;
      showToast("Merci — votre message a été envoyé.");
    }
    if (sendFailed === "failed") {
      var errBox0 = document.getElementById("form-error");
      if (errBox0) { errBox0.hidden = false; errBox0.setAttribute("tabindex", "-1"); errBox0.focus(); }
    }
    /* Submit via fetch when JS is available: immediate feedback while the
       form service answers. No-JS browsers still use the plain
       POST redirect above, so the form keeps working with JS off. */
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
      if (btn) { btn.disabled = true; btn.textContent = "Envoi en cours…"; }
      if (status) { status.textContent = "Envoi de votre message…"; status.hidden = false; }
      /* After 60s with no answer, say so — but never abort: the
         submission may still complete server-side, and failing early
         risks a duplicate if the visitor resubmits. */
      slowTimer = setTimeout(function () {
        if (status && submitting) status.textContent = "Envoi toujours en cours — le service de formulaire répond lentement. Veuillez patienter encore un peu.";
      }, 60000);
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { "Accept": "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("Form HTTP " + res.status);
          return res;
        })
        .then(function () {
          clearTimeout(slowTimer);
          submitting = false;
          if (status) status.hidden = true;
          if (thanksBox) thanksBox.hidden = false;
          form.reset();
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
          showToast("Merci — votre message a été envoyé.");
          if (thanksBox && thanksBox.scrollIntoView) { try { thanksBox.scrollIntoView({ block: "nearest" }); } catch (e) {} }
        })
        .catch(function () {
          clearTimeout(slowTimer);
          submitting = false;
          if (status) status.hidden = true;
          if (errBox) { errBox.hidden = false; errBox.setAttribute("tabindex", "-1"); errBox.focus(); }
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
        });
    });
  }

  /* ---------- newsletter form (footer) ---------- */
  /* Posts to /api/contact with intent=newsletter; the function replies
     ?subscribed=1 (not ?sent=1) so this never shows the contact form's
     thank-you box. With JS off the plain POST still works and the
     redirect lands on #newsletter. */
  var NEWSLETTER_THANKS = "Merci — votre demande d'inscription a été envoyée.";
  var nlForm = document.getElementById("newsletter-form");
  if (nlForm) {
    var subbed = null;
    try { subbed = new URLSearchParams(window.location.search).get("subscribed"); } catch (e) {}
    if (subbed === "1") {
      var nlThanks = document.getElementById("newsletter-sent");
      if (nlThanks) nlThanks.hidden = false;
      showToast(NEWSLETTER_THANKS);
    }
    nlForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      fetch(nlForm.action, { method: "POST", body: new FormData(nlForm), headers: { "Accept": "application/json" } })
        .then(function (res) { if (!res.ok) throw new Error("Form HTTP " + res.status); return res; })
        .then(function () {
          var t2 = document.getElementById("newsletter-sent");
          if (t2) t2.hidden = false;
          nlForm.reset();
          showToast(NEWSLETTER_THANKS);
        })
        .catch(function () { nlForm.submit(); });
    });
  }

  /* ---------- site search (/search/?q=) ---------- */
  /* The index URL comes from window.LFG_SEARCH_INDEX, set by the page
     template (assets/search-index.<lang>.json). Search is client-side
     only: with JS off the search page explains that and links to the
     sitemap instead. */
  var SEARCH_STRINGS = {
    noResults: "Aucun résultat trouvé. Essayez un autre mot, ou parcourez le plan du site.",
    resultsFor: "résultats pour",
    resultFor: "résultat pour",
    resultsFew: "résultats pour",
    pluralRule: "binary"
  };
  /* Plural rule for the results count. "binary" (default): 1 singular,
     else plural. "ru": 1 singular, 2-4 few, 5+ plural. "ar": 1 singular,
     2 dual, 3-10 plural, 11+ singular. resultsFew is only read when the
     rule is "ru" or "ar", so its English literal is never displayed. */
  function pluralResults(n) {
    var r = SEARCH_STRINGS.pluralRule;
    if (r === "ru") return n === 1 ? SEARCH_STRINGS.resultFor
      : (n >= 2 && n <= 4 ? SEARCH_STRINGS.resultsFew : SEARCH_STRINGS.resultsFor);
    if (r === "ar") return n === 1 ? SEARCH_STRINGS.resultFor
      : (n === 2 ? SEARCH_STRINGS.resultsFew
      : (n >= 3 && n <= 10 ? SEARCH_STRINGS.resultsFor : SEARCH_STRINGS.resultFor));
    return n === 1 ? SEARCH_STRINGS.resultFor : SEARCH_STRINGS.resultsFor;
  }
  var searchResults = document.getElementById("search-results"),
      searchStatus = document.getElementById("search-status"),
      searchInput = document.getElementById("search-page-q");
  function searchSnippet(entry, q) {
    var hay = (entry.lede || "") + " " + (entry.text || "");
    var i = hay.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return entry.lede || "";
    var start = Math.max(0, i - 60);
    return (start > 0 ? "… " : "") + hay.slice(start, start + 200) +
           (start + 200 < hay.length ? " …" : "");
  }
  function runSearch(q) {
    if (!searchResults || !window.LFG_SEARCH_INDEX) return;
    if (searchInput) searchInput.value = q;
    if (!q) return;
    fetch(window.LFG_SEARCH_INDEX).then(function (res) { return res.json(); }).then(function (entries) {
      var words = q.toLowerCase().split(/\s+/).filter(Boolean);
      var hits = entries.filter(function (e) {
        var hay = ((e.title || "") + " " + (e.lede || "") + " " + (e.text || "")).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      });
      var n = hits.length;
      if (searchStatus) {
        searchStatus.textContent = n === 0 ? SEARCH_STRINGS.noResults
          : n + " " + pluralResults(n) +
            " \u201c" + q + "\u201d.";
      }
      searchResults.innerHTML = "";
      if (!n) return;
      var ul = document.createElement("ul");
      ul.className = "search-list";
      hits.forEach(function (e) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = e.url; a.textContent = e.title;
        var p = document.createElement("p");
        p.className = "search-snippet"; p.textContent = searchSnippet(e, q);
        li.appendChild(a); li.appendChild(p); ul.appendChild(li);
      });
      searchResults.appendChild(ul);
    }).catch(function () {
      if (searchStatus) searchStatus.textContent = SEARCH_STRINGS.noResults;
    });
  }
  if (searchResults) {
    var q0 = "";
    try { q0 = new URLSearchParams(window.location.search).get("q") || ""; } catch (e) {}
    runSearch(q0.trim());
  }

  /* ---------- updates library filters (/updates/) ---------- */
  /* Buttons carry data-filter-topic (all/invitations/solving/other);
     the month <select> and every <li> carry data-month. Filtering is
     client-side; with JS off the full list simply shows. */
  var filters = document.getElementById("updates-filters");
  if (filters) {
    var updatesList = document.getElementById("updates-list");
    var monthSel = document.getElementById("updates-month");
    var topic = "all", month = "all";
    function applyFilters() {
      if (!updatesList) return;
      updatesList.querySelectorAll("li[data-topic]").forEach(function (li) {
        var okTopic = topic === "all" || li.getAttribute("data-topic") === topic;
        var okMonth = month === "all" || li.getAttribute("data-month") === month;
        li.hidden = !(okTopic && okMonth);
      });
    }
    filters.querySelectorAll("[data-filter-topic]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        topic = btn.getAttribute("data-filter-topic");
        filters.querySelectorAll("[data-filter-topic]").forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        applyFilters();
      });
    });
    if (monthSel) monthSel.addEventListener("change", function () { month = monthSel.value; applyFilters(); });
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
