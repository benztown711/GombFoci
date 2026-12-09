import '@fontsource/bricolage-grotesque/latin-500.css';
import '@fontsource/bricolage-grotesque/latin-800.css';
import '@fontsource/dm-mono/latin-500.css';
import './style.css';
import { App } from './ui/app';

import { registerSW } from 'virtual:pwa-register';

const root = document.querySelector<HTMLDivElement>('#app');
if (root) {
  const app = new App(root);
  // Neue Version: sofort laden, wenn kein Spiel läuft, sonst beim nächsten Hauptmenü
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      app.onUpdateAvailable(() => void updateSW(true));
    },
  });
}
