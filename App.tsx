
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Tab, BrowserState, SearchEngine, Bookmark, BrowserTheme, User, DownloadInfo, SecurityLevel, PermissionSettings } from './types';
import { Icons, DEFAULT_HOMEPAGE, SEARCH_ENGINES, VIBER_WEB_URL, AI_MODELS, BAKY_LOGO, BAKY_CLOUD_LOGO, CHROME_USER_AGENT } from './constants';
import Header from './components/Header';
import BrowserView from './components/BrowserView';
import Sidebar from './components/Sidebar';
import AiSidebarPanel from './components/AiSidebarPanel';
import AccountSettings from './components/AccountSettings';
import PrivacyPolicyModal from './components/PrivacyPolicyModal';
import AuthModal from './components/AuthModal';
import { getDesktopBridge } from './electronBridge';

const createTabId = () => `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const createPrivatePartition = (tabId: string) => `baky-private-${tabId}`;
const createBakyCloudPartition = (tabId: string, sessionId: number) => `baky-private-cloud-${sessionId}-${tabId}`;
const PRIVATE_WINDOW_SURFACE = 'linear-gradient(180deg, #fbf6ff 0%, #f5ecff 45%, #efe2ff 100%)';
const PRIVATE_TAB_TITLE = 'Karta Baky Cloud';
const NORMAL_SEARCH_ENGINES: SearchEngine[] = [
  SearchEngine.Google,
  SearchEngine.DuckDuckGo,
  SearchEngine.Startpage,
  SearchEngine.Bing,
  SearchEngine.Brave,
  SearchEngine.Perplexity
];
const BAKY_CLOUD_SEARCH_ENGINES: SearchEngine[] = [
  SearchEngine.DuckDuckGo,
  SearchEngine.Startpage,
  SearchEngine.Brave
];
const BAKY_CLOUD_DDG_HTML_SEARCH_URL = 'https://html.duckduckgo.com/html/?q=';
const DEFAULT_SECURITY_LEVEL: SecurityLevel = 'standard';
const SETTINGS_DEFAULTS_VERSION = 'standard-open-defaults-v1';
const DEFAULT_PERMISSION_SETTINGS: PermissionSettings = {
  blockLocation: false,
  blockCamera: false,
  blockMicrophone: false,
  blockSpeakerSelection: false,
  blockNotifications: false,
  pauseNotificationsUntilRestart: false,
  blockAutoplay: false,
  blockVirtualReality: false
};

const normalizeSecurityLevel = (value: unknown): SecurityLevel => {
  if (value === 'standard' || value === 'safer' || value === 'safest') {
    return value;
  }

  return DEFAULT_SECURITY_LEVEL;
};

const parseStoredJson = (value: string | null) => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch (_error) {
    return null;
  }
};

const normalizePermissionSettings = (
  value: unknown,
  options?: { resetTransient?: boolean }
): PermissionSettings => {
  const source = value && typeof value === 'object' ? value as Partial<PermissionSettings> : {};

  return {
    blockLocation: typeof source.blockLocation === 'boolean' ? source.blockLocation : DEFAULT_PERMISSION_SETTINGS.blockLocation,
    blockCamera: typeof source.blockCamera === 'boolean' ? source.blockCamera : DEFAULT_PERMISSION_SETTINGS.blockCamera,
    blockMicrophone: typeof source.blockMicrophone === 'boolean' ? source.blockMicrophone : DEFAULT_PERMISSION_SETTINGS.blockMicrophone,
    blockSpeakerSelection: typeof source.blockSpeakerSelection === 'boolean' ? source.blockSpeakerSelection : DEFAULT_PERMISSION_SETTINGS.blockSpeakerSelection,
    blockNotifications: typeof source.blockNotifications === 'boolean' ? source.blockNotifications : DEFAULT_PERMISSION_SETTINGS.blockNotifications,
    pauseNotificationsUntilRestart: options?.resetTransient
      ? false
      : (typeof source.pauseNotificationsUntilRestart === 'boolean'
        ? source.pauseNotificationsUntilRestart
        : DEFAULT_PERMISSION_SETTINGS.pauseNotificationsUntilRestart),
    blockAutoplay: typeof source.blockAutoplay === 'boolean' ? source.blockAutoplay : DEFAULT_PERMISSION_SETTINGS.blockAutoplay,
    blockVirtualReality: typeof source.blockVirtualReality === 'boolean' ? source.blockVirtualReality : DEFAULT_PERMISSION_SETTINGS.blockVirtualReality
  };
};

const looksLikeOnionAddress = (value: string) => {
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

  if (isLocalHttpUrl(normalized) || looksLikeOnionAddress(normalized)) {
    return false;
  }

  return true;
};

const getSearchEngineUrl = (engine: SearchEngine, useBakyCloudRouting: boolean) => {
  if (useBakyCloudRouting && engine === SearchEngine.DuckDuckGo) {
    return BAKY_CLOUD_DDG_HTML_SEARCH_URL;
  }

  return SEARCH_ENGINES[engine as keyof typeof SEARCH_ENGINES]?.url || SEARCH_ENGINES.DuckDuckGo.url;
};

const sanitizeInternalBrowserUrl = (value: string) => value === 'baky://ai' ? DEFAULT_HOMEPAGE : value;

const sanitizeTabState = (tab: Tab): Tab => {
  const sanitizedUrl = sanitizeInternalBrowserUrl(tab.url);
  if (sanitizedUrl === tab.url && !(!tab.isPrivate && tab.privatePartition)) {
    return tab;
  }

  return {
    ...tab,
    url: sanitizedUrl,
    privatePartition: tab.isPrivate ? tab.privatePartition : undefined,
    title: tab.isPrivate ? PRIVATE_TAB_TITLE : 'Nová karta',
    favicon: tab.isPrivate ? BAKY_CLOUD_LOGO : BAKY_LOGO,
    isLoading: false
  };
};

const getIpcRenderer = () => {
  return getDesktopBridge();
};

const isPrivateWindow = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  return new URLSearchParams(window.location.search).get('private') === '1';
};

const createDefaultTab = (id: string, isPrivate = false): Tab => ({
  id,
  title: isPrivate ? PRIVATE_TAB_TITLE : 'Nová karta',
  url: DEFAULT_HOMEPAGE,
  favicon: isPrivate ? BAKY_CLOUD_LOGO : BAKY_LOGO,
  isLoading: false,
  isPrivate,
  privatePartition: isPrivate ? createPrivatePartition(id) : undefined,
  isViber: false
});

const createDefaultBakyCloudTab = (id: string, sessionId: number): Tab => ({
  id,
  title: 'Nová karta',
  url: DEFAULT_HOMEPAGE,
  favicon: BAKY_LOGO,
  isLoading: false,
  isPrivate: false,
  privatePartition: createBakyCloudPartition(id, sessionId),
  isViber: false
});

const mapTabToBakyCloud = (tab: Tab, sessionId: number): Tab => ({
  ...tab,
  isPrivate: false,
  privatePartition: createBakyCloudPartition(tab.id, sessionId),
  title: tab.url === DEFAULT_HOMEPAGE ? 'Nová karta' : tab.title,
  favicon: tab.url === DEFAULT_HOMEPAGE ? BAKY_LOGO : tab.favicon
});

const mapTabToStandardWindow = (tab: Tab): Tab => ({
  ...tab,
  isPrivate: false,
  privatePartition: undefined,
  title: tab.url === DEFAULT_HOMEPAGE ? 'Nová karta' : tab.title,
  favicon: tab.url === DEFAULT_HOMEPAGE ? BAKY_LOGO : tab.favicon
});

const createDefaultTheme = (isPrivateWindowMode: boolean): BrowserTheme => ({
  backgroundColor: '#f9f9fb',
  backgroundImage: '',
  headerColor: isPrivateWindowMode ? '#ead9ff' : '#ffffff',
  tabActiveColor: isPrivateWindowMode ? '#f4e9ff' : '#f9f9fb'
});

const App: React.FC = () => {
  const [activeAiPanel, setActiveAiPanel] = useState<string | null>(null);
  const [isLeftPanelVisible, setIsLeftPanelVisible] = useState(false);
  const [selectedAiModel, setSelectedAiModel] = useState<string>('Gemini');
  const [isAiDropdownOpen, setIsAiDropdownOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isBakyCloudEnabled, setIsBakyCloudEnabled] = useState(false);
  const [isBakyCloudToggleBusy, setIsBakyCloudToggleBusy] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(() => {
    return localStorage.getItem('baky_privacy_accepted') !== 'true';
  });

  const [state, setState] = useState<BrowserState>(() => {
    const privateWindow = isPrivateWindow();
    const saved = localStorage.getItem('baky_browser_state');
    const savedDefaultsVersion = localStorage.getItem('baky_settings_defaults_version');
    const shouldResetDefaults = savedDefaultsVersion !== SETTINGS_DEFAULTS_VERSION;
    const savedSecurityLevel = shouldResetDefaults
      ? DEFAULT_SECURITY_LEVEL
      : normalizeSecurityLevel(localStorage.getItem('baky_security_level'));
    const savedState = parseStoredJson(saved);
    const savedPermissions = shouldResetDefaults
      ? { ...DEFAULT_PERMISSION_SETTINGS }
      : normalizePermissionSettings(
        parseStoredJson(localStorage.getItem('baky_browser_permissions')) ?? savedState?.permissions,
        { resetTransient: true }
      );
    const defaultTheme = createDefaultTheme(privateWindow);

    const initialState: BrowserState = {
      tabs: [],
      activeTabId: '',
      bookmarks: [
        { id: 'bm-1', title: 'Perplexity', url: 'https://www.perplexity.ai' },
        { id: 'bm-2', title: 'Gemini', url: 'https://gemini.google.com' },
        { id: 'bm-3', title: 'Chat GPT', url: 'https://chat.openai.com' },
        { id: 'bm-4', title: 'Claude', url: 'https://claude.ai' },
        { id: 'bm-5', title: 'Baky OS', url: 'https://www.bakyos.com' }
      ],
      topBookmarks: [],
      history: [],
      searchEngine: privateWindow ? SearchEngine.DuckDuckGo : SearchEngine.Google,
      securityLevel: savedSecurityLevel,
      permissions: savedPermissions,
      isSidebarOpen: false,
      sidebarMode: 'bookmarks',
      isPrivateMode: privateWindow,
      theme: defaultTheme,
      currentUser: null,
      activeDownloads: [],
      performanceMode: 'normal'
    };

    let baseState = initialState;
    if (savedState && !privateWindow) {
      const sanitizedSavedTabs = Array.isArray(savedState.tabs)
        ? savedState.tabs.map((tab: Tab) => sanitizeTabState(tab))
        : initialState.tabs;
      baseState = {
        ...initialState,
        ...savedState,
        tabs: sanitizedSavedTabs,
        securityLevel: savedSecurityLevel,
        permissions: savedPermissions,
        isPrivateMode: false
      };
    }

    if (baseState.tabs.length === 0) {
      const initialTab = createDefaultTab('tab-1', privateWindow);
      baseState.tabs = [initialTab];
      baseState.activeTabId = initialTab.id;
    }

    return baseState;
  });

  // Refs for navigation control
  const tabRefs = useRef<{ [key: string]: any }>({});
  const registeredPrivatePartitionsRef = useRef<Set<string>>(new Set());
  const pendingPrivatePartitionsRef = useRef<Set<string>>(new Set());
  const bakyCloudSessionRef = useRef(0);
  const bakyCloudToggleOperationRef = useRef(0);
  const [readyPrivatePartitions, setReadyPrivatePartitions] = useState<Record<string, boolean>>({});

  const handleBack = useCallback(() => {
    const ref = tabRefs.current[state.activeTabId];
    if (ref) ref.goBack();
  }, [state.activeTabId]);

  const handleForward = useCallback(() => {
    const ref = tabRefs.current[state.activeTabId];
    if (ref) ref.goForward();
  }, [state.activeTabId]);

  const handleReload = useCallback(() => {
    const ref = tabRefs.current[state.activeTabId];
    if (ref) ref.reload();
  }, [state.activeTabId]);

  // Load user data if available
  useEffect(() => {
    if (state.currentUser && !state.isPrivateMode) {
      const allUsers = JSON.parse(localStorage.getItem('baky_users') || '{}');
      const userData = allUsers[state.currentUser.id];
      if (userData && userData.preferences) {
        setState(prev => ({
          ...prev,
          theme: userData.preferences.theme || prev.theme,
          history: [],
          currentUser: { ...prev.currentUser!, profilePic: userData.profilePic }
        }));
      }
    }
  }, [state.currentUser?.id]);

  useEffect(() => {
    const allowedSearchEngines = state.isPrivateMode ? BAKY_CLOUD_SEARCH_ENGINES : NORMAL_SEARCH_ENGINES;
    if (allowedSearchEngines.includes(state.searchEngine)) {
      return;
    }

    setState(prev => ({
      ...prev,
      searchEngine: prev.isPrivateMode ? SearchEngine.DuckDuckGo : SearchEngine.Google
    }));
  }, [state.isPrivateMode, state.searchEngine]);

  useEffect(() => {
    const cloudSearchTab = state.tabs.find((tab) => tab.id === state.activeTabId);
    const isCloudSearchContext = state.isPrivateMode || !!cloudSearchTab?.isPrivate;
    const allowedSearchEngines = isCloudSearchContext ? BAKY_CLOUD_SEARCH_ENGINES : NORMAL_SEARCH_ENGINES;
    if (allowedSearchEngines.includes(state.searchEngine)) {
      return;
    }

    setState(prev => ({
      ...prev,
      searchEngine: isCloudSearchContext ? SearchEngine.DuckDuckGo : SearchEngine.Google
    }));
  }, [state.activeTabId, state.isPrivateMode, state.searchEngine, state.tabs]);

  // Sync to local storage
  useEffect(() => {
    if (!state.isPrivateMode) {
      const persistedTabs = state.tabs
        .filter(tab => !tab.isPrivate)
        .map((tab) => sanitizeTabState(mapTabToStandardWindow(tab)));
      const persistedState: BrowserState = {
        ...state,
        permissions: normalizePermissionSettings(state.permissions),
        history: [],
        tabs: persistedTabs,
        activeTabId: persistedTabs.some(tab => tab.id === state.activeTabId)
          ? state.activeTabId
          : (persistedTabs[0]?.id || '')
      };
      localStorage.setItem('baky_browser_state', JSON.stringify(persistedState));
      localStorage.setItem('baky_security_level', state.securityLevel);
      localStorage.setItem('baky_browser_permissions', JSON.stringify(normalizePermissionSettings(state.permissions)));
      localStorage.setItem('baky_settings_defaults_version', SETTINGS_DEFAULTS_VERSION);
      localStorage.removeItem('baky_cloud_security_level');
    }

    const ipcRenderer = getIpcRenderer();
    if (ipcRenderer) {
      ipcRenderer.send('set-performance-mode', state.performanceMode || 'normal');
    }

    // If logged in, also sync to user-specific storage
    if (state.currentUser && !state.isPrivateMode) {
      const allUsers = JSON.parse(localStorage.getItem('baky_users') || '{}');
      allUsers[state.currentUser.id] = {
        ...allUsers[state.currentUser.id],
        profilePic: state.currentUser.profilePic,
        preferences: {
          theme: state.theme,
          history: []
        }
      };
      localStorage.setItem('baky_users', JSON.stringify(allUsers));
    }
  }, [state]);

  const activeTab = useMemo(() => {
    return state.tabs.find(t => t.id === state.activeTabId) || state.tabs[0];
  }, [state.tabs, state.activeTabId]);
  const isBakyCloudWindow = state.isPrivateMode;
  const isBakyCloudSearchContext = state.isPrivateMode || !!activeTab?.isPrivate;
  const showInlineBakyCloudToggle = !state.isPrivateMode && activeTab?.url === DEFAULT_HOMEPAGE;

  useEffect(() => {
    if (state.sidebarMode !== 'history') {
      return;
    }

    setState(prev => (
      prev.sidebarMode === 'history'
        ? { ...prev, sidebarMode: 'bookmarks', isSidebarOpen: false }
        : prev
    ));
  }, [state.sidebarMode]);

  const isBakyCloudConnecting = useMemo(() => {
    if (!activeTab?.isPrivate || !activeTab?.privatePartition) {
      return false;
    }

    return !readyPrivatePartitions[activeTab.privatePartition];
  }, [activeTab, readyPrivatePartitions]);

  const addTab = useCallback((url: string = DEFAULT_HOMEPAGE, isPrivate = false, useBakyCloud = false, isViber = false, viberSessionId?: number) => {
    const shouldBePrivate = state.isPrivateMode || isPrivate;
    const shouldUseBakyCloudRouting = shouldBePrivate || isBakyCloudEnabled || useBakyCloud;
    const newId = createTabId();
    const privatePartition = shouldUseBakyCloudRouting
      ? (
        shouldBePrivate
          ? createPrivatePartition(newId)
          : createBakyCloudPartition(newId, bakyCloudSessionRef.current || 1)
      )
      : undefined;

    if (privatePartition) {
      getIpcRenderer()?.send('register-session-partition', privatePartition);
    }

    const newTab: Tab = {
      id: newId,
      title: isViber ? `Viber Session ${viberSessionId}` : (shouldBePrivate ? PRIVATE_TAB_TITLE : 'Nová karta'),
      url: isViber ? VIBER_WEB_URL : url,
      favicon: isViber ? undefined : (shouldBePrivate ? BAKY_CLOUD_LOGO : (url === DEFAULT_HOMEPAGE ? BAKY_LOGO : undefined)),
      isLoading: url !== DEFAULT_HOMEPAGE,
      isPrivate: shouldBePrivate,
      privatePartition,
      isViber,
      viberSessionId
    };
    setState(prev => ({
      ...prev,
      tabs: [...prev.tabs, newTab],
      activeTabId: newId
    }));
  }, [isBakyCloudEnabled, state.isPrivateMode]);

  // IPC Listener for New Tabs (from Main Process)
  useEffect(() => {
    const ipcRenderer = getIpcRenderer();
    if (ipcRenderer) {
      const handleNewTab = (url: string, options?: { isPrivate?: boolean; useBakyCloud?: boolean }) => {
        const shouldUsePrivateUi = state.isPrivateMode && !!options?.isPrivate;
        const shouldUseBakyCloudRouting = !state.isPrivateMode && (!!options?.useBakyCloud || !!options?.isPrivate);
        addTab(url, shouldUsePrivateUi, shouldUseBakyCloudRouting);
      };
      const handleDownloadProgress = (download: DownloadInfo) => {
        setState(prev => {
          const existing = prev.activeDownloads.find(d => d.id === download.id);
          if (download.status === 'completed' || download.status === 'interrupted') {
            // Remove from active downloads after a short delay or immediately
            return {
              ...prev,
              activeDownloads: prev.activeDownloads.filter(d => d.id !== download.id)
            };
          }
          if (existing) {
            return {
              ...prev,
              activeDownloads: prev.activeDownloads.map(d => d.id === download.id ? download : d)
            };
          } else {
            return {
              ...prev,
              activeDownloads: [...prev.activeDownloads, download]
            };
          }
        });
      };
      ipcRenderer.on('open-new-tab', handleNewTab);
      ipcRenderer.on('download-progress', handleDownloadProgress);

      const handleKeydown = (e: KeyboardEvent) => {
        // Removed UI toggle
      };
      window.addEventListener('keydown', handleKeydown);

      return () => {
        ipcRenderer.removeListener('open-new-tab', handleNewTab);
        ipcRenderer.removeListener('download-progress', handleDownloadProgress);
        window.removeEventListener('keydown', handleKeydown);
      };
    }
  }, [addTab, state.isPrivateMode]);

  useEffect(() => {
    const ipcRenderer = getIpcRenderer();
    if (!ipcRenderer) {
      return;
    }

    state.tabs.forEach((tab) => {
      if (tab.privatePartition && !registeredPrivatePartitionsRef.current.has(tab.privatePartition)) {
        registeredPrivatePartitionsRef.current.add(tab.privatePartition);
        ipcRenderer.send('register-session-partition', tab.privatePartition);
      }
    });
  }, [state.tabs]);

  useEffect(() => {
    const ipcRenderer = getIpcRenderer();
    if (!ipcRenderer) {
      return;
    }

    state.tabs.forEach((tab) => {
      if (!tab.privatePartition) {
        return;
      }

      if (readyPrivatePartitions[tab.privatePartition] || pendingPrivatePartitionsRef.current.has(tab.privatePartition)) {
        return;
      }

      pendingPrivatePartitionsRef.current.add(tab.privatePartition);

      ipcRenderer.invoke('prepare-session-partition', tab.privatePartition)
        .then((isReady: boolean) => {
          if (!isReady) {
            return;
          }

          setReadyPrivatePartitions(prev => (
            prev[tab.privatePartition!]
              ? prev
              : { ...prev, [tab.privatePartition!]: true }
          ));
        })
        .catch((error: unknown) => {
          console.error('Failed to prepare private partition:', error);
        })
        .finally(() => {
      pendingPrivatePartitionsRef.current.delete(tab.privatePartition!);
        });
    });
  }, [state.tabs, readyPrivatePartitions]);

  useEffect(() => {
    const ipcRenderer = getIpcRenderer();
    if (!ipcRenderer) {
      return;
    }

    ipcRenderer.send('set-session-security-level', {
      partitionName: 'persist:main',
      level: state.securityLevel
    });

    ipcRenderer.send('set-session-security-level', {
      partitionName: 'persist:private',
      level: state.securityLevel
    });

    state.tabs.forEach((tab) => {
      if (!tab.privatePartition) {
        return;
      }

      ipcRenderer.send('set-session-security-level', {
        partitionName: tab.privatePartition,
        level: state.securityLevel
      });
    });
  }, [state.securityLevel, state.tabs]);

  useEffect(() => {
    const ipcRenderer = getIpcRenderer();
    if (!ipcRenderer) {
      return;
    }

    ipcRenderer.send('set-browser-permissions', normalizePermissionSettings(state.permissions));
  }, [state.permissions]);


  const closeTab = useCallback((id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    const closingTab = state.tabs.find(tab => tab.id === id);
    if (closingTab?.privatePartition) {
      pendingPrivatePartitionsRef.current.delete(closingTab.privatePartition);
      setReadyPrivatePartitions(prev => {
        if (!prev[closingTab.privatePartition!]) {
          return prev;
        }

        const next = { ...prev };
        delete next[closingTab.privatePartition!];
        return next;
      });
      getIpcRenderer()?.send('clear-private-partition', closingTab.privatePartition);
    }

    // Clean up ref
    if (tabRefs.current[id]) {
      delete tabRefs.current[id];
    }

    setState(prev => {
      const tabToClose = prev.tabs.find(tab => tab.id === id);
      if (!tabToClose) {
        return prev;
      }

      if (prev.tabs.length === 1) {
        if (tabToClose.privatePartition) {
          if (prev.isPrivateMode) {
            getIpcRenderer()?.send('close-window');
            return prev;
          }

          const fallbackTab = isBakyCloudEnabled
            ? createDefaultBakyCloudTab(createTabId(), bakyCloudSessionRef.current || 1)
            : createDefaultTab(createTabId());
          return {
            ...prev,
            tabs: [fallbackTab],
            activeTabId: fallbackTab.id
          };
        }

        return {
          ...prev,
          tabs: prev.tabs.map(t => t.id === id ? { ...t, url: DEFAULT_HOMEPAGE, title: 'Nová karta', favicon: BAKY_LOGO, isLoading: false } : t)
        };
      }
      const newTabs = prev.tabs.filter(t => t.id !== id);
      let newActiveId = prev.activeTabId;
      if (id === prev.activeTabId) {
        const index = prev.tabs.findIndex(t => t.id === id);
        newActiveId = newTabs[Math.max(0, index - 1)].id;
      }
      return { ...prev, tabs: newTabs, activeTabId: newActiveId };
    });
  }, [isBakyCloudEnabled, state.tabs]);

  const updateTab = useCallback((id: string, updates: Partial<Tab>) => {
    // Never allow about:blank to pollute our state or UI
    if (updates.url === 'about:blank') return;

    setState(prev => {
      const targetTab = prev.tabs.find(tab => tab.id === id);
      if (!targetTab) {
        return prev;
      }

      const normalizedUpdates: Partial<Tab> = { ...updates };
      if (typeof normalizedUpdates.url === 'string') {
        normalizedUpdates.url = sanitizeInternalBrowserUrl(normalizedUpdates.url);
      }

      if (normalizedUpdates.url === DEFAULT_HOMEPAGE) {
        normalizedUpdates.title ??= targetTab.isPrivate ? PRIVATE_TAB_TITLE : 'Nová karta';
        normalizedUpdates.favicon ??= targetTab.isPrivate ? BAKY_CLOUD_LOGO : BAKY_LOGO;
        normalizedUpdates.isLoading ??= false;
      }

      return {
        ...prev,
        tabs: prev.tabs.map(tab => tab.id === id ? { ...tab, ...normalizedUpdates } : tab),
        history: []
      };
    });
  }, []);

  const navigateTo = useCallback((url: string) => {
    const trimmedUrl = url.trim();
    const activeTab = state.tabs.find(tab => tab.id === state.activeTabId);
    const usesBakyCloudRouting = state.isPrivateMode || !!activeTab?.privatePartition;
    const shouldUseOnionHttp = usesBakyCloudRouting && looksLikeOnionAddress(trimmedUrl);
    const effectiveSearchEngine = state.isPrivateMode && !BAKY_CLOUD_SEARCH_ENGINES.includes(state.searchEngine)
      ? SearchEngine.DuckDuckGo
      : state.searchEngine;

    let finalUrl = trimmedUrl;
    if (!trimmedUrl.startsWith('http') && !trimmedUrl.startsWith('baky://')) {
      if (trimmedUrl.includes('.') && !trimmedUrl.includes(' ')) {
        finalUrl = `${shouldUseOnionHttp ? 'http' : 'https'}://${trimmedUrl}`;
      } else {
        finalUrl = `${getSearchEngineUrl(effectiveSearchEngine, usesBakyCloudRouting)}${encodeURIComponent(trimmedUrl)}`;
      }
    }
    finalUrl = sanitizeInternalBrowserUrl(finalUrl);
    if (shouldWarnForInsecureHttpUrl(finalUrl)) {
      finalUrl = `baky://unsafe?kind=http&url=${encodeURIComponent(finalUrl)}`;
    }
    updateTab(state.activeTabId, {
      url: finalUrl,
      title: finalUrl === DEFAULT_HOMEPAGE ? 'Nová karta' : (finalUrl.startsWith('baky://unsafe') ? 'Upozornenie' : undefined),
      favicon: finalUrl === DEFAULT_HOMEPAGE ? BAKY_LOGO : undefined,
      isLoading: finalUrl !== DEFAULT_HOMEPAGE
    });
  }, [state.activeTabId, state.isPrivateMode, state.searchEngine, state.tabs, updateTab]);

  const toggleInlineBakyCloud = useCallback(async () => {
    if (state.isPrivateMode || isBakyCloudToggleBusy) {
      return;
    }

    const ipcRenderer = getIpcRenderer();
    if (!ipcRenderer) {
      return;
    }

    const operationId = ++bakyCloudToggleOperationRef.current;
    setIsBakyCloudToggleBusy(true);

    try {
      const nextEnabled = !isBakyCloudEnabled;

      if (nextEnabled) {
        bakyCloudSessionRef.current += 1;
        const sessionId = bakyCloudSessionRef.current;
        const cloudTabs = state.tabs.map((tab) => mapTabToBakyCloud(tab, sessionId));
        const cloudPartitions = cloudTabs
          .map((tab) => tab.privatePartition)
          .filter((partitionName): partitionName is string => !!partitionName);

        cloudPartitions.forEach((partitionName) => {
          registeredPrivatePartitionsRef.current.add(partitionName);
          pendingPrivatePartitionsRef.current.add(partitionName);
          ipcRenderer.send('register-session-partition', partitionName);
        });

        const readiness = await Promise.all(
          cloudPartitions.map((partitionName) =>
            ipcRenderer.invoke('prepare-session-partition', partitionName).catch(() => false)
          )
        );

        cloudPartitions.forEach((partitionName) => {
          pendingPrivatePartitionsRef.current.delete(partitionName);
        });

        if (bakyCloudToggleOperationRef.current !== operationId) {
          return;
        }

        if (!cloudPartitions.every((_, index) => readiness[index])) {
          await Promise.all(
            cloudPartitions.map((partitionName) => {
              registeredPrivatePartitionsRef.current.delete(partitionName);
              return ipcRenderer.invoke('clear-private-partition', partitionName).catch(() => false);
            })
          );
          return;
        }

        setReadyPrivatePartitions((prev) => {
          const next = { ...prev };
          cloudPartitions.forEach((partitionName, index) => {
            if (readiness[index]) {
              next[partitionName] = true;
            }
          });
          return next;
        });

        setIsBakyCloudEnabled(true);
        setState((prev) => ({
          ...prev,
          tabs: prev.tabs.map((tab) => mapTabToBakyCloud(tab, sessionId))
        }));

        return;
      }

      const partitionsToClear = state.tabs
        .filter((tab) => tab.privatePartition)
        .map((tab) => tab.privatePartition as string);

      partitionsToClear.forEach((partitionName) => {
        pendingPrivatePartitionsRef.current.delete(partitionName);
        registeredPrivatePartitionsRef.current.delete(partitionName);
      });

      await Promise.all(
        partitionsToClear.map((partitionName) =>
          ipcRenderer.invoke('clear-private-partition', partitionName).catch(() => false)
        )
      );

      if (bakyCloudToggleOperationRef.current !== operationId) {
        return;
      }

      setReadyPrivatePartitions((prev) => {
        const next = { ...prev };
        partitionsToClear.forEach((partitionName) => {
          delete next[partitionName];
        });
        return next;
      });

      setIsBakyCloudEnabled(false);
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((tab) => mapTabToStandardWindow(tab))
      }));
    } finally {
      if (bakyCloudToggleOperationRef.current === operationId) {
        setIsBakyCloudToggleBusy(false);
      }
    }
  }, [isBakyCloudEnabled, isBakyCloudToggleBusy, state.isPrivateMode, state.tabs]);

  const toggleBookmark = useCallback((manualBookmark?: { title: string, url: string }) => {
    if (manualBookmark) {
      setState(prev => ({
        ...prev,
        bookmarks: [...prev.bookmarks, {
          id: Date.now().toString(),
          title: manualBookmark.title,
          url: manualBookmark.url
        }]
      }));
      return;
    }

    const isBookmarked = state.bookmarks.find(b => b.url === activeTab.url);
    if (isBookmarked) {
      setState(prev => ({
        ...prev,
        bookmarks: prev.bookmarks.filter(b => b.id !== isBookmarked.id)
      }));
    } else {
      setState(prev => ({
        ...prev,
        bookmarks: [...prev.bookmarks, {
          id: Date.now().toString(),
          title: activeTab.title,
          url: activeTab.url,
          favicon: activeTab.favicon
        }]
      }));
    }
  }, [activeTab, state.bookmarks]);

  const removeBookmark = useCallback((id: string, _event?: React.MouseEvent) => {
    setState(prev => ({
      ...prev,
      bookmarks: prev.bookmarks.filter(b => b.id !== id)
    }));
  }, []);

  const toggleTopBookmark = useCallback(() => {
    const isBookmarked = state.topBookmarks.find(b => b.url === activeTab.url);
    if (isBookmarked) {
      setState(prev => ({
        ...prev,
        topBookmarks: prev.topBookmarks.filter(b => b.id !== isBookmarked.id)
      }));
    } else {
      setState(prev => ({
        ...prev,
        topBookmarks: [...prev.topBookmarks, {
          id: Date.now().toString(),
          title: activeTab.title,
          url: activeTab.url,
          favicon: activeTab.favicon
        }]
      }));
    }
  }, [activeTab, state.topBookmarks]);

  const removeTopBookmark = useCallback((id: string, _event?: React.MouseEvent) => {
    setState(prev => ({
      ...prev,
      topBookmarks: prev.topBookmarks.filter(b => b.id !== id)
    }));
  }, []);

  const renameTopBookmark = useCallback((id: string, newTitle: string) => {
    setState(prev => ({
      ...prev,
      topBookmarks: prev.topBookmarks.map(b => b.id === id ? { ...b, title: newTitle } : b)
    }));
  }, []);

  const updateTheme = useCallback((updates: Partial<BrowserTheme>) => {
    setState(prev => ({
      ...prev,
      theme: { ...prev.theme, ...updates }
    }));
  }, []);

  const updateProfile = useCallback((updates: Partial<User>) => {
    setState(prev => {
      if (!prev.currentUser) return prev;
      return {
        ...prev,
        currentUser: { ...prev.currentUser, ...updates }
      };
    });
  }, []);

  const loginUser = useCallback((user: User) => {
    setState(prev => ({ ...prev, currentUser: user }));
  }, []);

  const logoutUser = useCallback(() => {
    setState(prev => ({ ...prev, currentUser: null }));
  }, []);

  const toggleLeftPanel = useCallback(() => {
    setIsLeftPanelVisible(prev => {
      const next = !prev;
      if (!next) {
        setActiveAiPanel(null);
        setState(current => ({ ...current, isSidebarOpen: false }));
      }
      return next;
    });
  }, []);

  return (
    <div
      className={`flex flex-col h-screen overflow-hidden ${state.isPrivateMode ? 'text-gray-800' : 'bg-[#202124] text-[#e8eaed]'}`}
      style={state.isPrivateMode ? { background: PRIVATE_WINDOW_SURFACE } : undefined}
    >
      <Header
        state={{ ...state, bookmarks: isBakyCloudWindow ? [] : state.topBookmarks }}
        activeTab={activeTab}
        setState={setState}
        isLeftPanelVisible={isLeftPanelVisible}
        onToggleLeftPanel={toggleLeftPanel}
        addTab={addTab}
        closeTab={closeTab}
        navigateTo={navigateTo}
        toggleBookmark={() => toggleTopBookmark()}
        onRemoveBookmark={removeTopBookmark}
        onRenameBookmark={renameTopBookmark}
        theme={state.theme}
        onBack={handleBack}
        onForward={handleForward}
        onReload={handleReload}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenNewWindow={() => {
          getIpcRenderer()?.send('open-new-window');
        }}
        onOpenPrivateWindow={() => {
          getIpcRenderer()?.send('open-private-window');
        }}
        onPrint={() => {
          const ref = tabRefs.current[state.activeTabId];
          if (ref) ref.print();
        }}
        onZoom={(factor) => {
          const ref = tabRefs.current[state.activeTabId];
          if (ref) ref.setZoom(factor);
        }}
        onClearData={async () => {
          const ipcRenderer = getIpcRenderer();
          if (!ipcRenderer) {
            return;
          }

          try {
            await ipcRenderer.invoke('wipe-browser-data');
            localStorage.clear();
            sessionStorage.clear();
            window.alert('Všetky údaje prehliadania boli vymazané.');
            window.location.reload();
          } catch (_error) {
            window.alert('Nepodarilo sa vymazať všetky údaje prehliadania.');
          }
        }}
        onExit={() => {
          getIpcRenderer()?.send('close-window');
        }}
        onMinimize={() => {
          getIpcRenderer()?.send('minimize-window');
        }}
        onMaximize={() => {
          getIpcRenderer()?.send('maximize-window');
        }}
      />

      <div
        className={`flex flex-1 relative overflow-hidden ${state.isPrivateMode ? '' : (state.theme.backgroundColor === '#f9f9fb' ? 'bg-[#f9f9fb]' : 'bg-[#202124]')}`}
        style={state.isPrivateMode ? { background: PRIVATE_WINDOW_SURFACE } : undefined}
      >
        {showInlineBakyCloudToggle && !isLeftPanelVisible && (
          <div className="absolute bottom-4 left-4 z-[140]">
            <div className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-[0_16px_40px_rgba(15,23,42,0.12)] backdrop-blur-xl ${state.theme.backgroundColor === '#f9f9fb' ? 'border-[#dcc6ff] bg-white/92 text-[#4d2f77]' : 'border-[#5a3c8c] bg-[rgba(32,18,53,0.9)] text-[#efe7ff]'}`}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-[#d9c2ff]">
                  <img src={BAKY_CLOUD_LOGO} alt="Baky Cloud" className="h-7 w-7 object-contain" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold tracking-tight">Baky Cloud</div>
                  <div className={`text-xs ${isBakyCloudEnabled ? 'text-[#7c3aed]' : (state.theme.backgroundColor === '#f9f9fb' ? 'text-[#7b5ba6]' : 'text-[#cbb7ef]')}`}>
                    {isBakyCloudToggleBusy ? 'Prepínam Baky Cloud...' : (isBakyCloudEnabled ? 'Pripojenie ide cez Baky Cloud' : 'Zapni Baky Cloud pre toto okno')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isBakyCloudEnabled}
                aria-disabled={isBakyCloudToggleBusy}
                disabled={isBakyCloudToggleBusy}
                onClick={toggleInlineBakyCloud}
                className={`group relative flex h-[30px] w-[60px] items-center overflow-hidden rounded-[20px] border-[4px] border-transparent transition-all duration-300 shadow-[inset_0_0_10px_0_rgba(0,0,0,0.25)] ${isBakyCloudToggleBusy ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'} ${isBakyCloudEnabled ? 'bg-[#2196F3]' : 'bg-[lightgray]'}`}
              >
                <span
                  className={`block h-full w-full rounded-[20px] bg-white shadow-[0_0_10px_3px_rgba(0,0,0,0.25)] transition-transform duration-300 ${isBakyCloudEnabled ? 'translate-x-[30px]' : '-translate-x-[30px]'} ${isBakyCloudToggleBusy ? '' : 'group-active:translate-x-0'}`}
                />
              </button>
            </div>
          </div>
        )}
        <div className={`flex h-full overflow-hidden transition-[max-width,opacity] duration-300 ease-out ${isLeftPanelVisible ? 'max-w-[824px] opacity-100' : 'max-w-0 opacity-0'}`}>
          {/* NEW AI LEFT SIDEBAR - SINGLE ACTIVE AI BUTTON */}
          <div className={`w-[54px] border-r flex flex-col items-center py-4 gap-4 z-40 overflow-y-auto custom-scrollbar flex-shrink-0 relative ${state.theme.backgroundColor === '#f9f9fb' ? 'bg-gray-50 border-gray-200 shadow-[2px_0_12px_rgba(0,0,0,0.05)]' : 'bg-[#1a1b1e] border-[#3c4043] shadow-[4px_0_24px_rgba(0,0,0,0.5)]'}`}>
            <button
              onClick={() => setActiveAiPanel(activeAiPanel ? null : selectedAiModel)}
              className={`w-[40px] h-[40px] rounded-[12px] flex items-center justify-center transition-all duration-200 group relative ${activeAiPanel
                ? (state.theme.backgroundColor === '#f9f9fb' ? 'bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] ring-1 ring-gray-200' : 'bg-[#3c4043] shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] ring-1 ring-[#5f6368]')
                : (state.theme.backgroundColor === '#f9f9fb' ? 'bg-transparent hover:bg-black/5' : 'bg-transparent hover:bg-white/5')
                }`}
              title={AI_MODELS[selectedAiModel as keyof typeof AI_MODELS]?.name}
            >
              <img src={AI_MODELS[selectedAiModel as keyof typeof AI_MODELS]?.logo} alt="" className={`w-[22px] h-[22px] object-contain transition-transform duration-200 ${activeAiPanel ? 'scale-110 drop-shadow-md' : 'group-hover:scale-110 opacity-70 group-hover:opacity-100'}`} />
            </button>

            {/* Quick Tools Icons */}
            <div className="flex flex-col gap-2 mt-2">
              {!isBakyCloudWindow && (
                <button
                  onClick={() => setState(p => ({ ...p, isSidebarOpen: !p.isSidebarOpen || p.sidebarMode !== 'bookmarks', sidebarMode: 'bookmarks' }))}
                  className={`w-[40px] h-[40px] rounded-[12px] flex items-center justify-center transition-all duration-200 group relative ${state.isSidebarOpen && state.sidebarMode === 'bookmarks'
                    ? (state.theme.backgroundColor === '#f9f9fb' ? 'text-blue-600 bg-blue-50/50' : 'text-blue-400 bg-blue-500/10')
                    : (state.theme.backgroundColor === '#f9f9fb' ? 'text-gray-500 hover:text-gray-900 hover:bg-black/5' : 'text-gray-400 hover:text-white hover:bg-white/5')
                    }`}
                  title="Záložky"
                >
                  <div className="group-hover:scale-110 transition-transform duration-200">
                    <Icons.Star />
                  </div>
                </button>
              )}
            </div>
          </div>

          <AiSidebarPanel
            activeModelKey={activeAiPanel}
            selectedModelKey={selectedAiModel}
            isDropdownOpen={isAiDropdownOpen}
            theme={state.theme}
            onToggleDropdown={() => setIsAiDropdownOpen(prev => !prev)}
            onCloseDropdown={() => setIsAiDropdownOpen(false)}
            onSelectModel={(modelKey) => {
              setSelectedAiModel(modelKey);
              setActiveAiPanel(modelKey);
              setIsAiDropdownOpen(false);
            }}
            onClose={() => setActiveAiPanel(null)}
          />

          <Sidebar
            isOpen={!isBakyCloudWindow && state.isSidebarOpen}
            mode={state.sidebarMode}
            items={state.bookmarks}
            onClose={() => setState(p => ({ ...p, isSidebarOpen: false }))}
            onSelect={(url) => {
              navigateTo(url);
              setState(p => ({ ...p, isSidebarOpen: false }));
            }}
            theme={state.theme}
          />
        </div>
        <main className="flex-1 relative bg-[#202124] flex flex-col">
          {isBakyCloudConnecting && (
            <div className="absolute inset-0 z-[120] flex items-center justify-center bg-[linear-gradient(180deg,rgba(251,246,255,0.98)_0%,rgba(245,236,255,0.98)_45%,rgba(239,226,255,0.98)_100%)] px-6 text-center">
              <div className="max-w-lg rounded-[32px] border border-[#dcc6ff] bg-white/70 px-10 py-12 shadow-[0_24px_80px_rgba(76,29,149,0.18)] backdrop-blur-xl">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white ring-1 ring-[#d9c2ff] shadow-[0_16px_40px_rgba(124,58,237,0.18)]">
                  <img src={BAKY_CLOUD_LOGO} alt="Baky Cloud" className="h-20 w-20 object-contain" />
                </div>
                <div className="mt-6 text-[28px] font-extrabold tracking-tight text-[#4d2f77]">Baky Cloud</div>
                <div className="mt-3 text-base font-semibold text-[#6f52a9]">Pripájam sa na Baky Cloud</div>
                <div className="mt-2 text-sm text-[#8a73af]">Okno je otvorené. Pripravujem oddelenú reláciu Baky Cloud na bezpečné načítanie webu.</div>
              </div>
            </div>
          )}
          {state.tabs.map(tab => (
            <div
              key={tab.id}
              className="flex-1 flex flex-col items-stretch"
              style={{ display: tab.id === state.activeTabId ? 'flex' : 'none' }}
            >
              <BrowserView
                ref={(el) => { if (el) tabRefs.current[tab.id] = el; }}
                tab={tab}
                isPrivateReady={!tab.isPrivate || !tab.privatePartition || !!readyPrivatePartitions[tab.privatePartition]}
                updateTab={(updates) => updateTab(tab.id, updates)}
                onNavigate={navigateTo}
                searchEngine={state.searchEngine}
                securityLevel={state.securityLevel}
                permissions={state.permissions}
                theme={state.theme}
                updateTheme={updateTheme}
                currentUser={state.currentUser}
                onLogin={loginUser}
                onLogout={logoutUser}
                onUpdateProfile={updateProfile}
                bookmarks={isBakyCloudWindow ? [] : state.bookmarks}
                onAddBookmark={(title, url) => toggleBookmark({ title, url })}
                onRemoveBookmark={removeBookmark}
                onNewTab={(url, options) => addTab(url, !!options?.isPrivate, !!options?.useBakyCloud)}
              />
            </div>
          ))}
        </main>
      </div>

      {isSettingsOpen && (
        <AccountSettings
          onClose={() => setIsSettingsOpen(false)}
          currentUser={state.currentUser || { id: 'local', username: 'Môj Profil', email: 'Lokálny profil vo vašom zariadení', profilePic: '', preferences: { theme: state.theme, history: [] } }}
          theme={state.theme}
          currentSearchEngine={state.searchEngine}
          currentSecurityLevel={state.securityLevel}
          currentPermissions={state.permissions}
          availableSearchEngines={isBakyCloudSearchContext ? BAKY_CLOUD_SEARCH_ENGINES : NORMAL_SEARCH_ENGINES}
          currentPerformanceMode={state.performanceMode || 'normal'}
          onUpdateSearchEngine={(engine) => setState(p => ({ ...p, searchEngine: engine as any }))}
          onUpdateSecurityLevel={(level) => setState(p => ({ ...p, securityLevel: level }))}
          onUpdatePermissions={(updates) => setState(prev => ({
            ...prev,
            permissions: normalizePermissionSettings({ ...prev.permissions, ...updates })
          }))}
          onUpdateProfile={updateProfile}
          onUpdateTheme={updateTheme}
          onUpdatePerformanceMode={(mode) => setState(p => ({ ...p, performanceMode: mode }))}
          onLogout={logoutUser}
          onOpenPrivacyPolicy={() => setShowPrivacyPolicy(true)}
        />
      )}

      {isAuthModalOpen && (
        <AuthModal
          onClose={() => setIsAuthModalOpen(false)}
          onLogin={loginUser}
          onNavigate={navigateTo}
        />
      )}

      {showPrivacyPolicy && (
        <PrivacyPolicyModal
          onAccept={() => {
            localStorage.setItem('baky_privacy_accepted', 'true');
            setShowPrivacyPolicy(false);
          }}
        />
      )}
    </div>
  );
};

export default App;

