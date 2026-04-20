import React, { useEffect, useState } from 'react';
import { BrowserTheme, PermissionSettings, SearchEngine, SecurityLevel, User } from '../types';
import { Icons, SEARCH_ENGINES } from '../constants';
import { getDesktopBridge } from '../electronBridge';

interface AccountSettingsProps {
  onClose: () => void;
  currentUser: User;
  theme: BrowserTheme;
  currentSearchEngine: SearchEngine;
  currentSecurityLevel: SecurityLevel;
  currentPermissions: PermissionSettings;
  availableSearchEngines?: SearchEngine[];
  currentPerformanceMode: 'eco' | 'normal' | 'turbo';
  onUpdateSearchEngine: (engine: SearchEngine) => void;
  onUpdateSecurityLevel: (level: SecurityLevel) => void;
  onUpdatePermissions: (updates: Partial<PermissionSettings>) => void;
  onUpdatePerformanceMode: (mode: 'eco' | 'normal' | 'turbo') => void;
  onUpdateProfile: (updates: Partial<User>) => void;
  onUpdateTheme: (updates: Partial<BrowserTheme>) => void;
  onLogout: () => void;
  onOpenPrivacyPolicy: () => void;
}

type Section = 'general' | 'search' | 'appearance' | 'privacy';

type ReleaseStatus = {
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

const SECURITY_LEVELS: Array<{
  id: SecurityLevel;
  title: string;
  description: string;
  bullets: string[];
}> = [
  {
    id: 'standard',
    title: 'Štandard',
    description: 'Všetky funkcie prehliadača a webových stránok sú povolené.',
    bullets: []
  },
  {
    id: 'safer',
    title: 'Bezpečnejší',
    description: 'Vypína webové funkcie, ktoré bývajú nebezpečné. Niektoré stránky preto môžu fungovať obmedzene.',
    bullets: [
      'JavaScript je vypnutý na stránkach bez HTTPS.',
      'Niektoré písma a matematické symboly sú vypnuté.',
      'Zvuk, video a WebGL sa spúšťajú až po tvojom kliknutí.'
    ]
  },
  {
    id: 'safest',
    title: 'Najbezpečnejší',
    description: 'Povoľuje len funkcie potrebné pre statické stránky a základné služby. Tieto zmeny ovplyvňujú obrázky, médiá aj skripty.',
    bullets: [
      'JavaScript je predvolene vypnutý na všetkých stránkach.',
      'Niektoré písma, ikony, matematické symboly a obrázky sú vypnuté.',
      'Zvuk, video a WebGL sa spúšťajú až po tvojom kliknutí.'
    ]
  }
];

const DEFAULT_RELEASE_STATUS: ReleaseStatus = {
  checking: false,
  currentVersion: '—',
  latestVersion: null,
  hasUpdate: false,
  releaseUrl: null,
  releaseName: null,
  publishedAt: null,
  error: null,
  message: 'Skontroluj GitHub Releases a zistíš, či je dostupná novšia verzia Baky Browsera.'
};

const formatReleaseDate = (value: string | null) => {
  if (!value) {
    return 'Neznámy dátum';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return 'Neznámy dátum';
  }

  return new Intl.DateTimeFormat('sk-SK', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
};

const AccountSettings: React.FC<AccountSettingsProps> = ({
  onClose,
  currentUser,
  theme,
  currentSearchEngine,
  currentSecurityLevel,
  currentPermissions,
  availableSearchEngines,
  currentPerformanceMode,
  onUpdateSearchEngine,
  onUpdateSecurityLevel,
  onUpdatePermissions,
  onUpdatePerformanceMode,
  onUpdateTheme,
  onLogout,
  onOpenPrivacyPolicy
}) => {
  const [activeSection, setActiveSection] = useState<Section>('general');
  const [isWipingEverything, setIsWipingEverything] = useState(false);
  const [isRegisteringDefaultBrowser, setIsRegisteringDefaultBrowser] = useState(false);
  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatus>(DEFAULT_RELEASE_STATUS);

  const isLight = theme.backgroundColor === '#f9f9fb';
  const searchEngineOptions = availableSearchEngines?.length
    ? availableSearchEngines
    : (Object.keys(SEARCH_ENGINES) as SearchEngine[]);

  const shellClass = isLight ? 'bg-white text-gray-900' : 'bg-[#202124] text-[#e8eaed]';
  const cardClass = isLight ? 'bg-white border border-gray-200 shadow-sm' : 'bg-[#292a2d] border border-[#3c4043]';

  const getIpcRenderer = () => getDesktopBridge();

  const sendPrivacyAction = (channel: 'clear-data' | 'clear-browsing-data', value?: 'cookies') => {
    const desktopBridge = getIpcRenderer();
    if (!desktopBridge) {
      return;
    }

    if (value) {
      desktopBridge.send(channel, value);
      return;
    }

    desktopBridge.send(channel);
  };

  const loadReleaseInfo = async () => {
    const desktopBridge = getIpcRenderer();
    if (!desktopBridge) {
      setReleaseStatus({
        ...DEFAULT_RELEASE_STATUS,
        error: 'Mimo desktop verzie nie je možné kontrolovať vydania.',
        message: 'GitHub kontrola verzií je dostupná len v desktopovej verzii Baky Browsera.'
      });
      return;
    }

    setReleaseStatus((current) => ({
      ...current,
      checking: true,
      error: null,
      message: 'Kontrolujem najnovšie vydanie na GitHube...'
    }));

    try {
      const result = await desktopBridge.invoke<Partial<ReleaseStatus>>('get-release-info');
      setReleaseStatus({
        checking: false,
        currentVersion: result.currentVersion || DEFAULT_RELEASE_STATUS.currentVersion,
        latestVersion: result.latestVersion || null,
        hasUpdate: !!result.hasUpdate,
        releaseUrl: result.releaseUrl || null,
        releaseName: result.releaseName || null,
        publishedAt: result.publishedAt || null,
        error: result.error || null,
        message: result.message || DEFAULT_RELEASE_STATUS.message
      });
    } catch (_error) {
      setReleaseStatus({
        ...DEFAULT_RELEASE_STATUS,
        checking: false,
        error: 'Nepodarilo sa načítať informácie o vydaniach.',
        message: 'GitHub Releases sa momentálne nepodarilo skontrolovať.'
      });
    }
  };

  useEffect(() => {
    if (activeSection !== 'general') {
      return;
    }

    void loadReleaseInfo();
  }, [activeSection]);

  const clearRendererStorage = async () => {
    try {
      localStorage.clear();
    } catch (_error) {}

    try {
      sessionStorage.clear();
    } catch (_error) {}

    if ('caches' in window) {
      try {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key)));
      } catch (_error) {}
    }

    if (typeof indexedDB !== 'undefined') {
      try {
        const idbFactory = indexedDB as IDBFactory & {
          databases?: () => Promise<Array<{ name?: string }>>;
        };

        if (typeof idbFactory.databases === 'function') {
          const databases = await idbFactory.databases();
          await Promise.all(
            (databases || []).map((database) => {
              if (!database?.name) {
                return Promise.resolve();
              }

              return new Promise<void>((resolve) => {
                const request = indexedDB.deleteDatabase(database.name!);
                request.onsuccess = () => resolve();
                request.onerror = () => resolve();
                request.onblocked = () => resolve();
              });
            })
          );
        }
      } catch (_error) {}
    }
  };

  const handleWipeEverything = async () => {
    const confirmed = window.confirm(
      'Naozaj chceš zmazať všetko po sebe?\n\nVymažú sa cookies, prihlásenia, vyrovnávacia pamäť a lokálne dáta Baky Browsera.'
    );

    if (!confirmed) {
      return;
    }

    const desktopBridge = getIpcRenderer();
    if (!desktopBridge) {
      return;
    }

    setIsWipingEverything(true);

    try {
      await desktopBridge.invoke('wipe-browser-data');
      await clearRendererStorage();
      window.location.reload();
    } catch (_error) {
      setIsWipingEverything(false);
      window.alert('Nepodarilo sa vymazať všetko. Skús to ešte raz.');
    }
  };

  const handleSetAsDefaultBrowser = async () => {
    const desktopBridge = getIpcRenderer();
    if (!desktopBridge) {
      return;
    }

    setIsRegisteringDefaultBrowser(true);

    try {
      const result = await desktopBridge.invoke<{
        supported?: boolean;
        registered?: boolean;
        settingsOpened?: boolean;
      }>('set-as-default-browser');

      if (!result?.supported) {
        window.alert('Táto funkcia je dostupná len vo Windows verzii Baky Browsera.');
        return;
      }

      if (!result?.registered) {
        window.alert('Nepodarilo sa zaregistrovať Baky Browser vo Windowse ako prehliadač.');
        return;
      }

      if (result.settingsOpened) {
        window.alert('Baky Browser je zaregistrovaný vo Windowse. Dokonči výber v otvorených nastaveniach Predvolené aplikácie.');
        return;
      }

      window.alert('Baky Browser je zaregistrovaný vo Windowse ako prehliadač.');
    } catch (_error) {
      window.alert('Nepodarilo sa nastaviť Baky Browser ako predvolený prehliadač.');
    } finally {
      setIsRegisteringDefaultBrowser(false);
    }
  };


  const handleOpenReleasePage = async () => {
    const releaseUrl = releaseStatus.releaseUrl;
    if (!releaseUrl) {
      return;
    }

    const desktopBridge = getIpcRenderer();

    try {
      if (desktopBridge) {
        await desktopBridge.invoke('open-external-url', releaseUrl);
        return;
      }

      window.open(releaseUrl, '_blank', 'noopener,noreferrer');
    } catch (_error) {
      window.alert('Nepodarilo sa otvoriť stránku s vydaniami.');
    }
  };

  const SidebarButton = ({ id, label, icon }: { id: Section; label: string; icon: React.ReactNode }) => (
    <button
      onClick={() => setActiveSection(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
        activeSection === id
          ? (isLight ? 'bg-blue-50 text-blue-700' : 'bg-blue-500/10 text-blue-300')
          : (isLight ? 'text-gray-700 hover:bg-gray-100' : 'text-gray-300 hover:bg-white/5')
      }`}
    >
      <div className="w-4 h-4 flex items-center justify-center">{icon}</div>
      <span>{label}</span>
    </button>
  );

  const SectionCard = ({
    title,
    description,
    children,
    className = ''
  }: {
    title: string;
    description?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
  }) => (
    <div className={`rounded-2xl p-5 ${cardClass} ${className}`}>
      <div className="mb-4">
        <h3 className="text-base font-semibold">{title}</h3>
        {description && (
          <div className={`mt-1 text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>{description}</div>
        )}
      </div>
      {children}
    </div>
  );

  const ToggleSwitch = ({
    checked,
    onToggle,
    disabled = false
  }: {
    checked: boolean;
    onToggle: () => void;
    disabled?: boolean;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={onToggle}
      className={`group relative flex h-[30px] w-[60px] items-center overflow-hidden rounded-[20px] border-[4px] border-transparent transition-all duration-300 shadow-[inset_0_0_10px_0_rgba(0,0,0,0.25)] ${
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
      } ${checked ? 'bg-[#2196F3]' : 'bg-[lightgray]'}`}
    >
      <span
        className={`block h-full w-full rounded-[20px] bg-white shadow-[0_0_10px_3px_rgba(0,0,0,0.25)] transition-transform duration-300 ${
          checked ? 'translate-x-[30px]' : '-translate-x-[30px]'
        } ${disabled ? '' : 'group-active:translate-x-0'}`}
      />
    </button>
  );

  const PermissionRow = ({
    title,
    description,
    checked,
    onToggle,
    activeLabel = 'Blokované',
    inactiveLabel = 'Povolené',
    disabled = false
  }: {
    title: string;
    description: string;
    checked: boolean;
    onToggle: () => void;
    activeLabel?: string;
    inactiveLabel?: string;
    disabled?: boolean;
  }) => (
    <div
      className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-4 ${
        isLight ? 'border-gray-200' : 'border-[#3c4043]'
      } ${disabled ? 'opacity-70' : ''}`}
    >
      <div className="min-w-0">
        <div className="font-medium">{title}</div>
        <div className={`mt-1 text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>{description}</div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span
          className={`text-xs font-semibold uppercase tracking-[0.08em] ${
            checked ? 'text-[#2196F3]' : (isLight ? 'text-gray-400' : 'text-gray-500')
          }`}
        >
          {checked ? activeLabel : inactiveLabel}
        </span>
        <ToggleSwitch checked={checked} onToggle={onToggle} disabled={disabled} />
      </div>
    </div>
  );

  const releaseCardTone = releaseStatus.error
    ? (isLight ? 'border-red-200 bg-red-50' : 'border-red-500/30 bg-red-500/10')
    : releaseStatus.hasUpdate
      ? (isLight ? 'border-emerald-200 bg-emerald-50' : 'border-emerald-500/30 bg-emerald-500/10')
      : (isLight ? 'border-gray-200 bg-gray-50' : 'border-[#3c4043] bg-white/5');

  return (
    <div className={`fixed inset-0 z-[1000] flex ${shellClass}`} style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
      <aside className={`w-[260px] flex-shrink-0 border-r px-4 py-5 ${isLight ? 'border-gray-200 bg-[#f8f9fb]' : 'border-[#303236] bg-[#1b1c1f]'}`}>
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={onClose}
            className={`w-9 h-9 rounded-full flex items-center justify-center ${isLight ? 'hover:bg-gray-200 text-gray-700' : 'hover:bg-white/10 text-gray-300'}`}
          >
            <Icons.Back />
          </button>
          <div>
            <div className="text-sm font-semibold">Nastavenia</div>
            <div className={`text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>Baky Browser</div>
          </div>
        </div>

        <nav className="space-y-2">
          <SidebarButton id="general" label="Všeobecné" icon={<Icons.Settings />} />
          <SidebarButton id="search" label="Vyhľadávač" icon={<Icons.Search />} />
          <SidebarButton id="appearance" label="Vzhľad" icon={<Icons.Star />} />
          <SidebarButton id="privacy" label="Súkromie a bezpečnosť" icon={<Icons.Shield />} />
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto px-8 py-7">
        <div className="max-w-[820px] mx-auto space-y-6" data-settings-content="true">
          {activeSection === 'general' && (
            <>
              <SectionCard title="Profil prehliadača" description="Základné informácie o profile, ktorý práve používaš.">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-lg font-semibold">{currentUser.username}</div>
                    <div className={`text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>{currentUser.email}</div>
                  </div>
                  <button
                    onClick={onLogout}
                    className={`px-4 py-2 rounded-xl text-sm font-medium ${isLight ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-red-500/10 text-red-300 hover:bg-red-500/20'}`}
                  >
                    Odhlásiť sa
                  </button>
                </div>
              </SectionCard>

              <SectionCard title="Výkon" description="Určuje, ako agresívne má Baky Browser využívať výkon zariadenia.">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'eco' as const, title: 'Eco', body: 'Šetrí batériu a výkon.' },
                    { id: 'normal' as const, title: 'Normal', body: 'Vyvážený režim.' },
                    { id: 'turbo' as const, title: 'Turbo', body: 'Maximálny výkon.' }
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => onUpdatePerformanceMode(mode.id)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        currentPerformanceMode === mode.id
                          ? (isLight ? 'border-blue-500 bg-blue-50' : 'border-blue-500 bg-blue-500/10')
                          : (isLight ? 'border-gray-200 hover:bg-gray-50' : 'border-[#3c4043] hover:bg-white/5')
                      }`}
                    >
                      <div className="font-semibold">{mode.title}</div>
                      <div className={`mt-1 text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>{mode.body}</div>
                    </button>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="Predvolený prehliadač" description="Zaregistruje Baky Browser vo Windowse pre odkazy http, https a HTML súbory.">
                <div className="flex items-center justify-between gap-4">
                  <div className={`text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    Windows potom uvidí Baky Browser medzi prehliadačmi a otvorí sa aj výber predvoleného prehliadača.
                  </div>
                  <button
                    onClick={handleSetAsDefaultBrowser}
                    disabled={isRegisteringDefaultBrowser}
                    className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${
                      isRegisteringDefaultBrowser
                        ? (isLight ? 'bg-gray-100 text-gray-400' : 'bg-white/10 text-gray-500')
                        : 'bg-[#2196F3] text-white hover:bg-[#1976d2]'
                    }`}
                  >
                    {isRegisteringDefaultBrowser ? 'Pripravujem...' : 'Nastaviť vo Windowse'}
                  </button>
                </div>
              </SectionCard>

              <SectionCard title="Nová verzia z GitHubu" description="Skontroluje najnovšie vydanie v repozitári a otvorí stránku so stiahnutím.">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className={`rounded-xl border px-4 py-3 ${isLight ? 'border-gray-200 bg-gray-50' : 'border-[#3c4043] bg-white/5'}`}>
                      <div className={`text-xs uppercase tracking-wide ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>Aktuálna verzia</div>
                      <div className="mt-1 font-semibold">v{releaseStatus.currentVersion}</div>
                    </div>
                    <div className={`rounded-xl border px-4 py-3 ${isLight ? 'border-gray-200 bg-gray-50' : 'border-[#3c4043] bg-white/5'}`}>
                      <div className={`text-xs uppercase tracking-wide ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>Najnovšie vydanie</div>
                      <div className="mt-1 font-semibold">
                        {releaseStatus.latestVersion ? `v${releaseStatus.latestVersion}` : 'Zatiaľ neznáme'}
                      </div>
                    </div>
                  </div>

                  <div className={`rounded-xl border px-4 py-3 ${releaseCardTone}`}>
                    <div className="font-semibold">
                      {releaseStatus.checking
                        ? 'Kontrolujem vydania'
                        : releaseStatus.hasUpdate
                          ? 'Je dostupná novšia verzia'
                          : releaseStatus.error
                            ? 'Kontrola zlyhala'
                            : 'Stav vydaní'}
                    </div>
                    <div className={`mt-1 text-sm ${releaseStatus.error ? (isLight ? 'text-red-700' : 'text-red-200') : (isLight ? 'text-gray-600' : 'text-gray-300')}`}>
                      {releaseStatus.message}
                    </div>
                    <div className={`mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                      <div>
                        <span className="font-semibold">Release:</span>{' '}
                        {releaseStatus.releaseName || 'Neznáme'}
                      </div>
                      <div>
                        <span className="font-semibold">Publikované:</span>{' '}
                        {formatReleaseDate(releaseStatus.publishedAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => void loadReleaseInfo()}
                      disabled={releaseStatus.checking}
                      className={`px-4 py-2 rounded-xl text-sm font-medium ${
                        releaseStatus.checking
                          ? (isLight ? 'bg-gray-100 text-gray-400' : 'bg-white/10 text-gray-500')
                          : 'bg-[#2196F3] text-white hover:bg-[#1976d2]'
                      }`}
                    >
                      {releaseStatus.checking ? 'Kontrolujem...' : 'Skontrolovať znova'}
                    </button>

                    <button
                      onClick={() => void handleOpenReleasePage()}
                      disabled={!releaseStatus.releaseUrl}
                      className={`px-4 py-2 rounded-xl text-sm font-medium ${
                        !releaseStatus.releaseUrl
                          ? (isLight ? 'bg-gray-100 text-gray-400' : 'bg-white/10 text-gray-500')
                          : (isLight ? 'bg-gray-900 text-white hover:bg-gray-800' : 'bg-white text-gray-900 hover:bg-gray-100')
                      }`}
                    >
                      {releaseStatus.hasUpdate ? 'Otvoriť stiahnutie' : 'Otvoriť release'}
                    </button>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {activeSection === 'search' && (
            <SectionCard title="Predvolený vyhľadávač" description="Používa sa v hornom vyhľadávacom poli aj na novej karte.">
              <div className="space-y-2">
                {searchEngineOptions.map((engineKey) => {
                  const engine = SEARCH_ENGINES[engineKey];
                  if (!engine) {
                    return null;
                  }

                  const isSelected = engineKey === currentSearchEngine;

                  return (
                    <button
                      key={engineKey}
                      onClick={() => onUpdateSearchEngine(engineKey as SearchEngine)}
                      className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 transition-colors ${
                        isSelected
                          ? (isLight ? 'border-blue-500 bg-blue-50' : 'border-blue-500 bg-blue-500/10')
                          : (isLight ? 'border-gray-200 hover:bg-gray-50' : 'border-[#3c4043] hover:bg-white/5')
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img src={engine.logo} alt="" className="w-5 h-5 object-contain" />
                        <span className="font-medium">{engine.name}</span>
                      </div>
                      <div className={`w-4 h-4 rounded-full border ${isSelected ? 'border-blue-500 bg-blue-500' : (isLight ? 'border-gray-300' : 'border-gray-500')}`} />
                    </button>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {activeSection === 'appearance' && (
            <SectionCard title="Vzhľad prehliadača" description="Farba okna a hornej lišty.">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => onUpdateTheme({
                    backgroundColor: '#f9f9fb',
                    headerColor: '#ffffff',
                    tabActiveColor: '#f9f9fb'
                  })}
                  className={`rounded-2xl border p-4 text-left ${
                    isLight ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="font-semibold text-gray-900">Svetlý motív</div>
                  <div className="mt-2 h-20 rounded-xl border border-gray-200 overflow-hidden bg-white">
                    <div className="h-6 bg-[#f1f3f4] border-b border-gray-200" />
                  </div>
                </button>

                <button
                  onClick={() => onUpdateTheme({
                    backgroundColor: '#1a1b1e',
                    headerColor: '#25262b',
                    tabActiveColor: '#2d2e34'
                  })}
                  className={`rounded-2xl border p-4 text-left ${
                    !isLight ? 'border-blue-500 bg-blue-500/10' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className={`${!isLight ? 'text-white' : 'text-gray-900'} font-semibold`}>Tmavý motív</div>
                  <div className="mt-2 h-20 rounded-xl border border-[#3c4043] overflow-hidden bg-[#202124]">
                    <div className="h-6 bg-[#2b2d31] border-b border-[#3c4043]" />
                  </div>
                </button>
              </div>
            </SectionCard>
          )}

          {activeSection === 'privacy' && (
            <>
              <SectionCard
                title="Bezpečnosť"
                description={
                  <div className="space-y-2">
                    <p>Úroveň bezpečnosti vypína vybrané webové funkcie, ktoré môžu ohroziť tvoju bezpečnosť a anonymitu.</p>
                    <p>Táto úroveň platí pre bežné aj súkromné okná.</p>
                  </div>
                }
              >
                <div className="space-y-3">
                  {SECURITY_LEVELS.map((level) => {
                    const isSelected = currentSecurityLevel === level.id;

                    return (
                      <button
                        key={level.id}
                        onClick={() => onUpdateSecurityLevel(level.id)}
                        className={`w-full rounded-2xl border px-5 py-4 text-left transition-colors ${
                          isSelected
                            ? (isLight ? 'border-[#7c3aed] bg-[#f4ecff]' : 'border-[#8b5cf6] bg-[#8b5cf6]/10')
                            : (isLight ? 'border-gray-200 hover:bg-gray-50' : 'border-[#3c4043] hover:bg-white/5')
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="text-base font-semibold">
                            {level.title}
                            {isSelected ? ' (Aktuálna úroveň)' : ''}
                          </div>
                          <div className={`w-4 h-4 rounded-full border ${isSelected ? 'border-[#7c3aed] bg-[#7c3aed]' : (isLight ? 'border-gray-300' : 'border-gray-500')}`} />
                        </div>
                        <p className={`mt-2 text-sm ${isLight ? 'text-gray-600' : 'text-gray-300'}`}>{level.description}</p>
                        {level.bullets.length > 0 && (
                          <div className={`mt-3 space-y-2 text-sm ${isLight ? 'text-gray-600' : 'text-gray-300'}`}>
                            {level.bullets.map((bullet) => (
                              <div key={bullet} className="flex items-start gap-2">
                                <span className="mt-[2px] text-[#7c3aed]">•</span>
                                <span>{bullet}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </SectionCard>

              <SectionCard
                title="Povolenia"
                description={
                  <div className="space-y-2">
                    <p>Prepínače určujú, čo má Baky Browser blokovať na všetkých stránkach.</p>
                    <button
                      type="button"
                      onClick={onOpenPrivacyPolicy}
                      className="font-semibold text-[#7c3aed] hover:text-[#6d28d9]"
                    >
                      Zistiť viac
                    </button>
                  </div>
                }
              >
                <div className="space-y-3">
                  <PermissionRow
                    title="Poloha"
                    description="Zablokuje webom prístup k polohe zariadenia."
                    checked={currentPermissions.blockLocation}
                    onToggle={() => onUpdatePermissions({ blockLocation: !currentPermissions.blockLocation })}
                  />
                  <PermissionRow
                    title="Kamera"
                    description="Zablokuje stránkam prístup ku kamere."
                    checked={currentPermissions.blockCamera}
                    onToggle={() => onUpdatePermissions({ blockCamera: !currentPermissions.blockCamera })}
                  />
                  <PermissionRow
                    title="Mikrofón"
                    description="Zablokuje stránkam prístup k mikrofónu."
                    checked={currentPermissions.blockMicrophone}
                    onToggle={() => onUpdatePermissions({ blockMicrophone: !currentPermissions.blockMicrophone })}
                  />
                  <PermissionRow
                    title="Výber výstupu zvuku"
                    description="Zablokuje stránkam zmenu zariadenia na prehrávanie zvuku."
                    checked={currentPermissions.blockSpeakerSelection}
                    onToggle={() => onUpdatePermissions({ blockSpeakerSelection: !currentPermissions.blockSpeakerSelection })}
                  />
                  <PermissionRow
                    title="Upozornenia"
                    description="Zablokuje webové upozornenia na všetkých stránkach."
                    checked={currentPermissions.blockNotifications}
                    onToggle={() => onUpdatePermissions({
                      blockNotifications: !currentPermissions.blockNotifications,
                      pauseNotificationsUntilRestart: false
                    })}
                  />
                  <PermissionRow
                    title="Pozastaviť upozornenia do reštartu Baky Browsera"
                    description={currentPermissions.blockNotifications
                      ? 'Upozornenia sú už globálne blokované, preto je táto voľba momentálne neaktívna.'
                      : 'Dočasne zastaví upozornenia až do ďalšieho spustenia Baky Browsera.'}
                    checked={currentPermissions.pauseNotificationsUntilRestart}
                    activeLabel="Pozastavené"
                    inactiveLabel="Vypnuté"
                    disabled={currentPermissions.blockNotifications}
                    onToggle={() => onUpdatePermissions({
                      pauseNotificationsUntilRestart: !currentPermissions.pauseNotificationsUntilRestart
                    })}
                  />
                  <PermissionRow
                    title="Automatické prehrávanie"
                    description="Zastaví automatické spúšťanie zvuku a videa, kým ich nespustíš ručne."
                    checked={currentPermissions.blockAutoplay}
                    onToggle={() => onUpdatePermissions({ blockAutoplay: !currentPermissions.blockAutoplay })}
                  />
                  <PermissionRow
                    title="Virtuálna realita"
                    description="Zablokuje žiadosti o prístup k VR a XR funkciám."
                    checked={currentPermissions.blockVirtualReality}
                    onToggle={() => onUpdatePermissions({ blockVirtualReality: !currentPermissions.blockVirtualReality })}
                  />
                </div>
              </SectionCard>

              <SectionCard title="Vymazať dáta" description="Rýchle čistenie webových dát prehliadača.">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => sendPrivacyAction('clear-data', 'cookies')}
                    className={`rounded-xl border px-4 py-4 text-left ${isLight ? 'border-gray-200 hover:bg-gray-50' : 'border-[#3c4043] hover:bg-white/5'}`}
                  >
                    <div className="font-semibold">Cookies a vyrovnávacia pamäť</div>
                    <div className={`mt-1 text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                      Odhlási weby a vyčistí vyrovnávaciu pamäť.
                    </div>
                  </button>
                  <button
                    onClick={() => sendPrivacyAction('clear-browsing-data')}
                    className={`rounded-xl border px-4 py-4 text-left ${isLight ? 'border-gray-200 hover:bg-gray-50' : 'border-[#3c4043] hover:bg-white/5'}`}
                  >
                    <div className="font-semibold">Všetko</div>
                    <div className={`mt-1 text-sm ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                      Vyčistí cookies, prihlásenia, vyrovnávaciu pamäť a lokálne webové dáta.
                    </div>
                  </button>
                </div>
              </SectionCard>

              <SectionCard
                title="Zmazať po mne všetko"
                description="Vymaže cookies, prihlásenia, vyrovnávaciu pamäť a lokálne dáta Baky Browsera."
                className={isLight ? 'border-red-200 bg-red-50/70' : 'border-red-500/20 bg-red-500/5'}
              >
                <button
                  onClick={handleWipeEverything}
                  disabled={isWipingEverything}
                  className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    isWipingEverything ? 'cursor-wait bg-red-300 text-white' : 'bg-red-600 text-white hover:bg-red-500'
                  }`}
                >
                  {isWipingEverything ? 'Mažem všetko...' : 'Zmazať po mne všetko'}
                </button>
                <p className={`mt-3 text-xs ${isLight ? 'text-red-700' : 'text-red-200/80'}`}>
                  Toto je tvrdé čistenie. Po dokončení sa prehliadač načíta nanovo.
                </p>
              </SectionCard>

              <SectionCard title="Ochrana súkromia" description="Pravidlá a informácie k súkromiu.">
                <button
                  onClick={onOpenPrivacyPolicy}
                  className={`rounded-xl border px-4 py-3 text-left ${isLight ? 'border-gray-200 hover:bg-gray-50' : 'border-[#3c4043] hover:bg-white/5'}`}
                >
                  Otvoriť zásady ochrany súkromia
                </button>
              </SectionCard>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default AccountSettings;
