import '@fontsource/bricolage-grotesque/latin-500.css';
import '@fontsource/bricolage-grotesque/latin-800.css';
import '@fontsource/dm-mono/latin-500.css';
import './style.css';
import { App } from './ui/app';

const root = document.querySelector<HTMLDivElement>('#app');
if (root) new App(root);
