import { API_BASE, PROJECT_ID, findToken } from './tbrain-auth-api.js';
import { isLabelPasteActive, pasteStateEvent } from './episode-label-fields.js';

export function startEpisodeLabelSuggestions() {
    'use strict';

    if (window.tbLabelTool && window.tbLabelTool.destroy) window.tbLabelTool.destroy();

    const STORAGE_KEY = 'tb-standalone-label-data-v1';
    const DESC = 'textarea[data-testid="label-task-description"]';
    const ACTIVITY = 'input[data-testid*="activity" i], input[name*="activity" i], input[id*="activity" i], input[placeholder*="activity" i]';
    const SKILL = 'input[data-testid*="skill" i], input[name*="skill" i], input[id*="skill" i], input[placeholder*="skill" i]';
    const SCENE = 'input[data-testid*="scene" i], input[data-testid*="environment" i], input[name*="scene" i], input[id*="scene" i], input[placeholder*="scene" i], input[placeholder*="environment" i]';
    const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'then', 'while', 'this', 'that', 'its', 'using', 'them']);
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const clean = value => value == null ? '' : String(value).replace(/\s+/g, ' ').trim();
    const norm = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\u0111/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
    const tokens = value => norm(value).split(' ').filter(token => token.length > 1 && !STOP.has(token));
    const taskId = () => (location.pathname.match(/\/tasks\/([a-zA-Z0-9-]+)/) || [])[1] || '';
    const state = { records: [], profile: [], profileId: '', loading: false, collecting: false, stopped: false, anchor: null, items: [], active: -1, dismissed: null, recent: new Set(), generation: 0, showAll: false, applying: false };

    async function getJson(path) {
        const candidate = findToken() || findToken(true);
        if (!candidate) throw new Error('Khong tim thay access token. Dang nhap lai Tbrain.');
        const response = await fetch(API_BASE + path, { headers: { Authorization: 'Bearer ' + candidate.token, Accept: 'application/json' }, credentials: 'include', cache: 'no-store' });
        if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + path);
        return response.json();
    }

    function collectValues(object, key, values = new Set(), depth = 0) {
        if (!object || typeof object !== 'object' || depth > 8) return values;
        for (const [name, value] of Object.entries(object)) {
            if (name === key && typeof value === 'string' && value.trim()) values.add(value.trim());
            else if (value && typeof value === 'object') collectValues(value, key, values, depth + 1);
        }
        return values;
    }

    function groupOf(object) {
        return { l1: [...collectValues(object, 'environment_l1')].join(', '), biz: [...collectValues(object, 'business_name')].join(', ') };
    }

    function uniqueRows(rows) {
        const seen = new Set();
        return (Array.isArray(rows) ? rows : []).filter(row => {
            if (!row || typeof row !== 'object') return false;
            const key = JSON.stringify(['desc', 'act', 'skill', 'diff', 'l3', 'setting', 'realWork'].map(field => clean(row[field]).toLowerCase()));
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
                if (!labels || typeof labels !== 'object') continue;
                const setting = ['collection_setting', 'setting', 'environment_setting', 'scene_setting'].map(key => clean(labels[key])).find(Boolean) || Object.values(labels).map(clean).find(value => /^(indoor|outdoor)$/i.test(value)) || '';
                const realWork = ['real_worker_status', 'real_work', 'real_work_status', 'is_real_work'].map(key => clean(labels[key])).find(Boolean) || '';
                const row = { desc: clean(labels.task_description), act: clean(labels.activity_key), skill: clean(labels.skill_group), diff: clean(labels.task_difficulty), l3: clean(labels.environment_l3), setting, realWork };
                if (Object.values(row).some(Boolean)) rows.push(row);
            }
        }
        return { taskId: id, submissionId: sid, l1: group.l1 || fallback.l1, biz: group.biz || fallback.biz, rows: uniqueRows(rows) };
    }

    function listRows(payload) {
        if (Array.isArray(payload)) return payload;
        for (const key of ['data', 'tasks', 'items', 'results']) if (payload && Array.isArray(payload[key])) return payload[key];
        throw new Error('Du lieu danh sach task khong hop le');
    }

    async function collect(options = {}) {
        if (state.collecting) throw new Error('Dang thu thap du lieu');
        state.collecting = true;
        state.stopped = false;
        syncMenu();
        const records = new Map(state.records.map(record => [record.taskId, record]));
        let fetched = 0, errors = 0;
        try {
            const project = PROJECT_ID;
            const pageSize = 100;
            const first = await getJson('/api/v1/tasks?page=1&pageSize=' + pageSize + '&projectId=' + encodeURIComponent(project));
            const tasks = listRows(first).slice();
            let pages = 1;
            if (!Array.isArray(first)) {
                const total = Number(first && first.pagination && first.pagination.total);
                if (!Number.isSafeInteger(total) || total < 0) throw new Error('Thieu pagination.total trong danh sach task');
                pages = Math.max(1, Math.ceil(total / pageSize));
            }
            for (let page = 2; page <= pages && !state.stopped; page++) {
                await wait(250);
                tasks.push(...listRows(await getJson('/api/v1/tasks?page=' + page + '&pageSize=' + pageSize + '&projectId=' + encodeURIComponent(project))));
            }
            const unique = new Map();
            for (const task of tasks) {
                const status = clean(task && task.status).toLowerCase().replace(/[_\s]+/g, ' ');
                const id = task && (task.id != null ? task.id : task.taskId != null ? task.taskId : task._id);
                if (id != null && /^(delivered|approved|passed|pass|accepted|completed)( |$)/.test(status)) unique.set(String(id), task);
            }
            const limit = Math.max(0, Math.floor(Number(options.limit) || 0));
            for (const [id] of unique) {
                if (state.stopped || (limit && fetched + errors >= limit)) break;
                if (!options.force && records.has(id)) continue;
                try {
                    await wait(250);
                    const task = await getJson('/api/v1/tasks/' + encodeURIComponent(id));
                    const sid = task && task.submission && task.submission.id;
                    if (sid == null || !String(sid).trim()) throw new Error('Task khong co submission');
                    await wait(250);
                    const submission = await getJson('/api/v1/submissions/' + encodeURIComponent(String(sid)));
                    records.set(id, extract(submission, id, String(sid), task));
                    fetched++;
                    console.log('[LabelTool] Da tai', fetched, '/', unique.size, 'task:', id);
                } catch (error) {
                    errors++;
                    console.warn('[LabelTool] Bo qua task', id, error.message);
                    if (/HTTP (401|403|429)\b/.test(error.message)) break;
                }
            }
        } finally {
            state.records = [...records.values()].map(record => ({ ...record, rows: uniqueRows(record.rows) }));
            state.profileId = '';
            state.generation++;
            state.collecting = false;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records)); }
            catch (error) { console.warn('[LabelTool] Khong luu duoc cache:', error.message); }
            syncMenu();
            if (state.anchor && state.anchor.isConnected) void loadProfile();
            console.log('[LabelTool] Da tai:', fetched, '| Loi:', errors, '| Tong task cache:', state.records.length);
        }
        return { fetched, errors, tasks: state.records.length, stopped: state.stopped };
    }

    async function loadProfile() {
        const id = taskId();
        if (!id || state.loading || state.profileId === id) return;
        state.loading = true;
        const generation = state.generation;
        try {
            const task = await getJson('/api/v1/tasks/' + encodeURIComponent(id));
            let group = groupOf(task);
            if (!group.l1 && !group.biz && task && task.submission && task.submission.id != null) {
                group = groupOf(await getJson('/api/v1/submissions/' + encodeURIComponent(String(task.submission.id))));
            }
            if (id !== taskId() || generation !== state.generation) return;
            const l1 = clean(group.l1).toLowerCase(), biz = clean(group.biz).toLowerCase();
            const scopes = [];
            if (l1 && biz) scopes.push(['l1+biz', record => clean(record.l1).toLowerCase() === l1 && clean(record.biz).toLowerCase() === biz]);
            if (l1) scopes.push(['l1', record => clean(record.l1).toLowerCase() === l1]);
            if (biz) scopes.push(['biz', record => clean(record.biz).toLowerCase() === biz]);
            scopes.push(['all', () => true]);
            let selected = [], scope = 'all';
            for (const [name, match] of scopes) {
                selected = state.records.filter(match);
                if (selected.length) { scope = name; break; }
            }
            const groups = new Map();
            for (const record of selected) for (const row of record.rows) {
                if (!row.desc) continue;
                const key = JSON.stringify([norm(row.desc), clean(row.act).toLowerCase(), clean(row.skill).toLowerCase(), clean(row.diff).toLowerCase(), clean(row.l3).toLowerCase()]);
                const item = groups.get(key) || { ...row, key, n: 0 };
                item.n++;
                groups.set(key, item);
            }
            state.profile = [...groups.values()].sort((left, right) => right.n - left.n || left.desc.localeCompare(right.desc));
            state.profileId = id;
            state.scopeLabel = { 'l1+biz': 'L1 + Business', l1: 'L1', biz: 'Business', all: 'All tasks' }[scope] +
                (scope === 'all' ? '' : ' · ' + [scope !== 'biz' && group.l1, scope !== 'l1' && group.biz].filter(Boolean).join(' › '));
            state.recent.clear();
            console.log('[LabelTool] Task:', id, '| Pham vi:', scope, '| L1:', group.l1, '| Business:', group.biz, '| Goi y:', state.profile.length);
        } catch (error) {
            console.warn('[LabelTool] Khong tai duoc nhom task:', error.message);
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
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function clickOption(value) {
        const target = norm(value);
        const elements = document.querySelectorAll('[role="option"], [role="radio"], button, label');
        const match = [...elements].find(element => element.getClientRects().length && norm(element.textContent) === target);
        if (match) match.click();
        return !!match;
    }

    function findScene() {
        const scene = document.querySelector('input[data-testid*="l3" i], input[name*="l3" i], input[id*="l3" i]:not(#tb-l3-custom-input), input[placeholder*="l3" i]:not(#tb-l3-custom-input)');
        if (scene) return scene;
        const labels = document.querySelectorAll('label, span, p, div');
        const label = [...labels].find(element => element.children.length <= 2 && /^(scene environment l3|environment l3|scene|l3)(\b|$)/.test(norm(element.textContent)));
        if (!label) return document.querySelector(SCENE);
        if (label.tagName === 'LABEL' && label.htmlFor) {
            const linked = document.getElementById(label.htmlFor);
            if (linked && linked.tagName === 'INPUT') return linked;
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
                if (!clickOption(item.skill)) console.warn('[LabelTool] Khong tim thay lua chon Skill, hay kiem tra lai:', item.skill);
            }
            if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor) return;
            if (item.diff && !clickOption(item.diff)) console.warn('[LabelTool] Khong tim thay Difficulty, hay kiem tra lai:', item.diff);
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
                    for (const type of ['keydown', 'keypress', 'keyup']) scene.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                }
                await wait(150);
                if (taskId() !== id || !anchor.isConnected || document.querySelector(DESC) !== anchor || !scene.isConnected) return;
                scene.blur();
                if (clean(scene.value) !== l3) console.warn('[LabelTool] Khong xac nhan duoc L3, hay kiem tra lai:', l3);
            } else if (l3 && !scene) console.warn('[LabelTool] Khong tim thay o L3, hay kiem tra lai:', l3);
            state.recent.add(item.key);
        } finally {
            state.applying = false;
        }
    }

    const pop = document.createElement('div');
    pop.id = 'tb-standalone-label-suggest';
    pop.hidden = true;
    pop.setAttribute('role', 'listbox');
    pop.setAttribute('aria-label', 'Label suggestions');
    document.body.appendChild(pop);

    const suggestStyle = document.createElement('style');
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
        pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
        const below = rect.bottom + 4;
        pop.style.top = Math.max(8, below + pop.offsetHeight > window.innerHeight && rect.top > pop.offsetHeight ? rect.top - pop.offsetHeight - 4 : below) + 'px';
    }

    function highlightText(target, text, words) {
        const parts = words.filter(word => word.length >= 2).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        if (!parts.length) { target.textContent = text; return; }
        const regex = new RegExp('(' + parts.join('|') + ')', 'gi');
        let last = 0;
        for (const match of text.matchAll(regex)) {
            if (match.index > last) target.append(text.slice(last, match.index));
            const mark = document.createElement('mark');
            mark.textContent = match[0];
            target.append(mark);
            last = match.index + match[0].length;
        }
        if (last < text.length) target.append(text.slice(last));
    }
    function makeChip(className, value, label) {
        const chip = document.createElement('span');
        chip.className = 'tbls-chip ' + className;
        chip.title = (label ? label + ': ' : '') + value;
        if (label) {
            const prefix = document.createElement('b');
            prefix.textContent = label;
            chip.append(prefix);
        }
        chip.append(value);
        return chip;
    }
    function render() {
        if (!state.anchor || pop.hidden) return;
        const queryText = state.showAll ? '' : state.anchor.value;
        const query = tokens(queryText);
        const queryNorm = norm(queryText);
        const max = Math.max(1, ...state.profile.map(item => item.n));
        state.items = state.profile.map(item => {
            const itemTokens = new Set(tokens(item.desc + ' ' + item.act));
            let hits = 0;
            for (const word of query) {
                if (itemTokens.has(word)) hits++;
                else if (word.length >= 3 && [...itemTokens].some(token => token.startsWith(word) || (token.length >= 4 && word.startsWith(token)))) hits += 0.7;
            }
            const similarity = query.length ? hits / query.length + (norm(item.desc).startsWith(queryNorm) ? 0.5 : 0) : 0;
            return { item, score: similarity * 3 + Math.log(1 + item.n) / Math.log(1 + max) * 0.6 + (state.recent.has(item.key) ? 0.8 : 0) };
        }).sort((left, right) => right.score - left.score).slice(0, 40).map(entry => entry.item);
        if (state.active >= state.items.length) state.active = -1;

        // ---------- HEADER ----------
        const head = document.createElement('div');
        head.className = 'tbls-head';
        const title = document.createElement('span');
        title.className = 'tbls-title';
        title.textContent = 'Suggestions' + (state.items.length ? ' · ' + state.items.length : '');
        const scope = document.createElement('span');
        scope.className = 'tbls-scope';
        scope.textContent = scope.title = state.scopeLabel || '';
        head.append(title, scope);

        // ---------- LIST ----------
        const list = document.createElement('div');
        list.className = 'tbls-list';
        if (!state.items.length) {
            const empty = document.createElement('div');
            empty.className = 'tbls-empty';
            if (state.loading) {
                const spin = document.createElement('span');
                spin.className = 'tbls-spin';
                empty.append(spin, 'Đang tải gợi ý...');
            } else {
                const hint = document.createElement('small');
                hint.textContent = state.records.length ? 'Không có gợi ý cho nhóm task này.' : 'Mở menu tài khoản → Collect Data hoặc Upload JSON.';
                empty.append('Chưa có gợi ý', hint);
            }
            list.appendChild(empty);
        }
        state.items.forEach((item, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.tabIndex = -1;
            button.className = 'tbls-item';
            button.setAttribute('role', 'option');
            button.setAttribute('aria-selected', String(index === state.active));
            const row = document.createElement('div');
            row.className = 'tbls-row';
            const desc = document.createElement('div');
            desc.className = 'tbls-desc';
            highlightText(desc, item.desc, query);
            const count = document.createElement('span');
            count.className = 'tbls-count';
            count.textContent = '×' + item.n;
            count.title = 'Đã dùng ' + item.n + ' lần';
            row.append(desc, count);
            const meta = document.createElement('div');
            meta.className = 'tbls-meta';
            if (item.act) meta.append(makeChip('act', item.act));
            if (item.skill) meta.append(makeChip('skill', item.skill));
            if (item.diff) meta.append(makeChip(item.diff.toLowerCase(), item.diff));
            if (item.l3) meta.append(makeChip('l3', item.l3, 'L3'));
            button.append(row);
            if (meta.childNodes.length) button.append(meta);
            button.addEventListener('mousedown', event => { event.preventDefault(); void pick(index); });
            list.appendChild(button);
        });

        // ---------- FOOTER ----------
        const foot = document.createElement('div');
        foot.className = 'tbls-foot';
        for (const [key, text] of [['↑↓', 'Navigate'], ['Enter', 'Apply'], ['Esc', 'Close'], ['Alt+↓', 'Show all']]) {
            const hint = document.createElement('span');
            const kbd = document.createElement('kbd');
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

    function close() { pop.hidden = true; state.anchor = null; state.active = -1; }
    function onFocus(event) {
        if (isLabelPasteActive() || state.applying || !event.target.matches || !event.target.matches(DESC)) return;
        state.dismissed = null;
        const text = clean(event.target.value);
        if (!text || text.split(' ').length < 5 || !/^[A-Za-z]+ing\b/.test(text)) open(event.target);
    }
    function onInput(event) {
        if (isLabelPasteActive() || state.applying || !event.target.matches || !event.target.matches(DESC) || state.dismissed === event.target) return;
        state.showAll = false;
        if (state.anchor !== event.target) open(event.target);
        else { state.active = -1; render(); }
    }
    function onKey(event) {
        if (isLabelPasteActive() || !event.target.matches || !event.target.matches(DESC)) return;
        if (event.altKey && event.key === 'ArrowDown') { event.preventDefault(); state.dismissed = null; open(event.target, true); return; }
        if (pop.hidden || event.target !== state.anchor || event.isComposing) return;
        if (event.key === 'Escape') { event.preventDefault(); state.dismissed = event.target; close(); }
        else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && state.items.length && !/\n/.test(event.target.value)) {
            event.preventDefault();
            const delta = event.key === 'ArrowDown' ? 1 : -1;
            state.active = state.active < 0 ? (delta > 0 ? 0 : state.items.length - 1) : (state.active + delta + state.items.length) % state.items.length;
            render();
            const active = pop.querySelector('[aria-selected="true"]');
            if (active) active.scrollIntoView({ block: 'nearest' });
        } else if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && state.active >= 0) {
            event.preventDefault();
            void pick(state.active);
        }
    }
    function onBlur(event) { if (event.target === state.anchor) setTimeout(() => { if (document.activeElement !== state.anchor) close(); }, 150); }

    function download() {
        const blob = new Blob([JSON.stringify(state.records, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'tbrain-labels-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function importRecords(input) {
        if (state.collecting) throw new Error('Vui long doi Collect Data hoan tat truoc khi upload');
        if (!Array.isArray(input)) throw new Error('File JSON phai la danh sach task');
        const fields = ['desc', 'act', 'skill', 'diff', 'l3', 'setting', 'realWork'];
        const records = new Map(state.records.map(record => [record.taskId, record]));
        for (const record of input) {
            if (!record || typeof record !== 'object' || Array.isArray(record) || typeof record.taskId !== 'string' || !clean(record.taskId) || !Array.isArray(record.rows))
                throw new Error('Moi task phai co taskId va rows hop le');
            for (const field of ['submissionId', 'l1', 'biz']) {
                if (record[field] != null && typeof record[field] !== 'string') throw new Error('Truong ' + field + ' khong hop le');
            }
            const rows = record.rows.map(row => {
                if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('Nhan khong hop le');
                const result = {};
                for (const field of fields) {
                    if (row[field] != null && typeof row[field] !== 'string') throw new Error('Truong nhan ' + field + ' khong hop le');
                    result[field] = clean(row[field]);
                }
                return result;
            });
            const id = clean(record.taskId);
            const previous = records.get(id);
            for (const field of ['submissionId', 'l1', 'biz']) {
                if (previous && clean(previous[field]) && clean(record[field]) && clean(previous[field]).toLowerCase() !== clean(record[field]).toLowerCase())
                    throw new Error('Task ' + id + ' co ' + field + ' khac voi cache');
            }
            records.set(id, {
                taskId: id,
                submissionId: clean(previous && previous.submissionId) || clean(record.submissionId),
                l1: clean(previous && previous.l1) || clean(record.l1),
                biz: clean(previous && previous.biz) || clean(record.biz),
                rows: uniqueRows([...(previous ? previous.rows : []), ...rows])
            });
        }
        const merged = [...records.values()];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        state.records = merged;
        state.profileId = '';
        state.generation++;
        if (state.anchor && state.anchor.isConnected) void loadProfile();
        return { imported: input.length, tasks: merged.length };
    }

    const uploadInput = document.createElement('input');
    uploadInput.type = 'file';
    uploadInput.accept = '.json,application/json';
    uploadInput.hidden = true;
    document.body.appendChild(uploadInput);
    uploadInput.addEventListener('change', async () => {
        const file = uploadInput.files && uploadInput.files[0];
        if (!file) return;
        try {
            const result = importRecords(JSON.parse(await file.text()));
            alert('Da upload ' + result.imported + ' task. Tong cache: ' + result.tasks + ' task.');
        } catch (error) {
            alert('Upload JSON that bai: ' + error.message);
        } finally {
            uploadInput.value = '';
        }
    });

    const menuStyle = document.createElement('style');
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
        let controls = menu.querySelector('#tb-label-tool-menu');
        if (!controls) {
            controls = document.createElement('div');
            controls.id = 'tb-label-tool-menu';
            const row = document.createElement('div');
            row.style.display = 'flex';
            row.style.gap = '6px';
            row.style.marginBottom = '6px';
            const makeButton = (text, title) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'tb-label-tool-button';
                button.textContent = text;
                button.title = title;
                return button;
            };
            const downloadButton = makeButton('Download', 'Download JSON');
            const collectButton = makeButton('Collect Data', 'Thu thap du lieu task Delivered');
            const uploadButton = makeButton('Upload JSON', 'Gop du lieu tu file JSON');
            downloadButton.style.flex = '1';
            collectButton.style.flex = '1';
            uploadButton.style.width = '100%';
            collectButton.dataset.labelCollect = '';
            downloadButton.addEventListener('click', download);
            collectButton.addEventListener('click', async () => {
                try {
                    const result = await collect();
                    alert('Collect xong: ' + result.fetched + ' task moi, ' + result.errors + ' loi. Tong cache: ' + result.tasks + ' task.');
                } catch (error) {
                    alert('Collect that bai: ' + error.message);
                }
            });
            uploadButton.addEventListener('click', () => uploadInput.click());
            row.append(downloadButton, collectButton);
            controls.append(row, uploadButton);
            menu.insertBefore(controls, logout);
        }
        const button = controls.querySelector('[data-label-collect]');
        button.disabled = state.collecting;
        const text = state.collecting ? 'Collecting...' : 'Collect Data';
        if (button.textContent !== text) button.textContent = text;
    }

    const menuObserver = new MutationObserver(syncMenu);
    menuObserver.observe(document.body, { childList: true, subtree: true });
    syncMenu();

    try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); if (Array.isArray(saved)) state.records = saved.map(record => ({ ...record, rows: uniqueRows(record.rows) })); }
    catch (error) { console.warn('[LabelTool] Khong doc duoc cache:', error.message); }
    document.addEventListener('focusin', onFocus, true);
    document.addEventListener('focusout', onBlur, true);
    document.addEventListener('input', onInput, true);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener(pasteStateEvent, close);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    window.tbLabelTool = {
        collect,
        download,
        importRecords,
        stop() { state.stopped = true; },
        data() { return state.records; },
        status() { return { taskId: taskId(), cachedTasks: state.records.length, suggestions: state.profile.length, loading: state.loading, collecting: state.collecting }; },
        open() { const element = document.querySelector(DESC); if (element) { element.focus(); open(element, true); } else console.warn('[LabelTool] Khong tim thay Description'); },
        destroy() {
            state.stopped = true;
            state.generation++;
            document.removeEventListener('focusin', onFocus, true);
            document.removeEventListener('focusout', onBlur, true);
            document.removeEventListener('input', onInput, true);
            document.removeEventListener('keydown', onKey, true);
            document.removeEventListener(pasteStateEvent, close);
            window.removeEventListener('resize', position);
            window.removeEventListener('scroll', position, true);
            menuObserver.disconnect();
            document.getElementById('tb-label-tool-menu')?.remove();
            menuStyle.remove();
            suggestStyle.remove();
            pop.remove();
            uploadInput.remove();
            if (window.tbLabelTool === this) delete window.tbLabelTool;
        }
    };
    console.log('[LabelTool] San sang. Thu thap: await tbLabelTool.collect({ limit: 10 }); Xem: tbLabelTool.status(); Mo: tbLabelTool.open(); Dung: tbLabelTool.destroy().');
}