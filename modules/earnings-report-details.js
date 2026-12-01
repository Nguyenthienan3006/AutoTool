import { PROJECT_ID, API_BASE, STATS_API_URL, EXTRA_HOURS_API_URL, findToken,
    reportGetJson, reportSleep } from './tbrain-auth-api.js';
    async function updateMyEarnings() {
        // [ĐÃ SỬA] Ô tiền cạnh nút Fetch dùng cách tính theo khoảng ngày của Report Details
        // (giờ cắt từ episodes của task delivered). Bấm vào ô để chọn from/to.
        // Hàm này vẫn được gọi mỗi 30s như cũ, nhưng chỉ tải lại API khi dữ liệu cũ hơn
        // REPORT_AUTO_REFRESH_MS (5 phút) và tab trình duyệt đang hiển thị.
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

        const text = timelineEl.textContent || '';
        const recordedPart = text.split('/')[0].trim();
        let totalMinutes = 0;

        const hourMatch = recordedPart.match(/(\d+)\s*h/);
        const minMatch = recordedPart.match(/(\d+)\s*min/);

        if (hourMatch) totalMinutes += parseInt(hourMatch[1], 10) * 60;
        if (minMatch) totalMinutes += parseInt(minMatch[1], 10);

        if (!hourMatch && !minMatch) {
            const titleText = timelineEl.getAttribute('title') || '';
            const timeMatch = titleText.match(/(\d+):(\d+):(\d+)/);
            if (timeMatch) {
                const h = parseInt(timeMatch[1], 10);
                const m = parseInt(timeMatch[2], 10);
                const sec = parseInt(timeMatch[3], 10);
                totalMinutes = h * 60 + m + sec / 60;
            }
        }

        return Math.round((totalMinutes / 60) * 50000);
    }

    function injectTimelineEarningsDisplay() {
        const timelineEl = document.querySelector('[data-testid="timeline-hours"]');
        if (timelineEl && !document.getElementById('tb-timeline-earnings')) {
            const earningsBadge = document.createElement('span');
            earningsBadge.id = 'tb-timeline-earnings';
            earningsBadge.className = 'ml-2 px-2 py-0.5 text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 rounded';
            earningsBadge.textContent = '💰 0 đ';
            timelineEl.insertAdjacentElement('afterend', earningsBadge);
        }

        const earningsBadge = document.getElementById('tb-timeline-earnings');
        if (earningsBadge) {
            const money = calculateEarningsFromTimeline();
            earningsBadge.textContent = `💰 ${money.toLocaleString('vi-VN')} đ`;
        }
    }




    // ==================== ADD-ON: REPORT DETAILS TAB (EPISODE-BASED REPORT) ====================
    // Luồng tính:
    //   1. /tasks (phân trang)            -> danh sách task (delivered / submitted / rework)
    //   2. /tasks/{taskId}                -> submission.id
    //   3. /submissions/{submissionId}    -> artifacts[].data.episodes
    //   4. Giờ cắt = Σ (end_seconds - start_seconds) -> giờ, tiền theo tháng / khoảng ngày
    // Chỉ task DELIVERED được tính tiền. Submitted / Rework hiển thị dạng "chờ duyệt" (tiền dự kiến).
    // Tổng quát: Total Hours = approvedSeconds (my-stats); Total Earnings = (approvedSeconds + extra-hours) × rate.
    const REPORT_TASKS_PAGE_SIZE = 20;
    const REPORT_MAX_PAGES = 200;
    const REPORT_RATE_PER_HOUR = 50000;
    const REPORT_CONCURRENCY = 3;                       // số task xử lý song song
    const REPORT_CACHE_KEY = 'tb_report_task_cut_cache_v1';
    const REPORT_CACHE_VERSION = 1;
    const REPORT_AUTO_REFRESH_MS = 5 * 60 * 1000;       // tự tải lại dữ liệu mỗi 5 phút (chỉ khi tab trình duyệt đang mở)
    const REPORT_MANUAL_STALE_MS = 60 * 1000;           // bấm "Tính toán" sẽ tải lại nếu dữ liệu cũ hơn 1 phút
    const REPORT_PAGE_SIZES = [10, 20, 50];
    const EARN_RANGE_KEY = 'tb_earnings_range_v1';
    // Ngày của task = createdAt theo giờ máy (VN) -> khớp cột CREATED trên TBrain.

    const reportState = {
        loading: false, loaded: false, error: null,
        progress: { phase: '', done: 0, total: 0 },
        approvedSeconds: null, bonusSeconds: 0,
        statusCounts: {},
        entries: [],            // { taskId, title, kind: 'delivered'|'submitted'|'rework', status, date, day, seconds }
        failed: [],
        mode: 'overview',       // 'overview' | 'range'
        rangeFrom: '', rangeTo: '',
        dayPage: 1, taskPage: 1, pageSize: 10,
        updatedAt: null, lastLoadAt: 0
    };

    // ---------- helpers ----------
    const reportEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const reportPad = n => String(n).padStart(2, '0');
    const reportHours = sec => { const m = Math.round((Number(sec) || 0) / 60); return `${Math.floor(m / 60)}h ${reportPad(m % 60)}m`; };
    const reportMoneyNum = sec => Math.round((Number(sec) || 0) / 3600 * REPORT_RATE_PER_HOUR);
    const reportMoney = sec => `${reportMoneyNum(sec).toLocaleString('vi-VN')} đ`;
    const reportDate = raw => { const d = raw ? new Date(raw) : null; return d && !isNaN(d.getTime()) ? d : null; };
    const reportDayKey = d => d ? `${d.getFullYear()}-${reportPad(d.getMonth() + 1)}-${reportPad(d.getDate())}` : 'unknown';
    const reportMonthOf = dayKey => dayKey === 'unknown' ? 'unknown' : dayKey.slice(0, 7);
    const reportMonthLabel = k => k === 'unknown' ? 'Không rõ ngày' : `Tháng ${Number(k.slice(5))}/${k.slice(0, 4)}`;
    const reportDayLabel = k => k === 'unknown' ? 'Không rõ ngày' : `${k.slice(8)}/${k.slice(5, 7)}/${k.slice(0, 4)}`;
    const REPORT_KIND_LABEL = { delivered: 'Delivered', submitted: 'Submitted', rework: 'Rework' };

    function reportKindOf(status) {
        const st = String(status || '').toLowerCase();
        if (st === 'delivered') return 'delivered';
        if (st === 'submitted') return 'submitted';
        if (st.includes('rework') || st.includes('revision')) return 'rework';
        return null;
    }

    function reportLoadCache() {
        try { const c = JSON.parse(localStorage.getItem(REPORT_CACHE_KEY)); return c && typeof c === 'object' ? c : {}; } catch (_) { return {}; }
    }
    function reportSaveCache(cache) {
        try { localStorage.setItem(REPORT_CACHE_KEY, JSON.stringify(cache)); } catch (_) { }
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

    // ---------- data ----------
    async function fetchAllProjectTasksForReport(token) {
        const allTasks = [];
        for (let page = 1; page <= REPORT_MAX_PAGES; page++) {
            const body = await reportGetJson(`${API_BASE}/api/v1/tasks?page=${page}&pageSize=${REPORT_TASKS_PAGE_SIZE}&projectId=${encodeURIComponent(PROJECT_ID)}`, token);
            const rows = Array.isArray(body?.data) ? body.data : [];
            allTasks.push(...rows);
            const total = Number(body?.pagination?.total);
            reportSetProgress('Đang tải danh sách task', allTasks.length, Number.isFinite(total) ? total : allTasks.length);
            if (rows.length < REPORT_TASKS_PAGE_SIZE || (Number.isFinite(total) && allTasks.length >= total)) break;
            await reportSleep(120);
        }
        return allTasks;
    }

    // taskId -> submission -> Σ thời lượng episodes
    // Delivered: dùng cache (không đổi nữa). Submitted/Rework: luôn tải mới vì submission còn thay đổi.
    async function reportFetchTaskCut(taskId, token, cache, useCache) {
        const cached = cache[taskId];
        if (useCache && cached && cached.v === REPORT_CACHE_VERSION) return cached;

        const task = await reportGetJson(`${API_BASE}/api/v1/tasks/${encodeURIComponent(taskId)}`, token);
        const submissionId = task?.submission?.id;
        let seconds = 0, title = task?.title || '';

        if (submissionId) {
            const sub = await reportGetJson(`${API_BASE}/api/v1/submissions/${encodeURIComponent(submissionId)}`, token);
            title = sub?.taskTitle || title;
            for (const artifact of (Array.isArray(sub?.artifacts) ? sub.artifacts : [])) {
                const eps = artifact?.data?.episodes;
                if (!Array.isArray(eps)) continue;
                for (const ep of eps) {
                    const start = Number(ep?.start_seconds), end = Number(ep?.end_seconds);
                    if (Number.isFinite(start) && Number.isFinite(end) && end > start) seconds += end - start;
                }
            }
        } else if (useCache) {
            throw new Error('Task không có submission');
        }

        const entry = { v: REPORT_CACHE_VERSION, submissionId: submissionId || null, title, createdAt: task?.createdAt || null, seconds };
        if (useCache) cache[taskId] = entry;
        return entry;
    }

    function reportSetProgress(phase, done, total) {
        reportState.progress = { phase, done, total };
        renderReportDetails(document.getElementById('tb-report-details-panel'));
        reportRenderEarnings();
    }

    async function loadReportDetails(force = false) {
        if (reportState.loading || (reportState.loaded && !force)) return;
        reportState.loading = true;
        reportState.error = null;
        reportSetProgress('Đang chuẩn bị', 0, 0);
        let ok = false;
        try {
            const candidate = findToken() || findToken(true);
            if (!candidate?.token) throw new Error('Không tìm thấy access token – hãy tải lại trang hoặc đăng nhập lại.');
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
            for (const t of tasks) { const st = String(t?.status || 'unknown').toLowerCase(); statusCounts[st] = (statusCounts[st] || 0) + 1; }
            reportState.statusCounts = statusCounts;

            const targets = tasks
                .map(t => ({ t, kind: reportKindOf(t?.status) }))
                .filter(x => x.kind && x.t?.id);

            const cache = reportLoadCache();
            const entries = [], failed = [];
            let done = 0;
            reportSetProgress('Đang tính giờ cắt từ episodes', 0, targets.length);
            await reportRunPool(targets, REPORT_CONCURRENCY, async ({ t, kind }) => {
                try {
                    const c = await reportFetchTaskCut(t.id, token, cache, kind === 'delivered');
                    const date = reportDate(t.createdAt || c.createdAt);
                    entries.push({ taskId: t.id, title: t.title || c.title, kind, status: String(t.status).toLowerCase(), date, day: reportDayKey(date), seconds: c.seconds });
                } catch (err) {
                    console.warn('[TBRAIN REPORT] Lỗi task', t.id, err.message);
                    failed.push(t.id);
                }
                done++;
                if (done % 3 === 0 || done === targets.length) reportSetProgress('Đang tính giờ cắt từ episodes', done, targets.length);
            });
            reportSaveCache(cache);

            entries.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
            Object.assign(reportState, { loaded: true, entries, failed, updatedAt: new Date() });
            if (!reportState.rangeFrom && !reportState.rangeTo) [reportState.rangeFrom, reportState.rangeTo] = reportPresetRange('thisMonth');
            ok = true;
        } catch (err) {
            console.error('[TBRAIN REPORT] Lỗi tải báo cáo:', err);
            reportState.error = err.message;
        } finally {
            reportState.loading = false;
            // Lỗi -> thử lại sau ~1 phút thay vì 5 phút
            reportState.lastLoadAt = ok ? Date.now() : Date.now() - REPORT_AUTO_REFRESH_MS + 60 * 1000;
            renderReportDetails(document.getElementById('tb-report-details-panel'));
            reportRenderEarnings();
        }
    }

    // ---------- aggregate ----------
    const reportOfKind = (list, kind) => list.filter(e => e.kind === kind);
    const reportSum = entries => entries.reduce((t, e) => ({ tasks: t.tasks + 1, seconds: t.seconds + e.seconds }), { tasks: 0, seconds: 0 });

    function reportGroup(entries, keyFn) {
        const map = new Map();
        for (const e of entries) {
            const k = keyFn(e.day);
            if (!map.has(k)) map.set(k, { key: k, tasks: 0, seconds: 0, pendingTasks: 0, pendingSeconds: 0 });
            const g = map.get(k);
            if (e.kind === 'delivered') { g.tasks++; g.seconds += e.seconds; }
            else { g.pendingTasks++; g.pendingSeconds += e.seconds; }
        }
        return [...map.values()].sort((a, b) => a.key === 'unknown' ? 1 : b.key === 'unknown' ? -1 : b.key.localeCompare(a.key));
    }

    function reportFilterByRange(from, to, list = reportState.entries) {
        return list.filter(e => e.day !== 'unknown' && (!from || e.day >= from) && (!to || e.day <= to));
    }

    function reportPresetRange(preset) {
        const today = new Date();
        const d = (y, m, day) => reportDayKey(new Date(y, m, day));
        const y = today.getFullYear(), m = today.getMonth();
        const presets = {
            today: [reportDayKey(today), reportDayKey(today)],
            last7: [d(y, m, today.getDate() - 6), reportDayKey(today)],
            thisMonth: [d(y, m, 1), d(y, m + 1, 0)],
            lastMonth: [d(y, m - 1, 1), d(y, m, 0)],
            all: ['', '']
        };
        return presets[preset] || presets.thisMonth;
    }

    function reportApplyPreset(preset) {
        [reportState.rangeFrom, reportState.rangeTo] = reportPresetRange(preset);
        reportState.dayPage = 1; reportState.taskPage = 1;
        renderReportDetails(document.getElementById('tb-report-details-panel'));
    }

    // ---------- render ----------
    function reportStatCard(label, value, sub, accent = '') {
        return `<div class="tbr-card ${accent}"><span class="tbr-card-label">${label}</span><strong class="tbr-card-value">${value}</strong><small class="tbr-card-sub">${sub}</small></div>`;
    }

    function reportPendingCards(list) {
        const sub = reportSum(reportOfKind(list, 'submitted'));
        const rw = reportSum(reportOfKind(list, 'rework'));
        return `
            <div class="tbr-cards tbr-cards-2">
                ${reportStatCard('Submitted · chờ duyệt', `${sub.tasks} task`, `${reportHours(sub.seconds)} · dự kiến ${reportMoney(sub.seconds)}`, 'is-sky')}
                ${reportStatCard('Rework · cần sửa lại', `${rw.tasks} task`, `${reportHours(rw.seconds)} · dự kiến ${reportMoney(rw.seconds)}`, 'is-rose')}
            </div>`;
    }

    function reportPager(kind, page, totalItems) {
        const size = reportState.pageSize;
        const pages = Math.max(1, Math.ceil(totalItems / size));
        if (totalItems === 0) return '';
        const from = (page - 1) * size + 1, to = Math.min(totalItems, page * size);
        return `
            <div class="tbr-pager">
                <span class="tbr-pager-info">${from}–${to} / ${totalItems}</span>
                <label class="tbr-pager-size">Hiển thị
                    <select data-tbr-pagesize="1">${REPORT_PAGE_SIZES.map(n => `<option value="${n}" ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select>
                </label>
                <div class="tbr-pager-btns">
                    <button type="button" data-tbr-page="${kind}:first" ${page <= 1 ? 'disabled' : ''} aria-label="Trang đầu">«</button>
                    <button type="button" data-tbr-page="${kind}:prev" ${page <= 1 ? 'disabled' : ''} aria-label="Trang trước">‹</button>
                    <span class="tbr-pager-cur">Trang ${page}/${pages}</span>
                    <button type="button" data-tbr-page="${kind}:next" ${page >= pages ? 'disabled' : ''} aria-label="Trang sau">›</button>
                    <button type="button" data-tbr-page="${kind}:last" ${page >= pages ? 'disabled' : ''} aria-label="Trang cuối">»</button>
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
        const delivered = reportOfKind(s.entries, 'delivered');
        const sum = reportSum(delivered);
        const months = reportGroup(delivered, reportMonthOf);
        const maxSec = Math.max(1, ...months.map(r => r.seconds));
        const approved = s.approvedSeconds;
        const diff = approved == null ? null : sum.seconds - approved;
        const diffText = approved == null ? 'Không lấy được my-stats'
            : Math.abs(diff) < 60 ? '✓ Khớp với giờ cắt từ episodes'
                : `Giờ cắt từ episodes: ${reportHours(sum.seconds)} (${diff > 0 ? '+' : '−'}${reportHours(Math.abs(diff))})`;
        const thisMonth = reportMonthOf(reportDayKey(new Date()));

        const statusPills = Object.entries(s.statusCounts).sort((a, b) => b[1] - a[1])
            .map(([st, n]) => `<span class="tbr-pill ${st === 'delivered' ? 'is-ok' : ''}">${reportEsc(st)} <b>${n}</b></span>`).join('');

        const rows = months.map(r => `
            <tr>
                <td class="tbr-strong">${reportEsc(reportMonthLabel(r.key))}</td>
                <td class="tbr-num">${r.tasks}</td>
                <td class="tbr-num">${reportHours(r.seconds)}</td>
                <td class="tbr-num tbr-money">${reportMoney(r.seconds)}</td>
                <td class="tbr-bar-cell"><div class="tbr-bar"><span style="width:${(r.seconds / maxSec * 100).toFixed(1)}%"></span></div></td>
            </tr>`).join('');

        return `
            <div class="tbr-cards">
                ${reportStatCard('Total Hours', approved == null ? '—' : reportHours(approved), diffText, 'is-blue')}
                ${reportStatCard('Total Earnings', approved == null ? '—' : reportMoney(approved + s.bonusSeconds), `Gồm bonus ${reportHours(s.bonusSeconds)} · ${REPORT_RATE_PER_HOUR.toLocaleString('vi-VN')} đ/h`, 'is-green')}
                ${reportStatCard('Delivered Tasks', delivered.length, 'Task đã được tính tiền', 'is-violet')}
                ${reportStatCard('Tháng này', reportMoney(reportSum(delivered.filter(e => reportMonthOf(e.day) === thisMonth)).seconds), 'Tính từ giờ cắt episodes', 'is-amber')}
            </div>
            ${reportPendingCards(s.entries)}
            <div class="tbr-pills">${statusPills || ''}</div>
            <div class="tbr-table-card">
                <div class="tbr-table-head"><span>Thống kê theo tháng</span><small>Tiền = giờ cắt × ${REPORT_RATE_PER_HOUR.toLocaleString('vi-VN')} đ</small></div>
                <div class="tbr-scroll">
                    <table class="tbr-table">
                        <thead><tr><th>Tháng</th><th class="tbr-num">Tasks</th><th class="tbr-num">Giờ cắt</th><th class="tbr-num">Thu nhập</th><th>Tỷ trọng</th></tr></thead>
                        <tbody>${rows || '<tr><td colspan="5" class="tbr-empty">Chưa có task delivered.</td></tr>'}</tbody>
                        <tfoot><tr><td>Tổng</td><td class="tbr-num">${sum.tasks}</td><td class="tbr-num">${reportHours(sum.seconds)}</td><td class="tbr-num">${reportMoney(sum.seconds)}</td><td></td></tr></tfoot>
                    </table>
                </div>
            </div>`;
    }

    function reportRenderRange() {
        const s = reportState;
        const list = reportFilterByRange(s.rangeFrom, s.rangeTo);
        const delivered = reportOfKind(list, 'delivered');
        const sum = reportSum(delivered);
        const days = reportGroup(list, k => k);
        const maxSec = Math.max(1, ...days.map(r => r.seconds));
        const presetBtn = (id, label) => `<button type="button" class="tbr-chip" data-tbr-preset="${id}">${label}</button>`;

        const dayPage = reportPageSlice(days, 'dayPage');
        const taskPage = reportPageSlice(list, 'taskPage');

        const dayRows = dayPage.rows.map(r => `
            <tr>
                <td class="tbr-strong">${reportDayLabel(r.key)}</td>
                <td class="tbr-num">${r.tasks}</td>
                <td class="tbr-num">${reportHours(r.seconds)}</td>
                <td class="tbr-num tbr-money">${reportMoney(r.seconds)}</td>
                <td class="tbr-num tbr-muted">${r.pendingTasks ? `${r.pendingTasks} task · ${reportHours(r.pendingSeconds)}` : '—'}</td>
                <td class="tbr-bar-cell"><div class="tbr-bar"><span style="width:${(r.seconds / maxSec * 100).toFixed(1)}%"></span></div></td>
            </tr>`).join('');

        const taskRows = taskPage.rows.map(e => `
            <tr>
                <td>${reportDayLabel(e.day)}</td>
                <td class="tbr-title" title="${reportEsc(e.taskId)}">${reportEsc(e.title || e.taskId)}</td>
                <td><span class="tbr-status is-${e.kind}">${REPORT_KIND_LABEL[e.kind]}</span></td>
                <td class="tbr-num">${reportHours(e.seconds)}</td>
                <td class="tbr-num ${e.kind === 'delivered' ? 'tbr-money' : 'tbr-muted'}" ${e.kind === 'delivered' ? '' : 'title="Tiền dự kiến, chưa được tính"'}>${e.kind === 'delivered' ? '' : '~'}${reportMoney(e.seconds)}</td>
            </tr>`).join('');

        const daysCount = s.rangeFrom && s.rangeTo
            ? Math.max(1, Math.round((new Date(`${s.rangeTo}T00:00:00`) - new Date(`${s.rangeFrom}T00:00:00`)) / 864e5) + 1) : null;

        return `
            <div class="tbr-range-bar">
                <label class="tbr-field"><span>Từ ngày</span><input type="date" id="tbr-from" value="${reportEsc(s.rangeFrom)}"></label>
                <label class="tbr-field"><span>Đến ngày</span><input type="date" id="tbr-to" value="${reportEsc(s.rangeTo)}"></label>
                <button type="button" class="tbr-btn tbr-btn-primary" data-tbr-action="apply-range">Thống kê</button>
                <div class="tbr-chips">
                    ${presetBtn('today', 'Hôm nay')}${presetBtn('last7', '7 ngày')}${presetBtn('thisMonth', 'Tháng này')}${presetBtn('lastMonth', 'Tháng trước')}${presetBtn('all', 'Tất cả')}
                </div>
            </div>
            <div class="tbr-range-caption">${s.rangeFrom || s.rangeTo
                ? `Khoảng: <b>${s.rangeFrom ? reportDayLabel(s.rangeFrom) : '…'}</b> → <b>${s.rangeTo ? reportDayLabel(s.rangeTo) : '…'}</b>${daysCount ? ` · ${daysCount} ngày` : ''}`
                : 'Toàn bộ thời gian'}</div>
            <div class="tbr-cards">
                ${reportStatCard('Giờ cắt', reportHours(sum.seconds), `${(sum.seconds / 3600).toFixed(2)} giờ`, 'is-blue')}
                ${reportStatCard('Thu nhập', reportMoney(sum.seconds), `${REPORT_RATE_PER_HOUR.toLocaleString('vi-VN')} đ/h`, 'is-green')}
                ${reportStatCard('Delivered', sum.tasks, 'Task delivered trong khoảng', 'is-violet')}
                ${reportStatCard('TB / ngày', daysCount ? reportHours(sum.seconds / daysCount) : '—', daysCount ? reportMoney(sum.seconds / daysCount) : 'Chọn đủ from/to', 'is-amber')}
            </div>
            ${reportPendingCards(list)}
            <div class="tbr-table-card">
                <div class="tbr-table-head"><span>Theo ngày</span><small>${days.length} ngày có dữ liệu</small></div>
                <div class="tbr-scroll">
                    <table class="tbr-table">
                        <thead><tr><th>Ngày</th><th class="tbr-num">Delivered</th><th class="tbr-num">Giờ cắt</th><th class="tbr-num">Thu nhập</th><th class="tbr-num">Submitted / Rework</th><th>Tỷ trọng</th></tr></thead>
                        <tbody>${dayRows || '<tr><td colspan="6" class="tbr-empty">Không có task nào trong khoảng này.</td></tr>'}</tbody>
                    </table>
                </div>
                ${reportPager('day', dayPage.page, days.length)}
            </div>
            <div class="tbr-table-card">
                <div class="tbr-table-head"><span>Chi tiết task</span><small>${list.length} task</small></div>
                <div class="tbr-scroll">
                    <table class="tbr-table">
                        <thead><tr><th>Ngày</th><th>Task</th><th>Trạng thái</th><th class="tbr-num">Giờ cắt</th><th class="tbr-num">Thu nhập</th></tr></thead>
                        <tbody>${taskRows || '<tr><td colspan="5" class="tbr-empty">—</td></tr>'}</tbody>
                    </table>
                </div>
                ${reportPager('task', taskPage.page, list.length)}
            </div>`;
    }

    function reportBindPanel(panel) {
        if (panel.dataset.tbrBound) return;
        panel.dataset.tbrBound = 'true';
        panel.addEventListener('click', event => {
            const el = event.target?.closest?.('[data-tbr-action], [data-tbr-preset], [data-tbr-mode], [data-tbr-page]');
            if (!el || !panel.contains(el) || el.disabled) return;
            if (el.dataset.tbrMode) {
                reportState.mode = el.dataset.tbrMode;
                renderReportDetails(panel);
            } else if (el.dataset.tbrPreset) {
                reportApplyPreset(el.dataset.tbrPreset);
            } else if (el.dataset.tbrPage) {
                const [kind, dir] = el.dataset.tbrPage.split(':');
                const key = kind === 'day' ? 'dayPage' : 'taskPage';
                const cur = reportState[key];
                reportState[key] = dir === 'first' ? 1 : dir === 'prev' ? cur - 1 : dir === 'next' ? cur + 1 : Infinity;
                renderReportDetails(panel);   // reportPageSlice tự kẹp trang về khoảng hợp lệ
            } else if (el.dataset.tbrAction === 'refresh') {
                void loadReportDetails(true);
            } else if (el.dataset.tbrAction === 'clear-cache') {
                localStorage.removeItem(REPORT_CACHE_KEY);
                void loadReportDetails(true);
            } else if (el.dataset.tbrAction === 'apply-range') {
                const from = panel.querySelector('#tbr-from')?.value || '';
                const to = panel.querySelector('#tbr-to')?.value || '';
                if (from && to && from > to) { reportState.rangeFrom = to; reportState.rangeTo = from; }
                else { reportState.rangeFrom = from; reportState.rangeTo = to; }
                reportState.dayPage = 1; reportState.taskPage = 1;
                renderReportDetails(panel);
            }
        });
        panel.addEventListener('change', event => {
            if (!event.target?.matches?.('[data-tbr-pagesize]')) return;
            const n = parseInt(event.target.value, 10);
            reportState.pageSize = REPORT_PAGE_SIZES.includes(n) ? n : 10;
            reportState.dayPage = 1; reportState.taskPage = 1;
            renderReportDetails(panel);
        });
        panel.addEventListener('keydown', event => {
            if (event.key === 'Enter' && event.target?.matches?.('#tbr-from, #tbr-to')) {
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
                    <div class="tbr-subtitle">${s.updatedAt ? `Cập nhật ${s.updatedAt.toLocaleString('vi-VN')} · tự cập nhật mỗi ${REPORT_AUTO_REFRESH_MS / 60000} phút` : 'Thống kê giờ cắt & thu nhập từ task delivered'}</div>
                </div>
                <div class="tbr-header-actions">
                    <div class="tbr-seg" role="tablist">
                        <button type="button" data-tbr-mode="overview" class="${s.mode === 'overview' ? 'is-active' : ''}">Tổng quát</button>
                        <button type="button" data-tbr-mode="range" class="${s.mode === 'range' ? 'is-active' : ''}">Theo khoảng ngày</button>
                    </div>
                    <button type="button" class="tbr-btn" data-tbr-action="refresh" ${s.loading ? 'disabled' : ''}>${s.loading ? '⏳' : '↻'} Refresh</button>
                    <button type="button" class="tbr-btn tbr-btn-ghost" data-tbr-action="clear-cache" title="Xóa giờ cắt đã lưu của task delivered và tính lại toàn bộ" ${s.loading ? 'disabled' : ''}>Xóa cache</button>
                </div>
            </div>`;

        const progress = s.loading ? `
            <div class="tbr-progress">
                <div class="tbr-progress-text"><span>${reportEsc(p.phase)}</span><span>${p.total ? `${p.done}/${p.total} · ${pct}%` : ''}</span></div>
                <div class="tbr-progress-track"><span style="width:${p.total ? pct : 8}%"></span></div>
            </div>` : '';

        const errorBox = s.error ? `<div class="tbr-alert is-error">❌ ${reportEsc(s.error)}</div>` : '';
        const failedBox = s.failed.length ? `<div class="tbr-alert is-warn">⚠️ ${s.failed.length} task không lấy được submission, chưa được tính. Bấm Refresh để thử lại.</div>` : '';

        let body = '';
        if (s.loaded) body = s.mode === 'range' ? reportRenderRange() : reportRenderOverview();
        else if (!s.loading && !s.error) body = '<div class="tbr-empty-state">Mở tab để bắt đầu tải dữ liệu…</div>';

        panel.innerHTML = `<div class="tbr-wrap">${header}${progress}${errorBox}${failedBox}${body}
            <div class="tbr-footnote">Giờ cắt = Σ (end_seconds − start_seconds) của các episode trong submission. Ngày của task = ngày tạo (createdAt) theo giờ máy, giống cột CREATED trên TBrain. Chỉ task Delivered được tính tiền; Submitted/Rework là tiền dự kiến.</div></div>`;
    }

    // ---------- Ô TIỀN CẠNH NÚT FETCH: tính theo khoảng ngày ----------
    function reportLoadEarnRange() {
        try {
            const r = JSON.parse(localStorage.getItem(EARN_RANGE_KEY));
            if (r && typeof r === 'object') return { preset: r.preset || 'thisMonth', from: r.from || '', to: r.to || '' };
        } catch (_) { }
        return { preset: 'thisMonth', from: '', to: '' };
    }
    function reportSaveEarnRange(r) { try { localStorage.setItem(EARN_RANGE_KEY, JSON.stringify(r)); } catch (_) { } }

    // Preset (Tháng này, 7 ngày...) được tính lại theo ngày hiện tại -> sang tháng mới tự chuyển.
    function reportEarnRangeResolved() {
        const r = reportLoadEarnRange();
        if (r.preset === 'custom') return { ...r };
        const [from, to] = reportPresetRange(r.preset);
        return { ...r, from, to };
    }

    const EARN_PRESET_LABEL = { today: 'Hôm nay', last7: '7 ngày', thisMonth: 'Tháng này', lastMonth: 'Tháng trước', all: 'Tất cả', custom: 'Tùy chọn' };

    function reportEarnRangeText(r) {
        if (!r.from && !r.to) return 'Toàn bộ thời gian';
        return `${r.from ? reportDayLabel(r.from) : '…'} → ${r.to ? reportDayLabel(r.to) : '…'}`;
    }

    function injectEarningsPopoverStyles() {
        if (document.getElementById('tbr-earn-style')) return;
        const style = document.createElement('style');
        style.id = 'tbr-earn-style';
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
        const card = document.getElementById('tb-earnings-card');
        const wrapper = document.getElementById('tb-fetch-control-wrapper');
        if (!card || !wrapper || card.dataset.tbrEnhanced) return;
        card.dataset.tbrEnhanced = 'true';
        injectEarningsPopoverStyles();
        card.classList.add('tbr-earn-enhanced');
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-haspopup', 'dialog');

        const tag = document.createElement('span');
        tag.className = 'tbr-earn-tag';
        const caret = document.createElement('span');
        caret.className = 'tbr-earn-caret';
        caret.textContent = '▼';
        card.appendChild(tag);
        card.appendChild(caret);

        const pop = document.createElement('div');
        pop.id = 'tbr-earn-pop';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', 'Thu nhập theo khoảng ngày');
        wrapper.appendChild(pop);

        const toggle = open => {
            const willOpen = open ?? !pop.classList.contains('is-open');
            pop.classList.toggle('is-open', willOpen);
            card.setAttribute('aria-expanded', String(willOpen));
            if (willOpen) reportRenderEarnings(true);
        };
        card.addEventListener('click', event => { event.stopPropagation(); toggle(); });
        card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } });
        pop.addEventListener('click', event => {
            event.stopPropagation();
            const chip = event.target?.closest?.('[data-tbr-ep-preset]');
            if (chip) {
                const [from, to] = reportPresetRange(chip.dataset.tbrEpPreset);
                reportSaveEarnRange({ preset: chip.dataset.tbrEpPreset, from, to });
                reportRenderEarnings(true);
                return;
            }
            if (event.target?.closest?.('[data-tbr-ep-calc]')) {
                let from = pop.querySelector('#tbr-ep-from')?.value || '';
                let to = pop.querySelector('#tbr-ep-to')?.value || '';
                if (from && to && from > to) [from, to] = [to, from];
                const cur = reportEarnRangeResolved();
                const preset = (from === cur.from && to === cur.to) ? cur.preset : 'custom';
                reportSaveEarnRange({ preset, from, to });
                reportRenderEarnings(true);
                // Dữ liệu cũ hơn 1 phút -> tải lại (nhanh nhờ cache task delivered); ngược lại tính ngay từ dữ liệu sẵn có
                if (!reportState.loaded || Date.now() - reportState.lastLoadAt > REPORT_MANUAL_STALE_MS) void loadReportDetails(true);
            }
        });
        pop.addEventListener('keydown', event => {
            if (event.key === 'Escape') toggle(false);
            if (event.key === 'Enter' && event.target?.matches?.('input[type="date"]')) { event.preventDefault(); pop.querySelector('[data-tbr-ep-calc]')?.click(); }
        });
        document.addEventListener('click', event => {
            if (pop.classList.contains('is-open') && !pop.contains(event.target) && !card.contains(event.target)) toggle(false);
        });
    }

    // fullPopover = true: vẽ lại cả form (chỉ khi mở / đổi khoảng). false: chỉ cập nhật số liệu, không đè giá trị đang nhập.
    function reportRenderEarnings(fullPopover = false) {
        const display = document.getElementById('tb-earnings-display');
        const card = document.getElementById('tb-earnings-card');
        if (!display || !card) return;
        const s = reportState;
        const r = reportEarnRangeResolved();
        const list = s.loaded ? reportFilterByRange(r.from, r.to) : [];
        const del = reportSum(reportOfKind(list, 'delivered'));
        const pend = reportSum(list.filter(e => e.kind !== 'delivered'));

        if (s.loaded) display.textContent = `💰 ${reportMoney(del.seconds)}${s.loading ? ' ⏳' : ''}`;
        else display.textContent = s.error ? '💰 lỗi' : '💰 ⏳';
        const tag = card.querySelector('.tbr-earn-tag');
        if (tag) tag.textContent = EARN_PRESET_LABEL[r.preset] === 'Tùy chọn' ? reportEarnRangeText(r) : EARN_PRESET_LABEL[r.preset];
        card.title = `${reportEarnRangeText(r)}\nGiờ cắt: ${reportHours(del.seconds)} · ${del.tasks} task delivered\nBấm để đổi khoảng ngày`;

        const pop = document.getElementById('tbr-earn-pop');
        if (!pop || !pop.classList.contains('is-open')) return;

        const resultHtml = `
            <div class="tbr-ep-result">
                <span>Thu nhập</span><b class="is-money">${s.loaded ? reportMoney(del.seconds) : '—'}</b>
                <span>Giờ cắt</span><b>${s.loaded ? `${reportHours(del.seconds)} (${(del.seconds / 3600).toFixed(2)}h)` : '—'}</b>
                <span>Task delivered</span><b>${s.loaded ? del.tasks : '—'}</b>
                <span>Submitted / Rework</span><b>${s.loaded ? `${pend.tasks} task · ~${reportMoney(pend.seconds)}` : '—'}</b>
            </div>
            ${s.error ? `<div class="tbr-ep-err">❌ ${reportEsc(s.error)}</div>` : ''}
            <div class="tbr-ep-note">${s.loading
                ? `⏳ ${reportEsc(s.progress.phase)}${s.progress.total ? ` ${s.progress.done}/${s.progress.total}` : ''}`
                : s.updatedAt ? `Cập nhật ${s.updatedAt.toLocaleTimeString('vi-VN')} · tự cập nhật mỗi ${REPORT_AUTO_REFRESH_MS / 60000} phút` : ''}</div>`;

        const resultBox = pop.querySelector('.tbr-ep-dyn');
        if (!fullPopover && resultBox) {
            resultBox.innerHTML = resultHtml;
            const btn = pop.querySelector('[data-tbr-ep-calc]');
            if (btn) { btn.disabled = s.loading; btn.textContent = s.loading ? '⏳ Đang tính...' : 'Tính toán'; }
            return;
        }

        const chip = (id) => `<button type="button" class="tbr-ep-chip ${r.preset === id ? 'is-active' : ''}" data-tbr-ep-preset="${id}">${EARN_PRESET_LABEL[id]}</button>`;
        pop.innerHTML = `
            <div class="tbr-ep-title">Thu nhập theo khoảng ngày</div>
            <div class="tbr-ep-chips">${chip('today')}${chip('last7')}${chip('thisMonth')}${chip('lastMonth')}${chip('all')}</div>
            <div class="tbr-ep-row">
                <label>Từ ngày<input type="date" id="tbr-ep-from" value="${reportEsc(r.from)}"></label>
                <label>Đến ngày<input type="date" id="tbr-ep-to" value="${reportEsc(r.to)}"></label>
            </div>
            <button type="button" class="tbr-ep-calc" data-tbr-ep-calc="1" ${s.loading ? 'disabled' : ''}>${s.loading ? '⏳ Đang tính...' : 'Tính toán'}</button>
            <div class="tbr-ep-dyn">${resultHtml}</div>`;
    }

    function injectReportDetailsStyles() {
        if (document.getElementById('tb-report-details-style')) return;
        const style = document.createElement('style');
        style.id = 'tb-report-details-style';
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
        tablist.querySelectorAll('[role="tab"]').forEach(item => {
            const active = item === tab;
            item.setAttribute('aria-selected', String(active));
            item.setAttribute('tabindex', active ? '0' : '-1');
            item.classList.toggle('border-brand-blue', active);
            item.classList.toggle('font-medium', active);
            item.classList.toggle('text-fg', active);
            item.classList.toggle('border-transparent', !active);
            item.classList.toggle('text-fg-muted', !active);
        });
        // Chỉ ẩn các panel gốc khi custom tab đang mở. Khi quay lại tab gốc,
        // restoreNativeReportPanels() sẽ khôi phục panel tương ứng với tab được chọn.
        tablist.parentElement?.querySelectorAll('[role="tabpanel"]').forEach(item => {
            item.hidden = item !== panel;
            item.style.display = item === panel ? '' : 'none';
        });
        panel.hidden = false;
        panel.style.display = '';

        // [ĐÃ SỬA] render state hiện tại + tải dữ liệu thật (lần đầu), sau đó dùng nút Refresh
        renderReportDetails(panel);
        void loadReportDetails();
    }

    function restoreNativeReportPanels(tablist) {
        if (!tablist) return;
        const selectedTab = Array.from(tablist.querySelectorAll('[role="tab"]'))
            .find(item => item.id !== 'tb-report-details-tab' && item.getAttribute('aria-selected') === 'true');
        const selectedPanelId = selectedTab?.getAttribute('aria-controls');
        const customPanel = document.getElementById('tb-report-details-panel');
        if (customPanel) {
            customPanel.hidden = true;
            customPanel.style.display = 'none';
        }

        // Khôi phục đúng panel gốc theo aria-controls, không để trạng thái hidden
        // do lần mở Report Details trước đó khóa các tab khác.
        const panelRoot = tablist.parentElement;
        panelRoot?.querySelectorAll('[role="tabpanel"]').forEach(panel => {
            if (panel.id === 'tb-report-details-panel') return;
            const active = !!selectedPanelId && panel.id === selectedPanelId;
            panel.hidden = !active;
            panel.style.display = active ? '' : 'none';
        });
    }

    function injectReportDetailsTab() {
        const reportTab = document.querySelector('[data-testid="my-project-tab-reports"]');
        const tablist = reportTab?.closest('[role="tablist"]');
        if (!reportTab || !tablist) return;
        injectReportDetailsStyles();
        if (!tablist.dataset.tbReportDetailsBound) {
            tablist.dataset.tbReportDetailsBound = 'true';
            tablist.addEventListener('click', event => {
                const clickedTab = event.target?.closest?.('[role="tab"]');
                if (clickedTab && clickedTab.id !== 'tb-report-details-tab') {
                    // Đợi React xử lý click và cập nhật aria-selected/aria-controls trước,
                    // sau đó mới đồng bộ lại các panel gốc.
                    setTimeout(() => restoreNativeReportPanels(tablist), 0);
                }
            }, true);
        }

        let detailsTab = document.getElementById('tb-report-details-tab');
        if (!detailsTab) {
            detailsTab = document.createElement('button');
            detailsTab.id = 'tb-report-details-tab';
            detailsTab.type = 'button';
            detailsTab.setAttribute('role', 'tab');
            detailsTab.setAttribute('data-tab-id', 'report-details');
            detailsTab.setAttribute('data-testid', 'my-project-tab-report-details');
            detailsTab.setAttribute('aria-selected', 'false');
            detailsTab.setAttribute('tabindex', '-1');
            detailsTab.className = 'mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors border-transparent text-fg-muted hover:text-fg';
            detailsTab.textContent = 'Report Details';
            detailsTab.addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();
                const currentPanel = document.getElementById('tb-report-details-panel');
                showReportDetailsTab(detailsTab, currentPanel);
            });
            reportTab.insertAdjacentElement('afterend', detailsTab);
        } else if (detailsTab.previousElementSibling !== reportTab) {
            reportTab.insertAdjacentElement('afterend', detailsTab);
        }

        let panel = document.getElementById('tb-report-details-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'tb-report-details-panel';
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', 'tb-report-details-tab');
            panel.hidden = true;
            panel.style.display = 'none';
            renderReportDetails(panel); // [ĐÃ SỬA] thay cho bảng mock

            const reportPanelId = reportTab.getAttribute('aria-controls');
            const reportPanel = reportPanelId ? document.getElementById(reportPanelId) : null;
            if (reportPanel?.parentElement) reportPanel.insertAdjacentElement('afterend', panel);
            else {
                const panelContainer = document.querySelector('[role="tabpanel"]')?.parentElement;
                if (panelContainer) panelContainer.appendChild(panel);
            }
        }
    }
    // ==================== END ADD-ON: REPORT DETAILS TAB ====================

    function startEarningsReportDetails() {
        setInterval(injectTimelineEarningsDisplay, 1000);
        setInterval(injectReportDetailsTab, 500);
    }
    export { startEarningsReportDetails, updateMyEarnings, reportKindOf,
        REPORT_MAX_PAGES, REPORT_TASKS_PAGE_SIZE };
