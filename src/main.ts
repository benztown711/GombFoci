import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (app) {
  app.innerHTML = `
    <main class="start">
      <h1>Gomb Foci</h1>
      <p>Der ungarische Knopf-Fußball kommt bald hierher.</p>
      <p class="small">Version ${__APP_VERSION__}</p>
    </main>`;
}
