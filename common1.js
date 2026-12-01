(function () {
    'use strict';

    // Change true to false to disable a feature, then publish the updated file.
    const features = Object.freeze({
        videoPlaybackSpeed: true,
        aiAutofill: true,
        copyPasteL3: true,
        labelSuggestions: true,
        autoFetch: true,
        earningsReport: true,
        workOverviewCharts: true,
        reworkNotifications: true
    });

    const script = document.currentScript;
    if (!script || !script.src) {
        window._tbLoaded = false;
        throw new Error('Không xác định được địa chỉ của common.js.');
    }
    const base = new URL('.', script.src);
    const load = name => import(new URL(`modules/${name}.js`, base).href);
    let started = false;

    (async () => {
        const needsToolbar = features.aiAutofill || features.copyPasteL3 ||
            features.autoFetch || features.earningsReport;
        const [video, ai, copy, suggestions, fetchModule, report, workOverview, rework, toolbar, auth] = await Promise.all([
            features.videoPlaybackSpeed ? load('video-playback-speed') : null,
            features.aiAutofill ? load('episode-ai-autofill') : null,
            features.copyPasteL3 ? load('episode-copy-paste-l3') : null,
            features.labelSuggestions ? load('episode-label-suggestions') : null,
            features.autoFetch ? load('task-auto-fetch-schedule') : null,
            features.earningsReport ? load('earnings-report-details') : null,
            features.workOverviewCharts ? load('work-overview-charts') : null,
            features.reworkNotifications ? load('task-rework-notifications') : null,
            needsToolbar ? load('toolbar-keyboard-shortcuts') : null,
            (features.autoFetch || features.earningsReport || features.workOverviewCharts ||
                features.reworkNotifications || features.labelSuggestions)
                ? load('tbrain-auth-api') : null
        ]);
        started = true;
        if (auth) auth.startAuthCapture();
        if (video) video.startVideoPlaybackSpeed();
        if (suggestions) suggestions.startEpisodeLabelSuggestions();
        if (report) report.startEarningsReportDetails();
        if (workOverview) workOverview.startWorkOverviewCharts();
        if (toolbar) toolbar.startToolbarKeyboardShortcuts(features, ai, copy, report);
        if (fetchModule) fetchModule.startAutoFetch();
        if (rework) rework.startTaskReworkNotifications();
        console.info('[TBRAIN] Các module đã được khởi động.', features);
    })().catch(error => {
        if (!started) window._tbLoaded = false;
        console.error('[TBRAIN] Không thể tải hoặc khởi động module:', error);
        alert(`Không thể khởi động TBrain tool: ${error.message}${started ? '\nHãy tải lại trang trước khi thử lại.' : ''}`);
    });
})();
