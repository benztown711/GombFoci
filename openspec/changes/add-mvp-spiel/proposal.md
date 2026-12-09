# Proposal

## Why

Gomb Foci ist der ungarische Knopf-Fußball der 80er und 90er: halbrunde Spielfiguren werden mit dem Fingernagel gegen einen Knopf geschnippt. Dieses Spielgefühl soll als kostenloses Browser-Spiel auf PC, Tablet und Handy spielbar werden. Der erste Schritt ist ein vollständiges Spiel für zwei Menschen an einem Gerät, inklusive der typischen Regeln (Ball zuerst, Fouls, Elfmeter, Handflächen-Wurf).

## What Changes

- Neues Browser-Spiel für 2 Spieler an einem Gerät (abwechselnd, "Hot-Seat").
- Spielfeld mit Toren, das sich an Hoch- und Querformat anpasst; Formationen 1+1 bis 4+1.
- Schnipsen per Ziehen und Loslassen (Schleuder) mit realistischer Roll- und Stoßphysik.
- Zugregeln: eine Berührung pro Zug, Ball muss zuerst getroffen werden, sonst Foul.
- Foulzähler pro Team; beim 3. Foul Elfmeter, danach startet der Zähler neu.
- Einwurf, Ecke und Abstoß als "Handflächen-Wurf" mit Zielpunkt, Kraftanzeige und Zufallsstreuung.
- Anstoß mit Aufstellphase (5 s) für das verteidigende Team und Schusszeit (5 s).
- Durchlaufende Spieluhr (2, 5 oder 10 Minuten, ohne Halbzeit), Zugtimer, Pause.
- Bei Unentschieden Elfmeterschießen.
- Anzeigetafel, Tor-Jubel mit Animation und Ton, Ton abschaltbar.
- Spieleinrichtung: Teamfarben, Formation, Spiellänge.
- Installierbar als App-Symbol (PWA) und offline spielbar, kostenlos gehostet.

## Nicht im Umfang

- Computergegner (eigener Folge-Change `add-computer-gegner`; die Spiellogik wird so gebaut, dass ein Computer später dieselben Züge ausführen kann).
- Online-Spiel über zwei Geräte, Nutzerkonten, Bestenlisten.
- Turnierbaum, Liga, Level, Logos.
- Andere Sprachen als Deutsch.

## Capabilities

### New Capabilities

- `spieleinrichtung`: Startbildschirm und Einstellungen (Teamfarben, Formation, Spiellänge, Zugzeit, Ton).
- `spielfeld`: Spielfeld, Tore, Linien, Formationen und Ausrichtung je Bildschirm.
- `schnipsen`: Eingabe des Schnipsers und Bewegungsphysik von Figuren und Ball.
- `zugregeln`: Zugwechsel, Ball-zuerst-Regel, Fouls, Tore.
- `standardsituationen`: Ball im Aus, Einwurf, Ecke, Abstoß per Handflächen-Wurf.
- `anstoss`: Anstoß zu Spielbeginn und nach Toren mit Aufstellphase.
- `elfmeter`: Elfmeter nach Fouls und Elfmeterschießen bei Unentschieden.
- `spielzeit`: Spieluhr, Zugtimer, Pause, Spielende.
- `spielanzeige`: Anzeigetafel, Hinweise, Tor-Jubel, Ton.
- `plattform`: Geräte, Browser, Bedienung, Offline, Kostenfreiheit, Datenschutz.

### Modified Capabilities

- keine (erstes Feature)

## Impact

- Neues Repository-Gerüst: Web-App, automatisierte Tests, GitHub-Actions-Workflows für Prüfung, Auto-Merge und Deployment.
- Kostenloses Hosting (GitHub Pages oder Cloudflare Pages, Free Tier).
