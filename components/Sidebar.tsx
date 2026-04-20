
import React from 'react';
import { Bookmark, HistoryItem, BrowserTheme } from '../types';
import { Icons } from '../constants';

interface SidebarProps {
  isOpen: boolean;
  mode: 'bookmarks' | 'history' | 'downloads';
  items: (Bookmark | HistoryItem)[];
  onClose: () => void;
  onSelect: (url: string) => void;
  theme: BrowserTheme;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, mode, items, onClose, onSelect, theme }) => {
  if (!isOpen) return null;

  const isLight = theme.backgroundColor === '#f9f9fb';
  const getItemFavicon = (item: Bookmark | HistoryItem) => {
    if (mode !== 'bookmarks') {
      return null;
    }

    const bookmarkItem = item as Bookmark;
    if (bookmarkItem.favicon) {
      return bookmarkItem.favicon;
    }

    try {
      const hostname = new URL(item.url).hostname;
      if (!hostname) {
        return null;
      }

      return `https://www.google.com/s2/favicons?sz=64&domain=${hostname}`;
    } catch (_error) {
      return null;
    }
  };

  const getTitle = () => {
    switch (mode) {
      case 'bookmarks': return 'Záložky';
      case 'history': return 'História';
      case 'downloads': return 'Stiahnuté';
      default: return '';
    }
  };

  return (
    <aside
      className={`w-[320px] max-w-[50vw] flex flex-col shadow-xl transition-all h-full flex-shrink-0 animate-in slide-in-from-left-4 duration-300 rounded-r-2xl overflow-hidden ${isLight ? 'bg-white border-y border-r border-gray-200 text-gray-800' : 'bg-[#202124] border-y border-r border-[#3c4043] text-[#e8eaed]'}`}
    >
      <div className={`h-[42px] px-4 flex items-center justify-between border-b flex-shrink-0 backdrop-blur-md relative z-50 ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-[#1a1b1e] border-[#3c4043]'}`}>
        <div className="flex items-center gap-2">
          <h2 className={`text-[13px] font-bold tracking-wide opacity-90 ${isLight ? 'text-gray-800' : 'text-white'}`}>{getTitle()}</h2>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className={`p-1 rounded-md transition-colors active:scale-95 z-50 ${isLight ? 'text-gray-500 hover:text-gray-800 hover:bg-black/5' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
          title="Zavrieť panel"
        >
          <Icons.Close />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 no-scrollbar">
        <div className="mb-3 px-1">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border focus-within:ring-2 focus-within:ring-blue-500/50 transition-shadow ${isLight ? 'bg-white border-blue-500/50' : 'bg-[#1a1b1e] border-[#3c4043] focus-within:border-blue-500'}`}>
            <div className={`opacity-50 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
              <Icons.Search />
            </div>
            <input
              type="text"
              placeholder={`Hľadať ${mode === 'bookmarks' ? 'v záložkách' : 'v histórii'}...`}
              className={`w-full bg-transparent border-none outline-none text-[13px] ${isLight ? 'text-gray-800 placeholder-gray-400' : 'text-gray-200 placeholder-gray-500'}`}
            />
          </div>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-6">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${isLight ? 'bg-gray-100 text-gray-300' : 'bg-white/5 text-gray-700'}`}>
              <Icons.Close />
            </div>
            <p className={`text-sm font-medium ${isLight ? 'text-gray-400' : 'text-gray-500'}`}>Žiadne položky v sekcii {getTitle().toLowerCase()}.</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {items.map((item: any) => {
              const itemFavicon = getItemFavicon(item);

              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.url)}
                  className={`w-full text-left px-4 py-3 text-sm rounded-xl flex items-center gap-4 group transition-all transform active:scale-[0.98] ${isLight ? 'hover:bg-blue-50 hover:shadow-sm' : 'hover:bg-white/5 hover:shadow-lg'}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 border overflow-hidden ${isLight ? 'bg-white border-gray-100 text-blue-600' : 'bg-[#25262b] border-white/5 text-blue-400'}`}>
                    {itemFavicon ? (
                      <img
                        src={itemFavicon}
                        alt=""
                        className="w-5 h-5 object-contain"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                          const fallback = (e.currentTarget.nextElementSibling as HTMLElement | null);
                          if (fallback) {
                            fallback.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <span
                      className={`w-full h-full items-center justify-center ${itemFavicon ? 'hidden' : 'flex'}`}
                    >
                      {mode === 'bookmarks' ? <Icons.Star /> : <Icons.Search />}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`truncate font-bold mb-0.5 ${isLight ? 'text-gray-800' : 'text-gray-100'}`}>{item.title}</div>
                    <div className={`truncate text-[11px] opacity-60 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>{item.url}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className={`p-4 border-t ${isLight ? 'bg-gray-50 border-gray-100' : 'bg-[#1a1b1e] border-[#3c4043]'}`}>
        <button className={`w-full py-2.5 rounded-lg text-[13px] font-bold transition-all shadow-sm ${isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'}`}>
          Spravovať {getTitle().toLowerCase()}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

