import { getStoredApiKey } from './tbrain-auth-api.js';
import { fetchSettings, POLL_MIN_STORAGE_KEY, EXCLUDED_TASK_L1_STORAGE_KEY,
    EXCLUDED_TASK_L1, BURST_KEY, REST_KEY, SCHEDULE_KEY, SCHEDULE_STATE_KEY, fetchLog,
    isBurstEnabled, isFetchTaskEnabled, setFetchActive, getFetchSchedule,
    updateScheduleButtonUI, checkFetchSchedule } from './task-auto-fetch-schedule.js';

export function startToolbarKeyboardShortcuts(features, aiAutofill, copyPasteL3, earningsReport) {
    const { runLoopAllEpisodes } = aiAutofill || {};
    const { runFillSingleL3, runLoopFillL3, runPasteSegment,
        runPasteAllSegments, runCopySegment, syncEpisodeFlagShortcuts } = copyPasteL3 || {};
    const { updateMyEarnings } = earningsReport || {};
    function injectUIControls() {
        if (features.copyPasteL3) syncEpisodeFlagShortcuts();
        if (!document.getElementById('tb-master-ui-style')) {
            const style = document.createElement('style');
            style.id = 'tb-master-ui-style';
            style.textContent = `
                #tb-helper-toolbar, #tb-fetch-control-wrapper {
                    display: flex; align-items: center; gap: 4px; margin-right: 6px; flex-shrink: 0;
                    padding: 3px 4px; border: 1px solid rgba(148,163,184,.25); border-radius: 8px;
                    background: rgba(15,23,42,.55);
                }
                #tb-helper-toolbar[hidden] { display: none !important; }
                #tb-fetch-control-wrapper { position: relative; }
                #tb-helper-toolbar .tb-action-btn,
                #tb-fetch-control-wrapper button {
                    display: inline-flex; align-items: center; justify-content: center;
                    height: 24px !important; padding: 0 7px !important; border-radius: 6px !important;
                    border: 1px solid rgba(255,255,255,.14) !important; color: #fff !important;
                    font-size: 11px !important; font-weight: 600 !important; line-height: 1;
                    white-space: nowrap; flex-shrink: 0; cursor: pointer; transition: filter .15s ease;
                }
                #tb-helper-toolbar .tb-action-btn:hover,
                #tb-fetch-control-wrapper button:hover { filter: brightness(1.15); }
                #tb-helper-toolbar .tb-action-btn:active,
                #tb-fetch-control-wrapper button:active { filter: brightness(.95); }
                #tb-l3-custom-input, #tb-fill-field {
                    height: 24px; width: 92px; padding: 0 6px; border-radius: 6px; font-size: 11px;
                    background-color: #ffffff !important; color: #000000 !important; border: 1px solid #cbd5e1 !important;
                }
                #tb-fill-field { width: 110px; }
                #tb-inject-copy      { background-color: #6366f1; }
                #tb-inject-paste     { background-color: #2563eb; }
                #tb-inject-paste-all { background-color: #0f766e; }
                #tb-helper-toolbar .tb-sep { width: 1px; height: 16px; background: rgba(148,163,184,.35); margin: 0 1px; }

                #tb-fetch-control-wrapper .tb-fetch-toggle[data-active="true"]  { background: #16a34a; }
                #tb-fetch-control-wrapper .tb-fetch-toggle[data-active="false"] { background: #dc2626; }
                #tb-fetch-control-wrapper .tb-cfg-btn { background: #475569; padding: 0 6px !important; }
                #tb-fetch-control-wrapper .tb-cfg-btn[aria-expanded="true"] { background: #2563eb; }
                #tb-fetch-control-wrapper .tb-cfg-pop {
                    display: none; position: absolute; top: 32px; right: 0; z-index: 9999; width: 300px;
                    max-height: calc(100vh - 48px); overflow-y: auto; box-sizing: border-box;
                    padding: 10px; border: 1px solid #334155; border-radius: 10px; background: #0f172a;
                    box-shadow: 0 12px 28px rgba(0,0,0,.45); color: #e2e8f0; font-size: 11px;
                }
                #tb-fetch-control-wrapper .tb-cfg-pop.is-open { display: block; }
                #tb-fetch-control-wrapper .tb-cfg-title { font-size: 12px; font-weight: 700; color: #f8fafc; margin-bottom: 8px; }
                #tb-fetch-control-wrapper .tb-cfg-row {
                    display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;
                }
                #tb-fetch-control-wrapper .tb-cfg-row > span:first-child { color: #94a3b8; }
                #tb-fetch-control-wrapper .tb-cfg-pop .tb-fetch-setting { width: 72px; }
                #tb-fetch-control-wrapper .tb-cfg-divider { height: 1px; background: #334155; margin: 8px 0; }
                #tb-fetch-control-wrapper .tb-cfg-key {
                    width: 100%; height: 26px; margin: 4px 0 6px; padding: 0 6px; box-sizing: border-box;
                    border: 1px solid rgba(148,163,184,.35); border-radius: 6px; background: #020617; color: #f8fafc;
                    font-size: 11px; outline: none;
                }
                #tb-fetch-control-wrapper .tb-cfg-key:focus { border-color: #60a5fa; }
                #tb-fetch-control-wrapper .tb-cfg-actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
                #tb-fetch-control-wrapper .tb-cfg-saved { color: #34d399; font-size: 10px; margin-right: auto; }
                #tb-fetch-control-wrapper .tb-cfg-saved.is-error { color: #f87171; }
                #tb-fetch-control-wrapper .tb-cfg-save { background: #10b981; }
                #tb-fetch-control-wrapper .tb-excluded-hint { color: #64748b; font-size: 10px; margin: -3px 0 7px; line-height: 1.4; }
                #tb-fetch-control-wrapper .tb-excluded-list { display: flex; flex-direction: column; gap: 5px; max-height: 156px; overflow-y: auto; }
                #tb-fetch-control-wrapper .tb-excluded-row { display: flex; align-items: center; gap: 5px; }
                #tb-fetch-control-wrapper .tb-excluded-input {
                    flex: 1; min-width: 0; height: 25px; padding: 0 7px; box-sizing: border-box;
                    border: 1px solid rgba(148,163,184,.35); border-radius: 6px; background: #020617; color: #f8fafc;
                    font-size: 11px; outline: none;
                }
                #tb-fetch-control-wrapper .tb-excluded-input:focus { border-color: #60a5fa; }
                #tb-fetch-control-wrapper .tb-excluded-remove { width: 25px; padding: 0 !important; background: #334155; color: #fca5a5 !important; }
                #tb-fetch-control-wrapper .tb-excluded-add { width: 100%; margin-top: 6px; background: transparent; border: 1px dashed #475569 !important; color: #93c5fd !important; }
                #tb-fetch-control-wrapper .tb-excluded-save { background: #2563eb; }
                #tb-earnings-card {
                    display: flex; align-items: center; height: 24px; padding: 0 7px;
                    border: 1px solid rgba(52,211,153,.4); border-radius: 6px; background: rgba(6,78,59,.55);
                }
                #tb-earnings-label { display: none; }
                #tb-earnings-display { color: #ecfdf5; font-size: 11px; font-weight: 800; white-space: nowrap; }
                #tb-fetch-control-wrapper .tb-fetch-setting {
                    width: 48px; height: 24px; padding: 0 3px; border: 1px solid rgba(148,163,184,.35);
                    border-radius: 6px; background: rgba(15,23,42,.75); color: #e2e8f0; text-align: center;
                    font-size: 10px; font-weight: 600; outline: none;
                }
                #tb-fetch-control-wrapper .tb-fetch-setting:focus { border-color: #60a5fa; }
                #tb-fetch-control-wrapper .tb-fetch-setting:disabled { opacity: .35; cursor: not-allowed; }
                #tb-fetch-control-wrapper .tb-burst-group {
                    display: inline-flex; align-items: center; gap: 2px; padding-left: 4px; margin-left: 1px;
                    border-left: 1px solid rgba(148,163,184,.25); color: #64748b; font-size: 10px; font-weight: 700;
                }
                #tb-fetch-control-wrapper .tb-burst-group .tb-fetch-setting { width: 40px; }
                #tb-fetch-control-wrapper .tb-burst-group .tb-burst-count { width: 64px; }
                #tb-fetch-control-wrapper .tb-cfg-pop .tb-burst-group { gap: 4px; padding-left: 0; margin-left: 0; border-left: 0; color: #94a3b8; }

                #tb-fetch-control-wrapper .tb-sch-btn { background: #475569; padding: 0 6px !important; font-variant-numeric: tabular-nums; }
                #tb-fetch-control-wrapper .tb-sch-btn[data-enabled="true"] { background: #6d28d9; }
                #tb-fetch-control-wrapper .tb-sch-btn[data-live="true"] { background: #0f766e; }
                #tb-fetch-control-wrapper .tb-sch-pop {
                    display: none; position: absolute; top: 32px; right: 0; z-index: 9999; width: 236px;
                    padding: 10px; border: 1px solid #334155; border-radius: 10px; background: #0f172a;
                    box-shadow: 0 12px 28px rgba(0,0,0,.45); color: #e2e8f0; font-size: 11px;
                }
                #tb-fetch-control-wrapper .tb-sch-pop.is-open { display: block; }
                #tb-fetch-control-wrapper .tb-sch-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
                #tb-fetch-control-wrapper .tb-sch-title { font-size: 12px; font-weight: 700; color: #f8fafc; }
                #tb-fetch-control-wrapper .tb-sch-switch { position: relative; width: 30px; height: 16px; cursor: pointer; }
                #tb-fetch-control-wrapper .tb-sch-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
                #tb-fetch-control-wrapper .tb-sch-slider {
                    position: absolute; inset: 0; border-radius: 999px; background: #334155; transition: background .15s;
                }
                #tb-fetch-control-wrapper .tb-sch-slider::after {
                    content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px;
                    border-radius: 50%; background: #fff; transition: transform .15s;
                }
                #tb-fetch-control-wrapper .tb-sch-switch input:checked + .tb-sch-slider { background: #7c3aed; }
                #tb-fetch-control-wrapper .tb-sch-switch input:checked + .tb-sch-slider::after { transform: translateX(14px); }
                #tb-fetch-control-wrapper .tb-sch-list { display: flex; flex-direction: column; gap: 5px; max-height: 168px; overflow-y: auto; }
                #tb-fetch-control-wrapper .tb-sch-empty { padding: 8px; text-align: center; color: #64748b; border: 1px dashed #334155; border-radius: 6px; }
                #tb-fetch-control-wrapper .tb-sch-item { display: flex; align-items: center; gap: 4px; }
                #tb-fetch-control-wrapper .tb-sch-time {
                    flex: 1; display: flex; align-items: center; justify-content: center; height: 24px; padding: 0 2px;
                    border: 1px solid #334155; border-radius: 6px; background: #020617;
                }
                #tb-fetch-control-wrapper .tb-sch-time:focus-within { border-color: #7c3aed; }
                #tb-fetch-control-wrapper .tb-sch-sel {
                    appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: #f8fafc;
                    font-size: 11px; font-variant-numeric: tabular-nums; text-align: center; padding: 0 2px;
                    cursor: pointer; outline: none; color-scheme: dark;
                }
                #tb-fetch-control-wrapper .tb-sch-sel option { background: #0f172a; color: #f8fafc; }
                #tb-fetch-control-wrapper .tb-sch-colon { color: #64748b; font-weight: 700; }
                #tb-fetch-control-wrapper .tb-sch-dash { color: #64748b; }
                #tb-fetch-control-wrapper .tb-sch-del {
                    width: 22px; padding: 0 !important; background: transparent; border-color: transparent !important; color: #94a3b8 !important; font-size: 14px !important;
                }
                #tb-fetch-control-wrapper .tb-sch-del:hover { color: #f87171 !important; }
                #tb-fetch-control-wrapper .tb-sch-add {
                    width: 100%; margin-top: 6px; background: transparent; border: 1px dashed #475569 !important; color: #a78bfa !important;
                }
                #tb-fetch-control-wrapper .tb-sch-hint { color: #64748b; font-size: 10px; margin: 8px 0; line-height: 1.4; }
                #tb-fetch-control-wrapper .tb-sch-hint.is-error { color: #f87171; }
                #tb-fetch-control-wrapper .tb-sch-actions { display: flex; justify-content: flex-end; gap: 6px; }
                #tb-fetch-control-wrapper .tb-sch-save  { background: #7c3aed; }
                #tb-fetch-control-wrapper .tb-sch-close { background: #334155; }
            `;
            document.head.appendChild(style);
        }

        // Tìm div chứa class 'ml-auto' nằm ở góc phải của header
        const headerRightContainer = document.querySelector('header div.ml-auto');

        if ((features.aiAutofill || features.copyPasteL3) && headerRightContainer && !document.getElementById('tb-helper-toolbar')) {
            const makeBtn = (id, label, title, onClick, extraClass = '', bg = '') => {
                const b = document.createElement('button');
                b.id = id;
                b.type = 'button';
                b.className = `tb-action-btn ${extraClass}`.trim();
                b.title = title;
                b.textContent = label;
                if (bg) b.style.backgroundColor = bg;
                b.addEventListener('click', onClick);
                return b;
            };
            const sep = () => { const s = document.createElement('span'); s.className = 'tb-sep'; return s; };

            const helperToolbar = document.createElement('div');
            helperToolbar.id = 'tb-helper-toolbar';

            if (features.copyPasteL3) {
                const fieldSelect = document.createElement('select');
                fieldSelect.id = 'tb-fill-field';
                fieldSelect.setAttribute('aria-label', 'Trường cần điền');
                [
                    ['l3', 'L3'], ['description', 'Description'], ['activity', 'Activity / ID'],
                    ['skillGroup', 'Skill Group'], ['difficulty', 'Difficulty'], ['collectionSetting', 'Setting'],
                    ['faces_or_pii', 'Faces or PII'], ['locomotion', 'Moving between places'],
                    ['vehicles', 'Vehicles / traffic'], ['bystanders', 'Other people'],
                    ['hands_out_of_frame', 'Hands out of frame']
                ].forEach(([value, label]) => fieldSelect.add(new Option(label, value)));
                const l3Input = document.createElement('input');
                l3Input.id = 'tb-l3-custom-input';
                l3Input.type = 'text';
                l3Input.placeholder = 'L3...';
                l3Input.setAttribute('aria-label', 'Giá trị cần điền');
                fieldSelect.addEventListener('change', () => {
                    l3Input.placeholder = `${fieldSelect.selectedOptions[0].textContent}...`;
                });
                helperToolbar.append(
                    fieldSelect, l3Input,
                    makeBtn('tb-inject-single-l3', 'Điền', 'Điền trường đã chọn cho episode hiện tại', runFillSingleL3, '', '#10b981'),
                    makeBtn('tb-inject-l3-loop', 'Điền All', 'Điền trường đã chọn cho tất cả episode (#)', runLoopFillL3, 'tb-inject-fill-l3-loop-btn', '#059669'),
                    sep()
                );
            }
            if (features.aiAutofill) {
                helperToolbar.append(makeBtn('tb-inject-loop', 'Fill All', 'AI Fill tất cả episode (@)', runLoopAllEpisodes, 'tb-inject-loop-btn', '#4338ca'), sep());
            }
            if (features.copyPasteL3) {
                helperToolbar.append(
                    makeBtn('tb-inject-paste', 'Paste', 'Paste vào episode hiện tại ($)', runPasteSegment),
                    makeBtn('tb-inject-paste-all', 'Paste All', 'Paste vào tất cả episode', runPasteAllSegments),
                    makeBtn('tb-inject-copy', 'Copy', 'Copy dữ liệu episode hiện tại', runCopySegment)
                );
            }

            headerRightContainer.insertBefore(helperToolbar, headerRightContainer.firstChild);
        }

        // Auto-Fetch Control Wrapper (nếu có nút theme toggle ở bên phải)
        const themeToggleBtn = document.querySelector('[data-testid="theme-toggle"]');
        if (themeToggleBtn && !document.getElementById("tb-fetch-control-wrapper")) {
            // 1. Khai báo các Key localStorage để lưu trạng thái
            const STORAGE_KEYS = {
                active: 'tb_fetch_active_state',
                poll: 'tb_poll_interval_val',
                pollMin: POLL_MIN_STORAGE_KEY,
                duration: 'tb_min_duration_val',
                token: 'tb_gemini_api_key_custom'
            };

            // Đọc lại trạng thái đã lưu trước đó (nếu có), không dùng cứng default
            let isActive = isFetchTaskEnabled();
            let currentPoll = fetchSettings.POLL_INTERVAL;
            let currentDuration = localStorage.getItem(STORAGE_KEYS.duration) !== null ? parseInt(localStorage.getItem(STORAGE_KEYS.duration), 10) : fetchSettings.MIN_DURATION_SECONDS;

            fetchSettings.POLL_INTERVAL = currentPoll;
            fetchSettings.MIN_DURATION_SECONDS = currentDuration;

            const wrapper = document.createElement("div");
            wrapper.id = "tb-fetch-control-wrapper";
            wrapper.className = "";

            // Hiển thị thu nhập tổng (bao gồm bonus) từ API thống kê.
            const earningsCard = document.createElement("div");
            earningsCard.id = "tb-earnings-card";
            earningsCard.title = "Total earnings (đã gồm bonus)";
            const earningsLabel = document.createElement("span");
            earningsLabel.id = "tb-earnings-label";
            earningsLabel.textContent = "TOTAL EARNINGS";
            const earningsDisplay = document.createElement("span");
            earningsDisplay.id = "tb-earnings-display";
            earningsDisplay.textContent = "💰 0 đ";
            earningsCard.appendChild(earningsLabel);
            earningsCard.appendChild(earningsDisplay);

            const toggleBtn = document.createElement("button");
            toggleBtn.type = "button";
            toggleBtn.className = "tb-fetch-toggle";
            toggleBtn.title = "Bật/tắt tự động Fetch Task";

            function updateToggleButton() {
                toggleBtn.textContent = isActive ? "● Fetch ON" : "● Fetch OFF";
                toggleBtn.dataset.active = String(isActive);
            }
            updateToggleButton();

            toggleBtn.onclick = () => setFetchActive(!isFetchTaskEnabled(), 'bấm tay');

            const pollInput = document.createElement("input");
            pollInput.id = 'tb-poll-interval-input';
            pollInput.type = "number";
            pollInput.min = String(Math.max(500, Math.ceil(fetchSettings.POLL_MIN_SECONDS * 1000)));
            pollInput.step = "1";
            pollInput.value = currentPoll; // Dùng giá trị đã lưu
            pollInput.className = "tb-fetch-setting";
            pollInput.title = "Random max interval (ms)";
            pollInput.setAttribute('aria-label', pollInput.title);
            pollInput.onchange = e => {
                const val = Number(e.target.value);
                if (Number.isInteger(val) && val >= 500) {
                    fetchSettings.POLL_INTERVAL = Math.max(val, Math.ceil(fetchSettings.POLL_MIN_SECONDS * 1000));
                    e.target.value = fetchSettings.POLL_INTERVAL;
                    localStorage.setItem(STORAGE_KEYS.poll, fetchSettings.POLL_INTERVAL);
                    fetchLog(`Cài đặt random: ${fetchSettings.POLL_MIN_SECONDS}s - ${fetchSettings.POLL_INTERVAL / 1000}s (áp dụng cho lần lên lịch tiếp theo)`);
                } else {
                    e.target.value = fetchSettings.POLL_INTERVAL;
                }
            };

            const pollMinInput = document.createElement("input");
            pollMinInput.id = 'tb-poll-min-input';
            pollMinInput.type = "number";
            // Ô nhập theo ms, nhưng vẫn lưu fetchSettings.POLL_MIN_SECONDS bằng giây để tương thích dữ liệu cũ.
            const toPollMinMs = () => Math.round(fetchSettings.POLL_MIN_SECONDS * 1000);
            pollMinInput.min = "100";
            pollMinInput.step = "1";
            pollMinInput.value = toPollMinMs();
            pollMinInput.className = "tb-fetch-setting";
            pollMinInput.title = "Random min (ms)";
            pollMinInput.setAttribute('aria-label', pollMinInput.title);
            pollMinInput.onchange = e => {
                const ms = Number(e.target.value);
                if (Number.isFinite(ms) && ms >= 100) {
                    const val = ms / 1000;
                    if (val === fetchSettings.POLL_MIN_SECONDS) return;
                    fetchSettings.POLL_MIN_SECONDS = val;
                    localStorage.setItem(STORAGE_KEYS.pollMin, val);
                    pollInput.min = String(Math.max(500, Math.ceil(ms)));
                    fetchSettings.POLL_INTERVAL = Math.max(fetchSettings.POLL_INTERVAL, Math.ceil(ms));
                    pollInput.value = fetchSettings.POLL_INTERVAL;
                    localStorage.setItem(STORAGE_KEYS.poll, fetchSettings.POLL_INTERVAL);
                    fetchLog(`Cài đặt random: ${fetchSettings.POLL_MIN_SECONDS}s - ${fetchSettings.POLL_INTERVAL / 1000}s (áp dụng cho lần lên lịch tiếp theo)`);
                } else {
                    e.target.value = toPollMinMs();
                }
            };
            pollMinInput.oninput = e => {
                const ms = Number(e.target.value);
                if (Number.isFinite(ms) && ms >= 100) pollMinInput.onchange(e);
            };

            const makeBurstInput = (value, title, placeholder, step, onSave) => {
                const input = document.createElement("input");
                input.type = "number";
                input.min = "0";
                input.step = step;
                input.value = value || '';
                input.placeholder = placeholder;
                input.className = "tb-fetch-setting tb-burst-setting";
                input.title = title;
                input.onchange = e => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val) || val < 0) { e.target.value = ''; return; }
                    onSave(val);
                    fetchSettings.burstCheckCount = 0;
                    fetchLog(isBurstEnabled()
                        ? `Cài đặt nghỉ: sau mỗi ${fetchSettings.BURST_COUNT} lượt kiểm tra nghỉ ${fetchSettings.REST_MINUTES} phút (đếm lại từ 0)`
                        : 'Cài đặt nghỉ: tắt (cần cả số lượt kiểm tra và số phút > 0)');
                };
                return input;
            };

            const burstInput = makeBurstInput(fetchSettings.BURST_COUNT, "Số lượt kiểm tra trước khi nghỉ (0 = tắt)", "a", "1", val => {
                fetchSettings.BURST_COUNT = Math.floor(val);
                localStorage.setItem(BURST_KEY, fetchSettings.BURST_COUNT);
            });
            burstInput.classList.add("tb-burst-count");
            const restInput = makeBurstInput(fetchSettings.REST_MINUTES, "Số phút nghỉ (0 = tắt)", "b", "0.5", val => {
                fetchSettings.REST_MINUTES = val;
                localStorage.setItem(REST_KEY, fetchSettings.REST_MINUTES);
            });

            const burstGroup = document.createElement("span");
            burstGroup.className = "tb-burst-group";
            burstGroup.title = "Sau a lượt kiểm tra thì nghỉ b phút";
            const slash = document.createElement("span");
            slash.textContent = "lượt →";
            const unit = document.createElement("span");
            unit.textContent = "phút";
            burstGroup.append(burstInput, slash, restInput, unit);

            const durationInput = document.createElement("input");
            durationInput.type = "number";
            durationInput.value = currentDuration; // Dùng giá trị đã lưu
            durationInput.className = "tb-fetch-setting";
            durationInput.title = "Min duration (giây)";
            durationInput.onchange = e => {
                const val = parseInt(e.target.value, 10);
                if (val >= 0) {
                    fetchSettings.MIN_DURATION_SECONDS = val;
                    localStorage.setItem(STORAGE_KEYS.duration, val);
                }
            };

            // ==================== NÚT & POPUP CÀI ĐẶT (CHỈ SỐ + API KEY) ====================


            const settingsBtn = document.createElement("button");
            settingsBtn.type = "button";
            settingsBtn.className = "tb-cfg-btn";
            settingsBtn.title = "Cài đặt Fetch & Gemini API Key";
            settingsBtn.textContent = "⚙ ▾";
            settingsBtn.setAttribute('aria-expanded', 'false');

            const settingsPop = document.createElement("div");
            settingsPop.className = "tb-cfg-pop";

            const makeRow = (labelText, control) => {
                const row = document.createElement("label");
                row.className = "tb-cfg-row";
                const label = document.createElement("span");
                label.textContent = labelText;
                row.append(label, control);
                return row;
            };

            const settingsTitle = document.createElement("div");
            settingsTitle.className = "tb-cfg-title";
            settingsTitle.textContent = "⚙ Cài đặt Fetch";

            const burstRow = document.createElement("div");
            burstRow.className = "tb-cfg-row";
            const burstLabel = document.createElement("span");
            burstLabel.textContent = "Nghỉ sau";
            burstRow.append(burstLabel, burstGroup);

            const divider = document.createElement("div");
            divider.className = "tb-cfg-divider";

            const keyTitle = document.createElement("div");
            keyTitle.className = "tb-cfg-title";
            keyTitle.textContent = "🔑 Gemini API Key";

            const excludedTitle = document.createElement("div");
            excludedTitle.className = "tb-cfg-title";
            excludedTitle.textContent = "🚫 L1 bỏ qua";

            const excludedHint = document.createElement("div");
            excludedHint.className = "tb-excluded-hint";
            excludedHint.textContent = "Task có L1 trùng danh sách này sẽ được tự động bỏ qua.";

            const excludedList = document.createElement("div");
            excludedList.className = "tb-excluded-list";

            const addExcludedL1Row = (value = "", focus = false) => {
                const row = document.createElement("div");
                row.className = "tb-excluded-row";
                const input = document.createElement("input");
                input.type = "text";
                input.className = "tb-excluded-input";
                input.placeholder = "Nhập tên L1...";
                input.value = value;
                input.setAttribute("aria-label", "Tên L1 bị bỏ qua");
                input.addEventListener("keydown", event => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        addExcludedL1Row("", true);
                    }
                });
                const removeBtn = document.createElement("button");
                removeBtn.type = "button";
                removeBtn.className = "tb-excluded-remove";
                removeBtn.title = "Xóa L1 này";
                removeBtn.setAttribute("aria-label", "Xóa L1 này");
                removeBtn.textContent = "×";
                removeBtn.onclick = event => {
                    event.stopPropagation();
                    row.remove();
                };
                row.append(input, removeBtn);
                excludedList.appendChild(row);
                if (focus) input.focus();
            };

            const renderExcludedL1List = values => {
                excludedList.replaceChildren();
                values.forEach(value => addExcludedL1Row(value));
            };

            const excludedAddBtn = document.createElement("button");
            excludedAddBtn.type = "button";
            excludedAddBtn.className = "tb-excluded-add";
            excludedAddBtn.textContent = "+ Thêm L1";
            excludedAddBtn.onclick = () => addExcludedL1Row("", true);

            const excludedActions = document.createElement("div");
            excludedActions.className = "tb-cfg-actions";
            const excludedSavedMsg = document.createElement("span");
            excludedSavedMsg.className = "tb-cfg-saved";
            const excludedSaveBtn = document.createElement("button");
            excludedSaveBtn.type = "button";
            excludedSaveBtn.className = "tb-excluded-save";
            excludedSaveBtn.textContent = "Lưu danh sách";
            excludedSaveBtn.onclick = () => {
                const values = Array.from(excludedList.querySelectorAll(".tb-excluded-input"))
                    .map(input => input.value.trim())
                    .filter(Boolean);
                const uniqueValues = Array.from(new Map(values.map(value => [value.toLowerCase(), value])).values());
                try {
                    localStorage.setItem(EXCLUDED_TASK_L1_STORAGE_KEY, JSON.stringify(uniqueValues));
                    EXCLUDED_TASK_L1.clear();
                    uniqueValues.forEach(value => EXCLUDED_TASK_L1.add(value));
                    renderExcludedL1List(uniqueValues);
                    excludedSavedMsg.classList.remove("is-error");
                    excludedSavedMsg.textContent = "✓ Đã lưu";
                    fetchLog(`Đã lưu danh sách L1 bị bỏ qua (${uniqueValues.length}):\n${uniqueValues.length
                        ? uniqueValues.map((value, index) => `  ${index + 1}. ${value}`).join("\n")
                        : "  (Danh sách trống)"}`);
                } catch (error) {
                    console.error("Could not save excluded L1 settings:", error);
                    excludedSavedMsg.classList.add("is-error");
                    excludedSavedMsg.textContent = "Không thể lưu";
                }
            };
            excludedActions.append(excludedSavedMsg, excludedSaveBtn);

            const tokenInput = document.createElement("input");
            tokenInput.type = "password";
            tokenInput.id = "tb-token-input";
            tokenInput.className = "tb-cfg-key";
            tokenInput.placeholder = "Dán API Key vào đây...";

            const keyActions = document.createElement("div");
            keyActions.className = "tb-cfg-actions";
            const savedMsg = document.createElement("span");
            savedMsg.className = "tb-cfg-saved";
            const keySaveBtn = document.createElement("button");
            keySaveBtn.type = "button";
            keySaveBtn.className = "tb-cfg-save";
            keySaveBtn.textContent = "Lưu key";
            keySaveBtn.onclick = () => {
                localStorage.setItem(STORAGE_KEYS.token, JSON.stringify(tokenInput.value.trim()));
                savedMsg.textContent = "✓ Đã lưu";
            };
            keyActions.append(savedMsg, keySaveBtn);

            settingsPop.append(
                settingsTitle,
                makeRow("Random min (ms)", pollMinInput),
                makeRow("Random max (ms)", pollInput),
                burstRow,
                makeRow("Min duration (giây)", durationInput),
                excludedTitle,
                excludedHint,
                excludedList,
                excludedAddBtn,
                excludedActions,
                divider,
                keyTitle,
                tokenInput,
                keyActions
            );

            if (!features.autoFetch) {
                [settingsTitle, excludedTitle, excludedHint, excludedList, excludedAddBtn,
                    excludedActions, divider].forEach(el => el.remove());
                settingsPop.querySelectorAll('.tb-cfg-row').forEach(el => el.remove());
            }
            if (!features.aiAutofill) {
                [keyTitle, tokenInput, keyActions].forEach(el => el.remove());
            }
            const toggleSettingsPop = open => {
                const willOpen = open ?? !settingsPop.classList.contains('is-open');
                if (willOpen) {
                    tokenInput.value = getStoredApiKey();
                    savedMsg.textContent = '';
                    excludedSavedMsg.textContent = '';
                    excludedSavedMsg.classList.remove("is-error");
                    renderExcludedL1List(Array.from(EXCLUDED_TASK_L1));
                }
                settingsPop.classList.toggle('is-open', willOpen);
                settingsBtn.setAttribute('aria-expanded', String(willOpen));
            };

            settingsBtn.onclick = e => {
                e.stopPropagation();
                if (!settingsPop.classList.contains('is-open')) toggleSchedulePop(false);
                toggleSettingsPop();
            };
            document.addEventListener('click', e => {
                if (settingsPop.classList.contains('is-open') && !settingsPop.contains(e.target) && !settingsBtn.contains(e.target)) {
                    toggleSettingsPop(false);
                }
            });
            // =====================================================================

            // ==================== NÚT & POPUP KHUNG GIỜ ====================
            const scheduleBtn = document.createElement("button");
            scheduleBtn.type = "button";
            scheduleBtn.className = "tb-sch-btn";

            const schedulePop = document.createElement("div");
            schedulePop.className = "tb-sch-pop";
            schedulePop.innerHTML = `
                <div class="tb-sch-head">
                    <span class="tb-sch-title">⏰ Khung giờ Fetch</span>
                    <label class="tb-sch-switch" title="Bật/tắt khung giờ">
                        <input type="checkbox" id="tb-sch-enabled" />
                        <span class="tb-sch-slider"></span>
                    </label>
                </div>
                <div class="tb-sch-list" id="tb-sch-list"></div>
                <button type="button" class="tb-sch-add" id="tb-sch-add">+ Thêm khung giờ</button>
                <div class="tb-sch-hint" id="tb-sch-hint"></div>
                <div class="tb-sch-actions">
                    <button type="button" id="tb-sch-close" class="tb-sch-close">Hủy</button>
                    <button type="button" id="tb-sch-save" class="tb-sch-save">Lưu</button>
                </div>
            `;

            const schEnabled = schedulePop.querySelector('#tb-sch-enabled');
            const schList = schedulePop.querySelector('#tb-sch-list');
            const schHint = schedulePop.querySelector('#tb-sch-hint');
            const defaultHint = 'Giờ dạng 24h (00–23). Ngoài các khung giờ Fetch tự OFF. Bấm Fetch ON để chạy thủ công.';

            const setHint = (text, isError = false) => {
                schHint.textContent = text;
                schHint.classList.toggle('is-error', isError);
            };

            const renderEmptyState = () => {
                if (schList.children.length) return;
                const empty = document.createElement('div');
                empty.className = 'tb-sch-empty';
                empty.textContent = 'Chưa có khung giờ nào';
                schList.appendChild(empty);
            };

            const addRangeRow = (range = { from: '', to: '' }) => {
                schList.querySelector('.tb-sch-empty')?.remove();
                const row = document.createElement('div');
                row.className = 'tb-sch-item';
                const makeSelect = (count, value) => {
                    const select = document.createElement('select');
                    select.className = 'tb-sch-sel';
                    select.append(new Option('--', ''));
                    for (let i = 0; i < count; i++) {
                        const v = String(i).padStart(2, '0');
                        select.append(new Option(v, v));
                    }
                    select.value = value;
                    return select;
                };
                // Chọn giờ dạng 24h, không phụ thuộc AM/PM của hệ điều hành.
                const makeTime = (key, value) => {
                    const [h = '', m = ''] = value ? value.split(':') : [];
                    const box = document.createElement('span');
                    box.className = 'tb-sch-time';
                    box.dataset.k = key;
                    const colon = document.createElement('span');
                    colon.className = 'tb-sch-colon';
                    colon.textContent = ':';
                    box.append(makeSelect(24, h), colon, makeSelect(60, m));
                    return box;
                };
                const dash = document.createElement('span');
                dash.className = 'tb-sch-dash';
                dash.textContent = '–';
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'tb-sch-del';
                del.title = 'Xóa khung giờ';
                del.textContent = '×';
                del.onclick = e => {
                    // Chặn click lan ra document, nếu không popup tự đóng vì nút đã bị gỡ khỏi DOM.
                    e.stopPropagation();
                    row.remove();
                    renderEmptyState();
                };
                row.append(makeTime('from', range.from), dash, makeTime('to', range.to), del);
                schList.appendChild(row);
            };

            const toggleSchedulePop = open => {
                const willOpen = open ?? !schedulePop.classList.contains('is-open');
                if (willOpen) {
                    const s = getFetchSchedule();
                    schEnabled.checked = s.enabled;
                    schList.innerHTML = '';
                    s.ranges.forEach(addRangeRow);
                    renderEmptyState();
                    setHint(defaultHint);
                }
                schedulePop.classList.toggle('is-open', willOpen);
            };

            scheduleBtn.onclick = e => { e.stopPropagation(); toggleSettingsPop(false); toggleSchedulePop(); };
            schedulePop.querySelector('#tb-sch-add').onclick = () => addRangeRow();
            schedulePop.querySelector('#tb-sch-close').onclick = () => toggleSchedulePop(false);
            schedulePop.querySelector('#tb-sch-save').onclick = () => {
                const readTime = box => {
                    const [h, m] = Array.from(box.querySelectorAll('select'), s => s.value);
                    return h && m ? `${h}:${m}` : '';
                };
                const ranges = Array.from(schList.querySelectorAll('.tb-sch-item')).map(row => ({
                    from: readTime(row.querySelector('[data-k="from"]')),
                    to: readTime(row.querySelector('[data-k="to"]'))
                }));
                if (ranges.some(r => !r.from || !r.to)) return setHint('Mỗi khung cần đủ giờ và phút bắt đầu, kết thúc.', true);
                if (ranges.some(r => r.from === r.to)) return setHint('Giờ bắt đầu và kết thúc không được trùng nhau.', true);
                if (schEnabled.checked && !ranges.length) return setHint('Cần ít nhất 1 khung giờ.', true);
                ranges.sort((a, b) => a.from.localeCompare(b.from));
                localStorage.setItem(SCHEDULE_KEY, JSON.stringify({ enabled: schEnabled.checked, ranges }));
                localStorage.removeItem(SCHEDULE_STATE_KEY);
                checkFetchSchedule();
                toggleSchedulePop(false);
            };

            document.addEventListener('click', e => {
                if (schedulePop.classList.contains('is-open') && !schedulePop.contains(e.target) && !scheduleBtn.contains(e.target)) {
                    toggleSchedulePop(false);
                }
            });
            // =====================================================================

            if (features.earningsReport) wrapper.appendChild(earningsCard);
            if (features.autoFetch) wrapper.appendChild(toggleBtn);
            if (features.autoFetch) wrapper.appendChild(scheduleBtn);
            wrapper.appendChild(settingsBtn);
            wrapper.appendChild(settingsPop);
            wrapper.appendChild(schedulePop);

            themeToggleBtn.insertAdjacentElement("beforebegin", wrapper);
            updateScheduleButtonUI(getFetchSchedule());

            // Cập nhật thu nhập ngay khi tạo giao diện và sau đó mỗi 30 giây.
            if (features.earningsReport) {
                updateMyEarnings();
                setInterval(updateMyEarnings, 30000);
            }
        }

        // Giữ toàn bộ thanh công cụ Fill/Copy/Paste ngay bên trái cụm Earnings + Fetch Task.
        // Chạy lại mỗi lần injectUIControls kiểm tra DOM để hỗ trợ trường hợp header render chậm.
        const helperToolbarEl = document.getElementById('tb-helper-toolbar');
        if (helperToolbarEl) helperToolbarEl.toggleAttribute('hidden', !headerRightContainer);
        const fetchControlWrapperEl = document.getElementById('tb-fetch-control-wrapper');
        if (helperToolbarEl && fetchControlWrapperEl && fetchControlWrapperEl.parentElement) {
            const targetParent = fetchControlWrapperEl.parentElement;
            if (helperToolbarEl.parentElement !== targetParent || helperToolbarEl.nextElementSibling !== fetchControlWrapperEl) {
                targetParent.insertBefore(helperToolbarEl, fetchControlWrapperEl);
            }
        }
    }

    document.addEventListener('keydown', function (e) {
        // Chỉ kích hoạt khi không gõ trong ô input/textarea khác (ngoại trừ ô nhập L3 tùy chỉnh)
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        const activeId = document.activeElement ? document.activeElement.id : '';

        if (activeTag === 'textarea' || (activeTag === 'input' && activeId !== 'tb-l3-custom-input')) {
            return;
        }

        if (features.aiAutofill && e.key === '@') {
            e.preventDefault();
            const btn = document.getElementById('tb-inject-loop'); // Nút "Fill All" (Loop All)
            if (btn) btn.click();
        } else if (features.copyPasteL3 && e.key === '#') {
            e.preventDefault();
            const btn = document.getElementById('tb-inject-l3-loop'); // Nút "Fill L3 All"
            if (btn) btn.click();
        } else if (features.copyPasteL3 && e.key === '$') {
            e.preventDefault();
            const btn = document.getElementById('tb-inject-paste'); // Nút "Paste"
            if (btn) btn.click();
        }
    });


    setInterval(injectUIControls, 500);
}
