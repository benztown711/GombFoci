# Spec Delta

## Purpose

Legt fest, wie ein Spiel vor dem Anpfiff eingerichtet wird: Teams, Farben, Formation, Spiellänge, Zugzeit und Ton.

## ADDED Requirements

### Requirement: Startbildschirm
Das Spiel SHALL beim Öffnen einen Startbildschirm mit den Aktionen "Spiel starten" und "Einstellungen" zeigen.

#### Scenario: Spiel öffnen
- **WHEN** die Seite geladen wird
- **THEN** erscheint der Startbildschirm mit dem Titel "Gomb Foci" und dem Knopf "Spiel starten"

### Requirement: Teamfarben wählen
Jedes der zwei Teams SHALL eine Farbe aus einer festen Palette von mindestens 8 gut unterscheidbaren Farben erhalten. Beide Teams MUST unterschiedliche Farben haben.

#### Scenario: Gleiche Farbe verhindern
- **WHEN** Team 2 die Farbe wählt, die Team 1 bereits hat
- **THEN** ist diese Farbe für Team 2 nicht auswählbar

#### Scenario: Vorgabe
- **WHEN** ein neues Spiel ohne Änderungen gestartet wird
- **THEN** spielt Team 1 in Rot und Team 2 in Blau

### Requirement: Teamnamen
Jedes Team SHALL einen Namen mit höchstens 12 Zeichen haben, Vorgabe "Heim" und "Gast".

#### Scenario: Namen ändern
- **WHEN** Team 1 in "Ferencváros" umbenannt wird
- **THEN** zeigt die Anzeigetafel "Ferencváros"

### Requirement: Formation wählen
Die Formation SHALL aus 1+1, 2+1, 3+1 und 4+1 (Feldspieler plus Torwart) wählbar sein und für beide Teams gleich gelten. Die Vorauswahl MUST sich nach der Bildschirmgröße richten: kleiner als 600 px kürzere Seite ergibt 2+1, sonst 3+1.

#### Scenario: Vorauswahl Handy
- **WHEN** das Spiel auf einem Bildschirm mit 390 x 844 px eingerichtet wird
- **THEN** ist 2+1 vorausgewählt

#### Scenario: Vorauswahl Tablet
- **WHEN** das Spiel auf einem Bildschirm mit 820 x 1180 px eingerichtet wird
- **THEN** ist 3+1 vorausgewählt

### Requirement: Spiellänge wählen
Die Spiellänge SHALL 2, 5 oder 10 Minuten betragen, Vorgabe 5 Minuten. Es gibt keine Halbzeit.

#### Scenario: Kurzes Spiel
- **WHEN** 2 Minuten gewählt und das Spiel gestartet wird
- **THEN** zeigt die Spieluhr 2:00

### Requirement: Zugzeit wählen
Die Zeit für einen normalen Zug SHALL 5, 10 oder 15 Sekunden betragen, Vorgabe 5 Sekunden. Anstoß und Elfmeter nutzen immer 5 Sekunden.

#### Scenario: Längere Zugzeit
- **WHEN** 10 Sekunden gewählt sind und ein normaler Zug beginnt
- **THEN** startet der Zugtimer bei 10 Sekunden

### Requirement: Einstellungen merken
Die zuletzt gewählten Einstellungen SHALL lokal auf dem Gerät gespeichert und beim nächsten Öffnen vorausgewählt werden.

#### Scenario: Wiederkehr
- **WHEN** Atti Grün gegen Gelb einstellt, das Spiel schließt und später wieder öffnet
- **THEN** sind Grün und Gelb vorausgewählt
