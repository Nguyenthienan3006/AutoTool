import * as ai from '../modules/episode-ai-autofill.js';
import * as copy from '../modules/episode-copy-paste-l3.js';
import { startToolbarKeyboardShortcuts } from '../modules/toolbar-keyboard-shortcuts.js';

const result = document.getElementById('result');
const desc = document.querySelector('[data-testid="label-task-description"]');
const activity = document.querySelector('[data-testid="activity"]');
const skill = document.querySelector('[data-testid="skill"]');
const keyName = 'tb_gemini_api_key_custom';
const originalKey = localStorage.getItem(keyName);
const originalClipboard = localStorage.getItem('tbHelperSegmentClipboard');
const originalFetch = window.fetch;
const originalAlert = window.alert;
const alerts = [];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

try {
    localStorage.removeItem(keyName);
    window.alert = message => alerts.push(message);
    window.fetch = async () => new Response(JSON.stringify({
        steps: [{
            type: 'model_output',
            content: [{ type: 'text', text: JSON.stringify([{
                desc: 'Picking up the box',
                act: 'box-picking',
                skill: 'Pick and Place / Object Handling',
                difficulty: 'Easy'
            }]) }]
        }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });

    startToolbarKeyboardShortcuts({
        aiAutofill: true, copyPasteL3: true, autoFetch: false, earningsReport: false
    }, ai, copy, null);
    await wait(600);
    assert(document.getElementById('tb-inject-loop'), 'Fill All control missing');
    assert(document.getElementById('tb-inject-copy'), 'Copy control missing');
    assert(!document.querySelector('.tb-fetch-toggle'), 'Disabled Auto-Fetch is visible');

    await ai.runLoopAllEpisodes();
    assert(alerts.some(message => message.includes('Gemini API key')), 'Missing key was not reported');
    assert(!document.getElementById('tb-inject-loop').disabled, 'Fill All remained disabled after an error');
    assert(desc.value === 'nhat hop', 'Missing key changed the description');

    document.querySelector('.tb-cfg-btn').click();
    document.getElementById('tb-token-input').value = 'mock-key';
    document.querySelector('.tb-cfg-save').click();
    assert(JSON.parse(localStorage.getItem(keyName)) === 'mock-key', 'Key was not saved through settings');
    await ai.runLoopAllEpisodes();
    assert(desc.value === 'Picking up the box', 'AI description was not filled');
    assert(activity.value === 'box-picking', 'AI activity was not filled');
    assert(skill.value === 'Pick and Place / Object Handling', 'AI skill was not filled');

    copy.runCopySegment();
    desc.value = 'changed';
    activity.value = 'changed';
    await copy.runPasteSegment();
    assert(desc.value === 'Picking up the box', 'Paste did not restore description');
    assert(activity.value === 'box-picking', 'Paste did not restore activity');

    alerts.length = 0;
    window.fetch = async () => new Response('', { status: 400 });
    await ai.runLoopAllEpisodes();
    assert(alerts.some(message => message.includes('Không thể Fill All')), 'Gemini failure was not reported');
    assert(desc.value === 'Picking up the box', 'Gemini failure changed the description');
    assert(activity.value === 'box-picking', 'Gemini failure changed the activity');
    result.textContent = 'PASS: disabled fetch, missing key, AI fill, copy/paste, Gemini failure';
    result.dataset.status = 'pass';
} catch (error) {
    result.textContent = `FAIL: ${error.message}`;
    result.dataset.status = 'fail';
    console.error(error);
} finally {
    if (originalKey === null) localStorage.removeItem(keyName);
    else localStorage.setItem(keyName, originalKey);
    if (originalClipboard === null) localStorage.removeItem('tbHelperSegmentClipboard');
    else localStorage.setItem('tbHelperSegmentClipboard', originalClipboard);
    window.fetch = originalFetch;
    window.alert = originalAlert;
}
