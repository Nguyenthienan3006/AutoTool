import { PROJECT_ID, API_BASE, CLICK_URL, log, findToken, beep,
    showInPageNotification, ensurePermission, getTaskId, reportGetJson, reportSleep } from './tbrain-auth-api.js';
import { REPORT_MAX_PAGES, REPORT_TASKS_PAGE_SIZE, reportKindOf } from './earnings-report-details.js';
    const REWORK_POLL_INTERVAL = 3 * 60 * 1000;
    const REWORK_STORAGE_PREFIX = 'tb_rework_state_v1:';
    let reworkAccount = null;
    let reworkPrevious = null;

    async function fetchReworkTasks(token) {
        const tasks = [];
        for (let page = 1; page <= REPORT_MAX_PAGES; page++) {
            const body = await reportGetJson(`${API_BASE}/api/v1/tasks?page=${page}&pageSize=${REPORT_TASKS_PAGE_SIZE}&projectId=${encodeURIComponent(PROJECT_ID)}`, token);
            if (!Array.isArray(body?.data)) throw new Error('Invalid task list');
            tasks.push(...body.data);
            const total = body.pagination?.total == null ? null : Number(body.pagination.total);
            if (Number.isFinite(total) && tasks.length >= total) return tasks;
            if (body.data.length < REPORT_TASKS_PAGE_SIZE) {
                if (Number.isFinite(total) && tasks.length < total) throw new Error('Incomplete task list');
                return tasks;
            }
            if (page < REPORT_MAX_PAGES) await reportSleep(120);
        }
        throw new Error('Task list exceeds page limit');
    }

    async function notifyReworkTasks(tasks) {
        if (!tasks.length) return;
        const detectedAt = new Date();
        beep();
        const notifications = tasks.map(task => ({
            task,
            title: "Task cần Rework",
            body: `${task.title || task.id}\nID: ${task.id}\nPhát hiện: ${detectedAt.toLocaleString('vi-VN')}`,
            tag: `tbrain-rework-${task.id}`
        }));
        notifications.forEach(({ title, body }) => showInPageNotification(title, body, "rework"));

        if (!(await ensurePermission())) {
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
                notification.onclick = event => {
                    event.preventDefault();
                    window.open(CLICK_URL, "_blank");
                    try { window.focus(); } catch (_) { }
                    notification.close();
                };
            } catch (error) {
                console.warn('[TBRAIN REWORK] Không thể hiển thị thông báo:', error.message);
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
                } catch (_) { }
            }
            const tasks = await fetchReworkTasks(candidate.token);
            const current = new Map();
            for (const task of tasks) {
                const id = getTaskId(task);
                if (id && reportKindOf(task.status) === 'rework') current.set(id, { id, title: task.title || '' });
            }
            const fresh = [...current.values()].filter(task => !reworkPrevious || !reworkPrevious.has(task.id));
            reworkPrevious = new Set(current.keys());
            if (storageKey) {
                try { localStorage.setItem(storageKey, JSON.stringify([...reworkPrevious])); } catch (_) { }
            }
            void notifyReworkTasks(fresh).catch(error => console.warn('[TBRAIN REWORK] Không thể thông báo:', error.message));
        } catch (error) {
            console.warn('[TBRAIN REWORK] Không thể kiểm tra task:', error.message);
        }
    }

    async function scheduleReworkCheck() {
        try { await checkReworkTasks(); }
        finally { setTimeout(scheduleReworkCheck, REWORK_POLL_INTERVAL); }
    }

export function startTaskReworkNotifications() { void scheduleReworkCheck(); }
