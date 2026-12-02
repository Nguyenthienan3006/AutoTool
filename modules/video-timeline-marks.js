const STORAGE_PREFIX = 'tb_video_marks_v2:';
const LEGACY_STORAGE_PREFIX = 'tb_video_marks_v1:';

function parseTime(text) {
    const parts = text.trim().split(':');
    if (parts.length < 2 || parts.length > 3 || parts.some(part => !/^\d+(?:\.\d+)?$/.test(part))) return null;
    return parts.reduce((seconds, part) => seconds * 60 + Number(part), 0);
}

function rulerRange(ruler) {
    const ticks = Array.from(ruler.children).flatMap(element => {
        const label = element.querySelector('span.font-mono');
        const left = element.style.left;
        if (!label || !left.endsWith('%')) return [];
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
    const video = bench?.querySelector('video[data-testid="mosaic-video-top_left"]') ||
        bench?.querySelector('video');
    const task = location.pathname.match(/\/tasks\/([a-zA-Z0-9-]+)/)?.[1];
    if (!bench || !ruler || !overview || !video || !task || !video.currentSrc) return null;
    const url = new URL(video.currentSrc);
    const recording = url.pathname.substring(0, url.pathname.lastIndexOf('/') + 1);
    return { bench, ruler, overview, video, key: STORAGE_PREFIX + JSON.stringify([task, recording]) };
}

function readMarks(key) {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
        const marks = JSON.parse(raw);
        if (!Array.isArray(marks) || marks.some(mark =>
            !mark || typeof mark !== 'object' || Array.isArray(mark) ||
            typeof mark.time !== 'number' || !Number.isFinite(mark.time) || mark.time < 0 ||
            (mark.type !== 'people' && mark.type !== 'face'))) {
            throw new Error('Dữ liệu dấu video không hợp lệ.');
        }
        return marks;
    }

    const legacyKey = LEGACY_STORAGE_PREFIX + key.slice(STORAGE_PREFIX.length);
    const legacyRaw = localStorage.getItem(legacyKey);
    if (legacyRaw === null) return [];
    const legacyMarks = JSON.parse(legacyRaw);
    if (!Array.isArray(legacyMarks) || legacyMarks.some(mark =>
        typeof mark !== 'number' || !Number.isFinite(mark) || mark < 0)) {
        throw new Error('Dữ liệu dấu video không hợp lệ.');
    }
    return legacyMarks.map(time => ({ time, type: 'face' }));
}

function overviewPadding(overview, side) {
    const overlay = Array.from(overview.children).find(element =>
        element.classList.contains('pointer-events-none') && element.style[side] === '0px' &&
        element.style.width.endsWith('%'));
    return overlay ? Number.parseFloat(overlay.style.width) / 100 : 0;
}

function formatTime(seconds) {
    const whole = Math.floor(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor(whole % 3600 / 60);
    const secs = whole % 60;
    return `${hours ? hours + ':' + String(minutes).padStart(2, '0') : minutes}:${String(secs).padStart(2, '0')}`;
}

export function startVideoTimelineMarks() {
    let lastError = '';

    function reportError(error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message !== lastError) {
            console.error('[TBRAIN] Không thể xử lý dấu video:', error);
            alert(`Không thể xử lý dấu video: ${message}`);
        }
        lastError = message;
    }

    function updateMarks(key, expected, index) {
        const context = getContext();
        if (!context || context.key !== key) throw new Error('Video đã thay đổi; hãy thử lại.');
        const current = readMarks(key);
        if (JSON.stringify(current) !== JSON.stringify(expected)) throw new Error('Danh sách dấu đã thay đổi; hãy thử lại.');
        if (index === null) current.length = 0;
        else current.splice(index, 1);
        localStorage.setItem(key, JSON.stringify(current));
        lastError = '';
        render();
    }

    function positionMarkMenu(wrapper) {
        const panel = wrapper.querySelector('[data-tb-marks-panel]');
        if (panel.hidden) return;
        const rect = wrapper.querySelector('[data-tb-marks-toggle]').getBoundingClientRect();
        panel.style.bottom = `${window.innerHeight - rect.top + 4}px`;
        const panelRight = Math.min(window.innerWidth - 4,
            Math.max(rect.right, panel.getBoundingClientRect().width + 4));
        panel.style.right = `${Math.max(4, window.innerWidth - panelRight)}px`;
        panel.style.maxHeight = `${Math.max(0, Math.min(300, rect.top - 8))}px`;
    }

    function renderMarkMenu(context, marks) {
        const keyboard = context.bench.querySelector('[data-testid="bench-shortcuts"]');
        let wrapper = context.bench.querySelector('[data-tb-marks-menu]');
        if (!keyboard || !keyboard.parentElement?.parentElement) {
            if (wrapper) wrapper.remove();
            return;
        }
        const anchor = keyboard.parentElement;
        if (!wrapper || wrapper.previousElementSibling !== anchor) {
            if (wrapper) wrapper.remove();
            wrapper = document.createElement('div');
            wrapper.dataset.tbMarksMenu = '';
            wrapper.style.cssText = 'position:relative;display:inline-flex;flex-shrink:0;';
            const toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.dataset.tbMarksToggle = '';
            toggle.setAttribute('aria-expanded', 'false');
            toggle.title = 'Danh sách dấu video';
            toggle.style.cssText = 'height:28px;padding:0 8px;border:1px solid #64748b;border-radius:4px;background:transparent;color:inherit;font-size:12px;cursor:pointer;white-space:nowrap;';
            const panel = document.createElement('div');
            panel.dataset.tbMarksPanel = '';
            panel.hidden = true;
            panel.style.cssText = 'position:fixed;z-index:1000;box-sizing:border-box;width:520px;max-width:calc(100vw - 8px);overflow:auto;padding:10px;border:1px solid #64748b;border-radius:6px;background:#0f172a;color:#fff;box-shadow:0 8px 20px #0008;font-size:12px;';
            toggle.addEventListener('click', () => {
                panel.hidden = !panel.hidden;
                toggle.setAttribute('aria-expanded', String(!panel.hidden));
                positionMarkMenu(wrapper);
            });
            wrapper.append(toggle, panel);
            anchor.insertAdjacentElement('afterend', wrapper);
        }
        const toggle = wrapper.querySelector('[data-tb-marks-toggle]');
        const panel = wrapper.querySelector('[data-tb-marks-panel]');
        const toggleText = `Dấu (${marks.length})`;
        if (toggle.textContent !== toggleText) toggle.textContent = toggleText;
        const signature = JSON.stringify([context.key, marks]);
        if (panel.dataset.signature === signature) return;
        panel.dataset.signature = signature;
        panel.replaceChildren();
        const columns = document.createElement('div');
        columns.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;';
        for (const [type, title] of [['people', 'People'], ['face', 'Face / PII']]) {
            const column = document.createElement('section');
            column.style.cssText = 'min-width:0;';
            const heading = document.createElement('div');
            heading.textContent = title;
            heading.style.cssText = 'font-weight:700;margin-bottom:8px;padding-bottom:5px;border-bottom:1px solid #334155;';
            column.append(heading);
            const list = document.createElement('ol');
            list.style.cssText = 'list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:4px;';
            const entries = marks.map((mark, index) => ({ mark, index }))
                .filter(entry => entry.mark.type === type)
                .sort((a, b) => a.mark.time - b.mark.time || a.index - b.index);
            if (!entries.length) {
                const empty = document.createElement('div');
                empty.textContent = 'Chưa có dấu nào.';
                empty.style.cssText = 'color:#94a3b8;';
                column.append(empty);
            } else {
                entries.forEach(({ mark, index }, order) => {
                    const row = document.createElement('li');
                    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
                    const label = document.createElement('span');
                    label.textContent = `${order + 1}. ${formatTime(mark.time)}`;
                    const remove = document.createElement('button');
                    remove.type = 'button';
                    remove.dataset.tbMarkDelete = String(index);
                    remove.textContent = 'Xóa';
                    remove.setAttribute('aria-label', `Xóa dấu ${title} ${formatTime(mark.time)}`);
                    remove.style.cssText = 'padding:3px 7px;border:1px solid #b91c1c;border-radius:4px;background:#7f1d1d;color:#fff;cursor:pointer;';
                    remove.addEventListener('click', () => {
                        try { updateMarks(context.key, marks, index); } catch (error) { reportError(error); }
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
            const clear = document.createElement('button');
            clear.type = 'button';
            clear.dataset.tbMarksClear = '';
            clear.textContent = 'Xóa tất cả';
            clear.style.cssText = 'margin-top:8px;padding:4px 8px;border:1px solid #b91c1c;border-radius:4px;background:#7f1d1d;color:#fff;cursor:pointer;';
            clear.addEventListener('click', () => {
                if (!confirm(`Xóa tất cả ${marks.length} dấu của video này?`)) return;
                try { updateMarks(context.key, marks, null); } catch (error) { reportError(error); }
            });
            panel.append(clear);
        }
    }

    function render() {
        const context = getContext();
        if (!context) {
            document.querySelectorAll('[data-tb-video-marks]').forEach(layer => layer.remove());
            document.querySelectorAll('[data-tb-marks-menu]').forEach(menu => menu.remove());
            return;
        }
        const { ruler, overview, video, key } = context;
        const marks = readMarks(key);
        renderMarkMenu(context, marks);
        const range = rulerRange(ruler);
        const duration = video.duration;
        const leftPadding = overviewPadding(overview, 'left');
        const rightPadding = overviewPadding(overview, 'right');
        for (const [container, positions] of [
            [ruler, marks.map(mark => range ? (mark.time - range.start) / range.span : null)],
            [overview, marks.map(mark => Number.isFinite(duration) && duration > 0 ?
                leftPadding + mark.time / duration * (1 - leftPadding - rightPadding) : null)]
        ]) {
            let layer = container.querySelector(':scope > [data-tb-video-marks]');
            if (!layer) {
                layer = document.createElement('div');
                layer.dataset.tbVideoMarks = '';
                layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:20;';
                container.append(layer);
            }
            const signature = JSON.stringify([key, marks, positions]);
            if (layer.dataset.signature === signature) continue;
            layer.replaceChildren();
            layer.dataset.signature = signature;
            positions.forEach((position, index) => {
                if (position === null || !Number.isFinite(position) || position < 0 || position > 1) return;
                const marker = document.createElement('span');
                marker.dataset.tbVideoMark = String(index);
                marker.dataset.tbVideoMarkType = marks[index].type;
                marker.setAttribute('aria-hidden', 'true');
                marker.style.cssText = `position:absolute;left:${position * 100}%;top:0;bottom:0;width:10px;transform:translateX(-50%);pointer-events:none;`;
                const line = document.createElement('span');
                const color = marks[index].type === 'people' ? '#86efac' : '#facc15';
                line.style.cssText = `display:block;width:2px;height:100%;margin:auto;background:${color};box-shadow:0 0 2px #000;`;
                marker.append(line);
                layer.append(marker);
            });
        }
    }

    document.addEventListener('dblclick', event => {
        const context = getContext();
        if (!context || !(event.target instanceof Element)) return;
        const container = [context.ruler, context.overview].find(element => element.contains(event.target));
        if (!container) return;
        const layer = container.querySelector(':scope > [data-tb-video-marks]');
        if (!layer) return;
        const marker = Array.from(layer.querySelectorAll('[data-tb-video-mark]')).find(element => {
            const rect = element.getBoundingClientRect();
            return event.clientX >= rect.left && event.clientX <= rect.right &&
                event.clientY >= rect.top && event.clientY <= rect.bottom;
        });
        if (!marker) return;
        try {
            const [key, marks] = JSON.parse(layer.dataset.signature);
            updateMarks(key, marks, Number(marker.dataset.tbVideoMark));
            event.preventDefault();
            event.stopPropagation();
        } catch (error) { reportError(error); }
    }, true);

    function isEditableTarget(event) {
        const target = event.target;
        return target instanceof Element && (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || target.isContentEditable);
    }

    function addMark(event, type = 'face', flag = null) {
        const context = getContext();
        if (!context) {
            if (document.querySelector('[data-testid="episode-bench"]')) {
                reportError(new Error('Không xác định được task, video hoặc thanh thời gian.'));
            }
            return;
        }
        try {
            const time = context.video.currentTime;
            if (!Number.isFinite(time) || time < 0 || !Number.isFinite(context.video.duration) || context.video.duration <= 0) {
                throw new Error('Video chưa sẵn sàng để đánh dấu.');
            }
            const marks = readMarks(context.key);
            if (marks.some(mark => Math.floor(mark.time) === Math.floor(time))) {
                event.preventDefault();
                event.stopImmediatePropagation();
                throw new Error('Đã có dấu marking tại thời điểm này.');
            }
            if (flag) {
                const yes = context.bench.querySelector(`[data-testid="flag-${flag}-yes"]`);
                if (!yes) throw new Error(`Không tìm thấy nút ${flag} Yes trên trình phát video.`);
                if (yes.getAttribute('aria-pressed') !== 'true') {
                    if (yes.disabled) throw new Error(`Nút ${flag} Yes trên trình phát video đang bị khóa.`);
                    yes.click();
                }
            }
            marks.push({ time, type });
            localStorage.setItem(context.key, JSON.stringify(marks));
            lastError = '';
            event.preventDefault();
            event.stopImmediatePropagation();
            render();
        } catch (error) { reportError(error); }
    }

    let altPending = false;
    const otherKeysDown = new Set();
    window.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            document.querySelectorAll('[data-tb-marks-menu]').forEach(menu => {
                menu.querySelector('[data-tb-marks-panel]').hidden = true;
                menu.querySelector('[data-tb-marks-toggle]').setAttribute('aria-expanded', 'false');
            });
        }
        if (event.key.toLowerCase() === 'k' && !event.ctrlKey && !event.altKey && !event.metaKey &&
            !event.defaultPrevented && !event.isComposing && !isEditableTarget(event) &&
            document.querySelector('[data-testid="episode-bench"]')) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        if (event.key === ',' || event.key === '.') {
            if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey &&
                !event.defaultPrevented && !event.isComposing && !isEditableTarget(event)) {
                if (event.key === ',') addMark(event, 'people', 'bystanders');
                else addMark(event, 'face', 'faces_or_pii');
            }
            return;
        }
        if (event.key !== 'Alt') {
            otherKeysDown.add(event.code || event.key);
            altPending = false;
            return;
        }
        if (event.repeat) return;
        if (altPending || otherKeysDown.size || event.ctrlKey || event.metaKey || event.shiftKey ||
            event.defaultPrevented || event.isComposing || isEditableTarget(event)) {
            altPending = false;
            return;
        }
        altPending = true;
    }, true);

    window.addEventListener('keyup', event => {
        if (event.key !== 'Alt') {
            otherKeysDown.delete(event.code || event.key);
            return;
        }
        const shouldMark = altPending && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
            !event.defaultPrevented && !event.isComposing && !isEditableTarget(event);
        altPending = false;
        if (shouldMark) addMark(event, 'face');
    }, true);

    window.addEventListener('blur', () => {
        altPending = false;
        otherKeysDown.clear();
    });

    function repositionMarkMenus() {
        document.querySelectorAll('[data-tb-marks-menu]').forEach(positionMarkMenu);
    }
    window.addEventListener('resize', repositionMarkMenus);
    document.addEventListener('scroll', repositionMarkMenus, true);

    document.addEventListener('click', event => {
        document.querySelectorAll('[data-tb-marks-menu]').forEach(menu => {
            if (!event.composedPath().includes(menu)) {
                menu.querySelector('[data-tb-marks-panel]').hidden = true;
                menu.querySelector('[data-tb-marks-toggle]').setAttribute('aria-expanded', 'false');
            }
        });
    });

    setInterval(() => {
        try { render(); lastError = ''; } catch (error) { reportError(error); }
    }, 500);
}
