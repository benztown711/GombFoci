# Spec Delta

## Purpose

Regelt Spieluhr, Zugtimer, Pause und Spielende.

## ADDED Requirements

### Requirement: Durchlaufende Spieluhr
Die Spieluhr SHALL ab dem ersten Anstoß rückwärts laufen, auch während Bewegungen, Würfen und Aufstellphasen. Während Pause, Tor-Jubel und Elfmeter MUST sie stehen.

#### Scenario: Uhr steht beim Jubel
- **WHEN** ein Tor fällt
- **THEN** steht die Spieluhr bis zum nächsten Anstoß

### Requirement: Zugtimer
Jeder Zug SHALL einen sichtbaren Countdown haben (gewählte Zugzeit). Läuft er ab, bevor geschnippt oder geworfen wurde, MUST der Zug verfallen und das andere Team am Zug sein. Bei einem Wurf verfällt nur der Wurf; der Ball wird dem anderen Team zum Wurf gegeben.

#### Scenario: Zug verfällt
- **WHEN** Team 1 innerhalb der Zugzeit nicht schnippt
- **THEN** ist Team 2 am Zug

### Requirement: Pause
Ein Pause-Knopf SHALL jederzeit erreichbar sein und Spieluhr, Zugtimer und Bewegungen anhalten. Das Spiel MUST automatisch pausieren, wenn der Browser-Tab verlassen oder das Handy gesperrt wird. Fortsetzen geht nur durch Antippen von "Weiter".

#### Scenario: Pause während Zug
- **WHEN** der Spieler bei 3 Sekunden Restzugzeit Pause drückt und nach einer Minute "Weiter"
- **THEN** stehen wieder genau 3 Sekunden Zugzeit zur Verfügung

#### Scenario: Tab verlassen
- **WHEN** während des Spiels in eine andere App gewechselt wird
- **THEN** ist das Spiel bei der Rückkehr pausiert

### Requirement: Spiel abbrechen
Im Pausenmenü SHALL es "Weiter", "Neu starten" und "Zum Hauptmenü" geben.

#### Scenario: Neu starten
- **WHEN** im Pausenmenü "Neu starten" gewählt wird
- **THEN** beginnt ein neues Spiel mit denselben Einstellungen

### Requirement: Spielende
Erreicht die Spieluhr 0:00, SHALL die laufende Bewegung noch zu Ende laufen; ein dabei erzieltes Tor MUST zählen. Danach endet das Spiel mit Schlusspfiff, oder bei Unentschieden folgt das Elfmeterschießen.

#### Scenario: Tor in letzter Sekunde
- **WHEN** die Uhr 0:00 erreicht, während der Ball ins Tor rollt
- **THEN** zählt das Tor

#### Scenario: Endbildschirm
- **WHEN** das Spiel entschieden ist
- **THEN** erscheint ein Endbildschirm mit Ergebnis, Sieger und den Knöpfen "Revanche" und "Hauptmenü"
