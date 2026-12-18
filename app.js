(function () {
  "use strict";

  var STORAGE_KEY = "tiny-call-sheet-v1";
  var L = window.CallSheetLogic;

  var state = {
    sheet: L.createEmptySheet(),
    isReadOnly: false,
    editingSceneId: null,
    editingCastId: null
  };

  var els = {
    sharedBanner: document.getElementById("sharedBanner"),
    statusMessage: document.getElementById("statusMessage"),
    editorSection: document.getElementById("editorSection"),

    shootDate: document.getElementById("shootDate"),
    shootLocation: document.getElementById("shootLocation"),
    shootCall: document.getElementById("shootCall"),

    sceneForm: document.getElementById("sceneForm"),
    sceneNumber: document.getElementById("sceneNumber"),
    sceneTime: document.getElementById("sceneTime"),
    sceneDesc: document.getElementById("sceneDesc"),
    sceneSubmitBtn: document.getElementById("sceneSubmitBtn"),
    sceneCancelBtn: document.getElementById("sceneCancelBtn"),

    pasteToggleBtn: document.getElementById("pasteToggleBtn"),
    pastePanel: document.getElementById("pastePanel"),
    pasteScenesBox: document.getElementById("pasteScenesBox"),
    pasteScenesBtn: document.getElementById("pasteScenesBtn"),
    pasteErrors: document.getElementById("pasteErrors"),

    castForm: document.getElementById("castForm"),
    castName: document.getElementById("castName"),
    castCharacter: document.getElementById("castCharacter"),
    castCallTime: document.getElementById("castCallTime"),
    castSubmitBtn: document.getElementById("castSubmitBtn"),
    castCancelBtn: document.getElementById("castCancelBtn"),

    copyShareBtn: document.getElementById("copyShareBtn"),
    printBtn: document.getElementById("printBtn"),
    clearSheetBtn: document.getElementById("clearSheetBtn"),

    viewDate: document.getElementById("viewDate"),
    viewLocation: document.getElementById("viewLocation"),
    viewCall: document.getElementById("viewCall"),
    viewScenesList: document.getElementById("viewScenesList"),
    viewCastList: document.getElementById("viewCastList")
  };

  function showStatus(message, type) {
    if (!message) {
      els.statusMessage.hidden = true;
      els.statusMessage.textContent = "";
      els.statusMessage.className = "banner no-print";
      return;
    }
    els.statusMessage.textContent = message;
    els.statusMessage.className = "banner no-print " + (type === "error" ? "banner-error" : "banner-success");
    els.statusMessage.hidden = false;
  }

  function saveToStorage() {
    if (state.isReadOnly) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.sheet));
    } catch (err) {
      showStatus("Could not save automatically to this browser.", "error");
    }
  }

  function loadFromStorage() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return L.createEmptySheet();
      var parsed = JSON.parse(raw);
      var normalized = L.normalizeSheet(parsed);
      if (!normalized) {
        showStatus("Saved data was unreadable, so a blank sheet was loaded.", "error");
        return L.createEmptySheet();
      }
      return normalized;
    } catch (err) {
      showStatus("Saved data was corrupted, so a blank sheet was loaded.", "error");
      return L.createEmptySheet();
    }
  }

  function populateShootInputs() {
    els.shootDate.value = state.sheet.shoot.date;
    els.shootLocation.value = state.sheet.shoot.location;
    els.shootCall.value = state.sheet.shoot.generalCall;
  }

  function resetSceneForm() {
    state.editingSceneId = null;
    els.sceneForm.reset();
    els.sceneSubmitBtn.textContent = "Add Scene";
    els.sceneCancelBtn.hidden = true;
  }

  function resetCastForm() {
    state.editingCastId = null;
    els.castForm.reset();
    els.castSubmitBtn.textContent = "Add Cast";
    els.castCancelBtn.hidden = true;
  }

  function createActionButton(label, className, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderScenes() {
    els.viewScenesList.textContent = "";
    var sorted = L.sortByTime(state.sheet.scenes, "time");

    if (sorted.length === 0) {
      var empty = document.createElement("p");
      empty.className = "empty-note";
      empty.textContent = "No scenes added yet.";
      els.viewScenesList.appendChild(empty);
      return;
    }

    sorted.forEach(function (scene) {
      var row = document.createElement("div");
      row.className = "sheet-item";

      var main = document.createElement("div");
      main.className = "sheet-item-main";

      var top = document.createElement("div");
      var timeSpan = document.createElement("span");
      timeSpan.className = "sheet-item-time";
      timeSpan.textContent = L.formatTime12h(scene.time);

      var titleSpan = document.createElement("span");
      titleSpan.className = "sheet-item-title";
      titleSpan.textContent = "Scene " + scene.number;

      top.appendChild(timeSpan);
      top.appendChild(titleSpan);

      var sub = document.createElement("div");
      sub.className = "sheet-item-sub";
      sub.textContent = scene.description;

      main.appendChild(top);
      main.appendChild(sub);
      row.appendChild(main);

      if (!state.isReadOnly) {
        var actions = document.createElement("div");
        actions.className = "sheet-item-actions";
        actions.appendChild(
          createActionButton("Edit", "btn btn-secondary btn-small", function () {
            state.editingSceneId = scene.id;
            els.sceneNumber.value = scene.number;
            els.sceneDesc.value = scene.description;
            els.sceneTime.value = scene.time;
            els.sceneSubmitBtn.textContent = "Save Scene";
            els.sceneCancelBtn.hidden = false;
            els.sceneNumber.focus();
          })
        );
        actions.appendChild(
          createActionButton("Delete", "btn btn-danger btn-small", function () {
            state.sheet.scenes = state.sheet.scenes.filter(function (s) {
              return s.id !== scene.id;
            });
            if (state.editingSceneId === scene.id) resetSceneForm();
            saveToStorage();
            renderCallSheet();
          })
        );
        row.appendChild(actions);
      }

      els.viewScenesList.appendChild(row);
    });
  }

  function renderCast() {
    els.viewCastList.textContent = "";
    var sorted = L.sortByTime(state.sheet.cast, "callTime");

    if (sorted.length === 0) {
      var empty = document.createElement("p");
      empty.className = "empty-note";
      empty.textContent = "No cast added yet.";
      els.viewCastList.appendChild(empty);
      return;
    }

    sorted.forEach(function (member) {
      var row = document.createElement("div");
      row.className = "sheet-item";

      var main = document.createElement("div");
      main.className = "sheet-item-main";

      var top = document.createElement("div");
      var timeSpan = document.createElement("span");
      timeSpan.className = "sheet-item-time";
      timeSpan.textContent = L.formatTime12h(member.callTime);

      var titleSpan = document.createElement("span");
      titleSpan.className = "sheet-item-title";
      titleSpan.textContent = member.name;

      top.appendChild(timeSpan);
      top.appendChild(titleSpan);

      var sub = document.createElement("div");
      sub.className = "sheet-item-sub";
      sub.textContent = "as " + member.character;

      main.appendChild(top);
      main.appendChild(sub);
      row.appendChild(main);

      if (!state.isReadOnly) {
        var actions = document.createElement("div");
        actions.className = "sheet-item-actions";
        actions.appendChild(
          createActionButton("Edit", "btn btn-secondary btn-small", function () {
            state.editingCastId = member.id;
            els.castName.value = member.name;
            els.castCharacter.value = member.character;
            els.castCallTime.value = member.callTime;
            els.castSubmitBtn.textContent = "Save Cast";
            els.castCancelBtn.hidden = false;
            els.castName.focus();
          })
        );
        actions.appendChild(
          createActionButton("Delete", "btn btn-danger btn-small", function () {
            state.sheet.cast = state.sheet.cast.filter(function (c) {
              return c.id !== member.id;
            });
            if (state.editingCastId === member.id) resetCastForm();
            saveToStorage();
            renderCallSheet();
          })
        );
        row.appendChild(actions);
      }

      els.viewCastList.appendChild(row);
    });
  }

  function renderCallSheet() {
    els.viewDate.textContent = state.sheet.shoot.date || "—";
    els.viewLocation.textContent = state.sheet.shoot.location || "—";
    els.viewCall.textContent = L.formatTime12h(state.sheet.shoot.generalCall);
    renderScenes();
    renderCast();
  }

  function applyModeUI() {
    els.sharedBanner.hidden = !state.isReadOnly;
    els.editorSection.hidden = state.isReadOnly;
    els.copyShareBtn.hidden = state.isReadOnly;
    els.clearSheetBtn.hidden = state.isReadOnly;
  }

  function loadRoute() {
    var hash = window.location.hash;
    if (hash && hash.length > 1) {
      state.isReadOnly = true;
      var result = L.decodeSheetFromHash(hash);
      if (result.ok) {
        state.sheet = result.data;
        showStatus("", "");
      } else {
        state.sheet = L.createEmptySheet();
        showStatus(result.error, "error");
      }
    } else {
      state.isReadOnly = false;
      showStatus("", "");
      state.sheet = loadFromStorage();
      populateShootInputs();
    }
    applyModeUI();
    renderCallSheet();
  }

  function handleShootInput() {
    if (state.isReadOnly) return;
    state.sheet.shoot = {
      date: els.shootDate.value.trim(),
      location: els.shootLocation.value.trim(),
      generalCall: els.shootCall.value.trim()
    };
    saveToStorage();
    renderCallSheet();
  }

  els.shootDate.addEventListener("input", handleShootInput);
  els.shootLocation.addEventListener("input", handleShootInput);
  els.shootCall.addEventListener("input", handleShootInput);

  els.sceneForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var candidate = {
      id: state.editingSceneId || L.createId(),
      number: els.sceneNumber.value.trim(),
      description: els.sceneDesc.value.trim(),
      time: els.sceneTime.value.trim()
    };

    var error = L.validateScene(candidate);
    if (error) {
      showStatus(error, "error");
      return;
    }

    if (state.editingSceneId) {
      state.sheet.scenes = state.sheet.scenes.map(function (s) {
        return s.id === state.editingSceneId ? candidate : s;
      });
      showStatus("Scene updated.", "success");
    } else {
      state.sheet.scenes.push(candidate);
      showStatus("Scene added.", "success");
    }

    resetSceneForm();
    saveToStorage();
    renderCallSheet();
  });

  els.sceneCancelBtn.addEventListener("click", resetSceneForm);

  els.pasteToggleBtn.addEventListener("click", function () {
    var isHidden = els.pastePanel.hidden;
    els.pastePanel.hidden = !isHidden;
    els.pasteToggleBtn.setAttribute("aria-expanded", String(isHidden));
  });

  els.pasteScenesBtn.addEventListener("click", function () {
    var result = L.parseSceneLines(els.pasteScenesBox.value);
    els.pasteErrors.textContent = "";

    if (result.scenes.length > 0) {
      // Append to existing scenes instead of replacing them.
      state.sheet.scenes = state.sheet.scenes.concat(result.scenes);
      saveToStorage();
      renderCallSheet();
      showStatus("Added " + result.scenes.length + " pasted scene(s).", "success");
    } else if (result.errors.length === 0) {
      showStatus("Paste at least one scene line first.", "error");
      els.pasteErrors.hidden = true;
      return;
    }

    if (result.errors.length > 0) {
      var title = document.createElement("strong");
      title.textContent = "Could not read " + result.errors.length + " line(s):";
      var list = document.createElement("ul");
      result.errors.forEach(function (err) {
        var li = document.createElement("li");
        li.textContent = "Line " + err.lineNumber + ": \"" + err.text + "\" (" + err.reason + ")";
        list.appendChild(li);
      });
      els.pasteErrors.appendChild(title);
      els.pasteErrors.appendChild(list);
      els.pasteErrors.hidden = false;
    } else {
      els.pasteErrors.hidden = true;
      els.pasteScenesBox.value = "";
    }
  });

  els.castForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var candidate = {
      id: state.editingCastId || L.createId(),
      name: els.castName.value.trim(),
      character: els.castCharacter.value.trim(),
      callTime: els.castCallTime.value.trim()
    };

    var error = L.validateCast(candidate);
    if (error) {
      showStatus(error, "error");
      return;
    }

    if (state.editingCastId) {
      state.sheet.cast = state.sheet.cast.map(function (c) {
        return c.id === state.editingCastId ? candidate : c;
      });
      showStatus("Cast member updated.", "success");
    } else {
      state.sheet.cast.push(candidate);
      showStatus("Cast member added.", "success");
    }

    resetCastForm();
    saveToStorage();
    renderCallSheet();
  });

  els.castCancelBtn.addEventListener("click", resetCastForm);

  els.copyShareBtn.addEventListener("click", function () {
    if (window.location.protocol === "file:") {
      showStatus("A share link from a file:// page won't open on another phone. Please open the deployed GitHub Pages URL to share.", "error");
      return;
    }

    var shootError = L.validateShoot(state.sheet.shoot);
    if (shootError) {
      showStatus(shootError, "error");
      return;
    }

    var baseUrl = window.location.href.split("#")[0];
    var shareUrl = baseUrl + L.encodeSheetToHash(state.sheet);

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(
        function () {
          showStatus("Share link copied! Send it to cast and crew.", "success");
        },
        function () {
          window.prompt("Copy this share link:", shareUrl);
        }
      );
    } else {
      window.prompt("Copy this share link:", shareUrl);
    }
  });

  els.printBtn.addEventListener("click", function () {
    window.print();
  });

  els.clearSheetBtn.addEventListener("click", function () {
    if (!window.confirm("Clear all shoot details, scenes, and cast?")) return;
    state.sheet = L.createEmptySheet();
    resetSceneForm();
    resetCastForm();
    populateShootInputs();
    saveToStorage();
    renderCallSheet();
    showStatus("Sheet cleared.", "success");
  });

  window.addEventListener("hashchange", loadRoute);
  loadRoute();
})();
