// Generated from common.js and modules/ with esbuild 0.25.12. Do not edit directly.
(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // modules/video-playback-speed.js
  var video_playback_speed_exports = {};
  __export(video_playback_speed_exports, {
    startVideoPlaybackSpeed: () => startVideoPlaybackSpeed
  });
  function startVideoPlaybackSpeed() {
    let pressTimer = null;
    let isHolding = false;
    let isFastForwardActive = false;
    let selectedCustomPlaybackRate = null;
    let customRateRestore = /* @__PURE__ */ new Map();
    let customRatePreviousButton = null;
    let keyboardRateRestore = /* @__PURE__ */ new Map();
    let keyboardPreviousButton = null;
    let customRateVideoObserver = null;
    const customRateObservedVideos = /* @__PURE__ */ new WeakSet();
    const customRateInactiveClass = "flex h-9 items-center justify-center rounded border border-tb-border text-fg-2 hover:bg-hover w-auto px-2 font-mono text-xs transition-all";
    const customRateActiveClass = "flex h-9 items-center justify-center rounded border hover:bg-hover w-auto px-2 font-mono text-xs border-brand-blue bg-brand-blue/15 font-semibold text-fg underline underline-offset-2 opacity-100";
    function updateCustomRateButtons(activeRate) {
      [10, 16].forEach((rate) => {
        const button = document.getElementById(`tb-transport-rate-${rate}`);
        if (!button) return;
        button.disabled = false;
        button.setAttribute("aria-pressed", String(activeRate === rate));
        button.className = activeRate === rate ? customRateActiveClass : customRateInactiveClass;
      });
    }
    function getActiveNativeRateButton(ratesContainer) {
      if (!ratesContainer) return null;
      return Array.from(ratesContainer.querySelectorAll('[aria-pressed="true"]')).find((button) => button.id !== "tb-transport-rate-10" && button.id !== "tb-transport-rate-16") || null;
    }
    function captureVideoRates(targetMap) {
      document.querySelectorAll("video").forEach((video) => {
        if (!targetMap.has(video)) targetMap.set(video, video.playbackRate);
      });
    }
    function getRestoreFallbackRate(rateMap) {
      for (const rate of rateMap.values()) {
        if (Number.isFinite(rate) && rate > 0) return rate;
      }
      return 1;
    }
    function enforceCustomRateOnVideo(video) {
      if (!video || !video.isConnected) return;
      const forcedRate = isFastForwardActive ? 10 : selectedCustomPlaybackRate;
      if (forcedRate === null) return;
      if (isFastForwardActive) {
        const keyboardBaseRate = selectedCustomPlaybackRate !== null ? selectedCustomPlaybackRate : getRestoreFallbackRate(keyboardRateRestore);
        if (!keyboardRateRestore.has(video)) keyboardRateRestore.set(video, keyboardBaseRate);
        if (selectedCustomPlaybackRate !== null && !customRateRestore.has(video)) {
          customRateRestore.set(video, getRestoreFallbackRate(customRateRestore));
        }
      } else if (!customRateRestore.has(video)) {
        customRateRestore.set(video, getRestoreFallbackRate(customRateRestore));
      }
      try {
        if (video.playbackRate !== forcedRate) video.playbackRate = forcedRate;
      } catch (err) {
        console.warn("Could not enforce custom playback rate:", err);
      }
    }
    function scheduleCustomRateEnforcement(video) {
      setTimeout(() => enforceCustomRateOnVideo(video), 0);
      setTimeout(() => enforceCustomRateOnVideo(video), 60);
    }
    function observeCustomRateVideo(video) {
      if (!video || customRateObservedVideos.has(video)) return;
      customRateObservedVideos.add(video);
      ["play", "playing", "loadedmetadata", "ratechange"].forEach((eventName) => {
        video.addEventListener(eventName, () => {
          if (isFastForwardActive || selectedCustomPlaybackRate !== null) {
            scheduleCustomRateEnforcement(video);
          }
        });
      });
      enforceCustomRateOnVideo(video);
    }
    function observeCustomRateVideos(root = document) {
      if (root.matches && root.matches("video")) observeCustomRateVideo(root);
      if (root.querySelectorAll) root.querySelectorAll("video").forEach(observeCustomRateVideo);
    }
    function startCustomRateVideoObserver() {
      if (customRateVideoObserver || !document.documentElement || typeof MutationObserver === "undefined") return;
      customRateVideoObserver = new MutationObserver((records) => {
        for (const record of records) {
          record.addedNodes.forEach((node) => {
            if (node.nodeType === 1) observeCustomRateVideos(node);
          });
        }
      });
      customRateVideoObserver.observe(document.documentElement, { childList: true, subtree: true });
      observeCustomRateVideos(document);
    }
    function applyCustomPlaybackRate(rate) {
      document.querySelectorAll("video").forEach((video) => {
        observeCustomRateVideo(video);
        video.playbackRate = rate;
        video.play().catch((err) => console.log("Play error:", err.message));
      });
    }
    function restoreVideoRates(rateMap) {
      rateMap.forEach((rate, video) => {
        if (video && video.isConnected) {
          try {
            video.playbackRate = rate;
          } catch (err) {
            console.warn("Could not restore playback rate:", err);
          }
        }
      });
      rateMap.clear();
    }
    function restoreNativeRateButton(button) {
      if (!button || !button.isConnected) return;
      button.setAttribute("aria-pressed", "true");
      button.className = "flex h-9 items-center justify-center rounded border hover:bg-hover disabled:opacity-40 w-auto px-2 font-mono text-xs border-brand-blue bg-brand-blue/15 font-semibold text-fg underline underline-offset-2";
      button.click();
    }
    function selectCustomPlaybackRate(rate) {
      if (isFastForwardActive) return;
      if (selectedCustomPlaybackRate === rate) {
        selectedCustomPlaybackRate = null;
        restoreVideoRates(customRateRestore);
        restoreNativeRateButton(customRatePreviousButton);
        customRatePreviousButton = null;
        updateCustomRateButtons(null);
        return;
      }
      if (selectedCustomPlaybackRate === null) {
        customRateRestore = /* @__PURE__ */ new Map();
        captureVideoRates(customRateRestore);
        customRatePreviousButton = getActiveNativeRateButton(document.querySelector('[data-testid="transport-rates"]'));
      }
      selectedCustomPlaybackRate = rate;
      const nativeButton = getActiveNativeRateButton(document.querySelector('[data-testid="transport-rates"]'));
      if (nativeButton) {
        nativeButton.setAttribute("aria-pressed", "false");
        nativeButton.className = "flex h-9 items-center justify-center rounded border border-tb-border text-fg-2 hover:bg-hover disabled:opacity-40 w-auto px-2 font-mono text-xs";
      }
      updateCustomRateButtons(rate);
      applyCustomPlaybackRate(rate);
    }
    function activateKeyboard10x() {
      if (isFastForwardActive) return;
      isFastForwardActive = true;
      keyboardRateRestore = /* @__PURE__ */ new Map();
      captureVideoRates(keyboardRateRestore);
      keyboardPreviousButton = selectedCustomPlaybackRate === null ? getActiveNativeRateButton(document.querySelector('[data-testid="transport-rates"]')) : null;
      if (keyboardPreviousButton) {
        keyboardPreviousButton.setAttribute("aria-pressed", "false");
        keyboardPreviousButton.className = "flex h-9 items-center justify-center rounded border border-tb-border text-fg-2 hover:bg-hover disabled:opacity-40 w-auto px-2 font-mono text-xs";
      }
      updateCustomRateButtons(10);
      applyCustomPlaybackRate(10);
    }
    function deactivateKeyboard10x() {
      if (!isFastForwardActive) return;
      isFastForwardActive = false;
      restoreVideoRates(keyboardRateRestore);
      if (selectedCustomPlaybackRate !== null) {
        updateCustomRateButtons(selectedCustomPlaybackRate);
      } else {
        updateCustomRateButtons(null);
        restoreNativeRateButton(keyboardPreviousButton);
      }
      keyboardPreviousButton = null;
    }
    function cancelKeyboardShortcut() {
      isHolding = false;
      if (pressTimer !== null) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
      if (isFastForwardActive) deactivateKeyboard10x();
    }
    function injectCustomRateButtons() {
      const ratesContainer = document.querySelector('[data-testid="transport-rates"]');
      if (!ratesContainer) return;
      let btn10x = document.getElementById("tb-transport-rate-10");
      if (!btn10x) {
        btn10x = document.createElement("button");
        btn10x.id = "tb-transport-rate-10";
        btn10x.type = "button";
        btn10x.setAttribute("data-testid", "transport-rate-10");
        btn10x.setAttribute("aria-pressed", "false");
        btn10x.textContent = "10x";
        ratesContainer.appendChild(btn10x);
      }
      btn10x.disabled = false;
      btn10x.title = "Click to toggle 10x; hold Ctrl+Shift (>500ms) for temporary 10x";
      btn10x.className = customRateInactiveClass;
      if (!btn10x.dataset.tbClickBound) {
        btn10x.dataset.tbClickBound = "true";
        btn10x.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          selectCustomPlaybackRate(10);
        });
      }
      let btn16x = document.getElementById("tb-transport-rate-16");
      if (!btn16x) {
        btn16x = document.createElement("button");
        btn16x.id = "tb-transport-rate-16";
        btn16x.type = "button";
        btn16x.setAttribute("data-testid", "transport-rate-16");
        btn16x.setAttribute("aria-pressed", "false");
        btn16x.textContent = "16x";
        btn10x.insertAdjacentElement("afterend", btn16x);
      }
      btn16x.disabled = false;
      btn16x.title = "Click to toggle 16x";
      btn16x.className = customRateInactiveClass;
      if (!btn16x.dataset.tbClickBound) {
        btn16x.dataset.tbClickBound = "true";
        btn16x.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          selectCustomPlaybackRate(16);
        });
      }
      if (!ratesContainer.dataset.tbCustomRateBound) {
        ratesContainer.dataset.tbCustomRateBound = "true";
        ratesContainer.addEventListener("click", (event) => {
          const target = event.target && event.target.closest ? event.target.closest("button") : null;
          if (!target || target.id === "tb-transport-rate-10" || target.id === "tb-transport-rate-16") return;
          selectedCustomPlaybackRate = null;
          customRateRestore.clear();
          customRatePreviousButton = null;
          if (isFastForwardActive) {
            isFastForwardActive = false;
            isHolding = false;
            if (pressTimer !== null) clearTimeout(pressTimer);
            pressTimer = null;
            keyboardRateRestore.clear();
            keyboardPreviousButton = null;
          }
          updateCustomRateButtons(null);
        });
      }
      updateCustomRateButtons(isFastForwardActive ? 10 : selectedCustomPlaybackRate);
    }
    document.addEventListener("keydown", (event) => {
      if (event.repeat) return;
      if (event.ctrlKey && event.shiftKey && !isHolding) {
        isHolding = true;
        pressTimer = setTimeout(() => {
          pressTimer = null;
          if (isHolding && !isFastForwardActive && document.hasFocus()) activateKeyboard10x();
        }, 500);
      }
    });
    document.addEventListener("keyup", (event) => {
      if (event.key === "Control" || event.key === "Shift" || !event.ctrlKey || !event.shiftKey) {
        cancelKeyboardShortcut();
      }
    });
    window.addEventListener("blur", cancelKeyboardShortcut);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelKeyboardShortcut();
    });
    window.addEventListener("pagehide", cancelKeyboardShortcut);
    setInterval(injectCustomRateButtons, 500);
    startCustomRateVideoObserver();
  }
  var init_video_playback_speed = __esm({
    "modules/video-playback-speed.js"() {
    }
  });

  // modules/video-timeline-marks.js
  var video_timeline_marks_exports = {};
  __export(video_timeline_marks_exports, {
    startVideoTimelineMarks: () => startVideoTimelineMarks
  });
  function parseTime(text) {
    const parts = text.trim().split(":");
    if (parts.length < 2 || parts.length > 3 || parts.some((part) => !/^\d+(?:\.\d+)?$/.test(part))) return null;
    return parts.reduce((seconds, part) => seconds * 60 + Number(part), 0);
  }
  function rulerRange(ruler) {
    const ticks = Array.from(ruler.children).flatMap((element) => {
      const label = element.querySelector("span.font-mono");
      const left = element.style.left;
      if (!label || !left.endsWith("%")) return [];
      const seconds = parseTime(label.textContent);
      const position = Number.parseFloat(left) / 100;
      return seconds === null || !Number.isFinite(position) ? [] : [{ seconds, position }];
    });
    if (ticks.length < 2) return null;
    const first = ticks[0];
    const last = ticks[ticks.length - 1];
    const span = (last.seconds - first.seconds) / (last.position - first.position);
    if (!Number.isFinite(span) || span <= 0) return null;
    return { start: first.seconds - first.position * span, span };
  }
  function getContext() {
    const bench = document.querySelector('[data-testid="episode-bench"]');
    const ruler = bench?.querySelector('[data-testid="time-ruler"]');
    const overview = bench?.querySelector('[data-testid="overview-navigator"]');
    const video = bench?.querySelector('video[data-testid="mosaic-video-top_left"]') || bench?.querySelector("video");
    const task = location.pathname.match(/\/tasks\/([a-zA-Z0-9-]+)/)?.[1];
    if (!bench || !ruler || !overview || !video || !task || !video.currentSrc) return null;
    const url2 = new URL(video.currentSrc);
    const recording = url2.pathname.substring(0, url2.pathname.lastIndexOf("/") + 1);
    return { bench, ruler, overview, video, key: STORAGE_PREFIX + JSON.stringify([task, recording]) };
  }
  function readMarks(key) {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const marks = JSON.parse(raw);
      if (!Array.isArray(marks) || marks.some((mark) => !mark || typeof mark !== "object" || Array.isArray(mark) || typeof mark.time !== "number" || !Number.isFinite(mark.time) || mark.time < 0 || mark.type !== "people" && mark.type !== "face")) {
        throw new Error("D\u1EEF li\u1EC7u d\u1EA5u video kh\xF4ng h\u1EE3p l\u1EC7.");
      }
      return marks;
    }
    const legacyKey = LEGACY_STORAGE_PREFIX + key.slice(STORAGE_PREFIX.length);
    const legacyRaw = localStorage.getItem(legacyKey);
    if (legacyRaw === null) return [];
    const legacyMarks = JSON.parse(legacyRaw);
    if (!Array.isArray(legacyMarks) || legacyMarks.some((mark) => typeof mark !== "number" || !Number.isFinite(mark) || mark < 0)) {
      throw new Error("D\u1EEF li\u1EC7u d\u1EA5u video kh\xF4ng h\u1EE3p l\u1EC7.");
    }
    return legacyMarks.map((time) => ({ time, type: "face" }));
  }
  function overviewPadding(overview, side) {
    const overlay = Array.from(overview.children).find((element) => element.classList.contains("pointer-events-none") && element.style[side] === "0px" && element.style.width.endsWith("%"));
    return overlay ? Number.parseFloat(overlay.style.width) / 100 : 0;
  }
  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor(whole % 3600 / 60);
    const secs = whole % 60;
    return `${hours ? hours + ":" + String(minutes).padStart(2, "0") : minutes}:${String(secs).padStart(2, "0")}`;
  }
  function startVideoTimelineMarks() {
    let lastError = "";
    function reportError(error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message !== lastError) {
        console.error("[TBRAIN] Kh\xF4ng th\u1EC3 x\u1EED l\xFD d\u1EA5u video:", error);
        alert(`Kh\xF4ng th\u1EC3 x\u1EED l\xFD d\u1EA5u video: ${message}`);
      }
      lastError = message;
    }
    function updateMarks(key, expected, index) {
      const context = getContext();
      if (!context || context.key !== key) throw new Error("Video \u0111\xE3 thay \u0111\u1ED5i; h\xE3y th\u1EED l\u1EA1i.");
      const current = readMarks(key);
      if (JSON.stringify(current) !== JSON.stringify(expected)) throw new Error("Danh s\xE1ch d\u1EA5u \u0111\xE3 thay \u0111\u1ED5i; h\xE3y th\u1EED l\u1EA1i.");
      if (index === null) current.length = 0;
      else current.splice(index, 1);
      localStorage.setItem(key, JSON.stringify(current));
      lastError = "";
      render();
    }
    function positionMarkMenu(wrapper) {
      const panel = wrapper.querySelector("[data-tb-marks-panel]");
      if (panel.hidden) return;
      const rect = wrapper.querySelector("[data-tb-marks-toggle]").getBoundingClientRect();
      panel.style.bottom = `${window.innerHeight - rect.top + 4}px`;
      const panelRight = Math.min(window.innerWidth - 4, Math.max(rect.right, panel.getBoundingClientRect().width + 4));
      panel.style.right = `${Math.max(4, window.innerWidth - panelRight)}px`;
      panel.style.maxHeight = `${Math.max(0, Math.min(300, rect.top - 8))}px`;
    }
    function renderMarkMenu(context, marks) {
      const keyboard = context.bench.querySelector('[data-testid="bench-shortcuts"]');
      let wrapper = context.bench.querySelector("[data-tb-marks-menu]");
      if (!keyboard || !keyboard.parentElement?.parentElement) {
        if (wrapper) wrapper.remove();
        return;
      }
      const anchor = keyboard.parentElement;
      if (!wrapper || wrapper.previousElementSibling !== anchor) {
        if (wrapper) wrapper.remove();
        wrapper = document.createElement("div");
        wrapper.dataset.tbMarksMenu = "";
        wrapper.style.cssText = "position:relative;display:inline-flex;flex-shrink:0;";
        const toggle2 = document.createElement("button");
        toggle2.type = "button";
        toggle2.dataset.tbMarksToggle = "";
        toggle2.setAttribute("aria-expanded", "false");
        toggle2.title = "Danh s\xE1ch d\u1EA5u video";
        toggle2.style.cssText = "height:28px;padding:0 8px;border:1px solid #64748b;border-radius:4px;background:transparent;color:inherit;font-size:12px;cursor:pointer;white-space:nowrap;";
        const panel2 = document.createElement("div");
        panel2.dataset.tbMarksPanel = "";
        panel2.hidden = true;
        panel2.style.cssText = "position:fixed;z-index:1000;box-sizing:border-box;width:520px;max-width:calc(100vw - 8px);overflow:auto;padding:10px;border:1px solid #64748b;border-radius:6px;background:#0f172a;color:#fff;box-shadow:0 8px 20px #0008;font-size:12px;";
        toggle2.addEventListener("click", () => {
          panel2.hidden = !panel2.hidden;
          toggle2.setAttribute("aria-expanded", String(!panel2.hidden));
          positionMarkMenu(wrapper);
        });
        wrapper.append(toggle2, panel2);
        anchor.insertAdjacentElement("afterend", wrapper);
      }
      const toggle = wrapper.querySelector("[data-tb-marks-toggle]");
      const panel = wrapper.querySelector("[data-tb-marks-panel]");
      const toggleText = `D\u1EA5u (${marks.length})`;
      if (toggle.textContent !== toggleText) toggle.textContent = toggleText;
      const signature = JSON.stringify([context.key, marks]);
      if (panel.dataset.signature === signature) return;
      panel.dataset.signature = signature;
      panel.replaceChildren();
      const columns = document.createElement("div");
      columns.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;";
      for (const [type, title] of [["people", "People"], ["face", "Face / PII"]]) {
        const column = document.createElement("section");
        column.style.cssText = "min-width:0;";
        const heading = document.createElement("div");
        heading.textContent = title;
        heading.style.cssText = "font-weight:700;margin-bottom:8px;padding-bottom:5px;border-bottom:1px solid #334155;";
        column.append(heading);
        const list = document.createElement("ol");
        list.style.cssText = "list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:4px;";
        const entries = marks.map((mark, index) => ({ mark, index })).filter((entry) => entry.mark.type === type).sort((a, b) => a.mark.time - b.mark.time || a.index - b.index);
        if (!entries.length) {
          const empty = document.createElement("div");
          empty.textContent = "Ch\u01B0a c\xF3 d\u1EA5u n\xE0o.";
          empty.style.cssText = "color:#94a3b8;";
          column.append(empty);
        } else {
          entries.forEach(({ mark, index }, order) => {
            const row = document.createElement("li");
            row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;";
            const label = document.createElement("span");
            label.textContent = `${order + 1}. ${formatTime(mark.time)}`;
            const remove = document.createElement("button");
            remove.type = "button";
            remove.dataset.tbMarkDelete = String(index);
            remove.textContent = "X\xF3a";
            remove.setAttribute("aria-label", `X\xF3a d\u1EA5u ${title} ${formatTime(mark.time)}`);
            remove.style.cssText = "padding:3px 7px;border:1px solid #b91c1c;border-radius:4px;background:#7f1d1d;color:#fff;cursor:pointer;";
            remove.addEventListener("click", () => {
              try {
                updateMarks(context.key, marks, index);
              } catch (error) {
                reportError(error);
              }
            });
            row.append(label, remove);
            list.append(row);
          });
          column.append(list);
        }
        columns.append(column);
      }
      panel.append(columns);
      if (marks.length) {
        const clear = document.createElement("button");
        clear.type = "button";
        clear.dataset.tbMarksClear = "";
        clear.textContent = "X\xF3a t\u1EA5t c\u1EA3";
        clear.style.cssText = "margin-top:8px;padding:4px 8px;border:1px solid #b91c1c;border-radius:4px;background:#7f1d1d;color:#fff;cursor:pointer;";
        clear.addEventListener("click", () => {
          if (!confirm(`X\xF3a t\u1EA5t c\u1EA3 ${marks.length} d\u1EA5u c\u1EE7a video n\xE0y?`)) return;
          try {
            updateMarks(context.key, marks, null);
          } catch (error) {
            reportError(error);
          }
        });
        panel.append(clear);
      }
    }
    function render() {
      const context = getContext();
      if (!context) {
        document.querySelectorAll("[data-tb-video-marks]").forEach((layer) => layer.remove());
        document.querySelectorAll("[data-tb-marks-menu]").forEach((menu) => menu.remove());
        return;
      }
      const { ruler, overview, video, key } = context;
      const marks = readMarks(key);
      renderMarkMenu(context, marks);
      const range = rulerRange(ruler);
      const duration = video.duration;
      const leftPadding = overviewPadding(overview, "left");
      const rightPadding = overviewPadding(overview, "right");
      for (const [container, positions] of [
        [ruler, marks.map((mark) => range ? (mark.time - range.start) / range.span : null)],
        [overview, marks.map((mark) => Number.isFinite(duration) && duration > 0 ? leftPadding + mark.time / duration * (1 - leftPadding - rightPadding) : null)]
      ]) {
        let layer = container.querySelector(":scope > [data-tb-video-marks]");
        if (!layer) {
          layer = document.createElement("div");
          layer.dataset.tbVideoMarks = "";
          layer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:20;";
          container.append(layer);
        }
        const signature = JSON.stringify([key, marks, positions]);
        if (layer.dataset.signature === signature) continue;
        layer.replaceChildren();
        layer.dataset.signature = signature;
        positions.forEach((position, index) => {
          if (position === null || !Number.isFinite(position) || position < 0 || position > 1) return;
          const marker = document.createElement("span");
          marker.dataset.tbVideoMark = String(index);
          marker.dataset.tbVideoMarkType = marks[index].type;
          marker.setAttribute("aria-hidden", "true");
          marker.style.cssText = `position:absolute;left:${position * 100}%;top:0;bottom:0;width:10px;transform:translateX(-50%);pointer-events:none;`;
          const line = document.createElement("span");
          const color = marks[index].type === "people" ? "#86efac" : "#facc15";
          line.style.cssText = `display:block;width:2px;height:100%;margin:auto;background:${color};box-shadow:0 0 2px #000;`;
          marker.append(line);
          layer.append(marker);
        });
      }
    }
    document.addEventListener("dblclick", (event) => {
      const context = getContext();
      if (!context || !(event.target instanceof Element)) return;
      const container = [context.ruler, context.overview].find((element) => element.contains(event.target));
      if (!container) return;
      const layer = container.querySelector(":scope > [data-tb-video-marks]");
      if (!layer) return;
      const marker = Array.from(layer.querySelectorAll("[data-tb-video-mark]")).find((element) => {
        const rect = element.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      });
      if (!marker) return;
      try {
        const [key, marks] = JSON.parse(layer.dataset.signature);
        updateMarks(key, marks, Number(marker.dataset.tbVideoMark));
        event.preventDefault();
        event.stopPropagation();
      } catch (error) {
        reportError(error);
      }
    }, true);
    function isEditableTarget(event) {
      const target = event.target;
      return target instanceof Element && (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || target.isContentEditable);
    }
    function addMark(event, type = "face", flag = null) {
      const context = getContext();
      if (!context) {
        if (document.querySelector('[data-testid="episode-bench"]')) {
          reportError(new Error("Kh\xF4ng x\xE1c \u0111\u1ECBnh \u0111\u01B0\u1EE3c task, video ho\u1EB7c thanh th\u1EDDi gian."));
        }
        return;
      }
      try {
        const time = context.video.currentTime;
        if (!Number.isFinite(time) || time < 0 || !Number.isFinite(context.video.duration) || context.video.duration <= 0) {
          throw new Error("Video ch\u01B0a s\u1EB5n s\xE0ng \u0111\u1EC3 \u0111\xE1nh d\u1EA5u.");
        }
        const marks = readMarks(context.key);
        if (marks.some((mark) => Math.floor(mark.time) === Math.floor(time))) {
          event.preventDefault();
          event.stopImmediatePropagation();
          throw new Error("\u0110\xE3 c\xF3 d\u1EA5u marking t\u1EA1i th\u1EDDi \u0111i\u1EC3m n\xE0y.");
        }
        if (flag) {
          const yes = context.bench.querySelector(`[data-testid="flag-${flag}-yes"]`);
          if (!yes) throw new Error(`Kh\xF4ng t\xECm th\u1EA5y n\xFAt ${flag} Yes tr\xEAn tr\xECnh ph\xE1t video.`);
          if (yes.getAttribute("aria-pressed") !== "true") {
            if (yes.disabled) throw new Error(`N\xFAt ${flag} Yes tr\xEAn tr\xECnh ph\xE1t video \u0111ang b\u1ECB kh\xF3a.`);
            yes.click();
          }
        }
        marks.push({ time, type });
        localStorage.setItem(context.key, JSON.stringify(marks));
        lastError = "";
        event.preventDefault();
        event.stopImmediatePropagation();
        render();
      } catch (error) {
        reportError(error);
      }
    }
    let altPending = false;
    const otherKeysDown = /* @__PURE__ */ new Set();
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        document.querySelectorAll("[data-tb-marks-menu]").forEach((menu) => {
          menu.querySelector("[data-tb-marks-panel]").hidden = true;
          menu.querySelector("[data-tb-marks-toggle]").setAttribute("aria-expanded", "false");
        });
      }
      if (event.key.toLowerCase() === "k" && !event.ctrlKey && !event.altKey && !event.metaKey && !event.defaultPrevented && !event.isComposing && !isEditableTarget(event) && document.querySelector('[data-testid="episode-bench"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.key === "," || event.key === ".") {
        if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && !event.defaultPrevented && !event.isComposing && !isEditableTarget(event)) {
          if (event.key === ",") addMark(event, "people", "bystanders");
          else addMark(event, "face", "faces_or_pii");
        }
        return;
      }
      if (event.key !== "Alt") {
        otherKeysDown.add(event.code || event.key);
        altPending = false;
        return;
      }
      if (event.repeat) return;
      if (altPending || otherKeysDown.size || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented || event.isComposing || isEditableTarget(event)) {
        altPending = false;
        return;
      }
      altPending = true;
    }, true);
    window.addEventListener("keyup", (event) => {
      if (event.key !== "Alt") {
        otherKeysDown.delete(event.code || event.key);
        return;
      }
      const shouldMark = altPending && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.defaultPrevented && !event.isComposing && !isEditableTarget(event);
      altPending = false;
      if (shouldMark) addMark(event, "face");
    }, true);
    window.addEventListener("blur", () => {
      altPending = false;
      otherKeysDown.clear();
    });
    function repositionMarkMenus() {
      document.querySelectorAll("[data-tb-marks-menu]").forEach(positionMarkMenu);
    }
    window.addEventListener("resize", repositionMarkMenus);
    document.addEventListener("scroll", repositionMarkMenus, true);
    document.addEventListener("click", (event) => {
      document.querySelectorAll("[data-tb-marks-menu]").forEach((menu) => {
        if (!event.composedPath().includes(menu)) {
          menu.querySelector("[data-tb-marks-panel]").hidden = true;
          menu.querySelector("[data-tb-marks-toggle]").setAttribute("aria-expanded", "false");
        }
      });
    });
    setInterval(() => {
      try {
        render();
        lastError = "";
      } catch (error) {
        reportError(error);
      }
    }, 500);
  }
  var LEGACY_STORAGE_PREFIX, STORAGE_PREFIX;
  var init_video_timeline_marks = __esm({
    "modules/video-timeline-marks.js"() {
      STORAGE_PREFIX = "tb_video_marks_v2:";
      LEGACY_STORAGE_PREFIX = "tb_video_marks_v1:";
    }
  });

  // modules/tbrain-auth-api.js
  var tbrain_auth_api_exports = {};
  __export(tbrain_auth_api_exports, {
    API_BASE: () => API_BASE,
    CLICK_URL: () => CLICK_URL,
    EXTRA_HOURS_API_URL: () => EXTRA_HOURS_API_URL,
    PROJECT_ID: () => PROJECT_ID,
    STATS_API_URL: () => STATS_API_URL,
    TASK_STATUS_API_URL: () => TASK_STATUS_API_URL,
    beep: () => beep,
    ensurePermission: () => ensurePermission,
    findToken: () => findToken,
    getStoredApiKey: () => getStoredApiKey,
    getTaskId: () => getTaskId,
    log: () => log,
    reportGetJson: () => reportGetJson,
    reportSleep: () => reportSleep,
    showInPageNotification: () => showInPageNotification,
    startAuthCapture: () => startAuthCapture
  });
  function decodePayload(token) {
    try {
      let p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      p += "=".repeat((4 - p.length % 4) % 4);
      const binary = atob(p);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (_) {
      return null;
    }
  }
  function scoreSource(source) {
    let score = 0;
    if (/access|auth|jwt|bearer|token|session/i.test(source)) score += 2;
    if (/refresh/i.test(source)) score -= 5;
    return score;
  }
  function scanString(raw, source, found) {
    if (typeof raw !== "string" || raw.length < 20) return;
    JWT_RE.lastIndex = 0;
    let match;
    while ((match = JWT_RE.exec(raw)) !== null) {
      const token = match[0];
      if (rejectedTokens.has(token)) continue;
      const payload = decodePayload(token);
      if (!payload) continue;
      const candidate = { token, source, payload, score: scoreSource(source) };
      const existing = found.get(token);
      if (!existing || candidate.score > existing.score) found.set(token, candidate);
    }
  }
  function scanStorage(storage, label, found) {
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key !== null) scanString(storage.getItem(key), `${label}:${key}`, found);
      }
    } catch (_) {
    }
  }
  function scanCookies(found) {
    try {
      for (const pair of document.cookie.split(";")) {
        const index = pair.indexOf("=");
        if (index >= 0) scanString(pair.slice(index + 1).trim(), `cookie:${pair.slice(0, index).trim()}`, found);
      }
    } catch (_) {
    }
  }
  function findToken(forceScan = false) {
    const timestamp = Date.now();
    if (!forceScan && cachedTokenCandidate) {
      const cached = cachedTokenCandidate;
      const expiry = Number(cached.payload.exp);
      if (!rejectedTokens.has(cached.token) && (!expiry || expiry * 1e3 > timestamp + 5e3)) return cached;
      cachedTokenCandidate = null;
    }
    const found = /* @__PURE__ */ new Map();
    for (const token of interceptedTokens.keys()) {
      if (!rejectedTokens.has(token)) {
        const payload = decodePayload(token);
        if (payload) found.set(token, { token, source: "intercepted request", payload, score: 10 });
      }
    }
    if (forceScan || found.size === 0) {
      scanStorage(window.localStorage, "localStorage", found);
      scanStorage(window.sessionStorage, "sessionStorage", found);
      scanCookies(found);
    }
    let best = null;
    for (const candidate of found.values()) {
      if (!rejectedTokens.has(candidate.token)) {
        const expiry = Number(candidate.payload.exp);
        if (!expiry || expiry * 1e3 > timestamp + 5e3) {
          if (!best || candidate.score > best.score) best = candidate;
        }
      }
    }
    cachedTokenCandidate = best;
    return best;
  }
  function captureAuth(value, url2) {
    try {
      if (typeof value !== "string" || !url2) return;
      const parsed = new URL(String(url2), location.href);
      if (parsed.hostname.endsWith("tbrain.ai")) {
        JWT_RE.lastIndex = 0;
        let match;
        while ((match = JWT_RE.exec(value)) !== null) interceptedTokens.set(match[0], Date.now());
      }
    } catch (_) {
    }
  }
  function readHeaders(headers) {
    if (!headers) return null;
    try {
      if (headers instanceof Headers) return headers.get("authorization");
      if (Array.isArray(headers)) {
        for (const pair of headers) if (String(pair[0]).toLowerCase() === "authorization") return String(pair[1]);
      } else if (typeof headers === "object") {
        for (const key of Object.keys(headers)) if (key.toLowerCase() === "authorization") return String(headers[key]);
      }
    } catch (_) {
    }
    return null;
  }
  function startAuthCapture() {
    if (authCaptureStarted) return;
    authCaptureStarted = true;
    window.fetch = function(input, init) {
      try {
        const url2 = typeof input === "string" ? input : input instanceof URL ? input.href : input && input.url;
        const auth = readHeaders(init && init.headers) || readHeaders(input && input.headers);
        if (auth) captureAuth(auth, url2);
      } catch (_) {
      }
      return origFetch.apply(this, arguments);
    };
    xhrProto.open = function(method, url2) {
      this.tbMonitorUrl = String(url2);
      return origOpen.apply(this, arguments);
    };
    xhrProto.setRequestHeader = function(name, value) {
      if (String(name).toLowerCase() === "authorization") captureAuth(value, this.tbMonitorUrl);
      return origSetHeader.apply(this, arguments);
    };
  }
  async function ensurePermission() {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") {
      if (!deniedLogged) {
        log.warn("Notification permission denied.");
        deniedLogged = true;
      }
      return false;
    }
    try {
      return await Notification.requestPermission() === "granted";
    } catch (_) {
      return false;
    }
  }
  function showInPageNotification(title, body, type = "success") {
    if (!document.body) {
      log.warn("Kh\xF4ng th\u1EC3 hi\u1EC3n th\u1ECB popup th\xF4ng b\xE1o tr\xEAn trang.");
      return;
    }
    try {
      const containerId = "tb-page-notification-stack";
      let container = document.getElementById(containerId);
      if (!container) {
        container = document.createElement("div");
        container.id = containerId;
        container.setAttribute("role", "region");
        container.setAttribute("aria-label", "Th\xF4ng b\xE1o");
        container.setAttribute("aria-live", "polite");
        container.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);display:flex;flex-direction:column;gap:8px;overflow-y:auto;pointer-events:none;";
        document.body.appendChild(container);
      }
      const accent = type === "rework" ? "#f59e0b" : "#34d399";
      const card = document.createElement("div");
      card.setAttribute("role", "alert");
      card.style.cssText = `display:flex;align-items:flex-start;gap:10px;pointer-events:auto;padding:12px;border:1px solid ${accent};border-radius:10px;background:#0f172a;color:#f8fafc;box-shadow:0 10px 28px rgba(0,0,0,.4);font:13px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;`;
      const badge = document.createElement("span");
      badge.textContent = type === "rework" ? "\u21BB" : "\u2713";
      badge.style.cssText = `display:flex;flex:0 0 24px;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:${accent};color:#0f172a;font-size:15px;font-weight:800;`;
      const content = document.createElement("div");
      content.style.cssText = "flex:1;min-width:0;";
      const heading = document.createElement("div");
      heading.textContent = title;
      heading.style.cssText = `margin-bottom:4px;color:${accent};font-weight:700;`;
      const message = document.createElement("div");
      message.textContent = body;
      message.style.cssText = "color:#cbd5e1;white-space:pre-wrap;overflow-wrap:anywhere;";
      content.append(heading, message);
      const removeToast = () => {
        card.remove();
        if (container.isConnected && !container.childElementCount) container.remove();
      };
      const closeButton = document.createElement("button");
      closeButton.type = "button";
      closeButton.textContent = "\xD7";
      closeButton.setAttribute("aria-label", "\u0110\xF3ng th\xF4ng b\xE1o");
      closeButton.style.cssText = "flex:0 0 20px;width:20px;height:20px;border:0;border-radius:4px;background:transparent;color:#94a3b8;font-size:18px;line-height:1;cursor:pointer;";
      closeButton.addEventListener("click", removeToast);
      card.append(badge, content, closeButton);
      container.appendChild(card);
      window.setTimeout(removeToast, 12e3);
    } catch (error) {
      console.error("[TBRAIN] Kh\xF4ng th\u1EC3 hi\u1EC3n th\u1ECB popup th\xF4ng b\xE1o:", error);
    }
  }
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !audioCtx) audioCtx = new AC();
      if (audioCtx && audioCtx.state === "suspended") void audioCtx.resume();
    } catch (_) {
    }
  }
  function beep() {
    try {
      if (!audioCtx) unlockAudio();
      if (!audioCtx || audioCtx.state !== "running") return;
      const start = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    } catch (_) {
    }
  }
  function getTaskId(task) {
    if (!task) return null;
    const id = task.id !== void 0 ? task.id : task.taskId !== void 0 ? task.taskId : task._id;
    return id != null ? String(id) : null;
  }
  async function reportGetJson(endpoint, token, attempt = 1) {
    const res = await origFetch.call(window, endpoint, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}`, Accept: "*/*" },
      credentials: "include",
      cache: "no-store"
    });
    if (res.status === 429 && attempt <= 3) {
      const retryAfter = Number(res.headers.get("retry-after"));
      await reportSleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1e3 : 3e3 * attempt);
      return reportGetJson(endpoint, token, attempt + 1);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} \u2013 ${endpoint.split("?")[0].replace(API_BASE, "")}`);
    return res.json();
  }
  function getStoredApiKey() {
    const saved = localStorage.getItem("tb_gemini_api_key_custom");
    if (saved === null) return "";
    const key = JSON.parse(saved);
    if (typeof key !== "string") throw new TypeError("Gemini API key kh\xF4ng h\u1EE3p l\u1EC7.");
    return key.trim();
  }
  var PROJECT_ID, API_BASE, STATS_API_URL, EXTRA_HOURS_API_URL, CLICK_URL, TASK_STATUS_API_URL, log, reportSleep, JWT_RE, interceptedTokens, rejectedTokens, cachedTokenCandidate, origFetch, xhrProto, origOpen, origSetHeader, authCaptureStarted, audioCtx, deniedLogged;
  var init_tbrain_auth_api = __esm({
    "modules/tbrain-auth-api.js"() {
      PROJECT_ID = "cfbe006a-9012-41bc-ba3c-afa8a3338139";
      API_BASE = "https://api.tbrain.ai";
      STATS_API_URL = `${API_BASE}/api/v1/tasks/my-stats?projectId=${PROJECT_ID}`;
      EXTRA_HOURS_API_URL = `${API_BASE}/api/v1/my/extra-hours?projectId=${PROJECT_ID}`;
      CLICK_URL = "https://beacon.tbrain.ai";
      TASK_STATUS_API_URL = `${API_BASE}/api/v1/tasks?page=1&pageSize=20&projectId=${encodeURIComponent(PROJECT_ID)}`;
      log = {
        info: (...a) => console.log("[INFO]", ...a),
        warn: (...a) => console.warn("[WARN]", ...a),
        error: (...a) => console.error("[ERROR]", ...a)
      };
      reportSleep = (ms) => new Promise((r) => setTimeout(r, ms));
      JWT_RE = /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g;
      interceptedTokens = /* @__PURE__ */ new Map();
      rejectedTokens = /* @__PURE__ */ new Set();
      cachedTokenCandidate = null;
      origFetch = window.fetch;
      xhrProto = XMLHttpRequest.prototype;
      origOpen = xhrProto.open;
      origSetHeader = xhrProto.setRequestHeader;
      authCaptureStarted = false;
      audioCtx = null;
      deniedLogged = false;
    }
  });

  // modules/episode-label-fields.js
  function beginLabelPaste() {
    pasteOperations++;
    if (pasteOperations === 1) document.dispatchEvent(new Event(pasteStateEvent));
  }
  function endLabelPaste() {
    pasteOperations--;
  }
  function isLabelPasteActive() {
    return pasteOperations > 0;
  }
  function setAllButtonsDisabled(isDisabled, activeBtnId = null) {
    CONTROL_BUTTON_IDS.forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.disabled = isDisabled;
        if (isDisabled) {
          btn.style.opacity = "0.6";
          btn.style.cursor = "not-allowed";
        } else {
          btn.style.opacity = "1";
          btn.style.cursor = "pointer";
          if (id === activeBtnId && btn.dataset.origText) {
            btn.innerHTML = btn.dataset.origText;
            btn.style.backgroundColor = "";
          }
        }
      }
    });
  }
  function normalizeText(text) {
    return String(text || "").toLowerCase().replace(/[’']/g, "").replace(/[-_/]/g, " ").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function findFirstElement(selectors, root = document) {
    for (const selector of selectors) {
      const el = root.querySelector(selector);
      if (el) return el;
    }
    return null;
  }
  function findInputNearLabel(labelTexts, root = document) {
    const candidates = Array.from(root.querySelectorAll("label, span, p, div")).filter((el) => el.children.length <= 2 && el.textContent.trim().length < 60);
    const label = candidates.find((el) => {
      const t = normalizeText(el.textContent);
      return labelTexts.some((l) => t === normalizeText(l) || t.startsWith(normalizeText(l)));
    });
    if (!label) return null;
    if (label.matches("label") && label.htmlFor) {
      const linked = document.getElementById(label.htmlFor);
      if (linked) return linked;
    }
    let node = label;
    for (let depth = 0; depth < 4 && node; depth++) {
      const input = node.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea');
      if (input) return input;
      node = node.parentElement;
    }
    return null;
  }
  function setNativeValue(element, value) {
    if (!element) return false;
    const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(element, value);
    else element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  function clickOptionByText(targetText) {
    const target = normalizeText(targetText);
    const activeListboxes = Array.from(document.querySelectorAll('[role="listbox"], .dropdown-menu, .MuiAutocomplete-popper, [class*="dropdown"], [class*="menu"]')).filter((el) => el.offsetParent !== null);
    let candidates = [];
    if (activeListboxes.length > 0) {
      for (const box of activeListboxes) {
        const items = Array.from(box.querySelectorAll('button, [role="option"], [role="button"], li, div, span')).filter((el) => el.offsetParent !== null && normalizeText(el.textContent) === target);
        candidates = candidates.concat(items);
      }
    }
    if (candidates.length === 0) {
      candidates = Array.from(document.querySelectorAll('button, [role="option"], [role="button"], li, div, span')).filter((el) => el.offsetParent !== null && normalizeText(el.textContent) === target);
    }
    if (candidates.length === 0) return false;
    candidates[0].click();
    return true;
  }
  async function setComboBoxValue(element, value) {
    if (!element || !value) return false;
    element.focus();
    element.click();
    await sleep(100);
    const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(element, value);
    else element.value = value;
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
    await sleep(200);
    if (clickOptionByText(value)) {
      await sleep(100);
      element.blur();
      return true;
    }
    ["keydown", "keypress", "keyup"].forEach((type) => {
      element.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
    });
    await sleep(150);
    element.blur();
    if (element.value !== value) {
      if (setter) setter.call(element, value);
      else element.value = value;
      element.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return true;
  }
  function getCurrentSegmentRoot() {
    const descEl = getDescriptionElement();
    if (!descEl) return document.body;
    let node = descEl;
    while (node && node !== document.body) {
      if (node.querySelectorAll('[data-testid^="episode-index-row-"]').length > 0 || node.classList.contains("segment") || node.tagName === "FORM") {
        return node;
      }
      node = node.parentElement;
    }
    return document.body;
  }
  var pasteOperations, pasteStateEvent, CONTROL_BUTTON_IDS, CONFIG, getDescriptionElement, getActivityElement, getSkillGroupElement, getSceneElement, sleep;
  var init_episode_label_fields = __esm({
    "modules/episode-label-fields.js"() {
      pasteOperations = 0;
      pasteStateEvent = "tb-label-paste-state";
      CONTROL_BUTTON_IDS = [
        "tb-inject-loop",
        // Nút Fill All
        "tb-inject-single-l3",
        // Nút Fill L3
        "tb-inject-l3-loop"
        // Nút Fill L3 All
      ];
      CONFIG = {
        panelId: "tb-helper-panel",
        segmentSelector: "",
        copyRequiresAllFields: true,
        activitySeparator: "_",
        maxObjectWords: 2,
        minL3Score: 18,
        delayBetweenEpisodes: 50,
        selectors: {
          description: [
            'textarea[data-testid="label-task-description"]',
            'textarea[name*="description" i]',
            'textarea[id*="description" i]'
          ],
          activity: [
            'input[data-testid*="activity" i]',
            'input[name*="activity" i]',
            'input[id*="activity" i]',
            'input[placeholder*="activity" i]'
          ],
          skillGroup: [
            'input[data-testid*="skill" i]',
            'input[name*="skill" i]',
            'input[id*="skill" i]',
            'input[placeholder*="skill" i]'
          ],
          scene: [
            'input[data-testid*="scene" i]',
            'input[data-testid*="environment" i]',
            'input[name*="scene" i]',
            'input[id*="scene" i]',
            'input[placeholder*="scene" i]',
            'input[placeholder*="environment" i]'
          ]
        }
      };
      getDescriptionElement = (root = document) => findFirstElement(CONFIG.selectors.description, root) || findInputNearLabel(["task description", "description"], root);
      getActivityElement = (root = document) => findFirstElement(CONFIG.selectors.activity, root) || findInputNearLabel(["activity"], root);
      getSkillGroupElement = (root = document) => findFirstElement(CONFIG.selectors.skillGroup, root) || findInputNearLabel(["skill group", "skill"], root);
      getSceneElement = (root = document) => findFirstElement(CONFIG.selectors.scene, root) || findInputNearLabel(["scene environment l3", "environment l3", "scene", "l3"], root);
      sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    }
  });

  // modules/episode-ai-autofill.js
  var episode_ai_autofill_exports = {};
  __export(episode_ai_autofill_exports, {
    runLoopAllEpisodes: () => runLoopAllEpisodes
  });
  async function translateBatchWithGemini(textsArray) {
    if (!Array.isArray(textsArray) || textsArray.length === 0) return [];
    const currentApiKey = getStoredApiKey();
    if (!currentApiKey) throw new Error("Vui l\xF2ng nh\u1EADp Gemini API key trong c\xE0i \u0111\u1EB7t.");
    if (currentApiKey) {
      let delay = 2e3;
      const maxRetries = 3;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const prompt = `${promptSystemBatch}

${promptRules}

${promptInputBatch(textsArray)}`;
          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": currentApiKey
            },
            body: JSON.stringify({
              model: "gemini-3.1-flash-lite",
              input: prompt
            })
          });
          if (response.status === 429 || response.status === 503 || response.status === 500) {
            if (response.status === 429) {
              const errText = await response.text().catch(() => "");
              if (errText.toLowerCase().includes("quota") || errText.toLowerCase().includes("resource_exhausted")) {
                alert("\u{1F6A8} \u0110\xE3 H\u1EBET TOKEN ho\u1EB7c v\u01B0\u1EE3t qu\xE1 quota c\u1EE7a Gemini API Key! Vui l\xF2ng \u0111\u1ED5i Key kh\xE1c t\u1EA1i n\xFAt \u2699 (c\u1EA1nh n\xFAt h\u1EB9n gi\u1EDD).");
                break;
              }
            }
            if (attempt === maxRetries) break;
            console.warn(`\u26A0\uFE0F Batch API qu\xE1 t\u1EA3i. Th\u1EED l\u1EA1i l\u1EA7n ${attempt}/${maxRetries}...`);
            await new Promise((r) => setTimeout(r, delay));
            delay *= 2;
            continue;
          }
          if (response.ok) {
            const data = await response.json();
            let rawText = null;
            if (Array.isArray(data?.steps)) {
              for (const step of data.steps) {
                if (step.type === "model_output" && Array.isArray(step.content)) {
                  const textItem = step.content.find((c) => c.type === "text" && c.text);
                  if (textItem) {
                    rawText = textItem.text;
                    break;
                  }
                }
              }
            }
            if (rawText) {
              const cleanJsonStr = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
              const parsedArray = JSON.parse(cleanJsonStr);
              if (Array.isArray(parsedArray)) {
                console.log(`\u{1F916} [GEMINI BATCH PARSED]:`, parsedArray);
                return parsedArray.map((item) => ({
                  desc: item.desc ? item.desc.trim() : "",
                  act: item.act ? item.act.toLowerCase().trim() : "object-action",
                  skill: item.skill || "Pick and Place / Object Handling",
                  difficulty: ["Easy", "Medium", "Hard"].includes(item.difficulty) ? item.difficulty : "Easy"
                }));
              }
            }
          }
          break;
        } catch (e) {
          console.error(`\u274C L\u1ED7i Batch API l\u1EA7n th\u1EED ${attempt}:`, e);
          if (attempt === maxRetries) break;
          await new Promise((r) => setTimeout(r, delay));
          delay *= 2;
        }
      }
    }
    throw new Error("Kh\xF4ng th\u1EC3 x\u1EED l\xFD m\xF4 t\u1EA3 b\u1EB1ng Gemini.");
  }
  async function runLoopAllEpisodes() {
    const currentBtnId = "tb-inject-loop";
    setAllButtonsDisabled(true, currentBtnId);
    try {
      if (isLoopRunning) {
        isLoopRunning = false;
        return;
      }
      const episodeButtons = Array.from(document.querySelectorAll('[data-testid^="episode-index-row-"]'));
      if (!episodeButtons.length) {
        alert("Kh\xF4ng t\xECm th\u1EA5y danh s\xE1ch episode.");
        return;
      }
      isLoopRunning = true;
      const loopButtons = document.querySelectorAll(".tb-inject-loop-btn");
      loopButtons.forEach((b) => {
        b.textContent = "\u23F3 Collect";
        b.style.backgroundColor = "#d97706";
        b.disabled = true;
      });
      document.querySelectorAll(".tb-inject-loop-btn").forEach((b) => {
        b.textContent = "\u23F9 Stop";
        b.style.backgroundColor = "#dc2626";
      });
      const descriptionsToProcess = [];
      const validButtons = [];
      for (let idx = 0; idx < episodeButtons.length; idx++) {
        if (!isLoopRunning) break;
        const btn = episodeButtons[idx];
        btn.scrollIntoView({ behavior: "smooth", block: "nearest" });
        btn.click();
        await sleep(CONFIG.delayBetweenEpisodes);
        const descEl = getDescriptionElement();
        const textVal = descEl ? descEl.value.trim() : "";
        if (textVal && textVal !== "no description yet") {
          descriptionsToProcess.push(textVal);
          validButtons.push(btn);
        }
      }
      if (descriptionsToProcess.length === 0) {
        alert("Kh\xF4ng t\xECm th\u1EA5y m\xF4 t\u1EA3 n\xE0o h\u1EE3p l\u1EC7 \u0111\u1EC3 x\u1EED l\xFD.");
        isLoopRunning = false;
        document.querySelectorAll(".tb-inject-loop-btn").forEach((b) => {
          b.textContent = "Fill All";
          b.style.backgroundColor = "#4338ca";
        });
        return;
      }
      loopButtons.forEach((b) => {
        b.textContent = `\u{1F916} AI (${descriptionsToProcess.length})`;
      });
      console.log(`\u{1F4E6} \u0110\xE3 gom \u0111\u01B0\u1EE3c ${descriptionsToProcess.length} m\xF4 t\u1EA3. \u0110ang g\u1EEDi l\xEAn Gemini batch...`);
      const batchResults = await translateBatchWithGemini(descriptionsToProcess);
      loopButtons.forEach((b) => {
        b.textContent = "\u270D\uFE0F Filling";
      });
      for (let i = 0; i < validButtons.length; i++) {
        if (!isLoopRunning) break;
        const btn = validButtons[i];
        const res = batchResults[i];
        if (!res) continue;
        btn.click();
        await sleep(CONFIG.delayBetweenEpisodes);
        const root = getCurrentSegmentRoot();
        const descEl = getDescriptionElement(root);
        if (descEl && res.desc) setNativeValue(descEl, res.desc);
        const activityEl = getActivityElement(root);
        if (activityEl && res.act) setNativeValue(activityEl, res.act);
        const skillEl = getSkillGroupElement(root);
        if (skillEl) await setComboBoxValue(skillEl, res.skill);
        else clickOptionByText(res.skill);
        if (res.difficulty) clickOptionByText(res.difficulty, root);
        const inputEl = document.getElementById("tb-l3-custom-input");
        const customVal = inputEl ? inputEl.value.trim() : "";
        if (customVal) {
          const sceneEl = getSceneElement(root);
          if (sceneEl) await setComboBoxValue(sceneEl, customVal);
        }
        await sleep(50);
      }
      resetLoopButtons();
    } catch (err) {
      console.error("L\u1ED7i khi ch\u1EA1y Fill All:", err);
      alert(`Kh\xF4ng th\u1EC3 Fill All: ${err.message}`);
    } finally {
      resetLoopButtons();
      setAllButtonsDisabled(false, currentBtnId);
    }
    console.log("\u2705 \u0110\xE3 ho\xE0n t\u1EA5t Fill All theo d\u1EA1ng Batch Array!");
  }
  function resetLoopButtons() {
    isLoopRunning = false;
    document.querySelectorAll(".tb-inject-loop-btn").forEach((b) => {
      b.textContent = "Fill All";
      b.style.backgroundColor = "#4338ca";
      b.disabled = false;
    });
  }
  var url, promptSystemBatch, promptRules, promptInputBatch, isLoopRunning;
  var init_episode_ai_autofill = __esm({
    "modules/episode-ai-autofill.js"() {
      init_tbrain_auth_api();
      init_episode_label_fields();
      url = "https://generativelanguage.googleapis.com/v1beta/interactions";
      promptSystemBatch = `Analyze the following list of Vietnamese action descriptions.
                Return ONLY a valid JSON array containing an object for each input in the exact same order.
                Each object must have exactly four fields:`;
      promptRules = `
    {
    "desc": "English action description",
    "act": "object-action1-action2",
    "skill": "Exact Skill Group Name",
    "difficulty": "Easy"
    }
    Rules:
    - desc: concise, natural English translation starting with a V-ing verb.
    - act: lowercase words separated by hyphens.
    - Start act with the main object.
    - Represent EVERY main action in the description.
    - Convert each action into its gerund form ending in "-ing".
    - If multiple actions are connected by "and" or "v\xE0", include ALL of them in their original order.
    - Combine the object and all gerund actions into one slug.
    - Never convert gerunds to base verbs.
    - Do not include tools, methods, articles, or unnecessary prepositional phrases in act unless they are essential to identify the action.
    - Do not duplicate the same action.
    - skill: MUST be EXACTLY ONE of the following valid group names based on the nature of the work:
        1. "Pick and Place / Object Handling" (Simple moving, lifting, transferring objects without altering them)
        2. "Tool Use & Technical Manipulation" (Using tools, crafting, weaving, carving, drilling, shaping materials like baskets, wood, metal)
        3. "Food Preparation & Cooking" (Chopping, cooking, mixing ingredients, washing food)
        4. "Mechanical / Automotive Work" (Repairing vehicles, tires, engines)
        5. "Repair & Maintenance" (Fixing broken furniture, appliances, plumbing)
        6. "Assembly & Installation" (Putting components together, screwing, mounting furniture)
        7. "Construction & Building" (Bricklaying, plastering, pouring concrete, heavy building)
        8. "Cleaning & Sanitation" (Wiping surfaces, sweeping, mopping, washing)
        9. "Organization & Tidying" (Arranging items in drawers, sorting books, tidying)
        10. "Packing & Bagging" (Folding, Boxing, wrapping, sealing packages)
        11. "Clothing & Laundry" (Folding clothes, ironing, sewing, laundering)
        12. "Inventory & Stock Management" (Counting stock, shelving, labeling items)
        13. "Retail & Service Operations" (Cashier checkout, serving customers)
        14. "Human Interaction & Handoffs" (Handing items to someone, greeting)
        15. "Healthcare & Caregiving" (First aid, feeding patients, applying bandages)
        16. "Home Appliance Interaction" (Operating microwaves, washing machines)
        17. "Electronics & Diagnostics" (Soldering circuit boards, testing electronics)
        18. "Dish Handling" (Washing and stacking plates, cups, cutlery)
    - difficulty: must be strictly one of these three values: "Easy", "Medium", or "Hard". Follow these strict classification rules`;
      promptInputBatch = (textsArray) => `- Return valid JSON array only. Do not use Markdown fences or add explanations.
        Input list of Vietnamese descriptions:
        ${JSON.stringify(textsArray)}`;
      isLoopRunning = false;
    }
  });

  // modules/episode-copy-paste-l3.js
  var episode_copy_paste_l3_exports = {};
  __export(episode_copy_paste_l3_exports, {
    runCopySegment: () => runCopySegment,
    runFillSingleL3: () => runFillSingleL3,
    runLoopFillL3: () => runLoopFillL3,
    runPasteAllSegments: () => runPasteAllSegments,
    runPasteSegment: () => runPasteSegment,
    syncEpisodeFlagShortcuts: () => syncEpisodeFlagShortcuts
  });
  function storageGet(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (e) {
      return null;
    }
  }
  function storageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
    }
  }
  function selectedEpisodeKey(bench) {
    const selected = bench.querySelector('[data-testid^="episode-index-row-"].bg-selected, [data-testid^="episode-index-row-"][aria-selected="true"], [data-testid^="episode-index-row-"][aria-current="true"]');
    if (selected) return `${location.pathname}:${selected.dataset.testid}`;
    const segment = bench.querySelector('[data-testid="overview-navigator"] [data-selected="true"]');
    return segment?.style.left && segment.style.width ? `${location.pathname}:overview:${segment.style.left}:${segment.style.width}` : "";
  }
  function applyInitialFlagDefaults(bench, flags) {
    const key = selectedEpisodeKey(bench);
    if (!key || isLabelPasteActive()) return;
    let state = defaultFlagStates.get(bench);
    if (!state || state.key !== key) {
      state = { key, started: Date.now(), done: /* @__PURE__ */ new Set(), pending: null };
      defaultFlagStates.set(bench, state);
      return;
    }
    if (Date.now() - state.started < 500) return;
    if (state.pending) {
      const yes = flags.querySelector(`[data-testid="flag-${state.pending.flag}-yes"]`);
      const no = flags.querySelector(`[data-testid="flag-${state.pending.flag}-no"]`);
      if (yes?.getAttribute("aria-pressed") !== "true" && no?.getAttribute("aria-pressed") !== "true") {
        if (Date.now() - state.pending.at < 2e3) return;
        console.warn(`[TBRAIN] Kh\xF4ng th\u1EC3 t\u1EF1 ch\u1ECDn No cho ${state.pending.flag}.`);
      }
      state.done.add(state.pending.flag);
      state.pending = null;
    }
    for (const flag of EPISODE_FLAGS) {
      if (state.done.has(flag)) continue;
      const yes = flags.querySelector(`[data-testid="flag-${flag}-yes"]`);
      const no = flags.querySelector(`[data-testid="flag-${flag}-no"]`);
      if (!yes || !no || yes.disabled || no.disabled) continue;
      if (yes.getAttribute("aria-pressed") === "true" || no.getAttribute("aria-pressed") === "true") {
        state.done.add(flag);
        continue;
      }
      state.pending = { flag, at: Date.now() };
      no.click();
      return;
    }
  }
  function startFlagDependencyListener() {
    if (flagDependencyListenerStarted) return;
    flagDependencyListenerStarted = true;
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element && event.target.closest('[data-testid="flag-faces_or_pii-yes"], [data-testid="flag-faces_or_pii-no"]');
      const bench = target?.closest('[data-testid="episode-bench"]');
      const key = bench && selectedEpisodeKey(bench);
      if (!target || target.disabled || !key) return;
      const version = (faceClickVersions.get(bench) || 0) + 1;
      faceClickVersions.set(bench, version);
      if (target.dataset.testid !== "flag-faces_or_pii-yes" || target.getAttribute("aria-pressed") === "true") return;
      let attempts = 0;
      const syncPeople = () => {
        if (!bench.isConnected || selectedEpisodeKey(bench) !== key || faceClickVersions.get(bench) !== version) return;
        const flags = bench.querySelector('[data-testid="episode-flags"]');
        const face = flags?.querySelector('[data-testid="flag-faces_or_pii-yes"]');
        if (face?.getAttribute("aria-pressed") !== "true" || isLabelPasteActive()) {
          if (++attempts < 20) setTimeout(syncPeople, 100);
          return;
        }
        const people = flags.querySelector('[data-testid="flag-bystanders-yes"]');
        if (!people || people.disabled) {
          console.warn("[TBRAIN] Kh\xF4ng th\u1EC3 t\u1EF1 ch\u1ECDn People: Yes v\xEC n\xFAt kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c b\u1ECB kh\xF3a.");
        } else if (people.getAttribute("aria-pressed") !== "true") {
          people.click();
        }
      };
      setTimeout(syncPeople, 100);
    }, true);
  }
  function updateShortcutButton(button, text, title, disabled, color) {
    const display = `${text}:${title}:${disabled}:${color}`;
    if (button.dataset.state === display) return;
    button.dataset.state = display;
    button.textContent = text;
    button.title = title;
    button.setAttribute("aria-label", title);
    button.disabled = disabled;
    button.style.backgroundColor = color;
    button.style.color = "#fff";
    button.style.opacity = disabled ? "0.5" : "1";
    button.style.cursor = disabled ? "not-allowed" : "pointer";
  }
  function getSettingButtons(bench) {
    const group = bench.querySelector('[data-testid="label-collection-setting"]');
    const buttons = group ? Array.from(group.querySelectorAll("button")) : [];
    return {
      group,
      indoor: buttons.find((button) => normalizeText(button.textContent) === "indoor"),
      outdoor: buttons.find((button) => normalizeText(button.textContent) === "outdoor")
    };
  }
  function syncEpisodeFlagShortcuts() {
    startFlagDependencyListener();
    document.querySelectorAll('[data-testid="episode-bench"]').forEach((bench) => {
      const transport = bench.querySelector('[data-testid="episode-transport"]');
      const player = transport?.parentElement;
      const flags = bench.querySelector('[data-testid="episode-flags"]');
      let shortcuts = bench.querySelector("[data-tb-flag-shortcuts]");
      if (!player || !flags) {
        if (shortcuts) shortcuts.remove();
        return;
      }
      applyInitialFlagDefaults(bench, flags);
      if (!shortcuts || shortcuts.parentElement !== player) {
        if (shortcuts) shortcuts.remove();
        shortcuts = document.createElement("div");
        shortcuts.dataset.tbFlagShortcuts = "";
        shortcuts.style.cssText = "display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;flex-shrink:0;";
        FLAG_SHORTCUTS.forEach(([flag, label]) => {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.tbFlag = flag;
          button.style.cssText = "border:1px solid #64748b;border-radius:4px;padding:3px 6px;font-size:11px;font-weight:600;cursor:pointer;";
          button.addEventListener("click", () => {
            const group2 = bench.querySelector('[data-testid="episode-flags"]');
            const yes = group2?.querySelector(`[data-testid="flag-${flag}-yes"]`);
            const value = yes?.getAttribute("aria-pressed") === "true" ? "no" : "yes";
            const target2 = group2?.querySelector(`[data-testid="flag-${flag}-${value}"]`);
            if (!target2 || target2.disabled) {
              console.warn(`[TBRAIN] Kh\xF4ng th\u1EC3 ch\u1ECDn ${label}: n\xFAt ${value} kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c b\u1ECB kh\xF3a.`);
              syncEpisodeFlagShortcuts();
              return;
            }
            target2.click();
            syncEpisodeFlagShortcuts();
          });
          shortcuts.append(button);
        });
        const setting = document.createElement("button");
        setting.type = "button";
        setting.dataset.tbSettingShortcut = "";
        setting.style.cssText = "border:1px solid #64748b;border-radius:4px;padding:3px 6px;font-size:11px;font-weight:600;cursor:pointer;";
        setting.addEventListener("click", () => {
          const { indoor: indoor2, outdoor: outdoor2 } = getSettingButtons(bench);
          const target2 = indoor2?.getAttribute("aria-pressed") === "true" ? outdoor2 : indoor2;
          if (!indoor2 || !outdoor2 || !target2 || target2.disabled) {
            console.warn("[TBRAIN] Kh\xF4ng th\u1EC3 ch\u1ECDn Setting: n\xFAt kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c b\u1ECB kh\xF3a.");
            syncEpisodeFlagShortcuts();
            return;
          }
          target2.click();
          syncEpisodeFlagShortcuts();
        });
        shortcuts.append(setting);
        player.insertBefore(shortcuts, player.firstChild);
      }
      FLAG_SHORTCUTS.forEach(([flag, label]) => {
        const button = shortcuts.querySelector(`[data-tb-flag="${flag}"]`);
        const yes = flags.querySelector(`[data-testid="flag-${flag}-yes"]`);
        const no = flags.querySelector(`[data-testid="flag-${flag}-no"]`);
        const state2 = yes?.getAttribute("aria-pressed") === "true" ? "yes" : no?.getAttribute("aria-pressed") === "true" ? "no" : "";
        const target2 = state2 === "yes" ? no : yes;
        const disabled2 = !target2 || target2.disabled || !yes || !no;
        updateShortcutButton(
          button,
          `${label}: ${state2 ? state2.toUpperCase() : "\u2014"}`,
          `${label}: ${state2 || "ch\u01B0a ch\u1ECDn"}; b\u1EA5m \u0111\u1EC3 ch\u1ECDn ${state2 === "yes" ? "no" : "yes"}`,
          disabled2,
          state2 === "yes" ? "#991b1b" : state2 === "no" ? "#166534" : "#334155"
        );
      });
      const { group, indoor, outdoor } = getSettingButtons(bench);
      const state = indoor?.getAttribute("aria-pressed") === "true" ? "Indoor" : outdoor?.getAttribute("aria-pressed") === "true" ? "Outdoor" : !indoor && !outdoor ? COLLECTION_SETTINGS.find((value) => normalizeText(group?.textContent) === normalizeText(value)) : "";
      const next = state === "Indoor" ? "Outdoor" : "Indoor";
      const target = next === "Indoor" ? indoor : outdoor;
      const disabled = !indoor || !outdoor || !target || target.disabled;
      updateShortcutButton(
        shortcuts.querySelector("[data-tb-setting-shortcut]"),
        `Setting: ${state || "\u2014"}`,
        `Setting: ${state || "ch\u01B0a ch\u1ECDn"}; b\u1EA5m \u0111\u1EC3 ch\u1ECDn ${next}`,
        disabled,
        state ? "#1e40af" : "#334155"
      );
    });
  }
  function getCollectionSettingGroup(root) {
    return root.querySelector('[data-testid="label-collection-setting"]') || document.querySelector('[data-testid="label-collection-setting"]');
  }
  function readCollectionSetting(root) {
    const group = getCollectionSettingGroup(root);
    const selected = group && group.querySelector('button[aria-pressed="true"]');
    const value = selected ? selected.textContent.trim() : "";
    return COLLECTION_SETTINGS.includes(value) ? value : "";
  }
  function setCollectionSetting(root, value) {
    if (!COLLECTION_SETTINGS.includes(value)) return;
    const group = getCollectionSettingGroup(root);
    const button = group && Array.from(group.querySelectorAll("button")).find((el) => el.textContent.trim() === value);
    if (button) button.click();
  }
  function readDifficulty(root) {
    const isVisible = (el) => el.offsetParent !== null || el.getClientRects().length > 0;
    const isSelectedEl = (el) => {
      if (["aria-checked", "aria-pressed", "aria-selected", "aria-current"].some((a) => el.getAttribute(a) === "true")) return true;
      const state = el.getAttribute("data-state");
      if (state && /^(checked|on|active|selected)$/i.test(state)) return true;
      const cls = el.className && el.className.toString() || "";
      if (/(^|[\s_-])(selected|active|checked)([\s_-]|$)/i.test(cls)) return true;
      const input = el.matches("input") ? el : el.querySelector('input[type="radio"], input[type="checkbox"]');
      return !!(input && input.checked);
    };
    const candidates = Array.from(root.querySelectorAll('button, [role="button"], [role="radio"], [role="option"], [role="tab"], label, li')).filter(isVisible);
    const hit = candidates.find((el) => DIFFICULTY_NAMES.some((n) => normalizeText(n) === normalizeText(el.textContent)) && isSelectedEl(el));
    if (hit) return DIFFICULTY_NAMES.find((n) => normalizeText(n) === normalizeText(hit.textContent));
    return "";
  }
  function readCurrentSegmentData() {
    const root = getCurrentSegmentRoot();
    const val = (el) => el && "value" in el ? String(el.value).trim() : "";
    return {
      description: val(getDescriptionElement(root)),
      activity: val(getActivityElement(root)),
      skillGroup: val(getSkillGroupElement(root)),
      difficulty: readDifficulty(root),
      collectionSetting: readCollectionSetting(root),
      l3: val(getSceneElement(root))
    };
  }
  function runCopySegment() {
    segmentClipboard = readCurrentSegmentData();
    storageSet(CLIPBOARD_KEY, segmentClipboard);
    const btnCopy = document.getElementById("tb-inject-copy");
    if (btnCopy) {
      const originalText = btnCopy.innerHTML;
      btnCopy.innerHTML = "\u2705 Copied!";
      btnCopy.style.backgroundColor = "#059669";
      setTimeout(() => {
        btnCopy.innerHTML = originalText;
        btnCopy.style.backgroundColor = "#6366f1";
      }, 1e3);
    }
    console.log("[TBRAIN] \u0110\xE3 copy th\xF4ng tin segment:", segmentClipboard);
  }
  async function runPasteSegment() {
    if (!segmentClipboard) {
      alert("Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u n\xE0o \u0111\u01B0\u1EE3c l\u01B0u.");
      return;
    }
    const root = getCurrentSegmentRoot();
    const data = segmentClipboard;
    beginLabelPaste();
    try {
      if (data.description) {
        const el = getDescriptionElement(root);
        if (el) setNativeValue(el, data.description);
      }
      if (data.activity) {
        const el = getActivityElement(root);
        if (el) setNativeValue(el, data.activity);
      }
      if (data.skillGroup) {
        const el = getSkillGroupElement(root);
        if (el) await setComboBoxValue(el, data.skillGroup);
      }
      if (data.difficulty) {
        clickOptionByText(data.difficulty, root);
      }
      if (data.collectionSetting) {
        setCollectionSetting(root, data.collectionSetting);
      }
      if (data.l3) {
        const el = getSceneElement(root);
        if (el) await setComboBoxValue(el, data.l3);
      }
    } catch (err) {
      console.error("L\u1ED7i khi paste:", err);
    } finally {
      endLabelPaste();
    }
  }
  async function runPasteAllSegments() {
    if (!segmentClipboard) {
      alert("Ch\u01B0a c\xF3 d\u1EEF li\u1EC7u n\xE0o \u0111\u01B0\u1EE3c l\u01B0u.");
      return;
    }
    const episodeButtons = Array.from(document.querySelectorAll('[data-testid^="episode-index-row-"]'));
    if (!episodeButtons.length) {
      alert("Kh\xF4ng t\xECm th\u1EA5y danh s\xE1ch episode.");
      return;
    }
    const data = segmentClipboard;
    const btnPasteAll = document.getElementById("tb-inject-paste-all");
    const originalText = btnPasteAll ? btnPasteAll.innerHTML : "";
    let pastedCount = 0;
    beginLabelPaste();
    try {
      if (btnPasteAll) {
        btnPasteAll.disabled = true;
        btnPasteAll.innerHTML = "\u23F3 Pasting...";
      }
      for (let idx = 0; idx < episodeButtons.length; idx++) {
        const btn = episodeButtons[idx];
        btn.scrollIntoView({ behavior: "smooth", block: "nearest" });
        btn.click();
        await sleep(CONFIG.delayBetweenEpisodes);
        const root = getCurrentSegmentRoot();
        if (data.description) {
          const el = getDescriptionElement(root);
          if (el) setNativeValue(el, data.description);
        }
        if (data.activity) {
          const el = getActivityElement(root);
          if (el) setNativeValue(el, data.activity);
        }
        if (data.skillGroup) {
          const el = getSkillGroupElement(root);
          if (el) await setComboBoxValue(el, data.skillGroup);
        }
        if (data.difficulty) clickOptionByText(data.difficulty);
        if (data.collectionSetting) setCollectionSetting(root, data.collectionSetting);
        if (data.l3) {
          const el = getSceneElement(root);
          if (el) await setComboBoxValue(el, data.l3);
        }
        pastedCount++;
        await sleep(50);
      }
      console.log(`[TBRAIN] Paste All ho\xE0n t\u1EA5t: ${pastedCount}/${episodeButtons.length} episode.`, data);
      if (btnPasteAll) btnPasteAll.innerHTML = `\u2705 ${pastedCount}/${episodeButtons.length}`;
    } catch (err) {
      console.error("L\u1ED7i khi Paste All:", err);
      if (btnPasteAll) btnPasteAll.innerHTML = "\u274C Error";
    } finally {
      endLabelPaste();
      if (btnPasteAll) {
        setTimeout(() => {
          btnPasteAll.innerHTML = originalText;
          btnPasteAll.disabled = false;
        }, 1200);
      }
    }
  }
  function getFillRequest() {
    const field = document.getElementById("tb-fill-field")?.value;
    const value = document.getElementById("tb-l3-custom-input")?.value.trim();
    if (!field || !value) throw new Error("Vui l\xF2ng ch\u1ECDn tr\u01B0\u1EDDng v\xE0 nh\u1EADp gi\xE1 tr\u1ECB c\u1EA7n \u0111i\u1EC1n.");
    if (EPISODE_FLAGS.includes(field)) {
      const choice = value.toLowerCase();
      if (choice !== "yes" && choice !== "no") throw new Error("C\xE1c tr\u01B0\u1EDDng In this episode ch\u1EC9 nh\u1EADn yes ho\u1EB7c no.");
      return { field, value: choice };
    }
    const options = field === "difficulty" ? DIFFICULTY_NAMES : field === "collectionSetting" ? COLLECTION_SETTINGS : null;
    if (options) {
      const choice = options.find((option) => option.toLowerCase() === value.toLowerCase());
      if (!choice) throw new Error(`Gi\xE1 tr\u1ECB h\u1EE3p l\u1EC7: ${options.join(", ")}.`);
      return { field, value: choice };
    }
    if (!["l3", "description", "activity", "skillGroup"].includes(field)) {
      throw new Error("Tr\u01B0\u1EDDng c\u1EA7n \u0111i\u1EC1n kh\xF4ng h\u1EE3p l\u1EC7.");
    }
    return { field, value };
  }
  function getFillInput(root, field) {
    const selectors = CONFIG.selectors[field === "l3" ? "scene" : field];
    for (const selector of selectors) {
      const element = root.querySelector(selector);
      if (element) return element;
    }
    const labels = {
      l3: ["scene environment l3", "environment l3", "scene", "l3"],
      description: ["task description", "description"],
      activity: ["activity"],
      skillGroup: ["skill group", "skill"]
    }[field];
    const label = Array.from(root.querySelectorAll("label")).find((el) => labels.includes(normalizeText(el.textContent)));
    if (!label) return null;
    const linked = label.htmlFor && document.getElementById(label.htmlFor);
    if (linked && root.contains(linked) && linked.matches('input:not([type="hidden"]), textarea')) return linked;
    return label.parentElement?.parentElement?.querySelector('input:not([type="hidden"]), textarea') || null;
  }
  async function fillSelectedField({ field, value }) {
    const root = getCurrentSegmentRoot();
    if (EPISODE_FLAGS.includes(field)) {
      const group = getEpisodeFlagsGroup(root);
      const button = group && group.querySelector(`[data-testid="flag-${field}-${value}"]`);
      if (!button || button.disabled) throw new Error(`Kh\xF4ng th\u1EC3 \u0111i\u1EC1n ${field}: n\xFAt kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c b\u1ECB kh\xF3a.`);
      if (button.getAttribute("aria-pressed") !== "true") button.click();
      return;
    }
    if (field === "difficulty" || field === "collectionSetting") {
      let group = getCollectionSettingGroup(root);
      if (field === "difficulty") {
        const label = Array.from(root.querySelectorAll("label")).find((el) => normalizeText(el.textContent) === "difficulty");
        group = root.querySelector('[data-testid="label-difficulty"]') || label?.parentElement?.parentElement;
      }
      const button = group && Array.from(group.querySelectorAll("button")).find((el) => normalizeText(el.textContent) === normalizeText(value));
      if (!button || button.disabled) throw new Error(`Kh\xF4ng th\u1EC3 ch\u1ECDn ${value}: n\xFAt kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c b\u1ECB kh\xF3a.`);
      if (button.getAttribute("aria-pressed") !== "true") button.click();
      return;
    }
    const element = getFillInput(root, field);
    if (!element || element.disabled || element.readOnly) throw new Error(`Kh\xF4ng th\u1EC3 \u0111i\u1EC1n ${field}: tr\u01B0\u1EDDng kh\xF4ng t\u1ED3n t\u1EA1i ho\u1EB7c ch\u1EC9 \u0111\u1ECDc.`);
    if (field === "l3" || field === "skillGroup") await setComboBoxValue(element, value);
    else setNativeValue(element, value);
  }
  function reportFillError(error) {
    console.error("[TBRAIN] Kh\xF4ng th\u1EC3 \u0111i\u1EC1n tr\u01B0\u1EDDng:", error);
    alert(`Kh\xF4ng th\u1EC3 \u0111i\u1EC1n tr\u01B0\u1EDDng: ${error.message}`);
  }
  async function runFillSingleL3() {
    const currentBtnId = "tb-inject-single-l3";
    setAllButtonsDisabled(true, currentBtnId);
    beginLabelPaste();
    try {
      await fillSelectedField(getFillRequest());
    } catch (error) {
      reportFillError(error);
    } finally {
      endLabelPaste();
      setAllButtonsDisabled(false, currentBtnId);
    }
  }
  async function runLoopFillL3() {
    if (isL3LoopRunning) {
      stopL3LoopRequested = true;
      return;
    }
    const currentBtnId = "tb-inject-l3-loop";
    const button = document.getElementById(currentBtnId);
    let started = false;
    try {
      const request = getFillRequest();
      const episodeButtons = Array.from(document.querySelectorAll('[data-testid^="episode-index-row-"]'));
      setAllButtonsDisabled(true, currentBtnId);
      beginLabelPaste();
      started = true;
      if (!episodeButtons.length) {
        await fillSelectedField(request);
        return;
      }
      isL3LoopRunning = true;
      stopL3LoopRequested = false;
      if (button) {
        button.disabled = false;
        button.style.opacity = "1";
        button.style.cursor = "pointer";
        button.textContent = "\u23F9 Stop";
        button.style.backgroundColor = "#dc2626";
      }
      for (const [index, episodeButton] of episodeButtons.entries()) {
        if (stopL3LoopRequested) break;
        episodeButton.scrollIntoView({ behavior: "smooth", block: "nearest" });
        episodeButton.click();
        await sleep(CONFIG.delayBetweenEpisodes);
        if (stopL3LoopRequested) break;
        try {
          await fillSelectedField(request);
        } catch (error) {
          throw new Error(`Episode ${index + 1}: ${error.message}`);
        }
        await sleep(300);
      }
    } catch (error) {
      reportFillError(error);
    } finally {
      isL3LoopRunning = false;
      stopL3LoopRequested = false;
      if (button) {
        button.textContent = "\u0110i\u1EC1n All";
        button.style.backgroundColor = "#059669";
      }
      if (started) {
        endLabelPaste();
        setAllButtonsDisabled(false, currentBtnId);
      }
    }
  }
  var CLIPBOARD_KEY, segmentClipboard, DIFFICULTY_NAMES, COLLECTION_SETTINGS, EPISODE_FLAGS, FLAG_SHORTCUTS, defaultFlagStates, faceClickVersions, flagDependencyListenerStarted, isL3LoopRunning, stopL3LoopRequested;
  var init_episode_copy_paste_l3 = __esm({
    "modules/episode-copy-paste-l3.js"() {
      init_episode_label_fields();
      CLIPBOARD_KEY = "tbHelperSegmentClipboard";
      segmentClipboard = storageGet(CLIPBOARD_KEY);
      DIFFICULTY_NAMES = ["Easy", "Medium", "Hard"];
      COLLECTION_SETTINGS = ["Indoor", "Outdoor"];
      EPISODE_FLAGS = ["faces_or_pii", "locomotion", "vehicles", "bystanders", "hands_out_of_frame"];
      FLAG_SHORTCUTS = [
        ["faces_or_pii", "Faces / PII"],
        ["locomotion", "Moving"],
        ["vehicles", "Vehicles"],
        ["bystanders", "People"],
        ["hands_out_of_frame", "Hands out"]
      ];
      defaultFlagStates = /* @__PURE__ */ new WeakMap();
      faceClickVersions = /* @__PURE__ */ new WeakMap();
      flagDependencyListenerStarted = false;
      isL3LoopRunning = false;
      stopL3LoopRequested = false;
    }
  });

  // modules/episode-label-suggestions.js
  var episode_label_suggestions_exports = {};
  __export(episode_label_suggestions_exports, {
    startEpisodeLabelSuggestions: () => startEpisodeLabelSuggestions
  });
  function startEpisodeLabelSuggestions() {
    "use strict";
    if (window.tbLabelTool && window.tbLabelTool.destroy) window.tbLabelTool.destroy();
    const STORAGE_KEY = "tb-standalone-label-data-v1";
    const DESC = 'textarea[data-testid="label-task-description"]';
    const ACTIVITY = 'input[data-testid*="activity" i], input[name*="activity" i], input[id*="activity" i], input[placeholder*="activity" i]';
    const SKILL = 'input[data-testid*="skill" i], input[name*="skill" i], input[id*="skill" i], input[placeholder*="skill" i]';
    const SCENE = 'input[data-testid*="scene" i], input[data-testid*="environment" i], input[name*="scene" i], input[id*="scene" i], input[placeholder*="scene" i], input[placeholder*="environment" i]';
    const STOP = /* @__PURE__ */ new Set(["the", "and", "for", "with", "from", "into", "then", "while", "this", "that", "its", "using", "them"]);
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const clean = (value) => value == null ? "" : String(value).replace(/\s+/g, " ").trim();
    const norm = (value) => clean(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\u0111/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
    const tokens = (value) => norm(value).split(" ").filter((token) => token.length > 1 && !STOP.has(token));
    const taskId = () => (location.pathname.match(/\/tasks\/([a-zA-Z0-9-]+)/) || [])[1] || "";
    const state = { records: [], profile: [], profileId: "", loading: false, collecting: false, stopped: false, anchor: null, items: [], active: -1, dismissed: null, recent: /* @__PURE__ */ new Set(), generation: 0, showAll: false, applying: false };
    async function getJson(path) {
      const candidate = findToken() || findToken(true);
      if (!candidate) throw new Error("Khong tim thay access token. Dang nhap lai Tbrain.");
      const response = await fetch(API_BASE + path, { headers: { Authorization: "Bearer " + candidate.token, Accept: "application/json" }, credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status + " " + path);
      return response.json();
    }
    function collectValues(object, key, values = /* @__PURE__ */ new Set(), depth = 0) {
      if (!object || typeof object !== "object" || depth > 8) return values;
      for (const [name, value] of Object.entries(object)) {
        if (name === key && typeof value === "string" && value.trim()) values.add(value.trim());
        else if (value && typeof value === "object") collectValues(value, key, values, depth + 1);
      }
      return values;
    }
    function groupOf(object) {
      return { l1: [...collectValues(object, "environment_l1")].join(", "), biz: [...collectValues(object, "business_name")].join(", ") };
    }
    function uniqueRows(rows) {
      const seen = /* @__PURE__ */ new Set();
      return (Array.isArray(rows) ? rows : []).filter((row) => {
        if (!row || typeof row !== "object") return false;
        const key = JSON.stringify(["desc", "act", "skill", "diff", "l3", "setting", "realWork"].map((field) => clean(row[field]).toLowerCase()));
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    function extract(submission, id, sid, task) {
      const group = groupOf(submission);
      const fallback = groupOf(task);
      const rows = [];
      for (const artifact of submission.artifacts || []) {
        const episodes = artifact && artifact.data && artifact.data.episodes;
        if (!Array.isArray(episodes)) continue;
        for (const episode of episodes) {
          const labels = episode && episode.labels;
          if (!labels || typeof labels !== "object") continue;
          const setting = ["collection_setting", "setting", "environment_setting", "scene_setting"].map((key) => clean(labels[key])).find(Boolean) || Object.values(labels).map(clean).find((value) => /^(indoor|outdoor)$/i.test(value)) || "";
          const realWork = ["real_worker_status", "real_work", "real_work_status", "is_real_work"].map((key) => clean(labels[key])).find(Boolean) || "";
          const row = { desc: clean(labels.task_description), act: clean(labels.activity_key), skill: clean(labels.skill_group), diff: clean(labels.task_difficulty), l3: clean(labels.environment_l3), setting, realWork };
          if (Object.values(row).some(Boolean)) rows.push(row);
        }
      }
      return { taskId: id, submissionId: sid, l1: group.l1 || fallback.l1, biz: group.biz || fallback.biz, rows: uniqueRows(rows) };
    }
    function listRows(payload) {
      if (Array.isArray(payload)) return payload;
      for (const key of ["data", "tasks", "items", "results"]) if (payload && Array.isArray(payload[key])) return payload[key];
      throw new Error("Du lieu danh sach task khong hop le");
    }
    async function collect(options = {}) {
      if (state.collecting) throw new Error("Dang thu thap du lieu");
      state.collecting = true;
      state.stopped = false;
      syncMenu();
      const records = new Map(state.records.map((record) => [record.taskId, record]));
      let fetched = 0, errors = 0;
      try {
        const project = PROJECT_ID;
        const pageSize = 100;
        const first = await getJson("/api/v1/tasks?page=1&pageSize=" + pageSize + "&projectId=" + encodeURIComponent(project));
        const tasks = listRows(first).slice();
        let pages = 1;
        if (!Array.isArray(first)) {
          const total = Number(first && first.pagination && first.pagination.total);
          if (!Number.isSafeInteger(total) || total < 0) throw new Error("Thieu pagination.total trong danh sach task");
          pages = Math.max(1, Math.ceil(total / pageSize));
        }
        for (let page = 2; page <= pages && !state.stopped; page++) {
          await wait(250);
          tasks.push(...listRows(await getJson("/api/v1/tasks?page=" + page + "&pageSize=" + pageSize + "&projectId=" + encodeURIComponent(project))));
        }
        const unique = /* @__PURE__ */ new Map();
        for (const task of tasks) {
          const status = clean(task && task.status).toLowerCase().replace(/[_\s]+/g, " ");
          const id = task && (task.id != null ? task.id : task.taskId != null ? task.taskId : task._id);
          if (id != null && /^(delivered|approved|passed|pass|accepted|completed)( |$)/.test(status)) unique.set(String(id), task);
        }
        const limit = Math.max(0, Math.floor(Number(options.limit) || 0));
        for (const [id] of unique) {
          if (state.stopped || limit && fetched + errors >= limit) break;
          if (!options.force && records.has(id)) continue;
          try {
            await wait(250);
            const task = await getJson("/api/v1/tasks/" + encodeURIComponent(id));
            const sid = task && task.submission && task.submission.id;
            if (sid == null || !String(sid).trim()) throw new Error("Task khong co submission");
            await wait(250);
            const submission = await getJson("/api/v1/submissions/" + encodeURIComponent(String(sid)));
            records.set(id, extract(submission, id, String(sid), task));
            fetched++;
            console.log("[LabelTool] Da tai", fetched, "/", unique.size, "task:", id);
          } catch (error) {
            errors++;
            console.warn("[LabelTool] Bo qua task", id, error.message);
            if (/HTTP (401|403|429)\b/.test(error.message)) break;
          }
        }
      } finally {
        state.records = [...records.values()].map((record) => ({ ...record, rows: uniqueRows(record.rows) }));
        state.profileId = "";
        state.generation++;
        state.collecting = false;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
        } catch (error) {
          console.warn("[LabelTool] Khong luu duoc cache:", error.message);
        }
        syncMenu();
        if (state.anchor && state.anchor.isConnected) void loadProfile();
        console.log("[LabelTool] Da tai:", fetched, "| Loi:", errors, "| Tong task cache:", state.records.length);
      }
      return { fetched, errors, tasks: state.records.length, stopped: state.stopped };
    }
    async function loadProfile() {
      const id = taskId();
      if (!id || state.loading || state.profileId === id) return;
      state.loading = true;
      const generation = state.generation;
      try {
        const task = await getJson("/api/v1/tasks/" + encodeURIComponent(id));
        let group = groupOf(task);
        if (!group.l1 && !group.biz && task && task.submission && task.submission.id != null) {
          group = groupOf(await getJson("/api/v1/submissions/" + encodeURIComponent(String(task.submission.id))));
        }
        if (id !== taskId() || generation !== state.generation) return;
        const l1 = clean(group.l1).toLowerCase(), biz = clean(group.biz).toLowerCase();
        const scopes = [];
        if (l1 && biz) scopes.push(["l1+biz", (record) => clean(record.l1).toLowerCase() === l1 && clean(record.biz).toLowerCase() === biz]);
        if (l1) scopes.push(["l1", (record) => clean(record.l1).toLowerCase() === l1]);
        if (biz) scopes.push(["biz", (record) => clean(record.biz).toLowerCase() === biz]);
        scopes.push(["all", () => true]);
        let selected = [], scope = "all";
        for (const [name, match] of scopes) {
          selected = state.records.filter(match);
          if (selected.length) {
            scope = name;
            break;
          }
        }
        const groups = /* @__PURE__ */ new Map();
        for (const record of selected) for (const row of record.rows) {
          if (!row.desc) continue;
          const key = JSON.stringify([norm(row.desc), clean(row.act).toLowerCase(), clean(row.skill).toLowerCase(), clean(row.diff).toLowerCase(), clean(row.l3).toLowerCase()]);
          const item = groups.get(key) || { ...row, key, n: 0 };
          item.n++;
          groups.set(key, item);
        }
        state.profile = [...groups.values()].sort((left, right) => right.n - left.n || left.desc.localeCompare(right.desc));
        state.profileId = id;
        state.scopeLabel = { "l1+biz": "L1 + Business", l1: "L1", biz: "Business", all: "All tasks" }[scope] + (scope === "all" ? "" : " \xB7 " + [scope !== "biz" && group.l1, scope !== "l1" && group.biz].filter(Boolean).join(" \u203A "));
        state.recent.clear();
        console.log("[LabelTool] Task:", id, "| Pham vi:", scope, "| L1:", group.l1, "| Business:", group.biz, "| Goi y:", state.profile.length);
      } catch (error) {
        console.warn("[LabelTool] Khong tai duoc nhom task:", error.message);
      } finally {
        state.loading = false;
        if (state.anchor && state.anchor.isConnected) {
          render();
          if (id !== taskId() || generation !== state.generation) void loadProfile();
        }
      }
    }
    function setValue(element, value) {
      const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      setter.call(element, value);
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function clickOption(value) {
      const target = norm(value);
      const elements = document.querySelectorAll('[role="option"], [role="radio"], button, label');
      const match = [...elements].find((element) => element.getClientRects().length && norm(element.textContent) === target);
      if (match) match.click();
      return !!match;
    }
    function findScene() {
      const scene = document.querySelector('input[data-testid*="l3" i], input[name*="l3" i], input[id*="l3" i]:not(#tb-l3-custom-input), input[placeholder*="l3" i]:not(#tb-l3-custom-input)');
      if (scene) return scene;
      const labels = document.querySelectorAll("label, span, p, div");
      const label = [...labels].find((element) => element.children.length <= 2 && /^(scene environment l3|environment l3|scene|l3)(\b|$)/.test(norm(element.textContent)));
      if (!label) return document.querySelector(SCENE);
      if (label.tagName === "LABEL" && label.htmlFor) {
        const linked = document.getElementById(label.htmlFor);
        if (linked && linked.tagName === "INPUT") return linked;
      }
      let parent = label;
      for (let depth = 0; depth < 4 && parent; depth++, parent = parent.parentElement) {
        const input = parent.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])');
        if (input) return input;
      }
      return document.querySelector(SCENE);
    }
    async function pick(index) {
      const item = state.items[index], anchor = state.anchor, id = taskId();
      if (!item || !anchor || !anchor.isConnected || state.applying) return;
      close();
      state.applying = true;
      try {
        setValue(anchor, item.desc);
        const activity = document.querySelector(ACTIVITY);
        if (activity && item.act) setValue(activity, item.act);
        const skill = document.querySelector(SKILL);
        if (skill && item.skill) {
          skill.focus();
          skill.click();
          setValue(skill, item.skill);
          await wait(250);
          if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor) return;
          if (!clickOption(item.skill)) console.warn("[LabelTool] Khong tim thay lua chon Skill, hay kiem tra lai:", item.skill);
        }
        if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor) return;
        if (item.diff && !clickOption(item.diff)) console.warn("[LabelTool] Khong tim thay Difficulty, hay kiem tra lai:", item.diff);
        const scene = findScene();
        const l3 = clean(item.l3);
        if (scene && l3 && clean(scene.value) !== l3) {
          scene.focus();
          scene.click();
          await wait(100);
          if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor || !scene.isConnected) return;
          setValue(scene, l3);
          await wait(200);
          if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor || !scene.isConnected) return;
          if (!clickOption(l3)) {
            for (const type of ["keydown", "keypress", "keyup"]) scene.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
          }
          await wait(150);
          if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor || !scene.isConnected) return;
          scene.blur();
          if (clean(scene.value) !== l3) console.warn("[LabelTool] Khong xac nhan duoc L3, hay kiem tra lai:", l3);
        } else if (l3 && !scene) console.warn("[LabelTool] Khong tim thay o L3, hay kiem tra lai:", l3);
        state.recent.add(item.key);
      } finally {
        state.applying = false;
      }
    }
    const pop = document.createElement("div");
    pop.id = "tb-standalone-label-suggest";
    pop.hidden = true;
    pop.setAttribute("role", "listbox");
    pop.setAttribute("aria-label", "Label suggestions");
    document.body.appendChild(pop);
    const suggestStyle = document.createElement("style");
    suggestStyle.textContent = `
        #tb-standalone-label-suggest {
            position: fixed; z-index: 2147483640;
            width: min(560px, calc(100vw - 16px)); max-height: 360px;
            display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box;
            background: #0f172a; color: #e2e8f0;
            border: 1px solid rgba(148,163,184,.25); border-radius: 10px;
            box-shadow: 0 18px 48px rgba(0,0,0,.45);
            font-family: inherit; font-size: 12px; line-height: 1.4;
        }
        #tb-standalone-label-suggest[hidden] { display: none !important; }
        #tb-standalone-label-suggest .tbls-head {
            flex-shrink: 0; height: 30px; padding: 0 10px;
            display: flex; align-items: center; justify-content: space-between; gap: 8px;
            border-bottom: 1px solid rgba(148,163,184,.14);
        }
        #tb-standalone-label-suggest .tbls-title { color: #94a3b8; font-size: 10px; font-weight: 600; letter-spacing: .5px; text-transform: uppercase; }
        #tb-standalone-label-suggest .tbls-scope { max-width: 65%; color: #64748b; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        #tb-standalone-label-suggest .tbls-list {
            flex: 1; min-height: 0; overflow-y: auto; padding: 4px;
            scrollbar-width: thin; scrollbar-color: rgba(148,163,184,.3) transparent;
        }
        #tb-standalone-label-suggest .tbls-item {
            display: block; width: 100%; box-sizing: border-box; margin: 0 0 2px; padding: 7px 9px;
            border: 1px solid transparent; border-radius: 7px; background: transparent;
            color: inherit; font: inherit; text-align: left; cursor: pointer;
            transition: background-color .12s ease, border-color .12s ease;
        }
        #tb-standalone-label-suggest .tbls-item:hover { background: rgba(71,85,105,.22); }
        #tb-standalone-label-suggest .tbls-item[aria-selected="true"] { background: rgba(99,102,241,.16); border-color: rgba(99,102,241,.55); }
        #tb-standalone-label-suggest .tbls-row { display: flex; align-items: flex-start; gap: 8px; }
        #tb-standalone-label-suggest .tbls-desc { flex: 1; min-width: 0; color: #f8fafc; font-size: 12px; font-weight: 600; }
        #tb-standalone-label-suggest .tbls-desc mark { padding: 0 1px; border-radius: 3px; background: rgba(99,102,241,.3); color: #c7d2fe; }
        #tb-standalone-label-suggest .tbls-count {
            flex-shrink: 0; padding: 1px 6px; border-radius: 999px;
            background: rgba(148,163,184,.12); color: #94a3b8; font-size: 10px; font-weight: 600;
        }
        #tb-standalone-label-suggest .tbls-meta { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
        #tb-standalone-label-suggest .tbls-chip {
            display: inline-flex; align-items: center; gap: 4px; height: 18px; max-width: 100%; padding: 0 6px;
            border: 1px solid rgba(148,163,184,.18); border-radius: 5px; background: rgba(2,6,23,.55);
            color: #cbd5e1; font-size: 10px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        #tb-standalone-label-suggest .tbls-chip b { color: #64748b; font-weight: 600; }
        #tb-standalone-label-suggest .tbls-chip.act { color: #a5b4fc; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
        #tb-standalone-label-suggest .tbls-chip.skill { color: #c7d2fe; border-color: rgba(99,102,241,.35); background: rgba(99,102,241,.10); }
        #tb-standalone-label-suggest .tbls-chip.easy { color: #34d399; border-color: rgba(16,185,129,.35); background: rgba(16,185,129,.10); }
        #tb-standalone-label-suggest .tbls-chip.medium { color: #fbbf24; border-color: rgba(245,158,11,.35); background: rgba(245,158,11,.10); }
        #tb-standalone-label-suggest .tbls-chip.hard { color: #f87171; border-color: rgba(239,68,68,.35); background: rgba(239,68,68,.10); }
        #tb-standalone-label-suggest .tbls-empty { padding: 18px 12px; color: #94a3b8; font-size: 11px; text-align: center; }
        #tb-standalone-label-suggest .tbls-empty small { display: block; margin-top: 4px; color: #64748b; font-size: 10px; }
        #tb-standalone-label-suggest .tbls-spin {
            display: inline-block; width: 11px; height: 11px; margin-right: 6px; vertical-align: -2px;
            border: 2px solid rgba(148,163,184,.3); border-top-color: #6366f1; border-radius: 50%;
            animation: tbls-spin .8s linear infinite;
        }
        @keyframes tbls-spin { to { transform: rotate(360deg); } }
        #tb-standalone-label-suggest .tbls-foot {
            flex-shrink: 0; height: 26px; padding: 0 10px;
            display: flex; align-items: center; gap: 12px;
            border-top: 1px solid rgba(148,163,184,.14); color: #64748b; font-size: 10px;
        }
        #tb-standalone-label-suggest .tbls-foot kbd {
            margin-right: 3px; padding: 0 4px; border-radius: 4px;
            background: rgba(148,163,184,.14); color: #cbd5e1;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9px;
        }
    `;
    document.head.appendChild(suggestStyle);
    function position() {
      if (!state.anchor || pop.hidden) return;
      const rect = state.anchor.getBoundingClientRect();
      pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - pop.offsetWidth - 8)) + "px";
      const below = rect.bottom + 4;
      pop.style.top = Math.max(8, below + pop.offsetHeight > window.innerHeight && rect.top > pop.offsetHeight ? rect.top - pop.offsetHeight - 4 : below) + "px";
    }
    function highlightText(target, text, words) {
      const parts = words.filter((word) => word.length >= 2).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      if (!parts.length) {
        target.textContent = text;
        return;
      }
      const regex = new RegExp("(" + parts.join("|") + ")", "gi");
      let last = 0;
      for (const match of text.matchAll(regex)) {
        if (match.index > last) target.append(text.slice(last, match.index));
        const mark = document.createElement("mark");
        mark.textContent = match[0];
        target.append(mark);
        last = match.index + match[0].length;
      }
      if (last < text.length) target.append(text.slice(last));
    }
    function makeChip(className, value, label) {
      const chip = document.createElement("span");
      chip.className = "tbls-chip " + className;
      chip.title = (label ? label + ": " : "") + value;
      if (label) {
        const prefix = document.createElement("b");
        prefix.textContent = label;
        chip.append(prefix);
      }
      chip.append(value);
      return chip;
    }
    function render() {
      if (!state.anchor || pop.hidden) return;
      const queryText = state.showAll ? "" : state.anchor.value;
      const query = tokens(queryText);
      const queryNorm = norm(queryText);
      const max = Math.max(1, ...state.profile.map((item) => item.n));
      state.items = state.profile.map((item) => {
        const itemTokens = new Set(tokens(item.desc + " " + item.act));
        let hits = 0;
        for (const word of query) {
          if (itemTokens.has(word)) hits++;
          else if (word.length >= 3 && [...itemTokens].some((token) => token.startsWith(word) || token.length >= 4 && word.startsWith(token))) hits += 0.7;
        }
        const similarity = query.length ? hits / query.length + (norm(item.desc).startsWith(queryNorm) ? 0.5 : 0) : 0;
        return { item, score: similarity * 3 + Math.log(1 + item.n) / Math.log(1 + max) * 0.6 + (state.recent.has(item.key) ? 0.8 : 0) };
      }).sort((left, right) => right.score - left.score).slice(0, 40).map((entry) => entry.item);
      if (state.active >= state.items.length) state.active = -1;
      const head = document.createElement("div");
      head.className = "tbls-head";
      const title = document.createElement("span");
      title.className = "tbls-title";
      title.textContent = "Suggestions" + (state.items.length ? " \xB7 " + state.items.length : "");
      const scope = document.createElement("span");
      scope.className = "tbls-scope";
      scope.textContent = scope.title = state.scopeLabel || "";
      head.append(title, scope);
      const list = document.createElement("div");
      list.className = "tbls-list";
      if (!state.items.length) {
        const empty = document.createElement("div");
        empty.className = "tbls-empty";
        if (state.loading) {
          const spin = document.createElement("span");
          spin.className = "tbls-spin";
          empty.append(spin, "\u0110ang t\u1EA3i g\u1EE3i \xFD...");
        } else {
          const hint = document.createElement("small");
          hint.textContent = state.records.length ? "Kh\xF4ng c\xF3 g\u1EE3i \xFD cho nh\xF3m task n\xE0y." : "M\u1EDF menu t\xE0i kho\u1EA3n \u2192 Collect Data ho\u1EB7c Upload JSON.";
          empty.append("Ch\u01B0a c\xF3 g\u1EE3i \xFD", hint);
        }
        list.appendChild(empty);
      }
      state.items.forEach((item, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.tabIndex = -1;
        button.className = "tbls-item";
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", String(index === state.active));
        const row = document.createElement("div");
        row.className = "tbls-row";
        const desc = document.createElement("div");
        desc.className = "tbls-desc";
        highlightText(desc, item.desc, query);
        const count = document.createElement("span");
        count.className = "tbls-count";
        count.textContent = "\xD7" + item.n;
        count.title = "\u0110\xE3 d\xF9ng " + item.n + " l\u1EA7n";
        row.append(desc, count);
        const meta = document.createElement("div");
        meta.className = "tbls-meta";
        if (item.act) meta.append(makeChip("act", item.act));
        if (item.skill) meta.append(makeChip("skill", item.skill));
        if (item.diff) meta.append(makeChip(item.diff.toLowerCase(), item.diff));
        if (item.l3) meta.append(makeChip("l3", item.l3, "L3"));
        button.append(row);
        if (meta.childNodes.length) button.append(meta);
        button.addEventListener("mousedown", (event) => {
          event.preventDefault();
          void pick(index);
        });
        list.appendChild(button);
      });
      const foot = document.createElement("div");
      foot.className = "tbls-foot";
      for (const [key, text] of [["\u2191\u2193", "Navigate"], ["Enter", "Apply"], ["Esc", "Close"], ["Alt+\u2193", "Show all"]]) {
        const hint = document.createElement("span");
        const kbd = document.createElement("kbd");
        kbd.textContent = key;
        hint.append(kbd, text);
        foot.appendChild(hint);
      }
      pop.replaceChildren(head, list, foot);
      position();
    }
    function open(element, all = false) {
      if (isLabelPasteActive() || !element || element.disabled || element.readOnly) return;
      if (state.profileId !== taskId()) state.profile = [];
      state.anchor = element;
      state.active = -1;
      state.showAll = all;
      pop.hidden = false;
      render();
      void loadProfile();
    }
    function close() {
      pop.hidden = true;
      state.anchor = null;
      state.active = -1;
    }
    function onFocus(event) {
      if (isLabelPasteActive() || state.applying || !event.target.matches || !event.target.matches(DESC)) return;
      state.dismissed = null;
      const text = clean(event.target.value);
      if (!text || text.split(" ").length < 5 || !/^[A-Za-z]+ing\b/.test(text)) open(event.target);
    }
    function onInput(event) {
      if (isLabelPasteActive() || state.applying || !event.target.matches || !event.target.matches(DESC) || state.dismissed === event.target) return;
      state.showAll = false;
      if (state.anchor !== event.target) open(event.target);
      else {
        state.active = -1;
        render();
      }
    }
    function onKey(event) {
      if (isLabelPasteActive() || !event.target.matches || !event.target.matches(DESC)) return;
      if (event.altKey && event.key === "ArrowDown") {
        event.preventDefault();
        state.dismissed = null;
        open(event.target, true);
        return;
      }
      if (pop.hidden || event.target !== state.anchor || event.isComposing) return;
      if (event.key === "Escape") {
        event.preventDefault();
        state.dismissed = event.target;
        close();
      } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && state.items.length && !/\n/.test(event.target.value)) {
        event.preventDefault();
        const delta = event.key === "ArrowDown" ? 1 : -1;
        state.active = state.active < 0 ? delta > 0 ? 0 : state.items.length - 1 : (state.active + delta + state.items.length) % state.items.length;
        render();
        const active = pop.querySelector('[aria-selected="true"]');
        if (active) active.scrollIntoView({ block: "nearest" });
      } else if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.altKey && state.active >= 0) {
        event.preventDefault();
        void pick(state.active);
      }
    }
    function onBlur(event) {
      if (event.target === state.anchor) setTimeout(() => {
        if (document.activeElement !== state.anchor) close();
      }, 150);
    }
    function download() {
      const blob = new Blob([JSON.stringify(state.records, null, 2)], { type: "application/json" });
      const url2 = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url2;
      link.download = "tbrain-labels-" + (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url2), 1e3);
    }
    function importRecords(input) {
      if (state.collecting) throw new Error("Vui long doi Collect Data hoan tat truoc khi upload");
      if (!Array.isArray(input)) throw new Error("File JSON phai la danh sach task");
      const fields = ["desc", "act", "skill", "diff", "l3", "setting", "realWork"];
      const records = new Map(state.records.map((record) => [record.taskId, record]));
      for (const record of input) {
        if (!record || typeof record !== "object" || Array.isArray(record) || typeof record.taskId !== "string" || !clean(record.taskId) || !Array.isArray(record.rows))
          throw new Error("Moi task phai co taskId va rows hop le");
        for (const field of ["submissionId", "l1", "biz"]) {
          if (record[field] != null && typeof record[field] !== "string") throw new Error("Truong " + field + " khong hop le");
        }
        const rows = record.rows.map((row) => {
          if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Nhan khong hop le");
          const result = {};
          for (const field of fields) {
            if (row[field] != null && typeof row[field] !== "string") throw new Error("Truong nhan " + field + " khong hop le");
            result[field] = clean(row[field]);
          }
          return result;
        });
        const id = clean(record.taskId);
        const previous = records.get(id);
        for (const field of ["submissionId", "l1", "biz"]) {
          if (previous && clean(previous[field]) && clean(record[field]) && clean(previous[field]).toLowerCase() !== clean(record[field]).toLowerCase())
            throw new Error("Task " + id + " co " + field + " khac voi cache");
        }
        records.set(id, {
          taskId: id,
          submissionId: clean(previous && previous.submissionId) || clean(record.submissionId),
          l1: clean(previous && previous.l1) || clean(record.l1),
          biz: clean(previous && previous.biz) || clean(record.biz),
          rows: uniqueRows([...previous ? previous.rows : [], ...rows])
        });
      }
      const merged = [...records.values()];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      state.records = merged;
      state.profileId = "";
      state.generation++;
      if (state.anchor && state.anchor.isConnected) void loadProfile();
      return { imported: input.length, tasks: merged.length };
    }
    const uploadInput = document.createElement("input");
    uploadInput.type = "file";
    uploadInput.accept = ".json,application/json";
    uploadInput.hidden = true;
    document.body.appendChild(uploadInput);
    uploadInput.addEventListener("change", async () => {
      const file = uploadInput.files && uploadInput.files[0];
      if (!file) return;
      try {
        const result = importRecords(JSON.parse(await file.text()));
        alert("Da upload " + result.imported + " task. Tong cache: " + result.tasks + " task.");
      } catch (error) {
        alert("Upload JSON that bai: " + error.message);
      } finally {
        uploadInput.value = "";
      }
    });
    const menuStyle = document.createElement("style");
    menuStyle.textContent = `
        #tb-label-tool-menu { padding: 6px 2px; }
        #tb-label-tool-menu .tb-label-tool-button {
            box-sizing: border-box;
            min-width: 0;
            padding: 7px 5px;
            border: 1px solid rgba(148, 163, 184, 0.25);
            border-radius: 6px;
            background: #0f172a;
            color: #e2e8f0;
            font-size: 11px;
            font-weight: 600;
            line-height: 1.3;
            text-align: center;
            cursor: pointer;
        }
        #tb-label-tool-menu .tb-label-tool-button:hover:not(:disabled) { background: #263449; }
        #tb-label-tool-menu .tb-label-tool-button:focus-visible { outline: 2px solid #94a3b8; outline-offset: 2px; }
        #tb-label-tool-menu .tb-label-tool-button:disabled { opacity: 0.65; cursor: wait; }
    `;
    document.head.appendChild(menuStyle);
    function syncMenu() {
      const menu = document.querySelector('[data-testid="user-menu"]');
      const logout = menu && menu.querySelector('[data-testid="user-menu-logout"]');
      if (!logout || logout.parentElement !== menu) return;
      let controls = menu.querySelector("#tb-label-tool-menu");
      if (!controls) {
        controls = document.createElement("div");
        controls.id = "tb-label-tool-menu";
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.gap = "6px";
        row.style.marginBottom = "6px";
        const makeButton = (text2, title) => {
          const button2 = document.createElement("button");
          button2.type = "button";
          button2.className = "tb-label-tool-button";
          button2.textContent = text2;
          button2.title = title;
          return button2;
        };
        const downloadButton = makeButton("Download", "Download JSON");
        const collectButton = makeButton("Collect Data", "Thu thap du lieu task Delivered");
        const uploadButton = makeButton("Upload JSON", "Gop du lieu tu file JSON");
        downloadButton.style.flex = "1";
        collectButton.style.flex = "1";
        uploadButton.style.width = "100%";
        collectButton.dataset.labelCollect = "";
        downloadButton.addEventListener("click", download);
        collectButton.addEventListener("click", async () => {
          try {
            const result = await collect();
            alert("Collect xong: " + result.fetched + " task moi, " + result.errors + " loi. Tong cache: " + result.tasks + " task.");
          } catch (error) {
            alert("Collect that bai: " + error.message);
          }
        });
        uploadButton.addEventListener("click", () => uploadInput.click());
        row.append(downloadButton, collectButton);
        controls.append(row, uploadButton);
        menu.insertBefore(controls, logout);
      }
      const button = controls.querySelector("[data-label-collect]");
      button.disabled = state.collecting;
      const text = state.collecting ? "Collecting..." : "Collect Data";
      if (button.textContent !== text) button.textContent = text;
    }
    const menuObserver = new MutationObserver(syncMenu);
    menuObserver.observe(document.body, { childList: true, subtree: true });
    syncMenu();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) state.records = saved.map((record) => ({ ...record, rows: uniqueRows(record.rows) }));
    } catch (error) {
      console.warn("[LabelTool] Khong doc duoc cache:", error.message);
    }
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("focusout", onBlur, true);
    document.addEventListener("input", onInput, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener(pasteStateEvent, close);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    window.tbLabelTool = {
      collect,
      download,
      importRecords,
      stop() {
        state.stopped = true;
      },
      data() {
        return state.records;
      },
      status() {
        return { taskId: taskId(), cachedTasks: state.records.length, suggestions: state.profile.length, loading: state.loading, collecting: state.collecting };
      },
      open() {
        const element = document.querySelector(DESC);
        if (element) {
          element.focus();
          open(element, true);
        } else console.warn("[LabelTool] Khong tim thay Description");
      },
      destroy() {
        state.stopped = true;
        state.generation++;
        document.removeEventListener("focusin", onFocus, true);
        document.removeEventListener("focusout", onBlur, true);
        document.removeEventListener("input", onInput, true);
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener(pasteStateEvent, close);
        window.removeEventListener("resize", position);
        window.removeEventListener("scroll", position, true);
        menuObserver.disconnect();
        document.getElementById("tb-label-tool-menu")?.remove();
        menuStyle.remove();
        suggestStyle.remove();
        pop.remove();
        uploadInput.remove();
        if (window.tbLabelTool === this) delete window.tbLabelTool;
      }
    };
    console.log("[LabelTool] San sang. Thu thap: await tbLabelTool.collect({ limit: 10 }); Xem: tbLabelTool.status(); Mo: tbLabelTool.open(); Dung: tbLabelTool.destroy().");
  }
  var init_episode_label_suggestions = __esm({
    "modules/episode-label-suggestions.js"() {
      init_tbrain_auth_api();
      init_episode_label_fields();
    }
  });

  // modules/task-auto-fetch-schedule.js
  var task_auto_fetch_schedule_exports = {};
  __export(task_auto_fetch_schedule_exports, {
    BURST_KEY: () => BURST_KEY,
    EXCLUDED_TASK_L1: () => EXCLUDED_TASK_L1,
    EXCLUDED_TASK_L1_STORAGE_KEY: () => EXCLUDED_TASK_L1_STORAGE_KEY,
    POLL_MIN_STORAGE_KEY: () => POLL_MIN_STORAGE_KEY,
    REST_KEY: () => REST_KEY,
    SCHEDULE_KEY: () => SCHEDULE_KEY,
    SCHEDULE_STATE_KEY: () => SCHEDULE_STATE_KEY,
    checkFetchSchedule: () => checkFetchSchedule,
    fetchLog: () => fetchLog,
    fetchSettings: () => fetchSettings,
    getFetchSchedule: () => getFetchSchedule,
    isBurstEnabled: () => isBurstEnabled,
    isFetchTaskEnabled: () => isFetchTaskEnabled,
    setFetchActive: () => setFetchActive,
    startAutoFetch: () => startAutoFetch,
    updateScheduleButtonUI: () => updateScheduleButtonUI
  });
  function loadExcludedTaskL1() {
    try {
      const saved = localStorage.getItem(EXCLUDED_TASK_L1_STORAGE_KEY);
      if (saved === null) return new Set(DEFAULT_EXCLUDED_TASK_L1);
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new TypeError("Expected an array of L1 values");
      return new Set(parsed.filter((value) => typeof value === "string").map((value) => value.trim()).filter(Boolean));
    } catch (error) {
      console.warn("Could not load excluded L1 settings:", error);
      return new Set(DEFAULT_EXCLUDED_TASK_L1);
    }
  }
  function getAdaptivePollInterval() {
    const min = Math.ceil(POLL_MIN_SECONDS * 1e3);
    const max = Math.max(POLL_INTERVAL, min);
    return min + Math.floor(Math.random() * (max - min + 1));
  }
  function loadPendingClaimCheck() {
    const raw = localStorage.getItem(PENDING_CLAIM_KEY);
    if (!raw) return null;
    try {
      const pending = JSON.parse(raw);
      if (!pending || typeof pending.taskName !== "string" || !Number.isFinite(Number(pending.durationMinutes))) {
        throw new Error("D\u1EEF li\u1EC7u x\xE1c minh task \u0111ang ch\u1EDD kh\xF4ng h\u1EE3p l\u1EC7.");
      }
      return {
        taskName: pending.taskName,
        durationMinutes: Number(pending.durationMinutes)
      };
    } catch (error) {
      fetchLog(`Kh\xF4ng \u0111\u1ECDc \u0111\u01B0\u1EE3c l\u1EA7n x\xE1c minh task \u0111ang ch\u1EDD: ${error instanceof Error ? error.message : String(error)}`);
      localStorage.removeItem(PENDING_CLAIM_KEY);
      return null;
    }
  }
  function savePendingClaimCheck(task) {
    const pending = {
      taskName: task.taskName,
      durationMinutes: task.durationMinutes
    };
    localStorage.setItem(PENDING_CLAIM_KEY, JSON.stringify(pending));
    pendingClaimCheck = pending;
  }
  function clearPendingClaimCheck() {
    localStorage.removeItem(PENDING_CLAIM_KEY);
    pendingClaimCheck = null;
  }
  function getTaskApiToken() {
    const candidate = findToken() || findToken(true);
    if (!candidate) throw new Error("Kh\xF4ng t\xECm th\u1EA5y access token \u0111\u1EC3 ki\u1EC3m tra status task.");
    return candidate.token;
  }
  async function fetchProjectTasks(token) {
    const body = await reportGetJson(TASK_STATUS_API_URL, token);
    if (!Array.isArray(body?.data)) throw new Error("API task kh\xF4ng tr\u1EA3 v\u1EC1 danh s\xE1ch data h\u1EE3p l\u1EC7.");
    return body.data;
  }
  function isClaimedTask(task) {
    return String(task?.status || "").trim().toLowerCase() === "claimed";
  }
  function findClaimedTask(tasks) {
    return tasks.find(isClaimedTask) || null;
  }
  async function waitForClaimedTask() {
    const deadline = Date.now() + TASK_STATUS_TIMEOUT;
    let lastCheckSucceeded = false;
    let lastError = null;
    while (Date.now() < deadline && !stopped && isFetchTaskEnabled()) {
      try {
        const tasks = await fetchProjectTasks(getTaskApiToken());
        lastCheckSucceeded = true;
        lastError = null;
        const claimedTask = findClaimedTask(tasks);
        if (claimedTask) return { task: claimedTask, checked: true };
      } catch (error) {
        lastCheckSucceeded = false;
        lastError = error;
      }
      const remaining = deadline - Date.now();
      if (remaining > 0) await sleep2(Math.min(TASK_STATUS_POLL_INTERVAL, remaining));
    }
    if (!lastCheckSucceeded && lastError) {
      fetchLog(`Kh\xF4ng ki\u1EC3m tra \u0111\u01B0\u1EE3c status claimed: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
    }
    return { task: null, checked: lastCheckSucceeded };
  }
  async function showAcquireNotification(task, fallback) {
    beep();
    const id = getTaskId(task) || fallback.taskName;
    const taskSeconds = Number(task?.durationSeconds);
    const fallbackSeconds = Number(fallback.durationMinutes) * 60;
    const durationSeconds = Number.isFinite(taskSeconds) ? taskSeconds : fallbackSeconds;
    const hours = Number.isFinite(durationSeconds) ? (durationSeconds / 3600).toFixed(2) : "Unknown";
    const title = "\u{1F680} \u0110\xE3 nh\u1EADn Task m\u1EDBi th\xE0nh c\xF4ng!";
    const body = `ID: ${id}
Th\u1EDDi l\u01B0\u1EE3ng: ${hours} gi\u1EDD`;
    showInPageNotification(title, body);
    if (!await ensurePermission()) {
      log.info("[NOTIFICATION PERMISSION DENIED]", task);
      return;
    }
    try {
      const notification = new Notification(title, {
        body,
        tag: `tbrain-acquired-${id}`,
        renotify: true
      });
      notification.onclick = (event) => {
        event.preventDefault();
        window.open(CLICK_URL, "_blank");
        try {
          window.focus();
        } catch (_) {
        }
        notification.close();
      };
    } catch (error) {
      log.error("Notification failed:", error instanceof Error ? error.message : String(error));
    }
  }
  function getTasksTab() {
    return document.querySelector('button[data-testid="my-project-tab-tasks"]');
  }
  function getOpenTasksTab() {
    return document.querySelector('button[data-testid="my-project-tab-pool"]');
  }
  function isSelected(tab) {
    return tab?.getAttribute("aria-selected") === "true";
  }
  async function switchTaskTab(tab) {
    if (!tab) throw new Error("Kh\xF4ng t\xECm th\u1EA5y tab.");
    if (!isSelected(tab)) {
      tab.click();
      await sleep2(TASK_TAB_LOAD_DELAY);
    }
  }
  function parseDurationToMinutes(text) {
    if (!text) return 0;
    const value = text.trim().toLowerCase().replace(/,/g, ".");
    const timeMatch = value.match(/^(\d{1,3}):(\d{1,2})(?::(\d{1,2}))?$/);
    if (timeMatch) {
      const hours = Number(timeMatch[1]) || 0;
      const minutes = Number(timeMatch[2]) || 0;
      const seconds = Number(timeMatch[3]) || 0;
      return hours * 60 + minutes + seconds / 60;
    }
    let totalMinutes = 0;
    const hourMatch = value.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
    const minuteMatch = value.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/);
    const secondMatch = value.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/);
    if (hourMatch) totalMinutes += Number(hourMatch[1]) * 60;
    if (minuteMatch) totalMinutes += Number(minuteMatch[1]);
    if (secondMatch) totalMinutes += Number(secondMatch[1]) / 60;
    return totalMinutes;
  }
  function getTaskData(row) {
    const cells = row.querySelectorAll("td");
    const taskName = cells[0]?.querySelector("p[title]")?.getAttribute("title") || cells[0]?.textContent?.trim() || "Unknown";
    const uploaded = cells[1]?.textContent?.trim() || "";
    const l1 = cells[2]?.textContent?.trim() || "";
    const durationText = cells[3]?.textContent?.trim() || "";
    return {
      row,
      taskName,
      uploaded,
      l1,
      durationText,
      hasEnoughCells: cells.length >= 5,
      durationMinutes: parseDurationToMinutes(durationText),
      takeButton: row.querySelector('button[data-testid="pool-take"]') || cells[4]?.querySelector("button")
    };
  }
  function showMissingL1Popup(tasks) {
    if (!document.body) {
      fetchLog("Kh\xF4ng th\u1EC3 hi\u1EC3n th\u1ECB c\u1EA3nh b\xE1o L1 tr\xEAn trang.");
      return;
    }
    let popup = document.getElementById("tb-missing-l1-alert");
    if (!popup) {
      popup = document.createElement("div");
      popup.id = "tb-missing-l1-alert";
      popup.setAttribute("role", "alert");
      popup.style.cssText = "position:fixed;right:16px;top:64px;z-index:2147483647;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 80px);overflow-y:auto;padding:12px;border:1px solid #f59e0b;border-radius:6px;background:#1f2937;color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.3);font-size:13px;overflow-wrap:anywhere;";
      const heading = document.createElement("strong");
      heading.textContent = "Kh\xF4ng x\xE1c \u0111\u1ECBnh \u0111\u01B0\u1EE3c L1";
      const message = document.createElement("div");
      message.style.cssText = "margin-top:5px;";
      message.textContent = "\u0110\xE3 b\u1ECF qua, kh\xF4ng t\u1EF1 \u0111\u1ED9ng nh\u1EADn c\xE1c task sau:";
      const list2 = document.createElement("ul");
      list2.id = "tb-missing-l1-list";
      list2.style.cssText = "margin:6px 0;padding-left:20px;";
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "\u0110\xF3ng";
      close.style.cssText = "margin-top:8px;padding:4px 10px;border:1px solid #94a3b8;border-radius:4px;background:transparent;color:#fff;cursor:pointer;";
      close.addEventListener("click", () => popup.remove());
      popup.append(heading, message, list2, close);
      if ("Notification" in window && Notification.permission === "default") {
        const permission = document.createElement("button");
        permission.type = "button";
        permission.textContent = "B\u1EADt th\xF4ng b\xE1o";
        permission.style.cssText = "margin:8px 0 0 8px;padding:4px 10px;border:0;border-radius:4px;background:#f59e0b;color:#111827;cursor:pointer;";
        permission.addEventListener("click", async () => {
          if (await ensurePermission()) {
            permission.remove();
          } else {
            permission.textContent = "Ch\u01B0a b\u1EADt \u0111\u01B0\u1EE3c th\xF4ng b\xE1o h\u1EC7 th\u1ED1ng";
            fetchLog("Ch\u01B0a b\u1EADt \u0111\u01B0\u1EE3c th\xF4ng b\xE1o h\u1EC7 th\u1ED1ng; c\u1EA3nh b\xE1o v\u1EABn hi\u1EC7n tr\xEAn trang.");
          }
        });
        popup.appendChild(permission);
      } else if ("Notification" in window && Notification.permission === "denied") {
        const hint = document.createElement("div");
        hint.style.cssText = "margin-top:6px;color:#cbd5e1;font-size:11px;";
        hint.textContent = "Th\xF4ng b\xE1o h\u1EC7 th\u1ED1ng b\u1ECB ch\u1EB7n; h\xE3y c\u1EA5p quy\u1EC1n trong tr\xECnh duy\u1EC7t.";
        popup.appendChild(hint);
      }
      document.body.appendChild(popup);
    }
    const list = popup.querySelector("#tb-missing-l1-list");
    for (const task of tasks) {
      const item = document.createElement("li");
      item.textContent = [task.taskName, task.uploaded, task.durationText].filter(Boolean).join(" | ");
      list.appendChild(item);
    }
  }
  function notifyMissingL1Tasks(tasks) {
    if (!tasks.length) return;
    for (const task of tasks) {
      fetchLog(`B\u1ECF qua (kh\xF4ng x\xE1c \u0111\u1ECBnh \u0111\u01B0\u1EE3c L1): ${task.taskName} | ${task.durationText}`);
    }
    showMissingL1Popup(tasks);
    beep();
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      const notification = new Notification("Task kh\xF4ng x\xE1c \u0111\u1ECBnh \u0111\u01B0\u1EE3c L1", {
        body: `${tasks.map((task) => task.taskName).join("\n")}
\u0110\xE3 b\u1ECF qua, kh\xF4ng t\u1EF1 \u0111\u1ED9ng nh\u1EADn.`,
        tag: "tbrain-missing-l1",
        renotify: true
      });
      notification.onclick = () => {
        try {
          window.focus();
        } catch (_) {
        }
        notification.close();
      };
    } catch (error) {
      fetchLog(`Kh\xF4ng th\u1EC3 g\u1EEDi th\xF4ng b\xE1o L1: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  function findLongTasks() {
    const rows = [...document.querySelectorAll('tr[data-testid="pool-row"]')];
    const occurrences = /* @__PURE__ */ new Map();
    const missingKeys = /* @__PURE__ */ new Set();
    const newMissingTasks = [];
    const longTasks = rows.map(getTaskData).filter((task) => {
      const identity = JSON.stringify([task.taskName, task.durationText]);
      const occurrence = occurrences.get(identity) || 0;
      occurrences.set(identity, occurrence + 1);
      const key = `${identity}:${occurrence}`;
      if (!task.l1 || task.l1.toLowerCase() === "unknown") {
        missingKeys.add(key);
        if (!notifiedMissingL1Tasks.has(key)) newMissingTasks.push(task);
        return false;
      }
      if (!task.hasEnoughCells) return false;
      const buttonAvailable = task.takeButton && !task.takeButton.disabled && task.takeButton.getAttribute("aria-disabled") !== "true";
      const isLong = task.durationMinutes > MIN_DURATION_SECONDS / 60;
      const excluded = EXCLUDED_TASK_L1.has(task.l1) || isDashOnlyL1(task.l1);
      if (excluded && isLong) {
        fetchLog(`B\u1ECF qua (L1 b\u1ECB lo\u1EA1i tr\u1EEB): ${task.taskName} | L1: ${task.l1} | ${task.durationText}`);
      }
      return isLong && buttonAvailable && !excluded;
    });
    notifyMissingL1Tasks(newMissingTasks);
    if (rows.length) {
      notifiedMissingL1Tasks.clear();
      for (const key of missingKeys) notifiedMissingL1Tasks.add(key);
    }
    return longTasks.sort((a, b) => b.durationMinutes - a.durationMinutes);
  }
  function highlightTask(task) {
    task.row.style.outline = "2px solid #00bf81";
    task.row.style.outlineOffset = "-2px";
    task.row.style.background = "rgba(0, 191, 129, 0.10)";
  }
  async function runCycle() {
    burstCheckCount++;
    const checkLabel = `L\u01B0\u1EE3t ki\u1EC3m tra #${burstCheckCount}${isBurstEnabled() ? `/${BURST_COUNT}` : ""}`;
    fetchLog(`${checkLabel} -> b\u1EAFt \u0111\u1EA7u`);
    if (pendingClaimCheck) {
      takeClicked = true;
      fetchLog(`\u0110ang x\xE1c minh task \u0111ang ch\u1EDD: ${pendingClaimCheck.taskName}`);
      const verification2 = await waitForClaimedTask();
      if (verification2.task) {
        const pending = pendingClaimCheck;
        clearPendingClaimCheck();
        fetchLog(`X\xE1c nh\u1EADn status claimed: ${verification2.task.title || pending.taskName}`);
        setFetchActive(false, "\u0111\xE3 nh\u1EADn task");
        await showAcquireNotification(verification2.task, pending);
      } else {
        takeClicked = false;
        if (!stopped && isFetchTaskEnabled()) {
          if (verification2.checked) {
            clearPendingClaimCheck();
            fetchLog(`Kh\xF4ng th\u1EA5y task n\xE0o c\xF3 status claimed sau ${TASK_STATUS_TIMEOUT / 1e3}s; ti\u1EBFp t\u1EE5c t\xECm task.`);
          } else {
            fetchLog("Ch\u01B0a x\xE1c minh \u0111\u01B0\u1EE3c task; gi\u1EEF tr\u1EA1ng th\xE1i ch\u1EDD \u0111\u1EC3 th\u1EED l\u1EA1i.");
          }
        }
      }
      return getAdaptivePollInterval();
    }
    const tasksTab = getTasksTab();
    const openTasksTab = getOpenTasksTab();
    if (!tasksTab || !openTasksTab) {
      fetchLog("Ch\u01B0a t\xECm th\u1EA5y thanh tab Tasks/Open tasks.");
      return getAdaptivePollInterval();
    }
    fetchLog("Chuy\u1EC3n sang tab Tasks...");
    await switchTaskTab(tasksTab);
    if (stopped || takeClicked) return getAdaptivePollInterval();
    await sleep2(500);
    fetchLog("Chuy\u1EC3n sang Open tasks...");
    await switchTaskTab(openTasksTab);
    if (stopped || takeClicked) return getAdaptivePollInterval();
    const allRows = document.querySelectorAll('tr[data-testid="pool-row"]');
    fetchLog(`T\xECm th\u1EA5y ${allRows.length} task trong Open tasks.`);
    const longTasks = findLongTasks();
    if (!longTasks.length) {
      fetchLog(`Kh\xF4ng c\xF3 task h\u1EE3p l\u1EC7 l\u1EDBn h\u01A1n ${MIN_DURATION_SECONDS / 60} ph\xFAt.`);
      if (!stopped) {
        fetchLog("Quay l\u1EA1i tab Tasks...");
        await switchTaskTab(tasksTab);
      }
      return getAdaptivePollInterval();
    }
    const selectedTask = longTasks[0];
    highlightTask(selectedTask);
    console.table(longTasks.map((task) => ({
      Task: task.taskName,
      Uploaded: task.uploaded,
      L1: task.l1,
      Duration: task.durationText,
      Minutes: task.durationMinutes
    })));
    fetchLog(`\u0110ang l\u1EA5y task: ${selectedTask.taskName} | ${selectedTask.durationText}`);
    savePendingClaimCheck(selectedTask);
    takeClicked = true;
    selectedTask.takeButton.click();
    await sleep2(TASK_AFTER_TAKE_DELAY);
    fetchLog("\u0110\xE3 b\u1EA5m Take; \u0111ang x\xE1c minh status claimed...");
    const verification = await waitForClaimedTask();
    if (verification.task) {
      const pending = pendingClaimCheck;
      clearPendingClaimCheck();
      fetchLog(`X\xE1c nh\u1EADn status claimed: ${verification.task.title || selectedTask.taskName}`);
      setFetchActive(false, "\u0111\xE3 nh\u1EADn task");
      await showAcquireNotification(verification.task, pending);
    } else {
      takeClicked = false;
      if (!stopped && isFetchTaskEnabled()) {
        if (verification.checked) {
          clearPendingClaimCheck();
          fetchLog(`Kh\xF4ng th\u1EA5y task n\xE0o c\xF3 status claimed sau ${TASK_STATUS_TIMEOUT / 1e3}s; ti\u1EBFp t\u1EE5c t\xECm task.`);
        } else {
          fetchLog("Ch\u01B0a x\xE1c minh \u0111\u01B0\u1EE3c task; gi\u1EEF tr\u1EA1ng th\xE1i ch\u1EDD \u0111\u1EC3 th\u1EED l\u1EA1i.");
        }
      }
    }
    return getAdaptivePollInterval();
  }
  function isFetchTaskEnabled() {
    try {
      const savedState = localStorage.getItem("tb_fetch_active_state");
      return savedState === null ? true : JSON.parse(savedState) === true;
    } catch (_) {
      return false;
    }
  }
  function scheduleNextTick(delay) {
    if (stopped || takeClicked || !isFetchTaskEnabled()) return;
    if (isBurstEnabled() && burstCheckCount >= BURST_COUNT) {
      const restMs = REST_MINUTES * 6e4;
      fetchLog(`\u0110\xE3 ki\u1EC3m tra ${burstCheckCount}/${BURST_COUNT} l\u01B0\u1EE3t -> ngh\u1EC9 ${REST_MINUTES} ph\xFAt, ki\u1EC3m tra l\u1EA1i l\xFAc ${clockText(new Date(Date.now() + restMs))}`);
      burstCheckCount = 0;
      timer = setTimeout(() => {
        fetchLog(`H\u1EBFt ${REST_MINUTES} ph\xFAt ngh\u1EC9 -> ti\u1EBFp t\u1EE5c ki\u1EC3m tra task`);
        tick();
      }, restMs);
      return;
    }
    fetchLog(`L\u01B0\u1EE3t ki\u1EC3m tra ti\u1EBFp theo sau ${(delay / 1e3).toFixed(2)}s (random ${POLL_MIN_SECONDS}s - ${Math.max(POLL_INTERVAL, Math.ceil(POLL_MIN_SECONDS * 1e3)) / 1e3}s)`);
    timer = setTimeout(tick, delay);
  }
  async function tick() {
    if (!isFetchTaskEnabled() || stopped || cycleRunning || takeClicked) return;
    cycleRunning = true;
    try {
      scheduleNextTick(await runCycle());
    } catch (error) {
      fetchLog(`L\u1ED7i khi ki\u1EC3m tra task: ${error instanceof Error ? error.message : String(error)}`);
      if (pendingClaimCheck) takeClicked = false;
      scheduleNextTick(getAdaptivePollInterval());
    } finally {
      cycleRunning = false;
    }
  }
  function stop() {
    stopped = true;
    clearTimeout(timer);
  }
  function updateFetchToggleUI(active) {
    const btn = document.querySelector("#tb-fetch-control-wrapper .tb-fetch-toggle");
    if (btn) {
      btn.textContent = active ? "\u25CF Fetch ON" : "\u25CF Fetch OFF";
      btn.dataset.active = String(active);
    }
  }
  function setFetchActive(active, reason = "") {
    localStorage.setItem("tb_fetch_active_state", JSON.stringify(active));
    clearTimeout(timer);
    burstCheckCount = 0;
    if (active) {
      stopped = false;
      takeClicked = false;
      void ensurePermission();
      tick();
    } else {
      stop();
    }
    updateFetchToggleUI(active);
    fetchLog(`Fetch ${active ? "ON" : "OFF"}${reason ? ` (${reason})` : ""}${active && isBurstEnabled() ? ` \xB7 ngh\u1EC9 ${REST_MINUTES} ph\xFAt sau m\u1ED7i ${BURST_COUNT} l\u01B0\u1EE3t ki\u1EC3m tra` : ""}`);
  }
  function getFetchSchedule() {
    try {
      const raw = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || "{}") || {};
      const list = Array.isArray(raw.ranges) ? raw.ranges : raw.on && raw.off ? [{ from: raw.on, to: raw.off }] : [];
      const ranges = list.filter((r) => r && TIME_RE.test(r.from) && TIME_RE.test(r.to) && r.from !== r.to);
      return { enabled: !!raw.enabled && ranges.length > 0, ranges };
    } catch (_) {
      return { enabled: false, ranges: [] };
    }
  }
  function isInRange(range, minutes) {
    const from = toMinutes(range.from), to = toMinutes(range.to);
    return from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
  }
  function getScheduleStatus(schedule) {
    const d = /* @__PURE__ */ new Date();
    const minutes = d.getHours() * 60 + d.getMinutes();
    const current = schedule.ranges.find((r) => isInRange(r, minutes));
    if (current) return { inWindow: true, range: current };
    let next = null, best = Infinity;
    for (const r of schedule.ranges) {
      const diff = (toMinutes(r.from) - minutes + 1440) % 1440;
      if (diff < best) {
        best = diff;
        next = r;
      }
    }
    return { inWindow: false, range: next };
  }
  function updateScheduleButtonUI(schedule) {
    const btn = document.querySelector("#tb-fetch-control-wrapper .tb-sch-btn");
    if (!btn) return;
    if (!schedule.enabled) {
      btn.dataset.enabled = "false";
      btn.dataset.live = "false";
      btn.textContent = "\u23F0";
      btn.title = "Khung gi\u1EDD Fetch (ch\u01B0a b\u1EADt)";
      return;
    }
    const { inWindow, range } = getScheduleStatus(schedule);
    btn.dataset.enabled = "true";
    btn.dataset.live = String(inWindow);
    btn.textContent = inWindow ? `\u23F0 \u2192${range.to}` : `\u23F0 ${range.from}`;
    btn.title = `${inWindow ? `\u0110ang trong khung, k\u1EBFt th\xFAc l\xFAc ${range.to}` : `Khung ti\u1EBFp theo b\u1EAFt \u0111\u1EA7u l\xFAc ${range.from}`}
` + schedule.ranges.map((r) => `\u2022 ${r.from} \u2013 ${r.to}`).join("\n");
  }
  function checkFetchSchedule() {
    const schedule = getFetchSchedule();
    updateScheduleButtonUI(schedule);
    if (!schedule.enabled) return;
    const { inWindow, range } = getScheduleStatus(schedule);
    const state = inWindow ? `in|${range.from}-${range.to}` : "out";
    const prevState = localStorage.getItem(SCHEDULE_STATE_KEY);
    if (prevState === state) return;
    localStorage.setItem(SCHEDULE_STATE_KEY, state);
    const wasActive = isFetchTaskEnabled();
    if (wasActive !== inWindow) setFetchActive(inWindow, "khung gi\u1EDD");
    const fmt = (r) => `${r.from} \u2013 ${r.to}`;
    const action = wasActive === inWindow ? `Fetch gi\u1EEF nguy\xEAn ${inWindow ? "ON" : "OFF"}` : `Fetch ${inWindow ? "ON" : "OFF"}`;
    if (inWindow) {
      const index = schedule.ranges.indexOf(range) + 1;
      fetchLog(`V\xE0o khung #${index}/${schedule.ranges.length} (${fmt(range)}) -> ${action}`);
    } else {
      const prevRange = prevState?.startsWith("in|") ? prevState.slice(3).replace("-", " \u2013 ") : null;
      fetchLog(`${prevRange ? `Ra kh\u1ECFi khung (${prevRange})` : "Ngo\xE0i m\u1ECDi khung gi\u1EDD"} -> ${action}. Khung ti\u1EBFp theo: ${fmt(range)}`);
    }
    fetchLog("Danh s\xE1ch khung gi\u1EDD:\n" + schedule.ranges.map((r, i) => `  #${i + 1}  ${fmt(r)}${r === range && inWindow ? "  \u25C0 \u0111ang ch\u1EA1y" : ""}`).join("\n"));
  }
  function startAutoFetch() {
    setInterval(checkFetchSchedule, 1e4);
    fetchLog(`Kh\u1EDFi \u0111\u1ED9ng: Fetch ${isFetchTaskEnabled() ? "ON" : "OFF"}`);
    tick();
    checkFetchSchedule();
    if (isFetchTaskEnabled()) void ensurePermission();
  }
  var sleep2, POLL_MIN_STORAGE_KEY, savedPollMinSeconds, POLL_MIN_SECONDS, savedPollInterval, POLL_INTERVAL, savedMinDuration, MIN_DURATION_SECONDS, EXCLUDED_TASK_L1_STORAGE_KEY, DEFAULT_EXCLUDED_TASK_L1, EXCLUDED_TASK_L1, DASH_ONLY_L1_PATTERN, isDashOnlyL1, timer, stopped, cycleRunning, takeClicked, BURST_KEY, REST_KEY, BURST_COUNT, REST_MINUTES, burstCheckCount, clockText, fetchLog, isBurstEnabled, PENDING_CLAIM_KEY, TASK_STATUS_POLL_INTERVAL, TASK_STATUS_TIMEOUT, pendingClaimCheck, TASK_TAB_LOAD_DELAY, TASK_AFTER_TAKE_DELAY, notifiedMissingL1Tasks, SCHEDULE_KEY, SCHEDULE_STATE_KEY, TIME_RE, toMinutes, fetchSettings;
  var init_task_auto_fetch_schedule = __esm({
    "modules/task-auto-fetch-schedule.js"() {
      init_tbrain_auth_api();
      sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
      POLL_MIN_STORAGE_KEY = "tb_poll_min_seconds_val";
      savedPollMinSeconds = Number(localStorage.getItem(POLL_MIN_STORAGE_KEY));
      POLL_MIN_SECONDS = Number.isFinite(savedPollMinSeconds) && savedPollMinSeconds >= 0.1 ? savedPollMinSeconds : 1;
      savedPollInterval = Number(localStorage.getItem("tb_poll_interval_val"));
      POLL_INTERVAL = Math.max(Number.isFinite(savedPollInterval) && savedPollInterval >= 500 ? savedPollInterval : 2e3, Math.ceil(POLL_MIN_SECONDS * 1e3));
      savedMinDuration = localStorage.getItem("tb_min_duration_val");
      MIN_DURATION_SECONDS = savedMinDuration !== null && Number.isFinite(Number(savedMinDuration)) && Number(savedMinDuration) >= 0 ? Number(savedMinDuration) : 7200;
      EXCLUDED_TASK_L1_STORAGE_KEY = "tb_excluded_task_l1";
      DEFAULT_EXCLUDED_TASK_L1 = [
        "Automotive and Transport",
        "Construction and Hardware",
        "Food and Beverage"
      ];
      EXCLUDED_TASK_L1 = loadExcludedTaskL1();
      DASH_ONLY_L1_PATTERN = /^[-‐‑‒–—―−⁓〜－\p{Dash}\p{Pd}]+$/u;
      isDashOnlyL1 = (value) => {
        const normalized = String(value ?? "").normalize("NFKC").replace(/[\s\p{Cf}\p{Mn}]/gu, "");
        return normalized.length > 0 && DASH_ONLY_L1_PATTERN.test(normalized);
      };
      timer = null;
      stopped = false;
      cycleRunning = false;
      takeClicked = false;
      BURST_KEY = "tb_burst_count_val";
      REST_KEY = "tb_rest_minutes_val";
      BURST_COUNT = parseInt(localStorage.getItem(BURST_KEY), 10) || 0;
      REST_MINUTES = parseFloat(localStorage.getItem(REST_KEY)) || 0;
      burstCheckCount = 0;
      clockText = (d = /* @__PURE__ */ new Date()) => d.toLocaleTimeString("vi-VN", { hour12: false });
      fetchLog = (msg) => console.log(`[TB Fetch ${clockText()}] ${msg}`);
      isBurstEnabled = () => BURST_COUNT > 0 && REST_MINUTES > 0;
      PENDING_CLAIM_KEY = "tb_pending_claim_check_v14";
      TASK_STATUS_POLL_INTERVAL = 1e3;
      TASK_STATUS_TIMEOUT = 1e4;
      pendingClaimCheck = loadPendingClaimCheck();
      TASK_TAB_LOAD_DELAY = 1500;
      TASK_AFTER_TAKE_DELAY = 2e3;
      notifiedMissingL1Tasks = /* @__PURE__ */ new Set();
      SCHEDULE_KEY = "tb_fetch_schedule";
      SCHEDULE_STATE_KEY = "tb_fetch_schedule_state";
      TIME_RE = /^\d{2}:\d{2}$/;
      toMinutes = (hhmm) => {
        const [h, m] = hhmm.split(":").map(Number);
        return h * 60 + m;
      };
      fetchSettings = {
        get POLL_MIN_SECONDS() {
          return POLL_MIN_SECONDS;
        },
        set POLL_MIN_SECONDS(v) {
          POLL_MIN_SECONDS = v;
        },
        get POLL_INTERVAL() {
          return POLL_INTERVAL;
        },
        set POLL_INTERVAL(v) {
          POLL_INTERVAL = v;
        },
        get MIN_DURATION_SECONDS() {
          return MIN_DURATION_SECONDS;
        },
        set MIN_DURATION_SECONDS(v) {
          MIN_DURATION_SECONDS = v;
        },
        get BURST_COUNT() {
          return BURST_COUNT;
        },
        set BURST_COUNT(v) {
          BURST_COUNT = v;
        },
        get REST_MINUTES() {
          return REST_MINUTES;
        },
        set REST_MINUTES(v) {
          REST_MINUTES = v;
        },
        get burstCheckCount() {
          return burstCheckCount;
        },
        set burstCheckCount(v) {
          burstCheckCount = v;
        }
      };
    }
  });

  // modules/earnings-report-details.js
  var earnings_report_details_exports = {};
  __export(earnings_report_details_exports, {
    REPORT_MAX_PAGES: () => REPORT_MAX_PAGES,
    REPORT_TASKS_PAGE_SIZE: () => REPORT_TASKS_PAGE_SIZE,
    reportKindOf: () => reportKindOf,
    startEarningsReportDetails: () => startEarningsReportDetails,
    updateMyEarnings: () => updateMyEarnings
  });
  async function updateMyEarnings() {
    reportEnhanceEarningsCard();
    reportRenderEarnings();
    if (document.hidden || reportState.loading) return;
    if (!reportState.loaded || Date.now() - reportState.lastLoadAt > REPORT_AUTO_REFRESH_MS) {
      await loadReportDetails(true);
    }
  }
  function calculateEarningsFromTimeline() {
    const timelineEl = document.querySelector('[data-testid="timeline-hours"]');
    if (!timelineEl) return 0;
    const text = timelineEl.textContent || "";
    const recordedPart = text.split("/")[0].trim();
    let totalMinutes = 0;
    const hourMatch = recordedPart.match(/(\d+)\s*h/);
    const minMatch = recordedPart.match(/(\d+)\s*min/);
    if (hourMatch) totalMinutes += parseInt(hourMatch[1], 10) * 60;
    if (minMatch) totalMinutes += parseInt(minMatch[1], 10);
    if (!hourMatch && !minMatch) {
      const titleText = timelineEl.getAttribute("title") || "";
      const timeMatch = titleText.match(/(\d+):(\d+):(\d+)/);
      if (timeMatch) {
        const h = parseInt(timeMatch[1], 10);
        const m = parseInt(timeMatch[2], 10);
        const sec = parseInt(timeMatch[3], 10);
        totalMinutes = h * 60 + m + sec / 60;
      }
    }
    return Math.round(totalMinutes / 60 * 5e4);
  }
  function injectTimelineEarningsDisplay() {
    const timelineEl = document.querySelector('[data-testid="timeline-hours"]');
    if (timelineEl && !document.getElementById("tb-timeline-earnings")) {
      const earningsBadge2 = document.createElement("span");
      earningsBadge2.id = "tb-timeline-earnings";
      earningsBadge2.className = "ml-2 px-2 py-0.5 text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 rounded";
      earningsBadge2.textContent = "\u{1F4B0} 0 \u0111";
      timelineEl.insertAdjacentElement("afterend", earningsBadge2);
    }
    const earningsBadge = document.getElementById("tb-timeline-earnings");
    if (earningsBadge) {
      const money = calculateEarningsFromTimeline();
      earningsBadge.textContent = `\u{1F4B0} ${money.toLocaleString("vi-VN")} \u0111`;
    }
  }
  function reportKindOf(status) {
    const st = String(status || "").toLowerCase();
    if (st === "delivered") return "delivered";
    if (st === "submitted") return "submitted";
    if (st.includes("rework") || st.includes("revision")) return "rework";
    return null;
  }
  function reportLoadCache() {
    try {
      const c = JSON.parse(localStorage.getItem(REPORT_CACHE_KEY));
      return c && typeof c === "object" ? c : {};
    } catch (_) {
      return {};
    }
  }
  function reportSaveCache(cache) {
    try {
      localStorage.setItem(REPORT_CACHE_KEY, JSON.stringify(cache));
    } catch (_) {
    }
  }
  async function reportRunPool(items, limit, worker) {
    let cursor = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        await worker(items[idx], idx);
      }
    });
    await Promise.all(runners);
  }
  async function fetchAllProjectTasksForReport(token) {
    const allTasks = [];
    for (let page = 1; page <= REPORT_MAX_PAGES; page++) {
      const body = await reportGetJson(`${API_BASE}/api/v1/tasks?page=${page}&pageSize=${REPORT_TASKS_PAGE_SIZE}&projectId=${encodeURIComponent(PROJECT_ID)}`, token);
      const rows = Array.isArray(body?.data) ? body.data : [];
      allTasks.push(...rows);
      const total = Number(body?.pagination?.total);
      reportSetProgress("\u0110ang t\u1EA3i danh s\xE1ch task", allTasks.length, Number.isFinite(total) ? total : allTasks.length);
      if (rows.length < REPORT_TASKS_PAGE_SIZE || Number.isFinite(total) && allTasks.length >= total) break;
      await reportSleep(120);
    }
    return allTasks;
  }
  async function reportFetchTaskCut(taskId, token, cache, useCache) {
    const cached = cache[taskId];
    if (useCache && cached && cached.v === REPORT_CACHE_VERSION) return cached;
    const task = await reportGetJson(`${API_BASE}/api/v1/tasks/${encodeURIComponent(taskId)}`, token);
    const submissionId = task?.submission?.id;
    let seconds = 0, title = task?.title || "";
    if (submissionId) {
      const sub = await reportGetJson(`${API_BASE}/api/v1/submissions/${encodeURIComponent(submissionId)}`, token);
      title = sub?.taskTitle || title;
      for (const artifact of Array.isArray(sub?.artifacts) ? sub.artifacts : []) {
        const eps = artifact?.data?.episodes;
        if (!Array.isArray(eps)) continue;
        for (const ep of eps) {
          const start = Number(ep?.start_seconds), end = Number(ep?.end_seconds);
          if (Number.isFinite(start) && Number.isFinite(end) && end > start) seconds += end - start;
        }
      }
    } else if (useCache) {
      throw new Error("Task kh\xF4ng c\xF3 submission");
    }
    const entry = { v: REPORT_CACHE_VERSION, submissionId: submissionId || null, title, createdAt: task?.createdAt || null, seconds };
    if (useCache) cache[taskId] = entry;
    return entry;
  }
  function reportSetProgress(phase, done, total) {
    reportState.progress = { phase, done, total };
    renderReportDetails(document.getElementById("tb-report-details-panel"));
    reportRenderEarnings();
  }
  async function loadReportDetails(force = false) {
    if (reportState.loading || reportState.loaded && !force) return;
    reportState.loading = true;
    reportState.error = null;
    reportSetProgress("\u0110ang chu\u1EA9n b\u1ECB", 0, 0);
    let ok = false;
    try {
      const candidate = findToken() || findToken(true);
      if (!candidate?.token) throw new Error("Kh\xF4ng t\xECm th\u1EA5y access token \u2013 h\xE3y t\u1EA3i l\u1EA1i trang ho\u1EB7c \u0111\u0103ng nh\u1EADp l\u1EA1i.");
      const token = candidate.token;
      const [statsData, extraData] = await Promise.all([
        reportGetJson(STATS_API_URL, token).catch(() => null),
        reportGetJson(EXTRA_HOURS_API_URL, token).catch(() => [])
      ]);
      const approved = Number(statsData?.approvedSeconds);
      reportState.approvedSeconds = Number.isFinite(approved) ? approved : null;
      reportState.bonusSeconds = (Array.isArray(extraData) ? extraData : []).reduce((s, i) => s + (Number(i?.seconds) || 0), 0);
      const tasks = await fetchAllProjectTasksForReport(token);
      const statusCounts = {};
      for (const t of tasks) {
        const st = String(t?.status || "unknown").toLowerCase();
        statusCounts[st] = (statusCounts[st] || 0) + 1;
      }
      reportState.statusCounts = statusCounts;
      const targets = tasks.map((t) => ({ t, kind: reportKindOf(t?.status) })).filter((x) => x.kind && x.t?.id);
      const cache = reportLoadCache();
      const entries = [], failed = [];
      let done = 0;
      reportSetProgress("\u0110ang t\xEDnh gi\u1EDD c\u1EAFt t\u1EEB episodes", 0, targets.length);
      await reportRunPool(targets, REPORT_CONCURRENCY, async ({ t, kind }) => {
        try {
          const c = await reportFetchTaskCut(t.id, token, cache, kind === "delivered");
          const date = reportDate(t.createdAt || c.createdAt);
          entries.push({ taskId: t.id, title: t.title || c.title, kind, status: String(t.status).toLowerCase(), date, day: reportDayKey(date), seconds: c.seconds });
        } catch (err) {
          console.warn("[TBRAIN REPORT] L\u1ED7i task", t.id, err.message);
          failed.push(t.id);
        }
        done++;
        if (done % 3 === 0 || done === targets.length) reportSetProgress("\u0110ang t\xEDnh gi\u1EDD c\u1EAFt t\u1EEB episodes", done, targets.length);
      });
      reportSaveCache(cache);
      entries.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
      Object.assign(reportState, { loaded: true, entries, failed, updatedAt: /* @__PURE__ */ new Date() });
      if (!reportState.rangeFrom && !reportState.rangeTo) [reportState.rangeFrom, reportState.rangeTo] = reportPresetRange("thisMonth");
      ok = true;
    } catch (err) {
      console.error("[TBRAIN REPORT] L\u1ED7i t\u1EA3i b\xE1o c\xE1o:", err);
      reportState.error = err.message;
    } finally {
      reportState.loading = false;
      reportState.lastLoadAt = ok ? Date.now() : Date.now() - REPORT_AUTO_REFRESH_MS + 60 * 1e3;
      renderReportDetails(document.getElementById("tb-report-details-panel"));
      reportRenderEarnings();
    }
  }
  function reportGroup(entries, keyFn) {
    const map = /* @__PURE__ */ new Map();
    for (const e of entries) {
      const k = keyFn(e.day);
      if (!map.has(k)) map.set(k, { key: k, tasks: 0, seconds: 0, pendingTasks: 0, pendingSeconds: 0 });
      const g = map.get(k);
      if (e.kind === "delivered") {
        g.tasks++;
        g.seconds += e.seconds;
      } else {
        g.pendingTasks++;
        g.pendingSeconds += e.seconds;
      }
    }
    return [...map.values()].sort((a, b) => a.key === "unknown" ? 1 : b.key === "unknown" ? -1 : b.key.localeCompare(a.key));
  }
  function reportFilterByRange(from, to, list = reportState.entries) {
    return list.filter((e) => e.day !== "unknown" && (!from || e.day >= from) && (!to || e.day <= to));
  }
  function reportPresetRange(preset) {
    const today = /* @__PURE__ */ new Date();
    const d = (y2, m2, day) => reportDayKey(new Date(y2, m2, day));
    const y = today.getFullYear(), m = today.getMonth();
    const presets = {
      today: [reportDayKey(today), reportDayKey(today)],
      last7: [d(y, m, today.getDate() - 6), reportDayKey(today)],
      thisMonth: [d(y, m, 1), d(y, m + 1, 0)],
      lastMonth: [d(y, m - 1, 1), d(y, m, 0)],
      all: ["", ""]
    };
    return presets[preset] || presets.thisMonth;
  }
  function reportApplyPreset(preset) {
    [reportState.rangeFrom, reportState.rangeTo] = reportPresetRange(preset);
    reportState.dayPage = 1;
    reportState.taskPage = 1;
    renderReportDetails(document.getElementById("tb-report-details-panel"));
  }
  function reportStatCard(label, value, sub, accent = "") {
    return `<div class="tbr-card ${accent}"><span class="tbr-card-label">${label}</span><strong class="tbr-card-value">${value}</strong><small class="tbr-card-sub">${sub}</small></div>`;
  }
  function reportPendingCards(list) {
    const sub = reportSum(reportOfKind(list, "submitted"));
    const rw = reportSum(reportOfKind(list, "rework"));
    return `
            <div class="tbr-cards tbr-cards-2">
                ${reportStatCard("Submitted \xB7 ch\u1EDD duy\u1EC7t", `${sub.tasks} task`, `${reportHours(sub.seconds)} \xB7 d\u1EF1 ki\u1EBFn ${reportMoney(sub.seconds)}`, "is-sky")}
                ${reportStatCard("Rework \xB7 c\u1EA7n s\u1EEDa l\u1EA1i", `${rw.tasks} task`, `${reportHours(rw.seconds)} \xB7 d\u1EF1 ki\u1EBFn ${reportMoney(rw.seconds)}`, "is-rose")}
            </div>`;
  }
  function reportPager(kind, page, totalItems) {
    const size = reportState.pageSize;
    const pages = Math.max(1, Math.ceil(totalItems / size));
    if (totalItems === 0) return "";
    const from = (page - 1) * size + 1, to = Math.min(totalItems, page * size);
    return `
            <div class="tbr-pager">
                <span class="tbr-pager-info">${from}\u2013${to} / ${totalItems}</span>
                <label class="tbr-pager-size">Hi\u1EC3n th\u1ECB
                    <select data-tbr-pagesize="1">${REPORT_PAGE_SIZES.map((n) => `<option value="${n}" ${n === size ? "selected" : ""}>${n}</option>`).join("")}</select>
                </label>
                <div class="tbr-pager-btns">
                    <button type="button" data-tbr-page="${kind}:first" ${page <= 1 ? "disabled" : ""} aria-label="Trang \u0111\u1EA7u">\xAB</button>
                    <button type="button" data-tbr-page="${kind}:prev" ${page <= 1 ? "disabled" : ""} aria-label="Trang tr\u01B0\u1EDBc">\u2039</button>
                    <span class="tbr-pager-cur">Trang ${page}/${pages}</span>
                    <button type="button" data-tbr-page="${kind}:next" ${page >= pages ? "disabled" : ""} aria-label="Trang sau">\u203A</button>
                    <button type="button" data-tbr-page="${kind}:last" ${page >= pages ? "disabled" : ""} aria-label="Trang cu\u1ED1i">\xBB</button>
                </div>
            </div>`;
  }
  function reportPageSlice(list, pageKey) {
    const size = reportState.pageSize;
    const pages = Math.max(1, Math.ceil(list.length / size));
    reportState[pageKey] = Math.min(Math.max(1, reportState[pageKey]), pages);
    const page = reportState[pageKey];
    return { page, rows: list.slice((page - 1) * size, page * size) };
  }
  function reportRenderOverview() {
    const s = reportState;
    const delivered = reportOfKind(s.entries, "delivered");
    const sum = reportSum(delivered);
    const months = reportGroup(delivered, reportMonthOf);
    const maxSec = Math.max(1, ...months.map((r) => r.seconds));
    const approved = s.approvedSeconds;
    const diff = approved == null ? null : sum.seconds - approved;
    const diffText = approved == null ? "Kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c my-stats" : Math.abs(diff) < 60 ? "\u2713 Kh\u1EDBp v\u1EDBi gi\u1EDD c\u1EAFt t\u1EEB episodes" : `Gi\u1EDD c\u1EAFt t\u1EEB episodes: ${reportHours(sum.seconds)} (${diff > 0 ? "+" : "\u2212"}${reportHours(Math.abs(diff))})`;
    const thisMonth = reportMonthOf(reportDayKey(/* @__PURE__ */ new Date()));
    const statusPills = Object.entries(s.statusCounts).sort((a, b) => b[1] - a[1]).map(([st, n]) => `<span class="tbr-pill ${st === "delivered" ? "is-ok" : ""}">${reportEsc(st)} <b>${n}</b></span>`).join("");
    const rows = months.map((r) => `
            <tr>
                <td class="tbr-strong">${reportEsc(reportMonthLabel(r.key))}</td>
                <td class="tbr-num">${r.tasks}</td>
                <td class="tbr-num">${reportHours(r.seconds)}</td>
                <td class="tbr-num tbr-money">${reportMoney(r.seconds)}</td>
                <td class="tbr-bar-cell"><div class="tbr-bar"><span style="width:${(r.seconds / maxSec * 100).toFixed(1)}%"></span></div></td>
            </tr>`).join("");
    return `
            <div class="tbr-cards">
                ${reportStatCard("Total Hours", approved == null ? "\u2014" : reportHours(approved), diffText, "is-blue")}
                ${reportStatCard("Total Earnings", approved == null ? "\u2014" : reportMoney(approved + s.bonusSeconds), `G\u1ED3m bonus ${reportHours(s.bonusSeconds)} \xB7 ${REPORT_RATE_PER_HOUR.toLocaleString("vi-VN")} \u0111/h`, "is-green")}
                ${reportStatCard("Delivered Tasks", delivered.length, "Task \u0111\xE3 \u0111\u01B0\u1EE3c t\xEDnh ti\u1EC1n", "is-violet")}
                ${reportStatCard("Th\xE1ng n\xE0y", reportMoney(reportSum(delivered.filter((e) => reportMonthOf(e.day) === thisMonth)).seconds), "T\xEDnh t\u1EEB gi\u1EDD c\u1EAFt episodes", "is-amber")}
            </div>
            ${reportPendingCards(s.entries)}
            <div class="tbr-pills">${statusPills || ""}</div>
            <div class="tbr-table-card">
                <div class="tbr-table-head"><span>Th\u1ED1ng k\xEA theo th\xE1ng</span><small>Ti\u1EC1n = gi\u1EDD c\u1EAFt \xD7 ${REPORT_RATE_PER_HOUR.toLocaleString("vi-VN")} \u0111</small></div>
                <div class="tbr-scroll">
                    <table class="tbr-table">
                        <thead><tr><th>Th\xE1ng</th><th class="tbr-num">Tasks</th><th class="tbr-num">Gi\u1EDD c\u1EAFt</th><th class="tbr-num">Thu nh\u1EADp</th><th>T\u1EF7 tr\u1ECDng</th></tr></thead>
                        <tbody>${rows || '<tr><td colspan="5" class="tbr-empty">Ch\u01B0a c\xF3 task delivered.</td></tr>'}</tbody>
                        <tfoot><tr><td>T\u1ED5ng</td><td class="tbr-num">${sum.tasks}</td><td class="tbr-num">${reportHours(sum.seconds)}</td><td class="tbr-num">${reportMoney(sum.seconds)}</td><td></td></tr></tfoot>
                    </table>
                </div>
            </div>`;
  }
  function reportRenderRange() {
    const s = reportState;
    const list = reportFilterByRange(s.rangeFrom, s.rangeTo);
    const delivered = reportOfKind(list, "delivered");
    const sum = reportSum(delivered);
    const days = reportGroup(list, (k) => k);
    const maxSec = Math.max(1, ...days.map((r) => r.seconds));
    const presetBtn = (id, label) => `<button type="button" class="tbr-chip" data-tbr-preset="${id}">${label}</button>`;
    const dayPage = reportPageSlice(days, "dayPage");
    const taskPage = reportPageSlice(list, "taskPage");
    const dayRows = dayPage.rows.map((r) => `
            <tr>
                <td class="tbr-strong">${reportDayLabel(r.key)}</td>
                <td class="tbr-num">${r.tasks}</td>
                <td class="tbr-num">${reportHours(r.seconds)}</td>
                <td class="tbr-num tbr-money">${reportMoney(r.seconds)}</td>
                <td class="tbr-num tbr-muted">${r.pendingTasks ? `${r.pendingTasks} task \xB7 ${reportHours(r.pendingSeconds)}` : "\u2014"}</td>
                <td class="tbr-bar-cell"><div class="tbr-bar"><span style="width:${(r.seconds / maxSec * 100).toFixed(1)}%"></span></div></td>
            </tr>`).join("");
    const taskRows = taskPage.rows.map((e) => `
            <tr>
                <td>${reportDayLabel(e.day)}</td>
                <td class="tbr-title" title="${reportEsc(e.taskId)}">${reportEsc(e.title || e.taskId)}</td>
                <td><span class="tbr-status is-${e.kind}">${REPORT_KIND_LABEL[e.kind]}</span></td>
                <td class="tbr-num">${reportHours(e.seconds)}</td>
                <td class="tbr-num ${e.kind === "delivered" ? "tbr-money" : "tbr-muted"}" ${e.kind === "delivered" ? "" : 'title="Ti\u1EC1n d\u1EF1 ki\u1EBFn, ch\u01B0a \u0111\u01B0\u1EE3c t\xEDnh"'}>${e.kind === "delivered" ? "" : "~"}${reportMoney(e.seconds)}</td>
            </tr>`).join("");
    const daysCount = s.rangeFrom && s.rangeTo ? Math.max(1, Math.round((/* @__PURE__ */ new Date(`${s.rangeTo}T00:00:00`) - /* @__PURE__ */ new Date(`${s.rangeFrom}T00:00:00`)) / 864e5) + 1) : null;
    return `
            <div class="tbr-range-bar">
                <label class="tbr-field"><span>T\u1EEB ng\xE0y</span><input type="date" id="tbr-from" value="${reportEsc(s.rangeFrom)}"></label>
                <label class="tbr-field"><span>\u0110\u1EBFn ng\xE0y</span><input type="date" id="tbr-to" value="${reportEsc(s.rangeTo)}"></label>
                <button type="button" class="tbr-btn tbr-btn-primary" data-tbr-action="apply-range">Th\u1ED1ng k\xEA</button>
                <div class="tbr-chips">
                    ${presetBtn("today", "H\xF4m nay")}${presetBtn("last7", "7 ng\xE0y")}${presetBtn("thisMonth", "Th\xE1ng n\xE0y")}${presetBtn("lastMonth", "Th\xE1ng tr\u01B0\u1EDBc")}${presetBtn("all", "T\u1EA5t c\u1EA3")}
                </div>
            </div>
            <div class="tbr-range-caption">${s.rangeFrom || s.rangeTo ? `Kho\u1EA3ng: <b>${s.rangeFrom ? reportDayLabel(s.rangeFrom) : "\u2026"}</b> \u2192 <b>${s.rangeTo ? reportDayLabel(s.rangeTo) : "\u2026"}</b>${daysCount ? ` \xB7 ${daysCount} ng\xE0y` : ""}` : "To\xE0n b\u1ED9 th\u1EDDi gian"}</div>
            <div class="tbr-cards">
                ${reportStatCard("Gi\u1EDD c\u1EAFt", reportHours(sum.seconds), `${(sum.seconds / 3600).toFixed(2)} gi\u1EDD`, "is-blue")}
                ${reportStatCard("Thu nh\u1EADp", reportMoney(sum.seconds), `${REPORT_RATE_PER_HOUR.toLocaleString("vi-VN")} \u0111/h`, "is-green")}
                ${reportStatCard("Delivered", sum.tasks, "Task delivered trong kho\u1EA3ng", "is-violet")}
                ${reportStatCard("TB / ng\xE0y", daysCount ? reportHours(sum.seconds / daysCount) : "\u2014", daysCount ? reportMoney(sum.seconds / daysCount) : "Ch\u1ECDn \u0111\u1EE7 from/to", "is-amber")}
            </div>
            ${reportPendingCards(list)}
            <div class="tbr-table-card">
                <div class="tbr-table-head"><span>Theo ng\xE0y</span><small>${days.length} ng\xE0y c\xF3 d\u1EEF li\u1EC7u</small></div>
                <div class="tbr-scroll">
                    <table class="tbr-table">
                        <thead><tr><th>Ng\xE0y</th><th class="tbr-num">Delivered</th><th class="tbr-num">Gi\u1EDD c\u1EAFt</th><th class="tbr-num">Thu nh\u1EADp</th><th class="tbr-num">Submitted / Rework</th><th>T\u1EF7 tr\u1ECDng</th></tr></thead>
                        <tbody>${dayRows || '<tr><td colspan="6" class="tbr-empty">Kh\xF4ng c\xF3 task n\xE0o trong kho\u1EA3ng n\xE0y.</td></tr>'}</tbody>
                    </table>
                </div>
                ${reportPager("day", dayPage.page, days.length)}
            </div>
            <div class="tbr-table-card">
                <div class="tbr-table-head"><span>Chi ti\u1EBFt task</span><small>${list.length} task</small></div>
                <div class="tbr-scroll">
                    <table class="tbr-table">
                        <thead><tr><th>Ng\xE0y</th><th>Task</th><th>Tr\u1EA1ng th\xE1i</th><th class="tbr-num">Gi\u1EDD c\u1EAFt</th><th class="tbr-num">Thu nh\u1EADp</th></tr></thead>
                        <tbody>${taskRows || '<tr><td colspan="5" class="tbr-empty">\u2014</td></tr>'}</tbody>
                    </table>
                </div>
                ${reportPager("task", taskPage.page, list.length)}
            </div>`;
  }
  function reportBindPanel(panel) {
    if (panel.dataset.tbrBound) return;
    panel.dataset.tbrBound = "true";
    panel.addEventListener("click", (event) => {
      const el = event.target?.closest?.("[data-tbr-action], [data-tbr-preset], [data-tbr-mode], [data-tbr-page]");
      if (!el || !panel.contains(el) || el.disabled) return;
      if (el.dataset.tbrMode) {
        reportState.mode = el.dataset.tbrMode;
        renderReportDetails(panel);
      } else if (el.dataset.tbrPreset) {
        reportApplyPreset(el.dataset.tbrPreset);
      } else if (el.dataset.tbrPage) {
        const [kind, dir] = el.dataset.tbrPage.split(":");
        const key = kind === "day" ? "dayPage" : "taskPage";
        const cur = reportState[key];
        reportState[key] = dir === "first" ? 1 : dir === "prev" ? cur - 1 : dir === "next" ? cur + 1 : Infinity;
        renderReportDetails(panel);
      } else if (el.dataset.tbrAction === "refresh") {
        void loadReportDetails(true);
      } else if (el.dataset.tbrAction === "clear-cache") {
        localStorage.removeItem(REPORT_CACHE_KEY);
        void loadReportDetails(true);
      } else if (el.dataset.tbrAction === "apply-range") {
        const from = panel.querySelector("#tbr-from")?.value || "";
        const to = panel.querySelector("#tbr-to")?.value || "";
        if (from && to && from > to) {
          reportState.rangeFrom = to;
          reportState.rangeTo = from;
        } else {
          reportState.rangeFrom = from;
          reportState.rangeTo = to;
        }
        reportState.dayPage = 1;
        reportState.taskPage = 1;
        renderReportDetails(panel);
      }
    });
    panel.addEventListener("change", (event) => {
      if (!event.target?.matches?.("[data-tbr-pagesize]")) return;
      const n = parseInt(event.target.value, 10);
      reportState.pageSize = REPORT_PAGE_SIZES.includes(n) ? n : 10;
      reportState.dayPage = 1;
      reportState.taskPage = 1;
      renderReportDetails(panel);
    });
    panel.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target?.matches?.("#tbr-from, #tbr-to")) {
        event.preventDefault();
        panel.querySelector('[data-tbr-action="apply-range"]')?.click();
      }
    });
  }
  function renderReportDetails(panel) {
    if (!panel) return;
    reportBindPanel(panel);
    const s = reportState;
    const p = s.progress;
    const pct = p.total ? Math.min(100, Math.round(p.done / p.total * 100)) : 0;
    const header = `
            <div class="tbr-header">
                <div>
                    <div class="tbr-title-main">Report Details</div>
                    <div class="tbr-subtitle">${s.updatedAt ? `C\u1EADp nh\u1EADt ${s.updatedAt.toLocaleString("vi-VN")} \xB7 t\u1EF1 c\u1EADp nh\u1EADt m\u1ED7i ${REPORT_AUTO_REFRESH_MS / 6e4} ph\xFAt` : "Th\u1ED1ng k\xEA gi\u1EDD c\u1EAFt & thu nh\u1EADp t\u1EEB task delivered"}</div>
                </div>
                <div class="tbr-header-actions">
                    <div class="tbr-seg" role="tablist">
                        <button type="button" data-tbr-mode="overview" class="${s.mode === "overview" ? "is-active" : ""}">T\u1ED5ng qu\xE1t</button>
                        <button type="button" data-tbr-mode="range" class="${s.mode === "range" ? "is-active" : ""}">Theo kho\u1EA3ng ng\xE0y</button>
                    </div>
                    <button type="button" class="tbr-btn" data-tbr-action="refresh" ${s.loading ? "disabled" : ""}>${s.loading ? "\u23F3" : "\u21BB"} Refresh</button>
                    <button type="button" class="tbr-btn tbr-btn-ghost" data-tbr-action="clear-cache" title="X\xF3a gi\u1EDD c\u1EAFt \u0111\xE3 l\u01B0u c\u1EE7a task delivered v\xE0 t\xEDnh l\u1EA1i to\xE0n b\u1ED9" ${s.loading ? "disabled" : ""}>X\xF3a cache</button>
                </div>
            </div>`;
    const progress = s.loading ? `
            <div class="tbr-progress">
                <div class="tbr-progress-text"><span>${reportEsc(p.phase)}</span><span>${p.total ? `${p.done}/${p.total} \xB7 ${pct}%` : ""}</span></div>
                <div class="tbr-progress-track"><span style="width:${p.total ? pct : 8}%"></span></div>
            </div>` : "";
    const errorBox = s.error ? `<div class="tbr-alert is-error">\u274C ${reportEsc(s.error)}</div>` : "";
    const failedBox = s.failed.length ? `<div class="tbr-alert is-warn">\u26A0\uFE0F ${s.failed.length} task kh\xF4ng l\u1EA5y \u0111\u01B0\u1EE3c submission, ch\u01B0a \u0111\u01B0\u1EE3c t\xEDnh. B\u1EA5m Refresh \u0111\u1EC3 th\u1EED l\u1EA1i.</div>` : "";
    let body = "";
    if (s.loaded) body = s.mode === "range" ? reportRenderRange() : reportRenderOverview();
    else if (!s.loading && !s.error) body = '<div class="tbr-empty-state">M\u1EDF tab \u0111\u1EC3 b\u1EAFt \u0111\u1EA7u t\u1EA3i d\u1EEF li\u1EC7u\u2026</div>';
    panel.innerHTML = `<div class="tbr-wrap">${header}${progress}${errorBox}${failedBox}${body}
            <div class="tbr-footnote">Gi\u1EDD c\u1EAFt = \u03A3 (end_seconds \u2212 start_seconds) c\u1EE7a c\xE1c episode trong submission. Ng\xE0y c\u1EE7a task = ng\xE0y t\u1EA1o (createdAt) theo gi\u1EDD m\xE1y, gi\u1ED1ng c\u1ED9t CREATED tr\xEAn TBrain. Ch\u1EC9 task Delivered \u0111\u01B0\u1EE3c t\xEDnh ti\u1EC1n; Submitted/Rework l\xE0 ti\u1EC1n d\u1EF1 ki\u1EBFn.</div></div>`;
  }
  function reportLoadEarnRange() {
    try {
      const r = JSON.parse(localStorage.getItem(EARN_RANGE_KEY));
      if (r && typeof r === "object") return { preset: r.preset || "thisMonth", from: r.from || "", to: r.to || "" };
    } catch (_) {
    }
    return { preset: "thisMonth", from: "", to: "" };
  }
  function reportSaveEarnRange(r) {
    try {
      localStorage.setItem(EARN_RANGE_KEY, JSON.stringify(r));
    } catch (_) {
    }
  }
  function reportEarnRangeResolved() {
    const r = reportLoadEarnRange();
    if (r.preset === "custom") return { ...r };
    const [from, to] = reportPresetRange(r.preset);
    return { ...r, from, to };
  }
  function reportEarnRangeText(r) {
    if (!r.from && !r.to) return "To\xE0n b\u1ED9 th\u1EDDi gian";
    return `${r.from ? reportDayLabel(r.from) : "\u2026"} \u2192 ${r.to ? reportDayLabel(r.to) : "\u2026"}`;
  }
  function injectEarningsPopoverStyles() {
    if (document.getElementById("tbr-earn-style")) return;
    const style = document.createElement("style");
    style.id = "tbr-earn-style";
    style.textContent = `
            #tb-earnings-card.tbr-earn-enhanced { cursor:pointer; gap:5px; transition:filter .15s; }
            #tb-earnings-card.tbr-earn-enhanced:hover { filter:brightness(1.15); }
            #tb-earnings-card .tbr-earn-tag { font-size:9px; font-weight:700; color:#a7f3d0; opacity:.8; white-space:nowrap; }
            #tb-earnings-card .tbr-earn-caret { font-size:8px; color:#a7f3d0; }
            #tbr-earn-pop { display:none; position:absolute; top:32px; left:0; z-index:9999; width:300px; padding:14px; border-radius:12px;
                background:#0f172a; border:1px solid #334155; box-shadow:0 12px 32px rgba(0,0,0,.45); color:#e2e8f0; font-size:12px; cursor:default; }
            #tbr-earn-pop.is-open { display:block; }
            #tbr-earn-pop .tbr-ep-title { font-size:13px; font-weight:800; color:#f8fafc; margin-bottom:10px; }
            #tbr-earn-pop .tbr-ep-row { display:flex; gap:8px; margin-bottom:8px; }
            #tbr-earn-pop label { flex:1; display:flex; flex-direction:column; gap:4px; font-size:10px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#94a3b8; }
            #tbr-earn-pop input[type="date"] { height:30px; padding:0 8px; border-radius:8px; border:1px solid #334155; background:#020617; color:#e2e8f0; font-size:12px; color-scheme:dark; width:100%; box-sizing:border-box; }
            #tbr-earn-pop input[type="date"]:focus { outline:none; border-color:#10b981; }
            #tbr-earn-pop .tbr-ep-chips { display:flex; flex-wrap:wrap; gap:5px; margin-bottom:10px; }
            #tbr-earn-pop .tbr-ep-chip { height:24px !important; padding:0 9px !important; border-radius:999px !important; border:1px solid #334155 !important; background:transparent !important; color:#94a3b8 !important; font-size:11px !important; font-weight:600 !important; cursor:pointer; }
            #tbr-earn-pop .tbr-ep-chip.is-active { border-color:#10b981 !important; color:#6ee7b7 !important; background:rgba(16,185,129,.12) !important; }
            #tbr-earn-pop .tbr-ep-calc { width:100%; height:32px !important; border-radius:8px !important; border:0 !important; background:#059669 !important; color:#fff !important; font-size:12px !important; font-weight:700 !important; cursor:pointer; }
            #tbr-earn-pop .tbr-ep-calc:disabled { opacity:.6; cursor:wait; }
            #tbr-earn-pop .tbr-ep-result { margin-top:12px; padding-top:10px; border-top:1px solid #1e293b; display:grid; grid-template-columns:1fr auto; row-gap:6px; }
            #tbr-earn-pop .tbr-ep-result span { color:#94a3b8; }
            #tbr-earn-pop .tbr-ep-result b { text-align:right; color:#f1f5f9; }
            #tbr-earn-pop .tbr-ep-result b.is-money { color:#6ee7b7; font-size:14px; }
            #tbr-earn-pop .tbr-ep-note { margin-top:10px; font-size:10px; color:#64748b; }
            #tbr-earn-pop .tbr-ep-err { margin-top:8px; font-size:11px; color:#fca5a5; }
        `;
    document.head.appendChild(style);
  }
  function reportEnhanceEarningsCard() {
    const card = document.getElementById("tb-earnings-card");
    const wrapper = document.getElementById("tb-fetch-control-wrapper");
    if (!card || !wrapper || card.dataset.tbrEnhanced) return;
    card.dataset.tbrEnhanced = "true";
    injectEarningsPopoverStyles();
    card.classList.add("tbr-earn-enhanced");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-haspopup", "dialog");
    const tag = document.createElement("span");
    tag.className = "tbr-earn-tag";
    const caret = document.createElement("span");
    caret.className = "tbr-earn-caret";
    caret.textContent = "\u25BC";
    card.appendChild(tag);
    card.appendChild(caret);
    const pop = document.createElement("div");
    pop.id = "tbr-earn-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Thu nh\u1EADp theo kho\u1EA3ng ng\xE0y");
    wrapper.appendChild(pop);
    const toggle = (open) => {
      const willOpen = open ?? !pop.classList.contains("is-open");
      pop.classList.toggle("is-open", willOpen);
      card.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) reportRenderEarnings(true);
    };
    card.addEventListener("click", (event) => {
      event.stopPropagation();
      toggle();
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggle();
      }
    });
    pop.addEventListener("click", (event) => {
      event.stopPropagation();
      const chip = event.target?.closest?.("[data-tbr-ep-preset]");
      if (chip) {
        const [from, to] = reportPresetRange(chip.dataset.tbrEpPreset);
        reportSaveEarnRange({ preset: chip.dataset.tbrEpPreset, from, to });
        reportRenderEarnings(true);
        return;
      }
      if (event.target?.closest?.("[data-tbr-ep-calc]")) {
        let from = pop.querySelector("#tbr-ep-from")?.value || "";
        let to = pop.querySelector("#tbr-ep-to")?.value || "";
        if (from && to && from > to) [from, to] = [to, from];
        const cur = reportEarnRangeResolved();
        const preset = from === cur.from && to === cur.to ? cur.preset : "custom";
        reportSaveEarnRange({ preset, from, to });
        reportRenderEarnings(true);
        if (!reportState.loaded || Date.now() - reportState.lastLoadAt > REPORT_MANUAL_STALE_MS) void loadReportDetails(true);
      }
    });
    pop.addEventListener("keydown", (event) => {
      if (event.key === "Escape") toggle(false);
      if (event.key === "Enter" && event.target?.matches?.('input[type="date"]')) {
        event.preventDefault();
        pop.querySelector("[data-tbr-ep-calc]")?.click();
      }
    });
    document.addEventListener("click", (event) => {
      if (pop.classList.contains("is-open") && !pop.contains(event.target) && !card.contains(event.target)) toggle(false);
    });
  }
  function reportRenderEarnings(fullPopover = false) {
    const display = document.getElementById("tb-earnings-display");
    const card = document.getElementById("tb-earnings-card");
    if (!display || !card) return;
    const s = reportState;
    const r = reportEarnRangeResolved();
    const list = s.loaded ? reportFilterByRange(r.from, r.to) : [];
    const del = reportSum(reportOfKind(list, "delivered"));
    const pend = reportSum(list.filter((e) => e.kind !== "delivered"));
    if (s.loaded) display.textContent = `\u{1F4B0} ${reportMoney(del.seconds)}${s.loading ? " \u23F3" : ""}`;
    else display.textContent = s.error ? "\u{1F4B0} l\u1ED7i" : "\u{1F4B0} \u23F3";
    const tag = card.querySelector(".tbr-earn-tag");
    if (tag) tag.textContent = EARN_PRESET_LABEL[r.preset] === "T\xF9y ch\u1ECDn" ? reportEarnRangeText(r) : EARN_PRESET_LABEL[r.preset];
    card.title = `${reportEarnRangeText(r)}
Gi\u1EDD c\u1EAFt: ${reportHours(del.seconds)} \xB7 ${del.tasks} task delivered
B\u1EA5m \u0111\u1EC3 \u0111\u1ED5i kho\u1EA3ng ng\xE0y`;
    const pop = document.getElementById("tbr-earn-pop");
    if (!pop || !pop.classList.contains("is-open")) return;
    const resultHtml = `
            <div class="tbr-ep-result">
                <span>Thu nh\u1EADp</span><b class="is-money">${s.loaded ? reportMoney(del.seconds) : "\u2014"}</b>
                <span>Gi\u1EDD c\u1EAFt</span><b>${s.loaded ? `${reportHours(del.seconds)} (${(del.seconds / 3600).toFixed(2)}h)` : "\u2014"}</b>
                <span>Task delivered</span><b>${s.loaded ? del.tasks : "\u2014"}</b>
                <span>Submitted / Rework</span><b>${s.loaded ? `${pend.tasks} task \xB7 ~${reportMoney(pend.seconds)}` : "\u2014"}</b>
            </div>
            ${s.error ? `<div class="tbr-ep-err">\u274C ${reportEsc(s.error)}</div>` : ""}
            <div class="tbr-ep-note">${s.loading ? `\u23F3 ${reportEsc(s.progress.phase)}${s.progress.total ? ` ${s.progress.done}/${s.progress.total}` : ""}` : s.updatedAt ? `C\u1EADp nh\u1EADt ${s.updatedAt.toLocaleTimeString("vi-VN")} \xB7 t\u1EF1 c\u1EADp nh\u1EADt m\u1ED7i ${REPORT_AUTO_REFRESH_MS / 6e4} ph\xFAt` : ""}</div>`;
    const resultBox = pop.querySelector(".tbr-ep-dyn");
    if (!fullPopover && resultBox) {
      resultBox.innerHTML = resultHtml;
      const btn = pop.querySelector("[data-tbr-ep-calc]");
      if (btn) {
        btn.disabled = s.loading;
        btn.textContent = s.loading ? "\u23F3 \u0110ang t\xEDnh..." : "T\xEDnh to\xE1n";
      }
      return;
    }
    const chip = (id) => `<button type="button" class="tbr-ep-chip ${r.preset === id ? "is-active" : ""}" data-tbr-ep-preset="${id}">${EARN_PRESET_LABEL[id]}</button>`;
    pop.innerHTML = `
            <div class="tbr-ep-title">Thu nh\u1EADp theo kho\u1EA3ng ng\xE0y</div>
            <div class="tbr-ep-chips">${chip("today")}${chip("last7")}${chip("thisMonth")}${chip("lastMonth")}${chip("all")}</div>
            <div class="tbr-ep-row">
                <label>T\u1EEB ng\xE0y<input type="date" id="tbr-ep-from" value="${reportEsc(r.from)}"></label>
                <label>\u0110\u1EBFn ng\xE0y<input type="date" id="tbr-ep-to" value="${reportEsc(r.to)}"></label>
            </div>
            <button type="button" class="tbr-ep-calc" data-tbr-ep-calc="1" ${s.loading ? "disabled" : ""}>${s.loading ? "\u23F3 \u0110ang t\xEDnh..." : "T\xEDnh to\xE1n"}</button>
            <div class="tbr-ep-dyn">${resultHtml}</div>`;
  }
  function injectReportDetailsStyles() {
    if (document.getElementById("tb-report-details-style")) return;
    const style = document.createElement("style");
    style.id = "tb-report-details-style";
    style.textContent = `
            #tb-report-details-panel { width:100%; min-height:240px; color:#e2e8f0; font-variant-numeric: tabular-nums; }
            #tb-report-details-panel .tbr-wrap { padding:16px 0 28px; display:flex; flex-direction:column; gap:14px; }
            #tb-report-details-panel .tbr-header { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap; }
            #tb-report-details-panel .tbr-title-main { font-size:20px; font-weight:800; color:#f8fafc; letter-spacing:-.01em; }
            #tb-report-details-panel .tbr-subtitle { font-size:11px; color:#94a3b8; margin-top:3px; }
            #tb-report-details-panel .tbr-header-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
            #tb-report-details-panel .tbr-seg { display:inline-flex; padding:3px; border-radius:10px; background:#0b1422; border:1px solid #1f2d42; }
            #tb-report-details-panel .tbr-seg button { padding:6px 12px; border-radius:7px; font-size:12px; font-weight:600; color:#94a3b8; background:transparent; border:0; cursor:pointer; transition:all .15s; }
            #tb-report-details-panel .tbr-seg button:hover { color:#e2e8f0; }
            #tb-report-details-panel .tbr-seg button.is-active { background:#2563eb; color:#fff; box-shadow:0 1px 6px rgba(37,99,235,.45); }
            #tb-report-details-panel .tbr-btn { height:32px; padding:0 12px; border-radius:9px; border:1px solid #2a3a52; background:#152033; color:#e2e8f0; font-size:12px; font-weight:600; cursor:pointer; transition:all .15s; }
            #tb-report-details-panel .tbr-btn:hover:not(:disabled) { background:#1d2b44; border-color:#3b4f6e; }
            #tb-report-details-panel .tbr-btn:disabled { opacity:.55; cursor:wait; }
            #tb-report-details-panel .tbr-btn-primary { background:#2563eb; border-color:#2563eb; color:#fff; }
            #tb-report-details-panel .tbr-btn-primary:hover:not(:disabled) { background:#1d4ed8; border-color:#1d4ed8; }
            #tb-report-details-panel .tbr-btn-ghost { background:transparent; color:#94a3b8; }
            #tb-report-details-panel .tbr-progress { padding:12px 14px; border:1px solid #1f2d42; border-radius:12px; background:#0f1a2b; }
            #tb-report-details-panel .tbr-progress-text { display:flex; justify-content:space-between; font-size:11px; color:#94a3b8; margin-bottom:8px; }
            #tb-report-details-panel .tbr-progress-track { height:6px; border-radius:999px; background:#1e293b; overflow:hidden; }
            #tb-report-details-panel .tbr-progress-track span { display:block; height:100%; border-radius:999px; background:linear-gradient(90deg,#3b82f6,#22d3ee); transition:width .25s ease; }
            #tb-report-details-panel .tbr-alert { padding:10px 14px; border-radius:10px; font-size:12px; }
            #tb-report-details-panel .tbr-alert.is-error { background:rgba(127,29,29,.25); border:1px solid rgba(248,113,113,.35); color:#fca5a5; }
            #tb-report-details-panel .tbr-alert.is-warn { background:rgba(120,53,15,.25); border:1px solid rgba(251,191,36,.35); color:#fcd34d; }
            #tb-report-details-panel .tbr-cards { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
            #tb-report-details-panel .tbr-cards.tbr-cards-2 { grid-template-columns:repeat(2,minmax(0,1fr)); }
            #tb-report-details-panel .tbr-card { position:relative; overflow:hidden; display:flex; flex-direction:column; gap:6px; padding:16px; border-radius:14px; border:1px solid #1f2d42; background:linear-gradient(180deg,#132036,#0e1828); }
            #tb-report-details-panel .tbr-card::before { content:''; position:absolute; inset:0 0 auto 0; height:3px; background:var(--tbr-accent,#3b82f6); }
            #tb-report-details-panel .tbr-card.is-blue { --tbr-accent:#3b82f6; }
            #tb-report-details-panel .tbr-card.is-green { --tbr-accent:#10b981; }
            #tb-report-details-panel .tbr-card.is-violet { --tbr-accent:#8b5cf6; }
            #tb-report-details-panel .tbr-card.is-amber { --tbr-accent:#f59e0b; }
            #tb-report-details-panel .tbr-card.is-sky { --tbr-accent:#38bdf8; }
            #tb-report-details-panel .tbr-card.is-rose { --tbr-accent:#f43f5e; }
            #tb-report-details-panel .tbr-cards-2 .tbr-card { padding:12px 16px; }
            #tb-report-details-panel .tbr-cards-2 .tbr-card-value { font-size:18px; }
            #tb-report-details-panel .tbr-card-label { font-size:10px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#94a3b8; }
            #tb-report-details-panel .tbr-card-value { font-size:24px; font-weight:800; line-height:1.15; color:#f8fafc; }
            #tb-report-details-panel .tbr-card-sub { font-size:11px; color:#64748b; }
            #tb-report-details-panel .tbr-pills { display:flex; flex-wrap:wrap; gap:6px; }
            #tb-report-details-panel .tbr-pill { padding:4px 10px; border-radius:999px; border:1px solid #26364b; background:#0f1a2b; font-size:11px; color:#94a3b8; text-transform:capitalize; }
            #tb-report-details-panel .tbr-pill b { color:#e2e8f0; margin-left:3px; }
            #tb-report-details-panel .tbr-pill.is-ok { border-color:rgba(16,185,129,.4); color:#6ee7b7; }
            #tb-report-details-panel .tbr-table-card { border:1px solid #1f2d42; border-radius:14px; background:#0f1a2b; overflow:hidden; }
            #tb-report-details-panel .tbr-table-head { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; border-bottom:1px solid #1f2d42; font-size:13px; font-weight:700; color:#f1f5f9; }
            #tb-report-details-panel .tbr-table-head small { font-size:11px; font-weight:500; color:#64748b; }
            #tb-report-details-panel .tbr-scroll { overflow-x:auto; }
            #tb-report-details-panel .tbr-table { width:100%; min-width:640px; border-collapse:collapse; font-size:12px; text-align:left; }
            #tb-report-details-panel .tbr-table th { padding:10px 16px; background:#0b1422; color:#64748b; font-size:10px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; white-space:nowrap; }
            #tb-report-details-panel .tbr-table td { padding:11px 16px; border-top:1px solid #172338; color:#cbd5e1; white-space:nowrap; }
            #tb-report-details-panel .tbr-table tbody tr:hover td { background:#13203a; }
            #tb-report-details-panel .tbr-table tfoot td { background:#132036; color:#f8fafc; font-weight:800; border-top:1px solid #26364b; }
            #tb-report-details-panel .tbr-num { text-align:right; }
            #tb-report-details-panel .tbr-strong { color:#f1f5f9; font-weight:650; }
            #tb-report-details-panel .tbr-money { color:#6ee7b7; font-weight:650; }
            #tb-report-details-panel .tbr-muted { color:#64748b; }
            #tb-report-details-panel .tbr-title { max-width:320px; overflow:hidden; text-overflow:ellipsis; font-family:ui-monospace,monospace; font-size:11px; }
            #tb-report-details-panel .tbr-status { display:inline-block; padding:2px 8px; border-radius:999px; font-size:10px; font-weight:700; border:1px solid; }
            #tb-report-details-panel .tbr-status.is-delivered { color:#6ee7b7; border-color:rgba(16,185,129,.4); background:rgba(16,185,129,.1); }
            #tb-report-details-panel .tbr-status.is-submitted { color:#7dd3fc; border-color:rgba(56,189,248,.4); background:rgba(56,189,248,.1); }
            #tb-report-details-panel .tbr-status.is-rework { color:#fda4af; border-color:rgba(244,63,94,.4); background:rgba(244,63,94,.1); }
            #tb-report-details-panel .tbr-bar-cell { width:22%; min-width:120px; }
            #tb-report-details-panel .tbr-bar { height:8px; border-radius:999px; background:#1e293b; overflow:hidden; }
            #tb-report-details-panel .tbr-bar span { display:block; height:100%; border-radius:999px; background:linear-gradient(90deg,#2563eb,#22d3ee); }
            #tb-report-details-panel .tbr-empty { text-align:center; color:#64748b; padding:22px; }
            #tb-report-details-panel .tbr-empty-state { padding:30px; text-align:center; color:#64748b; border:1px dashed #26364b; border-radius:14px; }
            #tb-report-details-panel .tbr-pager { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:10px 16px; border-top:1px solid #1f2d42; background:#0b1422; font-size:11px; color:#94a3b8; }
            #tb-report-details-panel .tbr-pager-size { display:flex; align-items:center; gap:6px; }
            #tb-report-details-panel .tbr-pager-size select { height:26px; padding:0 6px; border-radius:7px; border:1px solid #2a3a52; background:#0f1a2b; color:#e2e8f0; font-size:11px; color-scheme:dark; }
            #tb-report-details-panel .tbr-pager-btns { display:flex; align-items:center; gap:4px; margin-left:auto; }
            #tb-report-details-panel .tbr-pager-btns button { min-width:28px; height:26px; padding:0 8px; border-radius:7px; border:1px solid #2a3a52; background:#152033; color:#e2e8f0; font-size:12px; cursor:pointer; }
            #tb-report-details-panel .tbr-pager-btns button:hover:not(:disabled) { border-color:#3b82f6; }
            #tb-report-details-panel .tbr-pager-btns button:disabled { opacity:.35; cursor:not-allowed; }
            #tb-report-details-panel .tbr-pager-cur { padding:0 8px; color:#e2e8f0; font-weight:600; }
            #tb-report-details-panel .tbr-range-bar { display:flex; align-items:flex-end; gap:10px; flex-wrap:wrap; padding:14px 16px; border:1px solid #1f2d42; border-radius:14px; background:#0f1a2b; }
            #tb-report-details-panel .tbr-field { display:flex; flex-direction:column; gap:5px; font-size:10px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#94a3b8; }
            #tb-report-details-panel .tbr-field input { height:32px; padding:0 10px; border-radius:9px; border:1px solid #2a3a52; background:#0b1422; color:#e2e8f0; font-size:12px; color-scheme:dark; }
            #tb-report-details-panel .tbr-field input:focus { outline:none; border-color:#3b82f6; box-shadow:0 0 0 3px rgba(59,130,246,.2); }
            #tb-report-details-panel .tbr-chips { display:flex; gap:6px; flex-wrap:wrap; margin-left:auto; }
            #tb-report-details-panel .tbr-chip { height:28px; padding:0 11px; border-radius:999px; border:1px solid #2a3a52; background:transparent; color:#94a3b8; font-size:11px; font-weight:600; cursor:pointer; }
            #tb-report-details-panel .tbr-chip:hover { color:#e2e8f0; border-color:#3b82f6; }
            #tb-report-details-panel .tbr-range-caption { font-size:12px; color:#94a3b8; }
            #tb-report-details-panel .tbr-range-caption b { color:#e2e8f0; }
            #tb-report-details-panel .tbr-footnote { font-size:10px; color:#475569; }
            #tb-report-details-panel button:focus-visible { outline:2px solid #60a5fa; outline-offset:2px; }
            @media (max-width:900px) { #tb-report-details-panel .tbr-cards { grid-template-columns:repeat(2,minmax(0,1fr)); } #tb-report-details-panel .tbr-chips { margin-left:0; } }
        `;
    document.head.appendChild(style);
  }
  function showReportDetailsTab(tab, panel) {
    const tablist = tab?.closest('[role="tablist"]');
    if (!tablist || !panel) return;
    tablist.querySelectorAll('[role="tab"]').forEach((item) => {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.setAttribute("tabindex", active ? "0" : "-1");
      item.classList.toggle("border-brand-blue", active);
      item.classList.toggle("font-medium", active);
      item.classList.toggle("text-fg", active);
      item.classList.toggle("border-transparent", !active);
      item.classList.toggle("text-fg-muted", !active);
    });
    tablist.parentElement?.querySelectorAll('[role="tabpanel"]').forEach((item) => {
      item.hidden = item !== panel;
      item.style.display = item === panel ? "" : "none";
    });
    panel.hidden = false;
    panel.style.display = "";
    renderReportDetails(panel);
    void loadReportDetails();
  }
  function restoreNativeReportPanels(tablist) {
    if (!tablist) return;
    const selectedTab = Array.from(tablist.querySelectorAll('[role="tab"]')).find((item) => item.id !== "tb-report-details-tab" && item.getAttribute("aria-selected") === "true");
    const selectedPanelId = selectedTab?.getAttribute("aria-controls");
    const customPanel = document.getElementById("tb-report-details-panel");
    if (customPanel) {
      customPanel.hidden = true;
      customPanel.style.display = "none";
    }
    const panelRoot = tablist.parentElement;
    panelRoot?.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
      if (panel.id === "tb-report-details-panel") return;
      const active = !!selectedPanelId && panel.id === selectedPanelId;
      panel.hidden = !active;
      panel.style.display = active ? "" : "none";
    });
  }
  function injectReportDetailsTab() {
    const reportTab = document.querySelector('[data-testid="my-project-tab-reports"]');
    const tablist = reportTab?.closest('[role="tablist"]');
    if (!reportTab || !tablist) return;
    injectReportDetailsStyles();
    if (!tablist.dataset.tbReportDetailsBound) {
      tablist.dataset.tbReportDetailsBound = "true";
      tablist.addEventListener("click", (event) => {
        const clickedTab = event.target?.closest?.('[role="tab"]');
        if (clickedTab && clickedTab.id !== "tb-report-details-tab") {
          setTimeout(() => restoreNativeReportPanels(tablist), 0);
        }
      }, true);
    }
    let detailsTab = document.getElementById("tb-report-details-tab");
    if (!detailsTab) {
      detailsTab = document.createElement("button");
      detailsTab.id = "tb-report-details-tab";
      detailsTab.type = "button";
      detailsTab.setAttribute("role", "tab");
      detailsTab.setAttribute("data-tab-id", "report-details");
      detailsTab.setAttribute("data-testid", "my-project-tab-report-details");
      detailsTab.setAttribute("aria-selected", "false");
      detailsTab.setAttribute("tabindex", "-1");
      detailsTab.className = "mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors border-transparent text-fg-muted hover:text-fg";
      detailsTab.textContent = "Report Details";
      detailsTab.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const currentPanel = document.getElementById("tb-report-details-panel");
        showReportDetailsTab(detailsTab, currentPanel);
      });
      reportTab.insertAdjacentElement("afterend", detailsTab);
    } else if (detailsTab.previousElementSibling !== reportTab) {
      reportTab.insertAdjacentElement("afterend", detailsTab);
    }
    let panel = document.getElementById("tb-report-details-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "tb-report-details-panel";
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", "tb-report-details-tab");
      panel.hidden = true;
      panel.style.display = "none";
      renderReportDetails(panel);
      const reportPanelId = reportTab.getAttribute("aria-controls");
      const reportPanel = reportPanelId ? document.getElementById(reportPanelId) : null;
      if (reportPanel?.parentElement) reportPanel.insertAdjacentElement("afterend", panel);
      else {
        const panelContainer = document.querySelector('[role="tabpanel"]')?.parentElement;
        if (panelContainer) panelContainer.appendChild(panel);
      }
    }
  }
  function startEarningsReportDetails() {
    setInterval(injectTimelineEarningsDisplay, 1e3);
    setInterval(injectReportDetailsTab, 500);
  }
  var REPORT_TASKS_PAGE_SIZE, REPORT_MAX_PAGES, REPORT_RATE_PER_HOUR, REPORT_CONCURRENCY, REPORT_CACHE_KEY, REPORT_CACHE_VERSION, REPORT_AUTO_REFRESH_MS, REPORT_MANUAL_STALE_MS, REPORT_PAGE_SIZES, EARN_RANGE_KEY, reportState, reportEsc, reportPad, reportHours, reportMoneyNum, reportMoney, reportDate, reportDayKey, reportMonthOf, reportMonthLabel, reportDayLabel, REPORT_KIND_LABEL, reportOfKind, reportSum, EARN_PRESET_LABEL;
  var init_earnings_report_details = __esm({
    "modules/earnings-report-details.js"() {
      init_tbrain_auth_api();
      REPORT_TASKS_PAGE_SIZE = 20;
      REPORT_MAX_PAGES = 200;
      REPORT_RATE_PER_HOUR = 5e4;
      REPORT_CONCURRENCY = 3;
      REPORT_CACHE_KEY = "tb_report_task_cut_cache_v1";
      REPORT_CACHE_VERSION = 1;
      REPORT_AUTO_REFRESH_MS = 5 * 60 * 1e3;
      REPORT_MANUAL_STALE_MS = 60 * 1e3;
      REPORT_PAGE_SIZES = [10, 20, 50];
      EARN_RANGE_KEY = "tb_earnings_range_v1";
      reportState = {
        loading: false,
        loaded: false,
        error: null,
        progress: { phase: "", done: 0, total: 0 },
        approvedSeconds: null,
        bonusSeconds: 0,
        statusCounts: {},
        entries: [],
        // { taskId, title, kind: 'delivered'|'submitted'|'rework', status, date, day, seconds }
        failed: [],
        mode: "overview",
        // 'overview' | 'range'
        rangeFrom: "",
        rangeTo: "",
        dayPage: 1,
        taskPage: 1,
        pageSize: 10,
        updatedAt: null,
        lastLoadAt: 0
      };
      reportEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      reportPad = (n) => String(n).padStart(2, "0");
      reportHours = (sec) => {
        const m = Math.round((Number(sec) || 0) / 60);
        return `${Math.floor(m / 60)}h ${reportPad(m % 60)}m`;
      };
      reportMoneyNum = (sec) => Math.round((Number(sec) || 0) / 3600 * REPORT_RATE_PER_HOUR);
      reportMoney = (sec) => `${reportMoneyNum(sec).toLocaleString("vi-VN")} \u0111`;
      reportDate = (raw) => {
        const d = raw ? new Date(raw) : null;
        return d && !isNaN(d.getTime()) ? d : null;
      };
      reportDayKey = (d) => d ? `${d.getFullYear()}-${reportPad(d.getMonth() + 1)}-${reportPad(d.getDate())}` : "unknown";
      reportMonthOf = (dayKey) => dayKey === "unknown" ? "unknown" : dayKey.slice(0, 7);
      reportMonthLabel = (k) => k === "unknown" ? "Kh\xF4ng r\xF5 ng\xE0y" : `Th\xE1ng ${Number(k.slice(5))}/${k.slice(0, 4)}`;
      reportDayLabel = (k) => k === "unknown" ? "Kh\xF4ng r\xF5 ng\xE0y" : `${k.slice(8)}/${k.slice(5, 7)}/${k.slice(0, 4)}`;
      REPORT_KIND_LABEL = { delivered: "Delivered", submitted: "Submitted", rework: "Rework" };
      reportOfKind = (list, kind) => list.filter((e) => e.kind === kind);
      reportSum = (entries) => entries.reduce((t, e) => ({ tasks: t.tasks + 1, seconds: t.seconds + e.seconds }), { tasks: 0, seconds: 0 });
      EARN_PRESET_LABEL = { today: "H\xF4m nay", last7: "7 ng\xE0y", thisMonth: "Th\xE1ng n\xE0y", lastMonth: "Th\xE1ng tr\u01B0\u1EDBc", all: "T\u1EA5t c\u1EA3", custom: "T\xF9y ch\u1ECDn" };
    }
  });

  // modules/work-overview-charts.js
  var work_overview_charts_exports = {};
  __export(work_overview_charts_exports, {
    startWorkOverviewCharts: () => startWorkOverviewCharts
  });
  function startWorkOverviewCharts() {
    const BTN_ID = "custom-work-time-btn";
    const OVERLAY_ID = "custom-work-time-overlay";
    const POPUP_ID = "custom-work-time-popup";
    const STYLE_ID = "custom-work-time-style";
    try {
      window.WorkOverview?.stop?.();
    } catch (_) {
    }
    try {
      window.WorkOverview?.observer?.disconnect?.();
    } catch (_) {
    }
    try {
      window.WorkOverview?._cleanup?.();
    } catch (_) {
    }
    document.getElementById(BTN_ID)?.remove();
    document.getElementById(OVERLAY_ID)?.remove();
    document.getElementById(POPUP_ID)?.remove();
    document.getElementById(STYLE_ID)?.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        /* ================= SIDEBAR BUTTON ================= */
        #${BTN_ID} {
            cursor: pointer;
            border: 0;
            background: transparent;
            font-family: inherit;
            color: inherit;
        }

        /* ================= OVERLAY ================= */
        #${OVERLAY_ID} {
            position: fixed;
            inset: 0;
            z-index: 999998;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(2, 6, 20, 0.78);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            transition: opacity 180ms ease, visibility 180ms ease;
        }
        #${OVERLAY_ID}.show {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
        }

        /* ================= MAIN POPUP ================= */
        #${POPUP_ID} {
            width: 70vw;
            height: 85vh;
            min-width: 700px;
            min-height: 470px;
            max-width: 1400px;
            max-height: 1100px;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            background: #060a18;
            color: #f4f7ff;
            border: 1px solid #25314d;
            border-radius: 14px;
            box-shadow:
                0 24px 80px rgba(0, 0, 0, 0.55),
                0 0 0 1px rgba(100, 120, 200, 0.03);
            font-family: inherit;
            opacity: 0;
            transform: translateY(12px) scale(0.97);
            transition: transform 180ms ease, opacity 180ms ease;
        }
        #${OVERLAY_ID}.show #${POPUP_ID} {
            opacity: 1;
            transform: translateY(0) scale(1);
        }

        /* ================= HEADER ================= */
        .work-time-header {
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 18px 22px;
            background: #080c1c;
            border-bottom: 1px solid #1c263e;
        }
        .work-time-header-left {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .work-time-title {
            font-size: 17px;
            line-height: 1.3;
            font-weight: 600;
            color: #ffffff;
        }
        .work-time-description {
            font-size: 12px;
            color: #8292b4;
        }

        /* ================= CLOSE BUTTON ================= */
        .work-time-close {
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
            border: 0;
            border-radius: 7px;
            background: transparent;
            color: #8d9ab5;
            cursor: pointer;
            transition: background 150ms ease, color 150ms ease;
        }
        .work-time-close:hover {
            background: #141d32;
            color: #ffffff;
        }

        /* ================= BODY ================= */
        .work-time-body {
            position: relative;
            flex: 1;
            min-height: 0;
            padding: 22px;
            overflow-y: auto;
            overflow-x: hidden;
            background: #060a18;
            display: flex;
            flex-direction: column;
        }

        /* ================= SECTION HEAD + ACTIONS ================= */
        .work-overview-section-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 12px;
            min-height: 30px;
        }
        .work-overview-section-title {
            font-size: 13px;
            font-weight: 600;
            color: #f3f6ff;
        }
        .work-overview-actions {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .work-sync-status {
            font-size: 11px;
            color: #7890bf;
            white-space: nowrap;
        }
        .work-sync-status.warn {
            color: #f5a524;
        }
        .work-action-btn {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            height: 30px;
            padding: 0 12px;
            border-radius: 8px;
            border: 1px solid #34466e;
            background: #121a2d;
            color: #c9d6ff;
            font-family: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: background 150ms ease, border-color 150ms ease, color 150ms ease;
        }
        .work-action-btn:hover {
            background: #182340;
            border-color: #6274ff;
            color: #ffffff;
        }
        .work-action-btn.warn-btn:hover {
            border-color: #f5a524;
            color: #fcd34d;
        }
        .work-action-btn.danger:hover {
            border-color: #ef4444;
            color: #fca5a5;
        }
        .work-action-btn[hidden] {
            display: none;
        }
        .work-action-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .work-action-btn.icon-only {
            width: 30px;
            padding: 0;
            justify-content: center;
        }
        .work-action-btn.loading svg {
            animation: work-spin 0.9s linear infinite;
        }
        @keyframes work-spin {
            to { transform: rotate(360deg); }
        }

        /* ================= WIDGET GRID ================= */
        .work-overview-grid {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 12px;
        }

        /* ================= WIDGET CARD ================= */
        .work-overview-card {
            position: relative;
            min-height: 125px;
            padding: 16px;
            overflow: hidden;
            border-radius: 16px;
            background: #121a2d;
            border: 1px solid #34466e;
            border-top: 3px solid #6274ff;
            transition: transform 150ms ease, border-color 150ms ease, background 150ms ease;
        }
        .work-overview-card:hover {
            transform: translateY(-2px);
            background: #151e33;
            border-color: #4b5e91;
        }
        .work-overview-card-icon {
            position: absolute;
            top: 12px;
            right: 12px;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
        }
        .work-overview-card-label {
            margin-bottom: 20px;
            font-size: 11px;
            font-weight: 500;
            letter-spacing: 0.03em;
            color: #9bb9ff;
        }
        .work-overview-card-value {
            font-size: 25px;
            line-height: 1.15;
            font-weight: 700;
            color: #ffffff;
            white-space: nowrap;
        }
        .work-overview-card-money {
            margin-top: 5px;
            font-size: 13px;
            line-height: 1.3;
            font-weight: 600;
            color: #00bf81;
            white-space: nowrap;
        }
        .work-overview-card-sub {
            margin-top: 5px;
            font-size: 11px;
            color: #7890bf;
        }

        /* ================= CARD ACCENTS ================= */
        .work-overview-card.today { border-top-color: #6574ff; }
        .work-overview-card.today .work-overview-card-icon {
            color: #7280ff;
            background: rgba(101, 116, 255, 0.15);
        }
        .work-overview-card.week { border-top-color: #3b82f6; }
        .work-overview-card.week .work-overview-card-icon {
            color: #5da0ff;
            background: rgba(59, 130, 246, 0.15);
        }
        .work-overview-card.month { border-top-color: #00bf81; }
        .work-overview-card.month .work-overview-card-icon {
            color: #00bf81;
            background: rgba(0, 191, 129, 0.14);
        }
        .work-overview-card.current { border-top-color: #22c3ee; }
        .work-overview-card.current .work-overview-card-icon {
            color: #38cdf0;
            background: rgba(34, 195, 238, 0.14);
        }
        .work-overview-card.all { border-top-color: #8b70ff; }
        .work-overview-card.all .work-overview-card-icon {
            color: #a08cff;
            background: rgba(139, 112, 255, 0.15);
        }

        /* ================= LOWER CONTENT BOX ================= */
        .work-overview-content {
            margin-top: 20px;
            min-height: 210px;
            padding: 18px;
            border-radius: 12px;
            border: 1px dashed #25314d;
            background: #080d1d;
        }
        .work-overview-placeholder {
            height: 100%;
            min-height: 170px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            gap: 7px;
            color: #52617d;
        }
        .work-overview-placeholder-title {
            font-size: 13px;
            color: #8a99b8;
        }
        .work-overview-placeholder-sub {
            font-size: 11px;
            color: #53617d;
        }

        /* ================= SCROLLBAR ================= */
        .work-time-body::-webkit-scrollbar { width: 7px; }
        .work-time-body::-webkit-scrollbar-track { background: transparent; }
        .work-time-body::-webkit-scrollbar-thumb {
            background: #26314b;
            border-radius: 20px;
        }
        .work-time-body::-webkit-scrollbar-thumb:hover { background: #35415f; }

        /* ================= RESPONSIVE ================= */
        @media (max-width: 1250px) {
            .work-overview-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }
        }
        @media (max-width: 1050px) {
            .work-overview-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }
        @media (max-width: 850px) {
            #${OVERLAY_ID} { padding: 10px; }
            #${POPUP_ID} {
                width: 92vw;
                height: 85vh;
                min-width: 0;
                min-height: 0;
            }
            .work-overview-section-head {
                flex-wrap: wrap;
            }
        }
        @media (max-width: 600px) {
            .work-overview-grid { grid-template-columns: 1fr; }
        }

        /* ================= DAILY CHART ================= */
        .work-overview-content.has-chart {
            border-style: solid;
            flex: 1;                  /* chi\u1EBFm ph\u1EA7n c\xF2n l\u1EA1i c\u1EE7a popup */
            display: flex;
            flex-direction: column;
            min-height: 300px;        /* m\xE0n h\xECnh th\u1EA5p th\xEC cu\u1ED9n */
        }
        .work-overview-section-head,
        .work-overview-grid {
            flex-shrink: 0;
        }
        .work-chart-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 10px;
        }
        .work-chart-title { font-size: 13px; font-weight: 600; color: #f3f6ff; }
        .work-chart-desc { margin-top: 2px; font-size: 11px; color: #7890bf; }
        .work-chart-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .work-chart-chip {
            padding: 5px 10px;
            border-radius: 8px;
            border: 1px solid #25314d;
            background: #121a2d;
            font-size: 11px;
            color: #7890bf;
            white-space: nowrap;
        }
        .work-chart-chip b { margin-left: 4px; color: #ffffff; }
        .work-chart-chip.max b { color: #00bf81; }
        .work-chart-wrap {
            position: relative;
            flex: 1;
            min-height: 200px;
        }
        .work-chart-wrap svg { display: block; width: 100%; height: 100%; overflow: visible; }
        .work-chart-tooltip {
            position: absolute;
            z-index: 2;
            pointer-events: none;
            padding: 6px 9px;
            border-radius: 8px;
            border: 1px solid #34466e;
            background: #121a2d;
            font-size: 11px;
            color: #c9d6ff;
            white-space: nowrap;
            transform: translate(-50%, calc(-100% - 10px));
            opacity: 0;
            transition: opacity 120ms ease;
        }
        .work-chart-tooltip.show { opacity: 1; }
        .work-chart-tooltip b { display: block; font-size: 12px; color: #00bf81; }
    `;
    document.head.appendChild(style);
    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    const popup = document.createElement("div");
    popup.id = POPUP_ID;
    popup.innerHTML = `
        <!-- ================= HEADER ================= -->
        <div class="work-time-header">
            <div class="work-time-header-left">
                <div class="work-time-title">Work overview</div>
                <div class="work-time-description">Your work time and activity</div>
            </div>
            <button class="work-time-close" type="button" title="Close">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 6 6 18"></path>
                    <path d="m6 6 12 12"></path>
                </svg>
            </button>
        </div>

        <!-- ================= BODY ================= -->
        <div class="work-time-body">

            <!-- SECTION HEAD + ACTIONS -->
            <div class="work-overview-section-head">
                <div class="work-overview-section-title">Work time</div>

                <div class="work-overview-actions">
                    <span id="work-sync-status" class="work-sync-status"></span>

                    <button id="work-continue-btn" class="work-action-btn" type="button" hidden>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 12a9 9 0 1 1-3-6.7"></path>
                            <path d="M21 3v6h-6"></path>
                        </svg>
                        <span data-label>T\u1EA3i ti\u1EBFp</span>
                    </button>

                    <button id="work-stop-btn" class="work-action-btn danger" type="button" hidden>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                            <rect x="6" y="6" width="12" height="12" rx="2"></rect>
                        </svg>
                        <span>Stop</span>
                    </button>

                    <button id="work-refresh-all-btn" class="work-action-btn warn-btn" type="button"
                        title="Xo\xE1 cache v\xE0 t\u1EA3i l\u1EA1i to\xE0n b\u1ED9 task">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 6h18"></path>
                            <path d="M8 6V4h8v2"></path>
                            <path d="M19 6l-1 14H6L5 6"></path>
                            <path d="M10 11v5M14 11v5"></path>
                        </svg>
                        <span>Refresh all</span>
                    </button>

                    <button id="work-refresh-btn" class="work-action-btn icon-only" type="button" title="Refresh">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path>
                            <path d="M21 3v5h-5"></path>
                            <path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path>
                            <path d="M3 21v-5h5"></path>
                        </svg>
                    </button>
                </div>
            </div>

            <!-- SUMMARY GRID -->
            <div class="work-overview-grid">

                <!-- TODAY -->
                <div class="work-overview-card today">
                    <div class="work-overview-card-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="1.8"
                            stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="9"></circle>
                            <path d="M12 7v5l3 2"></path>
                        </svg>
                    </div>
                    <div class="work-overview-card-label">TODAY</div>
                    <div class="work-overview-card-value" id="work-time-today">-- h -- min</div>
                    <div class="work-overview-card-money" id="work-money-today">-- \u0111</div>
                    <div class="work-overview-card-sub">worked today</div>
                </div>

                <!-- THIS WEEK -->
                <div class="work-overview-card week">
                    <div class="work-overview-card-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="1.8"
                            stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="5" width="18" height="16" rx="2"></rect>
                            <path d="M16 3v4"></path>
                            <path d="M8 3v4"></path>
                            <path d="M3 11h18"></path>
                        </svg>
                    </div>
                    <div class="work-overview-card-label">THIS WEEK</div>
                    <div class="work-overview-card-value" id="work-time-week">-- h -- min</div>
                    <div class="work-overview-card-money" id="work-money-week">-- \u0111</div>
                    <div class="work-overview-card-sub">worked this week</div>
                </div>

                <!-- THIS MONTH -->
                <div class="work-overview-card month">
                    <div class="work-overview-card-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="1.8"
                            stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="17" rx="2"></rect>
                            <path d="M8 2v4"></path>
                            <path d="M16 2v4"></path>
                            <path d="M3 10h18"></path>
                        </svg>
                    </div>
                    <div class="work-overview-card-label">THIS MONTH</div>
                    <div class="work-overview-card-value" id="work-time-month">-- h -- min</div>
                    <div class="work-overview-card-money" id="work-money-month">-- \u0111</div>
                    <div class="work-overview-card-sub">worked this month</div>
                </div>

                <!-- CURRENT (approvedSeconds - th\u1EDDi gian & ti\u1EC1n hi\u1EC7n t\u1EA1i) -->
                <div class="work-overview-card current">
                    <div class="work-overview-card-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="1.8"
                            stroke-linecap="round" stroke-linejoin="round">
                            <rect x="2" y="6" width="20" height="12" rx="2"></rect>
                            <circle cx="12" cy="12" r="2.5"></circle>
                            <path d="M6 12h.01M18 12h.01"></path>
                        </svg>
                    </div>
                    <div class="work-overview-card-label">CURRENT</div>
                    <div class="work-overview-card-value" id="work-time-current">-- h -- min</div>
                    <div class="work-overview-card-money" id="work-money-current">-- \u0111</div>
                    <div class="work-overview-card-sub">current approved</div>
                </div>

                <!-- ALL TIME (t\u1ED5ng t\u1EA5t c\u1EA3 task) -->
                <div class="work-overview-card all">
                    <div class="work-overview-card-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="1.8"
                            stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 3v18h18"></path>
                            <path d="m7 16 4-5 4 3 5-7"></path>
                        </svg>
                    </div>
                    <div class="work-overview-card-label">ALL TIME</div>
                    <div class="work-overview-card-value" id="work-time-all">-- h -- min</div>
                    <div class="work-overview-card-money" id="work-money-all">-- \u0111</div>
                    <div class="work-overview-card-sub">all tasks</div>
                </div>
            </div>

            <!-- DAILY EARNINGS CHART -->
            <div class="work-overview-content has-chart">
                <div class="work-chart-head">
                    <div>
                        <div class="work-chart-title">Daily earnings</div>
                        <div class="work-chart-desc">Last 30 days</div>
                    </div>
                    <div class="work-chart-chips">
                        <span class="work-chart-chip max">Max<b id="work-chart-max">--</b></span>
                        <span class="work-chart-chip">Avg / ng\xE0y l\xE0m<b id="work-chart-avg">--</b></span>
                        <span class="work-chart-chip">30 ng\xE0y<b id="work-chart-total">--</b></span>
                    </div>
                </div>
                <div class="work-chart-wrap" id="work-chart-wrap">
                    <svg id="work-chart-svg"></svg>
                    <div class="work-chart-tooltip" id="work-chart-tooltip"></div>
                </div>
            </div>
        </div>
    `;
    overlay.appendChild(popup);
    document.body.appendChild(overlay);
    const button = document.createElement("button");
    button.id = BTN_ID;
    button.type = "button";
    button.title = "Work overview";
    button.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15"
            viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true">
            <circle cx="12" cy="12" r="9"></circle>
            <path d="M12 7v5l3 2"></path>
        </svg>
        <span data-work-time-label class="flex-1 truncate text-left">Work overview</span>
    `;
    function getSidebarGroup() {
      const myProjects = document.querySelector('[data-testid="nav-my-projects"]');
      return myProjects ? myProjects.parentElement : null;
    }
    function isSidebarExpanded() {
      const qualification = document.querySelector('[data-testid="nav-qualifications"]');
      if (!qualification) return false;
      return !!qualification.querySelector("span");
    }
    const CLASS_EXPANDED = "flex w-full items-center rounded-md py-[7px] text-[13px] text-fg-2 transition-colors hover:bg-hover gap-2 px-2";
    const CLASS_COLLAPSED = "flex w-full items-center rounded-md py-[7px] text-[13px] text-fg-2 transition-colors hover:bg-hover justify-center px-0";
    function updateSidebarMode() {
      if (!button.isConnected) return;
      const label = button.querySelector("[data-work-time-label]");
      const expanded = isSidebarExpanded();
      const nextClass = expanded ? CLASS_EXPANDED : CLASS_COLLAPSED;
      if (button.className !== nextClass) {
        button.className = nextClass;
      }
      if (label) {
        const display = expanded ? "" : "none";
        if (label.style.display !== display) {
          label.style.display = display;
        }
      }
    }
    function insertButton() {
      if (button.isConnected) {
        updateSidebarMode();
        return true;
      }
      const group = getSidebarGroup();
      if (!group) return false;
      const myProjects = group.querySelector('[data-testid="nav-my-projects"]');
      if (myProjects) {
        myProjects.insertAdjacentElement("afterend", button);
      } else {
        group.appendChild(button);
      }
      updateSidebarMode();
      return true;
    }
    let oldBodyOverflow = "";
    function openPopup() {
      if (overlay.classList.contains("show")) return;
      oldBodyOverflow = document.body.style.overflow;
      overlay.classList.add("show");
      document.body.style.overflow = "hidden";
      updateAllTime();
      updatePeriodStats();
    }
    function closePopup() {
      if (!overlay.classList.contains("show")) return;
      overlay.classList.remove("show");
      document.body.style.overflow = oldBodyOverflow;
    }
    function togglePopup() {
      if (overlay.classList.contains("show")) {
        closePopup();
      } else {
        openPopup();
      }
    }
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      togglePopup();
    });
    popup.querySelector(".work-time-close").addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      closePopup();
    });
    popup.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closePopup();
      }
    });
    function onKeyDown(event) {
      if (event.key === "Escape" && overlay.classList.contains("show")) {
        closePopup();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    let updateScheduled = false;
    const observer = new MutationObserver(() => {
      if (updateScheduled) return;
      updateScheduled = true;
      requestAnimationFrame(() => {
        updateScheduled = false;
        if (!button.isConnected) {
          insertButton();
        } else {
          updateSidebarMode();
        }
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    let waitForSidebar = null;
    if (!insertButton()) {
      waitForSidebar = setInterval(() => {
        if (insertButton()) {
          clearInterval(waitForSidebar);
          waitForSidebar = null;
        }
      }, 500);
    }
    function findWorkOverviewToken() {
      const candidate = findToken() || findToken(true);
      return candidate ? candidate.token : null;
    }
    function formatWorkTime(totalSeconds) {
      totalSeconds = Math.max(0, Number(totalSeconds) || 0);
      const totalMinutes = Math.floor(totalSeconds / 60);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours} h ${minutes} min`;
    }
    const WORK_MAX_RETRIES = 4;
    const WORK_RETRY_BASE_MS = 3e3;
    const WORK_RETRY_MAX_MS = 6e4;
    const WORK_GAP_MIN_MS = 0;
    const WORK_GAP_MAX_MS = 4e3;
    let workGapMs = WORK_GAP_MIN_MS;
    let workCooldownUntil = 0;
    let workLastRequestAt = 0;
    let workStopped = false;
    let workStopReason = "";
    async function workSleep(ms, stoppable = true) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (stoppable && workStopped) return;
        await new Promise(
          (resolve) => setTimeout(resolve, Math.min(250, end - Date.now()))
        );
      }
    }
    function makeStopError() {
      const err = new Error("Stopped");
      err.stopped = true;
      return err;
    }
    function isRetryableStatus(status) {
      return status === 408 || status === 429 || status >= 500;
    }
    function parseRetryAfter(value) {
      if (!value) return null;
      const seconds = Number(value);
      if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1e3;
      const date = Date.parse(value);
      return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
    }
    function getBackoff(attempt) {
      return Math.min(WORK_RETRY_MAX_MS, WORK_RETRY_BASE_MS * 2 ** attempt) + Math.floor(Math.random() * 500);
    }
    async function waitForWorkSlot(stoppable) {
      while (!(stoppable && workStopped)) {
        const now = Date.now();
        const wait = Math.max(
          workCooldownUntil - now,
          workLastRequestAt + workGapMs - now
        );
        if (wait <= 0) break;
        await workSleep(wait, stoppable);
      }
      workLastRequestAt = Date.now();
    }
    async function workApiGet(path, token, options = {}) {
      const { stoppable = true } = options;
      let currentToken = token;
      let tokenRefreshed = false;
      let lastError = null;
      for (let attempt = 0; attempt <= WORK_MAX_RETRIES; attempt++) {
        await waitForWorkSlot(stoppable);
        if (stoppable && workStopped) throw makeStopError();
        let response;
        try {
          response = await fetch(`${API_BASE}${path}`, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${currentToken}`,
              Accept: "*/*"
            },
            credentials: "include",
            cache: "no-store"
          });
        } catch (err) {
          lastError = err;
          if (attempt < WORK_MAX_RETRIES) {
            await workSleep(getBackoff(attempt), stoppable);
          }
          continue;
        }
        if (response.ok) {
          workGapMs = Math.max(WORK_GAP_MIN_MS, workGapMs - 25);
          return response.json();
        }
        if (response.status === 401 && !tokenRefreshed) {
          tokenRefreshed = true;
          const newToken = findWorkOverviewToken();
          if (newToken && newToken !== currentToken) {
            currentToken = newToken;
            attempt--;
            continue;
          }
        }
        const error = new Error(`HTTP ${response.status} - ${path}`);
        error.status = response.status;
        if (!isRetryableStatus(response.status)) throw error;
        lastError = error;
        if (attempt >= WORK_MAX_RETRIES) break;
        let delay = getBackoff(attempt);
        if (response.status === 429) {
          workGapMs = Math.min(WORK_GAP_MAX_MS, workGapMs * 2);
          const retryAfter = parseRetryAfter(response.headers.get("Retry-After"));
          if (retryAfter !== null) {
            delay = Math.max(delay, retryAfter);
          }
          workCooldownUntil = Math.max(workCooldownUntil, Date.now() + delay);
          setSyncStatus(`Too many requests \xB7 ch\u1EDD ${Math.ceil(delay / 1e3)}s`, true);
        }
        console.warn(
          `[WorkOverview] ${error.message}, retry ${attempt + 1}/${WORK_MAX_RETRIES} sau ${delay}ms (gap ${workGapMs}ms)`
        );
        await workSleep(delay, stoppable);
      }
      if (stoppable && workStopped) throw makeStopError();
      throw lastError || new Error(`Request failed - ${path}`);
    }
    const WORK_MONEY_PER_HOUR = 5e4;
    async function updateAllTime() {
      const allTimeEl = document.getElementById("work-time-current");
      const moneyEl = document.getElementById("work-money-current");
      if (!allTimeEl) return;
      allTimeEl.textContent = "Loading...";
      const token = findWorkOverviewToken();
      if (!token) {
        allTimeEl.textContent = "-- h -- min";
        console.warn("[WorkOverview] Kh\xF4ng t\xECm th\u1EA5y Tbrain JWT");
        return;
      }
      try {
        const data = await workApiGet(
          `/api/v1/tasks/my-stats?projectId=${PROJECT_ID}`,
          token,
          { stoppable: false }
        );
        const approvedSeconds = Number(data?.approvedSeconds) || 0;
        const totalMoney = approvedSeconds / 3600 * WORK_MONEY_PER_HOUR;
        allTimeEl.textContent = formatWorkTime(approvedSeconds);
        allTimeEl.title = `Approved time: ${approvedSeconds.toLocaleString("vi-VN")} seconds`;
        if (moneyEl) {
          moneyEl.textContent = `${Math.round(totalMoney).toLocaleString("vi-VN")} \u0111`;
        }
        console.log("[WorkOverview] Current loaded:", {
          approvedSeconds,
          formatted: formatWorkTime(approvedSeconds),
          money: Math.round(totalMoney)
        });
        return { approvedSeconds, totalMoney, data };
      } catch (error) {
        console.error("[WorkOverview] Kh\xF4ng th\u1EC3 t\u1EA3i Current:", error);
        allTimeEl.textContent = "-- h -- min";
        if (moneyEl) moneyEl.textContent = "-- \u0111";
        return null;
      }
    }
    const WORK_CACHE_KEY = "tb_work_overview_tasks_v2";
    const WORK_PAGE_SIZE = 100;
    const WORK_LIST_TTL_MS = 10 * 6e4;
    const WORK_BATCH_LIMIT = Infinity;
    const WORK_CONCURRENCY = 10;
    let workStatsLoading = false;
    function createEmptyWorkCache() {
      return {
        projectId: PROJECT_ID,
        updatedAt: 0,
        listFetchedAt: 0,
        pending: [],
        tasks: {}
      };
    }
    function loadWorkCache() {
      try {
        const cache = JSON.parse(localStorage.getItem(WORK_CACHE_KEY));
        if (cache?.projectId === PROJECT_ID && cache.tasks) {
          return {
            ...createEmptyWorkCache(),
            ...cache,
            pending: Array.isArray(cache.pending) ? cache.pending : []
          };
        }
      } catch (_) {
      }
      return createEmptyWorkCache();
    }
    function saveWorkCache(cache) {
      try {
        cache.updatedAt = Date.now();
        localStorage.setItem(WORK_CACHE_KEY, JSON.stringify(cache));
      } catch (err) {
        console.warn("[WorkOverview] Kh\xF4ng l\u01B0u \u0111\u01B0\u1EE3c cache:", err);
      }
    }
    function clearWorkCache() {
      localStorage.removeItem(WORK_CACHE_KEY);
      localStorage.removeItem("tb_work_overview_tasks_v1");
      console.log("[WorkOverview] Cache cleared");
    }
    const workStatusEl = popup.querySelector("#work-sync-status");
    const workContinueBtn = popup.querySelector("#work-continue-btn");
    const workStopBtn = popup.querySelector("#work-stop-btn");
    function setSyncStatus(text, warn = false) {
      if (!workStatusEl) return;
      workStatusEl.textContent = text || "";
      workStatusEl.classList.toggle("warn", warn);
    }
    const workRefreshBtn = popup.querySelector("#work-refresh-btn");
    const workRefreshAllBtn = popup.querySelector("#work-refresh-all-btn");
    function updateActionButtons(remaining = 0) {
      if (workRefreshBtn) {
        workRefreshBtn.disabled = workStatsLoading;
        workRefreshBtn.classList.toggle("loading", workStatsLoading);
      }
      if (workRefreshAllBtn) {
        workRefreshAllBtn.disabled = workStatsLoading;
      }
      if (workStopBtn) {
        workStopBtn.hidden = !workStatsLoading;
      }
      if (workContinueBtn) {
        workContinueBtn.hidden = workStatsLoading || remaining <= 0;
        const label = workContinueBtn.querySelector("[data-label]");
        if (label) label.textContent = `T\u1EA3i ti\u1EBFp (${remaining})`;
      }
    }
    function stopLoading() {
      if (!workStatsLoading) return;
      workStopped = true;
      workStopReason = "user";
      setSyncStatus("\u0110ang d\u1EEBng...");
    }
    workContinueBtn?.addEventListener("click", (event) => {
      event.stopPropagation();
      updatePeriodStats();
    });
    async function manualRefresh() {
      if (workStatsLoading) return;
      setSyncStatus("\u0110ang refresh...");
      await Promise.all([
        updateAllTime(),
        updatePeriodStats({ refreshList: true })
      ]);
    }
    workRefreshBtn?.addEventListener("click", (event) => {
      event.stopPropagation();
      manualRefresh();
    });
    async function refreshAll() {
      if (workStatsLoading) return;
      const ok = confirm(
        "Xo\xE1 cache v\xE0 t\u1EA3i l\u1EA1i to\xE0n b\u1ED9 task?\nVi\u1EC7c n\xE0y s\u1EBD g\u1ECDi l\u1EA1i API cho t\u1EA5t c\u1EA3 task."
      );
      if (!ok) return;
      clearWorkCache();
      ["today", "week", "month", "all"].forEach((key) => {
        const t = document.getElementById(`work-time-${key}`);
        const m = document.getElementById(`work-money-${key}`);
        if (t) t.textContent = "-- h -- min";
        if (m) m.textContent = "-- \u0111";
      });
      setSyncStatus("\u0110ang t\u1EA3i l\u1EA1i to\xE0n b\u1ED9...");
      await Promise.all([
        updateAllTime(),
        updatePeriodStats({ force: true })
      ]);
    }
    workRefreshAllBtn?.addEventListener("click", (event) => {
      event.stopPropagation();
      refreshAll();
    });
    workStopBtn?.addEventListener("click", (event) => {
      event.stopPropagation();
      stopLoading();
    });
    async function fetchAllTasks(token) {
      const map = /* @__PURE__ */ new Map();
      let page = 1;
      let total = Infinity;
      while (map.size < total) {
        const res = await workApiGet(
          `/api/v1/tasks?page=${page}&pageSize=${WORK_PAGE_SIZE}&projectId=${PROJECT_ID}`,
          token
        );
        const rawTotal = res?.pagination?.total;
        const parsedTotal = Number(rawTotal);
        if (!Array.isArray(res?.data) || rawTotal == null || rawTotal === "" || !Number.isSafeInteger(parsedTotal) || parsedTotal < 0) {
          throw new Error("Danh s\xE1ch task ho\u1EB7c pagination.total kh\xF4ng h\u1EE3p l\u1EC7");
        }
        const items = res.data;
        total = parsedTotal;
        if (!items.length && map.size < total) {
          throw new Error("Danh s\xE1ch task ch\u01B0a \u0111\u1EA7y \u0111\u1EE7");
        }
        const previousSize = map.size;
        for (const t of items) {
          if (!t || !t.id) throw new Error("Task kh\xF4ng c\xF3 ID h\u1EE3p l\u1EC7");
          map.set(t.id, {
            id: t.id,
            createdAt: t.createdAt,
            status: t.status
          });
        }
        setSyncStatus(`\u0110ang l\u1EA5y danh s\xE1ch ${map.size}/${total}`);
        if (items.length && map.size === previousSize && map.size < total) {
          throw new Error("Danh s\xE1ch task kh\xF4ng ti\u1EBFn tri\u1EC3n");
        }
        page++;
      }
      return [...map.values()];
    }
    function sumEpisodeSeconds(submission) {
      let seconds = 0;
      let count = 0;
      for (const artifact of submission?.artifacts || []) {
        const episodes = artifact?.data?.episodes;
        if (!Array.isArray(episodes)) continue;
        for (const ep of episodes) {
          const start = Number(ep?.start_seconds);
          const end = Number(ep?.end_seconds);
          if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
            seconds += end - start;
            count++;
          }
        }
      }
      return { seconds, count };
    }
    async function fetchTaskDuration(task, token) {
      const detail = await workApiGet(`/api/v1/tasks/${task.id}`, token);
      const submissionId = detail?.submission?.id || null;
      const base = {
        createdAt: task.createdAt,
        status: task.status,
        submissionId,
        submittedAt: null,
        seconds: 0,
        episodes: 0,
        cachedAt: Date.now()
      };
      if (!submissionId) return base;
      const submission = await workApiGet(`/api/v1/submissions/${submissionId}`, token);
      const { seconds, count } = sumEpisodeSeconds(submission);
      return {
        ...base,
        submittedAt: submission?.submittedAt || null,
        seconds,
        episodes: count
      };
    }
    async function runWithLimit(items, limit, worker) {
      let index = 0;
      const runners = Array.from(
        { length: Math.min(limit, items.length) },
        async () => {
          while (index < items.length && !workStopped) {
            await worker(items[index++]);
          }
        }
      );
      await Promise.all(runners);
    }
    function getWorkRanges() {
      const now = /* @__PURE__ */ new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const day = today.getDay();
      const week = new Date(today);
      week.setDate(today.getDate() - (day === 0 ? 6 : day - 1));
      const month = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        today: today.getTime(),
        week: week.getTime(),
        month: month.getTime()
      };
    }
    function aggregateWorkStats(cache) {
      const ranges = getWorkRanges();
      const result = {
        today: { seconds: 0, tasks: 0 },
        week: { seconds: 0, tasks: 0 },
        month: { seconds: 0, tasks: 0 },
        all: { seconds: 0, tasks: 0 },
        daily: {}
        // { 'YYYY-MM-DD': { seconds, tasks } }
      };
      for (const item of Object.values(cache.tasks)) {
        const seconds = Number(item.seconds) || 0;
        result.all.seconds += seconds;
        result.all.tasks++;
        const time = new Date(item.createdAt).getTime();
        if (!Number.isFinite(time)) continue;
        const dayKey = toDayKey(new Date(time));
        const day = result.daily[dayKey] || (result.daily[dayKey] = { seconds: 0, tasks: 0 });
        day.seconds += seconds;
        day.tasks++;
        for (const key of ["today", "week", "month"]) {
          if (time >= ranges[key]) {
            result[key].seconds += seconds;
            result[key].tasks++;
          }
        }
      }
      return result;
    }
    function renderWorkStats(stats) {
      const map = {
        today: { id: "work-time-today", sub: "worked today" },
        week: { id: "work-time-week", sub: "worked this week" },
        month: { id: "work-time-month", sub: "worked this month" },
        all: { id: "work-time-all", sub: "all tasks" }
      };
      for (const [key, cfg] of Object.entries(map)) {
        const valueEl = document.getElementById(cfg.id);
        if (!valueEl) continue;
        const { seconds, tasks } = stats[key];
        valueEl.textContent = formatWorkTime(seconds);
        valueEl.title = `${Math.round(seconds).toLocaleString("vi-VN")} seconds`;
        const moneyEl = document.getElementById(`work-money-${key}`);
        if (moneyEl) {
          const money = seconds / 3600 * WORK_MONEY_PER_HOUR;
          moneyEl.textContent = `${Math.round(money).toLocaleString("vi-VN")} \u0111`;
        }
        const subEl = valueEl.closest(".work-overview-card")?.querySelector(".work-overview-card-sub");
        if (subEl) subEl.textContent = `${cfg.sub} \xB7 ${tasks} tasks`;
      }
      renderDailyChart(stats.daily);
    }
    const WORK_CHART_DAYS = 30;
    let lastDailyData = null;
    function toDayKey(date) {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    function formatChartDate(date) {
      return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
    }
    function formatMoney(value) {
      return `${Math.round(value).toLocaleString("vi-VN")} \u0111`;
    }
    function formatMoneyShort(value) {
      if (value >= 1e6) return `${+(value / 1e6).toFixed(1)}tr`;
      if (value >= 1e3) return `${Math.round(value / 1e3)}k`;
      return `${Math.round(value)}`;
    }
    function niceMax(value) {
      if (!value || value <= 0) return 1e5;
      const p = 10 ** Math.floor(Math.log10(value));
      return Math.ceil(value / p * 2) / 2 * p;
    }
    function buildDailySeries(daily = {}) {
      const today = /* @__PURE__ */ new Date();
      today.setHours(0, 0, 0, 0);
      const series = [];
      for (let i = WORK_CHART_DAYS - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const item = daily[toDayKey(date)] || { seconds: 0, tasks: 0 };
        series.push({
          date,
          seconds: item.seconds,
          tasks: item.tasks,
          money: item.seconds / 3600 * WORK_MONEY_PER_HOUR
        });
      }
      return series;
    }
    function renderDailyChart(daily) {
      lastDailyData = daily || {};
      const wrap = popup.querySelector("#work-chart-wrap");
      const svg = popup.querySelector("#work-chart-svg");
      const tip = popup.querySelector("#work-chart-tooltip");
      if (!wrap || !svg) return;
      const series = buildDailySeries(lastDailyData);
      const maxIndex = series.reduce(
        (best, item, i) => item.money > series[best].money ? i : best,
        0
      );
      const maxItem = series[maxIndex];
      const total = series.reduce((sum, item) => sum + item.money, 0);
      const workedDays = series.filter((item) => item.money > 0).length;
      const avg = workedDays ? total / workedDays : 0;
      const setText = (id, text) => {
        const el = popup.querySelector(`#${id}`);
        if (el) el.textContent = text;
      };
      setText("work-chart-max", maxItem.money > 0 ? `${formatMoney(maxItem.money)} \xB7 ${formatChartDate(maxItem.date)}` : "--");
      setText("work-chart-avg", workedDays ? formatMoney(avg) : "--");
      setText("work-chart-total", formatMoney(total));
      const W = wrap.clientWidth || 800;
      const H = wrap.clientHeight || 240;
      const pad = { top: 22, right: 16, bottom: 26, left: 46 };
      const cw = W - pad.left - pad.right;
      const ch = H - pad.top - pad.bottom;
      const yMax = niceMax(maxItem.money);
      const n = series.length;
      const x = (i) => pad.left + (n === 1 ? cw / 2 : i * cw / (n - 1));
      const y = (v) => pad.top + ch - v / yMax * ch;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      let html = `
            <defs>
                <linearGradient id="work-chart-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#6274ff" stop-opacity="0.35"></stop>
                    <stop offset="100%" stop-color="#6274ff" stop-opacity="0"></stop>
                </linearGradient>
            </defs>
        `;
      for (let g = 0; g <= 4; g++) {
        const value = yMax / 4 * g;
        const gy = y(value);
        html += `
                <line x1="${pad.left}" x2="${W - pad.right}" y1="${gy}" y2="${gy}"
                    stroke="#1c263e" stroke-width="1"></line>
                <text x="${pad.left - 8}" y="${gy + 3}" text-anchor="end"
                    font-size="10" fill="#53617d">${formatMoneyShort(value)}</text>
            `;
      }
      series.forEach((item, i) => {
        if (i % 5 !== 0 && i !== n - 1) return;
        html += `
                <text x="${x(i)}" y="${H - 6}" text-anchor="middle"
                    font-size="10" fill="#53617d">${formatChartDate(item.date)}</text>
            `;
      });
      const linePath = series.map((item, i) => `${i ? "L" : "M"}${x(i)},${y(item.money)}`).join(" ");
      const areaPath = `${linePath} L${x(n - 1)},${pad.top + ch} L${x(0)},${pad.top + ch} Z`;
      html += `
            <path d="${areaPath}" fill="url(#work-chart-grad)"></path>
            <path d="${linePath}" fill="none" stroke="#6274ff" stroke-width="2"
                stroke-linejoin="round" stroke-linecap="round"></path>
        `;
      if (maxItem.money > 0) {
        const my = y(maxItem.money);
        html += `
                <line x1="${pad.left}" x2="${W - pad.right}" y1="${my}" y2="${my}"
                    stroke="#00bf81" stroke-width="1" stroke-dasharray="4 4"
                    opacity="0.6"></line>
                <text x="${W - pad.right}" y="${my - 6}" text-anchor="end"
                    font-size="10" font-weight="600" fill="#00bf81">
                    Max ${formatMoneyShort(maxItem.money)}
                </text>
            `;
      }
      series.forEach((item, i) => {
        if (item.money <= 0) return;
        const isMax = i === maxIndex;
        html += `
                <circle cx="${x(i)}" cy="${y(item.money)}" r="${isMax ? 5 : 3}"
                    fill="${isMax ? "#00bf81" : "#6274ff"}"
                    stroke="#060a18" stroke-width="2"></circle>
            `;
      });
      html += `
            <line id="work-chart-hover" x1="0" x2="0" y1="${pad.top}" y2="${pad.top + ch}"
                stroke="#8292b4" stroke-width="1" stroke-dasharray="3 3"
                opacity="0"></line>
        `;
      const colW = n === 1 ? cw : cw / (n - 1);
      series.forEach((_, i) => {
        html += `
                <rect data-i="${i}" x="${x(i) - colW / 2}" y="${pad.top}"
                    width="${colW}" height="${ch}" fill="transparent"></rect>
            `;
      });
      svg.innerHTML = html;
      const hoverLine = svg.querySelector("#work-chart-hover");
      svg.onmousemove = (event) => {
        const rect = event.target.closest?.("[data-i]");
        if (!rect || !tip) return;
        const i = Number(rect.dataset.i);
        const item = series[i];
        const px = x(i);
        hoverLine.setAttribute("x1", px);
        hoverLine.setAttribute("x2", px);
        hoverLine.setAttribute("opacity", "1");
        tip.innerHTML = `
                ${formatChartDate(item.date)}
                <b>${formatMoney(item.money)}</b>
                ${formatWorkTime(item.seconds)} \xB7 ${item.tasks} tasks
            `;
        tip.style.left = `${Math.min(Math.max(px, 70), W - 70)}px`;
        tip.style.top = `${y(item.money)}px`;
        tip.classList.add("show");
      };
      svg.onmouseleave = () => {
        hoverLine?.setAttribute("opacity", "0");
        tip?.classList.remove("show");
      };
    }
    const workChartWrapEl = popup.querySelector("#work-chart-wrap");
    let workChartResizeObserver = null;
    if (workChartWrapEl && "ResizeObserver" in window) {
      workChartResizeObserver = new ResizeObserver(() => {
        if (lastDailyData) renderDailyChart(lastDailyData);
      });
      workChartResizeObserver.observe(workChartWrapEl);
    }
    async function updatePeriodStats(options = {}) {
      const { force = false, refreshList = false } = typeof options === "boolean" ? { force: options } : options;
      if (workStatsLoading) return;
      workStatsLoading = true;
      workStopped = false;
      workStopReason = "";
      workCooldownUntil = 0;
      const cache = force ? createEmptyWorkCache() : loadWorkCache();
      updateActionButtons(cache.pending.length);
      try {
        if (Object.keys(cache.tasks).length) {
          renderWorkStats(aggregateWorkStats(cache));
        }
        const token = findWorkOverviewToken();
        if (!token) {
          setSyncStatus("Kh\xF4ng t\xECm th\u1EA5y token", true);
          return null;
        }
        const listFresh = !force && !refreshList && cache.listFetchedAt && Date.now() - cache.listFetchedAt < WORK_LIST_TTL_MS;
        if (!listFresh) {
          const tasks = await fetchAllTasks(token);
          const liveIds = new Set(tasks.map((t) => t.id));
          for (const id of Object.keys(cache.tasks)) {
            if (!liveIds.has(id)) delete cache.tasks[id];
          }
          cache.pending = tasks.filter((task) => {
            const c = cache.tasks[task.id];
            return !c || c.status !== task.status || !c.submissionId;
          });
          cache.listFetchedAt = Date.now();
          saveWorkCache(cache);
        }
        const totalPending = cache.pending.length;
        const batch = cache.pending.slice(0, WORK_BATCH_LIMIT);
        const doneIds = /* @__PURE__ */ new Set();
        let failedCount = 0;
        console.log(
          `[WorkOverview] C\xF2n ${totalPending} task, l\u01B0\u1EE3t n\xE0y t\u1EA3i ${batch.length}`
        );
        if (batch.length) {
          setSyncStatus(`\u0110ang t\u1EA3i 0/${batch.length} \xB7 c\xF2n ${totalPending}`);
        }
        await runWithLimit(batch, WORK_CONCURRENCY, async (task) => {
          try {
            cache.tasks[task.id] = await fetchTaskDuration(task, token);
            doneIds.add(task.id);
          } catch (err) {
            if (err.stopped) return;
            if (err.status === 429) {
              workStopped = true;
              workStopReason = "rate";
              return;
            }
            console.warn("[WorkOverview] L\u1ED7i task", task.id, err);
            failedCount++;
            return;
          }
          setSyncStatus(
            `\u0110ang t\u1EA3i ${doneIds.size}/${batch.length} \xB7 c\xF2n ${totalPending - doneIds.size}`
          );
          if (doneIds.size % 10 === 0) {
            cache.pending = cache.pending.filter((t) => !doneIds.has(t.id));
            saveWorkCache(cache);
            renderWorkStats(aggregateWorkStats(cache));
          }
        });
        cache.pending = cache.pending.filter((t) => !doneIds.has(t.id));
        saveWorkCache(cache);
        const stats = aggregateWorkStats(cache);
        renderWorkStats(stats);
        const remaining = cache.pending.length;
        if (workStopReason === "rate") {
          setSyncStatus(`B\u1ECB gi\u1EDBi h\u1EA1n request \xB7 c\xF2n ${remaining} task`, true);
        } else if (workStopReason === "user") {
          setSyncStatus(`\u0110\xE3 d\u1EEBng \xB7 c\xF2n ${remaining} task`, true);
        } else if (failedCount > 0) {
          setSyncStatus(`Kh\xF4ng t\u1EA3i \u0111\u01B0\u1EE3c ${failedCount} task \xB7 c\xF2n ${remaining} task`, true);
        } else if (remaining > 0) {
          setSyncStatus(`C\xF2n ${remaining} task ch\u01B0a t\u1EA3i`);
        } else {
          setSyncStatus(
            `C\u1EADp nh\u1EADt l\xFAc ${(/* @__PURE__ */ new Date()).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit"
            })}`
          );
        }
        console.log("[WorkOverview] Period stats:", {
          today: formatWorkTime(stats.today.seconds),
          week: formatWorkTime(stats.week.seconds),
          month: formatWorkTime(stats.month.seconds),
          remaining,
          raw: stats
        });
        return stats;
      } catch (err) {
        if (!err.stopped) {
          console.error("[WorkOverview] L\u1ED7i t\xEDnh today/week/month:", err);
        }
        saveWorkCache(cache);
        if (Object.keys(cache.tasks).length) {
          renderWorkStats(aggregateWorkStats(cache));
        }
        setSyncStatus(
          err.stopped ? "\u0110\xE3 d\u1EEBng" : err.status === 429 ? "Too many requests \xB7 th\u1EED l\u1EA1i sau" : "L\u1ED7i t\u1EA3i danh s\xE1ch task",
          true
        );
        return null;
      } finally {
        workStatsLoading = false;
        updateActionButtons(cache.pending.length);
      }
    }
    function setTime(data = {}) {
      const map = {
        today: "#work-time-today",
        week: "#work-time-week",
        month: "#work-time-month",
        current: "#work-time-current",
        all: "#work-time-all"
      };
      Object.entries(map).forEach(([key, selector]) => {
        if (data[key] === void 0 || data[key] === null) return;
        const element = popup.querySelector(selector);
        if (element) element.textContent = String(data[key]);
      });
    }
    window.WorkOverview = {
      open: openPopup,
      close: closePopup,
      toggle: togglePopup,
      setTime,
      refresh: manualRefresh,
      refreshAll,
      refreshCurrent: updateAllTime,
      // Tải tiếp phần còn thiếu
      continueLoading: () => updatePeriodStats(),
      // Lấy lại task list (bỏ qua cache 10 phút)
      refreshPeriods: () => updatePeriodStats({ refreshList: true }),
      // Bỏ cache, tải lại toàn bộ
      rebuildPeriods: () => updatePeriodStats({ force: true }),
      stop: stopLoading,
      clearCache: clearWorkCache,
      popup,
      overlay,
      button,
      observer,
      // Dọn dẹp khi chạy lại script
      _cleanup: () => {
        observer.disconnect();
        workChartResizeObserver?.disconnect();
        document.removeEventListener("keydown", onKeyDown);
        if (waitForSidebar) clearInterval(waitForSidebar);
        document.body.style.overflow = oldBodyOverflow;
      }
    };
    console.log(
      "%c[WorkOverview] Loaded successfully",
      "color:#00bf81;font-weight:bold;"
    );
  }
  var init_work_overview_charts = __esm({
    "modules/work-overview-charts.js"() {
      init_tbrain_auth_api();
    }
  });

  // modules/task-rework-notifications.js
  var task_rework_notifications_exports = {};
  __export(task_rework_notifications_exports, {
    startTaskReworkNotifications: () => startTaskReworkNotifications
  });
  async function fetchReworkTasks(token) {
    const tasks = [];
    for (let page = 1; page <= REPORT_MAX_PAGES; page++) {
      const body = await reportGetJson(`${API_BASE}/api/v1/tasks?page=${page}&pageSize=${REPORT_TASKS_PAGE_SIZE}&projectId=${encodeURIComponent(PROJECT_ID)}`, token);
      if (!Array.isArray(body?.data)) throw new Error("Invalid task list");
      tasks.push(...body.data);
      const total = body.pagination?.total == null ? null : Number(body.pagination.total);
      if (Number.isFinite(total) && tasks.length >= total) return tasks;
      if (body.data.length < REPORT_TASKS_PAGE_SIZE) {
        if (Number.isFinite(total) && tasks.length < total) throw new Error("Incomplete task list");
        return tasks;
      }
      if (page < REPORT_MAX_PAGES) await reportSleep(120);
    }
    throw new Error("Task list exceeds page limit");
  }
  async function notifyReworkTasks(tasks) {
    if (!tasks.length) return;
    const detectedAt = /* @__PURE__ */ new Date();
    beep();
    const notifications = tasks.map((task) => ({
      task,
      title: "Task c\u1EA7n Rework",
      body: `${task.title || task.id}
ID: ${task.id}
Ph\xE1t hi\u1EC7n: ${detectedAt.toLocaleString("vi-VN")}`,
      tag: `tbrain-rework-${task.id}`
    }));
    notifications.forEach(({ title, body }) => showInPageNotification(title, body, "rework"));
    if (!await ensurePermission()) {
      log.info("[NOTIFICATION PERMISSION DENIED]", tasks);
      return;
    }
    for (const item of notifications) {
      try {
        const notification = new Notification(item.title, {
          body: item.body,
          tag: item.tag,
          renotify: true
        });
        notification.onclick = (event) => {
          event.preventDefault();
          window.open(CLICK_URL, "_blank");
          try {
            window.focus();
          } catch (_) {
          }
          notification.close();
        };
      } catch (error) {
        console.warn("[TBRAIN REWORK] Kh\xF4ng th\u1EC3 hi\u1EC3n th\u1ECB th\xF4ng b\xE1o:", error.message);
      }
    }
  }
  async function checkReworkTasks() {
    try {
      if (!document.body) return;
      const candidate = findToken() || findToken(true);
      if (!candidate) return;
      const accountId = candidate.payload?.sub || candidate.payload?.userId || candidate.payload?.user_id;
      const account = accountId ? `${PROJECT_ID}:${accountId}` : candidate.token;
      if (reworkAccount !== account) {
        reworkAccount = account;
        reworkPrevious = null;
      }
      const storageKey = accountId ? REWORK_STORAGE_PREFIX + account : null;
      if (storageKey && reworkPrevious === null) {
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey));
          if (Array.isArray(saved)) reworkPrevious = new Set(saved);
        } catch (_) {
        }
      }
      const tasks = await fetchReworkTasks(candidate.token);
      const current = /* @__PURE__ */ new Map();
      for (const task of tasks) {
        const id = getTaskId(task);
        if (id && reportKindOf(task.status) === "rework") current.set(id, { id, title: task.title || "" });
      }
      const fresh = [...current.values()].filter((task) => !reworkPrevious || !reworkPrevious.has(task.id));
      reworkPrevious = new Set(current.keys());
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify([...reworkPrevious]));
        } catch (_) {
        }
      }
      void notifyReworkTasks(fresh).catch((error) => console.warn("[TBRAIN REWORK] Kh\xF4ng th\u1EC3 th\xF4ng b\xE1o:", error.message));
    } catch (error) {
      console.warn("[TBRAIN REWORK] Kh\xF4ng th\u1EC3 ki\u1EC3m tra task:", error.message);
    }
  }
  async function scheduleReworkCheck() {
    try {
      await checkReworkTasks();
    } finally {
      setTimeout(scheduleReworkCheck, REWORK_POLL_INTERVAL);
    }
  }
  function startTaskReworkNotifications() {
    void scheduleReworkCheck();
  }
  var REWORK_POLL_INTERVAL, REWORK_STORAGE_PREFIX, reworkAccount, reworkPrevious;
  var init_task_rework_notifications = __esm({
    "modules/task-rework-notifications.js"() {
      init_tbrain_auth_api();
      init_earnings_report_details();
      REWORK_POLL_INTERVAL = 3 * 60 * 1e3;
      REWORK_STORAGE_PREFIX = "tb_rework_state_v1:";
      reworkAccount = null;
      reworkPrevious = null;
    }
  });

  // modules/toolbar-keyboard-shortcuts.js
  var toolbar_keyboard_shortcuts_exports = {};
  __export(toolbar_keyboard_shortcuts_exports, {
    startToolbarKeyboardShortcuts: () => startToolbarKeyboardShortcuts
  });
  function startToolbarKeyboardShortcuts(features, aiAutofill, copyPasteL3, earningsReport) {
    const { runLoopAllEpisodes: runLoopAllEpisodes2 } = aiAutofill || {};
    const {
      runFillSingleL3: runFillSingleL32,
      runLoopFillL3: runLoopFillL32,
      runPasteSegment: runPasteSegment2,
      runPasteAllSegments: runPasteAllSegments2,
      runCopySegment: runCopySegment2,
      syncEpisodeFlagShortcuts: syncEpisodeFlagShortcuts2
    } = copyPasteL3 || {};
    const { updateMyEarnings: updateMyEarnings2 } = earningsReport || {};
    function injectUIControls() {
      if (features.copyPasteL3) syncEpisodeFlagShortcuts2();
      if (!document.getElementById("tb-master-ui-style")) {
        const style = document.createElement("style");
        style.id = "tb-master-ui-style";
        style.textContent = `
                #tb-helper-toolbar, #tb-fetch-control-wrapper {
                    display: flex; align-items: center; gap: 4px; margin-right: 6px; flex-shrink: 0;
                    padding: 3px 4px; border: 1px solid rgba(148,163,184,.25); border-radius: 8px;
                    background: rgba(15,23,42,.55);
                }
                #tb-helper-toolbar[hidden] { display: none !important; }
                #tb-fetch-control-wrapper { position: relative; }
                #tb-helper-toolbar .tb-action-btn,
                #tb-fetch-control-wrapper button {
                    display: inline-flex; align-items: center; justify-content: center;
                    height: 24px !important; padding: 0 7px !important; border-radius: 6px !important;
                    border: 1px solid rgba(255,255,255,.14) !important; color: #fff !important;
                    font-size: 11px !important; font-weight: 600 !important; line-height: 1;
                    white-space: nowrap; flex-shrink: 0; cursor: pointer; transition: filter .15s ease;
                }
                #tb-helper-toolbar .tb-action-btn:hover,
                #tb-fetch-control-wrapper button:hover { filter: brightness(1.15); }
                #tb-helper-toolbar .tb-action-btn:active,
                #tb-fetch-control-wrapper button:active { filter: brightness(.95); }
                #tb-l3-custom-input, #tb-fill-field {
                    height: 24px; width: 92px; padding: 0 6px; border-radius: 6px; font-size: 11px;
                    background-color: #ffffff !important; color: #000000 !important; border: 1px solid #cbd5e1 !important;
                }
                #tb-fill-field { width: 110px; }
                #tb-inject-copy      { background-color: #6366f1; }
                #tb-inject-paste     { background-color: #2563eb; }
                #tb-inject-paste-all { background-color: #0f766e; }
                #tb-helper-toolbar .tb-sep { width: 1px; height: 16px; background: rgba(148,163,184,.35); margin: 0 1px; }

                #tb-fetch-control-wrapper .tb-fetch-toggle[data-active="true"]  { background: #16a34a; }
                #tb-fetch-control-wrapper .tb-fetch-toggle[data-active="false"] { background: #dc2626; }
                #tb-fetch-control-wrapper .tb-cfg-btn { background: #475569; padding: 0 6px !important; }
                #tb-fetch-control-wrapper .tb-cfg-btn[aria-expanded="true"] { background: #2563eb; }
                #tb-fetch-control-wrapper .tb-cfg-pop {
                    display: none; position: absolute; top: 32px; right: 0; z-index: 9999; width: 300px;
                    max-height: calc(100vh - 48px); overflow-y: auto; box-sizing: border-box;
                    padding: 10px; border: 1px solid #334155; border-radius: 10px; background: #0f172a;
                    box-shadow: 0 12px 28px rgba(0,0,0,.45); color: #e2e8f0; font-size: 11px;
                }
                #tb-fetch-control-wrapper .tb-cfg-pop.is-open { display: block; }
                #tb-fetch-control-wrapper .tb-cfg-title { font-size: 12px; font-weight: 700; color: #f8fafc; margin-bottom: 8px; }
                #tb-fetch-control-wrapper .tb-cfg-row {
                    display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;
                }
                #tb-fetch-control-wrapper .tb-cfg-row > span:first-child { color: #94a3b8; }
                #tb-fetch-control-wrapper .tb-cfg-pop .tb-fetch-setting { width: 72px; }
                #tb-fetch-control-wrapper .tb-cfg-divider { height: 1px; background: #334155; margin: 8px 0; }
                #tb-fetch-control-wrapper .tb-cfg-key {
                    width: 100%; height: 26px; margin: 4px 0 6px; padding: 0 6px; box-sizing: border-box;
                    border: 1px solid rgba(148,163,184,.35); border-radius: 6px; background: #020617; color: #f8fafc;
                    font-size: 11px; outline: none;
                }
                #tb-fetch-control-wrapper .tb-cfg-key:focus { border-color: #60a5fa; }
                #tb-fetch-control-wrapper .tb-cfg-actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
                #tb-fetch-control-wrapper .tb-cfg-saved { color: #34d399; font-size: 10px; margin-right: auto; }
                #tb-fetch-control-wrapper .tb-cfg-saved.is-error { color: #f87171; }
                #tb-fetch-control-wrapper .tb-cfg-save { background: #10b981; }
                #tb-fetch-control-wrapper .tb-excluded-hint { color: #64748b; font-size: 10px; margin: -3px 0 7px; line-height: 1.4; }
                #tb-fetch-control-wrapper .tb-excluded-list { display: flex; flex-direction: column; gap: 5px; max-height: 156px; overflow-y: auto; }
                #tb-fetch-control-wrapper .tb-excluded-row { display: flex; align-items: center; gap: 5px; }
                #tb-fetch-control-wrapper .tb-excluded-input {
                    flex: 1; min-width: 0; height: 25px; padding: 0 7px; box-sizing: border-box;
                    border: 1px solid rgba(148,163,184,.35); border-radius: 6px; background: #020617; color: #f8fafc;
                    font-size: 11px; outline: none;
                }
                #tb-fetch-control-wrapper .tb-excluded-input:focus { border-color: #60a5fa; }
                #tb-fetch-control-wrapper .tb-excluded-remove { width: 25px; padding: 0 !important; background: #334155; color: #fca5a5 !important; }
                #tb-fetch-control-wrapper .tb-excluded-add { width: 100%; margin-top: 6px; background: transparent; border: 1px dashed #475569 !important; color: #93c5fd !important; }
                #tb-fetch-control-wrapper .tb-excluded-save { background: #2563eb; }
                #tb-earnings-card {
                    display: flex; align-items: center; height: 24px; padding: 0 7px;
                    border: 1px solid rgba(52,211,153,.4); border-radius: 6px; background: rgba(6,78,59,.55);
                }
                #tb-earnings-label { display: none; }
                #tb-earnings-display { color: #ecfdf5; font-size: 11px; font-weight: 800; white-space: nowrap; }
                #tb-fetch-control-wrapper .tb-fetch-setting {
                    width: 48px; height: 24px; padding: 0 3px; border: 1px solid rgba(148,163,184,.35);
                    border-radius: 6px; background: rgba(15,23,42,.75); color: #e2e8f0; text-align: center;
                    font-size: 10px; font-weight: 600; outline: none;
                }
                #tb-fetch-control-wrapper .tb-fetch-setting:focus { border-color: #60a5fa; }
                #tb-fetch-control-wrapper .tb-fetch-setting:disabled { opacity: .35; cursor: not-allowed; }
                #tb-fetch-control-wrapper .tb-burst-group {
                    display: inline-flex; align-items: center; gap: 2px; padding-left: 4px; margin-left: 1px;
                    border-left: 1px solid rgba(148,163,184,.25); color: #64748b; font-size: 10px; font-weight: 700;
                }
                #tb-fetch-control-wrapper .tb-burst-group .tb-fetch-setting { width: 40px; }
                #tb-fetch-control-wrapper .tb-burst-group .tb-burst-count { width: 64px; }
                #tb-fetch-control-wrapper .tb-cfg-pop .tb-burst-group { gap: 4px; padding-left: 0; margin-left: 0; border-left: 0; color: #94a3b8; }

                #tb-fetch-control-wrapper .tb-sch-btn { background: #475569; padding: 0 6px !important; font-variant-numeric: tabular-nums; }
                #tb-fetch-control-wrapper .tb-sch-btn[data-enabled="true"] { background: #6d28d9; }
                #tb-fetch-control-wrapper .tb-sch-btn[data-live="true"] { background: #0f766e; }
                #tb-fetch-control-wrapper .tb-sch-pop {
                    display: none; position: absolute; top: 32px; right: 0; z-index: 9999; width: 236px;
                    padding: 10px; border: 1px solid #334155; border-radius: 10px; background: #0f172a;
                    box-shadow: 0 12px 28px rgba(0,0,0,.45); color: #e2e8f0; font-size: 11px;
                }
                #tb-fetch-control-wrapper .tb-sch-pop.is-open { display: block; }
                #tb-fetch-control-wrapper .tb-sch-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
                #tb-fetch-control-wrapper .tb-sch-title { font-size: 12px; font-weight: 700; color: #f8fafc; }
                #tb-fetch-control-wrapper .tb-sch-switch { position: relative; width: 30px; height: 16px; cursor: pointer; }
                #tb-fetch-control-wrapper .tb-sch-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
                #tb-fetch-control-wrapper .tb-sch-slider {
                    position: absolute; inset: 0; border-radius: 999px; background: #334155; transition: background .15s;
                }
                #tb-fetch-control-wrapper .tb-sch-slider::after {
                    content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px;
                    border-radius: 50%; background: #fff; transition: transform .15s;
                }
                #tb-fetch-control-wrapper .tb-sch-switch input:checked + .tb-sch-slider { background: #7c3aed; }
                #tb-fetch-control-wrapper .tb-sch-switch input:checked + .tb-sch-slider::after { transform: translateX(14px); }
                #tb-fetch-control-wrapper .tb-sch-list { display: flex; flex-direction: column; gap: 5px; max-height: 168px; overflow-y: auto; }
                #tb-fetch-control-wrapper .tb-sch-empty { padding: 8px; text-align: center; color: #64748b; border: 1px dashed #334155; border-radius: 6px; }
                #tb-fetch-control-wrapper .tb-sch-item { display: flex; align-items: center; gap: 4px; }
                #tb-fetch-control-wrapper .tb-sch-time {
                    flex: 1; display: flex; align-items: center; justify-content: center; height: 24px; padding: 0 2px;
                    border: 1px solid #334155; border-radius: 6px; background: #020617;
                }
                #tb-fetch-control-wrapper .tb-sch-time:focus-within { border-color: #7c3aed; }
                #tb-fetch-control-wrapper .tb-sch-sel {
                    appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: #f8fafc;
                    font-size: 11px; font-variant-numeric: tabular-nums; text-align: center; padding: 0 2px;
                    cursor: pointer; outline: none; color-scheme: dark;
                }
                #tb-fetch-control-wrapper .tb-sch-sel option { background: #0f172a; color: #f8fafc; }
                #tb-fetch-control-wrapper .tb-sch-colon { color: #64748b; font-weight: 700; }
                #tb-fetch-control-wrapper .tb-sch-dash { color: #64748b; }
                #tb-fetch-control-wrapper .tb-sch-del {
                    width: 22px; padding: 0 !important; background: transparent; border-color: transparent !important; color: #94a3b8 !important; font-size: 14px !important;
                }
                #tb-fetch-control-wrapper .tb-sch-del:hover { color: #f87171 !important; }
                #tb-fetch-control-wrapper .tb-sch-add {
                    width: 100%; margin-top: 6px; background: transparent; border: 1px dashed #475569 !important; color: #a78bfa !important;
                }
                #tb-fetch-control-wrapper .tb-sch-hint { color: #64748b; font-size: 10px; margin: 8px 0; line-height: 1.4; }
                #tb-fetch-control-wrapper .tb-sch-hint.is-error { color: #f87171; }
                #tb-fetch-control-wrapper .tb-sch-actions { display: flex; justify-content: flex-end; gap: 6px; }
                #tb-fetch-control-wrapper .tb-sch-save  { background: #7c3aed; }
                #tb-fetch-control-wrapper .tb-sch-close { background: #334155; }
            `;
        document.head.appendChild(style);
      }
      const headerRightContainer = document.querySelector("header div.ml-auto");
      if ((features.aiAutofill || features.copyPasteL3) && headerRightContainer && !document.getElementById("tb-helper-toolbar")) {
        const makeBtn = (id, label, title, onClick, extraClass = "", bg = "") => {
          const b = document.createElement("button");
          b.id = id;
          b.type = "button";
          b.className = `tb-action-btn ${extraClass}`.trim();
          b.title = title;
          b.textContent = label;
          if (bg) b.style.backgroundColor = bg;
          b.addEventListener("click", onClick);
          return b;
        };
        const sep = () => {
          const s = document.createElement("span");
          s.className = "tb-sep";
          return s;
        };
        const helperToolbar = document.createElement("div");
        helperToolbar.id = "tb-helper-toolbar";
        if (features.copyPasteL3) {
          const fieldSelect = document.createElement("select");
          fieldSelect.id = "tb-fill-field";
          fieldSelect.setAttribute("aria-label", "Tr\u01B0\u1EDDng c\u1EA7n \u0111i\u1EC1n");
          [
            ["l3", "L3"],
            ["description", "Description"],
            ["activity", "Activity / ID"],
            ["skillGroup", "Skill Group"],
            ["difficulty", "Difficulty"],
            ["collectionSetting", "Setting"],
            ["faces_or_pii", "Faces or PII"],
            ["locomotion", "Moving between places"],
            ["vehicles", "Vehicles / traffic"],
            ["bystanders", "Other people"],
            ["hands_out_of_frame", "Hands out of frame"]
          ].forEach(([value, label]) => fieldSelect.add(new Option(label, value)));
          const l3Input = document.createElement("input");
          l3Input.id = "tb-l3-custom-input";
          l3Input.type = "text";
          l3Input.placeholder = "L3...";
          l3Input.setAttribute("aria-label", "Gi\xE1 tr\u1ECB c\u1EA7n \u0111i\u1EC1n");
          fieldSelect.addEventListener("change", () => {
            l3Input.placeholder = `${fieldSelect.selectedOptions[0].textContent}...`;
          });
          helperToolbar.append(
            fieldSelect,
            l3Input,
            makeBtn("tb-inject-single-l3", "\u0110i\u1EC1n", "\u0110i\u1EC1n tr\u01B0\u1EDDng \u0111\xE3 ch\u1ECDn cho episode hi\u1EC7n t\u1EA1i", runFillSingleL32, "", "#10b981"),
            makeBtn("tb-inject-l3-loop", "\u0110i\u1EC1n All", "\u0110i\u1EC1n tr\u01B0\u1EDDng \u0111\xE3 ch\u1ECDn cho t\u1EA5t c\u1EA3 episode (#)", runLoopFillL32, "tb-inject-fill-l3-loop-btn", "#059669"),
            sep()
          );
        }
        if (features.aiAutofill) {
          helperToolbar.append(makeBtn("tb-inject-loop", "Fill All", "AI Fill t\u1EA5t c\u1EA3 episode (@)", runLoopAllEpisodes2, "tb-inject-loop-btn", "#4338ca"), sep());
        }
        if (features.copyPasteL3) {
          helperToolbar.append(
            makeBtn("tb-inject-paste", "Paste", "Paste v\xE0o episode hi\u1EC7n t\u1EA1i ($)", runPasteSegment2),
            makeBtn("tb-inject-paste-all", "Paste All", "Paste v\xE0o t\u1EA5t c\u1EA3 episode", runPasteAllSegments2),
            makeBtn("tb-inject-copy", "Copy", "Copy d\u1EEF li\u1EC7u episode hi\u1EC7n t\u1EA1i", runCopySegment2)
          );
        }
        headerRightContainer.insertBefore(helperToolbar, headerRightContainer.firstChild);
      }
      const themeToggleBtn = document.querySelector('[data-testid="theme-toggle"]');
      if (themeToggleBtn && !document.getElementById("tb-fetch-control-wrapper")) {
        let updateToggleButton = function() {
          toggleBtn.textContent = isActive ? "\u25CF Fetch ON" : "\u25CF Fetch OFF";
          toggleBtn.dataset.active = String(isActive);
        };
        const STORAGE_KEYS = {
          active: "tb_fetch_active_state",
          poll: "tb_poll_interval_val",
          pollMin: POLL_MIN_STORAGE_KEY,
          duration: "tb_min_duration_val",
          token: "tb_gemini_api_key_custom"
        };
        let isActive = isFetchTaskEnabled();
        let currentPoll = fetchSettings.POLL_INTERVAL;
        let currentDuration = localStorage.getItem(STORAGE_KEYS.duration) !== null ? parseInt(localStorage.getItem(STORAGE_KEYS.duration), 10) : fetchSettings.MIN_DURATION_SECONDS;
        fetchSettings.POLL_INTERVAL = currentPoll;
        fetchSettings.MIN_DURATION_SECONDS = currentDuration;
        const wrapper = document.createElement("div");
        wrapper.id = "tb-fetch-control-wrapper";
        wrapper.className = "";
        const earningsCard = document.createElement("div");
        earningsCard.id = "tb-earnings-card";
        earningsCard.title = "Total earnings (\u0111\xE3 g\u1ED3m bonus)";
        const earningsLabel = document.createElement("span");
        earningsLabel.id = "tb-earnings-label";
        earningsLabel.textContent = "TOTAL EARNINGS";
        const earningsDisplay = document.createElement("span");
        earningsDisplay.id = "tb-earnings-display";
        earningsDisplay.textContent = "\u{1F4B0} 0 \u0111";
        earningsCard.appendChild(earningsLabel);
        earningsCard.appendChild(earningsDisplay);
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "tb-fetch-toggle";
        toggleBtn.title = "B\u1EADt/t\u1EAFt t\u1EF1 \u0111\u1ED9ng Fetch Task";
        updateToggleButton();
        toggleBtn.onclick = () => setFetchActive(!isFetchTaskEnabled(), "b\u1EA5m tay");
        const pollInput = document.createElement("input");
        pollInput.id = "tb-poll-interval-input";
        pollInput.type = "number";
        pollInput.min = String(Math.max(500, Math.ceil(fetchSettings.POLL_MIN_SECONDS * 1e3)));
        pollInput.step = "1";
        pollInput.value = currentPoll;
        pollInput.className = "tb-fetch-setting";
        pollInput.title = "Random max interval (ms)";
        pollInput.setAttribute("aria-label", pollInput.title);
        pollInput.onchange = (e) => {
          const val = Number(e.target.value);
          if (Number.isInteger(val) && val >= 500) {
            fetchSettings.POLL_INTERVAL = Math.max(val, Math.ceil(fetchSettings.POLL_MIN_SECONDS * 1e3));
            e.target.value = fetchSettings.POLL_INTERVAL;
            localStorage.setItem(STORAGE_KEYS.poll, fetchSettings.POLL_INTERVAL);
            fetchLog(`C\xE0i \u0111\u1EB7t random: ${fetchSettings.POLL_MIN_SECONDS}s - ${fetchSettings.POLL_INTERVAL / 1e3}s (\xE1p d\u1EE5ng cho l\u1EA7n l\xEAn l\u1ECBch ti\u1EBFp theo)`);
          } else {
            e.target.value = fetchSettings.POLL_INTERVAL;
          }
        };
        const pollMinInput = document.createElement("input");
        pollMinInput.id = "tb-poll-min-input";
        pollMinInput.type = "number";
        const toPollMinMs = () => Math.round(fetchSettings.POLL_MIN_SECONDS * 1e3);
        pollMinInput.min = "100";
        pollMinInput.step = "1";
        pollMinInput.value = toPollMinMs();
        pollMinInput.className = "tb-fetch-setting";
        pollMinInput.title = "Random min (ms)";
        pollMinInput.setAttribute("aria-label", pollMinInput.title);
        pollMinInput.onchange = (e) => {
          const ms = Number(e.target.value);
          if (Number.isFinite(ms) && ms >= 100) {
            const val = ms / 1e3;
            if (val === fetchSettings.POLL_MIN_SECONDS) return;
            fetchSettings.POLL_MIN_SECONDS = val;
            localStorage.setItem(STORAGE_KEYS.pollMin, val);
            pollInput.min = String(Math.max(500, Math.ceil(ms)));
            fetchSettings.POLL_INTERVAL = Math.max(fetchSettings.POLL_INTERVAL, Math.ceil(ms));
            pollInput.value = fetchSettings.POLL_INTERVAL;
            localStorage.setItem(STORAGE_KEYS.poll, fetchSettings.POLL_INTERVAL);
            fetchLog(`C\xE0i \u0111\u1EB7t random: ${fetchSettings.POLL_MIN_SECONDS}s - ${fetchSettings.POLL_INTERVAL / 1e3}s (\xE1p d\u1EE5ng cho l\u1EA7n l\xEAn l\u1ECBch ti\u1EBFp theo)`);
          } else {
            e.target.value = toPollMinMs();
          }
        };
        pollMinInput.oninput = (e) => {
          const ms = Number(e.target.value);
          if (Number.isFinite(ms) && ms >= 100) pollMinInput.onchange(e);
        };
        const makeBurstInput = (value, title, placeholder, step, onSave) => {
          const input = document.createElement("input");
          input.type = "number";
          input.min = "0";
          input.step = step;
          input.value = value || "";
          input.placeholder = placeholder;
          input.className = "tb-fetch-setting tb-burst-setting";
          input.title = title;
          input.onchange = (e) => {
            const val = Number(e.target.value);
            if (!Number.isFinite(val) || val < 0) {
              e.target.value = "";
              return;
            }
            onSave(val);
            fetchSettings.burstCheckCount = 0;
            fetchLog(isBurstEnabled() ? `C\xE0i \u0111\u1EB7t ngh\u1EC9: sau m\u1ED7i ${fetchSettings.BURST_COUNT} l\u01B0\u1EE3t ki\u1EC3m tra ngh\u1EC9 ${fetchSettings.REST_MINUTES} ph\xFAt (\u0111\u1EBFm l\u1EA1i t\u1EEB 0)` : "C\xE0i \u0111\u1EB7t ngh\u1EC9: t\u1EAFt (c\u1EA7n c\u1EA3 s\u1ED1 l\u01B0\u1EE3t ki\u1EC3m tra v\xE0 s\u1ED1 ph\xFAt > 0)");
          };
          return input;
        };
        const burstInput = makeBurstInput(fetchSettings.BURST_COUNT, "S\u1ED1 l\u01B0\u1EE3t ki\u1EC3m tra tr\u01B0\u1EDBc khi ngh\u1EC9 (0 = t\u1EAFt)", "a", "1", (val) => {
          fetchSettings.BURST_COUNT = Math.floor(val);
          localStorage.setItem(BURST_KEY, fetchSettings.BURST_COUNT);
        });
        burstInput.classList.add("tb-burst-count");
        const restInput = makeBurstInput(fetchSettings.REST_MINUTES, "S\u1ED1 ph\xFAt ngh\u1EC9 (0 = t\u1EAFt)", "b", "0.5", (val) => {
          fetchSettings.REST_MINUTES = val;
          localStorage.setItem(REST_KEY, fetchSettings.REST_MINUTES);
        });
        const burstGroup = document.createElement("span");
        burstGroup.className = "tb-burst-group";
        burstGroup.title = "Sau a l\u01B0\u1EE3t ki\u1EC3m tra th\xEC ngh\u1EC9 b ph\xFAt";
        const slash = document.createElement("span");
        slash.textContent = "l\u01B0\u1EE3t \u2192";
        const unit = document.createElement("span");
        unit.textContent = "ph\xFAt";
        burstGroup.append(burstInput, slash, restInput, unit);
        const durationInput = document.createElement("input");
        durationInput.type = "number";
        durationInput.value = currentDuration;
        durationInput.className = "tb-fetch-setting";
        durationInput.title = "Min duration (gi\xE2y)";
        durationInput.onchange = (e) => {
          const val = parseInt(e.target.value, 10);
          if (val >= 0) {
            fetchSettings.MIN_DURATION_SECONDS = val;
            localStorage.setItem(STORAGE_KEYS.duration, val);
          }
        };
        const settingsBtn = document.createElement("button");
        settingsBtn.type = "button";
        settingsBtn.className = "tb-cfg-btn";
        settingsBtn.title = "C\xE0i \u0111\u1EB7t Fetch & Gemini API Key";
        settingsBtn.textContent = "\u2699 \u25BE";
        settingsBtn.setAttribute("aria-expanded", "false");
        const settingsPop = document.createElement("div");
        settingsPop.className = "tb-cfg-pop";
        const makeRow = (labelText, control) => {
          const row = document.createElement("label");
          row.className = "tb-cfg-row";
          const label = document.createElement("span");
          label.textContent = labelText;
          row.append(label, control);
          return row;
        };
        const settingsTitle = document.createElement("div");
        settingsTitle.className = "tb-cfg-title";
        settingsTitle.textContent = "\u2699 C\xE0i \u0111\u1EB7t Fetch";
        const burstRow = document.createElement("div");
        burstRow.className = "tb-cfg-row";
        const burstLabel = document.createElement("span");
        burstLabel.textContent = "Ngh\u1EC9 sau";
        burstRow.append(burstLabel, burstGroup);
        const divider = document.createElement("div");
        divider.className = "tb-cfg-divider";
        const keyTitle = document.createElement("div");
        keyTitle.className = "tb-cfg-title";
        keyTitle.textContent = "\u{1F511} Gemini API Key";
        const excludedTitle = document.createElement("div");
        excludedTitle.className = "tb-cfg-title";
        excludedTitle.textContent = "\u{1F6AB} L1 b\u1ECF qua";
        const excludedHint = document.createElement("div");
        excludedHint.className = "tb-excluded-hint";
        excludedHint.textContent = "Task c\xF3 L1 tr\xF9ng danh s\xE1ch n\xE0y s\u1EBD \u0111\u01B0\u1EE3c t\u1EF1 \u0111\u1ED9ng b\u1ECF qua.";
        const excludedList = document.createElement("div");
        excludedList.className = "tb-excluded-list";
        const addExcludedL1Row = (value = "", focus = false) => {
          const row = document.createElement("div");
          row.className = "tb-excluded-row";
          const input = document.createElement("input");
          input.type = "text";
          input.className = "tb-excluded-input";
          input.placeholder = "Nh\u1EADp t\xEAn L1...";
          input.value = value;
          input.setAttribute("aria-label", "T\xEAn L1 b\u1ECB b\u1ECF qua");
          input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addExcludedL1Row("", true);
            }
          });
          const removeBtn = document.createElement("button");
          removeBtn.type = "button";
          removeBtn.className = "tb-excluded-remove";
          removeBtn.title = "X\xF3a L1 n\xE0y";
          removeBtn.setAttribute("aria-label", "X\xF3a L1 n\xE0y");
          removeBtn.textContent = "\xD7";
          removeBtn.onclick = (event) => {
            event.stopPropagation();
            row.remove();
          };
          row.append(input, removeBtn);
          excludedList.appendChild(row);
          if (focus) input.focus();
        };
        const renderExcludedL1List = (values) => {
          excludedList.replaceChildren();
          values.forEach((value) => addExcludedL1Row(value));
        };
        const excludedAddBtn = document.createElement("button");
        excludedAddBtn.type = "button";
        excludedAddBtn.className = "tb-excluded-add";
        excludedAddBtn.textContent = "+ Th\xEAm L1";
        excludedAddBtn.onclick = () => addExcludedL1Row("", true);
        const excludedActions = document.createElement("div");
        excludedActions.className = "tb-cfg-actions";
        const excludedSavedMsg = document.createElement("span");
        excludedSavedMsg.className = "tb-cfg-saved";
        const excludedSaveBtn = document.createElement("button");
        excludedSaveBtn.type = "button";
        excludedSaveBtn.className = "tb-excluded-save";
        excludedSaveBtn.textContent = "L\u01B0u danh s\xE1ch";
        excludedSaveBtn.onclick = () => {
          const values = Array.from(excludedList.querySelectorAll(".tb-excluded-input")).map((input) => input.value.trim()).filter(Boolean);
          const uniqueValues = Array.from(new Map(values.map((value) => [value.toLowerCase(), value])).values());
          try {
            localStorage.setItem(EXCLUDED_TASK_L1_STORAGE_KEY, JSON.stringify(uniqueValues));
            EXCLUDED_TASK_L1.clear();
            uniqueValues.forEach((value) => EXCLUDED_TASK_L1.add(value));
            renderExcludedL1List(uniqueValues);
            excludedSavedMsg.classList.remove("is-error");
            excludedSavedMsg.textContent = "\u2713 \u0110\xE3 l\u01B0u";
            fetchLog(`\u0110\xE3 l\u01B0u danh s\xE1ch L1 b\u1ECB b\u1ECF qua (${uniqueValues.length}):
${uniqueValues.length ? uniqueValues.map((value, index) => `  ${index + 1}. ${value}`).join("\n") : "  (Danh s\xE1ch tr\u1ED1ng)"}`);
          } catch (error) {
            console.error("Could not save excluded L1 settings:", error);
            excludedSavedMsg.classList.add("is-error");
            excludedSavedMsg.textContent = "Kh\xF4ng th\u1EC3 l\u01B0u";
          }
        };
        excludedActions.append(excludedSavedMsg, excludedSaveBtn);
        const tokenInput = document.createElement("input");
        tokenInput.type = "password";
        tokenInput.id = "tb-token-input";
        tokenInput.className = "tb-cfg-key";
        tokenInput.placeholder = "D\xE1n API Key v\xE0o \u0111\xE2y...";
        const keyActions = document.createElement("div");
        keyActions.className = "tb-cfg-actions";
        const savedMsg = document.createElement("span");
        savedMsg.className = "tb-cfg-saved";
        const keySaveBtn = document.createElement("button");
        keySaveBtn.type = "button";
        keySaveBtn.className = "tb-cfg-save";
        keySaveBtn.textContent = "L\u01B0u key";
        keySaveBtn.onclick = () => {
          localStorage.setItem(STORAGE_KEYS.token, JSON.stringify(tokenInput.value.trim()));
          savedMsg.textContent = "\u2713 \u0110\xE3 l\u01B0u";
        };
        keyActions.append(savedMsg, keySaveBtn);
        settingsPop.append(
          settingsTitle,
          makeRow("Random min (ms)", pollMinInput),
          makeRow("Random max (ms)", pollInput),
          burstRow,
          makeRow("Min duration (gi\xE2y)", durationInput),
          excludedTitle,
          excludedHint,
          excludedList,
          excludedAddBtn,
          excludedActions,
          divider,
          keyTitle,
          tokenInput,
          keyActions
        );
        if (!features.autoFetch) {
          [
            settingsTitle,
            excludedTitle,
            excludedHint,
            excludedList,
            excludedAddBtn,
            excludedActions,
            divider
          ].forEach((el) => el.remove());
          settingsPop.querySelectorAll(".tb-cfg-row").forEach((el) => el.remove());
        }
        if (!features.aiAutofill) {
          [keyTitle, tokenInput, keyActions].forEach((el) => el.remove());
        }
        const toggleSettingsPop = (open) => {
          const willOpen = open ?? !settingsPop.classList.contains("is-open");
          if (willOpen) {
            tokenInput.value = getStoredApiKey();
            savedMsg.textContent = "";
            excludedSavedMsg.textContent = "";
            excludedSavedMsg.classList.remove("is-error");
            renderExcludedL1List(Array.from(EXCLUDED_TASK_L1));
          }
          settingsPop.classList.toggle("is-open", willOpen);
          settingsBtn.setAttribute("aria-expanded", String(willOpen));
        };
        settingsBtn.onclick = (e) => {
          e.stopPropagation();
          if (!settingsPop.classList.contains("is-open")) toggleSchedulePop(false);
          toggleSettingsPop();
        };
        document.addEventListener("click", (e) => {
          if (settingsPop.classList.contains("is-open") && !settingsPop.contains(e.target) && !settingsBtn.contains(e.target)) {
            toggleSettingsPop(false);
          }
        });
        const scheduleBtn = document.createElement("button");
        scheduleBtn.type = "button";
        scheduleBtn.className = "tb-sch-btn";
        const schedulePop = document.createElement("div");
        schedulePop.className = "tb-sch-pop";
        schedulePop.innerHTML = `
                <div class="tb-sch-head">
                    <span class="tb-sch-title">\u23F0 Khung gi\u1EDD Fetch</span>
                    <label class="tb-sch-switch" title="B\u1EADt/t\u1EAFt khung gi\u1EDD">
                        <input type="checkbox" id="tb-sch-enabled" />
                        <span class="tb-sch-slider"></span>
                    </label>
                </div>
                <div class="tb-sch-list" id="tb-sch-list"></div>
                <button type="button" class="tb-sch-add" id="tb-sch-add">+ Th\xEAm khung gi\u1EDD</button>
                <div class="tb-sch-hint" id="tb-sch-hint"></div>
                <div class="tb-sch-actions">
                    <button type="button" id="tb-sch-close" class="tb-sch-close">H\u1EE7y</button>
                    <button type="button" id="tb-sch-save" class="tb-sch-save">L\u01B0u</button>
                </div>
            `;
        const schEnabled = schedulePop.querySelector("#tb-sch-enabled");
        const schList = schedulePop.querySelector("#tb-sch-list");
        const schHint = schedulePop.querySelector("#tb-sch-hint");
        const defaultHint = "Gi\u1EDD d\u1EA1ng 24h (00\u201323). Ngo\xE0i c\xE1c khung gi\u1EDD Fetch t\u1EF1 OFF. B\u1EA5m Fetch ON \u0111\u1EC3 ch\u1EA1y th\u1EE7 c\xF4ng.";
        const setHint = (text, isError = false) => {
          schHint.textContent = text;
          schHint.classList.toggle("is-error", isError);
        };
        const renderEmptyState = () => {
          if (schList.children.length) return;
          const empty = document.createElement("div");
          empty.className = "tb-sch-empty";
          empty.textContent = "Ch\u01B0a c\xF3 khung gi\u1EDD n\xE0o";
          schList.appendChild(empty);
        };
        const addRangeRow = (range = { from: "", to: "" }) => {
          schList.querySelector(".tb-sch-empty")?.remove();
          const row = document.createElement("div");
          row.className = "tb-sch-item";
          const makeSelect = (count, value) => {
            const select = document.createElement("select");
            select.className = "tb-sch-sel";
            select.append(new Option("--", ""));
            for (let i = 0; i < count; i++) {
              const v = String(i).padStart(2, "0");
              select.append(new Option(v, v));
            }
            select.value = value;
            return select;
          };
          const makeTime = (key, value) => {
            const [h = "", m = ""] = value ? value.split(":") : [];
            const box = document.createElement("span");
            box.className = "tb-sch-time";
            box.dataset.k = key;
            const colon = document.createElement("span");
            colon.className = "tb-sch-colon";
            colon.textContent = ":";
            box.append(makeSelect(24, h), colon, makeSelect(60, m));
            return box;
          };
          const dash = document.createElement("span");
          dash.className = "tb-sch-dash";
          dash.textContent = "\u2013";
          const del = document.createElement("button");
          del.type = "button";
          del.className = "tb-sch-del";
          del.title = "X\xF3a khung gi\u1EDD";
          del.textContent = "\xD7";
          del.onclick = (e) => {
            e.stopPropagation();
            row.remove();
            renderEmptyState();
          };
          row.append(makeTime("from", range.from), dash, makeTime("to", range.to), del);
          schList.appendChild(row);
        };
        const toggleSchedulePop = (open) => {
          const willOpen = open ?? !schedulePop.classList.contains("is-open");
          if (willOpen) {
            const s = getFetchSchedule();
            schEnabled.checked = s.enabled;
            schList.innerHTML = "";
            s.ranges.forEach(addRangeRow);
            renderEmptyState();
            setHint(defaultHint);
          }
          schedulePop.classList.toggle("is-open", willOpen);
        };
        scheduleBtn.onclick = (e) => {
          e.stopPropagation();
          toggleSettingsPop(false);
          toggleSchedulePop();
        };
        schedulePop.querySelector("#tb-sch-add").onclick = () => addRangeRow();
        schedulePop.querySelector("#tb-sch-close").onclick = () => toggleSchedulePop(false);
        schedulePop.querySelector("#tb-sch-save").onclick = () => {
          const readTime = (box) => {
            const [h, m] = Array.from(box.querySelectorAll("select"), (s) => s.value);
            return h && m ? `${h}:${m}` : "";
          };
          const ranges = Array.from(schList.querySelectorAll(".tb-sch-item")).map((row) => ({
            from: readTime(row.querySelector('[data-k="from"]')),
            to: readTime(row.querySelector('[data-k="to"]'))
          }));
          if (ranges.some((r) => !r.from || !r.to)) return setHint("M\u1ED7i khung c\u1EA7n \u0111\u1EE7 gi\u1EDD v\xE0 ph\xFAt b\u1EAFt \u0111\u1EA7u, k\u1EBFt th\xFAc.", true);
          if (ranges.some((r) => r.from === r.to)) return setHint("Gi\u1EDD b\u1EAFt \u0111\u1EA7u v\xE0 k\u1EBFt th\xFAc kh\xF4ng \u0111\u01B0\u1EE3c tr\xF9ng nhau.", true);
          if (schEnabled.checked && !ranges.length) return setHint("C\u1EA7n \xEDt nh\u1EA5t 1 khung gi\u1EDD.", true);
          ranges.sort((a, b) => a.from.localeCompare(b.from));
          localStorage.setItem(SCHEDULE_KEY, JSON.stringify({ enabled: schEnabled.checked, ranges }));
          localStorage.removeItem(SCHEDULE_STATE_KEY);
          checkFetchSchedule();
          toggleSchedulePop(false);
        };
        document.addEventListener("click", (e) => {
          if (schedulePop.classList.contains("is-open") && !schedulePop.contains(e.target) && !scheduleBtn.contains(e.target)) {
            toggleSchedulePop(false);
          }
        });
        if (features.earningsReport) wrapper.appendChild(earningsCard);
        if (features.autoFetch) wrapper.appendChild(toggleBtn);
        if (features.autoFetch) wrapper.appendChild(scheduleBtn);
        wrapper.appendChild(settingsBtn);
        wrapper.appendChild(settingsPop);
        wrapper.appendChild(schedulePop);
        themeToggleBtn.insertAdjacentElement("beforebegin", wrapper);
        updateScheduleButtonUI(getFetchSchedule());
        if (features.earningsReport) {
          updateMyEarnings2();
          setInterval(updateMyEarnings2, 3e4);
        }
      }
      const helperToolbarEl = document.getElementById("tb-helper-toolbar");
      if (helperToolbarEl) helperToolbarEl.toggleAttribute("hidden", !headerRightContainer);
      const fetchControlWrapperEl = document.getElementById("tb-fetch-control-wrapper");
      if (helperToolbarEl && fetchControlWrapperEl && fetchControlWrapperEl.parentElement) {
        const targetParent = fetchControlWrapperEl.parentElement;
        if (helperToolbarEl.parentElement !== targetParent || helperToolbarEl.nextElementSibling !== fetchControlWrapperEl) {
          targetParent.insertBefore(helperToolbarEl, fetchControlWrapperEl);
        }
      }
    }
    document.addEventListener("keydown", function(e) {
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      const activeId = document.activeElement ? document.activeElement.id : "";
      if (activeTag === "textarea" || activeTag === "input" && activeId !== "tb-l3-custom-input") {
        return;
      }
      if (features.aiAutofill && e.key === "@") {
        e.preventDefault();
        const btn = document.getElementById("tb-inject-loop");
        if (btn) btn.click();
      } else if (features.copyPasteL3 && e.key === "#") {
        e.preventDefault();
        const btn = document.getElementById("tb-inject-l3-loop");
        if (btn) btn.click();
      } else if (features.copyPasteL3 && e.key === "$") {
        e.preventDefault();
        const btn = document.getElementById("tb-inject-paste");
        if (btn) btn.click();
      }
    });
    setInterval(injectUIControls, 500);
  }
  var init_toolbar_keyboard_shortcuts = __esm({
    "modules/toolbar-keyboard-shortcuts.js"() {
      init_tbrain_auth_api();
      init_task_auto_fetch_schedule();
    }
  });

  // common.js
  (function() {
    "use strict";
    const features = Object.freeze({
      videoPlaybackSpeed: true,
      videoTimelineMarks: true,
      aiAutofill: true,
      copyPasteL3: true,
      labelSuggestions: true,
      autoFetch: true,
      earningsReport: true,
      workOverviewCharts: true,
      reworkNotifications: true
    });
    let started = false;
    (async () => {
      const needsToolbar = features.aiAutofill || features.copyPasteL3 || features.autoFetch || features.earningsReport;
      const [video, marks, ai, copy, suggestions, fetchModule, report, workOverview, rework, toolbar, auth] = await Promise.all([
        features.videoPlaybackSpeed ? Promise.resolve().then(() => (init_video_playback_speed(), video_playback_speed_exports)) : null,
        features.videoTimelineMarks ? Promise.resolve().then(() => (init_video_timeline_marks(), video_timeline_marks_exports)) : null,
        features.aiAutofill ? Promise.resolve().then(() => (init_episode_ai_autofill(), episode_ai_autofill_exports)) : null,
        features.copyPasteL3 ? Promise.resolve().then(() => (init_episode_copy_paste_l3(), episode_copy_paste_l3_exports)) : null,
        features.labelSuggestions ? Promise.resolve().then(() => (init_episode_label_suggestions(), episode_label_suggestions_exports)) : null,
        features.autoFetch ? Promise.resolve().then(() => (init_task_auto_fetch_schedule(), task_auto_fetch_schedule_exports)) : null,
        features.earningsReport ? Promise.resolve().then(() => (init_earnings_report_details(), earnings_report_details_exports)) : null,
        features.workOverviewCharts ? Promise.resolve().then(() => (init_work_overview_charts(), work_overview_charts_exports)) : null,
        features.reworkNotifications ? Promise.resolve().then(() => (init_task_rework_notifications(), task_rework_notifications_exports)) : null,
        needsToolbar ? Promise.resolve().then(() => (init_toolbar_keyboard_shortcuts(), toolbar_keyboard_shortcuts_exports)) : null,
        features.autoFetch || features.earningsReport || features.workOverviewCharts || features.reworkNotifications || features.labelSuggestions ? Promise.resolve().then(() => (init_tbrain_auth_api(), tbrain_auth_api_exports)) : null
      ]);
      started = true;
      if (auth) auth.startAuthCapture();
      if (video) video.startVideoPlaybackSpeed();
      if (marks) marks.startVideoTimelineMarks();
      if (suggestions) suggestions.startEpisodeLabelSuggestions();
      if (report) report.startEarningsReportDetails();
      if (workOverview) workOverview.startWorkOverviewCharts();
      if (toolbar) toolbar.startToolbarKeyboardShortcuts(features, ai, copy, report);
      if (fetchModule) fetchModule.startAutoFetch();
      if (rework) rework.startTaskReworkNotifications();
      console.info("[TBRAIN] C\xE1c module \u0111\xE3 \u0111\u01B0\u1EE3c kh\u1EDFi \u0111\u1ED9ng.", features);
    })().catch((error) => {
      if (!started) window._tbLoaded = false;
      console.error("[TBRAIN] Kh\xF4ng th\u1EC3 t\u1EA3i ho\u1EB7c kh\u1EDFi \u0111\u1ED9ng module:", error);
      alert(`Kh\xF4ng th\u1EC3 kh\u1EDFi \u0111\u1ED9ng TBrain tool: ${error.message}${started ? "\nH\xE3y t\u1EA3i l\u1EA1i trang tr\u01B0\u1EDBc khi th\u1EED l\u1EA1i." : ""}`);
    });
  })();
})();
