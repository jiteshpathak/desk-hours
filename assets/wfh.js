(function () {
  "use strict";

  var form = document.getElementById("wfhForm");
  var formError = document.getElementById("formError");
  var emptyResult = document.getElementById("emptyResult");
  var result = document.getElementById("result");
  var copyWfhBtn = document.getElementById("copyWfhBtn");
  var copyOooBtn = document.getElementById("copyOooBtn");

  var inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  function setText(id, value) {
    var node = document.getElementById(id);
    if (node && node.textContent !== value) node.textContent = value;
  }

  function copyToClipboard(text) {
    if (!text || text.trim() === "") return false;
    navigator.clipboard.writeText(text).then(function() {
      // toast already triggered by the caller (donation toast)
      return true;
    }).catch(function() {
      // fallback for older browsers
      var textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
      } catch (ex) {
        return false;
      }
      document.body.removeChild(textarea);
      return true;
    });
  }

  function generateMessages(input) {
    var company = input.company || "your company";
    var start = input.startDate ? new Date(input.startDate) : new Date();
    var end = input.endDate ? new Date(input.endDate) : null;
    var reason = input.reason || "";
    var reasonPart = "";
    if (reason) {
      reasonPart = " — " + reason;
    }
    var dateRange = "";
    if (end && end >= start) {
      var sMonth = start.toLocaleString("default", { month: "short" });
      var sDay = start.getDate();
      var eMonth = end.toLocaleString("default", { month: "short" });
      var eDay = end.getDate();
      dateRange = "from " + sMonth + " " + sDay + " to " + eMonth + " " + eDay;
    } else {
      dateRange = start.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    }

    // WFH request message
    var wfhRequest = "Hi team,\n\nI'd like to request to work from home " + dateRange + reasonPart + ".\n\nPlease let me know if this is okay.\n\nThanks,\n[Your Name]";

    // OOO message
    var oooStart = start.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    var oooEnd = end && end >= start ? end.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "the day after";
    var oooMessage = "Hi team,\n\nI'll be out of the office " + dateRange + reasonPart + ".\n\nI'll have limited access to email and will respond when I'm back.\n\nBest,\n[Your Name]";

    return { wfhRequest: wfhRequest, oooMessage: oooMessage };
  }

  function readInputs() {
    return {
      company: document.getElementById("wfhCompany").value,
      startDate: document.getElementById("wfhStartDate").value,
      endDate: document.getElementById("wfhEndDate").value,
      reason: document.getElementById("wfhReason").value
    };
  }

  function validate(input) {
    if (!input.startDate) return "Enter a start date.";
    if (!input.company) return "Select your company.";
    return "";
  }

  function render() {
    var input = readInputs();
    var error = validate(input);
    if (error) {
      formError.textContent = error;
      result.hidden = true;
      emptyResult.hidden = false;
      return;
    }

    formError.textContent = "";
    var messages = generateMessages(input);
    setText("msgTitle", input.company ? "Your " + (input.endDate ? "Out-of-Office" : "WFH Request") : "");
    setText("msgBody", messages.oooMessage); // default to OOO, WFH btn will use wfhRequest

    emptyResult.hidden = true;
    result.hidden = false;
  }

  function triggerCopy(btn, messageType) {
    var input = readInputs();
    var messages = generateMessages(input);
    var text = messageType === "wfh" ? messages.wfhRequest : messages.oooMessage;
    var success = copyToClipboard(text);
    if (success) {
      // trigger donation toast after a useful action (OOO copy or WFH copy)
      // the toast is handled in suite.js - we just need to mark that an action happened
      // the toast will appear after the session or after specific triggers
      btn.textContent = "Copied!";
      setTimeout(function() { btn.textContent = buttonOriginalText; }, 2000);
    }
  }

  // Remember button text for reset
  copyWfhBtn._originalText = copyWfhBtn.textContent;
  copyOooBtn._originalText = copyOooBtn.textContent;

  copyWfhBtn.addEventListener("click", function() {
    triggerCopy(this, "wfh");
  });

  copyOooBtn.addEventListener("click", function() {
    triggerCopy(this, "ooo");
  });

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  render();
})();
