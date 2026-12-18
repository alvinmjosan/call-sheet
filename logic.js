// Pure functions for the Call Sheet app.
// Attached to window.CallSheetLogic so index.html and tests.html work without ES modules.
(function (global) {
  "use strict";

  function createId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function createEmptySheet() {
    return {
      shoot: { date: "", location: "", generalCall: "" },
      scenes: [],
      cast: []
    };
  }

  function asText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function isValidTime(timeStr) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr);
  }

  // Normalize any loaded or shared object into a safe, predictable shape.
  function normalizeSheet(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return null;
    }

    var shootRaw = raw.shoot && typeof raw.shoot === "object" ? raw.shoot : {};
    var scenesRaw = Array.isArray(raw.scenes) ? raw.scenes : [];
    var castRaw = Array.isArray(raw.cast) ? raw.cast : [];

    var scenes = [];
    for (var i = 0; i < scenesRaw.length; i++) {
      var s = scenesRaw[i];
      if (!s || typeof s !== "object") continue;
      scenes.push({
        id: asText(s.id) || createId(),
        number: asText(s.number),
        description: asText(s.description),
        time: asText(s.time)
      });
    }

    var cast = [];
    for (var j = 0; j < castRaw.length; j++) {
      var c = castRaw[j];
      if (!c || typeof c !== "object") continue;
      cast.push({
        id: asText(c.id) || createId(),
        name: asText(c.name),
        character: asText(c.character),
        callTime: asText(c.callTime)
      });
    }

    return {
      shoot: {
        date: asText(shootRaw.date),
        location: asText(shootRaw.location),
        generalCall: asText(shootRaw.generalCall)
      },
      scenes: scenes,
      cast: cast
    };
  }

  function validateShoot(shoot) {
    if (!shoot || !asText(shoot.date)) {
      return "Please enter a shoot date.";
    }
    if (!asText(shoot.location)) {
      return "Please enter a shoot location.";
    }
    if (!isValidTime(asText(shoot.generalCall))) {
      return "Please enter a valid general call time (HH:MM).";
    }
    return "";
  }

  function validateScene(scene) {
    if (!scene || !asText(scene.number)) {
      return "Please enter a scene number.";
    }
    if (!asText(scene.description)) {
      return "Please enter a short scene description.";
    }
    if (!isValidTime(asText(scene.time))) {
      return "Please enter a valid scene time (HH:MM).";
    }
    return "";
  }

  function validateCast(member) {
    if (!member || !asText(member.name)) {
      return "Please enter the cast member's name.";
    }
    if (!asText(member.character)) {
      return "Please enter the character name.";
    }
    if (!isValidTime(asText(member.callTime))) {
      return "Please enter a valid cast call time (HH:MM).";
    }
    return "";
  }

  // Convert "HH:MM" (24h) to "h:MM AM/PM" for display in the call sheet.
  function formatTime12h(timeStr) {
    var clean = asText(timeStr);
    if (!isValidTime(clean)) return clean || "—";
    var parts = clean.split(":");
    var hours24 = Number(parts[0]);
    var minutes = parts[1];
    var period = hours24 >= 12 ? "PM" : "AM";
    var hours12 = hours24 % 12 || 12;
    return hours12 + ":" + minutes + " " + period;
  }

  // Convert "HH:MM" to minutes since midnight; invalid/missing times sort last.
  function timeToMinutes(timeStr) {
    if (!isValidTime(timeStr)) return 9999;
    var parts = timeStr.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function sortByTime(items, timeField) {
    return items.slice().sort(function (a, b) {
      return timeToMinutes(a[timeField]) - timeToMinutes(b[timeField]);
    });
  }

  // Encode UTF-8 bytes to URL-safe Base64 so non-English text survives URL hashes.
  function bytesToBase64Url(bytes) {
    var binary = "";
    for (var i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlToBytes(str) {
    var base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) {
      base64 += "=";
    }
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function encodeSheetToHash(sheet) {
    var clean = normalizeSheet(sheet) || createEmptySheet();
    var json = JSON.stringify(clean);
    var bytes = new TextEncoder().encode(json);
    return "#s=" + bytesToBase64Url(bytes);
  }

  function decodeSheetFromHash(hash) {
    if (!hash || typeof hash !== "string") {
      return { ok: false, error: "Share link is empty." };
    }
    var cleanHash = hash.charAt(0) === "#" ? hash.slice(1) : hash;
    if (cleanHash.indexOf("s=") !== 0 || cleanHash.length <= 2) {
      return { ok: false, error: "This share link format is not recognized." };
    }

    var encoded = cleanHash.slice(2);
    try {
      var bytes = base64UrlToBytes(encoded);
      var json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      var parsed = JSON.parse(json);
      var normalized = normalizeSheet(parsed);
      if (!normalized) {
        return { ok: false, error: "The shared call sheet data is invalid." };
      }
      return { ok: true, data: normalized };
    } catch (err) {
      return { ok: false, error: "This share link is broken or incomplete." };
    }
  }

  // Parse lines like "12, Kitchen argument, 9:30 AM" (descriptions may contain commas).
  function parseSceneLines(text) {
    var lines = String(text || "").split(/\r\n|\r|\n/);
    var scenes = [];
    var errors = [];

    for (var i = 0; i < lines.length; i++) {
      var rawLine = lines[i].trim();
      if (!rawLine) continue;

      var firstComma = rawLine.indexOf(",");
      var lastComma = rawLine.lastIndexOf(",");
      if (firstComma === -1 || firstComma === lastComma) {
        errors.push({
          lineNumber: i + 1,
          text: rawLine,
          reason: "Expected: scene, description, time (e.g. 9:30 AM)"
        });
        continue;
      }

      var number = rawLine.slice(0, firstComma).trim();
      var description = rawLine.slice(firstComma + 1, lastComma).trim();
      var timeRaw = rawLine.slice(lastComma + 1).trim();

      // Accept 12-hour "9:30 AM" / "1:15 pm" / "9 AM" or 24-hour "14:30".
      var timeMatch = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(timeRaw);
      var time = "";
      if (timeMatch) {
        var hours = Number(timeMatch[1]);
        var hasMinutes = timeMatch[2] !== undefined;
        var minutes = hasMinutes ? Number(timeMatch[2]) : 0;
        var period = timeMatch[3] ? timeMatch[3].toLowerCase() : "";

        if (minutes >= 0 && minutes <= 59) {
          if (period) {
            if (hours >= 1 && hours <= 12) {
              if (period === "am" && hours === 12) hours = 0;
              if (period === "pm" && hours !== 12) hours += 12;
              time = (hours < 10 ? "0" + hours : String(hours)) + ":" + (minutes < 10 ? "0" + minutes : String(minutes));
            }
          } else if (hasMinutes && hours >= 0 && hours <= 23) {
            time = (hours < 10 ? "0" + hours : String(hours)) + ":" + (minutes < 10 ? "0" + minutes : String(minutes));
          }
        }
      }

      var candidate = {
        id: createId(),
        number: number,
        description: description,
        time: time
      };

      var validationError = validateScene(candidate);
      if (validationError) {
        errors.push({
          lineNumber: i + 1,
          text: rawLine,
          reason: validationError
        });
      } else {
        scenes.push(candidate);
      }
    }

    return { scenes: scenes, errors: errors };
  }

  global.CallSheetLogic = {
    createId: createId,
    createEmptySheet: createEmptySheet,
    normalizeSheet: normalizeSheet,
    validateShoot: validateShoot,
    validateScene: validateScene,
    validateCast: validateCast,
    sortByTime: sortByTime,
    formatTime12h: formatTime12h,
    encodeSheetToHash: encodeSheetToHash,
    decodeSheetFromHash: decodeSheetFromHash,
    parseSceneLines: parseSceneLines
  };
})(window);
