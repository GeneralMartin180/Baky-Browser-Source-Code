
export enum SearchEngine {
  Bing = 'Bing',
  Google = 'Google',
  DuckDuckGo = 'DuckDuckGo',
  Ahmia = 'Ahmia',
  Brave = 'Brave',
  Edge = 'Edge',
  Perplexity = 'Perplexity',
  Startpage = 'Startpage'
}

export type SecurityLevel = 'standard' | 'safer' | 'safest';

export interface PermissionSettings {
  blockLocation: boolean;
  blockCamera: boolean;
  blockMicrophone: boolean;
  blockSpeakerSelection: boolean;
  blockNotifications: boolean;
  pauseNotificationsUntilRestart: boolean;
  blockAutoplay: boolean;
  blockVirtualReality: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  profilePic?: string;
  preferences: {
    theme: BrowserTheme;
    history: HistoryItem[];
  };
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  favicon?: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  timestamp: number;
}

export interface Tab {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  isLoading: boolean;
  isPrivate: boolean;
  privatePartition?: string;
  isViber: boolean;
  viberSessionId?: number;
}

export interface BrowserTheme {
  backgroundColor: string;
  backgroundImage: string;
  headerColor: string;
  tabActiveColor: string;
}

export interface DownloadInfo {
  id: number;
  progress: number;
  status: 'progressing' | 'completed' | 'interrupted';
}

export interface BrowserState {
  tabs: Tab[];
  activeTabId: string;
  bookmarks: Bookmark[];
  topBookmarks: Bookmark[];
  history: HistoryItem[];
  searchEngine: SearchEngine;
  securityLevel: SecurityLevel;
  permissions: PermissionSettings;
  isSidebarOpen: boolean;
  sidebarMode: 'bookmarks' | 'history' | 'downloads';
  isPrivateMode: boolean;
  theme: BrowserTheme;
  currentUser: User | null;
  activeDownloads: DownloadInfo[];
  performanceMode: 'eco' | 'normal' | 'turbo';
}
