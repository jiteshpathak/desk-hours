(function () {
  "use strict";

  var form = document.getElementById("wfhForm");
  var formError = document.getElementById("formError");
  var emptyResult = document.getElementById("emptyResult");
  var result = document.getElementById("result");
  var copyBtn = document.getElementById("copyBtn");
  var copyBtnLabel = document.getElementById("copyBtnLabel");
  var modeInputs = Array.prototype.slice.call(document.querySelectorAll('input[name="messageMode"]'));

  var DAY_MS = 86400000;
  var dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  var fullDateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
    var parts = value.split("-");
    var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    if (
      date.getUTCFullYear() !== Number(parts[0]) ||
      date.getUTCMonth() !== Number(parts[1]) - 1 ||
      date.getUTCDate() !== Number(parts[2])
    ) return null;
    return date;
  }

  function formatDate(date, includeYear) {
    return (includeYear ? fullDateFormatter : dateFormatter).format(date);
  }

  function selectedMode() {
    var checked = modeInputs.find(function (input) { return input.checked; });
    return checked ? checked.value : "ooo";
  }

  function readInputs() {
    return {
      name: document.getElementById("msgName").value.trim(),
      leaveType: document.getElementById("msgLeaveType").value.trim() || "planned",
      startDate: document.getElementById("msgStartDate").value,
      endDate: document.getElementById("msgEndDate").value,
      reason: document.getElementById("msgReason").value.trim(),
      mode: selectedMode()
    };
  }

  function validate(input) {
    var start = parseDate(input.startDate);
    if (!input.name) return "Enter your name.";
    if (!start) return "Enter a valid start date.";
    if (input.endDate) {
      var end = parseDate(input.endDate);
      if (!end) return "Enter a valid end date.";
      if (end.getTime() < start.getTime()) return "End date cannot be before the start date.";
    }
    return "";
  }

  function generateMessage(input) {
    var start = parseDate(input.startDate);
    var end = input.endDate ? parseDate(input.endDate) : null;
    var hasRange = end && end.getTime() > start.getTime();
    var showYear = start.getUTCFullYear() !== new Date().getFullYear()
      || (hasRange && end.getUTCFullYear() !== start.getUTCFullYear());
    var startLabel = formatDate(start, showYear);
    var endLabel = hasRange ? formatDate(end, showYear) : "";
    var dayCount = hasRange ? Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1 : 1;
    var reasonPart = input.reason ? " — " + input.reason : "";

    if (input.mode === "wfh") {
      var leaveSpan = hasRange
        ? startLabel + " – " + endLabel + " (" + dayCount + " " + (dayCount === 1 ? "day" : "days") + ")"
        : startLabel;
      // Use leaveType in the "I am" position; name identifies the sender but is not repeated in the message.
      var iAm = input.leaveType ? "I am on " + input.leaveType + " leave" : "I am";
      return {
        title: "WFH / Leave message",
        text: iAm + " and will be taking leave for " + leaveSpan + reasonPart + "."
      };
    }

    var oooSpan = hasRange ? "between " + startLabel + " and " + endLabel : "on " + startLabel;
    return {
      title: "Out-of-Office reply",
      text: "Thanks for reaching out, I am on " + input.leaveType + " leave " + oooSpan + ", and will respond upon my return."
    };
  }

  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  function render() {
    var input = readInputs();
    var error = validate(input);
    if (error) {
      setText(formError, error);
      result.hidden = true;
      emptyResult.hidden = false;
      return;
    }

    setText(formError, "");
    var message = generateMessage(input);
    setText(document.getElementById("msgTitle"), message.title);
    setText(document.getElementById("msgBody"), message.text);
    setText(copyBtnLabel, "Copy message");
    emptyResult.hidden = true;
    result.hidden = false;
  }

  async function copyToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall back to the selection-based copy below.
    }
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  var copiedTimer = 0;
  copyBtn.addEventListener("click", async function () {
    var input = readInputs();
    if (validate(input)) {
      render();
      return;
    }
    var copied = await copyToClipboard(generateMessage(input).text);
    if (!copied) {
      setText(formError, "Couldn't copy automatically. Select the message above and copy it manually.");
      return;
    }
    setText(copyBtnLabel, "Copied!");
    if (window.deskHours && window.deskHours.showDonationToast) {
      window.deskHours.showDonationToast();
    }
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(function () { setText(copyBtnLabel, "Copy message"); }, 2000);
  });

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  modeInputs.forEach(function (input) {
    input.addEventListener("change", render);
  });
  render();
})();
