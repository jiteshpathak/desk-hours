(function () {
  "use strict";

  var dateEl = document.getElementById("todayDate");
  var timeEl = document.getElementById("localTime");
  var noteEl = document.getElementById("daypartNote");
  var scene = document.getElementById("windowScene");
  var trackFill = document.getElementById("workdayFill");
  var trackPin = document.getElementById("workdayPin");
  var trackCaption = document.getElementById("workdayCaption");
  var dailyNoteEl = document.getElementById("dailyNote");
  var noteDayEl = document.getElementById("noteDay");

  var dateFormatter = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
  var timeFormatter = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
  var weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: "long" });

  var dayNotes = [
    "You are allowed to close the laptop at a normal hour.",
    "A slower reply is still a reply.",
    "Not every meeting needs your best sentence.",
    "Take the lunch break. The inbox will keep.",
    "Done and slightly rough beats perfect and imaginary.",
    "You can ask the question you think everyone else already knows.",
    "One small thing written down is worth ten remembered.",
    "Leaving on time is not a lack of ambition.",
    "A blank calendar slot is part of the work.",
    "You don't have to finish the whole week today.",
    "Some days, keeping the lights on is the achievement.",
    "Drink some water. Then send the email.",
    "Your worth is not a sprint velocity.",
    "Tomorrow's version of you will thank you for stopping."
  ];

  function dayOfYear(date) {
    var start = Date.UTC(date.getFullYear(), 0, 0);
    var today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((today - start) / 86400000);
  }

  function readTime(now) {
    var minutes = now.getHours() * 60 + now.getMinutes();
    var weekend = now.getDay() === 0 || now.getDay() === 6;
    var hours = now.getHours() + now.getMinutes() / 60;
    var daypart = hours < 5 ? "night" : hours < 9 ? "dawn" : hours < 17 ? "day" : hours < 20 ? "dusk" : "night";
    var period;

    if (weekend) {
      if (hours < 5) {
        period = "A weekend night. The desk can wait until morning.";
      } else if (hours < 12) {
        period = "The desk can wait. It's the weekend.";
      } else if (hours < 18) {
        period = "Weekend afternoon. Nothing here is due.";
      } else {
        period = "Weekend evening. Put the phone face down for a bit.";
      }
    } else if (hours < 5) {
      period = "Very late. Whatever it is, it will look different in the morning.";
    } else if (hours < 9) {
      period = "Early. The day hasn't asked anything of you yet.";
    } else if (hours < 12) {
      period = "Fresh page. Start with the smallest true thing.";
    } else if (hours < 14) {
      period = "Lunch o'clock. Really, step away for a bit.";
    } else if (hours < 17) {
      period = "The afternoon slump is normal. Stretch your shoulders.";
    } else if (hours < 18) {
      period = "Nearly there. Start collecting your things.";
    } else if (hours < 22) {
      period = "Off the clock. It can wait until tomorrow.";
    } else {
      period = "Late evening. Close the laptop; tomorrow can have it.";
    }

    var progress = 0;
    var caption;
    if (weekend) {
      caption = "No 9 to 6 today — it's the weekend.";
    } else if (minutes < 9 * 60) {
      caption = "The 9 to 6 stretch hasn't started yet.";
    } else if (minutes >= 18 * 60) {
      progress = 100;
      caption = "The 9 to 6 stretch is done for today.";
    } else {
      progress = Math.min(100, Math.max(0, ((minutes - 540) / 540) * 100));
      var left = 18 * 60 - minutes;
      var leftHours = Math.floor(left / 60);
      var leftMinutes = left % 60;
      var leftText = leftHours > 0
        ? leftHours + "h" + (leftMinutes ? " " + leftMinutes + "m" : "")
        : leftMinutes + "m";
      caption = leftText + " of the 9 to 6 stretch left. Not that anyone's counting.";
    }

    return {
      daypart: daypart,
      weekend: weekend,
      note: period,
      progress: progress,
      caption: caption
    };
  }

  function formatTime(now) {
    return timeFormatter.format(now)
      .replace(/\u202f/g, " ")
      .replace(/\b(AM|PM)\b/g, function (match) { return match.toLowerCase(); });
  }

  function placeOrb(sceneEl, daypart, now) {
    if (!sceneEl) return;
    var hours = now.getHours() + now.getMinutes() / 60;
    if (daypart === "night" || hours >= 20 || hours < 5) {
      sceneEl.style.setProperty("--orb-x", "70%");
      sceneEl.style.setProperty("--orb-y", "24%");
      return;
    }
    var daylight = Math.min(1, Math.max(0, (hours - 6) / 14));
    var x = 12 + daylight * 76;
    var y = 58 - Math.sin(Math.PI * daylight) * 40;
    sceneEl.style.setProperty("--orb-x", x.toFixed(1) + "%");
    sceneEl.style.setProperty("--orb-y", y.toFixed(1) + "%");
  }

  function render() {
    var now = new Date();
    var time = readTime(now);

    if (dateEl) dateEl.textContent = dateFormatter.format(now).replace(",", "");
    if (timeEl) timeEl.textContent = formatTime(now);
    if (noteEl) noteEl.textContent = time.note;
    if (scene) {
      scene.dataset.daypart = time.daypart;
      placeOrb(scene, time.daypart, now);
    }
    if (trackFill) trackFill.style.setProperty("--work-fill", time.progress.toFixed(1) + "%");
    if (trackFill && trackFill.parentElement) trackFill.parentElement.style.setProperty("--work-fill", time.progress.toFixed(1) + "%");
    if (trackPin) trackPin.hidden = time.weekend;
    if (trackCaption) trackCaption.textContent = time.caption;

    if (dailyNoteEl) {
      var noteIndex = (dayOfYear(now) + now.getFullYear()) % dayNotes.length;
      dailyNoteEl.textContent = dayNotes[noteIndex];
    }
    if (noteDayEl) noteDayEl.textContent = weekdayFormatter.format(now) + "'s note";
  }

  render();
  window.setInterval(render, 30000);
})();
