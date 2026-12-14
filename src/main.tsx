import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
// Latin subsets only (French accents included). The Japanese title font is a
// tiny subset declared in global.css — see README › Fonts.
import '@fontsource/grandstander/latin-700.css';
import '@fontsource/grandstander/latin-800.css';
import '@fontsource/grandstander/latin-900.css';
import '@fontsource/m-plus-rounded-1c/latin-500.css';
import '@fontsource/m-plus-rounded-1c/latin-700.css';
import './styles/global.css';
import { App } from './App';
import { I18nProvider } from './lib/i18n';

// No <StrictMode>: its double-mount would open (and drop) every PeerJS room twice.
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <I18nProvider>
      <App />
    </I18nProvider>
  </MotionConfig>,
);
