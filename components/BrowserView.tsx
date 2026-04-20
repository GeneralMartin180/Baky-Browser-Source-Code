import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef, useMemo } from 'react';
import { Tab, SearchEngine, BrowserTheme, User, Bookmark, SecurityLevel, PermissionSettings } from '../types';
import HomeView from './HomeView';
import UnsafeView from './UnsafeView';
import { SEARCH_ENGINES, CHROME_USER_AGENT, BAKY_CLOUD_LOGO } from '../constants';
import { getDesktopBridge, isDesktopRuntime } from '../electronBridge';

const AD_BLOCK_CSS = `
iframe[src*="doubleclick.net"],
iframe[src*="stats.g.doubleclick.net"],
iframe[src*="googlesyndication.com"],
iframe[src*="googleadservices.com"],
iframe[src*="googletagservices.com"],
iframe[src*="googletagmanager.com"],
iframe[src*="adnxs.com"],
iframe[src*="taboola.com"],
iframe[src*="outbrain.com"],
iframe[id*="google_ads"],
.adsbygoogle,
[id^="google_ads"],
[id^="div-gpt-ad"],
[data-ad-client],
[data-ad-slot],
[data-adtest],
[data-google-query-id],
#tads,
#tadsb,
.commercial-unit-desktop-top,
.commercial-unit-desktop-rhs,
.b_ad,
.sb_add,
.results--ads,
[data-text-ad],
a[href*="googleadservices.com/pagead/aclk"],
a[href*="ad.doubleclick.net"],
a[href*="taboola.com"],
a[href*="outbrain.com"] {
  display: none !important;
  visibility: hidden !important;
  max-height: 0 !important;
  overflow: hidden !important;
  pointer-events: none !important;
}
`;

const AD_BLOCK_SCRIPT = String.raw`(() => {
  if (window.__bakyAdBlockInstalled) return;
  window.__bakyAdBlockInstalled = true;

  const selectors = [
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="stats.g.doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="googleadservices.com"]',
    'iframe[src*="googletagservices.com"]',
    'iframe[src*="googletagmanager.com"]',
    'iframe[src*="adnxs.com"]',
    'iframe[src*="taboola.com"]',
    'iframe[src*="outbrain.com"]',
    'iframe[id*="google_ads"]',
    '.adsbygoogle',
    '[id^="google_ads"]',
    '[id^="div-gpt-ad"]',
    '[data-ad-client]',
    '[data-ad-slot]',
    '[data-adtest]',
    '[data-google-query-id]',
    '#tads',
    '#tadsb',
    '.commercial-unit-desktop-top',
    '.commercial-unit-desktop-rhs',
    '.b_ad',
    '.sb_add',
    '.results--ads',
    '[data-text-ad]'
  ];

  const adLinkParts = [
    'googleadservices.com/pagead/aclk',
    'ad.doubleclick.net',
    'stats.g.doubleclick.net',
    'googletagservices.com',
    'googletagmanager.com',
    'google-analytics.com/g/collect',
    'google-analytics.com/j/collect',
    'google-analytics.com/collect',
    'googlesyndication.com',
    'doubleclick.net',
    'taboola.com',
    'outbrain.com',
    'adnxs.com'
  ];

  const selectorQuery = selectors.join(', ');
  const pendingRoots = new Set();
  let flushScheduled = false;

  const hideNode = (node) => {
    if (!node || node === document.body || node === document.documentElement) return;
    if (typeof node.remove === 'function') {
      node.remove();
      return;
    }
    node.style.setProperty('display', 'none', 'important');
  };

  const looksLikeAdUrl = (value) => {
    const source = String(value || '');
    return adLinkParts.some((part) => source.includes(part));
  };

  const processAnchor = (link) => {
    const href = link.getAttribute('href') || '';
    if (!looksLikeAdUrl(href)) return;

    const container = link.closest('#tads, #tadsb, .commercial-unit-desktop-top, .commercial-unit-desktop-rhs, .b_ad, .sb_add, .results--ads, [data-text-ad], li, article, section, div');
    hideNode(container || link);
  };

  const processFrame = (frame) => {
    const src = frame.getAttribute('src') || '';
    if (looksLikeAdUrl(src)) {
      hideNode(frame);
    }
  };

  const processElement = (element) => {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return;

    if (selectorQuery && typeof element.matches === 'function' && element.matches(selectorQuery)) {
      hideNode(element);
      return;
    }

    if (element.tagName === 'A') {
      processAnchor(element);
    } else if (element.tagName === 'IFRAME') {
      processFrame(element);
    }

    if (selectorQuery && typeof element.querySelectorAll === 'function') {
      element.querySelectorAll(selectorQuery).forEach((matched) => hideNode(matched));
      element.querySelectorAll('a[href]').forEach((link) => processAnchor(link));
      element.querySelectorAll('iframe[src]').forEach((frame) => processFrame(frame));
    }
  };

  const flushPendingRoots = () => {
    flushScheduled = false;
    pendingRoots.forEach((root) => processElement(root));
    pendingRoots.clear();
  };

  const scheduleFlush = () => {
    if (flushScheduled) return;
    flushScheduled = true;

    const run = () => flushPendingRoots();
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 250 });
      return;
    }

    window.setTimeout(run, 80);
  };

  processElement(document.documentElement);

  new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node && node.nodeType === Node.ELEMENT_NODE) {
          pendingRoots.add(node);
        }
      });
    });

    if (pendingRoots.size > 0) {
      scheduleFlush();
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();`;

const SAFER_SECURITY_CSS = `
math,
mjx-container,
.MathJax,
[class*="MathJax"],
[class*="katex"] {
  display: none !important;
}

html,
body,
body * {
  font-variant-ligatures: none !important;
}
`;

const SAFEST_SECURITY_CSS = `
math,
mjx-container,
.MathJax,
[class*="MathJax"],
[class*="katex"],
img,
picture,
source,
svg,
canvas {
  display: none !important;
}

html,
body,
body * {
  font-family: system-ui, sans-serif !important;
  font-variant-ligatures: none !important;
}
`;

const DOM_ADBLOCK_BYPASS_HOST_PATTERNS = [
  /(^|\.)youtube\.com$/i,
  /(^|\.)googlevideo\.com$/i,
  /(^|\.)ytimg\.com$/i,
  /(^|\.)gemini\.google\.com$/i,
  /(^|\.)chatgpt\.com$/i,
  /(^|\.)claude\.ai$/i,
  /(^|\.)perplexity\.ai$/i,
  /(^|\.)copilot\.microsoft\.com$/i,
  /(^|\.)deepseek\.com$/i,
  /(^|\.)qwenlm\.ai$/i
];

const looksLikeOnionUrl = (value: string) => {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  const withoutScheme = normalized.replace(/^[a-z]+:\/\//, '');
  const hostCandidate = withoutScheme.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  return hostCandidate.endsWith('.onion');
};

const isLocalHttpUrl = (value: string) => /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(value.trim());

const shouldWarnForInsecureHttpUrl = (value: string) => {
  const normalized = value.trim().toLowerCase();
  if (!normalized.startsWith('http://')) {
    return false;
  }

  if (isLocalHttpUrl(normalized) || looksLikeOnionUrl(normalized)) {
    return false;
  }

  return true;
};

const isSecureTransportUrl = (value: string) => {
  const normalized = value.trim().toLowerCase();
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
    || looksLikeOnionUrl(normalized);
};

const getPrivateLoadErrorMessage = (url: string, errorDescription = '') => {
  if (looksLikeOnionUrl(url) || /invalid url|name not resolved|address unreachable|connection failed|socks/i.test(errorDescription.toLowerCase())) {
    return 'Nesprávna onion adresa alebo zlá URL. Skús inú.';
  }

  return 'Táto stránka sa nedá načítať. Skús inú adresu.';
};

const shouldBypassDomAdblock = (value: string) => {
  try {
    const host = new URL(value).hostname;
    return DOM_ADBLOCK_BYPASS_HOST_PATTERNS.some((pattern) => pattern.test(host));
  } catch (_error) {
    return false;
  }
};

const isAbortedLoadError = (error: unknown) => {
  const message = typeof error === 'string'
    ? error
    : error instanceof Error
      ? error.message
      : '';

  return /ERR_ABORTED/i.test(message) || /\(-3\)/.test(message);
};

const safeLoadWebviewUrl = (
  webview: any,
  url: string,
  onUnexpectedError?: (error: unknown) => void
) => {
  try {
    const result = webview.loadURL(url);
    if (result && typeof result.then === 'function') {
      void result.catch((error: unknown) => {
        if (isAbortedLoadError(error)) {
          return;
        }

        console.error('Failed to load URL:', error);
        onUnexpectedError?.(error);
      });
    }
  } catch (error) {
    if (isAbortedLoadError(error)) {
      return;
    }

    console.error('Failed to load URL:', error);
    onUnexpectedError?.(error);
  }
};

const UNIFORM_FINGERPRINT_PROFILE = Object.freeze({
  language: 'en-US',
  languages: ['en-US', 'en'],
  platform: 'Win32',
  vendor: 'Google Inc.',
  hardwareConcurrency: 8,
  deviceMemory: 8,
  maxTouchPoints: 0,
  colorDepth: 24,
  pixelDepth: 24,
  audioSampleRate: 48000,
  timeZone: 'UTC',
  webglVendor: 'Google Inc. (Baky Standardized)',
  webglRenderer: 'ANGLE (Baky Standardized)'
});

const buildSecurityScript = (securityLevel: SecurityLevel, disableWebGl: boolean, clickToPlayMedia: boolean) => {
  const enableFingerprintHardening = securityLevel !== 'standard';
  const useStrictFingerprintHardening = securityLevel === 'safest';

  return String.raw`(() => {
    if (window.__bakySecurityProfileInstalled) return;
    window.__bakySecurityProfileInstalled = true;

    const disableWebGl = ${disableWebGl ? 'true' : 'false'};
    const clickToPlayMedia = ${clickToPlayMedia ? 'true' : 'false'};
    const enableFingerprintHardening = ${enableFingerprintHardening ? 'true' : 'false'};
    const useStrictFingerprintHardening = ${useStrictFingerprintHardening ? 'true' : 'false'};
    const fingerprint = ${JSON.stringify(UNIFORM_FINGERPRINT_PROFILE)};

    const defineGetter = (target, key, value) => {
      try {
        Object.defineProperty(target, key, {
          configurable: true,
          get: () => value
        });
      } catch (_error) {}
    };

    if (window.Navigator && window.Navigator.prototype) {
      defineGetter(window.Navigator.prototype, 'language', fingerprint.language);
      defineGetter(window.Navigator.prototype, 'languages', fingerprint.languages.slice());
      defineGetter(window.Navigator.prototype, 'platform', fingerprint.platform);
      defineGetter(window.Navigator.prototype, 'vendor', fingerprint.vendor);
      defineGetter(window.Navigator.prototype, 'hardwareConcurrency', fingerprint.hardwareConcurrency);
      defineGetter(window.Navigator.prototype, 'deviceMemory', fingerprint.deviceMemory);
      defineGetter(window.Navigator.prototype, 'maxTouchPoints', fingerprint.maxTouchPoints);
      defineGetter(window.Navigator.prototype, 'doNotTrack', '1');
      defineGetter(window.Navigator.prototype, 'webdriver', false);

      try {
        Object.defineProperty(window.Navigator.prototype, 'userAgentData', {
          configurable: true,
          get: () => undefined
        });
      } catch (_error) {}
    }

    if (window.Screen && window.Screen.prototype) {
      defineGetter(window.Screen.prototype, 'colorDepth', fingerprint.colorDepth);
      defineGetter(window.Screen.prototype, 'pixelDepth', fingerprint.pixelDepth);
    }

    if (enableFingerprintHardening && window.Intl && window.Intl.DateTimeFormat && window.Intl.DateTimeFormat.prototype) {
      const originalResolvedOptions = window.Intl.DateTimeFormat.prototype.resolvedOptions;
      if (typeof originalResolvedOptions === 'function') {
        window.Intl.DateTimeFormat.prototype.resolvedOptions = function(...args) {
          const resolvedOptions = originalResolvedOptions.apply(this, args);
          return {
            ...resolvedOptions,
            locale: fingerprint.language,
            timeZone: fingerprint.timeZone
          };
        };
      }

      if (typeof Date.prototype.getTimezoneOffset === 'function') {
        Date.prototype.getTimezoneOffset = function() {
          return 0;
        };
      }
    }

    if (enableFingerprintHardening && navigator.mediaDevices && typeof navigator.mediaDevices.enumerateDevices === 'function') {
      try {
        navigator.mediaDevices.enumerateDevices = async () => [];
      } catch (_error) {}
    }

    if (enableFingerprintHardening && window.speechSynthesis && typeof window.speechSynthesis.getVoices === 'function') {
      try {
        window.speechSynthesis.getVoices = () => [];
      } catch (_error) {}
    }

    if (enableFingerprintHardening && window.BaseAudioContext && window.BaseAudioContext.prototype) {
      defineGetter(window.BaseAudioContext.prototype, 'sampleRate', fingerprint.audioSampleRate);
    }

    const patchWebGlContext = (context) => {
      if (!context || context.__bakyFingerprintPatched) {
        return context;
      }

      context.__bakyFingerprintPatched = true;

      if (typeof context.getExtension === 'function') {
        const originalGetExtension = context.getExtension.bind(context);
        context.getExtension = function(name) {
          if (String(name || '').toUpperCase() === 'WEBGL_DEBUG_RENDERER_INFO') {
            return null;
          }
          return originalGetExtension(name);
        };
      }

      if (typeof context.getParameter === 'function') {
        const originalGetParameter = context.getParameter.bind(context);
        context.getParameter = function(parameter) {
          if (parameter === 37445) {
            return fingerprint.webglVendor;
          }

          if (parameter === 37446) {
            return fingerprint.webglRenderer;
          }

          return originalGetParameter(parameter);
        };
      }

      return context;
    };

    if (window.HTMLCanvasElement && window.HTMLCanvasElement.prototype) {
      const originalGetContext = window.HTMLCanvasElement.prototype.getContext;
      if (typeof originalGetContext === 'function') {
        window.HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          const normalizedType = String(type || '').toLowerCase();
          if (normalizedType === 'webgl' || normalizedType === 'webgl2' || normalizedType === 'experimental-webgl') {
            if (disableWebGl) {
              return null;
            }
          }

          const context = originalGetContext.call(this, type, ...args);
          if (normalizedType === 'webgl' || normalizedType === 'webgl2' || normalizedType === 'experimental-webgl') {
            return patchWebGlContext(context);
          }

          return context;
        };
      }
    }

    if (useStrictFingerprintHardening && window.HTMLCanvasElement && window.HTMLCanvasElement.prototype) {
      if (typeof window.HTMLCanvasElement.prototype.toDataURL === 'function') {
        try {
          window.HTMLCanvasElement.prototype.toDataURL = function() {
            return 'data:,';
          };
        } catch (_error) {}
      }

      if (typeof window.HTMLCanvasElement.prototype.toBlob === 'function') {
        try {
          window.HTMLCanvasElement.prototype.toBlob = function(callback) {
            if (typeof callback === 'function') {
              callback(new Blob());
            }
          };
        } catch (_error) {}
      }
    }

    if (useStrictFingerprintHardening && window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype) {
      if (typeof window.CanvasRenderingContext2D.prototype.getImageData === 'function') {
        const originalGetImageData = window.CanvasRenderingContext2D.prototype.getImageData;
        window.CanvasRenderingContext2D.prototype.getImageData = function(x, y, width, height) {
          try {
            const safeWidth = Math.max(1, Math.floor(Number(width) || 1));
            const safeHeight = Math.max(1, Math.floor(Number(height) || 1));
            return new ImageData(safeWidth, safeHeight);
          } catch (_error) {
            return originalGetImageData.call(this, x, y, width, height);
          }
        };
      }
    }

    if (clickToPlayMedia) {
      const prepareMedia = () => {
        document.querySelectorAll('audio, video').forEach((element) => {
          try {
            element.pause();
            element.autoplay = false;
            element.removeAttribute('autoplay');
            element.setAttribute('controls', 'controls');
            element.preload = 'none';
          } catch (_error) {}
        });
      };

      prepareMedia();
      new MutationObserver(prepareMedia).observe(document.documentElement, { childList: true, subtree: true });
    }
  })();`;
};

const getSecurityProfile = (tab: Tab, securityLevel: SecurityLevel, permissions: PermissionSettings) => {
  const clickToPlayMedia = permissions.blockAutoplay || securityLevel !== 'standard';

  if (securityLevel === 'standard') {
    return {
      id: `${tab.isPrivate ? 'private' : 'normal'}-standard-${clickToPlayMedia ? 'autoplay-off' : 'autoplay-on'}`,
      label: 'Štandard',
      webPreferences: 'contextIsolation=yes,javascript=yes,webgl=yes,images=yes',
      extraCss: '',
      extraScript: buildSecurityScript(securityLevel, false, clickToPlayMedia)
    };
  }

  const isSecureTransport = isSecureTransportUrl(tab.url);
  const disableJavaScript = securityLevel === 'safest' || (securityLevel === 'safer' && !isSecureTransport);
  const disableImages = securityLevel === 'safest';
  const disableWebGl = true;

  return {
    id: `${tab.isPrivate ? 'private' : 'normal'}-${securityLevel}-${disableJavaScript ? 'js-off' : 'js-on'}-${disableImages ? 'img-off' : 'img-on'}-${clickToPlayMedia ? 'autoplay-off' : 'autoplay-on'}`,
    label: securityLevel === 'safer' ? 'Bezpečnejší' : 'Najbezpečnejší',
    webPreferences: [
      'contextIsolation=yes',
      `javascript=${disableJavaScript ? 'no' : 'yes'}`,
      `webgl=${disableWebGl ? 'no' : 'yes'}`,
      `images=${disableImages ? 'no' : 'yes'}`
    ].join(','),
    extraCss: securityLevel === 'safer' ? SAFER_SECURITY_CSS : SAFEST_SECURITY_CSS,
    extraScript: buildSecurityScript(securityLevel, disableWebGl, clickToPlayMedia)
  };
};

interface BrowserViewProps {
  tab: Tab;
  isPrivateReady: boolean;
  updateTab: (updates: Partial<Tab>) => void;
  onNavigate: (url: string) => void;
  searchEngine: SearchEngine;
  securityLevel: SecurityLevel;
  permissions: PermissionSettings;
  theme: BrowserTheme;
  updateTheme: (updates: Partial<BrowserTheme>) => void;
  currentUser: User | null;
  onLogin: (user: User) => void;
  onLogout: () => void;
  onUpdateProfile: (updates: Partial<User>) => void;
  bookmarks: Bookmark[];
  onAddBookmark: (title: string, url: string) => void;
  onRemoveBookmark: (id: string) => void;
  onNewTab: (url: string, options?: { isPrivate?: boolean; useBakyCloud?: boolean }) => void;
}

export interface BrowserViewRef {
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  print: () => void;
  setZoom: (factor: number) => void;
}

const BrowserViewBase = forwardRef<BrowserViewRef, BrowserViewProps>((props, ref) => {
  const {
    tab,
    isPrivateReady,
    updateTab,
    onNavigate,
    searchEngine,
    securityLevel,
    permissions,
    theme,
    updateTheme,
    currentUser,
    onLogin,
    onLogout,
    onUpdateProfile,
    bookmarks,
    onAddBookmark,
    onRemoveBookmark,
    onNewTab
  } = props;

  const [hasError, setHasError] = useState(false);
  const [privateLoadError, setPrivateLoadError] = useState<{ message: string; url: string } | null>(null);
  const webviewRef = useRef<any>(null);
  const webviewDomReadyRef = useRef(false);
  const lastWebviewUrlRef = useRef(tab.url);
  const approvedInsecureHttpUrlRef = useRef<string | null>(null);
  const [initialWebviewSrc] = useState(() => (tab.url.startsWith('baky://') ? 'about:blank' : tab.url));
  const securityProfile = useMemo(() => getSecurityProfile(tab, securityLevel, permissions), [permissions, securityLevel, tab]);

  const isInternal = tab.url.startsWith('baky://');
  const isElectron = isDesktopRuntime();

  useImperativeHandle(ref, () => ({
    goBack: () => {
      if (webviewRef.current && webviewRef.current.canGoBack()) {
        webviewRef.current.goBack();
      }
    },
    goForward: () => {
      if (webviewRef.current && webviewRef.current.canGoForward()) {
        webviewRef.current.goForward();
      }
    },
    reload: () => {
      if (webviewRef.current) {
        webviewRef.current.reload();
      }
    },
    print: () => {
      if (webviewRef.current) {
        webviewRef.current.print();
      }
    },
    setZoom: (factor: number) => {
      if (webviewRef.current) {
        webviewRef.current.setZoomFactor(factor);
      }
    }
  }));

  useEffect(() => {
    const webview = webviewRef.current;
    if (!isElectron || !webview) {
      return;
    }

    const handleDidNavigate = (event: any) => {
      if (event.url === 'about:blank') {
        return;
      }

      if (shouldWarnForInsecureHttpUrl(event.url)) {
        if (approvedInsecureHttpUrlRef.current === event.url) {
          approvedInsecureHttpUrlRef.current = null;
        } else {
          updateTab({
            url: `baky://unsafe?kind=http&url=${encodeURIComponent(event.url)}`,
            title: 'Upozornenie',
            isLoading: false
          });
          return;
        }
      }

      lastWebviewUrlRef.current = event.url;
      setPrivateLoadError(null);
      setHasError(false);

      let title = webview.getTitle();
      if (!title || title === 'about:blank' || title === event.url) {
        title = 'Nová karta';
      }

      updateTab({
        url: event.url,
        title,
        isLoading: false
      });
    };

    const handleDidStartLoading = () => {
      setPrivateLoadError(null);
      setHasError(false);
      updateTab({ isLoading: true });
    };

    const handleDidStopLoading = () => {
      let title = webview.getTitle();
      if (!title || title === 'about:blank') {
        title = 'Nová karta';
      }

      updateTab({
        isLoading: false,
        title
      });
    };

    const handleDidFailLoad = (event: any) => {
      if (event.errorCode === -3 || event.isMainFrame === false) {
        return;
      }

      const failedUrl = event.validatedURL || event.url || tab.url;
      const message = getPrivateLoadErrorMessage(failedUrl, event.errorDescription || '');

      updateTab({ isLoading: false });

      if (tab.isPrivate) {
        setPrivateLoadError({ message, url: failedUrl });
        return;
      }

      setHasError(true);
    };

    const handleNewWindow = (event: any) => {
      event.preventDefault();
      onNewTab(event.url, { isPrivate: tab.isPrivate, useBakyCloud: !!tab.privatePartition });
    };

    const handleDomReady = () => {
      try {
        webviewDomReadyRef.current = true;
        const currentUrl = typeof webview.getURL === 'function' ? webview.getURL() : tab.url;
        if (!isInternal && tab.url !== 'about:blank' && (currentUrl === 'about:blank' || currentUrl.startsWith('baky://'))) {
          lastWebviewUrlRef.current = tab.url;
          safeLoadWebviewUrl(webview, tab.url, () => {
            updateTab({ isLoading: false });
            setHasError(true);
          });
          return;
        }

        const skipDomAdblock = shouldBypassDomAdblock(currentUrl);
        let title = webview.getTitle();
        if (!title || title === 'about:blank') {
          title = 'Nová karta';
        }

        updateTab({ title, isLoading: false });
        void webview.insertCSS(
          [skipDomAdblock ? '' : AD_BLOCK_CSS, securityProfile.extraCss].filter(Boolean).join('\n')
        ).catch(() => {});
        void webview.executeJavaScript(
          [skipDomAdblock ? '' : AD_BLOCK_SCRIPT, securityProfile.extraScript].filter(Boolean).join('\n')
        ).catch(() => {});
      } catch (_error) {}
    };

    const handleFaviconUpdated = (event: any) => {
      if (event.favicons && event.favicons.length > 0) {
        updateTab({ favicon: event.favicons[0] });
      }
    };

    webview.addEventListener('did-navigate', handleDidNavigate);
    webview.addEventListener('did-navigate-in-page', handleDidNavigate);
    webview.addEventListener('did-start-loading', handleDidStartLoading);
    webview.addEventListener('did-stop-loading', handleDidStopLoading);
    webview.addEventListener('did-fail-load', handleDidFailLoad);
    webview.addEventListener('new-window', handleNewWindow);
    webview.addEventListener('dom-ready', handleDomReady);
    webview.addEventListener('page-favicon-updated', handleFaviconUpdated);

    const ipcRenderer = getDesktopBridge();
    if (!ipcRenderer) {
      return () => {
        webviewDomReadyRef.current = false;
        webview.removeEventListener('did-navigate', handleDidNavigate);
        webview.removeEventListener('did-navigate-in-page', handleDidNavigate);
        webview.removeEventListener('did-start-loading', handleDidStartLoading);
        webview.removeEventListener('did-stop-loading', handleDidStopLoading);
        webview.removeEventListener('did-fail-load', handleDidFailLoad);
        webview.removeEventListener('new-window', handleNewWindow);
        webview.removeEventListener('dom-ready', handleDomReady);
        webview.removeEventListener('page-favicon-updated', handleFaviconUpdated);
      };
    }

    const crashHandler = (crashedContentsId?: number) => {
      if (webview) {
        if (typeof crashedContentsId === 'number' && typeof webview.getWebContentsId === 'function') {
          try {
            if (!webviewDomReadyRef.current || webview.getWebContentsId() !== crashedContentsId) {
              return;
            }
          } catch (_error) {
            return;
          }
        }

        updateTab({ isLoading: false });

        if (tab.isPrivate) {
          setPrivateLoadError({
            message: 'Stránka sa neočakávane zavrela. Skús inú adresu alebo obnov stránku.',
            url: tab.url
          });
          return;
        }

        setHasError(true);
      }
    };

    const securityHandler = (unsafeUrl: string) => {
      onNavigate(`baky://unsafe?kind=risk&url=${encodeURIComponent(unsafeUrl)}`);
    };

    ipcRenderer.on('webview-crashed', crashHandler);
    ipcRenderer.on('security-risk-detected', securityHandler);

    return () => {
      webviewDomReadyRef.current = false;
      webview.removeEventListener('did-navigate', handleDidNavigate);
      webview.removeEventListener('did-navigate-in-page', handleDidNavigate);
      webview.removeEventListener('did-start-loading', handleDidStartLoading);
      webview.removeEventListener('did-stop-loading', handleDidStopLoading);
      webview.removeEventListener('did-fail-load', handleDidFailLoad);
      webview.removeEventListener('new-window', handleNewWindow);
      webview.removeEventListener('dom-ready', handleDomReady);
      webview.removeEventListener('page-favicon-updated', handleFaviconUpdated);
      ipcRenderer.removeListener('webview-crashed', crashHandler);
      ipcRenderer.removeListener('security-risk-detected', securityHandler);
    };
  }, [isElectron, isInternal, onNavigate, onNewTab, securityProfile.extraCss, securityProfile.extraScript, tab.isPrivate, tab.url, updateTab]);

  useEffect(() => {
    setPrivateLoadError(null);
    setHasError(false);
  }, [securityProfile.id, tab.url]);

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview || isInternal || !webviewDomReadyRef.current) {
      return;
    }

    if (tab.url === lastWebviewUrlRef.current || tab.url === 'about:blank') {
      return;
    }

    try {
      safeLoadWebviewUrl(webview, tab.url, () => {
        updateTab({ isLoading: false });
        setHasError(true);
      });
      lastWebviewUrlRef.current = tab.url;
    } catch (_error) {}
  }, [isInternal, tab.url]);

  if (tab.url.startsWith('baky://unsafe')) {
    const params = new URLSearchParams(tab.url.split('?')[1]);
    const blockedUrl = params.get('url') || 'Neznáma stránka';
    const warningKind = params.get('kind') === 'http' ? 'http' : 'risk';

    return (
      <UnsafeView
        variant={warningKind}
        url={blockedUrl}
        onGoBack={() => {
          onNavigate('baky://home');
        }}
        onProceed={() => {
          if (warningKind === 'http') {
            approvedInsecureHttpUrlRef.current = blockedUrl;
            setPrivateLoadError(null);
            setHasError(false);
            updateTab({
              url: blockedUrl,
              title: 'Načítava sa...',
              isLoading: true
            });
            return;
          }

          alert('Baky Shield: Z bezpečnostných dôvodov nie je možné pokračovať.');
        }}
      />
    );
  }

  return (
    <div className={`w-full h-full relative flex flex-col overflow-hidden ${tab.isPrivate ? 'bg-[#f4ebff]' : (theme.backgroundColor === '#f9f9fb' ? 'bg-white' : 'bg-[#202124]')}`}>
      <div className={`flex-1 flex flex-col overflow-hidden ${isInternal ? 'flex' : 'hidden'}`}>
        {(tab.url === 'baky://home' || tab.url === 'baky://ai') && (
          <HomeView
            onSearch={onNavigate}
            searchEngine={searchEngine}
            theme={theme}
            isPrivateMode={tab.isPrivate}
            onUpdateTheme={updateTheme}
            currentUser={currentUser}
            onLogin={onLogin}
            onLogout={onLogout}
            onUpdateProfile={onUpdateProfile}
            bookmarks={bookmarks}
            onAddBookmark={onAddBookmark}
            onRemoveBookmark={onRemoveBookmark}
          />
        )}
      </div>

      <div className={`flex-1 flex flex-col bg-white relative ${!isInternal ? 'flex' : 'hidden'}`}>
        {tab.isLoading && (
          <div className="absolute top-0 left-0 h-[3px] bg-blue-500 z-[100] w-full animate-pulse"></div>
        )}

        <div className={`px-4 py-1.5 border-b flex items-center justify-between text-[10px] select-none ${tab.isPrivate ? 'bg-[#efe3ff] border-[#dbc7ff] text-[#6f52a9]' : 'bg-[#171717] border-[#3c4043] text-gray-400'}`}>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-1.5 font-bold px-2 py-0.5 rounded ${tab.isPrivate ? 'text-[#7c3aed] bg-[#e8dbff]' : 'text-blue-400 bg-blue-400/10'}`}>
              {tab.isPrivate && (
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white shadow-sm ring-1 ring-[#d9c2ff]">
                  <img src={BAKY_CLOUD_LOGO} alt="" className="w-3.5 h-3.5 object-contain" />
                </span>
              )}
              <span>{tab.isPrivate ? `BAKY CLOUD ${securityProfile.label.toUpperCase()}` : `PREHLIADAČ ${securityProfile.label.toUpperCase()}`}</span>
            </div>
            <span className="truncate max-w-[300px] opacity-70">{tab.url}</span>
          </div>
        </div>

        <div className="flex-1 relative bg-white overflow-hidden">
          {!isElectron ? (
            <div className="flex items-center justify-center h-full text-black p-4 text-center">
              WebView je dostupný len v Electron verzii. Spusť desktopovú verziu aplikácie.
            </div>
          ) : isInternal ? null : (tab.isPrivate && !isInternal && !isPrivateReady) ? (
            <div className="flex h-full items-center justify-center bg-[#f6eeff] text-[#6f52a9] px-6 text-center">
              <div className="flex flex-col items-center gap-4 max-w-md">
                <div className="w-10 h-10 rounded-full border-4 border-[#d9c2ff] border-t-[#7c3aed] animate-spin" />
                <div className="space-y-1">
                  <div className="text-sm font-semibold">Pripájam sa na Baky Cloud...</div>
                  <div className="text-xs opacity-75">Web sa spustí až keď bude pripravená relácia Baky Cloud.</div>
                </div>
              </div>
            </div>
          ) : (tab.isPrivate && privateLoadError) ? (
            <div className="flex h-full items-center justify-center bg-[#f6eeff] text-[#4a2e72] px-6">
              <div className="max-w-lg w-full rounded-[24px] border border-[#dcc6ff] bg-white/90 shadow-[0_20px_60px_rgba(76,29,149,0.15)] backdrop-blur px-7 py-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#7c3aed] ring-1 ring-[#d9c2ff] shadow-sm">
                  <img src={BAKY_CLOUD_LOGO} alt="" className="w-6 h-6 object-contain" />
                </div>
                <div className="text-lg font-semibold">{privateLoadError.message}</div>
                <div className="mt-2 text-sm text-[#7b5ba6] break-all">{privateLoadError.url}</div>
                <div className="mt-4 text-xs text-[#9278b8]">Skús inú onion adresu alebo inú Baky Cloud URL v hornom riadku.</div>
              </div>
            </div>
          ) : (hasError && !tab.isPrivate) ? (
            <div className="flex h-full items-center justify-center bg-white text-[#202124] px-6">
              <div className="max-w-lg w-full rounded-[24px] border border-gray-200 bg-white shadow-[0_20px_60px_rgba(0,0,0,0.08)] px-7 py-8 text-center">
                <div className="text-lg font-semibold">Táto stránka sa nedá načítať.</div>
                <div className="mt-2 text-sm text-gray-500 break-all">{tab.url}</div>
                <button
                  onClick={() => webviewRef.current?.reload()}
                  className="mt-5 rounded-xl bg-[#202124] px-4 py-2 text-sm font-semibold text-white"
                >
                  Skúsiť znova
                </button>
              </div>
            </div>
          ) : (
            React.createElement('webview', {
              key: `${tab.id}:${tab.privatePartition || 'direct'}:${securityProfile.id}`,
              ref: (node: any) => {
                webviewRef.current = node;
                if (node) {
                  webviewDomReadyRef.current = false;
                }
              },
              src: initialWebviewSrc,
              partition: tab.privatePartition,
              className: 'w-full h-full border-none bg-white',
              allowpopups: 'true',
              useragent: SEARCH_ENGINES[searchEngine as keyof typeof SEARCH_ENGINES]?.userAgent || CHROME_USER_AGENT,
              webpreferences: securityProfile.webPreferences
            } as any)
          )}
        </div>
      </div>
    </div>
  );
});

const BrowserView = React.memo(BrowserViewBase, (prevProps, nextProps) => {
  return (
    prevProps.tab.id === nextProps.tab.id &&
    prevProps.tab.url === nextProps.tab.url &&
    prevProps.tab.isPrivate === nextProps.tab.isPrivate &&
    prevProps.tab.privatePartition === nextProps.tab.privatePartition &&
    prevProps.isPrivateReady === nextProps.isPrivateReady &&
    prevProps.searchEngine === nextProps.searchEngine &&
    prevProps.securityLevel === nextProps.securityLevel &&
    prevProps.permissions === nextProps.permissions &&
    prevProps.theme === nextProps.theme &&
    prevProps.currentUser === nextProps.currentUser &&
    prevProps.bookmarks === nextProps.bookmarks
  );
});

export default BrowserView;

