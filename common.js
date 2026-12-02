(function () {
    'use strict';

    // Change true to false to disable a feature, then publish the updated file.
    const features = Object.freeze({
        videoPlaybackSpeed: true,
        videoTimelineMarks: true,
        aiAutofill: true,
        copyPasteL3: true,
        labelSuggestions: true,
        autoFetch: true,
        earningsReport: true,
        workOverviewCharts: true,
        reworkNotifications: true
    });

    let started = false;

    (async () => {
        const needsToolbar = features.aiAutofill || features.copyPasteL3 ||
            features.autoFetch || features.earningsReport;
        const [video, marks, ai, copy, suggestions, fetchModule, report, workOverview, rework, toolbar, auth] = await Promise.all([
            features.videoPlaybackSpeed ? import('./modules/video-playback-speed.js') : null,
            features.videoTimelineMarks ? import('./modules/video-timeline-marks.js') : null,
            features.aiAutofill ? import('./modules/episode-ai-autofill.js') : null,
            features.copyPasteL3 ? import('./modules/episode-copy-paste-l3.js') : null,
            features.labelSuggestions ? import('./modules/episode-label-suggestions.js') : null,
            features.autoFetch ? import('./modules/task-auto-fetch-schedule.js') : null,
            features.earningsReport ? import('./modules/earnings-report-details.js') : null,
            features.workOverviewCharts ? import('./modules/work-overview-charts.js') : null,
            features.reworkNotifications ? import('./modules/task-rework-notifications.js') : null,
            needsToolbar ? import('./modules/toolbar-keyboard-shortcuts.js') : null,
            (features.autoFetch || features.earningsReport || features.workOverviewCharts ||
                features.reworkNotifications || features.labelSuggestions)
                ? import('./modules/tbrain-auth-api.js') : null
        ]);
        started = true;
        if (auth) auth.startAuthCapture();
        if (video) video.startVideoPlaybackSpeed();
        if (marks) marks.startVideoTimelineMarks();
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
