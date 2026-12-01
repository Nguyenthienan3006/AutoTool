import { startWorkOverviewCharts } from '../modules/work-overview-charts.js';

const result = document.getElementById('result');
const cacheKey = 'tb_work_overview_tasks_v2';
const authKey = 'tb-work-test-auth';
const saved = new Map([cacheKey, authKey].map(key => [key, localStorage.getItem(key)]));
const originalFetch = window.fetch;
const originalOverflow = document.body.style.overflow;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let malformedList = false;
let failingTask = false;
let requestCount = 0;

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

async function until(predicate, message) {
    for (let i = 0; i < 150; i++) {
        if (predicate()) return;
        await wait(20);
    }
    throw new Error(message);
}

try {
    localStorage.removeItem(cacheKey);
    localStorage.setItem(authKey, 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ0ZXN0In0.xxxxxx');
    const now = new Date().toISOString();
    window.fetch = async url => {
        requestCount++;
        const path = new URL(url).pathname;
        let payload;
        if (path === '/api/v1/tasks/my-stats') payload = { approvedSeconds: 7200 };
        else if (path === '/api/v1/tasks') payload = malformedList ? { data: [] } : {
            data: [
                { id: 'delivered', createdAt: now, status: 'delivered' },
                { id: 'rework', createdAt: now, status: 'rework' },
                ...(failingTask ? [{ id: 'broken', createdAt: now, status: 'delivered' }] : [])
            ],
            pagination: { total: failingTask ? 3 : 2 }
        };
        else if (path === '/api/v1/tasks/delivered') payload = { submission: { id: 'sub-delivered' } };
        else if (path === '/api/v1/tasks/rework') payload = { submission: { id: 'sub-rework' } };
        else if (path === '/api/v1/submissions/sub-delivered') payload = {
            artifacts: [{ data: { episodes: [{ start_seconds: 0, end_seconds: 3600 }] } }]
        };
        else if (path === '/api/v1/submissions/sub-rework') payload = {
            artifacts: [{ data: { episodes: [{ start_seconds: 0, end_seconds: 1800 }] } }]
        };
        else if (path === '/api/v1/tasks/broken') return new Response('', { status: 404 });
        else throw new Error('Unexpected API request: ' + path);
        return new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };

    startWorkOverviewCharts();
    const button = document.getElementById('custom-work-time-btn');
    const overlay = document.getElementById('custom-work-time-overlay');
    assert(button && !overlay.classList.contains('show'), 'Sidebar button or closed popup missing');
    assert(requestCount === 0, 'Work overview loaded data before opening');
    button.click();
    assert(overlay.classList.contains('show'), 'Sidebar button did not open popup');
    await until(() => document.getElementById('work-time-all').textContent === '1 h 30 min' &&
        document.getElementById('work-time-current').textContent === '2 h 0 min', 'Overview totals did not load');
    assert(document.getElementById('work-money-all').textContent === '75.000 đ', 'All-status earnings incorrect');
    assert(document.getElementById('work-money-current').textContent === '100.000 đ', 'Approved earnings incorrect');
    assert(document.getElementById('work-chart-total').textContent === '75.000 đ', '30-day chart total incorrect');
    assert(document.querySelectorAll('#work-chart-svg rect[data-i]').length === 30, 'Chart does not contain 30 days');
    assert(Object.keys(JSON.parse(localStorage.getItem(cacheKey)).tasks).length === 2, 'Task cache missing');

    malformedList = true;
    await window.WorkOverview.refreshPeriods();
    assert(document.getElementById('work-sync-status').textContent.includes('Lỗi'), 'Invalid task list was not reported');
    assert(Object.keys(JSON.parse(localStorage.getItem(cacheKey)).tasks).length === 2, 'Invalid list removed cached tasks');

    malformedList = false;
    failingTask = true;
    await window.WorkOverview.refreshPeriods();
    assert(document.getElementById('work-sync-status').textContent.includes('Không tải được 1 task'), 'Task failure was not reported');
    assert(JSON.parse(localStorage.getItem(cacheKey)).pending.some(task => task.id === 'broken'), 'Failed task was not kept for retry');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(!overlay.classList.contains('show'), 'Escape did not close the popup');
    result.textContent = 'PASS: sidebar, totals, chart, cache protection, retryable task failure, close';
    result.dataset.status = 'pass';
} catch (error) {
    result.textContent = `FAIL: ${error.message}`;
    result.dataset.status = 'fail';
    console.error(error);
} finally {
    window.WorkOverview?.stop();
    window.WorkOverview?._cleanup();
    document.getElementById('custom-work-time-btn')?.remove();
    document.getElementById('custom-work-time-overlay')?.remove();
    document.getElementById('custom-work-time-style')?.remove();
    delete window.WorkOverview;
    window.fetch = originalFetch;
    document.body.style.overflow = originalOverflow;
    for (const [key, value] of saved) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    }
}
