import { CONFIG, beginLabelPaste, endLabelPaste, isLabelPasteActive, setAllButtonsDisabled, normalizeText, getCurrentSegmentRoot, getDescriptionElement,
    getActivityElement, getSkillGroupElement, getSceneElement, setNativeValue,
    clickOptionByText, sleep, setComboBoxValue } from './episode-label-fields.js';
    const CLIPBOARD_KEY = 'tbHelperSegmentClipboard';
    function storageGet(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
    function storageSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { } }

    let segmentClipboard = storageGet(CLIPBOARD_KEY);
    const DIFFICULTY_NAMES = ['Easy', 'Medium', 'Hard'];
    const COLLECTION_SETTINGS = ['Indoor', 'Outdoor'];
    const EPISODE_FLAGS = ['faces_or_pii', 'locomotion', 'vehicles', 'bystanders', 'hands_out_of_frame'];
    const FLAG_SHORTCUTS = [
        ['faces_or_pii', 'Faces / PII'],
        ['locomotion', 'Moving'],
        ['vehicles', 'Vehicles'],
        ['bystanders', 'People'],
        ['hands_out_of_frame', 'Hands out']
    ];
    const defaultFlagStates = new WeakMap();
    const faceClickVersions = new WeakMap();
    let flagDependencyListenerStarted = false;

    function selectedEpisodeKey(bench) {
        const selected = bench.querySelector('[data-testid^="episode-index-row-"].bg-selected, [data-testid^="episode-index-row-"][aria-selected="true"], [data-testid^="episode-index-row-"][aria-current="true"]');
        if (selected) return `${location.pathname}:${selected.dataset.testid}`;
        const segment = bench.querySelector('[data-testid="overview-navigator"] [data-selected="true"]');
        return segment?.style.left && segment.style.width ?
            `${location.pathname}:overview:${segment.style.left}:${segment.style.width}` : '';
    }

    function applyInitialFlagDefaults(bench, flags) {
        const key = selectedEpisodeKey(bench);
        if (!key || isLabelPasteActive()) return;
        let state = defaultFlagStates.get(bench);
        if (!state || state.key !== key) {
            state = { key, started: Date.now(), done: new Set(), pending: null };
            defaultFlagStates.set(bench, state);
            return;
        }
        if (Date.now() - state.started < 500) return;
        if (state.pending) {
            const yes = flags.querySelector(`[data-testid="flag-${state.pending.flag}-yes"]`);
            const no = flags.querySelector(`[data-testid="flag-${state.pending.flag}-no"]`);
            if (yes?.getAttribute('aria-pressed') !== 'true' && no?.getAttribute('aria-pressed') !== 'true') {
                if (Date.now() - state.pending.at < 2000) return;
                console.warn(`[TBRAIN] Không thể tự chọn No cho ${state.pending.flag}.`);
            }
            state.done.add(state.pending.flag);
            state.pending = null;
        }
        for (const flag of EPISODE_FLAGS) {
            if (state.done.has(flag)) continue;
            const yes = flags.querySelector(`[data-testid="flag-${flag}-yes"]`);
            const no = flags.querySelector(`[data-testid="flag-${flag}-no"]`);
            if (!yes || !no || yes.disabled || no.disabled) continue;
            if (yes.getAttribute('aria-pressed') === 'true' || no.getAttribute('aria-pressed') === 'true') {
                state.done.add(flag);
                continue;
            }
            state.pending = { flag, at: Date.now() };
            no.click();
            return;
        }
    }

    function startFlagDependencyListener() {
        if (flagDependencyListenerStarted) return;
        flagDependencyListenerStarted = true;
        document.addEventListener('click', event => {
            const target = event.target instanceof Element && event.target.closest('[data-testid="flag-faces_or_pii-yes"], [data-testid="flag-faces_or_pii-no"]');
            const bench = target?.closest('[data-testid="episode-bench"]');
            const key = bench && selectedEpisodeKey(bench);
            if (!target || target.disabled || !key) return;
            const version = (faceClickVersions.get(bench) || 0) + 1;
            faceClickVersions.set(bench, version);
            if (target.dataset.testid !== 'flag-faces_or_pii-yes' || target.getAttribute('aria-pressed') === 'true') return;
            let attempts = 0;
            const syncPeople = () => {
                if (!bench.isConnected || selectedEpisodeKey(bench) !== key || faceClickVersions.get(bench) !== version) return;
                const flags = bench.querySelector('[data-testid="episode-flags"]');
                const face = flags?.querySelector('[data-testid="flag-faces_or_pii-yes"]');
                if (face?.getAttribute('aria-pressed') !== 'true' || isLabelPasteActive()) {
                    if (++attempts < 20) setTimeout(syncPeople, 100);
                    return;
                }
                const people = flags.querySelector('[data-testid="flag-bystanders-yes"]');
                if (!people || people.disabled) {
                    console.warn('[TBRAIN] Không thể tự chọn People: Yes vì nút không tồn tại hoặc bị khóa.');
                } else if (people.getAttribute('aria-pressed') !== 'true') {
                    people.click();
                }
            };
            setTimeout(syncPeople, 100);
        }, true);
    }

    function updateShortcutButton(button, text, title, disabled, color) {
        const display = `${text}:${title}:${disabled}:${color}`;
        if (button.dataset.state === display) return;
        button.dataset.state = display;
        button.textContent = text;
        button.title = title;
        button.setAttribute('aria-label', title);
        button.disabled = disabled;
        button.style.backgroundColor = color;
        button.style.color = '#fff';
        button.style.opacity = disabled ? '0.5' : '1';
        button.style.cursor = disabled ? 'not-allowed' : 'pointer';
    }

    function getSettingButtons(bench) {
        const group = bench.querySelector('[data-testid="label-collection-setting"]');
        const buttons = group ? Array.from(group.querySelectorAll('button')) : [];
        return {
            group,
            indoor: buttons.find(button => normalizeText(button.textContent) === 'indoor'),
            outdoor: buttons.find(button => normalizeText(button.textContent) === 'outdoor')
        };
    }

    function syncEpisodeFlagShortcuts() {
        startFlagDependencyListener();
        document.querySelectorAll('[data-testid="episode-bench"]').forEach(bench => {
            const transport = bench.querySelector('[data-testid="episode-transport"]');
            const player = transport?.parentElement;
            const flags = bench.querySelector('[data-testid="episode-flags"]');
            let shortcuts = bench.querySelector('[data-tb-flag-shortcuts]');
            if (!player || !flags) {
                if (shortcuts) shortcuts.remove();
                return;
            }
            applyInitialFlagDefaults(bench, flags);
            if (!shortcuts || shortcuts.parentElement !== player) {
                if (shortcuts) shortcuts.remove();
                shortcuts = document.createElement('div');
                shortcuts.dataset.tbFlagShortcuts = '';
                shortcuts.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;flex-shrink:0;';
                FLAG_SHORTCUTS.forEach(([flag, label]) => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.dataset.tbFlag = flag;
                    button.style.cssText = 'border:1px solid #64748b;border-radius:4px;padding:3px 6px;font-size:11px;font-weight:600;cursor:pointer;';
                    button.addEventListener('click', () => {
                        const group = bench.querySelector('[data-testid="episode-flags"]');
                        const yes = group?.querySelector(`[data-testid="flag-${flag}-yes"]`);
                        const value = yes?.getAttribute('aria-pressed') === 'true' ? 'no' : 'yes';
                        const target = group?.querySelector(`[data-testid="flag-${flag}-${value}"]`);
                        if (!target || target.disabled) {
                            console.warn(`[TBRAIN] Không thể chọn ${label}: nút ${value} không tồn tại hoặc bị khóa.`);
                            syncEpisodeFlagShortcuts();
                            return;
                        }
                        target.click();
                        syncEpisodeFlagShortcuts();
                    });
                    shortcuts.append(button);
                });
                const setting = document.createElement('button');
                setting.type = 'button';
                setting.dataset.tbSettingShortcut = '';
                setting.style.cssText = 'border:1px solid #64748b;border-radius:4px;padding:3px 6px;font-size:11px;font-weight:600;cursor:pointer;';
                setting.addEventListener('click', () => {
                    const { indoor, outdoor } = getSettingButtons(bench);
                    const target = indoor?.getAttribute('aria-pressed') === 'true' ? outdoor : indoor;
                    if (!indoor || !outdoor || !target || target.disabled) {
                        console.warn('[TBRAIN] Không thể chọn Setting: nút không tồn tại hoặc bị khóa.');
                        syncEpisodeFlagShortcuts();
                        return;
                    }
                    target.click();
                    syncEpisodeFlagShortcuts();
                });
                shortcuts.append(setting);
                player.insertBefore(shortcuts, player.firstChild);
            }
            FLAG_SHORTCUTS.forEach(([flag, label]) => {
                const button = shortcuts.querySelector(`[data-tb-flag="${flag}"]`);
                const yes = flags.querySelector(`[data-testid="flag-${flag}-yes"]`);
                const no = flags.querySelector(`[data-testid="flag-${flag}-no"]`);
                const state = yes?.getAttribute('aria-pressed') === 'true' ? 'yes' :
                    no?.getAttribute('aria-pressed') === 'true' ? 'no' : '';
                const target = state === 'yes' ? no : yes;
                const disabled = !target || target.disabled || !yes || !no;
                updateShortcutButton(button, `${label}: ${state ? state.toUpperCase() : '—'}`,
                    `${label}: ${state || 'chưa chọn'}; bấm để chọn ${state === 'yes' ? 'no' : 'yes'}`,
                    disabled, state === 'yes' ? '#991b1b' : state === 'no' ? '#166534' : '#334155');
            });
            const { group, indoor, outdoor } = getSettingButtons(bench);
            const state = indoor?.getAttribute('aria-pressed') === 'true' ? 'Indoor' :
                outdoor?.getAttribute('aria-pressed') === 'true' ? 'Outdoor' :
                    !indoor && !outdoor ? COLLECTION_SETTINGS.find(value => normalizeText(group?.textContent) === normalizeText(value)) : '';
            const next = state === 'Indoor' ? 'Outdoor' : 'Indoor';
            const target = next === 'Indoor' ? indoor : outdoor;
            const disabled = !indoor || !outdoor || !target || target.disabled;
            updateShortcutButton(shortcuts.querySelector('[data-tb-setting-shortcut]'),
                `Setting: ${state || '—'}`, `Setting: ${state || 'chưa chọn'}; bấm để chọn ${next}`,
                disabled, state ? '#1e40af' : '#334155');
        });
    }

    function getEpisodeFlagsGroup(root) {
        return root.querySelector('[data-testid="episode-flags"]') || document.querySelector('[data-testid="episode-flags"]');
    }

    function readEpisodeFlags(root) {
        const group = getEpisodeFlagsGroup(root);
        const flags = {};
        if (!group) return flags;
        for (const flag of EPISODE_FLAGS) {
            for (const value of ['yes', 'no']) {
                const button = group.querySelector(`[data-testid="flag-${flag}-${value}"]`);
                if (button && button.getAttribute('aria-pressed') === 'true') {
                    flags[flag] = value;
                    break;
                }
            }
        }
        return flags;
    }

    function setEpisodeFlags(root, flags) {
        if (!flags) return;
        if (flags.faces_or_pii === 'yes') flags = { ...flags, bystanders: 'yes' };
        for (const flag of EPISODE_FLAGS) {
            const value = flags[flag];
            if (value !== 'yes' && value !== 'no') continue;
            const group = getEpisodeFlagsGroup(root);
            const button = group && group.querySelector(`[data-testid="flag-${flag}-${value}"]`);
            if (!button || button.disabled) {
                console.warn(`[TBRAIN] Không thể dán lựa chọn ${flag}: không tìm thấy nút ${value} hoặc nút bị khóa.`);
            } else if (button.getAttribute('aria-pressed') !== 'true') {
                button.click();
            }
        }
    }

    function getCollectionSettingGroup(root) {
        return root.querySelector('[data-testid="label-collection-setting"]') || document.querySelector('[data-testid="label-collection-setting"]');
    }

    function readCollectionSetting(root) {
        const group = getCollectionSettingGroup(root);
        const selected = group && group.querySelector('button[aria-pressed="true"]');
        const value = selected ? selected.textContent.trim() : '';
        return COLLECTION_SETTINGS.includes(value) ? value : '';
    }

    function setCollectionSetting(root, value) {
        if (!COLLECTION_SETTINGS.includes(value)) return;
        const group = getCollectionSettingGroup(root);
        const button = group && Array.from(group.querySelectorAll('button')).find(el => el.textContent.trim() === value);
        if (button) button.click();
    }

    function readDifficulty(root) {
        const isVisible = el => el.offsetParent !== null || el.getClientRects().length > 0;
        const isSelectedEl = el => {
            if (['aria-checked', 'aria-pressed', 'aria-selected', 'aria-current'].some(a => el.getAttribute(a) === 'true')) return true;
            const state = el.getAttribute('data-state');
            if (state && /^(checked|on|active|selected)$/i.test(state)) return true;
            const cls = (el.className && el.className.toString()) || '';
            if (/(^|[\s_-])(selected|active|checked)([\s_-]|$)/i.test(cls)) return true;
            const input = el.matches('input') ? el : el.querySelector('input[type="radio"], input[type="checkbox"]');
            return !!(input && input.checked);
        };
        const candidates = Array.from(root.querySelectorAll('button, [role="button"], [role="radio"], [role="option"], [role="tab"], label, li')).filter(isVisible);
        const hit = candidates.find(el => DIFFICULTY_NAMES.some(n => normalizeText(n) === normalizeText(el.textContent)) && isSelectedEl(el));
        if (hit) return DIFFICULTY_NAMES.find(n => normalizeText(n) === normalizeText(hit.textContent));
        return '';
    }

    function readCurrentSegmentData() {
        const root = getCurrentSegmentRoot();
        const val = el => (el && 'value' in el ? String(el.value).trim() : '');
        return {
            description: val(getDescriptionElement(root)),
            activity: val(getActivityElement(root)),
            skillGroup: val(getSkillGroupElement(root)),
            difficulty: readDifficulty(root),
            collectionSetting: readCollectionSetting(root),
            episodeFlags: readEpisodeFlags(root),
            l3: val(getSceneElement(root))
        };
    }

    let isL3LoopRunning = false;
    let stopL3LoopRequested = false;
    function runCopySegment() {
        segmentClipboard = readCurrentSegmentData();
        storageSet(CLIPBOARD_KEY, segmentClipboard);

        const btnCopy = document.getElementById('tb-inject-copy');
        if (btnCopy) {
            const originalText = btnCopy.innerHTML;
            btnCopy.innerHTML = '✅ Copied!';
            btnCopy.style.backgroundColor = '#059669';
            setTimeout(() => {
                btnCopy.innerHTML = originalText;
                btnCopy.style.backgroundColor = '#6366f1';
            }, 1000);
        }
        console.log('[TBRAIN] Đã copy thông tin segment:', segmentClipboard);
    }

    async function runPasteSegment() {
        if (!segmentClipboard) { alert('Chưa có dữ liệu nào được lưu.'); return; }
        const root = getCurrentSegmentRoot();
        const data = segmentClipboard;
        beginLabelPaste();
        try {
            if (data.description) { const el = getDescriptionElement(root); if (el) setNativeValue(el, data.description); }
            if (data.activity) { const el = getActivityElement(root); if (el) setNativeValue(el, data.activity); }
            if (data.skillGroup) { const el = getSkillGroupElement(root); if (el) await setComboBoxValue(el, data.skillGroup); }
            if (data.difficulty) { clickOptionByText(data.difficulty, root); }
            if (data.collectionSetting) { setCollectionSetting(root, data.collectionSetting); }
            if (data.l3) { const el = getSceneElement(root); if (el) await setComboBoxValue(el, data.l3); }
            setEpisodeFlags(root, data.episodeFlags);
        } catch (err) { console.error('Lỗi khi paste:', err); }
        finally { endLabelPaste(); }
    }

    // ==================== ADD-ON: PASTE ALL EPISODES ====================
    async function runPasteAllSegments() {
        if (!segmentClipboard) { alert('Chưa có dữ liệu nào được lưu.'); return; }

        const episodeButtons = Array.from(document.querySelectorAll('[data-testid^="episode-index-row-"]'));
        if (!episodeButtons.length) {
            alert('Không tìm thấy danh sách episode.');
            return;
        }

        const data = segmentClipboard;
        const btnPasteAll = document.getElementById('tb-inject-paste-all');
        const originalText = btnPasteAll ? btnPasteAll.innerHTML : '';
        let pastedCount = 0;

        beginLabelPaste();
        try {
            if (btnPasteAll) {
                btnPasteAll.disabled = true;
                btnPasteAll.innerHTML = '⏳ Pasting...';
            }

            for (let idx = 0; idx < episodeButtons.length; idx++) {
                const btn = episodeButtons[idx];
                btn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                btn.click();
                await sleep(CONFIG.delayBetweenEpisodes);

                const root = getCurrentSegmentRoot();
                if (data.description) {
                    const el = getDescriptionElement(root);
                    if (el) setNativeValue(el, data.description);
                }
                if (data.activity) {
                    const el = getActivityElement(root);
                    if (el) setNativeValue(el, data.activity);
                }
                if (data.skillGroup) {
                    const el = getSkillGroupElement(root);
                    if (el) await setComboBoxValue(el, data.skillGroup);
                }
                if (data.difficulty) clickOptionByText(data.difficulty);
                if (data.collectionSetting) setCollectionSetting(root, data.collectionSetting);
                if (data.l3) {
                    const el = getSceneElement(root);
                    if (el) await setComboBoxValue(el, data.l3);
                }
                setEpisodeFlags(root, data.episodeFlags);

                pastedCount++;
                await sleep(50);
            }

            console.log(`[TBRAIN] Paste All hoàn tất: ${pastedCount}/${episodeButtons.length} episode.`, data);
            if (btnPasteAll) btnPasteAll.innerHTML = `✅ ${pastedCount}/${episodeButtons.length}`;
        } catch (err) {
            console.error('Lỗi khi Paste All:', err);
            if (btnPasteAll) btnPasteAll.innerHTML = '❌ Error';
        } finally {
            endLabelPaste();
            if (btnPasteAll) {
                setTimeout(() => {
                    btnPasteAll.innerHTML = originalText;
                    btnPasteAll.disabled = false;
                }, 1200);
            }
        }
    }
    // ==================== END ADD-ON: PASTE ALL EPISODES ====================

    function getFillRequest() {
        const field = document.getElementById('tb-fill-field')?.value;
        const value = document.getElementById('tb-l3-custom-input')?.value.trim();
        if (!field || !value) throw new Error('Vui lòng chọn trường và nhập giá trị cần điền.');
        if (EPISODE_FLAGS.includes(field)) {
            const choice = value.toLowerCase();
            if (choice !== 'yes' && choice !== 'no') throw new Error('Các trường In this episode chỉ nhận yes hoặc no.');
            return { field, value: choice };
        }
        const options = field === 'difficulty' ? DIFFICULTY_NAMES :
            field === 'collectionSetting' ? COLLECTION_SETTINGS : null;
        if (options) {
            const choice = options.find(option => option.toLowerCase() === value.toLowerCase());
            if (!choice) throw new Error(`Giá trị hợp lệ: ${options.join(', ')}.`);
            return { field, value: choice };
        }
        if (!['l3', 'description', 'activity', 'skillGroup'].includes(field)) {
            throw new Error('Trường cần điền không hợp lệ.');
        }
        return { field, value };
    }

    function getFillInput(root, field) {
        const selectors = CONFIG.selectors[field === 'l3' ? 'scene' : field];
        for (const selector of selectors) {
            const element = root.querySelector(selector);
            if (element) return element;
        }
        const labels = {
            l3: ['scene environment l3', 'environment l3', 'scene', 'l3'],
            description: ['task description', 'description'],
            activity: ['activity'],
            skillGroup: ['skill group', 'skill']
        }[field];
        const label = Array.from(root.querySelectorAll('label')).find(el => labels.includes(normalizeText(el.textContent)));
        if (!label) return null;
        const linked = label.htmlFor && document.getElementById(label.htmlFor);
        if (linked && root.contains(linked) && linked.matches('input:not([type="hidden"]), textarea')) return linked;
        return label.parentElement?.parentElement?.querySelector('input:not([type="hidden"]), textarea') || null;
    }

    async function fillSelectedField({ field, value }) {
        const root = getCurrentSegmentRoot();
        if (EPISODE_FLAGS.includes(field)) {
            const group = getEpisodeFlagsGroup(root);
            const button = group && group.querySelector(`[data-testid="flag-${field}-${value}"]`);
            if (!button || button.disabled) throw new Error(`Không thể điền ${field}: nút không tồn tại hoặc bị khóa.`);
            if (button.getAttribute('aria-pressed') !== 'true') button.click();
            return;
        }
        if (field === 'difficulty' || field === 'collectionSetting') {
            let group = getCollectionSettingGroup(root);
            if (field === 'difficulty') {
                const label = Array.from(root.querySelectorAll('label')).find(el => normalizeText(el.textContent) === 'difficulty');
                group = root.querySelector('[data-testid="label-difficulty"]') || label?.parentElement?.parentElement;
            }
            const button = group && Array.from(group.querySelectorAll('button')).find(el => normalizeText(el.textContent) === normalizeText(value));
            if (!button || button.disabled) throw new Error(`Không thể chọn ${value}: nút không tồn tại hoặc bị khóa.`);
            if (button.getAttribute('aria-pressed') !== 'true') button.click();
            return;
        }
        const element = getFillInput(root, field);
        if (!element || element.disabled || element.readOnly) throw new Error(`Không thể điền ${field}: trường không tồn tại hoặc chỉ đọc.`);
        if (field === 'l3' || field === 'skillGroup') await setComboBoxValue(element, value);
        else setNativeValue(element, value);
    }

    function reportFillError(error) {
        console.error('[TBRAIN] Không thể điền trường:', error);
        alert(`Không thể điền trường: ${error.message}`);
    }

    async function runFillSingleL3() {
        const currentBtnId = 'tb-inject-single-l3';
        setAllButtonsDisabled(true, currentBtnId);
        beginLabelPaste();
        try {
            await fillSelectedField(getFillRequest());
        } catch (error) {
            reportFillError(error);
        } finally {
            endLabelPaste();
            setAllButtonsDisabled(false, currentBtnId);
        }
    }

    async function runLoopFillL3() {
        if (isL3LoopRunning) { stopL3LoopRequested = true; return; }
        const currentBtnId = 'tb-inject-l3-loop';
        const button = document.getElementById(currentBtnId);
        let started = false;
        try {
            const request = getFillRequest();
            const episodeButtons = Array.from(document.querySelectorAll('[data-testid^="episode-index-row-"]'));
            setAllButtonsDisabled(true, currentBtnId);
            beginLabelPaste();
            started = true;
            if (!episodeButtons.length) {
                await fillSelectedField(request);
                return;
            }
            isL3LoopRunning = true;
            stopL3LoopRequested = false;
            if (button) {
                button.disabled = false;
                button.style.opacity = '1';
                button.style.cursor = 'pointer';
                button.textContent = '⏹ Stop';
                button.style.backgroundColor = '#dc2626';
            }
            for (const [index, episodeButton] of episodeButtons.entries()) {
                if (stopL3LoopRequested) break;
                episodeButton.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                episodeButton.click();
                await sleep(CONFIG.delayBetweenEpisodes);
                if (stopL3LoopRequested) break;
                try {
                    await fillSelectedField(request);
                } catch (error) {
                    throw new Error(`Episode ${index + 1}: ${error.message}`);
                }
                await sleep(300);
            }
        } catch (error) {
            reportFillError(error);
        } finally {
            isL3LoopRunning = false;
            stopL3LoopRequested = false;
            if (button) { button.textContent = 'Điền All'; button.style.backgroundColor = '#059669'; }
            if (started) {
                endLabelPaste();
                setAllButtonsDisabled(false, currentBtnId);
            }
        }
    }


export { runFillSingleL3, runLoopFillL3, runPasteSegment, runPasteAllSegments, runCopySegment, syncEpisodeFlagShortcuts };
