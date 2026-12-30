# Kraftlog

Web-App (PWA) fürs Krafttraining: Trainingstagebuch mit Drop-, Super- und Rest-Pause-Sätzen, Übungsdatenbank mit 3D-Animation und Erklärung zu jeder Übung, fertige Pläne und ein Wissensteil zum Muskelaufbau mit Quellen.

**Live:** https://nicoxgr.github.io/kraftlog/

## Auf dem iPhone installieren

1. Link in Safari öffnen.
2. Teilen-Symbol > „Zum Home-Bildschirm“.
3. Die App startet dann im Vollbild und läuft auch offline.

Alle Daten liegen auf dem Gerät (IndexedDB). Unter Einstellungen > Daten lassen sie sich als Datei sichern und wieder einspielen. Wer will, schaltet dort den Cloud-Sync in ein eigenes privates Repo ein. Dort liest die App auch den CSV-Export aus Strong ein.

## Was sie kann

- **Training:** Sätze mit Gewicht und Wiederholungen, Zahlenfeld mit Scheibenrechner, Werte vom letzten Mal, Vorschlag zur Steigerung, Pausentimer mit Ton, Rekorde in Echtzeit
- **Umplanen im Training:** passende Alternativen, wenn ein Gerät belegt ist, und die Reihenfolge, in der du die Übungen wirklich gemacht hast. Beides steht im Verlauf, die Vorlage bleibt unverändert
- **Satzarten:** Aufwärmsatz, Dropsatz (bis dreifach), Supersatz und Giant Set, Rest-Pause, Myo-Reps, Cluster, Top-Satz und Back-off, AMRAP, Lengthened Partials, exzentrisch betont, Blood Flow Restriction. Dazu Versagen, Wiederholungen in Reserve, Teilwiederholungen, Tempo, Notizen und getrennte Seiten
- **Vorlagen:** Ordner, Zielbereiche, eigene Pausen, zehn fertige Pläne für 2 bis 6 Tage, Vorlagen aus dem bisherigen Verlauf
- **Übungen:** über 330 Übungen, davon 38 für Reha und Mobilität, eigene Übungen mit übernommener Animation
- **Auswertung:** Kalender, Sätze pro Muskel und Woche auf der Körperkarte, geschätztes 1RM, Volumen, Rekorde, Körpermaße
- **Wissen:** 35 Artikel in sieben Themen (Planung, Intensität, Muskelgruppen, Ernährung, Erholung, Gesundheit, Alltag), jeder mit Quellen und Angabe, wie sicher die Aussage ist. Pro Thema eine Liste mit Tipps auf einen Blick

## Pause im Hintergrund

iOS friert Web-Apps ein, sobald sie nicht mehr sichtbar sind. Der Timer rechnet deshalb mit Uhrzeiten und stimmt nach der Rückkehr sofort, klingeln kann Kraftlog aber nur im Vordergrund und nur, wenn das iPhone nicht stumm ist.

Einen Alarm am Sperrbildschirm kann Kraftlog nicht selbst stellen: iOS kennt für Web-Apps keine geplanten Mitteilungen, und ntfy.sh nimmt keine Nachrichten von Webseiten an. Wer einen eigenen Rechner im Tailnet hat, kann dort den Dienst aus `server/` laufen lassen. Kraftlog meldet ihm bei jeder Satzpause die Restzeit, und er schickt am Ende „Pause vorbei“ über die App ntfy. Einrichtung in [server/README.md](server/README.md).

## Cloud-Sync

Die App lädt den Stand nach jedem Training, beim Öffnen und beim Verlassen als `kraftlog.json` in ein privates GitHub-Repo, sobald sich etwas geändert hat. Jeder Upload ist ein Commit, frühere Stände bleiben also erhalten.

- **Einrichten:** leeres privates Repo anlegen, dann Einstellungen > Cloud-Sync. Der Schlüssel ist ein Fine-grained Token mit Schreibrecht auf „Contents“ für genau dieses Repo.
- **Das Gerät führt:** Es schreibt seinen Stand in die Cloud. Zurück geht es nur auf Knopfdruck.
- **Tipps:** Liegt im selben Repo eine `coach.json`, zeigt die App deren Beiträge auf der Startseite und unter Tipps. Ein Beitrag besteht aus Text und auf Wunsch aus Änderungen, etwa mehr Sätze in einer Vorlage oder eine andere Übung im ganzen Verlauf. Geändert wird erst nach „Übernehmen“, „Rückgängig“ stellt alles wieder her. Das Format steht in `js/coach.js`.
- **Schutz:** Weicht die Cloud vom letzten Upload ab oder fehlen in der App plötzlich viele Trainings, stoppt der Sync und fragt. Öffentliche Repos lehnt er ab.
- **Schlüssel:** liegt nur im `localStorage` des Geräts, nie im Backup und nie in der hochgeladenen Datei.

`node tools/report.mjs <Datei>` fasst eine solche Datei oder ein Backup lesbar zusammen. `node tools/coach.mjs` prüft die `coach.json` und spielt sie trocken durch.

## Technik

- HTML, CSS und JavaScript als ES-Module, kein Build-Schritt. Einzige Abhängigkeit ist three.js, es liegt in `vendor/`
- GitHub Pages aus `main`, Root, ohne Jekyll (`.nojekyll`)
- Service Worker (`sw.js`) legt alle Dateien für den Offline-Betrieb ab

| Pfad | Inhalt |
|---|---|
| `js/app.js`, `js/nav.js` | Hash-Router, Kopfzeile, Tabs, Leiste des laufenden Trainings, Updates |
| `js/store.js`, `js/db.js` | Daten im Speicher und in IndexedDB, Verlauf je Übung, Rekorde, Backup |
| `js/sync.js`, `js/coach.js` | Kopie in ein privates GitHub-Repo, Tipps von dort |
| `js/alarm.js`, `server/` | Alarm bei gesperrtem iPhone über einen eigenen Dienst |
| `js/calc.js`, `js/session.js`, `js/live.js` | Rechenregeln (1RM, Volumen, Steigerung), Aufbau eines Trainings, laufendes Training und Pause |
| `js/similar.js` | Alternativen zu einer Übung nach Muskeln, Satzart und Gerät |
| `js/editor.js` | Übungen und Sätze bearbeiten, gemeinsam für Training, Vorlagen und Verlauf |
| `js/views/`, `js/ui/` | Bildschirme und Bausteine |
| `js/csv.js` | Import aus Strong, Export als Tabelle |
| `js/anim/` | Figur, Skelett, Geräte, Kamera und Player |
| `js/anim/moves/` | Bewegungen je Übungsgruppe, Format in `js/anim/moves/README.md` |
| `data/exercises.js` | Katalog: Name, Gerät, Muskeln, Suchbegriffe |
| `data/texts/` | Ausführung, Merksätze, Fehler und Tipps je Übung |
| `data/plans.js`, `data/wissen/` | Pläne und Artikel |

## Neue Übung

1. Zeile in `data/exercises.js` ergänzen.
2. Text in `data/texts/<gruppe>.js` und Bewegung in `js/anim/moves/<gruppe>.js` anlegen. Prüfen mit `node tools/render.mjs ex /tmp/x.png <id>`.
3. `node tools/build.mjs` schreibt Vorschaubilder, Vorgaben und die Dateiliste für den Service Worker neu.
4. `npm test`.

## Tests

Nur die Werkzeuge brauchen Node und Playwright (`npm install`, dann `npx playwright install chromium webkit`).

| Skript | Prüft |
|---|---|
| `tools/check.mjs` (`npm run check`) | ohne Browser: Katalog, Texte, Pläne, Artikel, jede Animation auf Reichweite und Bodenkontakt, Rechenregeln, CSV, Alarmdienst mit nachgestelltem ntfy, Dateiliste |
| `tools/e2e.mjs` | in WebKit und Chromium: alle Bildschirme samt Layout, ein ganzes Training, Tausch und Reihenfolge, Pause und Rückkehr aus dem Hintergrund, Vorlagen, Pläne, Import, Backup, Cloud-Sync und Tipps mit nachgestelltem GitHub, Alarm mit nachgestelltem Dienst, kleiner Bildschirm, dunkles Design, Offline-Start und Update |

`node tools/e2e.mjs --only=webkit --part=workout --shots=<Ordner>` beschränkt den Lauf und legt Bilder ab.

## Release

`APP_VERSION` in `js/version.js` hochzählen, `node tools/build.mjs`, `npm test`, pushen. Installierte Apps melden die neue Version beim nächsten Öffnen.

Lokal testen: `node tools/serve.mjs 8100`, dann `http://localhost:8100`. Dort läuft kein Service Worker, Änderungen sind sofort sichtbar.

Die Inhalte ersetzen keine ärztliche oder physiotherapeutische Beratung. three.js steht unter der MIT-Lizenz (`vendor/THREE-LICENSE.txt`).
