import React, { useState, useEffect } from 'react';
import { SearchEngine, BrowserTheme, User, Bookmark } from '../types';
import { Icons, SEARCH_ENGINES, BAKY_LOGO } from '../constants';
import AuthModal from './AuthModal';
import AccountSettings from './AccountSettings';
import VirtualKeyboard from './VirtualKeyboard';
import { getDesktopBridge } from '../electronBridge';

interface HomeViewProps {
  onSearch: (q: string) => void;
  searchEngine: SearchEngine;
  theme: BrowserTheme;
  isPrivateMode?: boolean;
  onUpdateTheme: (updates: Partial<BrowserTheme>) => void;
  currentUser: User | null;
  onLogin: (user: User) => void;
  onLogout: () => void;
  onUpdateProfile: (updates: Partial<User>) => void;
  bookmarks: Bookmark[];
  onAddBookmark: (title: string, url: string) => void;
  onRemoveBookmark: (id: string) => void;
}

const ROTATING_HOMEPAGE_BGS = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80'
];

const HOME_RELEASE_NOTICE_DISMISS_KEY = 'baky_home_release_notice_dismissed_version';

type HomeReleaseNotice = {
  checking: boolean;
  currentVersion: string;
  latestVersion: string | null;
  hasUpdate: boolean;
  releaseUrl: string | null;
  releaseName: string | null;
  publishedAt: string | null;
  error: string | null;
  message: string;
};

const DEFAULT_HOME_RELEASE_NOTICE: HomeReleaseNotice = {
  checking: false,
  currentVersion: '—',
  latestVersion: null,
  hasUpdate: false,
  releaseUrl: null,
  releaseName: null,
  publishedAt: null,
  error: null,
  message: ''
};

const HomeView: React.FC<HomeViewProps> = ({
  onSearch,
  searchEngine,
  theme,
  isPrivateMode = false,
  onUpdateTheme,
  currentUser,
  onLogin,
  onLogout,
  onUpdateProfile,
  bookmarks,
  onAddBookmark,
  onRemoveBookmark
}) => {
  const [query, setQuery] = useState('');
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [releaseNotice, setReleaseNotice] = useState<HomeReleaseNotice>(DEFAULT_HOME_RELEASE_NOTICE);
  const [isReleaseNoticeVisible, setIsReleaseNoticeVisible] = useState(false);
  const [adBlockStats, setAdBlockStats] = useState({
    blockedCount: 0,
    blockedHostsCount: 0,
    protectedPagesCount: 0,
    estimatedBytesSaved: 0,
    estimatedTimeSavedMs: 0
  });
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const currentEngine = SEARCH_ENGINES[searchEngine as keyof typeof SEARCH_ENGINES] || SEARCH_ENGINES.DuckDuckGo;
  const formattedBlockedAdsCount = adBlockStats.blockedCount.toLocaleString('sk-SK');
  const formattedDataSavedMb = new Intl.NumberFormat('sk-SK', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(adBlockStats.estimatedBytesSaved / (1024 * 1024));
  const formattedTimeSavedMinutes = new Intl.NumberFormat('sk-SK', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(adBlockStats.estimatedTimeSavedMs / 60000);

  useEffect(() => {
    const ipcRenderer = getDesktopBridge();
    if (!ipcRenderer) return;
    let isMounted = true;

    ipcRenderer.invoke('get-adblock-stats')
      .then((stats: { blockedCount?: number; blockedHostsCount?: number; protectedPagesCount?: number; estimatedBytesSaved?: number; estimatedTimeSavedMs?: number }) => {
        if (isMounted) {
          setAdBlockStats({
            blockedCount: stats?.blockedCount ?? 0,
            blockedHostsCount: stats?.blockedHostsCount ?? 0,
            protectedPagesCount: stats?.protectedPagesCount ?? 0,
            estimatedBytesSaved: stats?.estimatedBytesSaved ?? 0,
            estimatedTimeSavedMs: stats?.estimatedTimeSavedMs ?? 0
          });
        }
      })
      .catch(() => {});

    const handleAdBlockStatsUpdated = (stats: { blockedCount?: number; blockedHostsCount?: number; protectedPagesCount?: number; estimatedBytesSaved?: number; estimatedTimeSavedMs?: number }) => {
      setAdBlockStats({
        blockedCount: stats?.blockedCount ?? 0,
        blockedHostsCount: stats?.blockedHostsCount ?? 0,
        protectedPagesCount: stats?.protectedPagesCount ?? 0,
        estimatedBytesSaved: stats?.estimatedBytesSaved ?? 0,
        estimatedTimeSavedMs: stats?.estimatedTimeSavedMs ?? 0
      });
    };

    ipcRenderer.on('adblock-stats-updated', handleAdBlockStatsUpdated);

    return () => {
      isMounted = false;
      ipcRenderer.removeListener('adblock-stats-updated', handleAdBlockStatsUpdated);
    };
  }, []);

  useEffect(() => {
    if (isPrivateMode) {
      setReleaseNotice(DEFAULT_HOME_RELEASE_NOTICE);
      setIsReleaseNoticeVisible(false);
      return;
    }

    const desktopBridge = getDesktopBridge();
    if (!desktopBridge) {
      return;
    }

    let cancelled = false;

    desktopBridge.invoke<Partial<HomeReleaseNotice>>('get-release-info')
      .then((result) => {
        if (cancelled) {
          return;
        }

        const nextNotice: HomeReleaseNotice = {
          checking: false,
          currentVersion: result.currentVersion || DEFAULT_HOME_RELEASE_NOTICE.currentVersion,
          latestVersion: result.latestVersion || null,
          hasUpdate: !!result.hasUpdate,
          releaseUrl: result.releaseUrl || null,
          releaseName: result.releaseName || null,
          publishedAt: result.publishedAt || null,
          error: result.error || null,
          message: result.message || ''
        };

        const dismissedVersion = localStorage.getItem(HOME_RELEASE_NOTICE_DISMISS_KEY);
        setReleaseNotice(nextNotice);
        setIsReleaseNoticeVisible(nextNotice.hasUpdate && nextNotice.latestVersion !== dismissedVersion);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setReleaseNotice(DEFAULT_HOME_RELEASE_NOTICE);
        setIsReleaseNoticeVisible(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isPrivateMode]);

  const handleKeyboardInput = (char: string) => {
    setQuery(prev => prev + char);
  };

  const handleBackspace = () => {
    setQuery(prev => prev.slice(0, -1));
  };

  const handleLensClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ipcRenderer = getDesktopBridge();
      if (ipcRenderer && 'path' in file && typeof (file as File & { path?: string }).path === 'string') {
        try {
          const copied = await ipcRenderer.invoke<boolean>('copy-image-from-path', (file as File & { path: string }).path);
          if (copied) {
            const targetUrl = 'https://www.perplexity.ai/search?q=vyhľadaj%20mi%20info%20o%20tomto%20obrázku';
            onSearch(targetUrl);
          }
        } catch (err) {
          console.error('Failed to copy image:', err);
        }
      }
    }
  };

  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isAddBookmarkOpen, setIsAddBookmarkOpen] = useState(false);
  const [tempImgUrl, setTempImgUrl] = useState(theme.backgroundImage);
  const [tempProfilePic, setTempProfilePic] = useState(currentUser?.profilePic || '');
  const [rotatingBgIndex, setRotatingBgIndex] = useState(() => Math.floor(Math.random() * ROTATING_HOMEPAGE_BGS.length));
  const [displayedBackgroundImage, setDisplayedBackgroundImage] = useState(() => theme.backgroundImage || ROTATING_HOMEPAGE_BGS[rotatingBgIndex]);
  const [incomingBackgroundImage, setIncomingBackgroundImage] = useState<string | null>(null);
  const [isBackgroundTransitionVisible, setIsBackgroundTransitionVisible] = useState(false);

  const [newBmTitle, setNewBmTitle] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) onSearch(query);
  };

  const handleSetBg = (url: string) => {
    onUpdateTheme({ backgroundImage: url });
  };

  const handleAddBm = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBmTitle && newBmUrl) {
      onAddBookmark(newBmTitle, newBmUrl);
      setNewBmTitle('');
      setNewBmUrl('');
      setIsAddBookmarkOpen(false);
    }
  };

  const handleApplyProfilePic = () => {
    onUpdateProfile({ profilePic: tempProfilePic });
  };

  const handleDismissReleaseNotice = () => {
    if (releaseNotice.latestVersion) {
      localStorage.setItem(HOME_RELEASE_NOTICE_DISMISS_KEY, releaseNotice.latestVersion);
    }

    setIsReleaseNoticeVisible(false);
  };

  const handleOpenReleaseNotice = async () => {
    const targetUrl = releaseNotice.releaseUrl;
    if (!targetUrl) {
      return;
    }

    const desktopBridge = getDesktopBridge();
    if (desktopBridge) {
      try {
        await desktopBridge.invoke('open-external-url', targetUrl);
        return;
      } catch (_error) {}
    }

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    setTempImgUrl(theme.backgroundImage);
  }, [theme.backgroundImage]);

  useEffect(() => {
    if (theme.backgroundImage) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRotatingBgIndex((prev) => (prev + 1) % ROTATING_HOMEPAGE_BGS.length);
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [theme.backgroundImage]);

  const homepageBackgroundImage = theme.backgroundImage || ROTATING_HOMEPAGE_BGS[rotatingBgIndex];
  const PRESET_BGS = ['', ...ROTATING_HOMEPAGE_BGS];
  const getBackgroundLayerStyle = (image: string | null) => ({
    backgroundImage: image ? `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.3)), url(${image})` : 'none',
    backgroundPosition: 'center',
    backgroundSize: 'cover'
  });

  useEffect(() => {
    if (!homepageBackgroundImage || homepageBackgroundImage === displayedBackgroundImage) {
      return;
    }

    let cancelled = false;
    let frameId = 0;
    let timeoutId = 0;

    const startTransition = () => {
      if (cancelled) {
        return;
      }

      setIncomingBackgroundImage(homepageBackgroundImage);
      setIsBackgroundTransitionVisible(false);

      frameId = window.requestAnimationFrame(() => {
        if (cancelled) {
          return;
        }

        setIsBackgroundTransitionVisible(true);
      });

      timeoutId = window.setTimeout(() => {
        if (cancelled) {
          return;
        }

        setDisplayedBackgroundImage(homepageBackgroundImage);
        setIncomingBackgroundImage(null);
        setIsBackgroundTransitionVisible(false);
      }, 1100);
    };

    const preloader = new Image();
    preloader.onload = startTransition;
    preloader.onerror = startTransition;
    preloader.src = homepageBackgroundImage;

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
    };
  }, [displayedBackgroundImage, homepageBackgroundImage]);

  return (
    <div
      className="flex flex-col h-full relative overflow-hidden"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.backgroundColor === '#f9f9fb' ? '#1c1c1e' : 'white'
      }}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div
          className="absolute inset-0"
          style={getBackgroundLayerStyle(displayedBackgroundImage)}
        />
        {incomingBackgroundImage && (
          <div
            className="absolute inset-0 transition-opacity duration-[1100ms] ease-in-out"
            style={{
              ...getBackgroundLayerStyle(incomingBackgroundImage),
              opacity: isBackgroundTransitionVisible ? 1 : 0
            }}
          />
        )}
      </div>
      <style>{`
        .ai-mode-btn {
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .ai-mode-btn:hover {
          color: #a78bfa;
          text-shadow: 0 0 8px rgba(139, 92, 246, 0.6);
          filter: drop-shadow(0 0 12px rgba(115, 96, 242, 0.4));
        }
        .search-bar-glow:focus-within {
          box-shadow: 0 0 25px rgba(255, 255, 255, 0.1);
          background-color: rgba(48, 49, 52, 0.95);
        }
        .baky-text {
          background: linear-gradient(135deg, #fff 0%, #cbd5e1 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .shortcut-item {
          transition: all 0.2s ease-in-out;
        }
        .shortcut-item:hover {
          background-color: rgba(255, 255, 255, 0.1);
          transform: translateY(-2px);
        }
        .remove-bm-btn {
          opacity: 0;
          transition: opacity 0.2s ease;
        }
        .shortcut-container:hover .remove-bm-btn {
          opacity: 1;
        }
        
        /* THEME SWITCH STYLES */
        .theme-switch {
          --toggle-size: 11px;
          --container-width: 5.625em;
          --container-height: 2.5em;
          --container-radius: 6.25em;
          --container-light-bg: #3D7EAE;
          --container-night-bg: #1D1F2C;
          --circle-container-diameter: 3.375em;
          --sun-moon-diameter: 2.125em;
          --sun-bg: #ECCA2F;
          --moon-bg: #C4C9D1;
          --spot-color: #959DB1;
          --circle-container-offset: calc((var(--circle-container-diameter) - var(--container-height)) / 2 * -1);
          --stars-color: #fff;
          --clouds-color: #F3FDFF;
          --back-clouds-color: #AACADF;
          --transition: .5s cubic-bezier(0, -0.02, 0.4, 1.25);
          --circle-transition: .3s cubic-bezier(0, -0.02, 0.35, 1.17);
        }

        .theme-switch, .theme-switch *, .theme-switch *::before, .theme-switch *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-size: var(--toggle-size);
        }

        .theme-switch__container {
          width: var(--container-width);
          height: var(--container-height);
          background-color: var(--container-light-bg);
          border-radius: var(--container-radius);
          overflow: hidden;
          cursor: pointer;
          box-shadow: 0em -0.062em 0.062em rgba(0, 0, 0, 0.25), 0em 0.062em 0.125em rgba(255, 255, 255, 0.94);
          transition: var(--transition);
          position: relative;
        }

        .theme-switch__container::before {
          content: "";
          position: absolute;
          z-index: 1;
          inset: 0;
          box-shadow: 0em 0.05em 0.187em rgba(0, 0, 0, 0.25) inset, 0em 0.05em 0.187em rgba(0, 0, 0, 0.25) inset;
          border-radius: var(--container-radius)
        }

        .theme-switch__checkbox {
          display: none;
        }

        .theme-switch__circle-container {
          width: var(--circle-container-diameter);
          height: var(--circle-container-diameter);
          background-color: rgba(255, 255, 255, 0.1);
          position: absolute;
          left: var(--circle-container-offset);
          top: var(--circle-container-offset);
          border-radius: var(--container-radius);
          box-shadow: inset 0 0 0 3.375em rgba(255, 255, 255, 0.1), 0 0 0 0.625em rgba(255, 255, 255, 0.1), 0 0 0 1.25em rgba(255, 255, 255, 0.1);
          display: flex;
          transition: var(--circle-transition);
          pointer-events: none;
        }

        .theme-switch__sun-moon-container {
          pointer-events: auto;
          position: relative;
          z-index: 2;
          width: var(--sun-moon-diameter);
          height: var(--sun-moon-diameter);
          margin: auto;
          border-radius: var(--container-radius);
          background-color: var(--sun-bg);
          box-shadow: 0.062em 0.062em 0.062em 0em rgba(254, 255, 239, 0.61) inset, 0em -0.062em 0.062em 0em #a1872a inset;
          filter: drop-shadow(0.062em 0.125em 0.125em rgba(0, 0, 0, 0.25)) drop-shadow(0em 0.062em 0.125em rgba(0, 0, 0, 0.25));
          overflow: hidden;
          transition: var(--transition);
        }

        .theme-switch__moon {
          transform: translateX(100%);
          width: 100%;
          height: 100%;
          background-color: var(--moon-bg);
          border-radius: inherit;
          box-shadow: 0.062em 0.062em 0.062em 0em rgba(254, 255, 239, 0.61) inset, 0em -0.062em 0.062em 0em #969696 inset;
          transition: var(--transition);
          position: relative;
        }

        .theme-switch__spot {
          position: absolute;
          top: 0.75em;
          left: 0.312em;
          width: 0.75em;
          height: 0.75em;
          border-radius: var(--container-radius);
          background-color: var(--spot-color);
          box-shadow: 0em 0.0312em 0.062em rgba(0, 0, 0, 0.25) inset;
        }

        .theme-switch__spot:nth-of-type(2) {
          width: 0.375em;
          height: 0.375em;
          top: 0.937em;
          left: 1.375em;
        }

        .theme-switch__spot:nth-last-of-type(3) {
          width: 0.25em;
          height: 0.25em;
          top: 0.312em;
          left: 0.812em;
        }

        .theme-switch__clouds {
          width: 1.25em;
          height: 1.25em;
          background-color: var(--clouds-color);
          border-radius: var(--container-radius);
          position: absolute;
          bottom: -0.625em;
          left: 0.312em;
          box-shadow: 0.937em 0.312em var(--clouds-color), -0.312em -0.312em var(--back-clouds-color), 1.437em 0.375em var(--clouds-color), 0.5em -0.125em var(--back-clouds-color), 2.187em 0 var(--clouds-color), 1.25em -0.062em var(--back-clouds-color), 2.937em 0.312em var(--clouds-color), 2em -0.312em var(--back-clouds-color), 3.625em -0.062em var(--clouds-color), 2.625em 0em var(--back-clouds-color), 4.5em -0.312em var(--clouds-color), 3.375em -0.437em var(--back-clouds-color), 4.625em -1.75em 0 0.437em var(--clouds-color), 4em -0.625em var(--back-clouds-color), 4.125em -2.125em 0 0.437em var(--clouds-color);
          transition: 0.5s cubic-bezier(0, -0.02, 0.4, 1.25);
        }

        .theme-switch__stars-container {
          position: absolute;
          color: var(--stars-color);
          top: -100%;
          left: 0.312em;
          width: 2.75em;
          height: auto;
          transition: var(--transition);
        }

        .theme-switch__checkbox:checked + .theme-switch__container {
          background-color: var(--container-night-bg);
          box-shadow: 0em -0.062em 0.062em rgba(0, 0, 0, 0.25), 0em 0.062em 0.125em rgba(255, 255, 255, 0.1);
        }

        .theme-switch__checkbox:checked + .theme-switch__container .theme-switch__circle-container {
          left: calc(100% - var(--circle-container-offset) - var(--circle-container-diameter));
        }

        .theme-switch__checkbox:checked + .theme-switch__container .theme-switch__moon {
          transform: translate(0);
        }

        .theme-switch__checkbox:checked + .theme-switch__container .theme-switch__clouds {
          bottom: -4.062em;
        }

        .theme-switch__checkbox:checked + .theme-switch__container .theme-switch__stars-container {
          top: 50%;
          transform: translateY(-50%);
        }
      `}</style>
      <nav className="flex justify-end items-center px-4 py-3 text-[13px] font-normal z-50">
        <div className="flex items-center gap-4 relative">
                    {/* ADVANCED THEME SWITCH */}
          <label className="theme-switch mt-0.5">
            <input
              type="checkbox"
              className="theme-switch__checkbox"
              checked={theme.backgroundColor === '#1a1b1e'}
              onChange={() => {
                const isLight = theme.backgroundColor === '#f9f9fb';
                onUpdateTheme({
                  backgroundColor: isLight ? '#1a1b1e' : '#f9f9fb',
                  headerColor: isLight ? '#25262b' : '#f0f0f4',
                  tabActiveColor: isLight ? '#2d2e34' : '#ffffff',
                });
              }}
            />
            <div className="theme-switch__container">
              <div className="theme-switch__circle-container">
                <div className="theme-switch__sun-moon-container">
                  <div className="theme-switch__moon">
                    <div className="theme-switch__spot"></div>
                    <div className="theme-switch__spot"></div>
                    <div className="theme-switch__spot"></div>
                  </div>
                </div>
              </div>
              <div className="theme-switch__stars-container">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 55" fill="none">
                  <path d="M12 21L14.4 25.8L19.2 28.2L14.4 30.6L12 35.4L9.6 30.6L4.8 28.2L9.6 25.8L12 21Z" fill="currentColor" />
                  <path d="M48 6L49.8 9.6L53.4 11.4L49.8 13.2L48 16.8L46.2 13.2L42.6 11.4L46.2 9.6L48 6Z" fill="currentColor" />
                  <path d="M96 24L97.8 27.6L101.4 29.4L97.8 31.2L96 34.8L94.2 31.2L90.6 29.4L94.2 27.6L96 24Z" fill="currentColor" />
                  <path d="M132 12L133.2 14.4L135.6 15.6L133.2 16.8L132 19.2L130.8 16.8L128.4 15.6L130.8 14.4L132 12Z" fill="currentColor" />
                </svg>
              </div>
              <div className="theme-switch__clouds"></div>
            </div>
          </label>
        </div>
      </nav>

      <div className="flex-1 flex flex-col items-center pt-[18vh] z-10 overflow-y-auto pb-20 no-scrollbar">
        <div className="w-full max-w-[989px] h-[148.003px] flex flex-col items-center justify-start mb-8 select-none">
          <div className="w-full h-[58px] flex items-center justify-center">
            <div className="flex items-center justify-center gap-5 w-full h-full">
              <img
                src={BAKY_LOGO}
                alt="Baky Browser"
                className="w-14 h-14 object-contain drop-shadow-2xl"
              />
              <h1
                className="text-[44px] leading-none font-extrabold tracking-tight text-white drop-shadow-2xl"
                style={{ textShadow: '0 6px 24px rgba(0, 0, 0, 0.45)' }}
              >
                Baky Browser
              </h1>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="w-[720px] max-w-[calc(100%-2rem)] h-[52px] mt-[40px] relative z-50 mx-auto">
            <div className={`relative rounded-[14px] border transition-all shadow-[0_8px_24px_rgba(15,23,42,0.08)] flex items-center h-[52px] w-full overflow-hidden ${theme.backgroundColor === '#f9f9fb' ? 'bg-white border-[#e7ebf0]' : 'bg-[#2d2e31]/85 border-white/10 search-bar-glow'}`}>

            <div className="pl-5 pr-3 h-full flex items-center">
              <img
                src={currentEngine.logo}
                className="w-6 h-6 object-contain"
                alt=""
              />
            </div>

            <input
              type="text"
              className={`flex-1 bg-transparent border-none outline-none pr-5 text-[15px] h-full ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-900 placeholder-[#7f8a99]' : 'text-white placeholder-white/40'}`}
              placeholder="Browse with Baky Browser"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            </div>

            {isKeyboardOpen && (
              <VirtualKeyboard
                onInput={handleKeyboardInput}
                onBackspace={handleBackspace}
                onClose={() => setIsKeyboardOpen(false)}
              />
            )}
          </form>
        </div>

        {!isPrivateMode && isReleaseNoticeVisible && releaseNotice.hasUpdate && (
          <div className="w-full max-w-[720px] px-4 -mt-1 mb-7">
            <div className={`relative overflow-hidden rounded-[22px] border backdrop-blur-xl shadow-[0_20px_60px_rgba(15,23,42,0.18)] ${
              theme.backgroundColor === '#f9f9fb'
                ? 'border-[#d7e6ff] bg-white/90'
                : 'border-[#4c5f87] bg-[#172032]/85'
            }`}>
              <div className="absolute inset-y-0 left-0 w-1.5 bg-[#2196F3]" />
              <div className="flex items-start justify-between gap-4 px-6 py-4">
                <div className="min-w-0">
                  <div className={`text-xs font-bold uppercase tracking-[0.2em] ${
                    theme.backgroundColor === '#f9f9fb' ? 'text-[#2f6fcb]' : 'text-[#8ec5ff]'
                  }`}>
                    Nová verzia
                  </div>
                  <div className={`mt-1 text-[17px] font-bold ${
                    theme.backgroundColor === '#f9f9fb' ? 'text-[#10233f]' : 'text-white'
                  }`}>
                    Baky Browser {releaseNotice.latestVersion ? `v${releaseNotice.latestVersion}` : ''}
                  </div>
                  <div className={`mt-1 text-sm ${
                    theme.backgroundColor === '#f9f9fb' ? 'text-[#4f6078]' : 'text-white/72'
                  }`}>
                    {releaseNotice.message || 'Na GitHube je dostupná novšia verzia Baky Browsera.'}
                  </div>
                  <div className={`mt-3 flex flex-wrap items-center gap-3 text-xs ${
                    theme.backgroundColor === '#f9f9fb' ? 'text-[#627289]' : 'text-white/55'
                  }`}>
                    <span>Aktuálne: v{releaseNotice.currentVersion}</span>
                    {releaseNotice.releaseName && <span>{releaseNotice.releaseName}</span>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDismissReleaseNotice}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                    theme.backgroundColor === '#f9f9fb'
                      ? 'bg-black/5 text-[#475467] hover:bg-black/10'
                      : 'bg-white/8 text-white/75 hover:bg-white/14'
                  }`}
                  title="Skryť oznámenie"
                >
                  <Icons.Close />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 px-6 pb-5">
                <button
                  type="button"
                  onClick={() => void handleOpenReleaseNotice()}
                  className="rounded-xl bg-[#2196F3] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1976d2]"
                >
                  Otvoriť stiahnutie
                </button>
                <button
                  type="button"
                  onClick={handleDismissReleaseNotice}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    theme.backgroundColor === '#f9f9fb'
                      ? 'bg-[#eef2f7] text-[#334155] hover:bg-[#e2e8f0]'
                      : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  Neskôr
                </button>
              </div>
            </div>
          </div>
        )}

        {!isPrivateMode && (
          <div className="w-full max-w-[640px] px-4 flex flex-wrap justify-center gap-4">
          {bookmarks.slice(0, 8).map((bm) => (
            <div key={bm.id} className="relative shortcut-container">
              <button
                onClick={() => onSearch(bm.url)}
                className="shortcut-item flex flex-col items-center gap-2 p-1.5 rounded-xl w-24 group"
              >
                <div className={`w-[56px] h-[56px] rounded-[14px] flex items-center justify-center text-xl font-bold backdrop-blur-md border relative overflow-hidden shadow-lg transition-all group-hover:scale-105 ${theme.backgroundColor === '#f9f9fb' ? 'bg-white/70 border-gray-200 group-hover:bg-white' : 'bg-white/10 border-white/5 group-hover:bg-white/15'}`}>
                  {bm.url.startsWith('baky://') ? (
                    <span className={`${theme.backgroundColor === '#f9f9fb' ? 'text-gray-900' : 'text-white'} text-lg font-black`}>B</span>
                  ) : (
                    <img
                      src={bm.favicon || `https://www.google.com/s2/favicons?sz=64&domain=${new URL(bm.url).hostname}`}
                      className="w-7 h-7 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?sz=64&domain=${new URL(bm.url).hostname}`;
                      }}
                    />
                  )}
                </div>
                <span className="mt-1 w-full truncate text-center text-[11px] font-semibold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
                  {bm.title}
                </span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveBookmark(bm.id);
                }}
                className="remove-bm-btn absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-xl transform transition-all hover:scale-110 z-20 border-2 border-[#202124]"
                title="Odstrániť záložku"
              >
                <Icons.Close />
              </button>
            </div>
          ))}

          <button
            onClick={() => setIsAddBookmarkOpen(true)}
            className="shortcut-item flex flex-col items-center gap-2 p-1.5 rounded-xl w-24 group"
          >
            <div className="w-[56px] h-[56px] bg-white/5 rounded-[14px] flex items-center justify-center text-xl font-bold backdrop-blur-md border border-white/10 group-hover:border-white/30 group-hover:bg-white/10 transition-all shadow-lg">
              <Icons.Plus />
            </div>
            <span className="mt-1 w-full truncate text-center text-[11px] font-semibold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)] group-hover:text-white">
              Pridať
            </span>
          </button>
          </div>
        )}
        <div className="mt-12 text-[13px] text-white/50 drop-shadow-md">
          Jazyk Baky Browser: <span className="text-blue-300 hover:underline cursor-pointer ml-1">Slovenčina</span>
        </div>
      </div>

      {!isPrivateMode && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 max-w-[calc(100%-8rem)]">
        <div className="flex flex-nowrap items-start justify-center gap-5 rounded-[18px] border border-white/10 bg-black/40 px-5 py-4 text-white shadow-[0_20px_50px_rgba(0,0,0,0.28)] backdrop-blur-[15px]">
          <div className="flex w-[126px] flex-col">
            <span className="text-[20px] font-black leading-none text-white">
              {formattedBlockedAdsCount}
            </span>
            <span className="mt-1.5 text-[11px] font-medium leading-4 text-white/70">
              Blokované reklamy
            </span>
          </div>

          <div className="flex w-[126px] flex-col">
            <span className="text-[20px] font-black leading-none text-white">
              {formattedDataSavedMb} MB
            </span>
            <span className="mt-1.5 text-[11px] font-medium leading-4 text-white/70">
              Ušetrené dáta
            </span>
          </div>

          <div className="flex w-[126px] flex-col">
            <span className="text-[20px] font-black leading-none text-white">
              {formattedTimeSavedMinutes} min
            </span>
            <span className="mt-1.5 text-[11px] font-medium leading-4 text-white/70">
              Ušetrený čas
            </span>
          </div>
        </div>
        </div>
      )}

      <button
        onClick={() => setIsCustomizing(true)}
        className="absolute bottom-8 right-8 p-3.5 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-md transition-all shadow-2xl hover:scale-110 z-20 group"
        title="Prispôsobiť pozadie"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
        </svg>
      </button>

      {false && isAuthModalOpen && (
        <AuthModal
          onClose={() => setIsAuthModalOpen(false)}
          onLogin={onLogin}
          onNavigate={onSearch}
        />
      )}

      {isAddBookmarkOpen && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#1c1c1e] border border-white/10 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">Nový odkaz</h3>
              <button onClick={() => setIsAddBookmarkOpen(false)} className="text-gray-400 hover:text-white">
                <Icons.Close />
              </button>
            </div>
            <form onSubmit={handleAddBm} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Názov</label>
                <input
                  type="text"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  value={newBmTitle}
                  onChange={(e) => setNewBmTitle(e.target.value)}
                  placeholder="napr. Google"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">URL adresa</label>
                <input
                  type="text"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  value={newBmUrl}
                  onChange={(e) => setNewBmUrl(e.target.value)}
                  placeholder="https://google.com"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm shadow-lg transition-all"
              >
                Pridať odkaz
              </button>
            </form>
          </div>
        </div>
      )}

      {isCustomizing && (
        <div className="absolute inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-[#1c1c1e] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 duration-500">
            <div className="p-8 max-h-[85vh] overflow-y-auto no-scrollbar">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-white tracking-tight">Vzhľad a Profil</h3>
                <button onClick={() => setIsCustomizing(false)} className="text-gray-400 hover:text-white transition-colors">
                  <Icons.Close />
                </button>
              </div>

              <div className="space-y-8">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-4">Galéria pozadí</label>
                  <div className="grid grid-cols-3 gap-3">
                    {PRESET_BGS.map((url, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSetBg(url)}
                        className={`h-24 rounded-xl bg-cover bg-center border-2 transition-all relative overflow-hidden group ${theme.backgroundImage === url ? 'border-blue-500 scale-[0.98] shadow-inner' : 'border-transparent hover:border-white/30'}`}
                        style={{
                          backgroundImage: `url(${url || ROTATING_HOMEPAGE_BGS[rotatingBgIndex]})`,
                          backgroundColor: '#2c2c2e'
                        }}
                      >
                        {!url && (
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                            <span className="text-[10px] text-white font-bold uppercase tracking-[0.18em]">Auto</span>
                          </div>
                        )}
                        {theme.backgroundImage === url && (
                          <div className="absolute inset-0 bg-blue-500/10 flex items-center justify-center">
                            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-3">Vlastné pozadie (URL)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-blue-500 transition-all text-white"
                      placeholder="Prilepte odkaz na obrázok..."
                      value={tempImgUrl}
                      onChange={(e) => setTempImgUrl(e.target.value)}
                    />
                    <button
                      onClick={() => handleSetBg(tempImgUrl)}
                      className="px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg active:scale-95"
                    >
                      Aplikovať
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5">
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-4">Téma lišty</label>
                  <div className="flex flex-wrap gap-4">
                    {[
                      { header: '#ffffff', tab: '#f9f9fb', name: 'White' },
                      { header: '#171717', tab: '#202124', name: 'Dark' },
                      { header: '#2c1a4d', tab: '#3d2b63', name: 'Purple' },
                      { header: '#1a365d', tab: '#2a4365', name: 'Navy' },
                      { header: '#1a472a', tab: '#22543d', name: 'Forest' },
                      { header: '#4a2b2b', tab: '#63171b', name: 'Wine' },
                    ].map((c) => (
                      <button
                        key={c.header}
                        onClick={() => onUpdateTheme({ headerColor: c.header, tabActiveColor: c.tab })}
                        className={`flex flex-col border-2 rounded-xl overflow-hidden w-16 h-12 transition-all ${theme.headerColor === c.header ? 'border-blue-500 scale-110 shadow-lg' : 'border-transparent hover:scale-105'}`}
                      >
                        <div className="h-1/3 w-full" style={{ backgroundColor: c.header }}></div>
                        <div className="flex-1 w-full" style={{ backgroundColor: c.tab }}></div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-10 flex justify-end">
                <button
                  onClick={() => setIsCustomizing(false)}
                  className="px-8 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-bold transition-all"
                >
                  Hotovo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {false && isAccountSettingsOpen && currentUser && (
        <AccountSettings
          onClose={() => setIsAccountSettingsOpen(false)}
          currentUser={currentUser}
          onUpdateProfile={onUpdateProfile}
          onUpdateTheme={onUpdateTheme}
          onLogout={onLogout}
        />
      )}
    </div>
  );
};

export default HomeView;




