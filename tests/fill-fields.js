import * as copy from '../modules/episode-copy-paste-l3.js';
import { startToolbarKeyboardShortcuts } from '../modules/toolbar-keyboard-shortcuts.js';

const result = document.getElementById('result');
const desc = document.querySelector('[data-testid="label-task-description"]');
const activity = document.querySelector('[data-testid="activity"]');
const skill = document.querySelector('[data-testid="skill"]');
const scene = document.querySelector('[data-testid="scene"]');
const group = document.querySelector('[data-testid="episode-flags"]');
const names = ['faces_or_pii', 'locomotion', 'vehicles', 'bystanders', 'hands_out_of_frame'];
const originalAlert = window.alert;
const alerts = [];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const selected = (parent, value) => parent.querySelector(`button[aria-pressed="true"]`)?.textContent === value;

async function until(predicate, message) {
    for (let i = 0; i < 150; i++) {
        if (predicate()) return;
        await wait(20);
    }
    throw new Error(message);
}

for (const name of names) {
    const buttons = [];
    for (const value of ['yes', 'no']) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.testid = `flag-${name}-${value}`;
        button.setAttribute('aria-pressed', 'false');
        button.textContent = value;
        button.addEventListener('click', () => buttons.forEach(other =>
            other.setAttribute('aria-pressed', String(other === button))));
        buttons.push(button);
        group.append(button);
    }
}
for (const selector of ['[data-testid="label-difficulty"]', '[data-testid="label-collection-setting"]']) {
    const buttons = document.querySelectorAll(`${selector} button`);
    buttons.forEach(button => {
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => buttons.forEach(other =>
            other.setAttribute('aria-pressed', String(other === button))));
    });
}

try {
    window.alert = message => alerts.push(message);
    startToolbarKeyboardShortcuts({ aiAutofill: false, copyPasteL3: true, autoFetch: false, earningsReport: false }, null, copy, null);
    await until(() => document.getElementById('tb-fill-field'), 'Fill field selector missing');
    const field = document.getElementById('tb-fill-field');
    const input = document.getElementById('tb-l3-custom-input');
    const one = document.getElementById('tb-inject-single-l3');
    const all = document.getElementById('tb-inject-l3-loop');
    const setRequest = (name, value) => {
        field.value = name;
        field.dispatchEvent(new Event('change', { bubbles: true }));
        input.value = value;
    };
    const fillOne = async (name, value) => {
        setRequest(name, value);
        one.click();
        await until(() => !one.disabled, `Single fill did not finish for ${name}`);
    };
    assert(field.value === 'l3', 'L3 is not the default field');
    await fillOne('description', 'New description');
    assert(desc.value === 'New description' && activity.value === '', 'Single description changed another field');
    await fillOne('activity', 'hair-washing');
    assert(activity.value === 'hair-washing', 'Activity / ID was not filled');
    await fillOne('skillGroup', 'Handling');
    assert(skill.value === 'Handling', 'Skill group was not filled');
    await fillOne('l3', 'Massage Room');
    assert(scene.value === 'Massage Room', 'L3 was not filled');
    await fillOne('difficulty', 'medium');
    assert(selected(document.querySelector('[data-testid="label-difficulty"]'), 'Medium'), 'Difficulty was not selected');
    await fillOne('collectionSetting', 'outdoor');
    assert(selected(document.querySelector('[data-testid="label-collection-setting"]'), 'Outdoor'), 'Setting was not selected');
    for (const name of names) {
        await fillOne(name, 'YES');
        assert(group.querySelector(`[data-testid="flag-${name}-yes"]`).getAttribute('aria-pressed') === 'true', `${name} was not selected`);
    }
    await fillOne('faces_or_pii', 'no');
    assert(group.querySelector('[data-testid="flag-faces_or_pii-no"]').getAttribute('aria-pressed') === 'true', 'No was not selected');

    const previousAlerts = alerts.length;
    await fillOne('difficulty', 'impossible');
    await fillOne('vehicles', 'maybe');
    assert(alerts.length === previousAlerts + 2, 'Invalid choices were not reported');
    assert(selected(document.querySelector('[data-testid="label-difficulty"]'), 'Medium'), 'Invalid difficulty changed selection');
    assert(group.querySelector('[data-testid="flag-vehicles-yes"]').getAttribute('aria-pressed') === 'true', 'Invalid flag changed selection');
    const noButton = group.querySelector('[data-testid="flag-vehicles-no"]');
    noButton.disabled = true;
    await fillOne('vehicles', 'no');
    assert(alerts.length === previousAlerts + 3, 'Disabled flag was not reported');
    noButton.disabled = false;
    const readOnly = document.createElement('div');
    readOnly.innerHTML = '<div><label>Task description</label></div><p>Read only</p>';
    desc.replaceWith(readOnly);
    await fillOne('description', 'Should not fill');
    assert(alerts.length === previousAlerts + 4, 'Read-only description was not reported');
    assert(activity.value === 'hair-washing', 'Read-only description changed activity');
    readOnly.replaceWith(desc);

    const episodeDescriptions = ['', ''];
    let active = 0;
    desc.addEventListener('input', () => { episodeDescriptions[active] = desc.value; });
    document.querySelectorAll('[data-testid^="episode-index-row-"]').forEach((button, index) => {
        button.addEventListener('click', () => {
            active = index;
            desc.value = episodeDescriptions[index];
        });
    });
    setRequest('description', 'All segments');
    all.click();
    await until(() => all.textContent === 'Điền All', 'Fill All did not finish');
    assert(episodeDescriptions.every(value => value === 'All segments'), 'Description was not filled on all episodes');

    const episodeScenes = ['', ''];
    scene.addEventListener('input', () => { episodeScenes[active] = scene.value; });
    document.querySelectorAll('[data-testid^="episode-index-row-"]').forEach((button, index) => {
        button.addEventListener('click', () => { scene.value = episodeScenes[index]; });
    });
    setRequest('l3', 'Shared room');
    all.click();
    await until(() => all.textContent === 'Điền All', 'L3 All did not finish');
    assert(episodeScenes.every(value => value === 'Shared room'), 'L3 was not filled on all episodes');

    const episodeFlags = ['no', 'no'];
    const flagYes = group.querySelector('[data-testid="flag-vehicles-yes"]');
    const flagNo = group.querySelector('[data-testid="flag-vehicles-no"]');
    flagYes.addEventListener('click', () => { episodeFlags[active] = 'yes'; });
    document.querySelectorAll('[data-testid^="episode-index-row-"]').forEach((button, index) => {
        button.addEventListener('click', () => {
            flagYes.setAttribute('aria-pressed', String(episodeFlags[index] === 'yes'));
            flagNo.setAttribute('aria-pressed', String(episodeFlags[index] === 'no'));
        });
    });
    setRequest('vehicles', 'yes');
    all.click();
    await until(() => all.textContent === 'Điền All', 'Flag All did not finish');
    assert(episodeFlags.every(value => value === 'yes'), 'Flag was not filled on all episodes');

    episodeDescriptions.fill('');
    setRequest('description', 'Stopped');
    all.click();
    await until(() => episodeDescriptions[0] === 'Stopped', 'Stop test did not reach first episode');
    assert(!all.disabled && all.textContent.includes('Stop'), 'Stop button is disabled');
    all.click();
    await until(() => all.textContent === 'Điền All', 'Stop did not finish');
    assert(episodeDescriptions[1] === '', 'Stop filled another episode');
    assert(activity.value === 'hair-washing', 'Fill All changed activity');
    result.textContent = 'PASS: fields, validation, single, all and stop';
    result.dataset.status = 'pass';
} catch (error) {
    result.textContent = `FAIL: ${error.message}`;
    result.dataset.status = 'fail';
    console.error(error);
} finally {
    window.alert = originalAlert;
}
