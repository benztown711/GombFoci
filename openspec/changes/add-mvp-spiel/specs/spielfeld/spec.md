# Spec Delta

## Purpose

Beschreibt das Spielfeld als glatte Tischfläche mit zwei Toren sowie die Anordnung der Spielfiguren je Formation und Bildschirmausrichtung.

## ADDED Requirements

### Requirement: Spielfeldmaße
Das Spielfeld SHALL ein Rechteck im Seitenverhältnis 2:3 sein, mit Mittellinie, Mittelkreis, zwei Strafräumen, Elfmeterpunkten und je einem Tor in der Mitte der kurzen Seiten. Die Torbreite MUST eine zentrale Einstellung sein, Startwert etwa 7,5 Balldurchmesser (Torbreite rund das 4-fache eines Figurendurchmessers), Justierung im Spieltest. Figuren sind etwa 1,8-mal so groß wie der Ball.

#### Scenario: Feld wird gezeichnet
- **WHEN** ein Spiel startet
- **THEN** sind Mittellinie, Mittelkreis, beide Strafräume, beide Elfmeterpunkte und beide Tore sichtbar

### Requirement: Ausrichtung nach Bildschirm
Im Hochformat SHALL das Feld senkrecht (Tore oben und unten), im Querformat waagerecht (Tore links und rechts) dargestellt werden und den Bildschirm bestmöglich ausfüllen. Ein Drehen des Geräts MUST den Spielstand unverändert lassen.

#### Scenario: Handy quer
- **WHEN** das Spiel auf einem Handy im Querformat geöffnet wird
- **THEN** liegt das Feld waagerecht, die Anzeigetafel steht am Rand und das Feld nutzt die volle Höhe

#### Scenario: Gerät drehen
- **WHEN** während eines laufenden Spiels das Handy vom Hoch- ins Querformat gedreht wird
- **THEN** dreht sich das Feld mit und alle Figuren, der Ball, Stand und Uhr bleiben unverändert

### Requirement: Spielfiguren
Jedes Team SHALL so viele runde Spielfiguren in Teamfarbe haben, wie die Formation vorgibt. Eine Figur je Team MUST als Torwart markiert sein (Ring oder Handschuh-Symbol); spielerisch ist der Torwart eine normale Figur und darf sich auf dem ganzen Feld bewegen.

#### Scenario: Formation 2+1
- **WHEN** ein Spiel mit 2+1 startet
- **THEN** hat jedes Team drei Figuren, davon eine als Torwart markiert

#### Scenario: Torwart verlässt Strafraum
- **WHEN** der Torwart über die Mittellinie geschnippt wird
- **THEN** ist das erlaubt und das Spiel geht normal weiter

### Requirement: Grundaufstellung
Zu Spielbeginn und bei jedem Anstoß SHALL jedes Team seine Figuren in einer festen Grundaufstellung der gewählten Formation in der eigenen Hälfte haben, Torwart vor dem eigenen Tor.

#### Scenario: Grundaufstellung 3+1
- **WHEN** ein Spiel mit 3+1 beginnt
- **THEN** stehen bei jedem Team der Torwart vor dem Tor und drei Feldspieler in der eigenen Hälfte, keine Figur im Mittelkreis

### Requirement: Spielfeldbegrenzung
Ball und Figuren SHALL das Feld verlassen können, so wie auf einem Tisch. Eine Figur, die das Feld verlässt, MUST nach Ende der Bewegung an die nächste Stelle innerhalb der Linie zurückgesetzt werden.

#### Scenario: Figur rutscht ins Aus
- **WHEN** eine Figur über die Seitenlinie rutscht
- **THEN** steht sie nach dem Stillstand direkt innerhalb der Seitenlinie an der Austrittsstelle
