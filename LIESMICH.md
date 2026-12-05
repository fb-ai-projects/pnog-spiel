# Die Tour – das PNOG-Spiel

Satire-Spiel vom Pflegeunternehmer-Kreis. Handy zuerst, keine Installation, keine Tracker, keine Daten an Dritte
(Schrift und three.js liegen im Ordner).

## Hochladen
Den ganzen Ordner auf den Webspace kopieren, z. B. nach `pflegeunternehmerkreis.de/pnog-spiel/`.
Dateien, die mit `._` beginnen, nicht mit hochladen (macOS-Reste von der SSD).

- Öffentlicher Link: `…/pnog-spiel/`
- Link für Mitglieder (anderes Ende, „schick's einem Kollegen“): `…/pnog-spiel/?kreis`

## Texte ändern
Alles in `js/daten.js`: Eilmeldungen, Situationen, Sprüche, Endgegner, Ergebnis-Typen, Kreis-Link, Impressum/Datenschutz.

## Testen ohne zu spielen
Lokal mit einem Webserver öffnen (Module laufen nicht über file://), dann:
- `?test=boss` springt zum Endgegner, `?test=ende` zum Abspann
- `&sek=20` spult vor, `&joker=1` setzt im Endkampf automatisch den Joker

## Aufbau
`index.html` (Bildschirme), `style.css`, `js/main.js` (3D-Welt mit three.js 0.170, Spiellogik), `js/daten.js` (Texte),
`fonts/` (Fredoka, SIL Open Font License), `js/lib/three.module.js` (MIT).
