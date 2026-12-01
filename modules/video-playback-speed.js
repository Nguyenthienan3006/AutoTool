export function startVideoPlaybackSpeed() {
    // ==================== UNIFIED VIDEO RATE CONTROL: 10X / 16X ====================
    // Một bộ quản lý duy nhất cho click 10X/16X và phím tắt Ctrl+Shift.
    let pressTimer = null;
    let isHolding = false;
    let isFastForwardActive = false;
    let selectedCustomPlaybackRate = null;
    let customRateRestore = new Map();
    let customRatePreviousButton = null;
    let keyboardRateRestore = new Map();
    let keyboardPreviousButton = null;
    let customRateVideoObserver = null;
    const customRateObservedVideos = new WeakSet();

    const customRateInactiveClass = 'flex h-9 items-center justify-center rounded border border-tb-border text-fg-2 hover:bg-hover w-auto px-2 font-mono text-xs transition-all';
    const customRateActiveClass = 'flex h-9 items-center justify-center rounded border hover:bg-hover w-auto px-2 font-mono text-xs border-brand-blue bg-brand-blue/15 font-semibold text-fg underline underline-offset-2 opacity-100';

    function updateCustomRateButtons(activeRate) {
        [10, 16].forEach(rate => {
            const button = document.getElementById(`tb-transport-rate-${rate}`);
            if (!button) return;
            button.disabled = false;
            button.setAttribute('aria-pressed', String(activeRate === rate));
            button.className = activeRate === rate ? customRateActiveClass : customRateInactiveClass;
        });
    }

    function getActiveNativeRateButton(ratesContainer) {
        if (!ratesContainer) return null;
        return Array.from(ratesContainer.querySelectorAll('[aria-pressed="true"]'))
            .find(button => button.id !== 'tb-transport-rate-10' && button.id !== 'tb-transport-rate-16') || null;
    }

    function captureVideoRates(targetMap) {
        document.querySelectorAll('video').forEach(video => {
            if (!targetMap.has(video)) targetMap.set(video, video.playbackRate);
        });
    }

    function getRestoreFallbackRate(rateMap) {
        for (const rate of rateMap.values()) {
            if (Number.isFinite(rate) && rate > 0) return rate;
        }
        return 1;
    }

    function enforceCustomRateOnVideo(video) {
        if (!video || !video.isConnected) return;

        const forcedRate = isFastForwardActive ? 10 : selectedCustomPlaybackRate;
        if (forcedRate === null) return;

        if (isFastForwardActive) {
            // Video được TBrain tạo mới trong lúc giữ phím cần có tốc độ khôi phục hợp lý.
            const keyboardBaseRate = selectedCustomPlaybackRate !== null
                ? selectedCustomPlaybackRate
                : getRestoreFallbackRate(keyboardRateRestore);
            if (!keyboardRateRestore.has(video)) keyboardRateRestore.set(video, keyboardBaseRate);

            // Giữ lại tốc độ nền ban đầu để lần tắt custom rate khôi phục chính xác.
            if (selectedCustomPlaybackRate !== null && !customRateRestore.has(video)) {
                customRateRestore.set(video, getRestoreFallbackRate(customRateRestore));
            }
        } else if (!customRateRestore.has(video)) {
            customRateRestore.set(video, getRestoreFallbackRate(customRateRestore));
        }

        try {
            if (video.playbackRate !== forcedRate) video.playbackRate = forcedRate;
        } catch (err) {
            console.warn('Could not enforce custom playback rate:', err);
        }
    }

    function scheduleCustomRateEnforcement(video) {
        // Một số lần pause/play khiến player cập nhật playbackRate về 1X sau event hiện tại.
        // Re-apply sau event loop để không bị thao tác nội bộ của player ghi đè.
        setTimeout(() => enforceCustomRateOnVideo(video), 0);
        setTimeout(() => enforceCustomRateOnVideo(video), 60);
    }

    function observeCustomRateVideo(video) {
        if (!video || customRateObservedVideos.has(video)) return;
        customRateObservedVideos.add(video);

        ['play', 'playing', 'loadedmetadata', 'ratechange'].forEach(eventName => {
            video.addEventListener(eventName, () => {
                if (isFastForwardActive || selectedCustomPlaybackRate !== null) {
                    scheduleCustomRateEnforcement(video);
                }
            });
        });

        enforceCustomRateOnVideo(video);
    }

    function observeCustomRateVideos(root = document) {
        if (root.matches && root.matches('video')) observeCustomRateVideo(root);
        if (root.querySelectorAll) root.querySelectorAll('video').forEach(observeCustomRateVideo);
    }

    function startCustomRateVideoObserver() {
        if (customRateVideoObserver || !document.documentElement || typeof MutationObserver === 'undefined') return;
        customRateVideoObserver = new MutationObserver(records => {
            for (const record of records) {
                record.addedNodes.forEach(node => {
                    if (node.nodeType === 1) observeCustomRateVideos(node);
                });
            }
        });
        customRateVideoObserver.observe(document.documentElement, { childList: true, subtree: true });
        observeCustomRateVideos(document);
    }

    function applyCustomPlaybackRate(rate) {
        document.querySelectorAll('video').forEach(video => {
            observeCustomRateVideo(video);
            video.playbackRate = rate;
            video.play().catch(err => console.log('Play error:', err.message));
        });
    }

    function restoreVideoRates(rateMap) {
        rateMap.forEach((rate, video) => {
            if (video && video.isConnected) {
                try { video.playbackRate = rate; } catch (err) { console.warn('Could not restore playback rate:', err); }
            }
        });
        rateMap.clear();
    }

    function restoreNativeRateButton(button) {
        if (!button || !button.isConnected) return;
        button.setAttribute('aria-pressed', 'true');
        button.className = 'flex h-9 items-center justify-center rounded border hover:bg-hover disabled:opacity-40 w-auto px-2 font-mono text-xs border-brand-blue bg-brand-blue/15 font-semibold text-fg underline underline-offset-2';
        // Đồng bộ lại state nội bộ của player với tốc độ native đã lưu.
        button.click();
    }

    function selectCustomPlaybackRate(rate) {
        if (isFastForwardActive) return;

        if (selectedCustomPlaybackRate === rate) {
            selectedCustomPlaybackRate = null;
            restoreVideoRates(customRateRestore);
            restoreNativeRateButton(customRatePreviousButton);
            customRatePreviousButton = null;
            updateCustomRateButtons(null);
            return;
        }

        // Khi chuyển 10X <-> 16X, giữ nguyên tốc độ gốc đã lưu từ lần bật đầu tiên.
        if (selectedCustomPlaybackRate === null) {
            customRateRestore = new Map();
            captureVideoRates(customRateRestore);
            customRatePreviousButton = getActiveNativeRateButton(document.querySelector('[data-testid="transport-rates"]'));
        }

        selectedCustomPlaybackRate = rate;
        const nativeButton = getActiveNativeRateButton(document.querySelector('[data-testid="transport-rates"]'));
        if (nativeButton) {
            nativeButton.setAttribute('aria-pressed', 'false');
            nativeButton.className = 'flex h-9 items-center justify-center rounded border border-tb-border text-fg-2 hover:bg-hover disabled:opacity-40 w-auto px-2 font-mono text-xs';
        }

        updateCustomRateButtons(rate);
        applyCustomPlaybackRate(rate);
    }

    function activateKeyboard10x() {
        if (isFastForwardActive) return;

        isFastForwardActive = true;
        keyboardRateRestore = new Map();
        captureVideoRates(keyboardRateRestore);
        keyboardPreviousButton = selectedCustomPlaybackRate === null
            ? getActiveNativeRateButton(document.querySelector('[data-testid="transport-rates"]'))
            : null;

        if (keyboardPreviousButton) {
            keyboardPreviousButton.setAttribute('aria-pressed', 'false');
            keyboardPreviousButton.className = 'flex h-9 items-center justify-center rounded border border-tb-border text-fg-2 hover:bg-hover disabled:opacity-40 w-auto px-2 font-mono text-xs';
        }

        updateCustomRateButtons(10);
        applyCustomPlaybackRate(10);
    }

    function deactivateKeyboard10x() {
        if (!isFastForwardActive) return;

        isFastForwardActive = false;
        restoreVideoRates(keyboardRateRestore);

        if (selectedCustomPlaybackRate !== null) {
            updateCustomRateButtons(selectedCustomPlaybackRate);
        } else {
            updateCustomRateButtons(null);
            restoreNativeRateButton(keyboardPreviousButton);
        }
        keyboardPreviousButton = null;
    }

    function cancelKeyboardShortcut() {
        // Luôn hủy timer, kể cả khi người dùng mất focus trước ngưỡng 500ms.
        isHolding = false;
        if (pressTimer !== null) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
        if (isFastForwardActive) deactivateKeyboard10x();
    }

    function injectCustomRateButtons() {
        const ratesContainer = document.querySelector('[data-testid="transport-rates"]');
        if (!ratesContainer) return;

        let btn10x = document.getElementById('tb-transport-rate-10');
        if (!btn10x) {
            btn10x = document.createElement('button');
            btn10x.id = 'tb-transport-rate-10';
            btn10x.type = 'button';
            btn10x.setAttribute('data-testid', 'transport-rate-10');
            btn10x.setAttribute('aria-pressed', 'false');
            btn10x.textContent = '10x';
            ratesContainer.appendChild(btn10x);
        }
        btn10x.disabled = false;
        btn10x.title = 'Click to toggle 10x; hold Ctrl+Shift (>500ms) for temporary 10x';
        btn10x.className = customRateInactiveClass;
        if (!btn10x.dataset.tbClickBound) {
            btn10x.dataset.tbClickBound = 'true';
            btn10x.addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();
                selectCustomPlaybackRate(10);
            });
        }

        let btn16x = document.getElementById('tb-transport-rate-16');
        if (!btn16x) {
            btn16x = document.createElement('button');
            btn16x.id = 'tb-transport-rate-16';
            btn16x.type = 'button';
            btn16x.setAttribute('data-testid', 'transport-rate-16');
            btn16x.setAttribute('aria-pressed', 'false');
            btn16x.textContent = '16x';
            btn10x.insertAdjacentElement('afterend', btn16x);
        }
        btn16x.disabled = false;
        btn16x.title = 'Click to toggle 16x';
        btn16x.className = customRateInactiveClass;
        if (!btn16x.dataset.tbClickBound) {
            btn16x.dataset.tbClickBound = 'true';
            btn16x.addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();
                selectCustomPlaybackRate(16);
            });
        }

        if (!ratesContainer.dataset.tbCustomRateBound) {
            ratesContainer.dataset.tbCustomRateBound = 'true';
            ratesContainer.addEventListener('click', event => {
                const target = event.target && event.target.closest ? event.target.closest('button') : null;
                if (!target || target.id === 'tb-transport-rate-10' || target.id === 'tb-transport-rate-16') return;

                // Click tốc độ native (ví dụ 8X) phải chuyển quyền điều khiển lại cho TBrain.
                selectedCustomPlaybackRate = null;
                customRateRestore.clear();
                customRatePreviousButton = null;
                if (isFastForwardActive) {
                    isFastForwardActive = false;
                    isHolding = false;
                    if (pressTimer !== null) clearTimeout(pressTimer);
                    pressTimer = null;
                    keyboardRateRestore.clear();
                    keyboardPreviousButton = null;
                }
                updateCustomRateButtons(null);
            });
        }

        updateCustomRateButtons(isFastForwardActive ? 10 : selectedCustomPlaybackRate);
    }

    document.addEventListener('keydown', event => {
        if (event.repeat) return;
        if (event.ctrlKey && event.shiftKey && !isHolding) {
            isHolding = true;
            pressTimer = setTimeout(() => {
                pressTimer = null;
                if (isHolding && !isFastForwardActive && document.hasFocus()) activateKeyboard10x();
            }, 500);
        }
    });

    document.addEventListener('keyup', event => {
        if (event.key === 'Control' || event.key === 'Shift' || !event.ctrlKey || !event.shiftKey) {
            cancelKeyboardShortcut();
        }
    });

    window.addEventListener('blur', cancelKeyboardShortcut);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelKeyboardShortcut();
    });
    window.addEventListener('pagehide', cancelKeyboardShortcut);

    setInterval(injectCustomRateButtons, 500);
    startCustomRateVideoObserver();
    // ==================== END UNIFIED VIDEO RATE CONTROL ====================

}
