# TBrain modular tool

The original `AutoV20.js` is unchanged. The new entry point is `common.js`.

## Enable or disable features

Edit the `features` object at the top of `common.js`. Set a feature to `false`
to disable it, then publish the changes and reload the TBrain page.

| Setting | Feature |
| --- | --- |
| `videoPlaybackSpeed` | 10x/16x buttons and Ctrl+Shift shortcut |
| `aiAutofill` | Gemini batch Fill All |
| `copyPasteL3` | Episode copy, paste and L3 controls |
| `autoFetch` | Task polling, claiming, schedule and fetch settings |
| `earningsReport` | Earnings and Report Details |
| `reworkNotifications` | Rework checks and notifications |

`tbrain-auth-api.js` and `episode-label-fields.js` provide shared functionality.
The toolbar also imports fetch settings, and rework imports report helpers: these
dependencies can load even when the corresponding feature is disabled, but they
do not start its polling or UI. Keep the shared files available.

Auto-Fetch preserves the existing saved on/off setting. If there is no saved
setting, it starts enabled as in V20 and may automatically claim a task.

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

## Local smoke test

Run `python -m http.server 18743 --bind 127.0.0.1` in the repository and open
`http://127.0.0.1:18743/tests/module-smoke.html`. The test uses a mock Gemini
response and local test data; it does not connect to TBrain or take tasks.
