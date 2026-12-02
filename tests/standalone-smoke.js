(async () => {
    const result = document.getElementById('result');
    const saved = new Map(['tb_fetch_active_state', 'tb_fetch_schedule', 'tb_fetch_schedule_state', 'tbHelperSegmentClipboard']
        .map(key => [key, localStorage.getItem(key)]));
    const originalFetch = window.fetch;
    const originalAlert = window.alert;
    const originalUrl = location.href;
    const originalSetTimeout = window.setTimeout;
    const originalSetInterval = window.setInterval;
    const timers = [];
    const alerts = [];
    const modular = new URLSearchParams(location.search).has('modular');
    const consoleMode = new URLSearchParams(location.search).has('console');
    const params = new URLSearchParams(location.search);
    const version = params.has('v25') ? 'AutoV25.js' : params.has('v24') ? 'AutoV24.js' : params.has('v23') ? 'AutoV23.js' : params.has('v22') ? 'AutoV22.js' : 'AutoV21.js';
    const hasV23Features = ['AutoV23.js', 'AutoV24.js', 'AutoV25.js'].includes(version);
    const hasV24Features = version === 'AutoV24.js' || version === 'AutoV25.js';
    const hasDuplicateValidation = version === 'AutoV25.js';
    const skipsFlagCopyPaste = hasV24Features || modular;
    let markTime = 25;
    window.setTimeout = (...args) => { const id = originalSetTimeout(...args); timers.push(id); return id; };
    window.setInterval = (...args) => { const id = originalSetInterval(...args); timers.push(id); return id; };
    const names = ['faces_or_pii', 'locomotion', 'vehicles', 'bystanders', 'hands_out_of_frame'];
    const group = document.querySelector('[data-testid="episode-flags"]');
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const assert = (condition, message) => { if (!condition) throw new Error(message); };
    const setFlags = value => group.querySelectorAll('button').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.value === value));
    });

    try {
        window.alert = message => alerts.push(message);
        localStorage.setItem('tb_fetch_active_state', 'false');
        localStorage.setItem('tb_fetch_schedule', '{"enabled":false,"ranges":[]}');
        if (hasV23Features || modular) {
            history.replaceState(null, '', '/tasks/standalone-test');
            const markIdentity = JSON.stringify(['standalone-test', '/fixture/']);
            const key = `tb_video_marks_v${hasV24Features || modular ? 2 : 1}:` + markIdentity;
            const legacyMarkKey = 'tb_video_marks_v1:' + markIdentity;
            saved.set(key, localStorage.getItem(key));
            if (legacyMarkKey !== key) saved.set(legacyMarkKey, localStorage.getItem(legacyMarkKey));
            localStorage.removeItem(key);
            if (legacyMarkKey !== key) localStorage.removeItem(legacyMarkKey);
            const bench = document.querySelector('[data-testid="episode-bench"]');
            const video = document.createElement('video');
            Object.defineProperties(video, {
                currentSrc: { get: () => 'https://fixture.invalid/fixture/video.mp4?signature=test' },
                duration: { get: () => 100 },
                currentTime: { get: () => markTime }
            });
            bench.append(video);
            const overview = document.createElement('div');
            overview.dataset.testid = 'overview-navigator';
            const ruler = document.createElement('div');
            ruler.dataset.testid = 'time-ruler';
            ruler.innerHTML = '<div style="left:20%"><span class="font-mono">0:20</span></div><div style="left:80%"><span class="font-mono">1:20</span></div>';
            bench.append(overview, ruler);
        }
        let bundleSource;
        if (consoleMode) {
            const response = await originalFetch(`../${version}`);
            assert(response.ok, 'Could not load bundle for console test');
            bundleSource = await response.text();
        }
        window.fetch = async () => { throw new Error('Unexpected network request in standalone smoke test'); };
        for (const name of names) {
            const buttons = [];
            for (const value of ['yes', 'no']) {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.testid = `flag-${name}-${value}`;
                button.dataset.value = value;
                button.setAttribute('aria-pressed', 'false');
                button.addEventListener('click', () => buttons.forEach(other =>
                    other.setAttribute('aria-pressed', String(other === button))));
                buttons.push(button);
                group.append(button);
            }
        }
        const settingButtons = Array.from(document.querySelectorAll('[data-testid="label-collection-setting"] button'));
        settingButtons.forEach(button => button.addEventListener('click', () => settingButtons.forEach(other =>
            other.setAttribute('aria-pressed', String(other === button)))));
        let visits = 0;
        const snapshots = [];
        document.querySelectorAll('[data-testid^="episode-index-row-"]').forEach(button => {
            button.addEventListener('click', () => {
                if (visits) snapshots.push(names.every(name =>
                    group.querySelector(`[data-testid="flag-${name}-yes"]`).getAttribute('aria-pressed') === 'true'));
                visits++;
                setFlags('no');
            });
        });

        if (consoleMode) {
            assert(document.currentScript === null, 'Console test unexpectedly has a current script');
            (0, eval)(bundleSource);
        } else {
            const script = document.createElement('script');
            script.src = modular ? '../common.js' : `../${version}`;
            script.onerror = () => { result.textContent = 'FAIL: bundle did not load'; result.dataset.status = 'fail'; };
            document.head.append(script);
        }
        for (let i = 0; i < 100 && !document.getElementById('tb-inject-copy'); i++) await wait(50);
        assert(document.getElementById('tb-inject-copy'), 'Toolbar did not start');
        assert(document.getElementById('tb-transport-rate-10'), 'Video module did not start');
        assert(document.getElementById('tb-label-tool-menu'), 'Suggestions module did not start');
        assert(document.getElementById('custom-work-time-btn'), 'Work overview module did not start');
        assert(document.querySelector('.tb-fetch-toggle')?.dataset.active === 'false', 'Auto-Fetch was not disabled');

        if (version !== 'AutoV21.js' || modular) {
            const field = document.getElementById('tb-fill-field');
            assert(field && field.value === 'l3', 'Field selector or default L3 missing');
            field.value = 'activity';
            document.getElementById('tb-l3-custom-input').value = 'updated-id';
            document.getElementById('tb-inject-single-l3').click();
            await wait(100);
            assert(document.querySelector('[data-testid="activity"]').value === 'updated-id', 'Activity / ID fill failed');
            document.querySelector('[data-testid="activity"]').value = 'box-picking';
        }
        if (hasV23Features || modular) {
            const shortcuts = document.querySelectorAll('[data-tb-flag]');
            assert(shortcuts.length === 5, 'Five flag shortcuts missing');
            shortcuts[0].click();
            assert(group.querySelector('[data-testid="flag-faces_or_pii-yes"]').getAttribute('aria-pressed') === 'true', 'Flag shortcut did not select yes');
            shortcuts[0].click();
            assert(group.querySelector('[data-testid="flag-faces_or_pii-no"]').getAttribute('aria-pressed') === 'true', 'Flag shortcut did not select no');
            const setting = document.querySelector('[data-tb-setting-shortcut]');
            assert(setting, 'Setting shortcut missing');
            setting.click();
            assert(settingButtons[0].getAttribute('aria-pressed') === 'true', 'Setting shortcut did not select Indoor');
            setting.click();
            assert(settingButtons[1].getAttribute('aria-pressed') === 'true', 'Setting shortcut did not select Outdoor');
            document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt', altKey: true, bubbles: true }));
            document.body.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt', bubbles: true }));
            assert(document.querySelectorAll('[data-tb-video-mark]').length === 2, 'Alt did not create timeline and overview marks');
            assert(Math.abs(parseFloat(document.querySelector('[data-testid="time-ruler"] [data-tb-video-mark]').style.left) - 25) < 0.01, 'Timeline marker position incorrect');
            if (hasV24Features) {
                markTime = 40;
                const commaEvent = new KeyboardEvent('keydown', { key: ',', bubbles: true, cancelable: true });
                document.body.dispatchEvent(commaEvent);
                assert(commaEvent.defaultPrevented && document.querySelectorAll('[data-tb-video-mark]').length === 4, 'Comma did not create timeline and overview marks');
                assert(group.querySelector('[data-testid="flag-bystanders-yes"]').getAttribute('aria-pressed') === 'true', 'Comma did not select People Yes');
                assert(getComputedStyle(document.querySelector('[data-tb-video-mark-type="people"] > span')).backgroundColor === 'rgb(134, 239, 172)', 'People mark was not light green');
                if (hasDuplicateValidation) {
                    markTime = 40.5;
                    const duplicateEvent = new KeyboardEvent('keydown', { key: '.', bubbles: true, cancelable: true });
                    document.body.dispatchEvent(duplicateEvent);
                    assert(duplicateEvent.defaultPrevented && document.querySelectorAll('[data-tb-video-mark]').length === 4,
                        'Duplicate timestamp was added to the V25 bundle');
                    assert(alerts.length === 1 && alerts[0].includes('Đã có dấu marking tại thời điểm này'),
                        'V25 bundle did not report duplicate timestamp validation');
                    assert(group.querySelector('[data-testid="flag-faces_or_pii-yes"]').getAttribute('aria-pressed') === 'false',
                        'Duplicate timestamp changed the Face / PII flag');
                }
                markTime = 45;
                const periodEvent = new KeyboardEvent('keydown', { key: '.', bubbles: true, cancelable: true });
                document.body.dispatchEvent(periodEvent);
                assert(periodEvent.defaultPrevented && document.querySelectorAll('[data-tb-video-mark]').length === 6, 'Period did not create timeline and overview marks');
                assert(group.querySelector('[data-testid="flag-faces_or_pii-yes"]').getAttribute('aria-pressed') === 'true', 'Period did not select Face / PII Yes');
                assert(getComputedStyle(document.querySelector('[data-testid="time-ruler"] [data-tb-video-mark-type="face"] > span')).backgroundColor === 'rgb(250, 204, 21)', 'Face mark was not yellow');
            }
            const kEvent = new KeyboardEvent('keydown', { key: 'k', bubbles: true, cancelable: true });
            document.body.dispatchEvent(kEvent);
            assert(kEvent.defaultPrevented === hasV24Features, 'K shortcut state did not match the selected version');
            if (hasV24Features) {
                const inputKEvent = new KeyboardEvent('keydown', { key: 'k', bubbles: true, cancelable: true });
                document.getElementById('tb-l3-custom-input').dispatchEvent(inputKEvent);
                assert(!inputKEvent.defaultPrevented, 'K was blocked while typing');
            }
            const markToggle = document.querySelector('[data-tb-marks-toggle]');
            const expectedMarkCount = hasV24Features ? 3 : 1;
            assert(markToggle?.textContent === `Dấu (${expectedMarkCount})`, 'Mark count missing');
            markToggle.click();
            const markPanel = document.querySelector('[data-tb-marks-panel]');
            if (hasV24Features) {
                assert(markPanel.textContent.includes('People') && markPanel.textContent.includes('Face / PII'), 'Typed mark columns missing');
                assert(!markPanel.hidden && markPanel.textContent.includes('1. 0:25') && !markPanel.textContent.includes('giây'), 'Mark time format is incorrect');
                assert(markPanel.querySelectorAll('[data-tb-mark-delete]').length === 3, 'Comma or period mark missing from list');
                markPanel.querySelector('[data-tb-mark-delete="2"]').click();
                assert(markToggle.textContent === 'Dấu (2)' && document.querySelectorAll('[data-tb-video-mark]').length === 4, 'Period mark delete failed');
                markPanel.querySelector('[data-tb-mark-delete="1"]').click();
                assert(markToggle.textContent === 'Dấu (1)' && document.querySelectorAll('[data-tb-video-mark]').length === 2, 'Comma mark delete failed');
            } else {
                assert(!markPanel.hidden && markPanel.textContent.includes('25.00 giây'), 'Mark list missing time');
            }
            markPanel.querySelector('[data-tb-mark-delete]').click();
            assert(markToggle.textContent === 'Dấu (0)' && !document.querySelector('[data-tb-video-mark]'), 'Mark list delete failed');
        }

        setFlags('yes');
        document.getElementById('tb-inject-copy').click();
        if (skipsFlagCopyPaste) {
            assert(!Object.prototype.hasOwnProperty.call(JSON.parse(localStorage.getItem('tbHelperSegmentClipboard')), 'episodeFlags'), 'Copy included the five Yes/No fields');
        }
        document.querySelector('textarea').value = 'changed';
        setFlags('no');
        document.getElementById('tb-inject-paste').click();
        await wait(100);
        assert(document.querySelector('textarea').value === 'Copied description', 'Paste lost description');
        assert(names.every(name => (group.querySelector(`[data-testid="flag-${name}-yes"]`).getAttribute('aria-pressed') === 'true') === !skipsFlagCopyPaste), 'Paste did not preserve the expected Yes/No behavior');
        document.getElementById('tb-inject-paste-all').click();
        for (let i = 0; i < 100 && document.getElementById('tb-inject-paste-all').disabled; i++) await wait(50);
        assert(visits === 2 && snapshots.length === 1 && snapshots[0] === !skipsFlagCopyPaste, 'Paste All changed Yes/No fields on first episode');
        assert(names.every(name => (group.querySelector(`[data-testid="flag-${name}-yes"]`).getAttribute('aria-pressed') === 'true') === !skipsFlagCopyPaste), 'Paste All changed Yes/No fields on last episode');
        const loadedModules = performance.getEntriesByType('resource').some(entry => entry.name.includes('/modules/'));
        assert(modular ? loadedModules : !loadedModules, modular ? 'Modular entry did not load modules' : 'Bundle loaded external modules');
        result.textContent = `PASS: ${consoleMode ? 'console' : modular ? 'modular' : 'standalone'} startup, marking, Paste, Paste All, module requests verified`;
        result.dataset.status = 'pass';
    } catch (error) {
        result.textContent = `FAIL: ${error.message}`;
        result.dataset.status = 'fail';
        console.error(error);
    } finally {
        timers.forEach(id => { clearTimeout(id); clearInterval(id); });
        window.setTimeout = originalSetTimeout;
        window.setInterval = originalSetInterval;
        window.fetch = originalFetch;
        window.alert = originalAlert;
        for (const [key, value] of saved) {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, value);
        }
        history.replaceState(null, '', originalUrl);
    }
})();
