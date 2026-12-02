# TBrain modular tool

The original `AutoV20.js` is unchanged. The new entry point is `common.js`.

## Danh sách 12 module

- [`video-playback-speed.js`](./modules/video-playback-speed.js) — thêm nút
  tốc độ video 10x, 16x và phím tắt giữ Ctrl+Shift để tạm chạy 10x.
- [`video-timeline-marks.js`](./modules/video-timeline-marks.js) — nhấn Alt hoặc
  phím `,` / `.` để tạo dấu People / Face trên timeline; không cho tạo nhiều
  dấu trong cùng một giây hiển thị.
- [`episode-ai-autofill.js`](./modules/episode-ai-autofill.js) — dùng Gemini
  phân tích mô tả và Fill All cho các episode.
- [`episode-copy-paste-l3.js`](./modules/episode-copy-paste-l3.js) — sao chép,
  dán dữ liệu episode (không bao gồm 5 lựa chọn Yes/No trong In this episode) và
  điền một trường được chọn cho episode hiện tại hoặc tất cả episode.
  Dữ liệu clipboard cũ vẫn dùng được, nhưng các lựa chọn Yes/No trong đó bị bỏ qua.
- [`episode-label-suggestions.js`](./modules/episode-label-suggestions.js) —
  gợi ý nhãn dựa trên L1 và Business từ dữ liệu đã thu thập; tạm ẩn khi Paste
  hoặc Paste All đang chạy.
- [`episode-label-fields.js`](./modules/episode-label-fields.js) — các hàm
  dùng chung để tìm và điền trường nhãn trên giao diện episode.
- [`tbrain-auth-api.js`](./modules/tbrain-auth-api.js) — tìm token đăng nhập,
  gọi API TBrain và cung cấp các hàm thông báo dùng chung.
- [`task-auto-fetch-schedule.js`](./modules/task-auto-fetch-schedule.js) —
  tìm và nhận task theo điều kiện, hẹn giờ và quản lý thời gian nghỉ.
- [`earnings-report-details.js`](./modules/earnings-report-details.js) — tính
  thu nhập và hiển thị báo cáo chi tiết.
- [`work-overview-charts.js`](./modules/work-overview-charts.js) — thêm nút
  Work overview ở sidebar, xem tổng quan thời gian và biểu đồ thu nhập 30 ngày.
- [`task-rework-notifications.js`](./modules/task-rework-notifications.js) —
  kiểm tra task cần Rework và gửi thông báo.
- [`toolbar-keyboard-shortcuts.js`](./modules/toolbar-keyboard-shortcuts.js) —
  tạo thanh công cụ, cài đặt và phím tắt cho các chức năng.

## Enable or disable features

Edit the `features` object at the top of `common.js`. Set a feature to `false`
to disable it, then publish the changes and reload the TBrain page.

| Setting | Feature |
| --- | --- |
| `videoPlaybackSpeed` | 10x/16x buttons and Ctrl+Shift shortcut |
| `videoTimelineMarks` | Alt or `,` to mark video times on the timeline |
| `aiAutofill` | Gemini batch Fill All |
| `copyPasteL3` | Episode copy, paste and L3 controls |
| `labelSuggestions` | Label suggestions based on L1 and Business |
| `autoFetch` | Task polling, claiming, schedule and fetch settings |
| `earningsReport` | Earnings and Report Details |
| `workOverviewCharts` | Work overview and 30-day earnings chart |
| `reworkNotifications` | Rework checks and notifications |

`tbrain-auth-api.js` and `episode-label-fields.js` provide shared functionality.
The toolbar also imports fetch settings, and rework imports report helpers: these
dependencies can load even when the corresponding feature is disabled, but they
do not start its polling or UI. Keep the shared files available.

Auto-Fetch preserves the existing saved on/off setting. If there is no saved
setting, it starts enabled as in V20 and may automatically claim a task.

## Gợi ý nhãn

Trong menu tài khoản, chọn **Collect Data** để thu thập nhãn từ task đã hoàn
thành, hoặc **Upload JSON** để nhập dữ liệu đã xuất bằng **Download**. Dữ liệu
được lưu trong trình duyệt. Khi sửa Description, module ưu tiên dữ liệu cùng
L1 và Business, sau đó lần lượt thử L1, Business và toàn bộ task. Dùng
`Alt+↓` để mở danh sách, phím mũi tên và Enter để chọn, Esc để đóng.

Gợi ý tự ẩn trong khi chạy Paste/Paste All và có thể mở lại khi tiếp tục nhập.
Việc thu thập gọi API TBrain và cần đăng nhập; không đưa token vào mã nguồn.

## Work overview

Chọn **Work overview** ở sidebar để mở biểu đồ thu nhập 30 ngày và thông tin
Today, Week, Month, Current, All Time. Module tải dữ liệu khi mở bảng, lưu cache
riêng và có nút Refresh, Refresh All, Stop. Current dùng `approvedSeconds`;
các ô và biểu đồ còn lại cộng thời lượng episode của **mọi trạng thái task**,
nên có thể khác Report Details (chỉ tính thu nhập Delivered). Cả hai dùng mức
50.000đ/giờ; đây là số ước tính, không thay thế số liệu thanh toán chính thức.

## Gemini API key

The modular version does not contain a built-in API key. It uses the existing
`tb_gemini_api_key_custom` browser setting. If no key is saved, open the ⚙
menu on TBrain and save one there. Do not put credentials in the repository.
Fill All reports an error instead of inserting fallback data if Gemini fails.

## Bookmarklet

After committing and pushing `common.js` and `modules/` to the `main` branch,
use this bookmarklet:

```text
javascript:(function(){if(window._tbLoaded){console.log('Already loaded');return;}window._tbLoaded=true;var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Nguyenthienan3006/AutoTool@main/common.js';s.onerror=function(){window._tbLoaded=false;console.error('Không tải được tool');};document.head.appendChild(s);})();
```

Changing the configuration requires another commit and push. jsDelivr may
continue serving a cached version temporarily. The browser must permit scripts
and JavaScript modules from jsDelivr. Do not run V20 and the modular version on
the same page; reload the page before switching versions.

## Điền một trường

Chọn trường ở thanh công cụ, nhập giá trị, rồi chọn **Điền** cho episode hiện
tại hoặc **Điền All** cho tất cả episode; dùng **Stop** để dừng vòng lặp.
Activity / ID là cùng một trường. Difficulty nhận Easy, Medium hoặc Hard;
Setting nhận Indoor hoặc Outdoor; mỗi trường In this episode nhận yes hoặc no.
L3 là lựa chọn mặc định.

Khi có các lựa chọn In this episode, 5 nút tắt xuất hiện phía trên, bên phải video.
Mỗi nút hiển thị Yes, No hoặc chưa chọn; bấm chuyển Yes/No cho episode hiện
tại (chưa chọn sẽ chuyển thành Yes). Nút bị khóa khi lựa chọn tương ứng không
thể chỉnh sửa.
Khi mở episode, các trường Yes/No chưa chọn được tự điền No; các lựa chọn đã
có được giữ nguyên. Khi chọn Faces / PII là Yes, People cũng được chọn Yes.
Nút Setting bên cạnh chuyển Indoor ↔ Outdoor; nếu chưa chọn thì bấm chọn Indoor.

## Đánh dấu video

Nhấn và thả riêng **Alt** để thêm dấu Face màu vàng; nhấn **`,`** để thêm dấu
People màu xanh lá nhạt và chọn People Yes; nhấn **`.`** để thêm dấu Face màu
vàng và chọn Face / PII Yes. Tổ hợp Alt với phím khác không tạo dấu. Trên trang
episode, phím **K** bị vô hiệu hóa ngoài các ô nhập liệu.

Dấu hiển thị trên thanh tổng quan và thước thời gian khi nằm trong vùng đang xem;
dấu không cản thao tác tua, nhấp đúp tại vị trí dấu để xóa. Dấu lưu theo task và
phiên video, tồn tại sau khi tải lại trang. Nút **Dấu** mở menu có danh sách
People bên trái và Face / PII bên phải; mỗi danh sách đánh số riêng và chỉ hiển
thị thời gian định dạng như `1:51:20`.

## Standalone AutoV24

`AutoV24.js` is generated from `common.js` and all its modules and runs as a
single classic script; it does not fetch `common.js` or the module files. V23
remains unchanged; V24 adds typed People/Face marks, skips the five Yes/No fields
during Copy/Paste, and disables the K shortcut on episode pages. You can paste
the entire file into the browser console. After changing the source, rebuild V24
with esbuild 0.25.12:

```text
npx esbuild@0.25.12 common.js --bundle --format=iife --target=es2020 --outfile=AutoV24.js --banner:js="// Generated from common.js and modules/ with esbuild 0.25.12. Do not edit directly."
```

Commit and publish `AutoV24.js` before using this bookmarklet:

```text
javascript:(function(){if(window._tbLoaded){console.log('Already loaded');return;}window._tbLoaded=true;var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Nguyenthienan3006/AutoTool@main/AutoV24.js';s.onerror=function(){window._tbLoaded=false;console.error('Không tải được tool');};document.head.appendChild(s);})();
```

## Standalone AutoV25

`AutoV25.js` is the next standalone snapshot. It preserves V24's behavior and
rejects a second marking in the same displayed second, including marks of
different types. Build it from the current source with esbuild 0.25.12:

```text
npx esbuild@0.25.12 common.js --bundle --format=iife --target=es2020 --outfile=AutoV25.js --banner:js="// Generated from common.js and modules/ with esbuild 0.25.12. Do not edit directly."
```

Use this bookmarklet after publishing `AutoV25.js`:

```text
javascript:(function(){if(window._tbLoaded){console.log('Already loaded');return;}window._tbLoaded=true;var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Nguyenthienan3006/AutoTool@main/AutoV25.js';s.onerror=function(){window._tbLoaded=false;console.error('Không tải được tool');};document.head.appendChild(s);})();
```

jsDelivr may still cache the file; a commit-specific CDN URL can be used after
publishing. Reload the page before switching between standalone and modular
versions. Auto-Fetch retains the saved on/off setting, and defaults to on if
none exists.

## Local smoke test

Run `python -m http.server 18743 --bind 127.0.0.1` in the repository and open
`http://127.0.0.1:18743/tests/module-smoke.html`. The test uses a mock Gemini
response and local test data; it does not connect to TBrain or take tasks.
For suggestion and Paste integration, open
`http://127.0.0.1:18743/tests/label-suggestions.html`; this also uses mocked data.
For Work overview and its chart, open
`http://127.0.0.1:18743/tests/work-overview.html`; this uses mocked API data.
For the standalone bundle, open
`http://127.0.0.1:18743/tests/standalone-smoke.html?v24&console`; this disables
Auto-Fetch, blocks API requests, and executes V24 like a console paste. Use
`?v23&console` to verify the unchanged V23 bundle, or `?modular` to test
`common.js` with the same fixture. For the field
selector and fill actions, open `http://127.0.0.1:18743/tests/fill-fields.html`.
For the video flag shortcuts, open
`http://127.0.0.1:18743/tests/flag-shortcuts.html`.
For timeline marks and reload persistence, open
`http://127.0.0.1:18743/tests/video-timeline-marks.html`.
