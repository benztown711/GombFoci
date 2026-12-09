# Spec Delta

## Purpose

Legt fest, auf welchen Geräten und Browsern das Spiel läuft, wie es bedient wird und welche Grundsätze zu Kosten und Datenschutz gelten.

## ADDED Requirements

### Requirement: Unterstützte Geräte
Das Spiel SHALL in den aktuellen Versionen von Chrome, Edge, Firefox und Safari auf PC und Mac sowie in Safari auf iPhone und iPad und Chrome auf Android spielbar sein, ab 360 px kürzerer Bildschirmseite.

#### Scenario: Kleines Handy
- **WHEN** das Spiel auf einem 360 x 740 px großen Bildschirm geöffnet wird
- **THEN** sind Feld, Anzeigetafel und Pause-Knopf vollständig sichtbar ohne Scrollen

### Requirement: Bedienung
Alle Aktionen SHALL mit Finger und mit Maus funktionieren. Tippflächen MUST mindestens 44 x 44 px groß sein. Zoomen und Scrollen der Seite durch Gesten MUST während des Spiels unterbunden sein.

#### Scenario: Ziehen auf dem Handy
- **WHEN** auf dem Handy eine Figur gezogen wird
- **THEN** scrollt oder zoomt die Seite nicht

### Requirement: Flüssige Darstellung
Das Spiel SHALL auf einem Mittelklasse-Handy flüssig laufen (Ziel 60 Bilder pro Sekunde) und in unter 3 Sekunden startbereit sein.

#### Scenario: Ladezeit
- **WHEN** die Seite über eine normale Mobilverbindung geladen wird
- **THEN** ist der Startbildschirm in unter 3 Sekunden bedienbar

### Requirement: App-Symbol und offline
Das Spiel SHALL sich als App-Symbol auf den Startbildschirm legen lassen und nach dem ersten Laden auch ohne Internet funktionieren.

#### Scenario: Offline spielen
- **WHEN** das Spiel einmal geladen wurde und das Gerät danach offline ist
- **THEN** lässt sich ein Spiel starten und zu Ende spielen

### Requirement: Kostenlos und ohne Daten
Das Spiel SHALL ohne Konto, Werbung, Kosten und Tracking auskommen. Es MUST nur lokal auf dem Gerät Einstellungen speichern und keine Daten an Server senden.

#### Scenario: Keine Datenübertragung
- **WHEN** ein komplettes Spiel gespielt wird
- **THEN** werden außer dem Laden der Spieldateien keine Netzwerkanfragen gestellt
