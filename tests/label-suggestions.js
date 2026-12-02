import { startEpisodeLabelSuggestions } from '../modules/episode-label-suggestions.js';
import { runCopySegment, runPasteSegment, runPasteAllSegments } from '../modules/episode-copy-paste-l3.js';
import { isLabelPasteActive } from '../modules/episode-label-fields.js';

const result = document.getElementById('result');
const desc = document.querySelector('[data-testid="label-task-description"]');
const activity = document.querySelector('[data-testid="activity"]');
const skill = document.querySelector('[data-testid="skill"]');
const keys = ['tb-standalone-label-data-v1', 'tbHelperSegmentClipboard', 'tb-test-auth'];
const flagNames = ['faces_or_pii', 'locomotion', 'vehicles', 'bystanders', 'hands_out_of_frame'];
const flagGroup = document.querySelector('[data-testid="episode-flags"]');
const flagButtons = {};
for (const name of flagNames) {
    flagButtons[name] = {};
    for (const value of ['yes', 'no']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.testid = `flag-${name}-${value}`;
        button.setAttribute('aria-pressed', 'false');
        button.textContent = value;
        button.addEventListener('click', () => {
            const wasSelected = button.getAttribute('aria-pressed') === 'true';
            for (const other of Object.values(flagButtons[name])) other.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-pressed', String(!wasSelected));
        });
        flagButtons[name][value] = button;
        flagGroup.append(button);
    }
}
function setFlags(values) {
    for (const name of flagNames) {
        for (const value of ['yes', 'no']) {
            flagButtons[name][value].setAttribute('aria-pressed', String(values[name] === value));
        }
    }
}
function assertFlags(values, message) {
    for (const name of flagNames) {
        for (const value of ['yes', 'no']) {
            assert((flagButtons[name][value].getAttribute('aria-pressed') === 'true') === (values[name] === value), `${message}: ${name} ${value}`);
        }
    }
}
const copiedFlags = { faces_or_pii: 'yes', locomotion: 'no', vehicles: 'yes', bystanders: 'no' };
const destinationFlags = { faces_or_pii: 'no', locomotion: 'yes', vehicles: 'yes', bystanders: 'yes', hands_out_of_frame: 'yes' };
const saved = new Map(keys.map(key => [key, localStorage.getItem(key)]));
const originalFetch = window.fetch;
const originalUrl = location.href;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

async function until(predicate, message) {
    for (let i = 0; i < 100; i++) {
        if (predicate()) return;
        await wait(20);
    }
    throw new Error(message);
}

try {
    history.replaceState(null, '', '/tasks/current');
    localStorage.removeItem(keys[0]);
    localStorage.setItem(keys[2], 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ0ZXN0In0.xxxxxx');
    window.fetch = async url => {
        const path = new URL(url).pathname;
        let payload;
        if (path === '/api/v1/tasks/current') payload = { environment_l1: 'Retail', business_name: 'Shop A' };
        else if (path === '/api/v1/tasks') payload = { data: [{ id: 'collected', status: 'delivered' }], pagination: { total: 1 } };
        else if (path === '/api/v1/tasks/collected') payload = { environment_l1: 'Retail', business_name: 'Shop A', submission: { id: 'submission' } };
        else if (path === '/api/v1/submissions/submission') payload = {
            artifacts: [{ data: { episodes: [{ labels: { task_description: 'Collected description', activity_key: 'box-picking' } }] } }]
        };
        else throw new Error('Unexpected API request: ' + path);
        return new Response(JSON.stringify(payload), {
            status: 200, headers: { 'Content-Type': 'application/json' }
        });
    };

    startEpisodeLabelSuggestions();
    window.tbLabelTool.importRecords([
        { taskId: 'match', l1: 'Retail', biz: 'Shop A', rows: [{ desc: 'Matching description', act: 'box-picking' }] },
        { taskId: 'other', l1: 'Retail', biz: 'Shop B', rows: [{ desc: 'Different business' }] }
    ]);
    assert(document.querySelector('#tb-label-tool-menu'), 'Collect/Upload menu missing');
    const popup = document.getElementById('tb-standalone-label-suggest');
    desc.blur();
    desc.focus();
    desc.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await until(() => window.tbLabelTool.status().suggestions === 1, 'Matching profile did not load');
    assert(!popup.hidden && popup.textContent.includes('Matching description'), 'Matching suggestion not shown');
    assert(!popup.textContent.includes('Different business'), 'Suggestion ignored Business filter');

    desc.value = 'Copied description';
    activity.value = 'box-picking';
    skill.value = 'Handling';
    setFlags(copiedFlags);
    runCopySegment();
    assertFlags(copiedFlags, 'Copy changed flags');
    assert(!Object.prototype.hasOwnProperty.call(JSON.parse(localStorage.getItem('tbHelperSegmentClipboard')), 'episodeFlags'), 'Copy included the five Yes/No fields');
    desc.value = '';
    activity.value = '';
    setFlags(destinationFlags);
    const single = runPasteSegment();
    assert(popup.hidden && isLabelPasteActive(), 'Paste did not close or suppress suggestions');
    desc.dispatchEvent(new Event('input', { bubbles: true }));
    assert(popup.hidden, 'Input during Paste reopened suggestions');
    await single;
    assert(popup.hidden && !isLabelPasteActive(), 'Paste left suggestions open or suppression active');
    assert(desc.value === 'Copied description' && activity.value === 'box-picking', 'Paste lost copied values');
    assertFlags(destinationFlags, 'Paste changed the five Yes/No fields');

    desc.focus();
    desc.dispatchEvent(new Event('input', { bubbles: true }));
    assert(!popup.hidden, 'Suggestions did not reopen on normal input after Paste');
    const firstPaste = runPasteSegment();
    await wait(100);
    const secondPaste = runPasteSegment();
    await firstPaste;
    assert(isLabelPasteActive() && popup.hidden, 'Overlapping Paste ended suppression too early');
    await secondPaste;
    assertFlags(destinationFlags, 'Repeated Paste changed the five Yes/No fields');
    assert(!isLabelPasteActive() && popup.hidden, 'Overlapping Paste left suppression active');
    desc.dispatchEvent(new Event('input', { bubbles: true }));
    assert(!popup.hidden, 'Suggestions did not reopen after overlapping Paste');

    let visited = 0;
    let openedDuringSwitch = false;
    const episodeFlagSnapshots = [];
    document.querySelectorAll('[data-testid^="episode-index-row-"]').forEach(button => {
        button.addEventListener('click', () => {
            if (visited > 0) episodeFlagSnapshots.push(flagNames.map(name =>
                ['yes', 'no'].find(value => flagButtons[name][value].getAttribute('aria-pressed') === 'true')));
            visited++;
            setFlags(destinationFlags);
            desc.focus();
            desc.dispatchEvent(new Event('input', { bubbles: true }));
            if (!popup.hidden || !isLabelPasteActive()) openedDuringSwitch = true;
        });
    });
    const all = runPasteAllSegments();
    assert(popup.hidden && isLabelPasteActive(), 'Paste All did not suppress suggestions');
    await all;
    assert(visited === 2, 'Paste All did not visit both episodes');
    assert(!openedDuringSwitch, 'Episode switch reopened suggestions during Paste All');
    assert(popup.hidden && !isLabelPasteActive(), 'Paste All left suggestions open or suppression active');
    assert(desc.value === 'Copied description' && activity.value === 'box-picking', 'Paste All lost copied values');
    assertFlags(destinationFlags, 'Paste All changed the five Yes/No fields on last episode');
    assert(episodeFlagSnapshots.length === 1 && episodeFlagSnapshots[0].every((value, index) => value === destinationFlags[flagNames[index]]), 'Paste All changed the five Yes/No fields on previous episode');

    const allFlags = { ...copiedFlags, hands_out_of_frame: 'no' };
    setFlags(allFlags);
    runCopySegment();
    const reloadedCopy = await import('../modules/episode-copy-paste-l3.js?reload-test');
    setFlags(destinationFlags);
    await reloadedCopy.runPasteSegment();
    assertFlags(destinationFlags, 'Reloaded clipboard changed the five Yes/No fields');

    localStorage.setItem('tbHelperSegmentClipboard', JSON.stringify({ description: 'Old clipboard', episodeFlags: copiedFlags }));
    const legacyCopy = await import('../modules/episode-copy-paste-l3.js?legacy-test');
    setFlags(destinationFlags);
    await legacyCopy.runPasteSegment();
    assertFlags(destinationFlags, 'Legacy clipboard changed the five Yes/No fields');

    desc.focus();
    desc.dispatchEvent(new Event('input', { bubbles: true }));
    assert(!popup.hidden, 'Suggestions did not reopen after Paste All');
    popup.querySelector('.tbls-item').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await until(() => desc.value === 'Matching description', 'Selecting suggestion did not fill description');
    assert(activity.value === 'box-picking', 'Selecting suggestion did not fill activity');
    assert(popup.hidden, 'Selecting suggestion left popup open');
    const collected = await window.tbLabelTool.collect();
    const record = window.tbLabelTool.data().find(item => item.taskId === 'collected');
    assert(collected.fetched === 1 && record?.l1 === 'Retail' && record.biz === 'Shop A', 'Collect Data lost task group');
    assert(record.rows[0].desc === 'Collected description', 'Collect Data lost episode labels');
    result.textContent = 'PASS: L1/Business, Paste, Paste All, Yes/No exclusion, normal input, apply and collect';
    result.dataset.status = 'pass';
} catch (error) {
    result.textContent = `FAIL: ${error.message}`;
    result.dataset.status = 'fail';
    console.error(error);
} finally {
    window.tbLabelTool?.destroy();
    window.fetch = originalFetch;
    for (const [key, value] of saved) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    }
    history.replaceState(null, '', originalUrl);
}
