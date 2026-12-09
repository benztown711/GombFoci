# Spec Delta

## Purpose

Regelt, was passiert, wenn der Ball das Feld verlässt, und wie Einwurf, Ecke und Abstoß als Handflächen-Wurf ausgeführt werden.

## ADDED Requirements

### Requirement: Ball im Aus
Der Ball SHALL im Aus sein, sobald er die Seiten- oder Torlinie vollständig überquert hat, ohne dass ein Tor zählt. Die Bewegung MUST dann sofort angehalten werden.

#### Scenario: Seitenaus
- **WHEN** der Ball die Seitenlinie vollständig überquert
- **THEN** stoppt das Spiel und es gibt Einwurf

### Requirement: Wer wirft
Den Wurf SHALL immer das Team ausführen, das den Ball nicht zuletzt berührt hat.

#### Scenario: Letzte Berührung Team 1
- **WHEN** Team 1 den Ball zuletzt berührt hat und er ins Seitenaus geht
- **THEN** führt Team 2 den Einwurf aus

### Requirement: Art des Wurfs
Seitenaus SHALL Einwurf an der Austrittsstelle ergeben. Torlinie, zuletzt vom Angreifer berührt, MUST Abstoß von der Strafraumkante des Verteidigers ergeben. Torlinie, zuletzt vom Verteidiger berührt, MUST Ecke von der näheren Ecke ergeben.

#### Scenario: Ecke
- **WHEN** der Verteidiger den Ball über die eigene Torlinie neben das Tor spielt
- **THEN** gibt es Ecke für den Angreifer von der näheren Eckfahne

#### Scenario: Abstoß
- **WHEN** der Angreifer den Ball über die gegnerische Torlinie neben das Tor spielt
- **THEN** gibt es Abstoß für den Verteidiger

### Requirement: Handflächen-Wurf
Der werfende Spieler SHALL einen Zielpunkt im Feld ziehen; eine Flugkurve und ein Kraftbalken zeigen Weite und Kraft. Beim Loslassen MUST der Ball über alle Figuren hinwegfliegen, in einem zufälligen Umkreis um den Zielpunkt landen (größer bei weiterem Wurf) und danach in Wurfrichtung zufällig ausrollen. Die maximale Wurfweite beträgt die halbe Feldlänge.

#### Scenario: Wurf mit Streuung
- **WHEN** der Spieler einen Zielpunkt setzt und loslässt
- **THEN** landet der Ball innerhalb des angezeigten Streukreises und rollt danach aus

#### Scenario: Zufall ist nachvollziehbar
- **WHEN** im Testmodus derselbe Zufallsstartwert verwendet wird
- **THEN** landet der Ball immer an derselben Stelle

### Requirement: Nach dem Wurf
Nachdem der geworfene Ball zur Ruhe kommt, SHALL das werfende Team genau einen Schnipser ausführen dürfen. Danach MUST das andere Team am Zug sein.

#### Scenario: Schnipser nach Einwurf
- **WHEN** Team 2 eingeworfen hat und der Ball liegt
- **THEN** ist Team 2 noch einmal am Zug und danach Team 1

### Requirement: Wurf ins Aus
Landet oder rollt der geworfene Ball wieder ins Aus, SHALL das andere Team den nächsten Wurf erhalten.

#### Scenario: Einwurf ins Aus
- **WHEN** der eingeworfene Ball direkt wieder ins Seitenaus rollt
- **THEN** hat das andere Team Einwurf

### Requirement: Kein Tor aus dem Wurf
Tore SHALL nur durch einen Schnipser entstehen. Gelangt der geworfene Ball ins Tor, bevor er zur Ruhe gekommen ist, MUST das kein Tor sein, auch wenn er unterwegs Figuren berührt hat; es folgt Abstoß für das Team, dem das Tor gehört.

#### Scenario: Wurf rollt ins Tor
- **WHEN** ein Eckwurf direkt ins Tor rollt
- **THEN** zählt kein Tor und es gibt Abstoß

#### Scenario: Wurf prallt von Figur ins Tor
- **WHEN** der geworfene Ball von einer Figur abprallt und ins Tor rollt
- **THEN** zählt kein Tor und es gibt Abstoß
