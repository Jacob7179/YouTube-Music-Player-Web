(() => {
    'use strict';
    const modeKey = 'ymp.developerMode';
    const logs = [];
    const consoleTranslations = {
    "en": {
        "title": "Developer Console",
        "close": "Close",
        "logs": "Logs",
        "storage": "LocalStorage",
        "filter": "Log filter",
        "all": "All",
        "log": "Log",
        "info": "Info",
        "warn": "Warning",
        "error": "Error",
        "debug": "Debug",
        "native": "Native",
        "clear": "Clear",
        "copy": "Copy",
        "export": "Export",
        "command": "JavaScript command",
        "run": "Run",
        "storageHint": "Changes may affect app settings. Reload the app if needed.",
        "refresh": "Refresh",
        "save": "Save",
        "delete": "Delete",
        "updateConfirm": "Update {key}?",
        "deleteConfirm": "Delete {key}?",
        "exportConfirm": "Logs may contain private information. Share log file?",
        "unavailable": "Native diagnostics unavailable: {message}",
        "device": "Android {android} • API {sdk} • WebView {webview} • App {app}",
        "ready": "Developer Console ready",
        "updated": "LocalStorage updated",
        "clipboard": "Clipboard unavailable"
    },
    "zh": {
        "title": "开发者控制台",
        "close": "关闭",
        "logs": "日志",
        "storage": "本地存储",
        "filter": "日志筛选",
        "all": "全部",
        "log": "日志",
        "info": "信息",
        "warn": "警告",
        "error": "错误",
        "debug": "调试",
        "native": "原生",
        "clear": "清空",
        "copy": "复制",
        "export": "导出",
        "command": "JavaScript 命令",
        "run": "运行",
        "storageHint": "更改可能影响应用设置。如有需要，请重新加载应用。",
        "refresh": "刷新",
        "save": "保存",
        "delete": "删除",
        "updateConfirm": "更新 {key}？",
        "deleteConfirm": "删除 {key}？",
        "exportConfirm": "日志可能包含隐私信息。是否分享日志文件？",
        "unavailable": "原生诊断不可用：{message}",
        "device": "Android {android} • API {sdk} • WebView {webview} • 应用版本 {app}",
        "ready": "开发者控制台已就绪",
        "updated": "本地存储已更新",
        "clipboard": "剪贴板不可用"
    },
    "zh-TW": {
        "title": "開發者主控台",
        "close": "關閉",
        "logs": "日誌",
        "storage": "本機儲存空間",
        "filter": "日誌篩選",
        "all": "全部",
        "log": "日誌",
        "info": "資訊",
        "warn": "警告",
        "error": "錯誤",
        "debug": "偵錯",
        "native": "原生",
        "clear": "清除",
        "copy": "複製",
        "export": "匯出",
        "command": "JavaScript 指令",
        "run": "執行",
        "storageHint": "變更可能影響應用程式設定。如有需要，請重新載入應用程式。",
        "refresh": "重新整理",
        "save": "儲存",
        "delete": "刪除",
        "updateConfirm": "更新 {key}？",
        "deleteConfirm": "刪除 {key}？",
        "exportConfirm": "日誌可能包含私人資訊。是否分享日誌檔案？",
        "unavailable": "原生診斷無法使用：{message}",
        "device": "Android {android} • API {sdk} • WebView {webview} • 應用程式版本 {app}",
        "ready": "開發者主控台已就緒",
        "updated": "本機儲存空間已更新",
        "clipboard": "剪貼簿無法使用"
    },
    "ja": {
        "title": "開発者コンソール",
        "close": "閉じる",
        "logs": "ログ",
        "storage": "ローカルストレージ",
        "filter": "ログフィルター",
        "all": "すべて",
        "log": "ログ",
        "info": "情報",
        "warn": "警告",
        "error": "エラー",
        "debug": "デバッグ",
        "native": "ネイティブ",
        "clear": "クリア",
        "copy": "コピー",
        "export": "エクスポート",
        "command": "JavaScript コマンド",
        "run": "実行",
        "storageHint": "変更はアプリの設定に影響する場合があります。必要に応じてアプリを再読み込みしてください。",
        "refresh": "更新",
        "save": "保存",
        "delete": "削除",
        "updateConfirm": "{key} を更新しますか？",
        "deleteConfirm": "{key} を削除しますか？",
        "exportConfirm": "ログには個人情報が含まれる場合があります。ログファイルを共有しますか？",
        "unavailable": "ネイティブ診断を利用できません：{message}",
        "device": "Android {android} • API {sdk} • WebView {webview} • アプリ {app}",
        "ready": "開発者コンソールの準備ができました",
        "updated": "ローカルストレージを更新しました",
        "clipboard": "クリップボードを利用できません"
    },
    "ko": {
        "title": "개발자 콘솔",
        "close": "닫기",
        "logs": "로그",
        "storage": "로컬 저장소",
        "filter": "로그 필터",
        "all": "전체",
        "log": "로그",
        "info": "정보",
        "warn": "경고",
        "error": "오류",
        "debug": "디버그",
        "native": "네이티브",
        "clear": "지우기",
        "copy": "복사",
        "export": "내보내기",
        "command": "JavaScript 명령어",
        "run": "실행",
        "storageHint": "변경 사항이 앱 설정에 영향을 줄 수 있습니다. 필요한 경우 앱을 다시 로드하세요.",
        "refresh": "새로 고침",
        "save": "저장",
        "delete": "삭제",
        "updateConfirm": "{key}을(를) 업데이트하시겠습니까?",
        "deleteConfirm": "{key}을(를) 삭제하시겠습니까?",
        "exportConfirm": "로그에 개인정보가 포함될 수 있습니다. 로그 파일을 공유하시겠습니까?",
        "unavailable": "네이티브 진단을 사용할 수 없습니다: {message}",
        "device": "Android {android} • API {sdk} • WebView {webview} • 앱 {app}",
        "ready": "개발자 콘솔 준비 완료",
        "updated": "로컬 저장소 업데이트 완료",
        "clipboard": "클립보드를 사용할 수 없습니다"
    }
};
    function tr(key, values = {}) {
        const lang = localStorage.getItem('language');
        const dict = consoleTranslations[lang] || consoleTranslations.en;
        return (dict[key] || consoleTranslations.en[key] || key).replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));
    }
    let deviceInfo = null, deviceError = null, lastLanguage = null;
    function renderDevice() {
        if (!panel) return;
        panel.querySelector('[data-device]').textContent = deviceError !== null ? tr('unavailable', {message: deviceError}) : deviceInfo ? tr('device', deviceInfo) : '';
    }
    function translateUI() {
        const lang = localStorage.getItem('language');
        if (!panel || lang === lastLanguage) return;
        lastLanguage = lang;
        document.getElementById('developerConsoleOpen').textContent = tr('title');
        panel.setAttribute('aria-label', tr('title'));
        panel.querySelector('.dev-header strong').textContent = tr('title');
        for (const key of ['logs','storage','clear','copy','export','refresh']) panel.querySelector('[data-'+key+']').textContent = tr(key);
        panel.querySelector('[data-close]').setAttribute('aria-label', tr('close'));
        filter.setAttribute('aria-label', tr('filter'));
        for (const option of filter.options) option.textContent = tr(option.value);
        const input = panel.querySelector('.dev-command input');
        input.placeholder = tr('command'); input.setAttribute('aria-label', tr('command'));
        panel.querySelector('.dev-command button').textContent = tr('run');
        panel.querySelector('.dev-storage small').textContent = tr('storageHint');
        for (const button of storageList.querySelectorAll('[data-dev-i18n]')) button.textContent = tr(button.dataset.devI18n);
        renderDevice();
    }

    let enabled = nativePlatform(), panel, output, filter, storageList, nativeTimer;
    function nativePlatform() { return window.Capacitor?.getPlatform?.() === 'android'; }
    const native = nativePlatform;
    const format = value => {
        if (value instanceof Error) return value.stack || value.message;
        if (typeof value === 'string') return value;
        try { const seen = new WeakSet(); return JSON.stringify(value, (k, v) => {
            if (typeof v === 'bigint') return String(v);
            if (v && typeof v === 'object') { if (seen.has(v)) return '[Circular]'; seen.add(v); }
            return v;
        }) ?? String(value); } catch (_) { return String(value); }
    };
    function add(level, ...args) {
        if (!enabled) return;
        logs.push({ time: new Date().toLocaleTimeString(), level, text: args.map(format).join(' ').slice(0, 8000) });
        if (logs.length > 500) logs.shift();
        render();
    }
    function render() {
        if (!panel || panel.hidden) return;
        output.replaceChildren();
        for (const item of logs) {
            if (filter.value !== 'all' && item.level !== filter.value) continue;
            const line = document.createElement('div');
            line.dataset.level = item.level;
            line.textContent = `[${item.time}] [${item.level.toUpperCase()}] ${item.text}`;
            output.append(line);
        }
        output.scrollTop = output.scrollHeight;
    }
    for (const level of ['log','info','warn','error','debug']) {
        const original = console[level];
        if (typeof original !== 'function') continue;
        console[level] = function (...args) { original.apply(console, args); try { add(level, ...args); } catch (_) {} };
    }
    window.addEventListener('error', e => add('error', e.error || e.message || `Resource failed: ${e.target?.tagName || 'unknown'}`), true);
    window.addEventListener('unhandledrejection', e => add('error', e.reason));
    const originalFetch = window.fetch;
    if (originalFetch) window.fetch = async function (...args) {
        try { const response = await originalFetch.apply(this, args); if (!response.ok) add('warn', `Fetch HTTP ${response.status}`); return response; }
        catch (error) { add('error', 'Fetch failed', error); throw error; }
    };
    const originalSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (...args) {
        if (enabled) { this.addEventListener('loadend', () => { if (this.status >= 400 || this.status === 0) add('warn', `XHR status ${this.status}`); }, {once:true}); }
        return originalSend.apply(this, args);
    };
    const exportLogs = () => logs.map(x => `[${x.time}] [${x.level.toUpperCase()}] ${x.text}`).join('\n');
    async function copy(text) {
        try { await navigator.clipboard.writeText(text); }
        catch (_) { const field = document.createElement('textarea'); field.value = text; panel.append(field); field.select(); const ok = document.execCommand('copy'); field.remove(); if (!ok) throw new Error(tr('clipboard')); }
    }
    let nativeCursor = 0, polling = false, nativePlugin, lastNativeError = '';
    function getDiagnosticsPlugin() {
        const cap = window.Capacitor;
        if (!cap) throw new Error('Capacitor bridge missing');
        if (cap.Plugins?.DeveloperDiagnostics?.read) return cap.Plugins.DeveloperDiagnostics;
        if (typeof cap.registerPlugin === 'function') return cap.registerPlugin('DeveloperDiagnostics');
        if (typeof cap.nativePromise === 'function') return {read: options => cap.nativePromise('DeveloperDiagnostics', 'read', options)};
        throw new Error('Native plugin bridge unavailable');
    }
    async function pollNative() {
        if (polling || !enabled || !panel || panel.hidden) return;
        polling = true;
        try {
            nativePlugin = nativePlugin || getDiagnosticsPlugin();
            const result = await nativePlugin.read({after: nativeCursor});
            lastNativeError = '';
            if (!enabled || panel.hidden) return;
            for (const entry of result.entries || []) { nativeCursor = Math.max(nativeCursor, entry.id); add('native', entry.message); }
            deviceInfo = result; deviceError = null; renderDevice();
        } catch (e) {
            nativePlugin = null;
            const message = e?.message || String(e);
            if (enabled && !panel.hidden) {
                deviceError = message; renderDevice();
                if (lastNativeError !== message) add('error', 'DeveloperDiagnostics: ' + message);
                lastNativeError = message;
            }
        }
        finally { polling = false; }
    }
    function refreshStorage() {
        storageList.replaceChildren();
        for (const key of Object.keys(localStorage).sort()) {
            if (key === modeKey) continue;
            const row = document.createElement('div'); row.className = 'dev-storage-row';
            const label = document.createElement('strong'); label.textContent = key;
            const field = document.createElement('textarea'); field.value = localStorage.getItem(key); field.rows = 2;
            const save = document.createElement('button'); save.dataset.devI18n = 'save'; save.textContent = tr('save'); save.onclick = () => { try { if (confirm(tr('updateConfirm', {key}))) { localStorage.setItem(key, field.value); add('info', 'LocalStorage updated'); } } catch(e) { alert(e.message); } };
            const remove = document.createElement('button'); remove.dataset.devI18n = 'delete'; remove.textContent = tr('delete'); remove.onclick = () => { if (confirm(tr('deleteConfirm', {key}))) { localStorage.removeItem(key); refreshStorage(); } };
            row.append(label, field, save, remove); storageList.append(row);
        }
    }
    function close() { panel.hidden = true; clearInterval(nativeTimer); }
    function init() {
        if (!native()) return;
        enabled = true;
        const settings = document.querySelector('.settings-body');
        if (!settings) return;
        const controls = document.createElement('div');
        controls.className = 'mb-2';
        controls.innerHTML = `<button type="button" class="btn btn-outline-primary btn-sm w-100" id="developerConsoleOpen">Developer Console</button>`;
        settings.insertBefore(controls, document.getElementById('settingsAboutBtn'));
        const open = controls.querySelector('button');
        panel = document.createElement('section'); panel.id = 'developerConsole'; panel.hidden = true;
        panel.setAttribute('role','dialog'); panel.setAttribute('aria-label','Developer Console');
        panel.innerHTML = `<div class="dev-header"><strong>Developer Console</strong><button data-close aria-label="Close">✕</button></div><small data-device></small><div class="dev-tools"><button data-logs>Logs</button><button data-storage>LocalStorage</button><select aria-label="Log filter"><option value="all">All</option><option value="log">log</option><option value="info">info</option><option value="warn">warn</option><option value="error">error</option><option value="debug">debug</option><option value="native">native</option></select><button data-clear>Clear</button><button data-copy>Copy</button><button data-export>Export</button></div><div class="dev-output" role="log"></div><form class="dev-command"><input placeholder="JavaScript command" aria-label="JavaScript command" autocomplete="off" spellcheck="false"><button type="submit">Run</button></form><div class="dev-storage" hidden><small>Changes may affect app settings. Reload the app if needed.</small><button data-refresh>Refresh</button><div data-keys></div></div>`;
        document.body.append(panel);
        output = panel.querySelector('.dev-output'); filter = panel.querySelector('select'); storageList = panel.querySelector('[data-keys]');
        const command = panel.querySelector('form'), storage = panel.querySelector('.dev-storage');
        open.onclick = () => { if (!enabled) return; document.querySelector('.settings-close-btn')?.click(); panel.hidden = false; translateUI(); render(); pollNative(); clearInterval(nativeTimer); nativeTimer = setInterval(pollNative, 2000); };
        panel.querySelector('[data-close]').onclick = close;
        panel.querySelector('[data-logs]').onclick = () => { storage.hidden = true; output.hidden = command.hidden = false; render(); };
        panel.querySelector('[data-storage]').onclick = () => { storage.hidden = false; output.hidden = command.hidden = true; refreshStorage(); };
        panel.querySelector('[data-refresh]').onclick = refreshStorage;
        filter.onchange = render;
        panel.querySelector('[data-clear]').onclick = () => { logs.length = 0; render(); };
        panel.querySelector('[data-copy]').onclick = async () => { try { await copy(exportLogs()); } catch(e) { alert(e.message); } };
        panel.querySelector('[data-export]').onclick = async () => { if (!confirm(tr('exportConfirm'))) return; try { await exportTextFileOnAndroid(`developer-log-${Date.now()}.txt`, exportLogs()); } catch(e) { alert(e.message); } };
        command.onsubmit = async e => { e.preventDefault(); if (!enabled) return; const input = command.querySelector('input'); const code = input.value; if (!code.trim()) return; input.value = ''; add('debug', '> '+code); try { add('log', await (0,eval)(code)); } catch(error) { add('error',error); } };
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
        translateUI();
        document.getElementById('languageSelect')?.addEventListener('change', () => queueMicrotask(translateUI));
        // Also handle language restored through imported settings.
        const languageLabel = document.getElementById('languageLabel');
        if (languageLabel) new MutationObserver(translateUI).observe(languageLabel, {childList:true, subtree:true, characterData:true});
        if (enabled) add('info', 'Developer Console ready');
    }
    // Capacitor bridge is normally injected before page scripts.
    if (native()) enabled = true;
    document.addEventListener('DOMContentLoaded', init);
})();
