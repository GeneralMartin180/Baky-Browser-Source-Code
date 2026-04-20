import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, BrowserTheme } from '../types';

interface BookmarksBarProps {
  bookmarks: Bookmark[];
  onNavigate: (url: string) => void;
  onRemove?: (id: string, e: React.MouseEvent) => void;
  onRename?: (id: string, newTitle: string) => void;
  theme: BrowserTheme;
}

const BookmarksBar: React.FC<BookmarksBarProps> = ({
  bookmarks,
  onNavigate,
  onRemove,
  onRename,
  theme
}) => {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; bookmarkId: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isLight = theme.backgroundColor === '#f9f9fb';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setContextMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const resolveBookmarkIcon = (bookmark: Bookmark) => {
    if (bookmark.favicon) {
      return bookmark.favicon;
    }

    try {
      return `https://www.google.com/s2/favicons?sz=32&domain=${new URL(bookmark.url).hostname}`;
    } catch (error) {
      return '';
    }
  };

  const handleContextMenu = (event: React.MouseEvent, bookmarkId: string) => {
    event.preventDefault();
    event.stopPropagation();
    setContextMenu({ x: event.clientX, y: event.clientY, bookmarkId });
  };

  const startEditing = (bookmarkId: string, currentTitle: string) => {
    setEditingId(bookmarkId);
    setEditTitle(currentTitle);
    setContextMenu(null);
  };

  const saveTitle = () => {
    if (editingId && onRename) {
      const nextTitle = editTitle.trim();
      if (nextTitle) {
        onRename(editingId, nextTitle);
      }
    }

    setEditingId(null);
  };

  const handleEditorKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      saveTitle();
    } else if (event.key === 'Escape') {
      setEditingId(null);
    }
  };

    return (
        <div
      className={`flex items-center gap-1 px-2 h-[30px] overflow-hidden select-none border-t no-drag ${isLight ? 'bg-[#f7f8fb] border-gray-200' : 'bg-[#1f2023] border-[#33363d]'}`}
      style={{ WebkitAppRegion: 'no-drag' } as any}
        >
      {bookmarks.length === 0 && (
        <div className={`px-2 text-[11px] ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
          Klikni na hviezdičku vpravo v adresnom riadku a stránka sa uloží sem.
        </div>
      )}

      {bookmarks.map((bookmark) => (
        <React.Fragment key={bookmark.id}>
          {editingId === bookmark.id ? (
            <input
              ref={inputRef}
              type="text"
              value={editTitle}
              onChange={(event) => setEditTitle(event.target.value)}
              onBlur={saveTitle}
              onKeyDown={handleEditorKeyDown}
              className="h-[22px] px-2 rounded bg-white text-black text-xs min-w-[100px] outline-none border border-blue-500"
            />
          ) : (
            <button
              onClick={() => onNavigate(bookmark.url)}
              onContextMenu={(event) => handleContextMenu(event, bookmark.id)}
              className={`flex items-center gap-2 px-2 h-[24px] rounded transition-colors max-w-[150px] text-[11px] ${isLight ? 'text-gray-700 hover:bg-gray-200 hover:text-gray-900' : 'text-gray-300 hover:bg-[#3c4043] hover:text-white'}`}
              title={`${bookmark.title}\n${bookmark.url}`}
            >
              <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                {resolveBookmarkIcon(bookmark) ? (
                  <img
                    src={resolveBookmarkIcon(bookmark)}
                    className="w-3.5 h-3.5 object-contain"
                    onError={(event) => {
                      (event.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <span className="text-[10px] font-bold">B</span>
                )}
              </div>
              <span className="truncate font-medium">{bookmark.title}</span>
            </button>
          )}
        </React.Fragment>
      ))}

      {contextMenu && (
        <div
          ref={menuRef}
          className={`fixed z-[200] rounded-md shadow-xl py-1 w-36 border ${isLight ? 'bg-white border-gray-200' : 'bg-[#2d2e31] border-[#3c4043]'}`}
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            onClick={() => {
              const bookmark = bookmarks.find((item) => item.id === contextMenu.bookmarkId);
              if (bookmark) {
                startEditing(bookmark.id, bookmark.title);
              }
            }}
            className={`w-full text-left px-3 py-1.5 text-xs ${isLight ? 'text-gray-700 hover:bg-gray-100 hover:text-gray-900' : 'text-gray-300 hover:bg-[#3c4043] hover:text-white'}`}
          >
            Premenovať
          </button>
          <button
            onClick={(event) => {
              if (onRemove) {
                onRemove(contextMenu.bookmarkId, event);
              }
              setContextMenu(null);
            }}
            className={`w-full text-left px-3 py-1.5 text-xs ${isLight ? 'text-red-600 hover:bg-red-50 hover:text-red-700' : 'text-red-400 hover:bg-[#3c4043] hover:text-red-300'}`}
          >
            Odstrániť
          </button>
        </div>
      )}
    </div>
  );
};

export default BookmarksBar;
