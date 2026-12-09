# Spec Delta

## Purpose

Beschreibt Anzeigetafel, Spielhinweise, Tor-Jubel und Ton, damit beide Spieler jederzeit wissen, was los ist.

## ADDED Requirements

### Requirement: Anzeigetafel
Eine Anzeigetafel SHALL ständig Teamnamen mit Farbe, Spielstand, Restspielzeit und die Fouls je Team (0 bis 3 als Punkte) zeigen.

#### Scenario: Foul wird angezeigt
- **WHEN** Team 1 ein Foul begeht
- **THEN** zeigt die Tafel bei Team 1 einen gefüllten Foulpunkt mehr

### Requirement: Wer ist dran
Es SHALL jederzeit deutlich erkennbar sein, welches Team am Zug ist (farbige Markierung, Zugtimer, auswählbare Figuren hervorgehoben).

#### Scenario: Zugwechsel sichtbar
- **WHEN** der Zug von Team 1 zu Team 2 wechselt
- **THEN** sind nur noch die Figuren von Team 2 hervorgehoben

### Requirement: Spielhinweise
Bei jeder Regelentscheidung SHALL ein kurzer Hinweis erscheinen, z. B. "Foul!", "Einwurf Gast", "Ecke Heim", "Abstoß", "Elfmeter!", "Zeit abgelaufen".

#### Scenario: Foul-Hinweis
- **WHEN** ein Foul gewertet wird
- **THEN** erscheint für etwa 1,5 Sekunden "Foul!" mit dem Namen des foulenden Teams

### Requirement: Tor-Jubel
Bei einem Tor SHALL eine Jubel-Animation in der Farbe des Torschützen-Teams (z. B. Konfetti und großer "TOR!"-Schriftzug) mit Jubelton laufen, maximal 3 Sekunden, per Antippen überspringbar.

#### Scenario: Jubel überspringen
- **WHEN** während der Jubel-Animation getippt wird
- **THEN** endet sie sofort und der Anstoß beginnt

### Requirement: Ton
Das Spiel SHALL Geräusche für Schnipser, Zusammenstöße, Pfiff und Tor haben. Ein Ton-Schalter MUST jederzeit erreichbar sein und seine Einstellung gespeichert werden.

#### Scenario: Ton aus
- **WHEN** der Ton ausgeschaltet ist
- **THEN** ist bei Toren kein Jubelton zu hören
