# Spec Delta

## Purpose

Legt die Grundregeln des Spielablaufs fest: wer am Zug ist, was ein gültiger Zug ist, wann ein Foul vorliegt und wann ein Tor zählt.

## ADDED Requirements

### Requirement: Abwechselnde Züge
Die Teams SHALL sich abwechseln; jeder Zug besteht aus genau einem Schnipser. Nach Stillstand MUST das andere Team am Zug sein, außer eine Regel bestimmt etwas anderes (Tor, Aus, Foul, Elfmeter).

#### Scenario: Normaler Zugwechsel
- **WHEN** Team 1 schnippt, den Ball trifft und alles zur Ruhe kommt, ohne Tor oder Aus
- **THEN** ist Team 2 am Zug

### Requirement: Ball zuerst
Die geschnippte Figur SHALL den Ball berühren, bevor sie eine gegnerische Figur berührt. Trifft sie zuerst eine gegnerische Figur oder berührt sie den Ball während des ganzen Schnippers gar nicht, MUST das als Foul gewertet werden. Trifft sie zuerst eine eigene Figur und danach den Ball, ist das kein Foul. Beim Elfmeter gilt ein Fehlschuss nicht als Foul.

#### Scenario: Gegner zuerst
- **WHEN** die geschnippte Figur zuerst eine gegnerische Figur und danach den Ball trifft
- **THEN** wird ein Foul gewertet

#### Scenario: Eigener Mitspieler zuerst, dann Ball
- **WHEN** die geschnippte Figur zuerst einen eigenen Mitspieler und danach den Ball trifft
- **THEN** gibt es kein Foul und der Zug endet normal

#### Scenario: Ball verfehlt
- **WHEN** die geschnippte Figur den Ball nicht berührt, etwa bei einem zu schwachen Schnipser
- **THEN** wird ein Foul gewertet und das andere Team ist am Zug

### Requirement: Foulfolgen
Bei einem Foul SHALL der Foulzähler des foulenden Teams um 1 steigen, die Bewegung zu Ende laufen und das gefoulte Team am Zug sein. Ein Tor aus einem Foulzug MUST nicht zählen.

#### Scenario: Tor nach Foul
- **WHEN** die Figur zuerst einen Gegner trifft und der Ball danach ins Tor geht
- **THEN** zählt das Tor nicht, das Foul wird gezählt und es folgt Abstoß für das gefoulte Team

### Requirement: Drittes Foul
Erreicht ein Team 3 Fouls, SHALL das gefoulte Team einen Elfmeter erhalten und der Foulzähler des foulenden Teams MUST auf 0 zurückgesetzt werden.

#### Scenario: Elfmeter nach drei Fouls
- **WHEN** Team 2 sein drittes Foul begeht
- **THEN** bekommt Team 1 einen Elfmeter und Team 2 hat wieder 0 Fouls

### Requirement: Torerkennung
Ein Tor SHALL zählen, wenn der Ball die Torlinie zwischen den Pfosten vollständig überquert. Eigentore MUST zählen. Ein Tor beendet die Bewegung nicht vorzeitig, wird aber sofort angezeigt.

#### Scenario: Eigentor
- **WHEN** Team 1 den Ball ins eigene Tor schnippt
- **THEN** erhält Team 2 ein Tor

#### Scenario: Ball auf der Linie
- **WHEN** der Ball auf der Torlinie liegen bleibt
- **THEN** zählt kein Tor

### Requirement: Nach dem Tor
Nach einem Tor SHALL das Team, das das Tor kassiert hat, Anstoß haben.

#### Scenario: Anstoß nach Tor
- **WHEN** Team 1 ein Tor erzielt
- **THEN** hat Team 2 den nächsten Anstoß

### Requirement: Ball am Rand
Kommt der Ball nach einem Schnipser oder Wurf im Feld näher als eine Figurenbreite an einer Linie zur Ruhe, SHALL er automatisch senkrecht zur Linie so weit ins Feld gelegt werden, dass er eine Figurenbreite Abstand hat. Liegt dort eine Figur, MUST er weiter ins Feld gelegt werden, bis er frei liegt.

#### Scenario: Ball an der Seitenlinie
- **WHEN** der Ball 1 Einheit neben der Seitenlinie liegen bleibt
- **THEN** wird er vor dem nächsten Zug eine Figurenbreite von der Linie weg ins Feld gelegt

#### Scenario: Ball in der Ecke
- **WHEN** der Ball in einer Ecke nah an beiden Linien liegen bleibt
- **THEN** wird er von beiden Linien eine Figurenbreite weg gelegt
