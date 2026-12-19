(function () {
  "use strict";

  var MS_DAY = 86400000;
  var form = document.getElementById("noticeForm");
  var formError = document.getElementById("formError");
  var startDateEl = document.getElementById("startDate");
  var noticeLengthEl = document.getElementById("noticeLength");
  var noticeUnitEl = document.getElementById("noticeUnit");
  var includeStartEl = document.getElementById("includeStart");
  var proposedLastDayEl = document.getElementById("proposedLastDay");
  var leaveAdjustEl = document.getElementById("leaveAdjust");
  var monthlySalaryEl = document.getElementById("monthlySalary");
  var divisorEl = document.getElementById("divisor");
  var lastDayDateEl = document.getElementById("lastDayDate");
  var lastDayWeekdayEl = document.getElementById("lastDayWeekday");
  var noticeSummaryEl = document.getElementById("noticeSummary");
  var firstFreeEl = document.getElementById("firstFree");
  var daysToGoEl = document.getElementById("daysToGo");
  var workingDaysLeftEl = document.getElementById("workingDaysLeft");
  var buyoutBox = document.getElementById("buyoutBox");
  var earlyDateLabel = document.getElementById("earlyDateLabel");
  var buyoutAmount = document.getElementById("buyoutAmount");
  var buyoutDetail = document.getElementById("buyoutDetail");
  var copyPlanButton = document.getElementById("copyPlan");
  var copyStatus = document.getElementById("copyStatus");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-days]"));
  var fields = [startDateEl, noticeLengthEl, proposedLastDayEl, leaveAdjustEl, monthlySalaryEl, divisorEl];

  var dateLong = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  var dateShort = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  var weekdayLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
  var numberFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  var inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  var lastPlanText = "";
  var copyTimer = 0;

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

  function addDays(date, amount) {
    return new Date(date.getTime() + amount * MS_DAY);
  }

  function isWeekday(date) {
    var day = date.getUTCDay();
    return day !== 0 && day !== 6;
  }

  function nextWeekday(date) {
    var candidate = addDays(date, 1);
    while (!isWeekday(candidate)) candidate = addDays(candidate, 1);
    return candidate;
  }

  function countWeekdaysInclusive(from, to) {
    if (from > to) return 0;
    var count = 0;
    for (var day = from; day <= to; day = addDays(day, 1)) {
      if (isWeekday(day)) count++;
    }
    return count;
  }

  function countWeekdaysAfter(fromExclusive, toInclusive) {
    var count = 0;
    for (var day = addDays(fromExclusive, 1); day <= toInclusive; day = addDays(day, 1)) {
      if (isWeekday(day)) count++;
    }
    return count;
  }

  function nthWorkingDay(start, count, includeStart) {
    var day = includeStart ? start : addDays(start, 1);
    var remaining = count;
    var guard = 0;
    while (guard < 6000) {
      if (isWeekday(day)) {
        remaining--;
        if (remaining === 0) return day;
      }
      day = addDays(day, 1);
      guard++;
    }
    return null;
  }

  function formatNumber(value) {
    return numberFormatter.format(value);
  }

  function formatINR(value) {
    return inrFormatter.format(Math.max(0, Math.round(value)));
  }

  function shortUnit(count, workingDays) {
    if (workingDays) return count === 1 ? "working day" : "working days";
    return count === 1 ? "day" : "days";
  }

  function setInvalid(list) {
    for (var i = 0; i < fields.length; i++) fields[i].removeAttribute("aria-invalid");
    for (var j = 0; j < list.length; j++) list[j].field.setAttribute("aria-invalid", "true");
  }

  function clearSummary(message) {
    lastDayDateEl.textContent = "—";
    lastDayWeekdayEl.textContent = message || "Check the fields and try again.";
    noticeSummaryEl.textContent = "—";
    firstFreeEl.textContent = "—";
    daysToGoEl.textContent = "—";
    workingDaysLeftEl.textContent = "—";
    buyoutBox.hidden = true;
    buyoutAmount.classList.remove("is-note");
    copyPlanButton.disabled = true;
    lastPlanText = "";
  }

  function render() {
    var errors = [];
    var start = parseISODate(startDateEl.value);
    if (!start) {
      errors.push({ field: startDateEl, message: "Choose a valid date for when your notice starts." });
    }

    var length = Number(noticeLengthEl.value);
    if (!noticeLengthEl.value.trim() || !Number.isFinite(length) || !Number.isInteger(length) || length < 1 || length > 730) {
      errors.push({ field: noticeLengthEl, message: "Enter a whole notice period between 1 and 730." });
    }

    var unit = noticeUnitEl.value;
    if (unit === "weeks" && Number.isFinite(length) && length > 104) {
      errors.push({ field: noticeLengthEl, message: "Enter a notice period of 104 weeks or less." });
    }

    var proposedRaw = proposedLastDayEl.value;
    var proposed = proposedRaw ? parseISODate(proposedRaw) : null;
    if (proposedRaw && !proposed) {
      errors.push({ field: proposedLastDayEl, message: "Choose a valid proposed last working day, or clear that field." });
    }

    var leaveRaw = leaveAdjustEl.value.trim();
    var leave = leaveRaw === "" ? 0 : Number(leaveRaw);
    if (!Number.isFinite(leave) || leave < 0 || leave > 730) {
      errors.push({ field: leaveAdjustEl, message: "Leave to set off should be between 0 and 730 days." });
    }

    var salaryRaw = monthlySalaryEl.value.trim();
    var salary = salaryRaw === "" ? null : Number(salaryRaw);
    if (salary !== null && (!Number.isFinite(salary) || salary < 0)) {
      errors.push({ field: monthlySalaryEl, message: "Enter a monthly salary of 0 or more, or leave it blank." });
    }

    var divisorRaw = divisorEl.value.trim();
    var divisor = Number(divisorRaw);
    if (salary !== null && (!divisorRaw || !Number.isFinite(divisor) || divisor <= 0 || divisor > 366)) {
      errors.push({ field: divisorEl, message: "Enter a daily rate divisor between 1 and 366." });
    }

    setInvalid(errors);
    for (var c = 0; c < chips.length; c++) {
      var pressed = unit === "calendar-days" && Number(noticeLengthEl.value) === Number(chips[c].dataset.days);
      chips[c].setAttribute("aria-pressed", String(pressed));
    }

    if (errors.length) {
      formError.textContent = errors.map(function (item) { return item.message; }).join(" ");
      clearSummary("Check the fields and try again.");
      return;
    }
    formError.textContent = "";

    var includeStart = includeStartEl.checked;
    var lastDay;
    var noticeText;
    if (unit === "working-days") {
      lastDay = nthWorkingDay(start, length, includeStart);
      noticeText = formatNumber(length) + " working " + (length === 1 ? "day" : "days") + " (Mon–Fri)";
    } else {
      var calendarDays = unit === "weeks" ? length * 7 : length;
      lastDay = addDays(start, includeStart ? calendarDays - 1 : calendarDays);
      noticeText = unit === "weeks"
        ? formatNumber(length) + (length === 1 ? " week" : " weeks") + " (" + formatNumber(calendarDays) + " calendar days)"
        : formatNumber(length) + " calendar " + (length === 1 ? "day" : "days");
    }

    if (!lastDay) {
      formError.textContent = "That notice period is too long to calculate. Try a smaller number.";
      clearSummary("That notice period is too long.");
      return;
    }

    var dayOfWeek = lastDay.getUTCDay();
    var weekend = dayOfWeek === 0 || dayOfWeek === 6;
    var lastDayNotes = [weekdayLong.format(lastDay)];
    if (weekend) lastDayNotes.push("falls on a weekend — check whether HR moves it");
    if (includeStart) lastDayNotes.push("start date counted as day 1");

    var firstFree = nextWeekday(lastDay);
    var today = parseISODate(localTodayISO());
    var dayDifference = Math.round((lastDay - today) / MS_DAY);
    var daysToGoText = dayDifference > 0
      ? formatNumber(dayDifference) + (dayDifference === 1 ? " day" : " days")
      : dayDifference === 0 ? "Today" : "Already passed";
    var workingLeftText;
    if (dayDifference < 0) {
      workingLeftText = "Last day passed";
    } else {
      var weekdaysLeft = countWeekdaysInclusive(today, lastDay);
      workingLeftText = weekdaysLeft + (weekdaysLeft === 1 ? " day" : " days");
    }

    lastDayDateEl.textContent = dateLong.format(lastDay);
    lastDayWeekdayEl.textContent = lastDayNotes.join(" · ");
    noticeSummaryEl.textContent = noticeText;
    firstFreeEl.textContent = dateShort.format(firstFree);
    daysToGoEl.textContent = daysToGoText;
    workingDaysLeftEl.textContent = workingLeftText;
    copyPlanButton.disabled = false;

    var planLines = [
      "Desk Hours — Notice Period Planner",
      "Notice starts: " + dateLong.format(start),
      "Notice period: " + noticeText + (includeStart ? " (start date counted as day 1)" : ""),
      "Last working day: " + dateLong.format(lastDay) + " (" + weekdayLong.format(lastDay) + ")",
      "First weekday free: " + dateLong.format(firstFree),
      "Days from today: " + daysToGoText,
      "Mon–Fri days left: " + workingLeftText
    ];

    if (proposed) {
      buyoutBox.hidden = false;
      earlyDateLabel.textContent = dateShort.format(proposed);
      buyoutAmount.classList.remove("is-note");
      planLines.push("Proposed earlier last day: " + dateShort.format(proposed));

      if (proposed >= lastDay) {
        buyoutAmount.textContent = "No shortfall";
        buyoutAmount.classList.add("is-note");
        buyoutDetail.textContent = proposed > lastDay
          ? "That's after your calculated last working day, so no buyout is needed."
          : "That matches your calculated last working day, so no shortfall.";
        planLines.push("Buyout: no shortfall.");
      } else {
        var workingNotice = unit === "working-days";
        var shortfall = workingNotice
          ? countWeekdaysAfter(proposed, lastDay)
          : Math.round((lastDay - proposed) / MS_DAY);
        var effective = Math.max(0, shortfall - leave);
        var shortText = workingNotice ? shortUnit(shortfall, true) : shortUnit(shortfall, false);
        var effectiveText = workingNotice ? shortUnit(effective, true) : shortUnit(effective, false);
        var shortfallSummary = formatNumber(shortfall) + " " + shortText + " short";
        if (leave > 0) {
          shortfallSummary += " − " + formatNumber(leave) + " leave set off = " + formatNumber(effective) + " " + effectiveText;
        }

        if (effective === 0) {
          buyoutAmount.textContent = "Covered";
          buyoutAmount.classList.add("is-note");
          buyoutDetail.textContent = shortfallSummary + ". Your leave set-off covers the shortfall.";
          planLines.push("Buyout estimate: covered by leave set-off (" + shortfallSummary + ").");
        } else if (salary !== null) {
          var estimate = effective * salary / divisor;
          buyoutAmount.textContent = formatINR(estimate);
          buyoutDetail.textContent = shortfallSummary + " × " + formatINR(salary) + " ÷ " + formatNumber(divisor) + ". Estimate only.";
          planLines.push("Buyout estimate: " + formatINR(estimate) + " (" + shortfallSummary + " × " + formatINR(salary) + " ÷ " + formatNumber(divisor) + ").");
          // Trigger donation toast after effective notice period calculation
          window.deskHours.showDonationToast();
        } else {
          buyoutAmount.textContent = formatNumber(effective) + " " + effectiveText + " short";
          buyoutAmount.classList.add("is-note");
          buyoutDetail.textContent = (leave > 0 ? shortfallSummary + ". " : "") + "Add a monthly salary to see the buyout amount, or check how your policy prorates it.";
          planLines.push("Buyout shortfall: " + shortfallSummary + " (no salary entered).");
        }
      }
    } else {
      buyoutBox.hidden = true;
      buyoutAmount.classList.remove("is-note");
    }

    planLines.push("Estimate only. Check your company policy before relying on these dates or figures.");
    lastPlanText = planLines.join("\n");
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

  copyPlanButton.addEventListener("click", function () {
    if (!lastPlanText) return;
    window.clearTimeout(copyTimer);
    var promise;
    if (navigator.clipboard && window.isSecureContext) {
      promise = navigator.clipboard.writeText(lastPlanText);
    } else {
      try {
        fallbackCopy(lastPlanText);
        promise = Promise.resolve();
      } catch (error) {
        promise = Promise.reject(error);
      }
    }
    promise.then(function () {
      copyStatus.textContent = "Plan copied.";
    }).catch(function () {
      copyStatus.textContent = "Couldn't copy — check your clipboard permission.";
    }).then(function () {
      copyTimer = window.setTimeout(function () {
        copyStatus.textContent = "";
      }, 4000);
    });
  });

  for (var i = 0; i < chips.length; i++) {
    chips[i].addEventListener("click", function () {
      noticeLengthEl.value = this.dataset.days;
      noticeUnitEl.value = "calendar-days";
      render();
    });
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);

  startDateEl.value = localTodayISO();
  render();
})();
