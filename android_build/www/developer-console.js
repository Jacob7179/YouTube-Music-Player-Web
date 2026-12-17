(() => {
    'use strict';
    const modeKey = 'ymp.developerMode';
    const logs = [];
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
        catch (_) { const field = document.createElement('textarea'); field.value = text; panel.append(field); field.select(); const ok = document.execCommand('copy'); field.remove(); if (!ok) throw new Error('Clipboard unavailable'); }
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
            panel.querySelector('[data-device]').textContent = `Android ${result.android} • API ${result.sdk} • WebView ${result.webview} • App ${result.app}`;
        } catch (e) {
            nativePlugin = null;
            const message = e?.message || String(e);
            if (enabled && !panel.hidden) {
                panel.querySelector('[data-device]').textContent = 'Native diagnostics unavailable: ' + message;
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
            const save = document.createElement('button'); save.textContent = 'Save'; save.onclick = () => { try { if (confirm(`Update ${key}?`)) { localStorage.setItem(key, field.value); add('info', 'LocalStorage updated'); } } catch(e) { alert(e.message); } };
            const remove = document.createElement('button'); remove.textContent = 'Delete'; remove.onclick = () => { if (confirm(`Delete ${key}?`)) { localStorage.removeItem(key); refreshStorage(); } };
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
        panel.innerHTML = `<div class="dev-header"><strong>Developer Console</strong><button data-close aria-label="Close">✕</button></div><small data-device></small><div class="dev-tools"><button data-logs>Logs</button><button data-storage>LocalStorage</button><select aria-label="Log filter"><option value="all">All</option><option>log</option><option>info</option><option>warn</option><option>error</option><option>debug</option><option>native</option></select><button data-clear>Clear</button><button data-copy>Copy</button><button data-export>Export</button></div><div class="dev-output" role="log"></div><form class="dev-command"><input placeholder="JavaScript command" aria-label="JavaScript command" autocomplete="off" spellcheck="false"><button type="submit">Run</button></form><div class="dev-storage" hidden><small>Changes may affect app settings. Reload the app if needed.</small><button data-refresh>Refresh</button><div data-keys></div></div>`;
        document.body.append(panel);
        output = panel.querySelector('.dev-output'); filter = panel.querySelector('select'); storageList = panel.querySelector('[data-keys]');
        const command = panel.querySelector('form'), storage = panel.querySelector('.dev-storage');
        open.onclick = () => { if (!enabled) return; document.querySelector('.settings-close-btn')?.click(); panel.hidden = false; render(); pollNative(); clearInterval(nativeTimer); nativeTimer = setInterval(pollNative, 2000); };
        panel.querySelector('[data-close]').onclick = close;
        panel.querySelector('[data-logs]').onclick = () => { storage.hidden = true; output.hidden = command.hidden = false; render(); };
        panel.querySelector('[data-storage]').onclick = () => { storage.hidden = false; output.hidden = command.hidden = true; refreshStorage(); };
        panel.querySelector('[data-refresh]').onclick = refreshStorage;
        filter.onchange = render;
        panel.querySelector('[data-clear]').onclick = () => { logs.length = 0; render(); };
        panel.querySelector('[data-copy]').onclick = async () => { try { await copy(exportLogs()); } catch(e) { alert(e.message); } };
        panel.querySelector('[data-export]').onclick = async () => { if (!confirm('Logs may contain private information. Share log file?')) return; try { await exportTextFileOnAndroid(`developer-log-${Date.now()}.txt`, exportLogs()); } catch(e) { alert(e.message); } };
        command.onsubmit = async e => { e.preventDefault(); if (!enabled) return; const input = command.querySelector('input'); const code = input.value; if (!code.trim()) return; input.value = ''; add('debug', '> '+code); try { add('log', await (0,eval)(code)); } catch(error) { add('error',error); } };
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
        if (enabled) add('info', 'Developer Console ready');
    }
    // Capacitor bridge is normally injected before page scripts.
    if (native()) enabled = true;
    document.addEventListener('DOMContentLoaded', init);
})();
