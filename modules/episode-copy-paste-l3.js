import { CONFIG, beginLabelPaste, endLabelPaste, setAllButtonsDisabled, normalizeText, getCurrentSegmentRoot, getDescriptionElement,
    getActivityElement, getSkillGroupElement, getSceneElement, setNativeValue,
    clickOptionByText, sleep, setComboBoxValue } from './episode-label-fields.js';
    const CLIPBOARD_KEY = 'tbHelperSegmentClipboard';
    function storageGet(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
    function storageSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { } }

    let segmentClipboard = storageGet(CLIPBOARD_KEY);
    const DIFFICULTY_NAMES = ['Easy', 'Medium', 'Hard'];
    const COLLECTION_SETTINGS = ['Indoor', 'Outdoor'];
    const EPISODE_FLAGS = ['faces_or_pii', 'locomotion', 'vehicles', 'bystanders', 'hands_out_of_frame'];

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

    async function runFillSingleL3() {
        const currentBtnId = 'tb-inject-single-l3';
        setAllButtonsDisabled(true, currentBtnId);

        try {
            const inputEl = document.getElementById('tb-l3-custom-input');
            const customVal = inputEl ? inputEl.value.trim() : '';
            if (!customVal) { alert('Vui lòng nhập giá trị L3 vào ô text box trước!'); return; }
            const sceneEl = getSceneElement();
            console.log('sceneEl')
            console.log(sceneEl)
            console.log('customVal')
            console.log(customVal)
            if (sceneEl) await setComboBoxValue(sceneEl, customVal);
        } catch (err) {
            console.error("Lỗi khi chạy Fill L3:", err);
        } finally {
            setAllButtonsDisabled(false, currentBtnId);
        }
    }

    async function runLoopFillL3() {
        const currentBtnId = 'tb-inject-l3-loop';
        setAllButtonsDisabled(true, currentBtnId);

        try {
            if (isL3LoopRunning) { isL3LoopRunning = false; return; }
            const inputEl = document.getElementById('tb-l3-custom-input');
            const customVal = inputEl ? inputEl.value.trim() : '';
            if (!customVal) { alert('Vui lòng nhập giá trị L3 vào ô text box trước!'); return; }

            const episodeButtons = Array.from(document.querySelectorAll('[data-testid^="episode-index-row-"]'));
            if (!episodeButtons.length) { runFillSingleL3(); return; }

            isL3LoopRunning = true;
            document.querySelectorAll('.tb-inject-fill-l3-loop-btn').forEach(b => { b.textContent = '⏹ Stop'; b.style.backgroundColor = '#dc2626'; });

            for (let idx = 0; idx < episodeButtons.length; idx++) {
                if (!isL3LoopRunning) break;
                const btn = episodeButtons[idx];
                btn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                btn.click();
                await sleep(CONFIG.delayBetweenEpisodes);
                if (!isL3LoopRunning) break;
                const sceneEl = getSceneElement();
                if (sceneEl) await setComboBoxValue(sceneEl, customVal);
                await sleep(300);
            }
        } catch (err) {
            console.error("Lỗi khi chạy Fill L3 All:", err);
        } finally {
            isL3LoopRunning = false;
            document.querySelectorAll('.tb-inject-fill-l3-loop-btn').forEach(b => { b.textContent = 'L3 All'; b.style.backgroundColor = '#059669'; });
            setAllButtonsDisabled(false, currentBtnId);
        }
    }


export { runFillSingleL3, runLoopFillL3, runPasteSegment, runPasteAllSegments, runCopySegment };
