(function () {
  "use strict";

  var form = document.getElementById("salaryForm");
  var formError = document.getElementById("formError");
  var emptyResult = document.getElementById("emptyResult");
  var result = document.getElementById("result");

  var inr = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  var NEW_SLABS = [
    [400000, 0],
    [800000, 0.05],
    [1200000, 0.10],
    [1600000, 0.15],
    [2000000, 0.20],
    [2400000, 0.25],
    [Infinity, 0.30]
  ];
  var OLD_SLABS = [
    [250000, 0],
    [500000, 0.05],
    [1000000, 0.20],
    [Infinity, 0.30]
  ];

  function formatINR(value) {
    return inr.format(Math.max(0, Math.round(Number.isFinite(value) ? value : 0)));
  }

  function readNumber(id) {
    var value = document.getElementById(id).value;
    if (value === null || String(value).trim() === "") return NaN;
    return Number(value);
  }

  function slabTax(taxable, slabs) {
    var tax = 0;
    var previous = 0;
    for (var i = 0; i < slabs.length; i++) {
      var limit = slabs[i][0];
      var rate = slabs[i][1];
      if (taxable > previous) {
        tax += (Math.min(taxable, limit) - previous) * rate;
      }
      previous = limit;
      if (taxable <= limit) break;
    }
    return Math.max(0, tax);
  }

  function surchargeRate(regime, taxable) {
    if (taxable > 50000000) return regime === "old" ? 0.37 : 0.25;
    if (taxable > 20000000) return 0.25;
    if (taxable > 10000000) return 0.15;
    if (taxable > 5000000) return 0.10;
    return 0;
  }

  function taxAtThreshold(regime, threshold) {
    var slabs = regime === "new" ? NEW_SLABS : OLD_SLABS;
    // At a surcharge threshold the higher rate does not apply yet, so the
    // rate used here is the rate on the previous band (or zero at ₹50L).
    return slabTax(threshold, slabs) * (1 + surchargeRate(regime, threshold));
  }

  // Income tax plus surcharge, before the 4% health and education cess.
  function taxBeforeCess(taxable, regime) {
    if (!Number.isFinite(taxable) || taxable <= 0) return 0;

    if (regime === "new") {
      if (taxable <= 1200000) return 0;
    } else if (taxable <= 500000) {
      return 0;
    }

    var slabs = regime === "new" ? NEW_SLABS : OLD_SLABS;
    var tax = slabTax(taxable, slabs);

    if (regime === "new") {
      // Marginal relief just above the ₹12L rebate threshold: tax can't
      // exceed the income that sits above ₹12L.
      tax = Math.min(tax, taxable - 1200000);
    }

    var rate = surchargeRate(regime, taxable);
    if (rate > 0) {
      var thresholds = regime === "old"
        ? [5000000, 10000000, 20000000, 50000000]
        : [5000000, 10000000, 20000000];
      var threshold = 0;
      for (var i = thresholds.length - 1; i >= 0; i--) {
        if (taxable > thresholds[i]) {
          threshold = thresholds[i];
          break;
        }
      }
      // Marginal relief around the surcharge band: tax plus surcharge can't
      // exceed the tax at the threshold plus the income above it.
      tax = Math.min(tax * (1 + rate), taxAtThreshold(regime, threshold) + (taxable - threshold));
    }

    return tax;
  }

  function incomeTax(taxable, regime) {
    return taxBeforeCess(taxable, regime) * 1.04;
  }

  function splitOffer(ctc, variablePct, basicPct, hraPct, pfMode) {
    var variable = ctc * variablePct / 100;
    var fixedCost = Math.max(0, ctc - variable);
    var basicRate = basicPct / 100;
    var fixedGross = fixedCost;
    var employerPf = 0;
    var gratuity = 0;
    var basic = 0;

    for (var i = 0; i < 60; i++) {
      basic = fixedGross * basicRate;
      var pfWage = pfMode === "ceiling" ? Math.min(basic, 180000) : basic;
      employerPf = pfWage * 0.12;
      gratuity = basic * (15 / 26) / 12; // monthly basic x 15/26
      var next = fixedCost - employerPf - gratuity;
      if (Math.abs(next - fixedGross) < 0.01) {
        fixedGross = next;
        break;
      }
      fixedGross = next;
    }

    basic = fixedGross * basicRate;
    var pfWageFinal = pfMode === "ceiling" ? Math.min(basic, 180000) : basic;
    employerPf = pfWageFinal * 0.12;
    gratuity = basic * (15 / 26) / 12;
    var hra = basic * hraPct / 100;
    var special = fixedGross - basic - hra;

    return {
      ctc: ctc,
      variable: variable,
      fixedCost: fixedCost,
      fixedGross: fixedGross,
      basic: basic,
      hra: hra,
      special: special,
      employerPf: employerPf,
      employeePf: employerPf,
      gratuity: gratuity
    };
  }

  function readInputs() {
    return {
      ctc: readNumber("annualCtc"),
      variablePct: readNumber("variablePct"),
      basicPct: readNumber("basicPct"),
      hraPct: readNumber("hraPct"),
      pfMode: document.getElementById("pfMode").value,
      professionalTax: readNumber("professionalTax"),
      rent: readNumber("monthlyRent") || 0,
      metro: document.getElementById("metroCity").checked,
      invest80c: readNumber("invest80c") || 0,
      invest80d: readNumber("invest80d") || 0
    };
  }

  function validate(input) {
    if (!Number.isFinite(input.ctc) || input.ctc <= 0) return "Enter an annual CTC above ₹0.";
    if (input.ctc > 1000000000) return "That CTC is larger than this estimate handles. Enter a value up to ₹100 crore.";
    if (!Number.isFinite(input.variablePct) || input.variablePct < 0 || input.variablePct > 80) {
      return "Variable pay should be between 0% and 80% of CTC.";
    }
    if (!Number.isFinite(input.basicPct) || input.basicPct < 20 || input.basicPct > 60) {
      return "Basic should be between 20% and 60% of fixed pay.";
    }
    if (!Number.isFinite(input.hraPct) || input.hraPct < 0 || input.hraPct > 100) {
      return "HRA should be between 0% and 100% of Basic.";
    }
    if (input.pfMode !== "actual" && input.pfMode !== "ceiling") return "Choose a valid PF basis.";
    if (!Number.isFinite(input.professionalTax) || input.professionalTax < 0 || input.professionalTax > 2500) {
      return "Professional tax should be between ₹0 and ₹2,500 a month.";
    }
    if (!Number.isFinite(input.rent) || input.rent < 0) return "Rent should be zero or more.";
    if (!Number.isFinite(input.invest80c) || input.invest80c < 0) return "80C investments should be zero or more.";
    if (!Number.isFinite(input.invest80d) || input.invest80d < 0) return "80D health insurance should be zero or more.";
    return "";
  }

  function calculate(input) {
    var split = splitOffer(input.ctc, input.variablePct, input.basicPct, input.hraPct, input.pfMode);
    if (split.special < -0.5) {
      return { error: "Basic plus HRA is more than fixed pay. Lower Basic or HRA a little." };
    }
    split.special = Math.max(0, split.special);

    var annualFixed = split.fixedGross;
    var annualEmployeePf = split.employeePf;
    var annualPtPaid = input.professionalTax * 12;
    var metroRate = input.metro ? 0.5 : 0.4;
    var rentAnnual = input.rent * 12;
    var hraExemption = rentAnnual > 0
      ? Math.max(0, Math.min(split.hra, rentAnnual - split.basic * 0.1, split.basic * metroRate))
      : 0;
    var deduction80c = Math.min(150000, input.invest80c + annualEmployeePf);
    var deduction80d = Math.min(150000, input.invest80d);
    var taxableNew = Math.max(0, annualFixed - 75000);
    var taxableOld = Math.max(0, annualFixed - 50000 - hraExemption - annualPtPaid - deduction80c - deduction80d);
    var taxNew = incomeTax(taxableNew, "new");
    var taxOld = incomeTax(taxableOld, "old");
    var monthlyFixed = annualFixed / 12;
    var monthlyPf = annualEmployeePf / 12;
    var annualBankNew = annualFixed - annualEmployeePf - annualPtPaid - taxNew;
    var annualBankOld = annualFixed - annualEmployeePf - annualPtPaid - taxOld;
    var monthlyBankNew = annualBankNew / 12;
    var monthlyBankOld = annualBankOld / 12;

    return {
      split: split,
      annualFixed: annualFixed,
      annualEmployeePf: annualEmployeePf,
      monthlyFixed: monthlyFixed,
      monthlyPf: monthlyPf,
      annualPtPaid: annualPtPaid,
      hraExemption: hraExemption,
      deduction80c: deduction80c,
      deduction80d: deduction80d,
      taxableNew: taxableNew,
      taxableOld: taxableOld,
      taxNew: taxNew,
      taxOld: taxOld,
      annualBankNew: annualBankNew,
      annualBankOld: annualBankOld,
      monthlyBankNew: monthlyBankNew,
      monthlyBankOld: monthlyBankOld
    };
  }

  function setText(id, value) {
    var node = document.getElementById(id);
    if (node && node.textContent !== value) node.textContent = value;
  }

  function renderBreakdown(calc) {
    var list = document.getElementById("annualBreakdown");
    list.replaceChildren();
    var s = calc.split;
    var rows = [
      ["Basic salary", "Annual core pay", s.basic, ""],
      ["HRA", "House rent allowance", s.hra, ""],
      ["Special allowance", "Balancing fixed component", s.special, ""],
      ["Employer PF", "Retirement, not monthly cash", s.employerPf, "is-retiral"],
      ["Gratuity provision", "Retirement, not monthly cash", s.gratuity, "is-retiral"],
      ["Variable pay", "Paid separately, before tax", s.variable, "is-variable"],
      ["Total annual CTC", "All components together", s.ctc, "is-total"]
    ];

    for (var i = 0; i < rows.length; i++) {
      var row = document.createElement("div");
      if (rows[i][3]) row.className = rows[i][3];
      var dt = document.createElement("dt");
      dt.textContent = rows[i][0];
      var note = document.createElement("span");
      note.textContent = rows[i][1];
      dt.appendChild(note);
      var dd = document.createElement("dd");
      dd.textContent = formatINR(rows[i][2]);
      row.append(dt, dd);
      list.appendChild(row);
    }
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

    var calc = calculate(input);
    if (calc.error) {
      formError.textContent = calc.error;
      result.hidden = true;
      emptyResult.hidden = false;
      return;
    }
    formError.textContent = "";

    var newCard = document.getElementById("newCard");
    var oldCard = document.getElementById("oldCard");
    var newWins = calc.monthlyBankNew > calc.monthlyBankOld + 0.5;
    var oldWins = calc.monthlyBankOld > calc.monthlyBankNew + 0.5;
    newCard.classList.toggle("is-better", newWins);
    oldCard.classList.toggle("is-better", oldWins);
    document.getElementById("newBadge").hidden = !newWins;
    document.getElementById("oldBadge").hidden = !oldWins;

    setText("resultMeta", "Based on " + formatINR(input.ctc) + " annual CTC and " + formatINR(calc.annualFixed) + " fixed pay before retirals.");
    setText("newInHand", formatINR(calc.monthlyBankNew));
    setText("oldInHand", formatINR(calc.monthlyBankOld));
    setText("newAnnual", formatINR(calc.annualBankNew));
    setText("oldAnnual", formatINR(calc.annualBankOld));
    setText("newTax", formatINR(calc.taxNew));
    setText("oldTax", formatINR(calc.taxOld));
    setText("newPf", formatINR(calc.annualEmployeePf));
    setText("oldPf", formatINR(calc.annualEmployeePf));
    setText("newPt", formatINR(calc.annualPtPaid));
    setText("oldPt", formatINR(calc.annualPtPaid));

    var diff = Math.abs(calc.monthlyBankNew - calc.monthlyBankOld);
    var verdict = document.getElementById("verdict");
    verdict.replaceChildren();
    if (diff <= 0.5) {
      verdict.textContent = "Both regimes leave about the same monthly bank credit on these numbers.";
    } else {
      verdict.append(document.createTextNode((newWins ? "The New regime" : "The Old regime") + " leaves "));
      var strong = document.createElement("strong");
      strong.textContent = formatINR(Math.round(diff));
      verdict.appendChild(strong);
      verdict.appendChild(document.createTextNode(" more each month on these numbers."));
    }
    setText("verdictNote", "Old-regime estimate includes " + formatINR(calc.hraExemption) + " HRA exemption and " + formatINR(calc.deduction80c + calc.deduction80d) + " under 80C and 80D. Flat monthly figures shown are rounded.");

    renderBreakdown(calc);
    emptyResult.hidden = true;
    result.hidden = false;
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  render();
})();
