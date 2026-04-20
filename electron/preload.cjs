const { contextBridge, ipcRenderer } = require('electron');

const SEND_CHANNELS = new Set([
    'open-new-window',
    'open-private-window',
    'clear-private-partition',
    'set-session-security-level',
    'set-browser-permissions',
    'set-performance-mode',
    'register-session-partition',
    'clear-data',
    'clear-browsing-data',
    'close-window',
    'minimize-window',
    'maximize-window'
]);

const INVOKE_CHANNELS = new Set([
    'prepare-session-partition',
    'clear-private-partition',
    'wipe-browser-data',
    'set-as-default-browser',
    'get-release-info',
    'open-external-url',
    'perform-google-search',
    'get-adblock-stats',
    'copy-image-from-path'
]);

const SUBSCRIBE_CHANNELS = new Set([
    'open-new-tab',
    'download-progress',
    'webview-crashed',
    'security-risk-detected',
    'adblock-stats-updated'
]);

const isAllowedChannel = (allowedChannels, channel) => allowedChannels.has(String(channel || ''));
const listenerMap = new Map();

const getListenerBucket = (channel) => {
    const key = String(channel || '');
    if (!listenerMap.has(key)) {
        listenerMap.set(key, new WeakMap());
    }

    return listenerMap.get(key);
};

contextBridge.exposeInMainWorld('baky', {
    isDesktop: true,
    send(channel, ...args) {
        if (!isAllowedChannel(SEND_CHANNELS, channel)) {
            throw new Error(`Blocked IPC send channel: ${channel}`);
        }

        ipcRenderer.send(channel, ...args);
    },
    invoke(channel, ...args) {
        if (!isAllowedChannel(INVOKE_CHANNELS, channel)) {
            return Promise.reject(new Error(`Blocked IPC invoke channel: ${channel}`));
        }

        return ipcRenderer.invoke(channel, ...args);
    },
    on(channel, listener) {
        if (!isAllowedChannel(SUBSCRIBE_CHANNELS, channel) || typeof listener !== 'function') {
            return () => {};
        }

        const channelListeners = getListenerBucket(channel);
        const wrappedListener = (_event, ...args) => listener(...args);
        channelListeners.set(listener, wrappedListener);
        ipcRenderer.on(channel, wrappedListener);

        return () => {
            ipcRenderer.removeListener(channel, wrappedListener);
            channelListeners.delete(listener);
        };
    },
    removeListener(channel, listener) {
        if (!isAllowedChannel(SUBSCRIBE_CHANNELS, channel) || typeof listener !== 'function') {
            return;
        }

        const channelListeners = getListenerBucket(channel);
        const wrappedListener = channelListeners.get(listener);
        if (!wrappedListener) {
            return;
        }

        ipcRenderer.removeListener(channel, wrappedListener);
        channelListeners.delete(listener);
    }
});
