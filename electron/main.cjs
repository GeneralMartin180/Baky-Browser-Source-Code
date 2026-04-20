const { app, BrowserWindow, session, ipcMain, shell, Menu, clipboard, dialog } = require('electron');

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { nativeImage } = require('electron');

const CHROME_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';
const FINGERPRINT_ACCEPT_LANGUAGE = 'en-US,en;q=0.9';
const FINGERPRINT_DNT = '1';
const FINGERPRINT_GPC = '1';
const CLIENT_HINT_HEADERS = [
    'sec-ch-ua',
    'sec-ch-ua-arch',
    'sec-ch-ua-bitness',
    'sec-ch-ua-full-version',
    'sec-ch-ua-full-version-list',
    'sec-ch-ua-mobile',
    'sec-ch-ua-model',
    'sec-ch-ua-platform',
    'sec-ch-ua-platform-version',
    'sec-ch-ua-wow64',
    'x-client-data'
];
const AD_HOST_KEYWORDS = [
    'doubleclick.net',
    'stats.g.doubleclick.net',
    'google-analytics.com',
    'googlesyndication.com',
    'googleadservices.com',
    'googletagmanager.com',
    'googletagservices.com',
    'adservice.google.',
    'adnxs.com',
    'taboola.com',
    'outbrain.com',
    'criteo.com',
    'adsrvr.org',
    'amazon-adsystem.com',
    'pubmatic.com',
    'openx.net',
    'rubiconproject.com',
    'smartadserver.com',
    'moatads.com'
];
const AD_URL_PATTERNS = [
    /pagead/i,
    /gampad/i,
    /g\/collect/i,
    /j\/collect/i,
    /\/collect/i,
    /gtag\/js/i,
    /gtm\.js/i,
    /ns\.html/i,
    /google-analytics/i,
    /googletagmanager/i,
    /googletagservices/i,
    /googlesyndication/i,
    /googleadservices/i,
    /stats\.g\.doubleclick/i,
    /doubleclick/i,
    /adservice/i,
    /adserver/i,
    /adview/i,
    /adslot/i,
    /prebid/i,
    /taboola/i,
    /outbrain/i,
    /criteo/i,
    /adsystem/i
];
const RESOURCE_TYPE_DATA_ESTIMATES = {
    script: 24 * 1024,
    stylesheet: 12 * 1024,
    image: 20 * 1024,
    font: 18 * 1024,
    xhr: 18 * 1024,
    fetch: 18 * 1024,
    xmlhttprequest: 18 * 1024,
    sub_frame: 30 * 1024,
    subframe: 30 * 1024,
    media: 80 * 1024,
    ping: 4 * 1024,
    beacon: 4 * 1024,
    websocket: 8 * 1024,
    other: 10 * 1024
};
const RESOURCE_TYPE_TIME_ESTIMATES = {
    script: 60,
    stylesheet: 35,
    image: 45,
    font: 25,
    xhr: 55,
    fetch: 55,
    xmlhttprequest: 55,
    sub_frame: 85,
    subframe: 85,
    media: 120,
    ping: 12,
    beacon: 12,
    websocket: 20,
    other: 30
};
const adBlockStats = {
    blockedCount: 0,
    blockedHosts: new Set(),
    protectedPages: new Set(),
    estimatedBytesSaved: 0,
    estimatedTimeSavedMs: 0
};
let adBlockStatsFilePath = null;
let adBlockStatsSaveTimer = null;
const PRIVATE_PARTITION_PREFIX = 'baky-private-';
const managedPartitionNames = new Set(['persist:main', 'persist:private']);
const privatePartitionNames = new Set(['persist:private']);
const DEFAULT_PRIVATE_SECURITY_LEVEL = 'standard';
const VALID_SECURITY_LEVELS = new Set(['standard', 'safer', 'safest']);
const privateSecurityLevels = new Map([
    ['persist:main', DEFAULT_PRIVATE_SECURITY_LEVEL],
    ['persist:private', DEFAULT_PRIVATE_SECURITY_LEVEL]
]);
const DEFAULT_BROWSER_PERMISSION_SETTINGS = Object.freeze({
    blockLocation: false,
    blockCamera: false,
    blockMicrophone: false,
    blockSpeakerSelection: false,
    blockNotifications: false,
    pauseNotificationsUntilRestart: false,
    blockAutoplay: false,
    blockVirtualReality: false
});
const TOR_PROXY_HOST = '127.0.0.1';
const TOR_MANAGED_PROXY_PORT = 9250;
const TOR_PROXY_PORTS = [TOR_MANAGED_PROXY_PORT, 9050, 9150];
const TOR_PROXY_BYPASS_RULES = 'localhost;127.0.0.1;::1;<local>';
const TOR_STARTUP_TIMEOUT_MS = 45000;
const TOR_STARTUP_POLL_MS = 350;
const WINDOWS_BROWSER_CLIENT_ID = 'BakyBrowser';
const WINDOWS_BROWSER_CLIENT_NAME = 'Baky Browser';
const WINDOWS_BROWSER_DESCRIPTION = 'Baky Browser';
const WINDOWS_BROWSER_URL_PROG_ID = 'BakyBrowserURL';
const WINDOWS_BROWSER_HTML_PROG_ID = 'BakyBrowserHTML';
const WINDOWS_BROWSER_FILE_ASSOCIATIONS = ['.htm', '.html', '.shtml', '.xht', '.xhtml'];
const RELEASE_CHECK_OWNER = process.env.BAKY_RELEASE_OWNER || 'GeneralMartin180';
const RELEASE_CHECK_REPO = process.env.BAKY_RELEASE_REPO || 'baky-browser-auto-uptade-';
const RELEASE_REPO_URL = `https://github.com/${RELEASE_CHECK_OWNER}/${RELEASE_CHECK_REPO}`;
const RELEASE_MANIFEST_URL = `https://raw.githubusercontent.com/${RELEASE_CHECK_OWNER}/${RELEASE_CHECK_REPO}/refs/heads/main/latest.json`;
let activePrivateWindowCount = 0;
let hasShownTorWarning = false;
let managedTorProcess = null;
let managedTorStartPromise = null;
let browserPermissionSettings = { ...DEFAULT_BROWSER_PERMISSION_SETTINGS };
let pendingLaunchUrl = extractLaunchUrl(process.argv);
let ensurePrivateSessionReady = async (partitionName) => {
    registerManagedPartition(partitionName);
    return session.fromPartition(partitionName);
};

function registerManagedPartition(partitionName) {
    if (!partitionName) {
        return;
    }

    managedPartitionNames.add(partitionName);
    attachPermissionHandlers(session.fromPartition(partitionName));
    attachFingerprintHeaderHandlers(session.fromPartition(partitionName));

    if (partitionName === 'persist:private' || partitionName.startsWith(PRIVATE_PARTITION_PREFIX)) {
        privatePartitionNames.add(partitionName);
    }

    if (partitionName === 'persist:main' || partitionName === 'persist:private' || partitionName.startsWith(PRIVATE_PARTITION_PREFIX)) {
        if (!privateSecurityLevels.has(partitionName)) {
            privateSecurityLevels.set(partitionName, DEFAULT_PRIVATE_SECURITY_LEVEL);
        }
    }
}

function isPrivateSession(sess) {
    if (!sess) {
        return false;
    }

    for (const partitionName of privatePartitionNames) {
        if (session.fromPartition(partitionName) === sess) {
            return true;
        }
    }

    return false;
}

function normalizeSecurityLevel(level) {
    if (VALID_SECURITY_LEVELS.has(level)) {
        return level;
    }

    return DEFAULT_PRIVATE_SECURITY_LEVEL;
}

function normalizePermissionSettings(settings, options = {}) {
    const source = settings && typeof settings === 'object' ? settings : {};

    return {
        blockLocation: typeof source.blockLocation === 'boolean' ? source.blockLocation : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockLocation,
        blockCamera: typeof source.blockCamera === 'boolean' ? source.blockCamera : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockCamera,
        blockMicrophone: typeof source.blockMicrophone === 'boolean' ? source.blockMicrophone : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockMicrophone,
        blockSpeakerSelection: typeof source.blockSpeakerSelection === 'boolean' ? source.blockSpeakerSelection : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockSpeakerSelection,
        blockNotifications: typeof source.blockNotifications === 'boolean' ? source.blockNotifications : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockNotifications,
        pauseNotificationsUntilRestart: options.resetTransient
            ? false
            : (typeof source.pauseNotificationsUntilRestart === 'boolean'
                ? source.pauseNotificationsUntilRestart
                : DEFAULT_BROWSER_PERMISSION_SETTINGS.pauseNotificationsUntilRestart),
        blockAutoplay: typeof source.blockAutoplay === 'boolean' ? source.blockAutoplay : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockAutoplay,
        blockVirtualReality: typeof source.blockVirtualReality === 'boolean' ? source.blockVirtualReality : DEFAULT_BROWSER_PERMISSION_SETTINGS.blockVirtualReality
    };
}

function getRequestedMediaTypes(details) {
    if (Array.isArray(details?.mediaTypes)) {
        return details.mediaTypes.map((value) => String(value).toLowerCase());
    }

    if (details?.mediaType) {
        return [String(details.mediaType).toLowerCase()];
    }

    return [];
}

function shouldAllowPermission(permission, details = {}) {
    const normalizedPermission = String(permission || '').toLowerCase();

    if (normalizedPermission === 'geolocation') {
        return !browserPermissionSettings.blockLocation;
    }

    if (normalizedPermission === 'notifications') {
        return !browserPermissionSettings.blockNotifications && !browserPermissionSettings.pauseNotificationsUntilRestart;
    }

    if (normalizedPermission === 'speaker-selection') {
        return !browserPermissionSettings.blockSpeakerSelection;
    }

    if (normalizedPermission === 'media') {
        const requestedMediaTypes = getRequestedMediaTypes(details);
        const requestsAudio = requestedMediaTypes.includes('audio');
        const requestsVideo = requestedMediaTypes.includes('video');

        if (requestsAudio && browserPermissionSettings.blockMicrophone) {
            return false;
        }

        if (requestsVideo && browserPermissionSettings.blockCamera) {
            return false;
        }

        if (requestedMediaTypes.length === 0) {
            return !browserPermissionSettings.blockMicrophone && !browserPermissionSettings.blockCamera;
        }

        return true;
    }

    if (normalizedPermission === 'audiocapture') {
        return !browserPermissionSettings.blockMicrophone;
    }

    if (normalizedPermission === 'videocapture') {
        return !browserPermissionSettings.blockCamera;
    }

    if (normalizedPermission === 'xr-spatial-tracking' || normalizedPermission === 'vr' || normalizedPermission === 'ar') {
        return !browserPermissionSettings.blockVirtualReality;
    }

    return false;
}

function attachPermissionHandlers(sess) {
    if (!sess || sess.__bakyPermissionHandlersAttached) {
        return;
    }

    sess.__bakyPermissionHandlersAttached = true;

    sess.setPermissionRequestHandler((webContents, permission, callback, details) => {
        const allowed = shouldAllowPermission(permission, details);

        if (!allowed) {
            const requestedUrl = details?.requestingUrl || details?.securityOrigin || details?.embeddingOrigin || 'unknown origin';
            console.log(`[Permissions] BLOCKED ${permission} for ${requestedUrl}`);
        }

        callback(allowed);
    });

    if (typeof sess.setPermissionCheckHandler === 'function') {
        sess.setPermissionCheckHandler((webContents, permission, requestingOrigin, details) => {
            return shouldAllowPermission(permission, {
                ...(details || {}),
                requestingOrigin
            });
        });
    }
}

function shouldNormalizeFingerprintHeaders(url) {
    const normalized = String(url || '').trim().toLowerCase();
    return normalized.startsWith('http://') || normalized.startsWith('https://');
}

function attachFingerprintHeaderHandlers(sess) {
    if (!sess || sess.__bakyFingerprintHeadersAttached) {
        return;
    }

    sess.__bakyFingerprintHeadersAttached = true;

    sess.webRequest.onBeforeSendHeaders((details, callback) => {
        if (!shouldNormalizeFingerprintHeaders(details.url)) {
            return callback({ requestHeaders: details.requestHeaders });
        }

        const requestHeaders = { ...(details.requestHeaders || {}) };

        requestHeaders['User-Agent'] = CHROME_USER_AGENT;
        requestHeaders['Accept-Language'] = FINGERPRINT_ACCEPT_LANGUAGE;
        requestHeaders['DNT'] = FINGERPRINT_DNT;
        requestHeaders['Sec-GPC'] = FINGERPRINT_GPC;

        for (const headerName of Object.keys(requestHeaders)) {
            const normalizedHeaderName = headerName.toLowerCase();
            if (CLIENT_HINT_HEADERS.includes(normalizedHeaderName)) {
                delete requestHeaders[headerName];
            }
        }

        callback({ requestHeaders });
    });
}

function setPrivateSecurityLevel(partitionName, level) {
    if (!partitionName) {
        return;
    }

    registerManagedPartition(partitionName);

    if (partitionName === 'persist:main' || partitionName === 'persist:private' || partitionName.startsWith(PRIVATE_PARTITION_PREFIX)) {
        privateSecurityLevels.set(partitionName, normalizeSecurityLevel(level));
    }
}

function getPrivateSecurityLevelForSession(sess) {
    if (!sess) {
        return DEFAULT_PRIVATE_SECURITY_LEVEL;
    }

    for (const [partitionName, level] of privateSecurityLevels.entries()) {
        if (session.fromPartition(partitionName) === sess) {
            return level;
        }
    }

    return DEFAULT_PRIVATE_SECURITY_LEVEL;
}

function isSecureTransportUrl(url) {
    const normalized = String(url || '').trim().toLowerCase();
    if (!normalized) {
        return false;
    }

    return normalized.startsWith('https://')
        || normalized.startsWith('baky://')
        || normalized.startsWith('about:blank')
        || normalized.startsWith('data:')
        || normalized.startsWith('file:')
        || normalized.startsWith('devtools:')
        || normalized.startsWith('http://localhost')
        || normalized.startsWith('http://127.0.0.1')
        || normalized.startsWith('http://[::1]')
        || /\.onion([/?#:]|$)/i.test(normalized);
}

function isBrowserShellUrl(url) {
    const normalized = String(url || '').trim().toLowerCase();
    if (!normalized) {
        return false;
    }

    return normalized.startsWith('http://localhost:3000')
        || normalized.startsWith('http://127.0.0.1:3000')
        || normalized.startsWith('http://[::1]:3000')
        || normalized.startsWith('file://')
        || normalized.startsWith('data:')
        || normalized.startsWith('devtools://')
        || normalized.startsWith('chrome-devtools://');
}

function isBrowserShellRequest(details) {
    return isBrowserShellUrl(details?.url)
        || isBrowserShellUrl(details?.initiator)
        || isBrowserShellUrl(details?.referrer);
}

function getSecurityBlockReason(level, details) {
    const securityLevel = normalizeSecurityLevel(level);
    const resourceType = String(details.resourceType || '').toLowerCase();
    const url = String(details.url || '');

    if (securityLevel === 'standard') {
        return null;
    }

    if (isBrowserShellRequest(details)) {
        return null;
    }

    if (securityLevel === 'safer') {
        if (resourceType === 'script' && !isSecureTransportUrl(url)) {
            return 'JavaScript is disabled on non-HTTPS sites in Safer mode.';
        }

        if (resourceType === 'font' && !isSecureTransportUrl(url)) {
            return 'Remote fonts are reduced in Safer mode.';
        }

        return null;
    }

    if (resourceType === 'script') {
        return 'JavaScript is disabled in Safest mode.';
    }

    if (resourceType === 'image') {
        return 'Images are disabled in Safest mode.';
    }

    if (resourceType === 'media') {
        return 'Media is disabled in Safest mode.';
    }

    if (resourceType === 'font') {
        return 'Remote fonts are disabled in Safest mode.';
    }

    return null;
}

function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTorProxyReachable(port, timeoutMs = 1200) {
    return new Promise((resolve) => {
        let settled = false;
        const socket = net.createConnection({ host: TOR_PROXY_HOST, port });

        const finish = (value) => {
            if (settled) {
                return;
            }

            settled = true;
            socket.destroy();
            resolve(value);
        };

        socket.once('connect', () => finish(true));
        socket.once('error', () => finish(false));
        socket.setTimeout(timeoutMs, () => finish(false));
    });
}

async function detectTorProxyPort(ports = TOR_PROXY_PORTS) {
    for (const port of ports) {
        const reachable = await isTorProxyReachable(port);
        if (reachable) {
            return port;
        }
    }

    return null;
}

async function applyProxyConfig(sess, config) {
    await sess.setProxy(config);

    if (typeof sess.forceReloadProxyConfig === 'function') {
        await sess.forceReloadProxyConfig();
    }

    if (typeof sess.closeAllConnections === 'function') {
        await sess.closeAllConnections();
    }
}

async function configureDirectSession(sess) {
    await applyProxyConfig(sess, { mode: 'direct' });
}

async function configureTorSession(sess, torPort) {
    await applyProxyConfig(sess, {
        mode: 'fixed_servers',
        proxyRules: `socks5://${TOR_PROXY_HOST}:${torPort}`,
        proxyBypassRules: TOR_PROXY_BYPASS_RULES
    });
}

function getTorDownloadsDir() {
    try {
        return app.getPath('downloads');
    } catch (error) {
        return path.join(os.homedir(), 'Downloads');
    }
}

function getTorBinaryCandidates() {
    const candidates = [];
    const downloadsDir = getTorDownloadsDir();

    if (process.env.BAKY_TOR_BINARY) {
        candidates.push(process.env.BAKY_TOR_BINARY);
    }

    if (process.env.BAKY_TOR_DIR) {
        candidates.push(path.join(process.env.BAKY_TOR_DIR, 'tor.exe'));
    }

    if (process.resourcesPath) {
        candidates.push(path.join(process.resourcesPath, 'tor-bundle', 'tor', 'tor.exe'));
    }

    candidates.push(path.resolve(__dirname, '../tor-bundle/tor/tor.exe'));
    candidates.push(path.resolve(__dirname, '../tor/tor.exe'));

    if (fs.existsSync(downloadsDir)) {
        const bundleDirs = fs.readdirSync(downloadsDir, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && /^tor-expert-bundle-windows-x86_64-/i.test(entry.name))
            .sort((a, b) => a.name.localeCompare(b.name))
            .reverse();

        for (const bundleDir of bundleDirs) {
            candidates.push(path.join(downloadsDir, bundleDir.name, 'tor', 'tor.exe'));
        }
    }

    return [...new Set(candidates.map((candidate) => path.resolve(candidate)))];
}

function resolveManagedTorBinaryPath() {
    for (const candidate of getTorBinaryCandidates()) {
        if (fs.existsSync(candidate)) {
            return candidate;
        }
    }

    return null;
}

function getManagedTorBundlePaths(torBinaryPath) {
    const bundleRoot = path.resolve(path.dirname(torBinaryPath), '..');
    return {
        bundleRoot,
        geoIpPath: path.join(bundleRoot, 'data', 'geoip'),
        geoIp6Path: path.join(bundleRoot, 'data', 'geoip6'),
        dataDirectory: path.join(app.getPath('userData'), 'tor-managed')
    };
}

function handleManagedTorOutput(chunk, state, source) {
    const text = String(chunk || '');

    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) {
            continue;
        }

        state.lastLogLine = line;

        if (/Bootstrapped 100%/i.test(line)) {
            state.bootstrapped = true;
        }

        console.log(`[Tor:${source}] ${line}`);
    }
}

async function waitForManagedTorReady(childProcess, state) {
    const deadline = Date.now() + TOR_STARTUP_TIMEOUT_MS;

    while (Date.now() < deadline) {
        if (state.spawnError) {
            throw state.spawnError;
        }

        if (!childProcess || childProcess.exitCode !== null) {
            throw new Error(state.lastLogLine || 'tor.exe exited before bootstrap completed.');
        }

        const proxyReachable = await isTorProxyReachable(TOR_MANAGED_PROXY_PORT, 500);
        if (proxyReachable && state.bootstrapped) {
            return TOR_MANAGED_PROXY_PORT;
        }

        await delay(TOR_STARTUP_POLL_MS);
    }

    throw new Error(state.lastLogLine || 'Timed out waiting for Tor bootstrap.');
}

async function stopManagedTorProcess() {
    if (!managedTorProcess) {
        return;
    }

    const torProcess = managedTorProcess;
    managedTorProcess = null;

    if (torProcess.exitCode !== null) {
        return;
    }

    await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
            if (settled) {
                return;
            }

            settled = true;
            resolve();
        };

        const timeout = setTimeout(() => {
            try {
                torProcess.kill('SIGKILL');
            } catch (error) {
                console.error('[Tor] Failed to force-stop tor.exe:', error);
            }

            finish();
        }, 3000);

        torProcess.once('exit', () => {
            clearTimeout(timeout);
            finish();
        });

        try {
            torProcess.kill();
        } catch (error) {
            clearTimeout(timeout);
            console.error('[Tor] Failed to stop tor.exe:', error);
            finish();
        }
    });
}

async function startManagedTorProcess() {
    const existingManagedPort = await detectTorProxyPort([TOR_MANAGED_PROXY_PORT]);
    if (existingManagedPort) {
        return existingManagedPort;
    }

    if (managedTorStartPromise) {
        return managedTorStartPromise;
    }

    managedTorStartPromise = (async () => {
        if (managedTorProcess && managedTorProcess.exitCode === null) {
            await stopManagedTorProcess();
        }

        const torBinaryPath = resolveManagedTorBinaryPath();
        if (!torBinaryPath) {
            return null;
        }

        const { bundleRoot, geoIpPath, geoIp6Path, dataDirectory } = getManagedTorBundlePaths(torBinaryPath);
        if (!fs.existsSync(geoIpPath) || !fs.existsSync(geoIp6Path)) {
            throw new Error(`Missing GeoIP files near ${torBinaryPath}`);
        }

        fs.mkdirSync(dataDirectory, { recursive: true });

        const state = {
            bootstrapped: false,
            lastLogLine: '',
            spawnError: null
        };

        const torProcess = spawn(torBinaryPath, [
            '--SocksPort',
            `${TOR_PROXY_HOST}:${TOR_MANAGED_PROXY_PORT}`,
            '--DataDirectory',
            dataDirectory,
            '--GeoIPFile',
            geoIpPath,
            '--GeoIPv6File',
            geoIp6Path,
            '--AvoidDiskWrites',
            '1',
            '--CookieAuthentication',
            '0',
            '--Log',
            'notice stdout'
        ], {
            cwd: bundleRoot,
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true
        });

        managedTorProcess = torProcess;

        torProcess.stdout.on('data', (chunk) => handleManagedTorOutput(chunk, state, 'stdout'));
        torProcess.stderr.on('data', (chunk) => handleManagedTorOutput(chunk, state, 'stderr'));
        torProcess.once('error', (error) => {
            state.spawnError = error;
        });
        torProcess.once('exit', (code, signal) => {
            if (managedTorProcess === torProcess) {
                managedTorProcess = null;
            }

            if (code !== 0 && code !== null) {
                console.error(`[Tor] tor.exe exited with code ${code}${signal ? ` (${signal})` : ''}`);
            }
        });

        try {
            return await waitForManagedTorReady(torProcess, state);
        } catch (error) {
            await stopManagedTorProcess();
            throw error;
        }
    })().finally(() => {
        managedTorStartPromise = null;
    });

    return managedTorStartPromise;
}

async function ensureTorProxyPort() {
    const managedPort = await startManagedTorProcess();
    if (managedPort) {
        return managedPort;
    }

    return detectTorProxyPort([9050, 9150]);
}

function showTorWarningOnce(details = '') {
    if (hasShownTorWarning) {
        return;
    }

    hasShownTorWarning = true;
    const detailBlock = details ? `\n\nDetail: ${details}` : '';
    dialog.showErrorBox(
        'Režim Baky Cloud nie je dostupný',
        `Režim Baky Cloud potrebuje lokálny route backend.\n\nBaky skontroloval porty ${TOR_PROXY_PORTS.join(', ')} a skúsil spustiť lokálny backend proces, ale route stále neodpovedá.${detailBlock}`
    );
}

function extractHostname(value) {
    try {
        if (!value || value === 'null' || value === 'about:blank') {
            return '';
        }

        const normalizedValue = String(value).includes('://') ? String(value) : `https://${value}`;
        return new URL(normalizedValue).hostname.toLowerCase().replace(/^www\./, '');
    } catch (error) {
        return '';
    }
}

function loadAdBlockStats() {
    if (!adBlockStatsFilePath || !fs.existsSync(adBlockStatsFilePath)) {
        return;
    }

    try {
        const savedStats = JSON.parse(fs.readFileSync(adBlockStatsFilePath, 'utf8'));
        adBlockStats.blockedCount = Number(savedStats?.blockedCount) || 0;
        adBlockStats.blockedHosts = new Set(Array.isArray(savedStats?.blockedHosts) ? savedStats.blockedHosts : []);
        adBlockStats.protectedPages = new Set(Array.isArray(savedStats?.protectedPages) ? savedStats.protectedPages : []);
        adBlockStats.estimatedBytesSaved = Number(savedStats?.estimatedBytesSaved) || 0;
        adBlockStats.estimatedTimeSavedMs = Number(savedStats?.estimatedTimeSavedMs) || 0;
    } catch (error) {
        console.error('[AdBlock] Failed to load stats:', error);
    }
}

function saveAdBlockStats() {
    if (!adBlockStatsFilePath) {
        return;
    }

    try {
        fs.mkdirSync(path.dirname(adBlockStatsFilePath), { recursive: true });
        fs.writeFileSync(adBlockStatsFilePath, JSON.stringify({
            blockedCount: adBlockStats.blockedCount,
            blockedHosts: [...adBlockStats.blockedHosts],
            protectedPages: [...adBlockStats.protectedPages],
            estimatedBytesSaved: adBlockStats.estimatedBytesSaved,
            estimatedTimeSavedMs: adBlockStats.estimatedTimeSavedMs
        }, null, 2), 'utf8');
    } catch (error) {
        console.error('[AdBlock] Failed to save stats:', error);
    }
}

function scheduleAdBlockStatsSave() {
    if (adBlockStatsSaveTimer) {
        clearTimeout(adBlockStatsSaveTimer);
    }

    adBlockStatsSaveTimer = setTimeout(() => {
        adBlockStatsSaveTimer = null;
        saveAdBlockStats();
    }, 400);
}

function getAdBlockStatsPayload() {
    return {
        blockedCount: adBlockStats.blockedCount,
        blockedHostsCount: adBlockStats.blockedHosts.size,
        protectedPagesCount: adBlockStats.protectedPages.size,
        estimatedBytesSaved: adBlockStats.estimatedBytesSaved,
        estimatedTimeSavedMs: adBlockStats.estimatedTimeSavedMs
    };
}

function estimateBlockedBytesSaved(resourceType) {
    const normalizedType = normalizeResourceType(resourceType);
    return RESOURCE_TYPE_DATA_ESTIMATES[normalizedType] || RESOURCE_TYPE_DATA_ESTIMATES.other;
}

function estimateBlockedTimeSavedMs(resourceType) {
    const normalizedType = normalizeResourceType(resourceType);
    return RESOURCE_TYPE_TIME_ESTIMATES[normalizedType] || RESOURCE_TYPE_TIME_ESTIMATES.other;
}

function broadcastAdBlockStats() {
    const payload = getAdBlockStatsPayload();

    BrowserWindow.getAllWindows().forEach((win) => {
        if (!win.isDestroyed() && win.webContents && !win.webContents.isDestroyed()) {
            win.webContents.send('adblock-stats-updated', payload);
        }
    });
}

function getManagedSessions() {
    const sessions = [session.defaultSession];

    managedPartitionNames.forEach((partitionName) => {
        sessions.push(session.fromPartition(partitionName));
    });

    return [...new Set(sessions)];
}

function resetAdBlockStats() {
    adBlockStats.blockedCount = 0;
    adBlockStats.blockedHosts.clear();
    adBlockStats.protectedPages.clear();
    adBlockStats.estimatedBytesSaved = 0;
    adBlockStats.estimatedTimeSavedMs = 0;

    if (adBlockStatsSaveTimer) {
        clearTimeout(adBlockStatsSaveTimer);
        adBlockStatsSaveTimer = null;
    }

    if (adBlockStatsFilePath && fs.existsSync(adBlockStatsFilePath)) {
        try {
            fs.unlinkSync(adBlockStatsFilePath);
        } catch (error) {
            console.error('[AdBlock] Failed to delete stats file:', error);
        }
    }
}

async function clearSessionData(sess) {
    const storageTypes = [
        'appcache',
        'cachestorage',
        'cookies',
        'filesystem',
        'indexdb',
        'localstorage',
        'serviceworkers',
        'shadercache',
        'websql'
    ];

    await sess.clearCache();
    await sess.clearStorageData({ storages: storageTypes });

    if (typeof sess.clearAuthCache === 'function') {
        await sess.clearAuthCache();
    }
}

async function clearManagedSessionData() {
    await Promise.all(getManagedSessions().map((sess) => clearSessionData(sess)));
}

async function clearPartitionData(partitionName) {
    if (!partitionName) {
        return;
    }

    registerManagedPartition(partitionName);
    await clearSessionData(session.fromPartition(partitionName));

    if (partitionName.startsWith(PRIVATE_PARTITION_PREFIX)) {
        managedPartitionNames.delete(partitionName);
        privatePartitionNames.delete(partitionName);
        privateSecurityLevels.delete(partitionName);
    }
}

async function maybeStopManagedTorIfIdle() {
    const hasCustomPrivatePartitions = [...privatePartitionNames].some((partitionName) => partitionName !== 'persist:private');
    if (activePrivateWindowCount > 0 || hasCustomPrivatePartitions) {
        return;
    }

    try {
        await stopManagedTorProcess();
    } catch (error) {
        console.error('[Tor] Failed to stop idle managed Tor:', error);
    }
}

function sendToAllWindows(channel, ...args) {
    BrowserWindow.getAllWindows().forEach((win) => {
        if (!win.isDestroyed() && win.webContents && !win.webContents.isDestroyed()) {
            win.webContents.send(channel, ...args);
        }
    });
}

function showContextMenu(contents, params) {
    const hostWindow = BrowserWindow.fromWebContents(contents) || BrowserWindow.getFocusedWindow();
    const openOptions = isPrivateSession(contents.session) ? { isPrivate: true } : {};
    const editFlags = params.editFlags || {};
    const selectionText = typeof params.selectionText === 'string' ? params.selectionText.trim() : '';
    const openUrlInActiveWindow = (url, options = {}) => {
        if (hostWindow && hostWindow.webContents && !hostWindow.webContents.isDestroyed()) {
            hostWindow.webContents.send('open-new-tab', url, options);
            return;
        }

        sendToAllWindows('open-new-tab', url, options);
    };
    const template = [];
    const safeEditCommand = (command, fallback = null) => () => {
        try {
            if (typeof contents[command] === 'function') {
                contents[command]();
                return;
            }
        } catch (error) {
            console.error(`[ContextMenu] Failed to execute ${command}:`, error);
        }

        if (typeof fallback === 'function') {
            fallback();
        }
    };

    if (params.linkURL) {
        template.push(
            {
                label: 'Otvoriť odkaz v novej karte',
                click: () => openUrlInActiveWindow(params.linkURL, openOptions)
            },
            {
                label: 'Kopírovať odkaz',
                click: () => clipboard.writeText(params.linkURL)
            },
            { type: 'separator' }
        );
    }

    if (params.isEditable) {
        template.push(
            {
                label: 'Späť',
                enabled: editFlags.canUndo !== false,
                click: safeEditCommand('undo')
            },
            {
                label: 'Znova',
                enabled: editFlags.canRedo !== false,
                click: safeEditCommand('redo')
            },
            { type: 'separator' },
            {
                label: 'Vystrihnúť',
                enabled: editFlags.canCut !== false,
                click: safeEditCommand('cut')
            },
            {
                label: 'Kopírovať',
                enabled: editFlags.canCopy !== false,
                click: safeEditCommand('copy', () => {
                    if (selectionText) {
                        clipboard.writeText(selectionText);
                    }
                })
            },
            {
                label: 'Prilepiť',
                enabled: editFlags.canPaste !== false,
                click: safeEditCommand('paste')
            },
            {
                label: 'Vybrať všetko',
                enabled: editFlags.canSelectAll !== false,
                click: safeEditCommand('selectAll')
            }
        );
    } else {
        if (selectionText) {
            template.push(
                {
                    label: 'Kopírovať',
                    click: safeEditCommand('copy', () => clipboard.writeText(selectionText))
                },
                {
                    label: 'Vyhľadať vybraný text',
                    click: () => {
                        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(selectionText)}`;
                        openUrlInActiveWindow(searchUrl, openOptions);
                    }
                }
            );
        }

        if (params.mediaType === 'image' && params.srcURL) {
            if (template.length > 0) {
                template.push({ type: 'separator' });
            }
            template.push({
                label: 'Kopírovať adresu obrázka',
                click: () => clipboard.writeText(params.srcURL)
            });
        }

        template.push(
            { type: 'separator' },
            {
                label: 'Vybrať všetko',
                enabled: editFlags.canSelectAll !== false,
                click: safeEditCommand('selectAll')
            }
        );
    }

    const cleanedTemplate = template.filter((item, index) => {
        if (item.type !== 'separator') return true;
        const previous = template[index - 1];
        const next = template[index + 1];
        return previous && previous.type !== 'separator' && next && next.type !== 'separator';
    });

    if (cleanedTemplate.length === 0) {
        cleanedTemplate.push({
            label: 'Kopírovať',
            enabled: !!selectionText,
            click: safeEditCommand('copy', () => {
                if (selectionText) {
                    clipboard.writeText(selectionText);
                }
            })
        });
    }

    const menu = Menu.buildFromTemplate(cleanedTemplate);
    if (hostWindow) {
        menu.popup({
            window: hostWindow,
            x: params.x,
            y: params.y
        });
    } else {
        menu.popup();
    }
}

function showEnhancedContextMenu(contents, params) {
    const ownerContents = contents.hostWebContents && !contents.hostWebContents.isDestroyed()
        ? contents.hostWebContents
        : contents;
    const hostWindow = BrowserWindow.fromWebContents(ownerContents) || BrowserWindow.getFocusedWindow();
    const openOptions = isPrivateSession(contents.session) ? { isPrivate: true } : {};
    const editFlags = params.editFlags || {};
    const selectionText = typeof params.selectionText === 'string' ? params.selectionText.trim() : '';

    const openUrlInActiveWindow = (url, options = {}) => {
        if (hostWindow && hostWindow.webContents && !hostWindow.webContents.isDestroyed()) {
            hostWindow.webContents.send('open-new-tab', url, options);
            return;
        }

        sendToAllWindows('open-new-tab', url, options);
    };

    const template = [];
    const addSeparator = () => {
        if (template.length > 0 && template[template.length - 1].type !== 'separator') {
            template.push({ type: 'separator' });
        }
    };
    const safeEditCommand = (command, fallback = null) => () => {
        try {
            if (typeof contents[command] === 'function') {
                contents[command]();
                return;
            }
        } catch (error) {
            console.error(`[ContextMenu] Failed to execute ${command}:`, error);
        }

        if (typeof fallback === 'function') {
            fallback();
        }
    };

    if (params.linkURL) {
        template.push(
            {
                label: 'Otvoriť odkaz v novej karte',
                click: () => openUrlInActiveWindow(params.linkURL, openOptions)
            },
            {
                label: 'Kopírovať odkaz',
                click: () => clipboard.writeText(params.linkURL)
            }
        );
        addSeparator();
    }

    if (params.mediaType === 'image' && params.srcURL) {
        template.push(
            {
                label: 'Otvoriť obrázok v novej karte',
                click: () => openUrlInActiveWindow(params.srcURL, openOptions)
            },
            {
                label: 'Kopírovať obrázok',
                click: () => {
                    try {
                        contents.copyImageAt(params.x, params.y);
                    } catch (error) {
                        console.error('[ContextMenu] Failed to copy image contents:', error);
                        clipboard.writeText(params.srcURL);
                    }
                }
            },
            {
                label: 'Kopírovať adresu obrázka',
                click: () => clipboard.writeText(params.srcURL)
            }
        );
        addSeparator();
    }

    if (params.isEditable) {
        template.push(
            {
                label: 'Späť',
                enabled: editFlags.canUndo !== false,
                click: safeEditCommand('undo')
            },
            {
                label: 'Znova',
                enabled: editFlags.canRedo !== false,
                click: safeEditCommand('redo')
            }
        );
        addSeparator();
        template.push(
            {
                label: 'Vystrihnúť',
                enabled: editFlags.canCut !== false,
                click: safeEditCommand('cut')
            },
            {
                label: 'Kopírovať',
                enabled: editFlags.canCopy !== false,
                click: safeEditCommand('copy', () => {
                    if (selectionText) {
                        clipboard.writeText(selectionText);
                    }
                })
            },
            {
                label: 'Prilepiť',
                enabled: editFlags.canPaste !== false,
                click: safeEditCommand('paste')
            },
            {
                label: 'Odstrániť',
                enabled: editFlags.canDelete !== false,
                click: safeEditCommand('delete')
            },
            {
                label: 'Vybrať všetko',
                enabled: editFlags.canSelectAll !== false,
                click: safeEditCommand('selectAll')
            }
        );
    } else {
        if (selectionText) {
            template.push(
                {
                    label: 'Kopírovať',
                    click: safeEditCommand('copy', () => clipboard.writeText(selectionText))
                },
                {
                    label: 'Vyhľadať vybraný text',
                    click: () => {
                        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(selectionText)}`;
                        openUrlInActiveWindow(searchUrl, openOptions);
                    }
                }
            );
        }

        addSeparator();
        template.push({
            label: 'Vybrať všetko',
            enabled: editFlags.canSelectAll !== false,
            click: safeEditCommand('selectAll')
        });
    }

    const cleanedTemplate = template.filter((item, index) => {
        if (item.type !== 'separator') {
            return true;
        }

        const previous = template[index - 1];
        const next = template[index + 1];
        return previous && previous.type !== 'separator' && next && next.type !== 'separator';
    });

    if (cleanedTemplate.length === 0) {
        cleanedTemplate.push({
            label: 'Kopírovať',
            enabled: !!selectionText,
            click: safeEditCommand('copy', () => {
                if (selectionText) {
                    clipboard.writeText(selectionText);
                }
            })
        });
    }

    const menu = Menu.buildFromTemplate(cleanedTemplate);
    if (hostWindow) {
        menu.popup({
            window: hostWindow,
            x: params.x,
            y: params.y,
            frame: params.frame || undefined,
            sourceType: params.menuSourceType || undefined
        });
        return;
    }

    menu.popup();
}

function attachContextMenuHandlers(contents) {
    if (!contents || contents.isDestroyed() || contents.__bakyContextMenuAttached) {
        return;
    }

    contents.__bakyContextMenuAttached = true;

    contents.on('context-menu', (menuEvent, params) => {
        menuEvent.preventDefault();
        showEnhancedContextMenu(contents, params);
    });

    if (contents.getType() !== 'webview') {
        return;
    }

    contents.setWindowOpenHandler(({ url }) => {
        const wins = BrowserWindow.getAllWindows();

        if (wins.length > 0) {
            wins[0].webContents.send('open-new-tab', url, { isPrivate: isPrivateSession(contents.session) });
        }

        return { action: 'deny' };
    });

    contents.on('render-process-gone', (_event, details) => {
        console.error('Webview process gone:', details.reason);

        const ownerWindow = BrowserWindow.fromWebContents(contents.hostWebContents || contents);
        if (ownerWindow && !ownerWindow.isDestroyed()) {
            ownerWindow.webContents.send('webview-crashed', contents.id);
        }
    });
}

function resolveRendererUrl(isPrivateWindow = false) {
    if (app.isPackaged) {
        const indexUrl = pathToFileURL(path.join(__dirname, '../dist/index.html'));
        if (isPrivateWindow) {
            indexUrl.searchParams.set('private', '1');
        }
        return indexUrl.toString();
    }

    const urlArg = process.argv.find(arg => arg.startsWith('--url='));
    const startUrl = urlArg ? urlArg.split('=')[1] : (process.env.ELECTRON_START_URL || 'http://127.0.0.1:3000');
    const rendererUrl = new URL(startUrl);

    if (rendererUrl.hostname === 'localhost') {
        rendererUrl.hostname = '127.0.0.1';
    }

    if (isPrivateWindow) {
        rendererUrl.searchParams.set('private', '1');
    }

    return rendererUrl.toString();
}

function buildBakyCloudSplashUrl() {
    const logoPath = path.join(__dirname, '../public/Baky_cloud_-removebg.png');
    const logoDataUrl = `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`;
    const html = `<!doctype html>
<html lang="sk">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Baky Cloud</title>
  <style>
    :root {
      color-scheme: light;
      --bg-top: #fbf6ff;
      --bg-mid: #f5ecff;
      --bg-bottom: #efe2ff;
      --card: rgba(255, 255, 255, 0.78);
      --card-border: rgba(220, 198, 255, 0.95);
      --heading: #4d2f77;
      --body: #6f52a9;
      --muted: #8a73af;
      --glow: rgba(124, 58, 237, 0.18);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(180deg, var(--bg-top) 0%, var(--bg-mid) 45%, var(--bg-bottom) 100%);
      font-family: "Segoe UI", "Helvetica Neue", sans-serif;
      color: var(--body);
      overflow: hidden;
    }
    .shell {
      width: min(560px, calc(100vw - 48px));
      padding: 40px 36px;
      border-radius: 32px;
      border: 1px solid var(--card-border);
      background: var(--card);
      backdrop-filter: blur(18px);
      box-shadow: 0 24px 80px var(--glow);
      text-align: center;
    }
    .logo {
      width: 86px;
      height: 86px;
      object-fit: contain;
      filter: drop-shadow(0 14px 32px rgba(124, 58, 237, 0.24));
    }
    h1 {
      margin: 20px 0 8px;
      font-size: 32px;
      line-height: 1;
      color: var(--heading);
    }
    p {
      margin: 0;
      font-size: 16px;
      line-height: 1.55;
    }
    .muted {
      margin-top: 8px;
      font-size: 13px;
      color: var(--muted);
    }
    .spinner {
      width: 44px;
      height: 44px;
      margin: 24px auto 0;
      border-radius: 999px;
      border: 4px solid #d9c2ff;
      border-top-color: #7c3aed;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <main class="shell">
    <img class="logo" src="${logoDataUrl}" alt="Baky Cloud" />
    <h1>Baky Cloud</h1>
    <p><strong>Pripájam sa na Baky Cloud</strong></p>
    <p class="muted">Pripravujem oddelenú reláciu Baky Cloud na bezpečné načítanie webu.</p>
    <div class="spinner" aria-hidden="true"></div>
  </main>
</body>
</html>`;

    return `data:text/html;charset=UTF-8,${encodeURIComponent(html)}`;
}

function normalizeResourceType(resourceType) {
    return String(resourceType || '').toLowerCase();
}

function isMainFrameRequest(resourceType) {
    const normalized = normalizeResourceType(resourceType);
    return normalized === 'main_frame' || normalized === 'mainframe';
}

function isLikelyAdRequest(url, resourceType) {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.toLowerCase();
        const fullUrl = `${host}${parsed.pathname}${parsed.search}`.toLowerCase();

        if (AD_HOST_KEYWORDS.some(keyword => host.includes(keyword))) {
            return true;
        }

        if (!isMainFrameRequest(resourceType) && AD_URL_PATTERNS.some(pattern => pattern.test(fullUrl))) {
            return true;
        }
    } catch (error) {
        return AD_URL_PATTERNS.some(pattern => pattern.test(String(url || '')));
    }

    return false;
}

function stripWrappingQuotes(value) {
    const normalized = String(value || '').trim();
    if (normalized.startsWith('"') && normalized.endsWith('"')) {
        return normalized.slice(1, -1);
    }

    return normalized;
}

function isOpenableBrowserUrl(value) {
    const normalized = stripWrappingQuotes(value).toLowerCase();
    return normalized.startsWith('http://') || normalized.startsWith('https://');
}

function extractLaunchUrl(argv = []) {
    for (let index = argv.length - 1; index >= 0; index -= 1) {
        const candidate = stripWrappingQuotes(argv[index]);
        if (!candidate || candidate.startsWith('--url=')) {
            continue;
        }

        if (isOpenableBrowserUrl(candidate)) {
            return candidate;
        }
    }

    return null;
}

function quoteWindowsCommandArg(value) {
    return `"${String(value || '').replace(/"/g, '\\"')}"`;
}

function getWindowsBrowserLaunchCommand(includeUrlArgument = true) {
    const launchArguments = [process.execPath];

    if (!app.isPackaged && process.argv[1]) {
        launchArguments.push(path.resolve(process.argv[1]));
    }

    if (includeUrlArgument) {
        launchArguments.push('%1');
    }

    return launchArguments.map((value) => quoteWindowsCommandArg(value)).join(' ');
}

function addWindowsRegistryValue(keyPath, valueName, data, valueType = 'REG_SZ') {
    const args = ['add', keyPath, '/f', '/t', valueType];

    if (valueName === null) {
        args.push('/ve');
    } else {
        args.push('/v', valueName);
    }

    args.push('/d', data);

    const result = spawnSync('reg.exe', args, {
        windowsHide: true,
        encoding: 'utf8'
    });

    if (result.status !== 0) {
        const failureOutput = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
        throw new Error(failureOutput || `reg.exe exited with code ${result.status}`);
    }
}

function registerWindowsBrowser() {
    if (process.platform !== 'win32') {
        return {
            supported: false,
            registered: false,
            isDefault: false,
            settingsOpened: false
        };
    }

    const executableIcon = `${quoteWindowsCommandArg(process.execPath)},0`;
    const openCommand = getWindowsBrowserLaunchCommand(false);
    const openUrlCommand = getWindowsBrowserLaunchCommand(true);
    const startMenuBaseKey = `HKCU\\Software\\Clients\\StartMenuInternet\\${WINDOWS_BROWSER_CLIENT_ID}`;
    const capabilitiesKey = `${startMenuBaseKey}\\Capabilities`;

    try {
        addWindowsRegistryValue(startMenuBaseKey, null, WINDOWS_BROWSER_CLIENT_NAME);
        addWindowsRegistryValue(`${startMenuBaseKey}\\DefaultIcon`, null, executableIcon);
        addWindowsRegistryValue(`${startMenuBaseKey}\\shell\\open\\command`, null, openCommand);

        addWindowsRegistryValue(capabilitiesKey, 'ApplicationName', WINDOWS_BROWSER_CLIENT_NAME);
        addWindowsRegistryValue(capabilitiesKey, 'ApplicationDescription', WINDOWS_BROWSER_DESCRIPTION);
        addWindowsRegistryValue(`${capabilitiesKey}\\URLAssociations`, 'http', WINDOWS_BROWSER_URL_PROG_ID);
        addWindowsRegistryValue(`${capabilitiesKey}\\URLAssociations`, 'https', WINDOWS_BROWSER_URL_PROG_ID);

        WINDOWS_BROWSER_FILE_ASSOCIATIONS.forEach((extension) => {
            addWindowsRegistryValue(`${capabilitiesKey}\\FileAssociations`, extension, WINDOWS_BROWSER_HTML_PROG_ID);
        });

        addWindowsRegistryValue('HKCU\\Software\\RegisteredApplications', WINDOWS_BROWSER_CLIENT_NAME, `Software\\Clients\\StartMenuInternet\\${WINDOWS_BROWSER_CLIENT_ID}\\Capabilities`);

        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_URL_PROG_ID}`, null, `${WINDOWS_BROWSER_CLIENT_NAME} URL`);
        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_URL_PROG_ID}`, 'URL Protocol', '');
        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_URL_PROG_ID}\\DefaultIcon`, null, executableIcon);
        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_URL_PROG_ID}\\shell\\open\\command`, null, openUrlCommand);

        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_HTML_PROG_ID}`, null, `${WINDOWS_BROWSER_CLIENT_NAME} HTML Document`);
        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_HTML_PROG_ID}\\DefaultIcon`, null, executableIcon);
        addWindowsRegistryValue(`HKCU\\Software\\Classes\\${WINDOWS_BROWSER_HTML_PROG_ID}\\shell\\open\\command`, null, openUrlCommand);

        return {
            supported: true,
            registered: true,
            isDefault: app.isDefaultProtocolClient('http') && app.isDefaultProtocolClient('https'),
            settingsOpened: false
        };
    } catch (error) {
        console.error('[WindowsBrowser] Failed to register browser capabilities:', error);
        return {
            supported: true,
            registered: false,
            isDefault: false,
            settingsOpened: false,
            error: String(error?.message || error)
        };
    }
}

function deliverLaunchUrl(targetWindow, launchUrl) {
    const urlToOpen = launchUrl || pendingLaunchUrl;
    if (!urlToOpen) {
        return false;
    }

    const target = targetWindow || BrowserWindow.getAllWindows()[0];
    if (!target || target.isDestroyed()) {
        return false;
    }

    const sendOpenTab = () => {
        if (!target.isDestroyed()) {
            target.webContents.send('open-new-tab', urlToOpen, { isPrivate: false });
        }
    };

    if (target.webContents.isLoading()) {
        target.webContents.once('did-finish-load', sendOpenTab);
    } else {
        sendOpenTab();
    }

    if (urlToOpen === pendingLaunchUrl) {
        pendingLaunchUrl = null;
    }

    return true;
}

async function setAsDefaultBrowser() {
    const registration = registerWindowsBrowser();
    if (!registration.supported) {
        return registration;
    }

    const httpRegistered = app.setAsDefaultProtocolClient('http');
    const httpsRegistered = app.setAsDefaultProtocolClient('https');
    const isDefault = httpRegistered && httpsRegistered;
    let settingsOpened = false;

    try {
        await shell.openExternal('ms-settings:defaultapps');
        settingsOpened = true;
    } catch (error) {
        console.error('[WindowsBrowser] Failed to open Windows default apps settings:', error);
    }

    return {
        ...registration,
        isDefault,
        settingsOpened
    };
}

function normalizeReleaseVersion(value) {
    return String(value || '').trim().replace(/^v/i, '');
}

function compareVersions(left, right) {
    const leftParts = normalizeReleaseVersion(left).split('.').map((part) => Number.parseInt(part, 10) || 0);
    const rightParts = normalizeReleaseVersion(right).split('.').map((part) => Number.parseInt(part, 10) || 0);
    const maxLength = Math.max(leftParts.length, rightParts.length);

    for (let index = 0; index < maxLength; index += 1) {
        const leftValue = leftParts[index] || 0;
        const rightValue = rightParts[index] || 0;

        if (leftValue > rightValue) {
            return 1;
        }

        if (leftValue < rightValue) {
            return -1;
        }
    }

    return 0;
}

async function getReleaseInfo() {
    const currentVersion = app.getVersion();

    try {
        const axios = require('axios');
        const { data } = await axios.get(
            RELEASE_MANIFEST_URL,
            {
                timeout: 10000
            }
        );

        const latestVersion = normalizeReleaseVersion(data?.version || currentVersion);
        const hasUpdate = compareVersions(latestVersion, currentVersion) === 1;

        return {
            currentVersion,
            latestVersion,
            hasUpdate,
            releaseUrl: data?.releaseUrl || data?.downloadUrl || RELEASE_REPO_URL,
            releaseName: data?.releaseName || `Baky Browser ${latestVersion}`,
            publishedAt: data?.publishedAt || null,
            error: null,
            message: hasUpdate
                ? `Je dostupná nová verzia Baky Browsera ${latestVersion}.`
                : 'Používaš najnovšiu dostupnú verziu Baky Browsera.'
        };
    } catch (error) {
        console.error('[ReleaseCheck] Failed to fetch latest release:', error);

        return {
            currentVersion,
            latestVersion: null,
            hasUpdate: false,
            releaseUrl: RELEASE_REPO_URL,
            releaseName: null,
            publishedAt: null,
            error: error?.message || 'Nepodarilo sa získať informácie o vydaniach.',
            message: 'Nepodarilo sa skontrolovať nové verzie. Skús to znova neskôr.'
        };
    }
}

async function openExternalUrl(targetUrl) {
    const parsedUrl = new URL(String(targetUrl || ''));
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Blocked external URL protocol.');
    }

    await shell.openExternal(parsedUrl.toString());
    return true;
}



// Extreme performance and ultra-fast startup optimizations
app.commandLine.appendSwitch('disable-metrics');
app.commandLine.appendSwitch('disable-logging');
app.commandLine.appendSwitch('disable-breakpad');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-default-apps');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force-webrtc-ip-handling-policy', 'disable_non_proxied_udp');
app.commandLine.appendSwitch('webrtc-ip-handling-policy', 'disable_non_proxied_udp');
app.commandLine.appendSwitch('enable-features', 'ParallelDownloading');
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,Translate,OptimizationHints,MediaRouter,DefaultBrowserPromptRefresh,CalculateNativeWinOcclusion');

const gotTheLock = app.requestSingleInstanceLock();

app.on('before-quit', () => {
    if (adBlockStatsSaveTimer) {
        clearTimeout(adBlockStatsSaveTimer);
        adBlockStatsSaveTimer = null;
    }

    saveAdBlockStats();
    void stopManagedTorProcess();
});



if (!gotTheLock) {

    app.quit();

} else {



    app.on('second-instance', (event, commandLine, workingDirectory) => {
        const launchUrl = extractLaunchUrl(commandLine);

        // Someone tried to run a second instance, we should focus our window.

        const wins = BrowserWindow.getAllWindows();

        if (wins.length > 0) {

            if (wins[0].isMinimized()) wins[0].restore();

            wins[0].focus();

            if (launchUrl) {
                deliverLaunchUrl(wins[0], launchUrl);
            }

        } else if (launchUrl) {
            pendingLaunchUrl = launchUrl;
        }

    });



    async function createWindow(isPrivate = false) {
        if (isPrivate) {
            activePrivateWindowCount += 1;
        }

        const win = new BrowserWindow({
            width: 1200,
            height: 800,
            backgroundColor: isPrivate ? '#f4eaff' : '#202124',
            icon: path.join(__dirname, '../public/BakyBrowser.ico'),
            show: false,
            webPreferences: {
                preload: path.join(__dirname, 'preload.cjs'),
                nodeIntegration: false,
                contextIsolation: true,
                sandbox: true,
                webviewTag: true,
                backgroundThrottling: false,
                spellcheck: false, // Disabling spellcheck speeds up load times
                partition: isPrivate ? 'persist:private' : 'persist:main'
            },
            autoHideMenuBar: true,
            frame: false
        });
        attachContextMenuHandlers(win.webContents);
        win.webContents.on('will-attach-webview', (_event, webPreferences) => {
            webPreferences.nodeIntegration = false;
            webPreferences.contextIsolation = true;
            webPreferences.sandbox = true;
            webPreferences.spellcheck = false;
            webPreferences.enableRemoteModule = false;
        });

        const rendererUrl = resolveRendererUrl(isPrivate);
        if (isPrivate) {
            const splashUrl = buildBakyCloudSplashUrl();
            console.log('[Baky Cloud] Loading splash URL:', splashUrl.slice(0, 64));
            win.loadURL(splashUrl)
                .then(() => {
                    if (!win.isDestroyed()) {
                        win.show();
                        win.focus();
                    }
                })
                .catch((error) => console.error('Failed to load Baky Cloud splash URL:', error));

            void ensurePrivateSessionReady('persist:private', { showWarning: true })
                .then(() => {
                    if (win.isDestroyed()) {
                        return;
                    }

                    console.log(`${app.isPackaged ? 'Production' : 'Development'} mode: Loading URL:`, rendererUrl);
                    return win.loadURL(rendererUrl).catch((error) => console.error('Failed to load renderer URL:', error));
                })
                .catch((error) => {
                    console.error('[Tor] Failed to prepare private window session:', error);
                });
        } else {
            // Show normal windows once the visual DOM is actually ready
            win.once('ready-to-show', () => {
                win.show();
                win.focus();
            });

            console.log(`${app.isPackaged ? 'Production' : 'Development'} mode: Loading URL:`, rendererUrl);
            win.loadURL(rendererUrl).catch(e => console.error('Failed to load renderer URL:', e));
        }



        if (isPrivate) {
            win.on('closed', async () => {
                activePrivateWindowCount = Math.max(0, activePrivateWindowCount - 1);

                if (activePrivateWindowCount === 0) {
                    try {
                        await clearPartitionData('persist:private');
                    } catch (error) {
                        console.error('[Privacy] Failed to clear private window session:', error);
                    }

                    try {
                        await stopManagedTorProcess();
                    } catch (error) {
                        console.error('[Tor] Failed to stop managed Tor after closing private window:', error);
                    }
                }
            });

            win.webContents.on('did-finish-load', () => {

                win.setTitle('Baky Search (Baky Cloud mode)');

            });

        }



        return win;

    }





    app.whenReady().then(async () => {
        app.setAppUserModelId('com.baky.searchbrowser');
        adBlockStatsFilePath = path.join(app.getPath('userData'), 'adblock-stats.json');
        loadAdBlockStats();
        registerWindowsBrowser();

        try {
            await Promise.all([
                configureDirectSession(session.defaultSession),
                configureDirectSession(session.fromPartition('persist:main'))
            ]);
        } catch (error) {
            console.error('[Proxy] Failed to initialize direct sessions:', error);
        }

        [
            session.defaultSession,
            session.fromPartition('persist:main'),
            session.fromPartition('persist:private')
        ].forEach((sess) => {
            attachPermissionHandlers(sess);
            attachFingerprintHeaderHandlers(sess);
        });

        const mainWindow = await createWindow();
        deliverLaunchUrl(mainWindow);

        app.on('activate', () => {

            if (BrowserWindow.getAllWindows().length === 0) {

                void createWindow();

            }

        });



        // Intercept all new windows (popups, _blank) from <webview> tags

        app.on('web-contents-created', (event, contents) => {
            attachContextMenuHandlers(contents);
        });

        // Main Menu Actions

        ipcMain.on('open-new-window', () => {

            void createWindow(false);

        });



        ipcMain.on('open-private-window', () => {

            void createWindow(true);

        });

        const clearPrivatePartition = async (partitionName) => {
            if (!partitionName) {
                return false;
            }

            try {
                await clearPartitionData(partitionName);
                await maybeStopManagedTorIfIdle();
                return true;
            } catch (error) {
                console.error('[Privacy] Failed to clear private partition:', error);
                return false;
            }
        };

        ipcMain.on('clear-private-partition', async (_event, partitionName) => {
            await clearPrivatePartition(partitionName);
        });

        ipcMain.handle('clear-private-partition', async (_event, partitionName) => clearPrivatePartition(partitionName));

        ipcMain.handle('prepare-session-partition', async (_event, partitionName) => {
            if (!partitionName) {
                return false;
            }

            try {
                const sess = await ensurePrivateSessionReady(partitionName, { showWarning: true });
                return !!sess;
            } catch (error) {
                console.error('[Tor] Failed to prepare private partition via invoke:', error);
                return false;
            }
        });

        ipcMain.on('set-session-security-level', (_event, payload) => {
            const partitionName = payload?.partitionName;
            if (!partitionName) {
                return;
            }

            setPrivateSecurityLevel(partitionName, payload?.level);
        });

        ipcMain.on('set-browser-permissions', (_event, permissions) => {
            browserPermissionSettings = normalizePermissionSettings(permissions, { resetTransient: false });
        });



        ipcMain.handle('set-as-default-browser', () => setAsDefaultBrowser());
        ipcMain.handle('get-release-info', () => getReleaseInfo());
        ipcMain.handle('open-external-url', (_event, targetUrl) => openExternalUrl(targetUrl));

        ipcMain.on('minimize-window', (event) => {
            const win = BrowserWindow.fromWebContents(event.sender);
            if (win) win.minimize();
        });

        ipcMain.on('maximize-window', (event) => {
            const win = BrowserWindow.fromWebContents(event.sender);
            if (win) {
                if (win.isMaximized()) {
                    win.unmaximize();
                } else {
                    win.maximize();
                }
            }
        });

        ipcMain.on('close-window', (event) => {
            const win = BrowserWindow.fromWebContents(event.sender);
            if (win) win.close();
        });

        ipcMain.on('clear-data', async (_event, type) => {
            try {
                if (type === 'history') {
                    sendToAllWindows('clear-history-state');
                    return;
                }

                if (type === 'cookies') {
                    await clearManagedSessionData();
                }
            } catch (error) {
                console.error('[Privacy] Failed to clear data:', error);
            }
        });

        ipcMain.on('clear-browsing-data', async () => {
            try {
                sendToAllWindows('clear-history-state');
                await clearManagedSessionData();
            } catch (error) {
                console.error('[Privacy] Failed to clear browsing data:', error);
            }
        });

        ipcMain.handle('wipe-browser-data', async () => {
            try {
                sendToAllWindows('clear-history-state');
                await clearManagedSessionData();
                resetAdBlockStats();
                broadcastAdBlockStats();
                app.clearRecentDocuments();
                return { success: true };
            } catch (error) {
                console.error('[Privacy] Failed to wipe browser data:', error);
                throw error;
            }
        });

        ipcMain.on('set-performance-mode', (event, mode) => {
            console.log(`[Performance] Mode switched to: ${mode}`);
            const wins = BrowserWindow.getAllWindows();

            wins.forEach(win => {
                const wc = win.webContents;
                // Get all webviews inside this window as well by applying to the whole window
                let isThrottled = true;

                if (mode === 'eco') {
                    isThrottled = true;
                } else if (mode === 'turbo') {
                    isThrottled = false;
                } else {
                    isThrottled = true;
                }

                if (wc && !wc.isDestroyed()) {
                    wc.setBackgroundThrottling(isThrottled);
                }
            });
        });

        // Web Search IPC for AI

        ipcMain.handle('perform-google-search', async (event, query) => {

            try {

                const axios = require('axios');

                const cheerio = require('cheerio');



                console.log(`[AI] Searching for: ${query}`);

                const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=sk`;



                const { data } = await axios.get(searchUrl, {

                    headers: {

                        'User-Agent': CHROME_USER_AGENT

                    }

                });



                const $ = cheerio.load(data);

                let snippets = [];



                // Extract snippets from search results

                $('div.g').each((i, el) => {

                    if (i > 4) return; // Top 5 results

                    const title = $(el).find('h3').text();

                    const snippet = $(el).find('div.VwiC3b').text() || $(el).find('div[style*="-webkit-line-clamp"]').text();



                    if (title && snippet) {

                        snippets.push(`Zdroj: ${title}\nInfo: ${snippet}`);

                    }

                });



                const result = snippets.join('\n\n');

                console.log(`[AI] Found ${snippets.length} snippets`);

                return result || "Nepodarilo sa nájsť žiadne aktuálne informácie.";

            } catch (error) {

                console.error('[AI] Search failed:', error);

                return "Chyba pri vyhľadávaní informácií.";

            }

        });

        ipcMain.handle('get-adblock-stats', () => getAdBlockStatsPayload());

        ipcMain.handle('copy-image-from-path', async (_event, filePath) => {
            try {
                const normalizedFilePath = String(filePath || '').trim();
                if (!normalizedFilePath) {
                    return false;
                }

                const image = nativeImage.createFromPath(normalizedFilePath);
                if (image.isEmpty()) {
                    return false;
                }

                clipboard.writeImage(image);
                return true;
            } catch (error) {
                console.error('[Clipboard] Failed to copy image from path:', error);
                return false;
            }
        });



        // BAKY SHIELD: Safe Browsing Interceptor

        const safeBrowsing = require('./safeBrowsing.cjs');



        const attachSafeBrowsing = (sess) => {
            if (sess.__bakyRequestGuardAttached) {
                return;
            }

            sess.__bakyRequestGuardAttached = true;

            sess.webRequest.onBeforeRequest((details, callback) => {

                const { url, resourceType } = details;



                if (url.startsWith('http') && isLikelyAdRequest(url, resourceType)) {
                    const blockedHost = extractHostname(url);
                    const protectedPageHost = extractHostname(details.initiator) || extractHostname(details.referrer);
                    const estimatedBytesSaved = estimateBlockedBytesSaved(resourceType);
                    const estimatedTimeSavedMs = estimateBlockedTimeSavedMs(resourceType);

                    if (blockedHost) {
                        adBlockStats.blockedHosts.add(blockedHost);
                    }

                    if (protectedPageHost) {
                        adBlockStats.protectedPages.add(protectedPageHost);
                    }

                    adBlockStats.blockedCount += 1;
                    adBlockStats.estimatedBytesSaved += estimatedBytesSaved;
                    adBlockStats.estimatedTimeSavedMs += estimatedTimeSavedMs;
                    scheduleAdBlockStatsSave();
                    broadcastAdBlockStats();
                    console.log(`[AdBlock] BLOCKED ${resourceType} ${url}`);
                    return callback({ cancel: true });
                }

                const securityBlockReason = getSecurityBlockReason(getPrivateSecurityLevelForSession(sess), details);
                if (securityBlockReason) {
                    console.log(`[BrowserSecurity] BLOCKED ${resourceType} ${url} - ${securityBlockReason}`);
                    return callback({ cancel: true });
                }

                // Only check main_frame navigations (the page itself)

                if (isMainFrameRequest(resourceType) && url.startsWith('http')) {

                    const check = safeBrowsing.isUrlUnsafe(url);

                    if (check.unsafe) {

                        console.warn(`[SafeBrowsing] BLOCKED ${url} - Reason: ${check.reason}`);

                        // Redirect to internal warning page

                        // We use a custom protocol or handle it in renderer. 

                        // Since we can't easily redirect a webview via main process without preload, 

                        // we will send an IPC to the renderer to navigate to the error page.



                        const wins = BrowserWindow.getAllWindows();

                        if (wins.length > 0) {

                            wins[0].webContents.send('security-risk-detected', url);

                        }



                        return callback({ cancel: true });

                    }

                }

                callback({ cancel: false });

            });

        };



        // Attach to default and private sessions

        [
            session.defaultSession,
            session.fromPartition('persist:main'),
            session.fromPartition('persist:private')
        ].forEach(attachSafeBrowsing);

        ensurePrivateSessionReady = async (partitionName, options = {}) => {
            registerManagedPartition(partitionName);

            let torPort = null;

            try {
                torPort = await ensureTorProxyPort();
            } catch (error) {
                console.error('[Tor] Failed to start managed Tor:', error);

                if (options.showWarning) {
                    showTorWarningOnce(error?.message || 'Failed to start tor.exe.');
                }

                return null;
            }

            if (!torPort) {
                if (options.showWarning) {
                    showTorWarningOnce('No Tor proxy port is reachable.');
                }
                return null;
            }

            const sess = session.fromPartition(partitionName);
            attachSafeBrowsing(sess);
            await configureTorSession(sess, torPort);

            return sess;
        };

        ipcMain.on('register-session-partition', async (_event, partitionName) => {
            if (!partitionName) {
                return;
            }

            try {
                await ensurePrivateSessionReady(partitionName);
            } catch (error) {
                console.error('[Tor] Failed to prepare private partition:', error);
            }
        });



        // BAKY SHIELD: Download Scanner

        const downloadScanner = require('./downloadScanner.cjs');



        session.defaultSession.on('will-download', (event, item, webContents) => {

            const fileName = item.getFilename();

            const url = item.getURL();



            console.log(`[Download] Starting: ${fileName} from ${url}`);



            // Pre-scan check (by filename/url before download finishes)

            const scanResult = downloadScanner.scanDownload(item);



            if (!scanResult.safe) {

                console.warn(`[DownloadScanner] BLOCKED ${fileName} - ${scanResult.reason}`);



                // Cancel immediately

                item.cancel();



                // Notify user

                const wins = BrowserWindow.getAllWindows();

                if (wins.length > 0) {

                    // Using same channel or new one? Let's use dialog or IPC.

                    // Simple electron dialog is easiest for main process blocking

                    const { dialog } = require('electron');

                    dialog.showErrorBox(

                        'Baky Shield: Hrozba zablokovaná',

                        `Súbor "${fileName}" bol identifikovaný ako vírus a jeho sťahovanie bolo zrušené.\n\nDôvod: ${scanResult.reason}`

                    );

                }

            } else {

                // If safe, verify on done (optional, e.g. consistent scanning)

                item.on('done', (event, state) => {

                    if (state === 'completed') {

                        console.log(`[Download] Finished: ${fileName}`);

                    } else if (state === 'interrupted') {

                        console.log(`[Download] Interrupted: ${fileName}`);

                    }

                });

            }

        });

    });



    app.on('window-all-closed', () => {

        if (process.platform !== 'darwin') {

            app.quit();

        }

    });

}



