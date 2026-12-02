import { startVideoTimelineMarks } from '../modules/video-timeline-marks.js';

const result = document.getElementById('result');
const ruler = document.querySelector('[data-testid="time-ruler"]');
const overview = document.querySelector('[data-testid="overview-navigator"]');
const video = document.querySelector('video');
const flagGroup = document.querySelector('[data-testid="episode-flags"]');
const markIdentity = task => JSON.stringify([task, '/session/']);
const key = 'tb_video_marks_v2:' + markIdentity('timeline-test-a');
const legacyKey = 'tb_video_marks_v1:' + markIdentity('timeline-test-a');
const otherKey = 'tb_video_marks_v2:' + markIdentity('timeline-test-b');
const otherLegacyKey = 'tb_video_marks_v1:' + markIdentity('timeline-test-b');
const legacyTaskKey = 'tb_video_marks_v2:' + markIdentity('timeline-test-legacy');
const legacyTaskOldKey = 'tb_video_marks_v1:' + markIdentity('timeline-test-legacy');
const originalUrl = location.href;
const originalAlert = window.alert;
const originalConfirm = window.confirm;
const alerts = [];
const stateKey = 'tb-timeline-test-reload';
let currentTime = 25;
let nativePKeydowns = 0;
let nativeKKeydowns = 0;
document.addEventListener('keydown', event => { if (event.key === 'p') nativePKeydowns++; }, true);
document.addEventListener('keydown', event => { if (event.key.toLowerCase() === 'k') nativeKKeydowns++; }, true);
flagGroup.addEventListener('click', event => {
    const button = event.target.closest('button[data-testid]');
    if (!button) return;
    const flag = button.dataset.testid.match(/^flag-(.+)-(?:yes|no)$/)?.[1];
    if (!flag) return;
    flagGroup.querySelectorAll(`[data-testid^="flag-${flag}-"]`).forEach(
        option => option.setAttribute('aria-pressed', String(option === button)));
});
Object.defineProperties(video, {
    currentSrc: { configurable: true, get: () => 'https://fixture.invalid/session/left.mp4?temporary=signature' },
    duration: { configurable: true, get: () => 100 },
    currentTime: { configurable: true, get: () => currentTime }
});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const marks = container => container.querySelectorAll('[data-tb-video-mark]');
const storedMarks = storageKey => JSON.parse(localStorage.getItem(storageKey) || '[]');
const storedTimes = storageKey => storedMarks(storageKey).map(mark => typeof mark === 'number' ? mark : mark.time);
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
        assert(storedMarks(key)[0].time === 25 && storedMarks(key)[0].type === 'face', 'Reload changed saved mark');
        assert(document.querySelector('[data-tb-marks-toggle]').textContent === 'Dấu (1)', 'Reloaded count incorrect');
        document.querySelector('[data-tb-marks-toggle]').click();
        const panel = document.querySelector('[data-tb-marks-panel]');
        assert(!panel.hidden && panel.textContent.includes('Face / PII') && panel.textContent.includes('1. 0:25') && !panel.textContent.includes('giây'), 'Reloaded list missing the formatted time');
        mouseAtMark(ruler, 'dblclick');
        assert(storedMarks(key).length === 0, 'Double click did not delete mark');
        assert(marks(ruler).length === 0 && marks(overview).length === 0, 'Deleted mark remained visible');
        assert(document.querySelector('[data-tb-marks-toggle]').textContent === 'Dấu (0)', 'Count not updated after marker deletion');
        result.textContent = 'PASS: placement, zoom, keyboard guards, task isolation, reload, delete and storage errors';
        result.dataset.status = 'pass';
        sessionStorage.removeItem(stateKey);
        localStorage.removeItem(key);
        localStorage.removeItem(legacyKey);
        localStorage.removeItem(otherKey);
        localStorage.removeItem(otherLegacyKey);
        localStorage.removeItem(legacyTaskKey);
        localStorage.removeItem(legacyTaskOldKey);
        history.replaceState(null, '', originalUrl);
    } else {
        localStorage.removeItem(key);
        localStorage.removeItem(legacyKey);
        localStorage.removeItem(otherKey);
        localStorage.removeItem(otherLegacyKey);
        localStorage.removeItem(legacyTaskKey);
        localStorage.removeItem(legacyTaskOldKey);
        keyboard('keydown', 'p');
        keyboard('keyup', 'p');
        assert(nativePKeydowns === 1 && localStorage.getItem(key) === null, 'P did not retain its native behavior');
        const blockedKEvent = keyboard('keydown', 'k');
        assert(!blockedKEvent && nativeKKeydowns === 0, 'K was not disabled on the episode page');
        const editableKEvent = keyboard('keydown', 'k', document.getElementById('typing'));
        assert(editableKEvent && nativeKKeydowns === 1, 'K was blocked while typing');
        keyboard('keyup', 'k', document.getElementById('typing'));
        keypress();
        assert(marks(ruler).length === 1 && marks(overview).length === 1, 'Alt did not create both markers');
        assert(marks(ruler)[0].dataset.tbVideoMarkType === 'face' &&
            getComputedStyle(marks(ruler)[0].firstElementChild).backgroundColor === 'rgb(250, 204, 21)', 'Alt marker is not yellow');
        assert(storedMarks(key)[0].time === 25 && storedMarks(key)[0].type === 'face', 'Alt did not save a face marker');
        currentTime = 40;
        const commaKeyEvent = keyboard('keydown', ',', document.body);
        assert(!commaKeyEvent && JSON.stringify(storedTimes(key)) === '[25,40]', ', did not add a marker or prevent its default action');
        assert(storedMarks(key)[1].type === 'people' &&
            flagGroup.querySelector('[data-testid="flag-bystanders-yes"]').getAttribute('aria-pressed') === 'true',
        ', did not save a People marker and select People Yes');
        assert(marks(ruler)[1].dataset.tbVideoMarkType === 'people' &&
            getComputedStyle(marks(ruler)[1].firstElementChild).backgroundColor === 'rgb(134, 239, 172)',
        'People marker was not light green');
        keyboard('keyup', ',');
        const commaKeyInInput = keyboard('keydown', ',', document.getElementById('typing'));
        assert(commaKeyInInput && JSON.parse(localStorage.getItem(key)).length === 2, ', marked while typing');
        keyboard('keyup', ',', document.getElementById('typing'));
        const alertsBeforeDuplicate = alerts.length;
        currentTime = 40.75;
        const duplicateEvent = keyboard('keydown', '.');
        assert(!duplicateEvent && storedMarks(key).length === 2, 'A marker was added in an already marked display second');
        assert(alerts.length === alertsBeforeDuplicate + 1 &&
            alerts[alerts.length - 1].includes('Đã có dấu marking tại thời điểm này'),
        'Duplicate timestamp validation was not reported');
        assert(flagGroup.querySelector('[data-testid="flag-faces_or_pii-yes"]').getAttribute('aria-pressed') === 'false',
            'Duplicate marker changed the Face / PII flag');
        currentTime = 45;
        const periodKeyEvent = keyboard('keydown', '.');
        assert(!periodKeyEvent && JSON.stringify(storedTimes(key)) === '[25,40,45]', '. did not add a marker or prevent its default action');
        assert(storedMarks(key)[2].type === 'face' &&
            flagGroup.querySelector('[data-testid="flag-faces_or_pii-yes"]').getAttribute('aria-pressed') === 'true',
        '. did not save a face marker and select Face / PII Yes');
        assert(marks(ruler)[2].dataset.tbVideoMarkType === 'face' &&
            getComputedStyle(marks(ruler)[2].firstElementChild).backgroundColor === 'rgb(250, 204, 21)',
        'Face marker was not yellow');
        keyboard('keyup', '.');
        const periodKeyInInput = keyboard('keydown', '.', document.getElementById('typing'));
        assert(periodKeyInInput && JSON.parse(localStorage.getItem(key)).length === 3, '. marked while typing');
        keyboard('keyup', '.', document.getElementById('typing'));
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
        assert(toggle && toggle.textContent === 'Dấu (3)', 'Marker count missing');
        assert(toggle.parentElement.previousElementSibling.contains(document.querySelector('[data-testid="bench-shortcuts"]')), 'Menu not next to keyboard shortcut');
        toggle.click();
        const columns = panel.querySelectorAll('section');
        assert(!panel.hidden && columns.length === 2 && columns[0].textContent.includes('People') &&
            columns[0].textContent.includes('1. 0:40') && columns[1].textContent.includes('Face / PII') &&
            columns[1].textContent.includes('1. 0:25') && columns[1].textContent.includes('2. 0:45') &&
            !panel.textContent.includes('giây'), 'Mark menu did not split and number both types independently');
        const panelRect = panel.getBoundingClientRect();
        const toggleRect = toggle.getBoundingClientRect();
        assert(panelRect.bottom <= toggleRect.top && panelRect.top >= 0, 'Mark list did not open above the button within the viewport');
        const removeRect = panel.querySelector('[data-tb-mark-delete]').getBoundingClientRect();
        const hit = document.elementFromPoint((removeRect.left + removeRect.right) / 2, (removeRect.top + removeRect.bottom) / 2);
        assert(hit?.closest('[data-tb-mark-delete]'), 'Mark list was clipped by its parent');
        assert(Math.abs(parseFloat(marks(ruler)[0].style.left) - 25) < 0.01, 'Ruler mark positioned incorrectly');
        assert(Math.abs(parseFloat(marks(overview)[0].style.left) - 27.5) < 0.01, 'Overview mark positioned incorrectly');
        panel.querySelector('[data-tb-mark-delete="1"]').click();
        assert(toggle.textContent === 'Dấu (2)' && JSON.stringify(storedTimes(key)) === '[25,45]', 'Comma marker could not be deleted');
        panel.querySelector('[data-tb-mark-delete="1"]').click();
        assert(toggle.textContent === 'Dấu (1)' && JSON.stringify(storedTimes(key)) === '[25]', 'Period marker could not be deleted');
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
        assert(storedMarks(key).length === 1, 'Typing or shortcuts created a marker');
        assert(nativePKeydowns === 2, 'Alt+P was blocked from the native handler');
        currentTime = 50;
        keypress();
        assert(toggle.textContent === 'Dấu (2)' && panel.querySelectorAll('[data-tb-mark-delete]').length === 2, 'List did not update for new mark');
        panel.querySelector('[data-tb-mark-delete="0"]').click();
        assert(toggle.textContent === 'Dấu (1)' && storedTimes(key)[0] === 50, 'Delete one removed the wrong marker');
        assert(!panel.hidden, 'Deleting a marker closed the list');
        currentTime = 25;
        keypress();
        window.confirm = () => false;
        panel.querySelector('[data-tb-marks-clear]').click();
        assert(storedMarks(key).length === 2, 'Cancelled delete all changed markers');
        window.confirm = () => true;
        panel.querySelector('[data-tb-marks-clear]').click();
        assert(toggle.textContent === 'Dấu (0)' && storedMarks(key).length === 0, 'Delete all did not clear markers');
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
        assert(storedMarks(otherKey)[0].time === 50 && storedMarks(otherKey)[0].type === 'face', 'Other task did not get separate marks');
        history.replaceState(null, '', '/tasks/timeline-test-a');
        await until(() => marks(overview).length === 2, 'Original task marks did not return');
        history.replaceState(null, '', '/tasks/timeline-test-legacy');
        localStorage.setItem(legacyTaskOldKey, JSON.stringify([6680]));
        await until(() => toggle.textContent === 'Dấu (1)', 'Legacy marks were not loaded');
        if (panel.hidden) toggle.click();
        let legacyColumns = panel.querySelectorAll('section');
        assert(legacyColumns[1].textContent.includes('1. 1:51:20') && !panel.textContent.includes('6680') &&
            !panel.textContent.includes('giây'), 'Legacy time was not formatted without total seconds');
        const migrationEvent = keyboard('keydown', ',');
        assert(!migrationEvent, 'Comma did not add a mark after legacy migration');
        const migratedMarks = storedMarks(legacyTaskKey);
        assert(migratedMarks.length === 2 && migratedMarks[0].time === 6680 && migratedMarks[0].type === 'face' &&
            migratedMarks[1].time === 50 && migratedMarks[1].type === 'people', 'Legacy marks were not migrated to typed marks');
        legacyColumns = panel.querySelectorAll('section');
        assert(legacyColumns[0].textContent.includes('1. 0:50') && legacyColumns[1].textContent.includes('1. 1:51:20'),
            'People and Face lists did not number independently');
        localStorage.removeItem(legacyTaskKey);
        localStorage.removeItem(legacyTaskOldKey);
        history.replaceState(null, '', '/tasks/timeline-test-a');
        await until(() => marks(overview).length === 2, 'Original task marks did not return after migration test');
        localStorage.setItem(key, 'invalid');
        const alertsBeforeInvalidStorage = alerts.length;
        keypress();
        assert(alerts.length === alertsBeforeInvalidStorage + 1 && localStorage.getItem(key) === 'invalid',
            'Invalid storage was not reported or was overwritten');
        localStorage.setItem(key, JSON.stringify([{ time: 25, type: 'face' }]));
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
    localStorage.removeItem(legacyKey);
    localStorage.removeItem(otherKey);
    localStorage.removeItem(otherLegacyKey);
    localStorage.removeItem(legacyTaskKey);
    localStorage.removeItem(legacyTaskOldKey);
    history.replaceState(null, '', originalUrl);
} finally {
    window.alert = originalAlert;
    window.confirm = originalConfirm;
}
