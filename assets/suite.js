(function () {
  "use strict";

  var root = document.documentElement;
  var themeButton = document.getElementById("themeToggle");
  var themeColor = document.getElementById("themeColor");
  var THEME_KEY = "desk-hours-theme";
  var LIGHT_COLOR = "#f3efe3";
  var DARK_COLOR = "#151d18";

  function currentTheme() {
    return root.dataset.theme === "dark" ? "dark" : "light";
  }

  function syncThemeUI() {
    var dark = currentTheme() === "dark";
    var action = dark ? "Switch to light mode" : "Switch to dark mode";
    if (themeButton) {
      themeButton.setAttribute("aria-label", action);
      themeButton.setAttribute("aria-pressed", String(dark));
      themeButton.title = action;
      var label = document.getElementById("themeToggleText");
      if (label) label.textContent = dark ? "Light mode" : "Dark mode";
    }
    if (themeColor) themeColor.content = dark ? DARK_COLOR : LIGHT_COLOR;
  }

  if (themeButton) {
    syncThemeUI();
    themeButton.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (error) {
        // The theme still works for this page view.
      }
      syncThemeUI();
    });
  }

  // One quiet global counter for the suite. It only runs on a hosted page and
  // counts once per tab session, just like the original WFO Calculator.
  var visitCount = document.getElementById("visitCount");
  async function updateVisitCount() {
    if (!visitCount) return;
    if (!/^https?:$/.test(location.protocol)) return;
    var base = "https://abacus.jasoncameron.dev";
    var namespace = "jiteshpathak-wfo-calculator";
    var key = "wfo-visits";
    var countVisit = false;
    try {
      countVisit = sessionStorage.getItem("wfo-visit-counted") !== "1";
    } catch (error) {
      countVisit = false;
    }
    async function fetchCounter(action) {
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 6000);
      try {
        return await fetch(base + "/" + action + "/" + namespace + "/" + key, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal
        });
      } finally {
        clearTimeout(timer);
      }
    }
    try {
      var response = await fetchCounter(countVisit ? "hit" : "get");
      if (response.status === 404 && !countVisit) {
        response = await fetchCounter("hit");
        countVisit = true;
      }
      if (!response.ok) return;
      var data = await response.json();
      var value = Number(data && data.value);
      if (!Number.isFinite(value)) return;
      visitCount.textContent = value.toLocaleString("en-GB") + (value === 1 ? " visit" : " visits") + " to date";
      visitCount.hidden = false;
      if (countVisit) {
        try {
          sessionStorage.setItem("wfo-visit-counted", "1");
        } catch (error) {
          // The visit counted even if the session flag could not be stored.
        }
      }
    } catch (error) {
      // Offline or blocked: stay quiet and leave the counter hidden.
    }
  }
  // Donation toast: show once per session after a concrete helpful action.
  // Triggers are called from individual tools (Brag Doc download, Notice Period
  // effective calculation, WFO compliance result render, OOO message copy).
  var donatedThisSession = false;
  function showDonationToast() {
    if (donatedThisSession) return;
    donatedThisSession = true;
    var toast = document.createElement("div");
    toast.setAttribute("role", "alert");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("aria-atomic", "true");
    toast.className = "toast";
    toast.innerHTML = [
      '<div class="toast-icon" aria-hidden="true">&#10095;</div>',
      '<div class="toast-content">',
      '<p class="toast-message">If this tool was helpful, consider buying the author a coffee:</p>',
      '<a class="toast-link" href="https://justathanks.com/jiteshpathak/" target="_blank" rel="noopener noreferrer">Just a thanks</a>',
      "</div>"
    ].join("");
    document.body.appendChild(toast);
    // auto-remove after 8 seconds
    setTimeout(function() { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 8000);
  }
  // Expose the trigger for use by tool scripts
  window.deskHours = window.deskHours || {};
  window.deskHours.showDonationToast = showDonationToast;
  updateVisitCount();
})();
