    const PROJECT_ID = "cfbe006a-9012-41bc-ba3c-afa8a3338139";
    const API_BASE = "https://api.tbrain.ai";
    const STATS_API_URL = `${API_BASE}/api/v1/tasks/my-stats?projectId=${PROJECT_ID}`;
    const EXTRA_HOURS_API_URL = `${API_BASE}/api/v1/my/extra-hours?projectId=${PROJECT_ID}`;
    const CLICK_URL = "https://beacon.tbrain.ai";
    const TASK_STATUS_API_URL = `${API_BASE}/api/v1/tasks?page=1&pageSize=20&projectId=${encodeURIComponent(PROJECT_ID)}`;
    const log = {
        info: (...a) => console.log("[INFO]", ...a),
        warn: (...a) => console.warn("[WARN]", ...a),
        error: (...a) => console.error("[ERROR]", ...a)
    };

    const reportSleep = ms => new Promise(r => setTimeout(r, ms));
    const JWT_RE = /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g;
    const interceptedTokens = new Map();
    const rejectedTokens = new Set();
    let cachedTokenCandidate = null;
    let lastTokenValue = null;

    function decodePayload(token) {
        try {
            let p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            p += "=".repeat((4 - p.length % 4) % 4);
            const binary = atob(p);
            const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
            return JSON.parse(new TextDecoder().decode(bytes));
        } catch (_) { return null; }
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
        } catch (_) { }
    }

    function scanCookies(found) {
        try {
            for (const pair of document.cookie.split(";")) {
                const index = pair.indexOf("=");
                if (index >= 0) scanString(pair.slice(index + 1).trim(), `cookie:${pair.slice(0, index).trim()}`, found);
            }
        } catch (_) { }
    }

    function findToken(forceScan = false) {
        const timestamp = Date.now();
        if (!forceScan && cachedTokenCandidate) {
            const cached = cachedTokenCandidate;
            const expiry = Number(cached.payload.exp);
            if (!rejectedTokens.has(cached.token) && (!expiry || expiry * 1000 > timestamp + 5000)) return cached;
            cachedTokenCandidate = null;
        }

        const found = new Map();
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
                if (!expiry || expiry * 1000 > timestamp + 5000) {
                    if (!best || candidate.score > best.score) best = candidate;
                }
            }
        }
        cachedTokenCandidate = best;
        return best;
    }

    const origFetch = window.fetch;
    const xhrProto = XMLHttpRequest.prototype;
    const origOpen = xhrProto.open;
    const origSetHeader = xhrProto.setRequestHeader;

    function captureAuth(value, url) {
        try {
            if (typeof value !== "string" || !url) return;
            const parsed = new URL(String(url), location.href);
            if (parsed.hostname.endsWith("tbrain.ai")) {
                JWT_RE.lastIndex = 0;
                let match;
                while ((match = JWT_RE.exec(value)) !== null) interceptedTokens.set(match[0], Date.now());
            }
        } catch (_) { }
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
        } catch (_) { }
        return null;
    }

    let authCaptureStarted = false;
    function startAuthCapture() {
        if (authCaptureStarted) return;
        authCaptureStarted = true;
        window.fetch = function (input, init) {
            try {
                const url = typeof input === "string" ? input : input instanceof URL ? input.href : input && input.url;
                const auth = readHeaders(init && init.headers) || readHeaders(input && input.headers);
                if (auth) captureAuth(auth, url);
            } catch (_) { }
            return origFetch.apply(this, arguments);
        };
        xhrProto.open = function (method, url) { this.tbMonitorUrl = String(url); return origOpen.apply(this, arguments); };
        xhrProto.setRequestHeader = function (name, value) {
            if (String(name).toLowerCase() === "authorization") captureAuth(value, this.tbMonitorUrl);
            return origSetHeader.apply(this, arguments);
        };
    }

    let audioCtx = null;
    let deniedLogged = false;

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
            log.warn("Không thể hiển thị popup thông báo trên trang.");
            return;
        }

        try {
            const containerId = "tb-page-notification-stack";
            let container = document.getElementById(containerId);
            if (!container) {
                container = document.createElement("div");
                container.id = containerId;
                container.setAttribute("role", "region");
                container.setAttribute("aria-label", "Thông báo");
                container.setAttribute("aria-live", "polite");
                container.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);display:flex;flex-direction:column;gap:8px;overflow-y:auto;pointer-events:none;";
                document.body.appendChild(container);
            }

            const accent = type === "rework" ? "#f59e0b" : "#34d399";
            const card = document.createElement("div");
            card.setAttribute("role", "alert");
            card.style.cssText = `display:flex;align-items:flex-start;gap:10px;pointer-events:auto;padding:12px;border:1px solid ${accent};border-radius:10px;background:#0f172a;color:#f8fafc;box-shadow:0 10px 28px rgba(0,0,0,.4);font:13px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;`;

            const badge = document.createElement("span");
            badge.textContent = type === "rework" ? "↻" : "✓";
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
            closeButton.textContent = "×";
            closeButton.setAttribute("aria-label", "Đóng thông báo");
            closeButton.style.cssText = "flex:0 0 20px;width:20px;height:20px;border:0;border-radius:4px;background:transparent;color:#94a3b8;font-size:18px;line-height:1;cursor:pointer;";
            closeButton.addEventListener("click", removeToast);

            card.append(badge, content, closeButton);
            container.appendChild(card);
            window.setTimeout(removeToast, 12000);
        } catch (error) {
            console.error("[TBRAIN] Không thể hiển thị popup thông báo:", error);
        }
    }

    function unlockAudio() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC && !audioCtx) audioCtx = new AC();
            if (audioCtx && audioCtx.state === "suspended") void audioCtx.resume();
        } catch (_) { }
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
        } catch (_) { }
    }

    function getTaskId(task) {
        if (!task) return null;
        const id = task.id !== undefined ? task.id : task.taskId !== undefined ? task.taskId : task._id;
        return id != null ? String(id) : null;
    }

    async function reportGetJson(endpoint, token, attempt = 1) {
        const res = await origFetch.call(window, endpoint, {
            method: 'GET',
            headers: { Authorization: `Bearer ${token}`, Accept: '*/*' },
            credentials: 'include',
            cache: 'no-store'
        });
        if (res.status === 429 && attempt <= 3) {
            const retryAfter = Number(res.headers.get('retry-after'));
            await reportSleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 3000 * attempt);
            return reportGetJson(endpoint, token, attempt + 1);
        }
        if (!res.ok) throw new Error(`HTTP ${res.status} – ${endpoint.split('?')[0].replace(API_BASE, '')}`);
        return res.json();
    }


    function getStoredApiKey() {
        const saved = localStorage.getItem('tb_gemini_api_key_custom');
        if (saved === null) return '';
        const key = JSON.parse(saved);
        if (typeof key !== 'string') throw new TypeError('Gemini API key không hợp lệ.');
        return key.trim();
    }

    export { PROJECT_ID, API_BASE, STATS_API_URL, EXTRA_HOURS_API_URL, CLICK_URL,
        TASK_STATUS_API_URL, log, reportSleep, findToken, startAuthCapture, ensurePermission,
        showInPageNotification, beep, getTaskId, reportGetJson, getStoredApiKey };
