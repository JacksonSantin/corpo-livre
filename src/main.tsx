import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource-variable/outfit';
import './styles/base.css';
import './styles/onboarding.css';
import './styles/home.css';
import './styles/plan.css';
import './styles/library.css';
import './styles/progress.css';
import './styles/profile.css';
import './styles/player.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA: service worker apenas no navegador (produção).
if ('serviceWorker' in navigator && import.meta.env.PROD && !(window as unknown as { Capacitor?: unknown }).Capacitor) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // O app continua funcionando normalmente sem service worker.
    });
  });
}
