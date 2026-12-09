# Design

## Context

Leeres Repository, ein Product Owner ohne Technik-Fokus, Betrieb muss dauerhaft kostenlos sein (siehe proposal.md). Ein Computergegner folgt als eigener Change und soll ohne Umbau andocken können.

## Goals / Non-Goals

**Goals:**
- Reine Browser-App ohne Server: statische Dateien, kostenlos hostbar.
- Spielregeln und Physik vollständig automatisiert testbar, ohne Bildschirm.
- Vollautomatische Pipeline: Pull Request, Tests, Merge, Deployment ohne manuelle Freigabe.

**Non-Goals:**
- Kein Backend, keine Datenbank, keine Konten.
- Keine Game-Engine mit großem Funktionsumfang (Phaser, Unity o. ä.).

## Decisions

### D1: TypeScript + Vite, Zeichnen mit Canvas 2D
Ein einziges Canvas zeichnet Feld, Figuren und Ball; Menüs und Anzeigetafel sind normales HTML/CSS darüber. Vite baut daraus statische Dateien.
*Alternativen:* Phaser (zu groß, eigene Physik schwer deterministisch testbar), React (für ein Canvas-Spiel unnötig), WebGL (unnötig für wenige runde Körper).

### D2: Eigene kleine Physik statt Physik-Bibliothek
Es gibt nur Kreise (Figuren, Ball) und wenige Linien/Pfosten. Eine eigene Physik mit festem Zeitschritt (1/120 s), Gleitreibung und elastischen Kreis-Stößen ist ca. 300 Zeilen, vollständig deterministisch und erlaubt exakte Erkennung "was wurde zuerst berührt".
*Alternativen:* Matter.js/Planck.js (Determinismus über Geräte hinweg und Erstkontakt-Erkennung aufwendiger, mehr Ballast).

### D3: Spiellogik als reine Zustandsmaschine
`core/` enthält Regeln, Physik und Zustände (Setup, Münzwurf, Aufstellung, Zug, Bewegung, Wurf, Elfmeter, Jubel, Pause, Ende) ohne Zugriff auf Bildschirm, Zeit oder Zufall. Zeit kommt als Tick, Zufall aus einem Zufallsgenerator mit Startwert (seed). Eingaben sind Befehle wie `flick(figurId, richtung, kraft)` oder `throw(ziel)`.
Daraus folgt: (a) Unit-Tests spielen ganze Szenen ohne Browser durch, (b) der spätere Computergegner erzeugt einfach dieselben Befehle.

### D4: Logische Feldkoordinaten
Das Feld hat feste logische Maße (z. B. 100 x 150 Einheiten). Die Darstellung skaliert und dreht für Hoch-/Querformat; Eingaben werden zurückgerechnet. Drehen ändert nie den Spielzustand.

### D5: Tests in drei Stufen
- **Unit (Vitest):** Physik, jede Regel, jeder Spec-Szenario-Fall mit fester Lage und festem Seed. Ziel: jedes Szenario aus den Specs hat mindestens einen Test, Testname verweist auf das Szenario.
- **Ende-zu-Ende (Playwright):** echter Browser in Desktop-, iPhone- und Android-Größe; Spielabläufe per Maus/Touch-Simulation und eine Test-Schnittstelle (`window.__gomb`, nur im Testbuild) für exakte Schnipser.
- **Bildvergleich:** Screenshots der Hauptbildschirme, um ungewollte Optik-Änderungen zu erkennen.

### D6: PWA für App-Symbol und Offline
Manifest + Service Worker (vite-plugin-pwa). Töne werden im Browser erzeugt (WebAudio), keine großen Audiodateien.

### D7: CI/CD mit GitHub Actions (kostenlos)
- `ci.yml` bei jedem Pull Request: Typprüfung, Lint, Unit-Tests, Build, Playwright, `openspec validate --strict`.
- `automerge.yml`: Ist CI grün und kommt der PR von einem `claude/`-Branch, wird er per GitHub-API automatisch per Squash gemergt. Danach löst derselbe Workflow das Deployment per `workflow_dispatch` aus (ein Merge mit dem Standard-Token startet sonst keine weiteren Workflows).
- `deploy.yml` bei Push/Dispatch auf `main`: Build und Veröffentlichung.
- Kein Branch-Schutz nötig (bei privaten Repos im Free-Plan nicht verfügbar); die Sicherheit kommt daraus, dass nur grüne PRs gemergt werden.

### D8: Hosting
Empfehlung GitHub Pages bei öffentlichem Repo (kein Schlüssel nötig). Bleibt das Repo privat, Cloudflare Pages Free über `wrangler pages deploy` mit API-Token als GitHub-Secret. Entscheidung durch Atti.

### D9: Gestaltung
Zwei Mockup-Varianten (nostalgischer Holztisch mit Marmor-Figuren und Knopf vs. flach und modern) werden vor der Umsetzung der Oberfläche freigegeben. Die Logik wird parallel ohne Optik gebaut.

## Risks / Trade-offs

- [Physik fühlt sich nicht nach Tisch an] → Reibung, Masse, Abprallwerte als zentrale Konstanten; frühe spielbare Vorschau für Atti.
- [5 s Zugzeit zu knapp auf dem Handy] → Zugzeit ist wählbar (5/10/15 s), Vorgabe nach erstem Test anpassbar.
- [Auto-Merge ohne menschliche Prüfung lässt Fehler durch] → hohe Testabdeckung der Specs, Bildvergleich, jederzeitiges Zurückrollen per Revert.
- [iOS-Safari Eigenheiten (Audio erst nach Tippen, Gesten-Zoom)] → Audio beim ersten Tippen freischalten, `touch-action: none`, E2E im WebKit-Browser.
- [Kontingent GitHub Actions bei privatem Repo 2000 min/Monat] → bei privatem Repo schlanke Testmatrix.

## Migration Plan

Erstes Release, keine Migration. Rollback = Revert-Commit auf `main`, Deployment läuft automatisch.

## Open Questions

- Finale Optik nach Mockup-Freigabe (ändert keine Regel).
- Feintuning nach erstem Spieltest: Physik-Konstanten, Elfmeter-Abstand (Start 50 %), Torbreite (Start ca. 7,5 Balldurchmesser).
