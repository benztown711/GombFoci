# Spec Delta

## Purpose

Beschreibt den Elfmeter nach dem dritten Foul und das Elfmeterschießen bei Unentschieden.

## ADDED Requirements

### Requirement: Elfmeter-Ablauf
Beim Elfmeter SHALL nur Ball, ein Schütze und der Torwart des verteidigenden Teams im Spiel sein; alle anderen Figuren werden ausgeblendet. Zuerst MUST der Verteidiger den Torwart innerhalb von 5 Sekunden auf der Torlinie verschieben; danach MUST der Schütze innerhalb von 5 Sekunden um den Ball positioniert und geschnippt werden.

#### Scenario: Torwart stellen
- **WHEN** ein Elfmeter beginnt
- **THEN** kann der Verteidiger den Torwart nur entlang der Torlinie verschieben, 5 Sekunden lang

#### Scenario: Schütze positionieren und schießen
- **WHEN** die Torwartphase endet
- **THEN** darf der Schütze innerhalb von 5 Sekunden um den Ball gesetzt und geschnippt werden, der Torwart bleibt fest stehen, bis er getroffen wird

#### Scenario: Schusszeit abgelaufen
- **WHEN** der Schütze nicht innerhalb von 5 Sekunden schnippt
- **THEN** gilt der Elfmeter als verschossen

### Requirement: Elfmeterpunkt
Der Ball SHALL auf dem Elfmeterpunkt liegen. Startwert für den Abstand zum Tor sind 50 % der Feldlänge (Mittellinie); der Wert ist eine zentrale Einstellung und wird im Spieltest justiert.

#### Scenario: Ballposition
- **WHEN** ein Elfmeter beginnt
- **THEN** liegt der Ball auf dem Elfmeterpunkt

### Requirement: Nach dem Elfmeter
Nach einem verwandelten Elfmeter SHALL das Team, das das Tor kassiert hat, Anstoß haben. Nach einem verschossenen Elfmeter MUST der Verteidiger Abstoß haben, und alle Figuren stehen wieder dort, wo sie vor dem Elfmeter standen.

#### Scenario: Elfmeter verschossen
- **WHEN** der Torwart den Ball abwehrt
- **THEN** stehen alle Figuren wieder an ihren alten Plätzen und der Verteidiger hat Abstoß

### Requirement: Elfmeterschießen bei Unentschieden
Steht es bei Spielende unentschieden, SHALL ein Elfmeterschießen folgen: abwechselnd je 5 Schüsse, dann Sudden Death. Es MUST enden, sobald ein Team uneinholbar führt. Ablauf je Schuss wie beim Elfmeter.

#### Scenario: Vorzeitige Entscheidung
- **WHEN** es nach je 3 Schüssen 3:0 steht
- **THEN** endet das Elfmeterschießen und Team 1 gewinnt

#### Scenario: Sudden Death
- **WHEN** es nach je 5 Schüssen 4:4 steht
- **THEN** schießen beide Teams abwechselnd je einmal weiter, bis nach einer Runde ein Team vorn liegt

#### Scenario: Anzeige
- **WHEN** ein Elfmeterschießen läuft
- **THEN** zeigt die Anzeige je Team die Schüsse als Treffer- oder Fehlschuss-Symbole
