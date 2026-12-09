# Spec Delta

## Purpose

Regelt den Anstoß zu Spielbeginn und nach jedem Tor, einschließlich Aufstellphase des verteidigenden Teams und Schusszeit.

## ADDED Requirements

### Requirement: Erster Anstoß
Zu Spielbeginn SHALL per Münzwurf-Animation zufällig bestimmt werden, welches Team anstößt.

#### Scenario: Spielbeginn
- **WHEN** "Spiel starten" gedrückt wird
- **THEN** zeigt eine Münzwurf-Animation, welches Team Anstoß hat

### Requirement: Ablauf Anstoß
Beim Anstoß SHALL der Ball auf dem Mittelpunkt liegen und alle Figuren in Grundaufstellung stehen. Zuerst MUST das verteidigende Team seine Figuren innerhalb von 5 Sekunden in der eigenen Hälfte außerhalb des Mittelkreises verschieben dürfen; danach MUST das anstoßende Team innerhalb von 5 Sekunden eine Figur an den Ball setzen und schnippen.

#### Scenario: Aufstellphase
- **WHEN** der Anstoß beginnt
- **THEN** darf das verteidigende Team 5 Sekunden lang Figuren in der eigenen Hälfte ziehen und mit "Fertig" früher beenden

#### Scenario: Figur in den Mittelkreis ziehen
- **WHEN** der Verteidiger eine Figur in den Mittelkreis oder in die gegnerische Hälfte zieht
- **THEN** wird sie an die nächste erlaubte Stelle gesetzt

#### Scenario: Anstoß ausführen
- **WHEN** die Aufstellphase endet
- **THEN** darf das anstoßende Team eine Figur an eine beliebige Stelle am Mittelkreis setzen und innerhalb von 5 Sekunden schnippen

#### Scenario: Anstoßzeit abgelaufen
- **WHEN** das anstoßende Team innerhalb von 5 Sekunden nicht schnippt
- **THEN** verfällt der Anstoß und das verteidigende Team ist am Zug
