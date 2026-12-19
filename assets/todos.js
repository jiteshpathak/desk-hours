(function () {
  "use strict";

  var STORAGE_KEY = "desk-hours-todos";
  var MAX_TEXT = 180;

  var form = document.getElementById("todoForm");
  var input = document.getElementById("todoInput");
  var formError = document.getElementById("formError");
  var list = document.getElementById("todoList");
  var emptyState = document.getElementById("emptyState");
  var progressText = document.getElementById("progressText");
  var progressBar = document.getElementById("progressBar");
  var clearDoneBtn = document.getElementById("clearDone");
  var clearAllBtn = document.getElementById("clearAll");
  var copyBtn = document.getElementById("copyStandup");
  var exportStatus = document.getElementById("exportStatus");
  var preview = document.getElementById("standupPreview");
  var storageWarning = document.getElementById("storageWarning");
  var todayDate = document.getElementById("todayDate");

  var dateFormatter = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  var shortDateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

  var todos = loadTodos();
  var statusTimer = 0;

  function todayISO() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, "0");
    var d = String(now.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "todo-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function cleanTodo(raw) {
    if (!raw || typeof raw !== "object") return null;
    var text = typeof raw.text === "string" ? raw.text.trim() : "";
    if (!text || text.length > MAX_TEXT) return null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
      text: text,
      done: Boolean(raw.done),
      createdAt: typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
      date: typeof raw.date === "string" ? raw.date : todayISO()
    };
  }

  function loadTodos() {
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
        var item = cleanTodo(parsed[i]);
        if (item) cleaned.push(item);
      }
      return cleaned;
    } catch (error) {
      return [];
    }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
      storageWarning.hidden = true;
      return true;
    } catch (error) {
      storageWarning.hidden = false;
      return false;
    }
  }

  function showStatus(message) {
    exportStatus.textContent = message;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(function () {
      exportStatus.textContent = "";
    }, 2200);
  }

  function escapeText(value) {
    return String(value);
  }

  function sortedTodos() {
    return todos.slice().sort(function (a, b) {
      return a.createdAt - b.createdAt;
    });
  }

  function buildStandupText() {
    var now = new Date();
    var lines = ["Standup update (" + shortDateFormatter.format(now) + ")", ""];
    var done = todos.filter(function (t) { return t.done; });
    var next = todos.filter(function (t) { return !t.done; });

    lines.push("Done:");
    if (done.length) {
      done.forEach(function (t) { lines.push("- " + t.text); });
    } else {
      lines.push("- (nothing marked done yet)");
    }

    lines.push("");
    lines.push("Next:");
    if (next.length) {
      next.forEach(function (t) { lines.push("- " + t.text); });
    } else {
      lines.push("- (all clear)");
    }

    return lines.join("\n");
  }

  function renderPreview() {
    var done = todos.filter(function (t) { return t.done; });
    var next = todos.filter(function (t) { return !t.done; });

    preview.innerHTML = "";

    function addSection(title, items, emptyText) {
      var section = document.createElement("div");
      section.className = "standup-group";
      var h = document.createElement("h3");
      h.textContent = title;
      section.appendChild(h);
      var ul = document.createElement("ul");
      if (items.length) {
        items.forEach(function (t) {
          var li = document.createElement("li");
          li.textContent = t.text;
          ul.appendChild(li);
        });
      } else {
        var li = document.createElement("li");
        li.className = "standup-empty";
        li.textContent = emptyText;
        ul.appendChild(li);
      }
      section.appendChild(ul);
      preview.appendChild(section);
    }

    addSection("Done", done, "Nothing marked done yet.");
    addSection("Next", next, "All clear.");
  }

  function render() {
    var total = todos.length;
    var doneCount = todos.filter(function (t) { return t.done; }).length;

    todayDate.textContent = dateFormatter.format(new Date());
    progressText.textContent = doneCount + " of " + total + " done";
    var pct = total ? Math.round((doneCount / total) * 100) : 0;
    progressBar.style.width = pct + "%";
    progressBar.parentElement.setAttribute("aria-hidden", "true");

    list.innerHTML = "";
    emptyState.hidden = total !== 0;

    sortedTodos().forEach(function (todo) {
      var li = document.createElement("li");
      li.className = "todo-item" + (todo.done ? " is-done" : "");

      var label = document.createElement("label");
      label.className = "todo-check";

      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = todo.done;
      checkbox.setAttribute("data-action", "toggle");
      checkbox.setAttribute("data-id", todo.id);
      checkbox.setAttribute("aria-label", "Mark " + todo.text + " as " + (todo.done ? "not done" : "done"));

      var text = document.createElement("span");
      text.className = "todo-text";
      text.textContent = todo.text;

      label.appendChild(checkbox);
      label.appendChild(text);

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "todo-remove";
      remove.setAttribute("data-action", "remove");
      remove.setAttribute("data-id", todo.id);
      remove.setAttribute("aria-label", "Remove " + todo.text);
      remove.textContent = "Remove";

      li.appendChild(label);
      li.appendChild(remove);
      list.appendChild(li);
    });

    clearDoneBtn.disabled = doneCount === 0;
    clearAllBtn.disabled = total === 0;
    copyBtn.disabled = total === 0;
    renderPreview();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    formError.textContent = "";
    var text = input.value.trim();
    if (!text) {
      formError.textContent = "Write a small task first.";
      input.focus();
      return;
    }
    if (text.length > MAX_TEXT) {
      formError.textContent = "Keep it under " + MAX_TEXT + " characters.";
      input.focus();
      return;
    }
    todos.push({
      id: makeId(),
      text: text,
      done: false,
      createdAt: Date.now(),
      date: todayISO()
    });
    saveTodos();
    input.value = "";
    render();
    input.focus();
  });

  list.addEventListener("change", function (event) {
    var target = event.target;
    if (!target || target.getAttribute("data-action") !== "toggle") return;
    var id = target.getAttribute("data-id");
    for (var i = 0; i < todos.length; i++) {
      if (todos[i].id === id) {
        todos[i].done = target.checked;
        break;
      }
    }
    saveTodos();
    render();
  });

  list.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || target.getAttribute("data-action") !== "remove") return;
    var id = target.getAttribute("data-id");
    todos = todos.filter(function (t) { return t.id !== id; });
    saveTodos();
    render();
  });

  clearDoneBtn.addEventListener("click", function () {
    var before = todos.length;
    todos = todos.filter(function (t) { return !t.done; });
    if (todos.length !== before) {
      saveTodos();
      render();
      showStatus("Done tasks cleared.");
    }
  });

  clearAllBtn.addEventListener("click", function () {
    if (!todos.length) return;
    var ok = window.confirm("Clear all tasks from this browser? This cannot be undone.");
    if (!ok) return;
    todos = [];
    saveTodos();
    render();
    showStatus("All tasks cleared.");
    input.focus();
  });

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "absolute";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  copyBtn.addEventListener("click", async function () {
    if (!todos.length) return;
    try {
      await copyText(buildStandupText());
      showStatus("Standup update copied.");
    } catch (error) {
      showStatus("Could not copy. Please copy manually.");
    }
  });

  render();
})();
