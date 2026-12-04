/* RecruitSaaS site script. Edit the two settings below, nothing else needs changing. */
var RS_CONFIG = {
  // The Google Apps Script web app URL (ends in /exec) that writes form entries to the RecruitSaaS website leads sheet.
  FORM_ENDPOINT: "https://script.google.com/macros/s/AKfycbwiDKcrlaVVMJVjvz_SzJJnzh7BlhkKTFXnZ91OxIbsqQlctQ1pxvzGCERQHPHReV1Q/exec",
  // PLACEHOLDER: your public booking page (Calendly, Cal.com or Google appointment schedule), for example https://calendly.com/yourname/15min
  BOOKING_URL: ""
};

(function () {
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "li_fat_id", "fbclid"];

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }

  // 1. Remember where the visitor came from (first touch is kept, a new tagged visit replaces it).
  var q = new URLSearchParams(location.search);
  if (KEYS.some(function (k) { return q.get(k); })) {
    KEYS.forEach(function (k) { store("rs_" + k, q.get(k) || ""); });
    store("rs_landing_page", location.pathname);
  }
  if (!load("rs_landing_page")) store("rs_landing_page", location.pathname);
  if (!load("rs_referrer") && document.referrer && document.referrer.indexOf(location.host) < 0) store("rs_referrer", document.referrer);

  // Preselect the role when a page links with ?role=Backend
  var preRole = q.get("role");
  if (preRole) document.querySelectorAll('select[name="role"]').forEach(function (s) {
    for (var i = 0; i < s.options.length; i++) if (s.options[i].value.toLowerCase() === preRole.toLowerCase()) s.selectedIndex = i;
  });

  // 2. Fill hidden fields on every form.
  document.querySelectorAll("form.rs-form").forEach(function (f) {
    KEYS.concat(["landing_page", "referrer"]).forEach(function (k) {
      var i = f.querySelector('input[name="' + k + '"]');
      if (!i) { i = document.createElement("input"); i.type = "hidden"; i.name = k; f.appendChild(i); }
      i.value = load("rs_" + k);
    });
    var pg = f.querySelector('input[name="form_page"]');
    if (pg) pg.value = location.pathname;

    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = f.querySelector(".msg");
      if (!f.checkValidity()) { f.reportValidity(); return; }
      if (!RS_CONFIG.FORM_ENDPOINT) {
        if (msg) { msg.hidden = false; msg.textContent = "This form isn't connected yet. Add your form endpoint in assets/site.js to start receiving leads."; }
        return;
      }
      var btn = f.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending..."; }
      fetch(RS_CONFIG.FORM_ENDPOINT, { method: "POST", body: new URLSearchParams(new FormData(f)), mode: "no-cors" })
        .then(function () {
          var role = (f.querySelector('[name="role"]') || {}).value || "";
          var next = f.getAttribute("data-next") || "/thank-you/";
          location.href = next + (role ? "?role=" + encodeURIComponent(role) : "");
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = "Try again"; }
          if (msg) { msg.hidden = false; msg.textContent = "Something went wrong. Please email us instead."; }
        });
    });
  });

  // 3. Booking links and embedded calendar.
  document.querySelectorAll("[data-book]").forEach(function (a) {
    if (RS_CONFIG.BOOKING_URL) { a.href = RS_CONFIG.BOOKING_URL; a.target = "_blank"; a.rel = "noopener"; }
  });
  var cal = document.getElementById("booking");
  if (cal) {
    if (RS_CONFIG.BOOKING_URL) {
      var fr = document.createElement("iframe");
      fr.src = RS_CONFIG.BOOKING_URL; fr.title = "Book a 15-minute call"; fr.loading = "lazy";
      fr.style.cssText = "width:100%;height:720px;border:0;border-radius:12px;background:#fff";
      cal.innerHTML = ""; cal.appendChild(fr);
    }
  }

  // 4. Mobile menu.
  var m = document.querySelector(".menu"), n = document.getElementById("nav");
  if (m && n) m.addEventListener("click", function () {
    var o = n.classList.toggle("open"); m.setAttribute("aria-expanded", o ? "true" : "false");
  });
})();
