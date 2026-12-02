import { startVideoTimelineMarks } from '../modules/video-timeline-marks.js';

const result = document.getElementById('result');
const ruler = document.querySelector('[data-testid="time-ruler"]');
const overview = document.querySelector('[data-testid="overview-navigator"]');
const video = document.querySelector('video');
const key = 'tb_video_marks_v1:' + JSON.stringify(['timeline-test-a', '/session/']);
const otherKey = 'tb_video_marks_v1:' + JSON.stringify(['timeline-test-b', '/session/']);
const originalUrl = location.href;
const originalAlert = window.alert;
const originalConfirm = window.confirm;
const alerts = [];
const stateKey = 'tb-timeline-test-reload';
let currentTime = 25;
let nativePKeydowns = 0;
document.addEventListener('keydown', event => { if (event.key === 'p') nativePKeydowns++; }, true);
Object.defineProperties(video, {
    currentSrc: { configurable: true, get: () => 'https://fixture.invalid/session/left.mp4?temporary=signature' },
    duration: { configurable: true, get: () => 100 },
    currentTime: { configurable: true, get: () => currentTime }
});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const marks = container => container.querySelectorAll('[data-tb-video-mark]');
const keyboard = (type, key, target = document.body, options = {}) => target.dispatchEvent(
    new KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...options }));
const keypress = (target = document.body, options = {}) => {
    keyboard('keydown', 'Alt', target, { altKey: true, ...options });
    keyboard('keyup', 'Alt', target, options);
};
function mouseAtMark(container, type) {
    const rect = marks(container)[0].getBoundingClientRect();
    const x = (rect.left + rect.right) / 2;
    const y = (rect.top + rect.bottom) / 2;
    const target = document.elementFromPoint(x, y);
    assert(target && !target.closest('[data-tb-video-marks]'), 'Mark intercepted the native timeline');
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
}
async function until(predicate, message) {
    for (let i = 0; i < 100; i++) {
        if (predicate()) return;
        await wait(20);
    }
    throw new Error(message);
}

try {
    window.alert = message => alerts.push(message);
    window.confirm = () => true;
    history.replaceState(null, '', '/tasks/timeline-test-a');
    startVideoTimelineMarks();
    if (sessionStorage.getItem(stateKey) === 'reload') {
        await until(() => marks(ruler).length === 1 && marks(overview).length === 1, 'Mark did not survive reload');
        assert(JSON.parse(localStorage.getItem(key))[0] === 25, 'Reload changed saved time');
        assert(document.querySelector('[data-tb-marks-toggle]').textContent === 'Dấu (1)', 'Reloaded count incorrect');
        document.querySelector('[data-tb-marks-toggle]').click();
        assert(!document.querySelector('[data-tb-marks-panel]').hidden && document.querySelector('[data-tb-marks-panel]').textContent.includes('25.00 giây'), 'Reloaded list missing time');
        mouseAtMark(ruler, 'dblclick');
        assert(JSON.parse(localStorage.getItem(key)).length === 0, 'Double click did not delete mark');
        assert(marks(ruler).length === 0 && marks(overview).length === 0, 'Deleted mark remained visible');
        assert(document.querySelector('[data-tb-marks-toggle]').textContent === 'Dấu (0)', 'Count not updated after marker deletion');
        result.textContent = 'PASS: placement, zoom, keyboard guards, task isolation, reload, delete and storage errors';
        result.dataset.status = 'pass';
        sessionStorage.removeItem(stateKey);
        localStorage.removeItem(key);
        localStorage.removeItem(otherKey);
        history.replaceState(null, '', originalUrl);
    } else {
        localStorage.removeItem(key);
        localStorage.removeItem(otherKey);
        keyboard('keydown', 'p');
        keyboard('keyup', 'p');
        assert(nativePKeydowns === 1 && localStorage.getItem(key) === null, 'P did not retain its native behavior');
        keypress();
        assert(marks(ruler).length === 1 && marks(overview).length === 1, 'Alt did not create both markers');
        assert(getComputedStyle(marks(ruler)[0].firstElementChild).backgroundColor === 'rgb(250, 204, 21)', 'Marker is not yellow');
        for (const container of [ruler, overview]) {
            let clicks = 0;
            const onClick = () => clicks++;
            container.addEventListener('click', onClick);
            mouseAtMark(container, 'mousedown');
            mouseAtMark(container, 'click');
            assert(clicks === 1, 'Native timeline did not receive click at the mark');
            container.removeEventListener('click', onClick);
        }
        const toggle = document.querySelector('[data-tb-marks-toggle]');
        const panel = document.querySelector('[data-tb-marks-panel]');
        assert(toggle && toggle.textContent === 'Dấu (1)', 'Marker count missing');
        assert(toggle.parentElement.previousElementSibling.contains(document.querySelector('[data-testid="bench-shortcuts"]')), 'Menu not next to keyboard shortcut');
        toggle.click();
        assert(!panel.hidden && panel.textContent.includes('0:25 (25.00 giây)'), 'Mark list did not show timestamp');
        const panelRect = panel.getBoundingClientRect();
        const toggleRect = toggle.getBoundingClientRect();
        assert(panelRect.bottom <= toggleRect.top && panelRect.top >= 0, 'Mark list did not open above the button within the viewport');
        const removeRect = panel.querySelector('[data-tb-mark-delete]').getBoundingClientRect();
        const hit = document.elementFromPoint((removeRect.left + removeRect.right) / 2, (removeRect.top + removeRect.bottom) / 2);
        assert(hit?.closest('[data-tb-mark-delete]'), 'Mark list was clipped by its parent');
        assert(Math.abs(parseFloat(marks(ruler)[0].style.left) - 25) < 0.01, 'Ruler mark positioned incorrectly');
        assert(Math.abs(parseFloat(marks(overview)[0].style.left) - 27.5) < 0.01, 'Overview mark positioned incorrectly');
        keypress(document.getElementById('typing'));
        keypress(document.getElementById('editing'));
        keypress(document.body, { ctrlKey: true });
        keypress(document.body, { repeat: true });
        keyboard('keydown', 'Alt', document.body, { altKey: true });
        keyboard('keydown', 'p', document.body, { altKey: true });
        keyboard('keyup', 'p', document.body, { altKey: true });
        keyboard('keyup', 'Alt');
        keyboard('keydown', 'x');
        keyboard('keydown', 'Alt', document.body, { altKey: true });
        keyboard('keyup', 'Alt');
        keyboard('keyup', 'x');
        keyboard('keydown', 'Alt', document.body, { altKey: true });
        window.dispatchEvent(new Event('blur'));
        keyboard('keyup', 'Alt');
        assert(JSON.parse(localStorage.getItem(key)).length === 1, 'Typing or shortcuts created a marker');
        assert(nativePKeydowns === 2, 'Alt+P was blocked from the native handler');
        currentTime = 50;
        keypress();
        assert(toggle.textContent === 'Dấu (2)' && panel.querySelectorAll('[data-tb-mark-delete]').length === 2, 'List did not update for new mark');
        panel.querySelector('[data-tb-mark-delete="0"]').click();
        assert(toggle.textContent === 'Dấu (1)' && JSON.parse(localStorage.getItem(key))[0] === 50, 'Delete one removed the wrong marker');
        assert(!panel.hidden, 'Deleting a marker closed the list');
        currentTime = 25;
        keypress();
        window.confirm = () => false;
        panel.querySelector('[data-tb-marks-clear]').click();
        assert(JSON.parse(localStorage.getItem(key)).length === 2, 'Cancelled delete all changed markers');
        window.confirm = () => true;
        panel.querySelector('[data-tb-marks-clear]').click();
        assert(toggle.textContent === 'Dấu (0)' && JSON.parse(localStorage.getItem(key)).length === 0, 'Delete all did not clear markers');
        assert(!panel.hidden && panel.textContent.includes('Chưa có dấu'), 'Delete all did not show empty list');
        currentTime = 25;
        keypress();
        currentTime = 50;
        keypress();
        const tickLabels = ruler.querySelectorAll('span.font-mono');
        tickLabels[0].textContent = '0:40';
        tickLabels[1].textContent = '1:10';
        await until(() => marks(ruler).length === 1 && Math.abs(parseFloat(marks(ruler)[0].style.left) - 40) < 0.01, 'Zoom did not update ruler markers');
        assert(marks(overview).length === 2, 'Zoom lost overview marks');
        history.replaceState(null, '', '/tasks/timeline-test-b');
        await until(() => marks(overview).length === 0, 'Marks leaked to another task');
        assert(toggle.textContent === 'Dấu (0)' && panel.textContent.includes('Chưa có dấu'), 'List leaked markers to another task');
        keypress();
        assert(JSON.parse(localStorage.getItem(otherKey))[0] === 50, 'Other task did not get separate marks');
        history.replaceState(null, '', '/tasks/timeline-test-a');
        await until(() => marks(overview).length === 2, 'Original task marks did not return');
        localStorage.setItem(key, 'invalid');
        keypress();
        assert(alerts.length === 1 && localStorage.getItem(key) === 'invalid', 'Invalid storage was not reported or was overwritten');
        localStorage.setItem(key, JSON.stringify([25]));
        sessionStorage.setItem(stateKey, 'reload');
        history.replaceState(null, '', originalUrl);
        location.reload();
    }
} catch (error) {
    result.textContent = `FAIL: ${error.message}`;
    result.dataset.status = 'fail';
    console.error(error);
    sessionStorage.removeItem(stateKey);
    localStorage.removeItem(key);
    localStorage.removeItem(otherKey);
    history.replaceState(null, '', originalUrl);
} finally {
    window.alert = originalAlert;
    window.confirm = originalConfirm;
}
