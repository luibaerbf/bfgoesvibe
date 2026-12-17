# Bauerfeind Sports

Die Startseite unter `/` führt zu ausgewählten Sportarten und zum Ambassador-Programm unter `/ambassadors/`. Produkt- und Servicelinks öffnen den bestehenden Bauerfeind-Sports-Shop.

## Starten

Node.js 22 oder neuer genügt. Die Anwendung benötigt keine zusätzlichen Pakete.

```sh
npm run check
npm start
```

Der Server lauscht standardmäßig auf Port 3000. `PORT` ändert den Port. Ohne weitere Einstellungen läuft das Formular im Vorschau-Modus mit gekennzeichneten Testbewerbungen. Der Server validiert die Angaben und verwirft sie danach.

## Bewerbungen entgegennehmen

```sh
APPLICATIONS_DIR=/pfad/zum/privaten/bewerbungsordner npm start
```

Für den Livebetrieb benötigt der Node-Server HTTPS über einen Reverse Proxy und ein persistentes, nur für berechtigte Personen lesbares Verzeichnis außerhalb von `public/`. Der Server speichert jede Bewerbung als einzelne JSON-Datei mit Eingangszeitpunkt. Es gibt keinen öffentlichen Lese-Endpunkt. Ein Team kann die Daten über den geschützten Serverspeicher abrufen. Eine E-Mail-Benachrichtigung ist nicht eingerichtet.

Vor Veröffentlichung sind die verlinkten Datenschutzhinweise mit dem tatsächlichen Bewerbungsprozess abzugleichen. Zugriffe und Löschfristen werden beim Betrieb festgelegt.

## Bild- und Textquellen

Logo, Schriften und Sportfotografien stammen von [Bauerfeind Sports](https://www.bauerfeind-sports.de/). Die Profilkarten verlinken auf die jeweiligen redaktionellen Quellen für die [Hahner-Zwillinge](https://www.bauerfeind-sports.de/marathon-training/), [Thomas Röhler](https://www.bauerfeind-sports.de/fitness-uebungen-mit-thomas-roehler/) und [Julian Witting](https://www.bauerfeind-sports.de/interview-julian-witting/).

Die Bildstrecke des Ambassador-Programms verwendet Motive aus den Themenwelten [Marathon-Vorbereitung](https://www.bauerfeind-sports.de/marathon-vorbereitung/), [Volleyball](https://www.bauerfeind-sports.de/volleyball/) und [Laufen](https://www.bauerfeind-sports.de/themenwelt-laufen/).
