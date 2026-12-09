# Spec Delta

## Purpose

Beschreibt, wie ein Spieler eine Figur schnippt und wie sich Figuren und Ball danach bewegen und zusammenstoßen.

## ADDED Requirements

### Requirement: Figur auswählen
Der Spieler am Zug SHALL genau eine eigene Figur antippen bzw. anklicken können, um sie zu schnippen. Gegnerische Figuren und der Ball MUST nicht auswählbar sein.

#### Scenario: Gegnerfigur antippen
- **WHEN** der Spieler am Zug eine gegnerische Figur antippt
- **THEN** passiert nichts und es erscheint keine Zielhilfe

### Requirement: Schleuder-Schnipser
Nach Auswahl SHALL der Spieler von der Figur weg ziehen; Schussrichtung ist entgegengesetzt zur Zugrichtung, Kraft wächst mit der Zuglänge bis zu einem Maximum. Beim Loslassen MUST die Figur abgeschossen werden. Eine Zuglänge unter einer Mindestschwelle MUST als Abbruch gelten.

#### Scenario: Schuss nach vorn
- **WHEN** der Spieler die Figur auswählt, nach unten zieht und loslässt
- **THEN** bewegt sich die Figur nach oben, umso schneller, je weiter gezogen wurde

#### Scenario: Abbruch
- **WHEN** der Spieler nur minimal zieht und loslässt
- **THEN** wird nicht geschossen und der Zug läuft weiter

### Requirement: Kraft durch Halten
Bleibt der Finger bzw. die Maus nach dem Auswählen nahe an der Figur, SHALL die Kraft mit der Haltedauer steigen (0 auf 100 % in etwa 1,5 s, danach bleibt sie bei 100 %). Die Richtung ergibt sich aus einer kleinen Ziehbewegung; ohne Ziehen zielt der Schnipser auf den Ball. Wird weiter gezogen, gilt wieder die Zuglänge als Kraft.

#### Scenario: Halten am Spielfeldrand
- **WHEN** der Spieler eine Figur am Rand antippt und 1,5 Sekunden hält, ohne zu ziehen
- **THEN** zeigt die Kraftanzeige 100 % und der Pfeil zeigt auf den Ball; beim Loslassen wird mit voller Kraft auf den Ball geschnippt

### Requirement: Zielhilfe
Während des Ziehens SHALL eine Richtungslinie und eine Kraftanzeige (0 bis 100 %) erscheinen. Die Linie MUST nur die Richtung zeigen, nicht den Abprallweg am Ball.

#### Scenario: Ziehen zeigt Hilfe
- **WHEN** der Spieler eine Figur zieht
- **THEN** sieht er Richtungspfeil und Kraftbalken

### Requirement: Bewegungsphysik
Figuren und Ball SHALL wie auf einer glatten Tischfläche gleiten und durch Reibung abbremsen. Stöße zwischen Körpern MUST nach Trefferwinkel und Masse abprallen (Billard-Prinzip); der Ball ist leichter als eine Figur. Gleiche Eingaben MUST gleiche Bewegungen ergeben.

#### Scenario: Gerader Treffer
- **WHEN** eine Figur den ruhenden Ball mittig trifft
- **THEN** rollt der Ball in Schussrichtung weiter und die Figur wird langsamer

#### Scenario: Schräger Treffer
- **WHEN** eine Figur den Ball seitlich trifft
- **THEN** läuft der Ball schräg weg, entsprechend dem Trefferwinkel

#### Scenario: Wiederholbarkeit
- **WHEN** derselbe Schnipser zweimal aus derselben Lage ausgeführt wird
- **THEN** sind Endpositionen identisch

### Requirement: Stillstand
Ein Schnipser SHALL erst als beendet gelten, wenn alle Körper zur Ruhe gekommen sind. Während der Bewegung MUST keine neue Eingabe möglich sein.

#### Scenario: Eingabe während Bewegung
- **WHEN** der Ball noch rollt und ein Spieler eine Figur antippt
- **THEN** wird die Eingabe ignoriert

### Requirement: Torpfosten
Die Torpfosten SHALL feste Hindernisse sein, an denen Ball und Figuren abprallen.

#### Scenario: Pfostentreffer
- **WHEN** der Ball den Pfosten trifft
- **THEN** prallt er ab und zählt nur als Tor, wenn er danach vollständig die Torlinie zwischen den Pfosten überquert
