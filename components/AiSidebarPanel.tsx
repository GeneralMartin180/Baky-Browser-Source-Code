import React from 'react';
import { BrowserTheme } from '../types';
import { AI_MODELS, CHROME_USER_AGENT, Icons } from '../constants';

interface AiSidebarPanelProps {
  activeModelKey: string | null;
  selectedModelKey: string;
  isDropdownOpen: boolean;
  theme: BrowserTheme;
  onToggleDropdown: () => void;
  onCloseDropdown: () => void;
  onSelectModel: (modelKey: string) => void;
  onClose: () => void;
}

const AiSidebarPanelBase: React.FC<AiSidebarPanelProps> = ({
  activeModelKey,
  selectedModelKey,
  isDropdownOpen,
  theme,
  onToggleDropdown,
  onCloseDropdown,
  onSelectModel,
  onClose
}) => {
  if (!activeModelKey) {
    return null;
  }

  const activeModel = AI_MODELS[activeModelKey as keyof typeof AI_MODELS];
  if (!activeModel) {
    return null;
  }

  const isLightTheme = theme.backgroundColor === '#f9f9fb';

  return (
    <div
      className={`w-[450px] max-w-[50vw] flex flex-col z-30 transition-all h-full flex-shrink-0 animate-in slide-in-from-left-4 duration-300 rounded-r-[24px] ${isLightTheme ? 'bg-white border-y border-r border-gray-200 shadow-[8px_0_24px_rgba(0,0,0,0.08)]' : 'bg-[#202124] border-y border-r border-[#3c4043] shadow-2xl'}`}
      style={{ display: 'flex' }}
    >
      <div className={`min-h-[48px] border-b flex items-center justify-between pl-4 pr-3 text-[13px] font-bold tracking-wide flex-shrink-0 backdrop-blur-md relative z-50 rounded-tr-[24px] ${isLightTheme ? 'bg-gray-50 border-gray-200 text-gray-800' : 'bg-[#1a1b1e] border-[#3c4043] text-white'}`}>
        <div
          className="flex min-w-0 items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={onToggleDropdown}
        >
          <img src={activeModel.logo} alt="" className="w-[18px] h-[18px] object-contain drop-shadow" />
          <span className="opacity-90">{activeModel.name}</span>
          <div className={`opacity-60 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}>
            <Icons.ChevronDown />
          </div>
        </div>

        {isDropdownOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={onCloseDropdown} />
            <div className={`absolute left-2 top-[38px] w-52 border rounded-xl shadow-2xl z-50 py-2 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 ${isLightTheme ? 'bg-white border-gray-200' : 'bg-[#2d2e31]/95 backdrop-blur-xl border-white/10'}`}>
              {Object.entries(AI_MODELS).map(([modelKey, model]) => (
                <button
                  key={modelKey}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors group ${isLightTheme ? 'text-gray-700 hover:bg-gray-50' : 'text-gray-200 hover:bg-white/5'} ${selectedModelKey === modelKey ? (isLightTheme ? 'bg-blue-50/50' : 'bg-blue-500/10') : ''}`}
                  onClick={() => onSelectModel(modelKey)}
                >
                  <div className={`w-6 h-6 flex items-center justify-center rounded-md border ${isLightTheme ? 'bg-gray-50 border-gray-200 group-hover:border-gray-300' : 'bg-white/5 border-white/10 group-hover:border-white/20'}`}>
                    <img src={model.logo} alt={model.name} className="w-4 h-4 object-contain" />
                  </div>
                  <span className="font-semibold text-[13px]">{model.name}</span>
                  {selectedModelKey === modelKey && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        <button
          onClick={onClose}
          className={`h-8 w-8 flex items-center justify-center rounded-lg transition-colors active:scale-95 z-50 flex-shrink-0 ${isLightTheme ? 'text-gray-500 hover:text-gray-800 hover:bg-black/5' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
        >
          <Icons.Close />
        </button>
      </div>
      <div className="flex-1 min-h-0 w-full bg-white relative overflow-hidden z-10 rounded-br-[24px]">
        {/* @ts-ignore */}
        <webview
          key={activeModelKey}
          src={activeModel.url}
          partition={`persist:ai-${activeModelKey.toLowerCase()}`}
          className="w-full h-full border-none"
          allowpopups="true"
          useragent={activeModelKey === 'ChatGPT' ? CHROME_USER_AGENT : undefined}
        />
      </div>
    </div>
  );
};

const AiSidebarPanel = React.memo(AiSidebarPanelBase, (prevProps, nextProps) => {
  return (
    prevProps.activeModelKey === nextProps.activeModelKey &&
    prevProps.selectedModelKey === nextProps.selectedModelKey &&
    prevProps.isDropdownOpen === nextProps.isDropdownOpen &&
    prevProps.theme.backgroundColor === nextProps.theme.backgroundColor
  );
});

export default AiSidebarPanel;
