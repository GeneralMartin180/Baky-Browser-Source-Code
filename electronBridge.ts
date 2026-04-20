export interface BakyDesktopBridge {
  isDesktop: boolean;
  send: (channel: string, ...args: unknown[]) => void;
  invoke: <T = unknown>(channel: string, ...args: unknown[]) => Promise<T>;
  on: (channel: string, listener: (...args: unknown[]) => void) => (() => void);
  removeListener: (channel: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    baky?: BakyDesktopBridge;
  }
}

export const getDesktopBridge = (): BakyDesktopBridge | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.baky ?? null;
};

export const isDesktopRuntime = () => !!getDesktopBridge()?.isDesktop;
