# Tasks

## 1. Projektgerüst und Pipeline

- [x] 1.1 Vite + TypeScript-Projekt mit Lint, Prettier, Vitest und Playwright anlegen; `npm run check` läuft lokal grün
- [x] 1.2 `ci.yml` (Typprüfung, Lint, Unit, Build, E2E, `openspec validate --strict`) anlegen; ein Test-PR zeigt grüne Checks
- [x] 1.3 `automerge.yml` und `deploy.yml` anlegen; ein grüner PR wird automatisch gemergt und die Seite ist online erreichbar
- [x] 1.4 README auf Deutsch (Spielen, Mitentwickeln, Ablauf mit OpenSpec); Link zur Live-Seite funktioniert

## 2. Mockups

- [x] 2.1 Zwei Optik-Varianten für Startbildschirm, Einrichtung, Spielszene, Wurf, Elfmeter, Jubel und Endbildschirm erstellen (Handy hoch, Desktop quer); Freigabe durch Atti dokumentiert (Variante A "Esszimmertisch", 2026-12-09)

## 3. Spiellogik-Kern (ohne Optik)

- [x] 3.1 Feldgeometrie, Formationen und Grundaufstellung (`spielfeld`); Unit-Tests je Szenario grün
- [x] 3.2 Physik: Gleiten, Reibung, Kreis-Stöße, Pfosten, Stillstand, Determinismus (`schnipsen`); Unit-Tests je Szenario grün
- [x] 3.3 Zustandsmaschine Zugablauf, Ball-zuerst, Fouls, Tore (`zugregeln`); Unit-Tests je Szenario grün
- [x] 3.4 Aus-Erkennung, Wurfart, Handflächen-Wurf mit Seed-Zufall (`standardsituationen`); Unit-Tests je Szenario grün
- [x] 3.5 Münzwurf, Anstoß mit Aufstellphase (`anstoss`); Unit-Tests je Szenario grün
- [x] 3.6 Elfmeter und Elfmeterschießen (`elfmeter`); Unit-Tests je Szenario grün
- [x] 3.7 Spieluhr, Zugtimer, Pause, Spielende (`spielzeit`); Unit-Tests mit simulierter Zeit grün

## 4. Darstellung und Bedienung

- [ ] 4.1 Canvas-Darstellung nach freigegebenem Mockup, Skalierung und Drehung (`spielfeld`); Playwright-Screenshots Handy hoch/quer und Desktop stimmen
- [x] 4.2 Eingabe Schleuder-Schnipser, Zielhilfe, Wurf-Zielpunkt, Aufstellen per Ziehen (`schnipsen`, `standardsituationen`, `anstoss`); E2E-Test spielt Anstoß und Einwurf per Touch
- [x] 4.3 Start-, Einstellungs-, Pausen- und Endbildschirm mit lokaler Speicherung (`spieleinrichtung`, `spielzeit`); E2E-Test für Einstellungen merken
- [x] 4.4 Anzeigetafel, Hinweise, Tor-Jubel, Töne, Ton-Schalter (`spielanzeige`); E2E-Test Tor mit Jubel und Überspringen

## 5. Plattform

- [x] 5.1 PWA (Manifest, Icons, Offline) (`plattform`); E2E-Test startet Spiel im Offline-Modus
- [x] 5.2 Gesten-Zoom/Scroll unterbinden, Tippflächen ≥ 44 px, 360-px-Layout; E2E auf kleinstem Viewport grün
- [x] 5.3 Netzwerkprüfung: E2E-Test bestätigt, dass während eines Spiels keine Anfragen gesendet werden

## 6. Gesamtabnahme

- [ ] 6.1 Kompletter Spieldurchlauf (Anstoß bis Elfmeterschießen) als E2E in Chromium, WebKit und Firefox grün
- [ ] 6.2 Live-Version an Atti zum Testen; Rückmeldungen als neue Changes erfasst

## Workflow follow-up

- Nach Abnahme durch Atti den Change archivieren (`openspec archive add-mvp-spiel`), damit die Specs nach `openspec/specs/` wandern.
- Folge-Change `add-computer-gegner` vorschlagen.
