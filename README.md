# Sungrazer

Ein-Knopf-Arcade-Spiel als Web-App. Gehostet über GitHub Pages, Anmeldung und Ergebnisse über Firebase.

| Datei | Wofür |
|---|---|
| `index.html` | das Spiel |
| `config.js` | deine Firebase-Werte und Kontaktdaten, hier änderst du etwas |
| `admin.html` | Admin-Panel: wer wann online war, Bestwerte, Spieler löschen |
| `online.js` | Anmeldung und Übertragung der Ergebnisse |
| `firestore-regeln.txt` | Zugriffsregeln, gehören in die Firebase-Konsole (Firestore, Regeln) |
| `datenschutz.html` | Datenschutz-Seite mit Löschknopf für Spieler |
| `firebase-spiel.js`, `firebase-admin.js` | Firebase-Bibliothek 13.5.1, nicht ändern |
| `sw.js`, `manifest.webmanifest`, `icon-*.png`, `rubik.woff2`, `righteous.woff2`, `vorschau.jpg` | Installation als App, Symbol, Schrift |
| `kosmetik.js` | Kometen, Schweife, Sterne, Preise und die Bilder der Gadgets |
| `social.js` | Tageslauf, Duelle, Ranglisten, Crews und Einladungen |

## Wie die Ranglisten gegen falsche Punktzahlen geschützt sind

Jeder Lauf speichert seinen Startwert und wann gedrückt wurde. Wer eine Liste öffnet, spielt die Läufe unsichtbar nach und zeigt nur Einträge, deren Punktzahl stimmt. Wird am Spielablauf etwas geändert, muss `SIM` in `index.html` erhöht werden. Die Weltrangliste beginnt dann neu.

## Veröffentlichen

Jede Änderung auf `main` geht automatisch an Firebase Hosting (`.github/workflows/veroeffentlichen.yml`, Seite `sungrazer-game` in `firebase.json`). Dafür liegt der Schlüssel als Secret `FIREBASE_SCHLUESSEL` bei GitHub, nie im Projekt. `umzug.js` und `umzug.json` leiten Spieler von der alten Adresse weiter.
