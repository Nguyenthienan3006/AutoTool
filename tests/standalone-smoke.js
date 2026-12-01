(async () => {
    const result = document.getElementById('result');
    const saved = new Map(['tb_fetch_active_state', 'tb_fetch_schedule', 'tb_fetch_schedule_state', 'tbHelperSegmentClipboard']
        .map(key => [key, localStorage.getItem(key)]));
    const originalFetch = window.fetch;
    const originalSetTimeout = window.setTimeout;
    const originalSetInterval = window.setInterval;
    const timers = [];
    const modular = new URLSearchParams(location.search).has('modular');
    const consoleMode = new URLSearchParams(location.search).has('console');
    const version = new URLSearchParams(location.search).has('v22') ? 'AutoV22.js' : 'AutoV21.js';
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
        localStorage.setItem('tb_fetch_active_state', 'false');
        localStorage.setItem('tb_fetch_schedule', '{"enabled":false,"ranges":[]}');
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

        if (version === 'AutoV22.js' || modular) {
            const field = document.getElementById('tb-fill-field');
            assert(field && field.value === 'l3', 'Field selector or default L3 missing');
            field.value = 'activity';
            document.getElementById('tb-l3-custom-input').value = 'updated-id';
            document.getElementById('tb-inject-single-l3').click();
            await wait(100);
            assert(document.querySelector('[data-testid="activity"]').value === 'updated-id', 'Activity / ID fill failed');
            document.querySelector('[data-testid="activity"]').value = 'box-picking';
        }

        setFlags('yes');
        document.getElementById('tb-inject-copy').click();
        document.querySelector('textarea').value = 'changed';
        setFlags('no');
        document.getElementById('tb-inject-paste').click();
        await wait(100);
        assert(document.querySelector('textarea').value === 'Copied description', 'Paste lost description');
        assert(names.every(name => group.querySelector(`[data-testid="flag-${name}-yes"]`).getAttribute('aria-pressed') === 'true'), 'Paste lost flags');
        document.getElementById('tb-inject-paste-all').click();
        for (let i = 0; i < 100 && document.getElementById('tb-inject-paste-all').disabled; i++) await wait(50);
        assert(visits === 2 && snapshots.length === 1 && snapshots[0], 'Paste All lost flags on first episode');
        assert(names.every(name => group.querySelector(`[data-testid="flag-${name}-yes"]`).getAttribute('aria-pressed') === 'true'), 'Paste All lost flags on last episode');
        const loadedModules = performance.getEntriesByType('resource').some(entry => entry.name.includes('/modules/'));
        assert(modular ? loadedModules : !loadedModules, modular ? 'Modular entry did not load modules' : 'Bundle loaded external modules');
        result.textContent = `PASS: ${consoleMode ? 'console' : modular ? 'modular' : 'standalone'} startup, modules, Paste, Paste All, module requests verified`;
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
        for (const [key, value] of saved) {
            if (value === null) localStorage.removeItem(key);
            else localStorage.setItem(key, value);
        }
    }
})();
