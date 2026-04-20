
import React from 'react';

export const CHROME_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

export const SEARCH_ENGINES = {
  Google: {
    name: 'Google Search',
    url: 'https://www.google.com/search?q=',
    logo: 'https://www.google.com/favicon.ico',
    home: 'https://www.google.com',
    userAgent: CHROME_USER_AGENT
  },
  DuckDuckGo: {
    name: 'DuckDuckGo',
    url: 'https://duckduckgo.com/?q=',
    logo: 'https://duckduckgo.com/favicon.ico',
    home: 'https://duckduckgo.com',
    userAgent: CHROME_USER_AGENT
  },
  Startpage: {
    name: 'Startpage',
    url: 'https://www.startpage.com/sp/search?query=',
    logo: 'https://www.startpage.com/favicon.ico',
    home: 'https://www.startpage.com',
    userAgent: CHROME_USER_AGENT
  },
  Bing: {
    name: 'Bing',
    url: 'https://www.bing.com/search?q=',
    logo: 'https://www.bing.com/favicon.ico',
    home: 'https://www.bing.com',
    userAgent: CHROME_USER_AGENT
  },
  Brave: {
    name: 'Brave',
    url: 'https://search.brave.com/search?q=',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=brave.com',
    home: 'https://search.brave.com',
    userAgent: CHROME_USER_AGENT
  },
  Perplexity: {
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/search?q=',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=perplexity.ai',
    home: 'https://www.perplexity.ai',
    userAgent: CHROME_USER_AGENT
  },
  Ecosia: {
    name: 'Ecosia',
    url: 'https://www.ecosia.org/search?q=',
    logo: 'https://www.ecosia.org/favicon.ico',
    home: 'https://www.ecosia.org',
    userAgent: CHROME_USER_AGENT
  },
  Qwant: {
    name: 'Qwant',
    url: 'https://www.qwant.com/?q=',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=qwant.com',
    home: 'https://www.qwant.com',
    userAgent: CHROME_USER_AGENT
  },
  Wikipedia: {
    name: 'Wikipedia',
    url: 'https://sk.wikipedia.org/w/index.php?search=',
    logo: 'https://sk.wikipedia.org/static/favicon/wikipedia.ico',
    home: 'https://sk.wikipedia.org',
    userAgent: CHROME_USER_AGENT
  }
};

export const AI_MODELS = {
  Gemini: {
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    logo: 'https://www.gstatic.com/lamda/images/gemini_favicon_f069958c85030456e93de685481c559f160ea06b.png',
    color: '#8E44AD'
  },
  ChatGPT: {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=chatgpt.com',
    color: '#10A37F'
  },
  Claude: {
    name: 'Claude',
    url: 'https://claude.ai/',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=claude.ai',
    color: '#D97757'
  },
  Perplexity: {
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=perplexity.ai',
    color: '#22B8CD'
  },
  Copilot: {
    name: 'Copilot',
    url: 'https://copilot.microsoft.com/',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=copilot.microsoft.com',
    color: '#0078D4'
  },
  DeepSeek: {
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=chat.deepseek.com',
    color: '#4B8BFA'
  },
  Qwen: {
    name: 'Qwen',
    url: 'https://chat.qwenlm.ai/',
    logo: 'https://www.google.com/s2/favicons?sz=64&domain=qwenlm.ai',
    color: '#7165F1'
  }
};

export const BAKY_LOGO = new URL('./BakyBrowser.png', window.location.href).href;
export const BAKY_CLOUD_LOGO = new URL('./Baky_cloud_-removebg.png', window.location.href).href;
export const USER_LOGO = './bakysearch_user.ico';

export const DEFAULT_HOMEPAGE = 'baky://home';
export const VIBER_WEB_URL = 'https://web.viber.com/';

export const Icons = {
  Back: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>,
  Forward: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>,
  Refresh: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>,
  Home: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  Menu: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>,
  SidebarPanel: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" strokeWidth={2} /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5v14" /></svg>,
  Plus: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
  Close: () => <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
  Shield: () => <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>,
  Star: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.382-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>,
  Search: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
  Viber: () => <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#7360f2"><path d="M17.485 10.87c-.36-.457-.847-.79-1.423-.974-.582-.186-1.2-.218-1.8-.1-.6.12-1.144.42-1.57.86-.425.437-.714.99-.83 1.595-.12.6-.084 1.22.1 1.802.188.583.528 1.077.98 1.432.457.36.993.58 1.564.63.57.054 1.145-.06 1.666-.344l.214-.117.214-.116c.304-.16.594-.344.86-.55.266-.207.5-.443.69-.705.19-.263.33-.55.42-.853.09-.3.12-.614.093-.924-.027-.31-.11-.61-.24-.894-.132-.284-.31-.54-.53-.76zm-3.414.97c.18-.184.41-.31.664-.36.255-.05.517-.035.76.044.244.078.45.22.6.41.15.19.227.42.22.656-.008.236-.09.46-.24.646-.15.186-.35.32-.576.386-.226.066-.465.06-.688-.016-.22-.078-.408-.222-.54-.41-.132-.187-.197-.41-.186-.64s.092-.44.236-.616zM24 12c0 6.627-5.373 12-12 12S0 18.627 0 12 5.373 0 12 0s12 5.373 12 12zm-4.484 2.115c-.16-.395-.357-.775-.59-1.135-.233-.36-.5-.694-.8-.99-.3-.298-.63-.564-.99-.79-.36-.225-.742-.416-1.135-.57-.4-.15-.815-.262-1.24-.33-.42-.07-.85-.1-1.277-.09-.426.012-.852.062-1.267.15-.415.087-.822.21-1.217.37l-.234.1-.233.1-.424.21c-.274.148-.535.313-.784.496-.25.18-.485.383-.7.603-.217.22-.41.458-.582.712-.17.254-.315.523-.43.8-.116.278-.204.566-.264.86-.06.295-.088.596-.084.898.004.3.04.598.113.888.072.29.177.57.313.834l.11.206.113.204c.144.256.31.5.5.73l.582.656c.1.11.214.21.334.3l.35.253c.125.08.257.15.394.21.137.06.28.11.427.152.147.04.3.068.45.083.15.015.305.016.458.004.154-.012.308-.037.46-.076.15-.038.3-.09.444-.154.143-.063.28-.14.41-.23l.192-.136.185-.145c.118-.094.23-.193.333-.3.1-.107.192-.222.274-.343.08-.12.15-.247.206-.38.055-.13.1-.267.13-.406.03-.138.046-.28.047-.423.001-.143-.012-.286-.04-.427-.028-.14-.07-.28-.13-.412z" /></svg>,
  History: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  Keyboard: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7-4h14M2 8a2 2 0 012-2h16a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8z" /></svg>,
  Camera: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  Settings: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  Fire: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M13.45 2.53c.28 2.1-.44 3.6-1.78 5.05-.94 1.02-1.36 1.9-1.36 3.06 0 1.03.48 1.98 1.3 2.59.22-1.72 1.03-2.77 2.76-4.18 1.84-1.51 2.63-3.15 2.63-5.4 0-.33-.02-.65-.07-.98C20.05 5.1 22 8.32 22 12.18 22 17.05 17.97 21 13 21s-9-3.95-9-8.82c0-3.94 2.25-7.35 5.58-9.1-.47 1.95-.12 3.54.91 4.85.34-2.34 1.61-4.04 2.96-5.4Z" /></svg>,
  ChevronDown: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>,
  Devices: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
};
