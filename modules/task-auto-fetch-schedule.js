import { TASK_STATUS_API_URL, CLICK_URL, log, findToken, ensurePermission,
    showInPageNotification, beep, getTaskId, reportGetJson } from './tbrain-auth-api.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
    const POLL_MIN_STORAGE_KEY = 'tb_poll_min_seconds_val';
    const savedPollMinSeconds = Number(localStorage.getItem(POLL_MIN_STORAGE_KEY));
    let POLL_MIN_SECONDS = Number.isFinite(savedPollMinSeconds) && savedPollMinSeconds >= 0.1 ? savedPollMinSeconds : 1;
    const savedPollInterval = Number(localStorage.getItem('tb_poll_interval_val'));
    let POLL_INTERVAL = Math.max(Number.isFinite(savedPollInterval) && savedPollInterval >= 500 ? savedPollInterval : 2000, Math.ceil(POLL_MIN_SECONDS * 1000));
    const savedMinDuration = localStorage.getItem('tb_min_duration_val');
    let MIN_DURATION_SECONDS = savedMinDuration !== null && Number.isFinite(Number(savedMinDuration)) && Number(savedMinDuration) >= 0
        ? Number(savedMinDuration) : 7200;

    const EXCLUDED_TASK_L1_STORAGE_KEY = 'tb_excluded_task_l1';
    const DEFAULT_EXCLUDED_TASK_L1 = [
        "Automotive and Transport",
        "Construction and Hardware",
        "Food and Beverage"
    ];
    function loadExcludedTaskL1() {
        try {
            const saved = localStorage.getItem(EXCLUDED_TASK_L1_STORAGE_KEY);
            if (saved === null) return new Set(DEFAULT_EXCLUDED_TASK_L1);
            const parsed = JSON.parse(saved);
            if (!Array.isArray(parsed)) throw new TypeError('Expected an array of L1 values');
            return new Set(parsed.filter(value => typeof value === 'string').map(value => value.trim()).filter(Boolean));
        } catch (error) {
            console.warn('Could not load excluded L1 settings:', error);
            return new Set(DEFAULT_EXCLUDED_TASK_L1);
        }
    }
    const EXCLUDED_TASK_L1 = loadExcludedTaskL1();
    const DASH_ONLY_L1_PATTERN = /^[-‐‑‒–—―−⁓〜－\p{Dash}\p{Pd}]+$/u;
    const isDashOnlyL1 = value => {
        const normalized = String(value ?? "").normalize("NFKC").replace(/[\s\p{Cf}\p{Mn}]/gu, "");
        return normalized.length > 0 && DASH_ONLY_L1_PATTERN.test(normalized);
    };
    function getAdaptivePollInterval() {
        const min = Math.ceil(POLL_MIN_SECONDS * 1000);
        const max = Math.max(POLL_INTERVAL, min);
        return min + Math.floor(Math.random() * (max - min + 1));
    }

    let timer = null;
    let stopped = false;
    let cycleRunning = false;
    let takeClicked = false;

    const BURST_KEY = 'tb_burst_count_val';
    const REST_KEY = 'tb_rest_minutes_val';
    let BURST_COUNT = parseInt(localStorage.getItem(BURST_KEY), 10) || 0;
    let REST_MINUTES = parseFloat(localStorage.getItem(REST_KEY)) || 0;
    let burstCheckCount = 0;

    const clockText = (d = new Date()) => d.toLocaleTimeString('vi-VN', { hour12: false });
    const fetchLog = msg => console.log(`[TB Fetch ${clockText()}] ${msg}`);
    const isBurstEnabled = () => BURST_COUNT > 0 && REST_MINUTES > 0;

    const PENDING_CLAIM_KEY = 'tb_pending_claim_check_v14';
    const TASK_STATUS_POLL_INTERVAL = 1000;
    const TASK_STATUS_TIMEOUT = 10000;

    function loadPendingClaimCheck() {
        const raw = localStorage.getItem(PENDING_CLAIM_KEY);
        if (!raw) return null;

        try {
            const pending = JSON.parse(raw);
            if (!pending || typeof pending.taskName !== "string" || !Number.isFinite(Number(pending.durationMinutes))) {
                throw new Error("Dữ liệu xác minh task đang chờ không hợp lệ.");
            }
            return {
                taskName: pending.taskName,
                durationMinutes: Number(pending.durationMinutes)
            };
        } catch (error) {
            fetchLog(`Không đọc được lần xác minh task đang chờ: ${error instanceof Error ? error.message : String(error)}`);
            localStorage.removeItem(PENDING_CLAIM_KEY);
            return null;
        }
    }

    let pendingClaimCheck = loadPendingClaimCheck();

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
        if (!candidate) throw new Error("Không tìm thấy access token để kiểm tra status task.");
        return candidate.token;
    }

    async function fetchProjectTasks(token) {
        const body = await reportGetJson(TASK_STATUS_API_URL, token);
        if (!Array.isArray(body?.data)) throw new Error("API task không trả về danh sách data hợp lệ.");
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
            if (remaining > 0) await sleep(Math.min(TASK_STATUS_POLL_INTERVAL, remaining));
        }

        if (!lastCheckSucceeded && lastError) {
            fetchLog(`Không kiểm tra được status claimed: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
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
        const title = "🚀 Đã nhận Task mới thành công!";
        const body = `ID: ${id}\nThời lượng: ${hours} giờ`;
        showInPageNotification(title, body);

        if (!(await ensurePermission())) {
            log.info("[NOTIFICATION PERMISSION DENIED]", task);
            return;
        }

        try {
            const notification = new Notification(title, {
                body,
                tag: `tbrain-acquired-${id}`,
                renotify: true
            });

            notification.onclick = event => {
                event.preventDefault();
                window.open(CLICK_URL, "_blank");
                try { window.focus(); } catch (_) { }
                notification.close();
            };
        } catch (error) {
            log.error("Notification failed:", error instanceof Error ? error.message : String(error));
        }
    }

    const TASK_TAB_LOAD_DELAY = 1500;
    const TASK_AFTER_TAKE_DELAY = 2000;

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
        if (!tab) throw new Error("Không tìm thấy tab.");
        if (!isSelected(tab)) {
            tab.click();
            await sleep(TASK_TAB_LOAD_DELAY);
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
        const taskName = cells[0]?.querySelector("p[title]")?.getAttribute("title")
            || cells[0]?.textContent?.trim()
            || "Unknown";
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
            takeButton: row.querySelector('button[data-testid="pool-take"]')
                || cells[4]?.querySelector("button")
        };
    }

    const notifiedMissingL1Tasks = new Set();

    function showMissingL1Popup(tasks) {
        if (!document.body) {
            fetchLog("Không thể hiển thị cảnh báo L1 trên trang.");
            return;
        }

        let popup = document.getElementById("tb-missing-l1-alert");
        if (!popup) {
            popup = document.createElement("div");
            popup.id = "tb-missing-l1-alert";
            popup.setAttribute("role", "alert");
            popup.style.cssText = "position:fixed;right:16px;top:64px;z-index:2147483647;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 80px);overflow-y:auto;padding:12px;border:1px solid #f59e0b;border-radius:6px;background:#1f2937;color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.3);font-size:13px;overflow-wrap:anywhere;";

            const heading = document.createElement("strong");
            heading.textContent = "Không xác định được L1";
            const message = document.createElement("div");
            message.style.cssText = "margin-top:5px;";
            message.textContent = "Đã bỏ qua, không tự động nhận các task sau:";
            const list = document.createElement("ul");
            list.id = "tb-missing-l1-list";
            list.style.cssText = "margin:6px 0;padding-left:20px;";
            const close = document.createElement("button");
            close.type = "button";
            close.textContent = "Đóng";
            close.style.cssText = "margin-top:8px;padding:4px 10px;border:1px solid #94a3b8;border-radius:4px;background:transparent;color:#fff;cursor:pointer;";
            close.addEventListener("click", () => popup.remove());
            popup.append(heading, message, list, close);

            if ("Notification" in window && Notification.permission === "default") {
                const permission = document.createElement("button");
                permission.type = "button";
                permission.textContent = "Bật thông báo";
                permission.style.cssText = "margin:8px 0 0 8px;padding:4px 10px;border:0;border-radius:4px;background:#f59e0b;color:#111827;cursor:pointer;";
                permission.addEventListener("click", async () => {
                    if (await ensurePermission()) {
                        permission.remove();
                    } else {
                        permission.textContent = "Chưa bật được thông báo hệ thống";
                        fetchLog("Chưa bật được thông báo hệ thống; cảnh báo vẫn hiện trên trang.");
                    }
                });
                popup.appendChild(permission);
            } else if ("Notification" in window && Notification.permission === "denied") {
                const hint = document.createElement("div");
                hint.style.cssText = "margin-top:6px;color:#cbd5e1;font-size:11px;";
                hint.textContent = "Thông báo hệ thống bị chặn; hãy cấp quyền trong trình duyệt.";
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
            fetchLog(`Bỏ qua (không xác định được L1): ${task.taskName} | ${task.durationText}`);
        }
        showMissingL1Popup(tasks);
        beep();
        if (!("Notification" in window) || Notification.permission !== "granted") return;

        try {
            const notification = new Notification("Task không xác định được L1", {
                body: `${tasks.map(task => task.taskName).join("\n")}\nĐã bỏ qua, không tự động nhận.`,
                tag: "tbrain-missing-l1",
                renotify: true
            });
            notification.onclick = () => {
                try { window.focus(); } catch (_) { }
                notification.close();
            };
        } catch (error) {
            fetchLog(`Không thể gửi thông báo L1: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    function findLongTasks() {
        const rows = [...document.querySelectorAll('tr[data-testid="pool-row"]')];
        const occurrences = new Map();
        const missingKeys = new Set();
        const newMissingTasks = [];
        const longTasks = rows
            .map(getTaskData)
            .filter(task => {
                const identity = JSON.stringify([task.taskName, task.durationText]);
                // Phân biệt các dòng có cùng tên và thời lượng.
                const occurrence = occurrences.get(identity) || 0;
                occurrences.set(identity, occurrence + 1);
                const key = `${identity}:${occurrence}`;

                if (!task.l1 || task.l1.toLowerCase() === "unknown") {
                    missingKeys.add(key);
                    if (!notifiedMissingL1Tasks.has(key)) newMissingTasks.push(task);
                    return false;
                }

                if (!task.hasEnoughCells) return false;
                const buttonAvailable = task.takeButton
                    && !task.takeButton.disabled
                    && task.takeButton.getAttribute("aria-disabled") !== "true";
                const isLong = task.durationMinutes > MIN_DURATION_SECONDS / 60;
                const excluded = EXCLUDED_TASK_L1.has(task.l1) || isDashOnlyL1(task.l1);

                if (excluded && isLong) {
                    fetchLog(`Bỏ qua (L1 bị loại trừ): ${task.taskName} | L1: ${task.l1} | ${task.durationText}`);
                }

                return isLong && buttonAvailable && !excluded;
            });

        notifyMissingL1Tasks(newMissingTasks);
        // Bảng rỗng có thể đang tải, không xóa lịch sử cảnh báo trong trường hợp này.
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
        const checkLabel = `Lượt kiểm tra #${burstCheckCount}${isBurstEnabled() ? `/${BURST_COUNT}` : ''}`;
        fetchLog(`${checkLabel} -> bắt đầu`);

        if (pendingClaimCheck) {
            takeClicked = true;
            fetchLog(`Đang xác minh task đang chờ: ${pendingClaimCheck.taskName}`);
            const verification = await waitForClaimedTask();

            if (verification.task) {
                const pending = pendingClaimCheck;
                clearPendingClaimCheck();
                fetchLog(`Xác nhận status claimed: ${verification.task.title || pending.taskName}`);
                setFetchActive(false, "đã nhận task");
                await showAcquireNotification(verification.task, pending);
            } else {
                takeClicked = false;
                if (!stopped && isFetchTaskEnabled()) {
                    if (verification.checked) {
                        clearPendingClaimCheck();
                        fetchLog(`Không thấy task nào có status claimed sau ${TASK_STATUS_TIMEOUT / 1000}s; tiếp tục tìm task.`);
                    } else {
                        fetchLog("Chưa xác minh được task; giữ trạng thái chờ để thử lại.");
                    }
                }
            }
            return getAdaptivePollInterval();
        }

        const tasksTab = getTasksTab();
        const openTasksTab = getOpenTasksTab();
        if (!tasksTab || !openTasksTab) {
            fetchLog("Chưa tìm thấy thanh tab Tasks/Open tasks.");
            return getAdaptivePollInterval();
        }

        fetchLog("Chuyển sang tab Tasks...");
        await switchTaskTab(tasksTab);
        if (stopped || takeClicked) return getAdaptivePollInterval();

        await sleep(500);
        fetchLog("Chuyển sang Open tasks...");
        await switchTaskTab(openTasksTab);
        if (stopped || takeClicked) return getAdaptivePollInterval();

        const allRows = document.querySelectorAll('tr[data-testid="pool-row"]');
        fetchLog(`Tìm thấy ${allRows.length} task trong Open tasks.`);

        const longTasks = findLongTasks();
        if (!longTasks.length) {
            fetchLog(`Không có task hợp lệ lớn hơn ${MIN_DURATION_SECONDS / 60} phút.`);
            if (!stopped) {
                fetchLog("Quay lại tab Tasks...");
                await switchTaskTab(tasksTab);
            }
            return getAdaptivePollInterval();
        }

        const selectedTask = longTasks[0];
        highlightTask(selectedTask);
        console.table(longTasks.map(task => ({
            Task: task.taskName,
            Uploaded: task.uploaded,
            L1: task.l1,
            Duration: task.durationText,
            Minutes: task.durationMinutes
        })));

        fetchLog(`Đang lấy task: ${selectedTask.taskName} | ${selectedTask.durationText}`);
        savePendingClaimCheck(selectedTask);
        takeClicked = true;
        selectedTask.takeButton.click();
        await sleep(TASK_AFTER_TAKE_DELAY);
        fetchLog("Đã bấm Take; đang xác minh status claimed...");

        const verification = await waitForClaimedTask();
        if (verification.task) {
            const pending = pendingClaimCheck;
            clearPendingClaimCheck();
            fetchLog(`Xác nhận status claimed: ${verification.task.title || selectedTask.taskName}`);
            setFetchActive(false, "đã nhận task");
            await showAcquireNotification(verification.task, pending);
        } else {
            takeClicked = false;
            if (!stopped && isFetchTaskEnabled()) {
                if (verification.checked) {
                    clearPendingClaimCheck();
                    fetchLog(`Không thấy task nào có status claimed sau ${TASK_STATUS_TIMEOUT / 1000}s; tiếp tục tìm task.`);
                } else {
                    fetchLog("Chưa xác minh được task; giữ trạng thái chờ để thử lại.");
                }
            }
        }

        return getAdaptivePollInterval();
    }

    function isFetchTaskEnabled() {
        try {
            const savedState = localStorage.getItem('tb_fetch_active_state');
            return savedState === null ? true : JSON.parse(savedState) === true;
        } catch (_) {
            return false;
        }
    }

    function scheduleNextTick(delay) {
        if (stopped || takeClicked || !isFetchTaskEnabled()) return;
        if (isBurstEnabled() && burstCheckCount >= BURST_COUNT) {
            const restMs = REST_MINUTES * 60000;
            fetchLog(`Đã kiểm tra ${burstCheckCount}/${BURST_COUNT} lượt -> nghỉ ${REST_MINUTES} phút, kiểm tra lại lúc ${clockText(new Date(Date.now() + restMs))}`);
            burstCheckCount = 0;
            timer = setTimeout(() => {
                fetchLog(`Hết ${REST_MINUTES} phút nghỉ -> tiếp tục kiểm tra task`);
                tick();
            }, restMs);
            return;
        }
        fetchLog(`Lượt kiểm tra tiếp theo sau ${(delay / 1000).toFixed(2)}s (random ${POLL_MIN_SECONDS}s - ${(Math.max(POLL_INTERVAL, Math.ceil(POLL_MIN_SECONDS * 1000)) / 1000)}s)`);
        timer = setTimeout(tick, delay);
    }

    async function tick() {
        if (!isFetchTaskEnabled() || stopped || cycleRunning || takeClicked) return;
        cycleRunning = true;
        try {
            scheduleNextTick(await runCycle());
        } catch (error) {
            fetchLog(`Lỗi khi kiểm tra task: ${error instanceof Error ? error.message : String(error)}`);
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
        const btn = document.querySelector('#tb-fetch-control-wrapper .tb-fetch-toggle');
        if (btn) {
            btn.textContent = active ? "● Fetch ON" : "● Fetch OFF";
            btn.dataset.active = String(active);
        }
    }

    function setFetchActive(active, reason = '') {
        localStorage.setItem('tb_fetch_active_state', JSON.stringify(active));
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
        fetchLog(`Fetch ${active ? 'ON' : 'OFF'}${reason ? ` (${reason})` : ''}${active && isBurstEnabled() ? ` · nghỉ ${REST_MINUTES} phút sau mỗi ${BURST_COUNT} lượt kiểm tra` : ''}`);
    }

    // ==================== KHUNG GIỜ FETCH ====================
    const SCHEDULE_KEY = 'tb_fetch_schedule';
    const SCHEDULE_STATE_KEY = 'tb_fetch_schedule_state';
    const TIME_RE = /^\d{2}:\d{2}$/;

    function getFetchSchedule() {
        try {
            const raw = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || '{}') || {};
            // Tương thích dữ liệu cũ dạng { on, off }.
            const list = Array.isArray(raw.ranges) ? raw.ranges : (raw.on && raw.off ? [{ from: raw.on, to: raw.off }] : []);
            const ranges = list.filter(r => r && TIME_RE.test(r.from) && TIME_RE.test(r.to) && r.from !== r.to);
            return { enabled: !!raw.enabled && ranges.length > 0, ranges };
        } catch (_) {
            return { enabled: false, ranges: [] };
        }
    }

    const toMinutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

    function isInRange(range, minutes) {
        const from = toMinutes(range.from), to = toMinutes(range.to);
        return from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
    }

    function getScheduleStatus(schedule) {
        const d = new Date();
        const minutes = d.getHours() * 60 + d.getMinutes();
        const current = schedule.ranges.find(r => isInRange(r, minutes));
        if (current) return { inWindow: true, range: current };
        let next = null, best = Infinity;
        for (const r of schedule.ranges) {
            const diff = (toMinutes(r.from) - minutes + 1440) % 1440;
            if (diff < best) { best = diff; next = r; }
        }
        return { inWindow: false, range: next };
    }

    function updateScheduleButtonUI(schedule) {
        const btn = document.querySelector('#tb-fetch-control-wrapper .tb-sch-btn');
        if (!btn) return;
        if (!schedule.enabled) {
            btn.dataset.enabled = 'false';
            btn.dataset.live = 'false';
            btn.textContent = '⏰';
            btn.title = 'Khung giờ Fetch (chưa bật)';
            return;
        }
        const { inWindow, range } = getScheduleStatus(schedule);
        btn.dataset.enabled = 'true';
        btn.dataset.live = String(inWindow);
        btn.textContent = inWindow ? `⏰ →${range.to}` : `⏰ ${range.from}`;
        btn.title = `${inWindow ? `Đang trong khung, kết thúc lúc ${range.to}` : `Khung tiếp theo bắt đầu lúc ${range.from}`}\n`
            + schedule.ranges.map(r => `• ${r.from} – ${r.to}`).join('\n');
    }

    function checkFetchSchedule() {
        const schedule = getFetchSchedule();
        updateScheduleButtonUI(schedule);
        if (!schedule.enabled) return;
        const { inWindow, range } = getScheduleStatus(schedule);
        const state = inWindow ? `in|${range.from}-${range.to}` : 'out';
        const prevState = localStorage.getItem(SCHEDULE_STATE_KEY);
        // Chỉ can thiệp khi vào/ra khung giờ, nên bấm Fetch ON thủ công ngoài khung vẫn chạy.
        if (prevState === state) return;
        localStorage.setItem(SCHEDULE_STATE_KEY, state);
        const wasActive = isFetchTaskEnabled();
        if (wasActive !== inWindow) setFetchActive(inWindow, 'khung giờ');

        const fmt = r => `${r.from} – ${r.to}`;
        const action = wasActive === inWindow ? `Fetch giữ nguyên ${inWindow ? 'ON' : 'OFF'}` : `Fetch ${inWindow ? 'ON' : 'OFF'}`;
        if (inWindow) {
            const index = schedule.ranges.indexOf(range) + 1;
            fetchLog(`Vào khung #${index}/${schedule.ranges.length} (${fmt(range)}) -> ${action}`);
        } else {
            const prevRange = prevState?.startsWith('in|') ? prevState.slice(3).replace('-', ' – ') : null;
            fetchLog(`${prevRange ? `Ra khỏi khung (${prevRange})` : 'Ngoài mọi khung giờ'} -> ${action}. Khung tiếp theo: ${fmt(range)}`);
        }
        fetchLog('Danh sách khung giờ:\n' + schedule.ranges.map((r, i) => `  #${i + 1}  ${fmt(r)}${r === range && inWindow ? '  ◀ đang chạy' : ''}`).join('\n'));
    }


    function startAutoFetch() {
        setInterval(checkFetchSchedule, 10000);
        fetchLog(`Khởi động: Fetch ${isFetchTaskEnabled() ? 'ON' : 'OFF'}`);
        tick();
        checkFetchSchedule();
        if (isFetchTaskEnabled()) void ensurePermission();
    }
    const fetchSettings = {
        get POLL_MIN_SECONDS() { return POLL_MIN_SECONDS; }, set POLL_MIN_SECONDS(v) { POLL_MIN_SECONDS = v; },
        get POLL_INTERVAL() { return POLL_INTERVAL; }, set POLL_INTERVAL(v) { POLL_INTERVAL = v; },
        get MIN_DURATION_SECONDS() { return MIN_DURATION_SECONDS; }, set MIN_DURATION_SECONDS(v) { MIN_DURATION_SECONDS = v; },
        get BURST_COUNT() { return BURST_COUNT; }, set BURST_COUNT(v) { BURST_COUNT = v; },
        get REST_MINUTES() { return REST_MINUTES; }, set REST_MINUTES(v) { REST_MINUTES = v; },
        get burstCheckCount() { return burstCheckCount; }, set burstCheckCount(v) { burstCheckCount = v; }
    };
    export { startAutoFetch, fetchSettings, POLL_MIN_STORAGE_KEY, EXCLUDED_TASK_L1_STORAGE_KEY,
        EXCLUDED_TASK_L1, BURST_KEY, REST_KEY, SCHEDULE_KEY, SCHEDULE_STATE_KEY,
        fetchLog, isBurstEnabled, isFetchTaskEnabled, setFetchActive, getFetchSchedule,
        updateScheduleButtonUI, checkFetchSchedule };
