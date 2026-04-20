
import React, { useState } from 'react';
import { BrowserState, Tab, SearchEngine, BrowserTheme } from '../types';
import { Icons, SEARCH_ENGINES, VIBER_WEB_URL, BAKY_LOGO, BAKY_CLOUD_LOGO } from '../constants';
import BookmarksBar from './BookmarksBar';

const SKIP_CLEAR_CONFIRM_KEY = 'baky_skip_clear_data_confirm';

interface HeaderProps {
  state: BrowserState;
  activeTab: Tab;
  setState: React.Dispatch<React.SetStateAction<BrowserState>>;
  isLeftPanelVisible: boolean;
  onToggleLeftPanel: () => void;
  addTab: (url?: string, isPrivate?: boolean, isViber?: boolean, vId?: number) => void;
  closeTab: (id: string, e?: React.MouseEvent) => void;
  navigateTo: (url: string) => void;
  toggleBookmark: () => void;
  onRemoveBookmark?: (id: string, e?: React.MouseEvent) => void;
  onRenameBookmark?: (id: string, newTitle: string) => void;
  theme: BrowserTheme;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onOpenNewWindow: () => void;
  onOpenPrivateWindow: () => void;
  onPrint: () => void;
  onZoom: (factor: number) => void;
  onClearData: () => void | Promise<void>;
  onExit: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
}

const Header: React.FC<HeaderProps> = ({
  state,
  activeTab,
  setState,
  isLeftPanelVisible,
  onToggleLeftPanel,
  addTab,
  closeTab,
  navigateTo,
  toggleBookmark,
  onRemoveBookmark,
  onRenameBookmark,
  theme,
  onBack,
  onForward,
  onReload,
  onOpenSettings,
  onOpenAuth,
  onOpenNewWindow,
  onOpenPrivateWindow,
  onPrint,
  onZoom,
  onClearData,
  onExit,
  onMinimize,
  onMaximize
}) => {
  const normalSearchEngines: SearchEngine[] = [
    SearchEngine.Google,
    SearchEngine.DuckDuckGo,
    SearchEngine.Startpage,
    SearchEngine.Bing,
    SearchEngine.Brave,
    SearchEngine.Perplexity
  ];
  const bakyCloudSearchEngines: SearchEngine[] = [
    SearchEngine.DuckDuckGo,
    SearchEngine.Startpage,
    SearchEngine.Brave
  ];
  const [addressValue, setAddressValue] = useState(activeTab.url === 'baky://home' ? '' : activeTab.url);
  const [isBrowserMenuOpen, setIsBrowserMenuOpen] = useState(false);
  const [isMainMenuOpen, setIsMainMenuOpen] = useState(false);
  const [isClearingData, setIsClearingData] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [skipClearConfirm, setSkipClearConfirm] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1.0);

  React.useEffect(() => {
    setAddressValue(activeTab.url === 'baky://home' ? '' : activeTab.url);
  }, [activeTab.url]);

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    setSkipClearConfirm(localStorage.getItem(SKIP_CLEAR_CONFIRM_KEY) === 'true');
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (addressValue.trim()) {
      navigateTo(addressValue);
    }
  };

  const isBookmarked = state.bookmarks?.some(b => b.url === activeTab.url) || false;
  const isWeb = activeTab.url.startsWith('http');
  const availableSearchEngines = activeTab.isPrivate || state.isPrivateMode
    ? bakyCloudSearchEngines
    : normalSearchEngines;
  const resolvedSearchEngine = availableSearchEngines.includes(state.searchEngine)
    ? state.searchEngine
    : availableSearchEngines[0];
  const currentEngine = SEARCH_ENGINES[resolvedSearchEngine as keyof typeof SEARCH_ENGINES] || SEARCH_ENGINES.DuckDuckGo;
  const lightHeaderTone = theme.headerColor === '#ffffff' ? '#e7e9ee' : theme.headerColor;
  const isBakyCloudWindow = state.isPrivateMode;
  const showBookmarkUi = !isBakyCloudWindow;
  const visibleTabCount = Math.max(state.tabs.length, 1);
  const tabWidth = `clamp(68px, calc((100% - 44px) / ${visibleTabCount}), 184px)`;
  const connectionIndicator = React.useMemo(() => {
    const currentUrl = (activeTab.url || '').trim().toLowerCase();

    if (currentUrl.startsWith('https://')) {
      return {
        colorClass: 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.65)]',
        title: 'Zabezpečené HTTPS pripojenie'
      };
    }

    if (currentUrl.startsWith('http://')) {
      return {
        colorClass: 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)]',
        title: 'Nezabezpečené HTTP pripojenie'
      };
    }

    return {
      colorClass: theme.backgroundColor === '#f9f9fb'
        ? 'bg-slate-300 shadow-[0_0_8px_rgba(148,163,184,0.35)]'
        : 'bg-slate-500 shadow-[0_0_8px_rgba(100,116,139,0.35)]',
      title: 'Interná alebo newebová stránka'
    };
  }, [activeTab.url, theme.backgroundColor]);
  const renderBakyCloudLogo = (boxClass = 'h-5 w-5', imageClass = 'h-3.5 w-3.5') => (
    <span className={`${boxClass} flex items-center justify-center rounded-md bg-white shadow-sm ring-1 ring-[#d9c2ff]`}>
      <img src={BAKY_CLOUD_LOGO} alt="" className={`${imageClass} object-contain`} />
    </span>
  );
  const handleClearData = async () => {
    if (isClearingData) {
      return;
    }

    setIsMainMenuOpen(false);
    setIsClearConfirmOpen(false);
    setIsClearingData(true);
    try {
      if (typeof window !== 'undefined') {
        if (skipClearConfirm) {
          localStorage.setItem(SKIP_CLEAR_CONFIRM_KEY, 'true');
        } else {
          localStorage.removeItem(SKIP_CLEAR_CONFIRM_KEY);
        }
      }

      await onClearData();
    } finally {
      setIsClearingData(false);
    }
  };

  const handleFireClick = () => {
    if (isClearingData) {
      return;
    }

    setIsMainMenuOpen(false);

    if (skipClearConfirm) {
      void handleClearData();
      return;
    }

    setIsClearConfirmOpen((previous) => !previous);
  };

  return (
    <header
      className={`flex flex-col select-none border-b z-[500] relative drag-region transition-all duration-700 ease-in-out backdrop-blur-xl ${theme.backgroundColor === '#f9f9fb' ? 'border-gray-300 bg-white/80 text-gray-800' : 'border-white/5 bg-black/20 text-[#e8eaed]'}`}
      style={{ WebkitAppRegion: 'drag' } as any}
    >
      {/* Tabs Row */}
      <div
        className="flex items-center gap-0.5 h-10 pr-[144px] relative transition-all duration-700 ease-in-out border-b border-black/5"
        style={{ backgroundColor: theme.backgroundColor === '#f9f9fb' ? lightHeaderTone : `${theme.headerColor}cc` }}
      >
        <div className="flex-1 flex items-center min-w-0 px-1 py-1 gap-0.5 overflow-hidden">
          {state.tabs.map(tab => (
            <div
              key={tab.id}
              onClick={() => setState(p => ({ ...p, activeTabId: tab.id }))}
              className={`
                relative flex items-center min-w-0 h-8 px-3 rounded-[9px] text-[13px] group transition-all mx-0.5 no-drag
                animate-in slide-in-from-left-3 fade-in duration-300
                ${tab.id === state.activeTabId
                  ? (theme.backgroundColor === '#f9f9fb' ? 'text-gray-900 z-10 shadow-sm border border-gray-200' : 'text-white z-10 shadow-md border border-white/5')
                  : (theme.backgroundColor === '#f9f9fb' ? 'text-gray-500 hover:bg-black/5' : 'text-gray-400 hover:bg-white/5 opacity-80')}
              `}
              style={{
                flex: `0 1 ${tabWidth}`,
                width: tabWidth,
                maxWidth: '184px',
                backgroundColor: tab.id === state.activeTabId
                  ? (theme.backgroundColor === '#f9f9fb' ? '#ffffff' : theme.tabActiveColor)
                  : 'transparent',
                WebkitAppRegion: 'no-drag'
              } as any}
            >
              <div className="flex items-center flex-1 min-w-0 pointer-events-none">
                <div className="w-4 h-4 mr-1.5 flex items-center justify-center">
                  {tab.url.startsWith('baky://') ? (
                    tab.isPrivate ? renderBakyCloudLogo('h-4 w-4', 'h-3 w-3') : <img src={BAKY_LOGO} className="w-4 h-4 object-contain" />
                  ) : tab.favicon ? (
                    <img src={tab.favicon} className="w-4 h-4 object-contain" />
                  ) : tab.isPrivate ? (
                    renderBakyCloudLogo('h-4 w-4', 'h-3 w-3')
                  ) : (
                    <div className="opacity-60"><Icons.Shield /></div>
                  )}
                </div>
                <span className={`truncate pr-4 font-semibold ${theme.backgroundColor === '#f9f9fb' && tab.id !== state.activeTabId ? 'text-gray-600' : ''}`}>{tab.title}</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); closeTab(tab.id, e); }}
                className={`absolute right-1.5 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity no-drag pointer-events-auto ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-black/5 text-gray-500' : 'hover:bg-white/10 text-gray-400'}`}
                style={{ WebkitAppRegion: 'no-drag' } as any}
              >
                <Icons.Close />
              </button>
            </div>
          ))}
          <button
            onClick={() => addTab()}
            className={`p-1.5 rounded-lg transition-colors ml-0.5 flex-shrink-0 no-drag pointer-events-auto ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-600 hover:bg-black/5' : 'text-gray-400 hover:bg-white/10'}`}
            style={{ WebkitAppRegion: 'no-drag' } as any}
          >
            <Icons.Plus />
          </button>
        </div>
      </div>

      {/* Toolbar Row */}
      <div
        className="flex items-center h-12 pl-0.5 pr-2 gap-1.5 relative transition-all duration-700 ease-in-out shadow-sm"
        style={{ backgroundColor: `${theme.tabActiveColor}cc` }}
      >
        <div className={`flex items-center gap-px no-drag ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-700' : 'text-gray-300'}`} style={{ WebkitAppRegion: 'no-drag' } as any}>
          <button
            onClick={onToggleLeftPanel}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${isLeftPanelVisible
              ? (theme.backgroundColor === '#f9f9fb' ? 'bg-black/5 text-gray-900' : 'bg-white/10 text-white')
              : (theme.backgroundColor === '#f9f9fb' ? 'hover:bg-black/5' : 'hover:bg-white/10')
              }`}
            title="Bočný panel"
          >
            <Icons.SidebarPanel />
          </button>
          <button onClick={onBack} className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-black/5' : 'hover:bg-white/10'}`} title="Späť"><Icons.Back /></button>
          <button onClick={onForward} className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-black/5' : 'hover:bg-white/10'}`} title="Vpred"><Icons.Forward /></button>
          <button onClick={onReload} className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-black/5' : 'hover:bg-white/10'} ${activeTab.isLoading ? 'animate-spin' : ''}`} title="Obnoviť"><Icons.Refresh /></button>
        </div>

        <div className="flex-1 min-w-0 px-2 no-drag" style={{ WebkitAppRegion: 'no-drag' } as any}>
        {/* PROMPT (Search Bar) */}
        <div className={`w-full flex items-center rounded-xl border focus-within:ring-2 focus-within:ring-blue-500/20 transition-all shadow-inner relative h-9 no-drag ${theme.backgroundColor === '#f9f9fb' ? 'bg-[#eef1f4] border-[#d9dee5]' : 'bg-[#202124] border-[#3c4043] focus-within:border-blue-500/50'}`} style={{ WebkitAppRegion: 'no-drag' } as any}>

          {/* Search Engine Selector - Minimalist Square Logo With Chevron */}
          <div className="relative flex items-center h-full pl-1">
            <button
              onClick={() => setIsBrowserMenuOpen(!isBrowserMenuOpen)}
              className={`flex items-center gap-1.5 px-2 h-7 rounded-xl transition-colors group no-drag ml-0.5 shadow-sm ${theme.backgroundColor === '#f9f9fb' ? 'bg-[#f7f7f8] border border-[#d4d8de] hover:bg-white' : 'bg-white/5 hover:bg-white/10 border border-white/5'}`}
              style={{ WebkitAppRegion: 'no-drag' } as any}
              title="Zmeniť vyhľadávač"
            >
              <img src={currentEngine.logo} className="w-4 h-4 object-contain" alt="" />
              <svg className={`w-2.5 h-2.5 text-gray-400 opacity-60 transition-transform ${isBrowserMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isBrowserMenuOpen && (
              <>
                <div className="fixed inset-0 z-[1001]" onClick={() => setIsBrowserMenuOpen(false)} />
                <div className={`absolute left-0 top-full mt-2 w-52 border rounded-lg shadow-2xl z-[1002] py-1 animate-in fade-in zoom-in duration-150 ${theme.backgroundColor === '#f9f9fb' ? 'bg-white border-gray-200 shadow-xl' : 'bg-[#2d2e31] border-[#3c4043]'}`}>
                  <div className={`px-3 py-1.5 text-[10px] uppercase tracking-wider font-bold border-b mb-1 ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-400 border-gray-100' : 'text-gray-500 border-[#3c4043]'}`}>Vybrať vyhľadávač</div>
                  {availableSearchEngines.map((e) => (
                    <button
                      key={e}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors ${theme.backgroundColor === '#f9f9fb' ? (resolvedSearchEngine === e ? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:bg-gray-50') : (resolvedSearchEngine === e ? 'text-blue-400 bg-blue-500/5' : 'text-gray-300 hover:bg-white/5')}`}
                      onClick={() => { setState(p => ({ ...p, searchEngine: e })); setIsBrowserMenuOpen(false); }}
                    >
                      <img src={SEARCH_ENGINES[e].logo} className="w-4 h-4 object-contain" />
                      <span className="flex-1 text-left">{SEARCH_ENGINES[e].name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-center h-full pl-1 pr-1.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${connectionIndicator.colorClass}`}
              title={connectionIndicator.title}
            />
          </div>

          <form onSubmit={handleSubmit} className="flex-1 flex items-center h-full">
            <input
              type="text"
              value={addressValue}
              onChange={(e) => setAddressValue(e.target.value)}
              placeholder="Browse with Baky Browser"
              className={`flex-1 bg-transparent border-none outline-none px-3 text-sm select-text h-full ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-900 placeholder-[#7a8391]' : 'text-[#e8eaed] placeholder-[#9aa0a6]'}`}
            />
            {showBookmarkUi && (
              <button type="button" onClick={toggleBookmark} className={`p-2 mr-1 rounded transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-black/5' : 'hover:bg-white/10'} ${isBookmarked ? 'text-yellow-500' : (theme.backgroundColor === '#f9f9fb' ? 'text-gray-400' : 'text-gray-400')}`}><Icons.Star /></button>
            )}
          </form>
        </div>
        </div>

        <div className="flex items-center gap-1 no-drag relative" style={{ WebkitAppRegion: 'no-drag' } as any}>
          {isClearConfirmOpen && (
            <>
              <div className="fixed inset-0 z-[1001]" onClick={() => setIsClearConfirmOpen(false)} />
              <div
                className={`absolute right-11 top-full mt-2 z-[1002] w-[300px] rounded-2xl border px-4 py-3 shadow-2xl ${theme.backgroundColor === '#f9f9fb' ? 'border-[#f1d0b0] bg-white text-gray-900' : 'border-[#6b4428] bg-[#1f1a17] text-[#f4ebe5]'}`}
              >
                <div className="text-sm font-semibold">Naozaj chcete odstrániť všetky stopy a údaje prehliadania?</div>
                <label className={`mt-3 flex items-center gap-2 text-xs ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-600' : 'text-[#d6c2b3]'}`}>
                  <input
                    type="checkbox"
                    checked={skipClearConfirm}
                    onChange={(event) => setSkipClearConfirm(event.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-[#d45500] focus:ring-[#d45500]"
                  />
                  <span>Nezobrazovať naďalej</span>
                </label>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setIsClearConfirmOpen(false)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-600 hover:bg-gray-100' : 'text-[#d6c2b3] hover:bg-white/10'}`}
                  >
                    Zrušiť
                  </button>
                  <button
                    onClick={() => { void handleClearData(); }}
                    disabled={isClearingData}
                    className="rounded-lg bg-[#d45500] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#b94800] disabled:cursor-wait disabled:opacity-70"
                  >
                    Áno
                  </button>
                </div>
              </div>
            </>
          )}
          <button
            onClick={handleFireClick}
            disabled={isClearingData}
            className={`p-2 rounded-md transition-all ${isClearingData ? 'cursor-wait opacity-70' : ''} ${theme.backgroundColor === '#f9f9fb' ? 'text-[#d45500] hover:bg-[#fff0e2]' : 'text-[#ff9b57] hover:bg-[#ff8a3d1a]'}`}
            title="Vymazať všetky údaje prehliadania"
          >
            <Icons.Fire />
          </button>
          <button onClick={() => setIsMainMenuOpen(!isMainMenuOpen)} className={`p-2 rounded-md transition-all ${theme.backgroundColor === '#f9f9fb' ? 'text-gray-700 hover:bg-black/5' : 'text-gray-300 hover:bg-white/10'}`}><Icons.Menu /></button>

          {isMainMenuOpen && (
            <>
              <div className="fixed inset-0 z-[1001]" onClick={() => setIsMainMenuOpen(false)} />
              <div className={`absolute right-0 top-full mt-2 w-72 border rounded-xl shadow-2xl py-2 z-[1002] animate-in fade-in zoom-in duration-150 text-sm ${theme.backgroundColor === '#f9f9fb' ? 'bg-white border-gray-200 text-gray-800 shadow-xl' : 'bg-[#202124] border-[#3c4043] text-gray-200'}`}>
                <button onClick={() => { setIsMainMenuOpen(false); onOpenNewWindow(); }} className={`w-full text-left px-4 py-2 flex items-center gap-3 transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-gray-100' : 'hover:bg-[#3c4043]'}`}><Icons.Devices /> <span>Nové okno</span></button>
                <button onClick={() => { setIsMainMenuOpen(false); addTab(); }} className={`w-full text-left px-4 py-2 flex items-center gap-3 transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-gray-100' : 'hover:bg-[#3c4043]'}`}><Icons.Plus /> <span>Nová karta</span></button>
                {!isBakyCloudWindow && (
                  <>
                    <button onClick={() => { setIsMainMenuOpen(false); onOpenPrivateWindow(); }} className={`w-full text-left px-4 py-2 flex items-center gap-3 transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-gray-100' : 'hover:bg-[#3c4043]'}`}>{renderBakyCloudLogo()} <span>Nové Baky Cloud okno</span></button>
                    <div className={`my-1 border-t ${theme.backgroundColor === '#f9f9fb' ? 'border-gray-100' : 'border-[#3c4043]'}`}></div>
                    {showBookmarkUi && (
                      <button onClick={() => { setIsMainMenuOpen(false); setState(p => ({ ...p, isSidebarOpen: true, sidebarMode: 'bookmarks' })); }} className={`w-full text-left px-4 py-2 flex items-center gap-3 transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-gray-100' : 'hover:bg-[#3c4043]'}`}><Icons.Star /> <span>Záložky</span></button>
                    )}
                  </>
                )}
                <div className={`my-1 border-t ${theme.backgroundColor === '#f9f9fb' ? 'border-gray-100' : 'border-[#3c4043]'}`}></div>
                <button onClick={() => { setIsMainMenuOpen(false); onOpenSettings(); }} className={`w-full text-left px-4 py-2 flex items-center gap-3 transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-gray-100' : 'hover:bg-[#3c4043]'}`}><Icons.Settings /> <span>Nastavenia</span></button>
                <button onClick={() => { setIsMainMenuOpen(false); onExit(); }} className={`w-full text-left px-4 py-2 flex items-center gap-3 text-red-400 transition-colors ${theme.backgroundColor === '#f9f9fb' ? 'hover:bg-red-50' : 'hover:bg-red-400/10'}`}><Icons.Close /> <span>Ukončiť</span></button>
              </div>
            </>
          )}
        </div>
      </div>

      {showBookmarkUi && (
        <BookmarksBar
          bookmarks={state.bookmarks}
          onNavigate={navigateTo}
          onRemove={onRemoveBookmark}
          onRename={onRenameBookmark}
          theme={theme}
        />
      )}

      {/* WINDOW CONTROLS */}
      <div
        className="absolute top-0 right-0 z-[10000] flex items-center h-8 pointer-events-auto no-drag"
        style={{ WebkitAppRegion: 'no-drag' } as any}
      >
        <button onClick={onMinimize} className="w-12 h-8 flex items-center justify-center hover:bg-white/10 transition-colors text-gray-400" title="Minimalizovať"><svg width="10" height="1"><rect width="10" height="1" fill="currentColor" /></svg></button>
        <button onClick={onMaximize} className="w-12 h-8 flex items-center justify-center hover:bg-white/10 transition-colors text-gray-400" title="Maximalizovať"><svg width="10" height="10"><rect x="1.5" y="1.5" width="7" height="7" stroke="currentColor" fill="none" /></svg></button>
        <button onClick={onExit} className="w-12 h-8 flex items-center justify-center hover:bg-[#e81123] hover:text-white transition-colors text-gray-400" title="Zavrieť"><svg width="10" height="10"><path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.2" fill="none" /></svg></button>
      </div>
    </header>
  );
};

export default Header;


