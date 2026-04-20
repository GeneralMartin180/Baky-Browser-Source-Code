import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const renderFatalOverlay = (title: string, details: string) => {
  document.body.innerHTML = `
    <div style="min-height:100vh;margin:0;padding:32px;background:#111827;color:#f9fafb;font-family:Inter,system-ui,sans-serif;">
      <div style="max-width:960px;margin:0 auto;background:#1f2937;border:1px solid #374151;border-radius:20px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,0.35);">
        <h1 style="margin:0 0 12px;font-size:28px;font-weight:800;">${title}</h1>
        <p style="margin:0 0 16px;color:#d1d5db;">Renderer spadol počas vykresľovania. Nižšie je presná runtime chyba.</p>
        <pre style="margin:0;padding:16px;border-radius:14px;background:#0b1220;color:#fca5a5;white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.5;">${details}</pre>
      </div>
    </div>
  `;
};

window.addEventListener('error', (event) => {
  const error = event.error as Error | undefined;
  const details = error?.stack || error?.message || event.message || 'Neznáma chyba.';
  console.error('[RendererError]', error || event.message);
  renderFatalOverlay('Baky Browser narazil na chybu', details);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason as { stack?: string; message?: string } | string | undefined;
  const details = typeof reason === 'string'
    ? reason
    : (reason?.stack || reason?.message || 'Neznáma chyba.');
  console.error('[RendererRejection]', reason);
  renderFatalOverlay('Baky Browser narazil na chybu', details);
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
