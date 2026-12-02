import * as copy from '../modules/episode-copy-paste-l3.js';
import { startToolbarKeyboardShortcuts } from '../modules/toolbar-keyboard-shortcuts.js';

const result = document.getElementById('result');
const bench = document.querySelector('[data-testid="episode-bench"]');
const flags = bench.querySelector('[data-testid="episode-flags"]');
const names = ['faces_or_pii', 'locomotion', 'vehicles', 'bystanders', 'hands_out_of_frame'];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const shortcut = name => bench.querySelector(`[data-tb-flag="${name}"]`);
const native = (name, value) => bench.querySelector(`[data-testid="flag-${name}-${value}"]`);
const settingGroup = bench.querySelector('[data-testid="label-collection-setting"]');
const settingButtons = Array.from(settingGroup.querySelectorAll('button'));
const settingShortcut = () => bench.querySelector('[data-tb-setting-shortcut]');
settingButtons.forEach(button => button.addEventListener('click', () => settingButtons.forEach(other =>
    other.setAttribute('aria-pressed', String(other === button)))));

async function until(predicate, message) {
    for (let i = 0; i < 300; i++) {
        if (predicate()) return;
        await wait(20);
    }
    throw new Error(message);
}

function makeFlags(group) {
    for (const name of names) {
        const buttons = [];
        for (const value of ['yes', 'no']) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.testid = `flag-${name}-${value}`;
            button.setAttribute('aria-pressed', 'false');
            button.addEventListener('click', () => {
                const update = () => buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
                if (name === 'faces_or_pii' && value === 'yes') setTimeout(update, 40);
                else update();
            });
            buttons.push(button);
            group.append(button);
        }
    }
}

try {
    makeFlags(flags);
    native('locomotion', 'yes').click();
    native('vehicles', 'no').disabled = true;
    startToolbarKeyboardShortcuts({ copyPasteL3: true, aiAutofill: false, autoFetch: false, earningsReport: false }, null, copy, null);
    await until(() => shortcut(names[0]), 'Shortcuts were not installed');
    assert(bench.querySelectorAll('[data-tb-flag]').length === 5, 'Expected exactly five shortcuts');
    assert(document.getElementById('player').firstElementChild.hasAttribute('data-tb-flag-shortcuts'), 'Shortcuts are not above the video');
    assert(getComputedStyle(bench.querySelector('[data-tb-flag-shortcuts]')).justifyContent === 'flex-end', 'Shortcuts are not right-aligned');
    assert(settingShortcut() && settingShortcut().textContent.includes('—'), 'Unset setting shortcut missing');
    settingShortcut().click();
    assert(settingButtons[0].getAttribute('aria-pressed') === 'true' && settingShortcut().textContent.includes('Indoor'), 'Setting did not select Indoor');
    settingShortcut().click();
    assert(settingButtons[1].getAttribute('aria-pressed') === 'true' && settingShortcut().textContent.includes('Outdoor'), 'Setting did not select Outdoor');
    settingButtons[0].click();
    await until(() => settingShortcut().textContent.includes('Indoor'), 'External setting change did not sync');
    settingButtons[1].disabled = true;
    await until(() => settingShortcut().disabled, 'Disabled setting was not reflected');
    settingButtons[1].disabled = false;
    await until(() => !settingShortcut().disabled, 'Re-enabled setting was not reflected');
    await until(() => ['faces_or_pii', 'bystanders', 'hands_out_of_frame'].every(name =>
        native(name, 'no').getAttribute('aria-pressed') === 'true'), 'Unset flags did not default to No');
    assert(native('locomotion', 'yes').getAttribute('aria-pressed') === 'true', 'Default overwrote existing Yes');
    assert(native('vehicles', 'no').getAttribute('aria-pressed') === 'false', 'Default changed disabled flag');
    native('vehicles', 'no').disabled = false;
    await until(() => native('vehicles', 'no').getAttribute('aria-pressed') === 'true', 'Re-enabled flag was not defaulted');
    shortcut('faces_or_pii').click();
    await until(() => native('faces_or_pii', 'yes').getAttribute('aria-pressed') === 'true' &&
        native('bystanders', 'yes').getAttribute('aria-pressed') === 'true', 'Faces shortcut did not select People Yes');
    shortcut('faces_or_pii').click();
    assert(native('faces_or_pii', 'no').getAttribute('aria-pressed') === 'true', 'Faces did not return to No');
    native('bystanders', 'no').click();
    native('faces_or_pii', 'yes').click();
    await until(() => native('bystanders', 'yes').getAttribute('aria-pressed') === 'true', 'Native Faces Yes did not select People Yes');
    native('faces_or_pii', 'no').click();
    native('bystanders', 'no').click();
    native('locomotion', 'no').click();
    await until(() => names.every(name => shortcut(name).textContent.includes('NO')), 'Shortcuts did not sync');
    for (const name of names) {
        if (native(name, 'no').getAttribute('aria-pressed') !== 'true') native(name, 'no').click();
        copy.syncEpisodeFlagShortcuts();
        shortcut(name).click();
        await until(() => native(name, 'yes').getAttribute('aria-pressed') === 'true', `${name} did not click yes`);
        await until(() => shortcut(name).textContent.includes('YES'), `${name} did not display yes`);
        shortcut(name).click();
        assert(native(name, 'no').getAttribute('aria-pressed') === 'true', `${name} did not click no`);
        assert(shortcut(name).textContent.includes('NO'), `${name} did not display no`);
    }
    native('vehicles', 'yes').click();
    await until(() => shortcut('vehicles').textContent.includes('YES'), 'External change did not sync');
    native('vehicles', 'no').disabled = true;
    await until(() => shortcut('vehicles').disabled, 'Disabled flag was not reflected');
    native('vehicles', 'no').disabled = false;
    await until(() => !shortcut('vehicles').disabled, 'Re-enabled flag was not reflected');
    shortcut('vehicles').click();
    assert(native('vehicles', 'no').getAttribute('aria-pressed') === 'true', 'Re-enabled flag did not toggle');

    const replacement = document.createElement('div');
    replacement.dataset.testid = 'episode-flags';
    makeFlags(replacement);
    const episode = bench.querySelector('[data-testid="episode-index-row-0"]');
    episode.dataset.testid = 'episode-index-row-1';
    flags.replaceWith(replacement);
    settingButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    await until(() => native('vehicles', 'no').getAttribute('aria-pressed') === 'true', 'New episode did not receive defaults');
    assert(settingShortcut().textContent.includes('—'), 'Episode change did not reset setting');
    shortcut('vehicles').click();
    assert(native('vehicles', 'yes').getAttribute('aria-pressed') === 'true', 'Shortcut did not target new episode');
    episode.classList.remove('bg-selected');
    const newFlags = document.createElement('div');
    newFlags.dataset.testid = 'episode-flags';
    makeFlags(newFlags);
    replacement.replaceWith(newFlags);
    await until(() => native('faces_or_pii', 'no').getAttribute('aria-pressed') === 'true', 'Collapsed episode index did not default flags');
    native('faces_or_pii', 'yes').click();
    await until(() => native('bystanders', 'yes').getAttribute('aria-pressed') === 'true', 'Collapsed episode index did not link flags');
    native('faces_or_pii', 'no').click();
    native('bystanders', 'no').click();
    native('faces_or_pii', 'yes').click();
    native('faces_or_pii', 'no').click();
    await wait(250);
    assert(native('bystanders', 'no').getAttribute('aria-pressed') === 'true', 'Cancelled Faces selection changed People');
    native('faces_or_pii', 'no').click();
    native('faces_or_pii', 'yes').click();
    bench.querySelector('[data-testid="overview-navigator"] [data-selected="true"]').style.left = '50%';
    await wait(250);
    assert(native('bystanders', 'no').getAttribute('aria-pressed') === 'true', 'Faces selection changed People after episode switch');

    const oldPlayer = document.getElementById('player');
    const newPlayer = document.createElement('div');
    newPlayer.innerHTML = '<div>New video</div><div data-testid="episode-transport"></div>';
    oldPlayer.replaceWith(newPlayer);
    await until(() => newPlayer.querySelectorAll('[data-tb-flag]').length === 5, 'Shortcuts were not restored after player rerender');
    assert(bench.querySelectorAll('[data-tb-flag-shortcuts]').length === 1, 'Duplicate shortcuts after rerender');
    settingGroup.replaceChildren(Object.assign(document.createElement('p'), { textContent: 'Outdoor' }));
    await until(() => settingShortcut().disabled && settingShortcut().textContent.includes('Outdoor'), 'Read-only setting was not reflected');
    newFlags.remove();
    await until(() => !bench.querySelector('[data-tb-flag-shortcuts]'), 'Shortcuts remained when flags disappeared');
    result.textContent = 'PASS: five toggles, state sync, disabled, episode and player changes';
    result.dataset.status = 'pass';
} catch (error) {
    result.textContent = `FAIL: ${error.message}`;
    result.dataset.status = 'fail';
    console.error(error);
}
