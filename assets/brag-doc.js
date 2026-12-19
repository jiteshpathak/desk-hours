(function () {
  "use strict";

  var STORAGE_KEY = "desk-hours-brag-doc";
  var MAX_TEXT = 1000;
  var MAX_IMPACT = 600;

  var CATEGORIES = [
    { value: "delivered", label: "Shipped or delivered" },
    { value: "improved", label: "Fixed or improved" },
    { value: "helped", label: "Helped someone" },
    { value: "learned", label: "Learned something" },
    { value: "recognised", label: "Got recognised" },
    { value: "other", label: "Something else" }
  ];
  var CATEGORY_VALUES = CATEGORIES.map(function (item) { return item.value; });

  var PROMPTS = [
    "What did you finish recently that future-you will be glad to remember?",
    "What went better than expected this month?",
    "What did you fix that used to annoy someone every week?",
    "Who did you help, and what changed because of it?",
    "What can you do now that you couldn't do three months ago?",
    "What did a colleague or manager thank you for?",
    "What boring job did you make a little less boring?",
    "What did you say no to so the important work could happen?",
    "What small thing did you ship that you kept putting off?",
    "Where did you make a decision that saved someone time?",
    "What did you learn the hard way, and what would you tell the next person?",
    "What would you want on your side of a promotion conversation?"
  ];

  var form = document.getElementById("bragForm");
  var formError = document.getElementById("formError");
  var formStatus = document.getElementById("formStatus");
  var winText = document.getElementById("winText");
  var winImpact = document.getElementById("winImpact");
  var winCategory = document.getElementById("winCategory");
  var winDate = document.getElementById("winDate");
  var promptText = document.getElementById("promptText");
  var nextPrompt = document.getElementById("nextPrompt");
  var summaryMeta = document.getElementById("summaryMeta");
  var summaryPreview = document.getElementById("summaryPreview");
  var copySummary = document.getElementById("copySummary");
  var downloadSummary = document.getElementById("downloadSummary");
  var exportStatus = document.getElementById("exportStatus");
  var logHeading = document.getElementById("logHeading");
  var logCount = document.getElementById("logCount");
  var logList = document.getElementById("logList");
  var logStatus = document.getElementById("logStatus");
  var clearAll = document.getElementById("clearAll");
  var storageWarning = document.getElementById("storageWarning");
  var clearDialog = document.getElementById("clearDialog");
  var clearCount = document.getElementById("clearCount");
  var cancelClear = document.getElementById("cancelClear");
  var confirmClear = document.getElementById("confirmClear");

  var dateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  var longDateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  var monthFormatter = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  var entries = loadEntries();
  var promptOffset = 0;
  var exportTimer = 0;
  var lastMarkdown = "";

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function localTodayISO() {
    var now = new Date();
    return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
  }

  function parseISODate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
    var parts = value.split("-").map(Number);
    var date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (date.getUTCFullYear() !== parts[0] || date.getUTCMonth() !== parts[1] - 1 || date.getUTCDate() !== parts[2]) return null;
    return date;
  }

  function categoryLabel(value) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].value === value) return CATEGORIES[i].label;
    }
    return "Something else";
  }

  function cleanEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    var text = typeof raw.text === "string" ? raw.text.trim() : "";
    var impact = typeof raw.impact === "string" ? raw.impact.trim() : "";
    var date = typeof raw.date === "string" ? raw.date : "";
    if (!text || text.length > MAX_TEXT || impact.length > MAX_IMPACT || !parseISODate(date)) return null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
      date: date,
      category: CATEGORY_VALUES.indexOf(raw.category) !== -1 ? raw.category : "other",
      text: text,
      impact: impact,
      createdAt: typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) ? raw.createdAt : 0
    };
  }

  function loadEntries() {
    var raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      storageWarning.hidden = false;
      return [];
    }
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      var cleaned = [];
      for (var i = 0; i < parsed.length; i++) {
        var item = cleanEntry(parsed[i]);
        if (item) cleaned.push(item);
      }
      return cleaned;
    } catch (error) {
      return [];
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      storageWarning.hidden = true;
    } catch (error) {
      storageWarning.hidden = false;
    }
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "entry-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function sortedEntries() {
    return entries.slice().sort(function (a, b) {
      if (a.date === b.date) return b.createdAt - a.createdAt;
      return a.date < b.date ? 1 : -1;
    });
  }

  function collapse(text) {
    return text.replace(/\s+/g, " ").trim();
  }

  function snippet(text) {
    var flat = collapse(text);
    return flat.length > 42 ? flat.slice(0, 42).trim() + "…" : flat;
  }

  function entryWord(count) {
    return count === 1 ? "entry" : "entries";
  }

  function promptIndex() {
    var now = new Date();
    var start = Date.UTC(now.getFullYear(), 0, 0);
    var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var day = Math.round((today - start) / 86400000);
    return (day + promptOffset) % PROMPTS.length;
  }

  function showPrompt() {
    promptText.textContent = PROMPTS[promptIndex()];
  }

  function buildSummaryMarkdown() {
    var sorted = sortedEntries();
    if (!sorted.length) return "";
    var groups = CATEGORIES.map(function (category) {
      return {
        label: category.label,
        items: sorted.filter(function (entry) { return entry.category === category.value; })
      };
    }).filter(function (group) { return group.items.length > 0; });

    var lines = [
      "# Brag doc",
      "",
      "_" + sorted.length + " " + entryWord(sorted.length) + " · Generated " + longDateFormatter.format(parseISODate(localTodayISO())) + "_",
      ""
    ];
    groups.forEach(function (group) {
      lines.push("## " + group.label, "");
      group.items.forEach(function (entry) {
        var line = "- **" + dateFormatter.format(parseISODate(entry.date)) + "** — " + collapse(entry.text);
        if (entry.impact) line += " Impact: " + collapse(entry.impact);
        lines.push(line);
      });
      lines.push("");
    });
    return lines.join("\n").trimEnd() + "\n";
  }

  function renderSummary() {
    var sorted = sortedEntries();
    lastMarkdown = buildSummaryMarkdown();
    var hasEntries = sorted.length > 0;
    copySummary.disabled = !hasEntries;
    downloadSummary.disabled = !hasEntries;

    summaryMeta.textContent = hasEntries
      ? sorted.length + " " + entryWord(sorted.length) + " saved, grouped by kind of win. Newest first inside each group."
      : "Nothing logged yet. Your summary will appear here, grouped by kind of win.";

    summaryPreview.textContent = "";
    if (!hasEntries) {
      var empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Start with one thing from this week, even a small one. The summary writes itself as you go.";
      summaryPreview.appendChild(empty);
      return;
    }

    CATEGORIES.forEach(function (category) {
      var items = sorted.filter(function (entry) { return entry.category === category.value; });
      if (!items.length) return;

      var group = document.createElement("section");
      group.className = "preview-group";
      var heading = document.createElement("h3");
      heading.textContent = category.label;
      var count = document.createElement("span");
      count.textContent = String(items.length);
      heading.appendChild(count);
      group.appendChild(heading);

      var list = document.createElement("ul");
      items.forEach(function (entry) {
        var item = document.createElement("li");
        var date = document.createElement("span");
        date.className = "preview-date";
        date.textContent = dateFormatter.format(parseISODate(entry.date));
        item.appendChild(date);

        var text = document.createElement("p");
        text.className = "preview-text";
        text.textContent = entry.text;
        item.appendChild(text);

        if (entry.impact) {
          var impact = document.createElement("p");
          impact.className = "preview-impact";
          var impactLabel = document.createElement("span");
          impactLabel.textContent = "Impact: ";
          impact.appendChild(impactLabel);
          impact.appendChild(document.createTextNode(entry.impact));
          item.appendChild(impact);
        }
        list.appendChild(item);
      });
      group.appendChild(list);
      summaryPreview.appendChild(group);
    });
  }

  function renderLog() {
    var sorted = sortedEntries();
    logCount.textContent = sorted.length + " " + entryWord(sorted.length);
    clearAll.disabled = sorted.length === 0;
    logList.textContent = "";

    if (!sorted.length) {
      var empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Nothing here yet. Add a win above and it will show up in this list, saved for next time.";
      logList.appendChild(empty);
      return;
    }

    var months = {};
    sorted.forEach(function (entry) {
      var key = entry.date.slice(0, 7);
      if (!months[key]) months[key] = [];
      months[key].push(entry);
    });

    Object.keys(months).sort().reverse().forEach(function (key) {
      var group = document.createElement("section");
      group.className = "month-group";
      var heading = document.createElement("h3");
      heading.textContent = monthFormatter.format(parseISODate(key + "-01"));
      group.appendChild(heading);

      months[key].forEach(function (entry) {
        var item = document.createElement("article");
        item.className = "log-item";

        var date = document.createElement("p");
        date.className = "log-date";
        var time = document.createElement("time");
        time.dateTime = entry.date;
        time.textContent = dateFormatter.format(parseISODate(entry.date));
        date.appendChild(time);
        item.appendChild(date);

        var body = document.createElement("div");
        body.className = "log-body";
        var tag = document.createElement("p");
        tag.className = "log-tag";
        tag.textContent = categoryLabel(entry.category);
        body.appendChild(tag);

        var text = document.createElement("p");
        text.className = "log-text";
        text.textContent = entry.text;
        body.appendChild(text);

        if (entry.impact) {
          var impact = document.createElement("p");
          impact.className = "log-impact";
          var impactLabel = document.createElement("span");
          impactLabel.textContent = "Impact: ";
          impact.appendChild(impactLabel);
          impact.appendChild(document.createTextNode(entry.impact));
          body.appendChild(impact);
        }
        item.appendChild(body);

        var remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-button";
        remove.setAttribute("aria-label", "Remove entry from " + longDateFormatter.format(parseISODate(entry.date)) + ": " + snippet(entry.text));
        remove.textContent = "Remove";
        remove.addEventListener("click", function () {
          removeEntry(entry.id);
        });
        item.appendChild(remove);

        group.appendChild(item);
      });
      logList.appendChild(group);
    });
  }

  function renderAll() {
    renderSummary();
    renderLog();
  }

  function clearFieldErrors() {
    formError.textContent = "";
    winText.removeAttribute("aria-invalid");
    winImpact.removeAttribute("aria-invalid");
    winDate.removeAttribute("aria-invalid");
  }

  function removeEntry(id) {
    entries = entries.filter(function (entry) { return entry.id !== id; });
    saveEntries();
    renderAll();
    formStatus.textContent = "";
    exportStatus.textContent = "";
    logStatus.textContent = "Entry removed.";
    logHeading.focus();
  }

  function doClearAll() {
    entries = [];
    saveEntries();
    renderAll();
    formStatus.textContent = "";
    exportStatus.textContent = "";
    logStatus.textContent = "All entries cleared from this browser.";
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      area.remove();
    }
    if (!copied) throw new Error("Copy failed");
  }

  var inputIds = [winText, winImpact, winCategory, winDate];
  for (var i = 0; i < inputIds.length; i++) {
    inputIds[i].addEventListener("input", function () {
      clearFieldErrors();
      if (formStatus.textContent) formStatus.textContent = "";
    });
    inputIds[i].addEventListener("change", function () {
      clearFieldErrors();
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearFieldErrors();
    formStatus.textContent = "";
    exportStatus.textContent = "";

    var text = winText.value.trim();
    var impact = winImpact.value.trim();
    var dateValue = winDate.value;
    var errors = [];

    if (!text) {
      errors.push({ field: winText, message: "Write one line about what you did." });
    } else if (text.length > MAX_TEXT) {
      errors.push({ field: winText, message: "Keep the win under " + MAX_TEXT + " characters." });
    }
    if (impact.length > MAX_IMPACT) {
      errors.push({ field: winImpact, message: "Keep impact or proof under " + MAX_IMPACT + " characters." });
    }
    if (!parseISODate(dateValue)) {
      errors.push({ field: winDate, message: "Choose a valid date for when this happened." });
    }

    if (errors.length) {
      formError.textContent = errors.map(function (item) { return item.message; }).join(" ");
      errors.forEach(function (item) { item.field.setAttribute("aria-invalid", "true"); });
      errors[0].field.focus();
      return;
    }

    entries.push({
      id: makeId(),
      date: dateValue,
      category: CATEGORY_VALUES.indexOf(winCategory.value) !== -1 ? winCategory.value : "other",
      text: text,
      impact: impact,
      createdAt: Date.now()
    });
    saveEntries();
    renderAll();

    form.reset();
    winDate.value = localTodayISO();
    winCategory.value = "delivered";
    logStatus.textContent = "";
    formStatus.textContent = "Saved to this browser's brag doc.";
    winText.focus();
  });

  nextPrompt.addEventListener("click", function () {
    promptOffset = (promptOffset + 1) % PROMPTS.length;
    showPrompt();
  });

  copySummary.addEventListener("click", function () {
    if (!lastMarkdown) return;
    window.clearTimeout(exportTimer);
    var promise;
    if (navigator.clipboard && window.isSecureContext) {
      promise = navigator.clipboard.writeText(lastMarkdown);
    } else {
      try {
        fallbackCopy(lastMarkdown);
        promise = Promise.resolve();
      } catch (error) {
        promise = Promise.reject(error);
      }
    }
    promise.then(function () {
      exportStatus.textContent = "Summary copied as Markdown.";
    }).catch(function () {
      exportStatus.textContent = "Couldn't copy — check your clipboard permission, or download the .md file instead.";
    }).then(function () {
      exportTimer = window.setTimeout(function () {
        exportStatus.textContent = "";
      }, 5000);
    });
  });

  downloadSummary.addEventListener("click", function () {
    if (!lastMarkdown) return;
    window.clearTimeout(exportTimer);
    var blob = new Blob([lastMarkdown], { type: "text/markdown;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "brag-doc-" + localTodayISO() + ".md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    // Trigger donation toast after a concrete helpful action
    window.deskHours.showDonationToast();
  });

  clearAll.addEventListener("click", function () {
    if (!entries.length) return;
    clearCount.textContent = entries.length === 1
      ? "There is 1 entry saved in this browser."
      : "There are " + entries.length + " entries saved in this browser.";
    if (typeof clearDialog.showModal === "function") {
      clearDialog.showModal();
    } else if (window.confirm("Clear every entry? This removes all saved entries from this browser.")) {
      doClearAll();
      logHeading.focus();
    }
  });

  cancelClear.addEventListener("click", function () {
    clearDialog.close();
  });

  confirmClear.addEventListener("click", function () {
    doClearAll();
    clearDialog.close();
    logHeading.focus();
  });

  clearDialog.addEventListener("click", function (event) {
    if (event.target === clearDialog) clearDialog.close();
  });

  winDate.value = localTodayISO();
  showPrompt();
  renderAll();
})();
