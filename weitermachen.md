# Weitermachen — Stand 2026-11-28 (v2.20.0)

## Stand

- **v2.20.1 Deload-Saetze zaehlen mit (01.12.2026, Commit `a13d6b9`, NOCH
  NICHT GEPUSHT):** Gabriel deloadet ueber das Volumen, nicht ueber das
  Gewicht. Gate gruen, Browser-Tests v218 (angepasst), v2171, v219, v215,
  v216 gruen. Push/Deploy erst nach Gabriels laufendem Training (Handy
  evtl. noch auf 2.19 mit altem Sofort-Update) — danach `/save-state clean`.

- **v2.20.0 Update per Knopf (28.11.2026, live, per `version.json` geprueft):**
  Die App sucht beim Start, beim Zurueckholen (hoechstens 1x/Minute), stuendlich
  und von Hand; eine neue Version wartet fertig geladen, oben steht "Version x
  ist bereit" mit "Aktualisieren"; Einstellungen -> Info zeigt Version, Online,
  letzte Suche und Knopf. Eingespielt wird NUR per Tipp (Gabriel lehnte
  automatisches Einspielen ab; Uhrzeit-Fenster geht bei geschlossener Web-App
  nicht). Behebt nebenbei den Fehler, dass die alte Seite nach einem
  Hintergrund-Update Teile verlor. Regeln in der CLAUDE.md ("Update-Weg").
- Gate gruen (neu: `appupdate-test` 65 Faelle), Browser-Tests `v220-test`
  39/39 (zwei echte Builds, eigener Pages-Nachbau), `v219-test` 31/31,
  `v218-test` 39/39, `v2171-test` 54/54, `v216-test` und `v215-regress` gruen.
  Commit `aae7e16`, Tag `v2.20.0`, Deploy-Lauf gruen.
- **Ordner `C:\Projekte\Fitness%20Tracker` war kein Backup:** `v215-regress`
  und `v216-test` bauten den Fotopfad mit `%20` (URL nicht dekodiert). Beide
  nutzen jetzt `fileURLToPath`, die 16 Fotos liegen in
  `privat\browsertests\fotos`, der Ordner ist weg.
- **Rueckkehrpunkte:** `53ae789` (vor v2.20.0), `aae7e16` (v2.20.0),
  `ae449eb` (vor v2.19.0), `60583bc` (v2.18.0), `fff294e` (v2.17.1),
  `3884fef` (v2.17.0), `81f8cf4` (v2.16.0), `c93e0cc` (v2.15.0), `8d218e3`
  (v2.14.1), `cc437fd` (v2.14.0), `8dcb6fe` (v2.13.0), `4bdfb2d` (v2.12.0),
  `c4b7201` (v2.11.0), `dceae27` (v2.10.0), `b9e7498` (v2.6.0); jede Version
  auch ueber ihren Tag. Datenbank-Schema seit v2.x unveraendert (Dexie v4).
  Commit-Kennungen von vor dem 27.11. gelten nicht mehr (Historie
  bereinigt); die alte Historie liegt in
  `privat\historie-vor-umschreiben-2026-11-27.bundle` (enthaelt die Namen,
  nie hochladen).

## Stolperfallen (aktuell)
- **Umstieg auf 2.20.0 braucht einmal den alten Weg:** 2.19.0 kennt die
  Leiste noch nicht. Erst wenn ein Handy 2.20.0 zeigt, greift der Knopf.
  Testen laesst er sich erst mit einer NOCH neueren Version (Naechste
  Schritte 1).
- **`v215-regress.mjs` und `v216-test.mjs` starten KEINEN eigenen Server:**
  vorher `node node_modules/vite/bin/vite.js preview --port 4199 --strictPort`
  starten (lauscht nur auf ::1), sonst Abbruch "Zeitueberschreitung
  .bottom-nav". `v220-test`, `v219-test`, `v218-test` und `v2171-test`
  starten ihren eigenen Server.
- **Browser-Tests liegen in `privat\browsertests\`** (gitignoriert, nur im
  Hauptbaum): `v220-test.mjs` (Update-Weg, baut A und B nach
  `v220-builds\`, dauert gut 2 min wegen der Minute Mindestabstand),
  `v219-test.mjs` (Hantel-Bildchen, prueft seit heute "mindestens 2.19.0"),
  `v218-test.mjs` (Deload-Wochen), `v2171-test.mjs` (Steigern-Erinnerung),
  `v216-test.mjs` (Zyklus), `v215-regress.mjs`. `v217-test.mjs` ist veraltet
  (prueft noch Puls und Einheiten-Regel). Bricht ein Test bei "[Einstellung]
  Zeitueberschreitung" ab, war es vermutlich ein Wettlauf zwischen Tipp und
  Laden der Einstellungen; einfach erneut laufen lassen.
- **Quick-Log vom Sperrbildschirm** ist im Browser nur nachgestellt
  (IndexedDB-Schreiben plus MessageEvent); der echte Service Worker laeuft
  nur am Handy (Geraetetest-Liste).
- **Vue entfernt den Leerraum zwischen Spans:** `textContent` der
  Zyklus-Zeile liest "Zyklustag 21ändern". Im Test die Kinder einzeln lesen.
- **Browser-Test mit zwei Personen:** Beim App-Start ohne eigenes Training
  setzt `resetActiveUsers` die Besetzung auf den Standard-Nutzer zurueck —
  localStorage vorab setzen reicht nicht. Im Test die zweite Person per
  Farbkreis (`.start-nutzer-kreis`, title = Name) dazunehmen.
- **Headless-Chrome aus Claude heraus:** Profilordner NICHT unter AppData
  (die App-Kapsel virtualisiert ihn, IndexedDB scheitert mit "backing
  store"). Erprobt: `C:\Users\chime\fittrack-testprofil-<zeit>`, danach
  loeschen. Navigation per `__vue_app__...$router.push`. Jedes "Fenster zu"
  als Pruefung werten — ein still offenes Blatt verdeckte sonst zwei Fehler.
  Testserver: launch.json "Vite Preview (eigener Port 4199)".
- **ChatGPT-Konto steht auf dem Gratis-Tarif** (09.10., vorher Plus): drei
  Bilder am Stueck gingen durch, danach Werbung fuer Plus.
- **Derselbe Trainingstag am selben Tag erneut gestartet** uebernimmt den Stand
  seines Logs (gewollt) — Starttests brauchen einen Tag ohne heutigen Log.
- **Ein Handy, das offline ein altes Geraet haelt,** koennte es beim
  naechsten Satz zurueckschreiben. Pruefen mit `uebungen-cloud.mjs`; falls
  noetig `uebungen-korrigieren.mjs --gruppe geraete` erneut (Trockenlauf
  zuerst).
- **Beinplan nach dem Tausch:** Platz 3 = Leg Extension, Platz 7 = Leg Curl
  (so wurde trainiert). Umsortieren nur auf Gabriels Wunsch.
- **Rollback auf v1.8.1 nur mit Hotfix:** ein Handy auf Schema v4 wirft mit der
  unveraenderten v1.8.1 einen Versionsfehler. Rezept: `docs/plan-fittrack-v2.md`.
- **Browser-Pane:** ausgeblendet steht `requestAnimationFrame` still; besser
  Headless (CLAUDE.md). `preview_start` oeffnet sie auf `localhost` — dort
  keine Testdaten (koennte angemeldet sein).
- **Thumbnail-Tipps stoppen die Weiterleitung** (`@click.stop`);
  **UserSelectModal uebernimmt nur ueber Bestaetigen** — beibehalten.

## Naechste Schritte (Claude)
1. **Probe-Version fuer den Update-Weg, nur auf Gabriels Wort:** Sobald beide
   Handys 2.20.0 zeigen, eine 2.20.1 (nur Versionssprung plus
   CHANGELOG-Zeile) ausliefern, damit Gabriel Leiste und Knopf am Handy
   pruefen kann (`docs/tests/v2.20.0-handy.md`, zweiter Block). Alternativ
   testet das naechste echte Update den Weg.
2. **Handy-Tests v2.10.0 bis v2.16.0 bestanden** (Gabriel 17.11.2026: "alle
   alten Versionen getestet, alles funktioniert"). Kommt doch noch etwas:
   Regeln stehen in der CLAUDE.md, Aenderungen je Version im CHANGELOG,
   Checklisten unter `docs/tests/`.
3. **Hantel-Bildchen nach Gabriels Rueckmeldung nachjustieren:** Groesse und
   Farbe stehen nur in `src/components/shared/UebungsName.vue` (Stil
   `.hantel-bild`), die Regel nur in `src/utils/hantelBild.js`.
4. **Alte Commit-Links:** am 27.11. lieferten zwei alte Kennungen bei
   GitHub schon 404, darum keine Support-Anfrage. Taucht ein alter Stand
   doch wieder auf, Support bitten, "cached views" zu entfernen.
5. **Fruehere Versionen:** v2.9 1RM in `utils/verlauf.js`; v2.8.1
   `utils/trainingGeraet.js`; v2.8 `UebungsVerlauf.vue`; v2.7
   `StartNutzerwahl.vue`, `resetActiveUsers`; v2.4 Tastatur `Modal.vue`,
   Saetze `scripts/saetze-test.mjs`; Quick-Log `buildNotificationQuickLog`,
   `public/sw-custom.js`; v2.5 `PlanningView.vue`; v2.6 Bilder nach
   `docs/uebungsbilder-chatgpt.md`. Neue Uebungen: zuerst `uebungen-cloud.mjs`.
6. **Weitere Bilder nur auf Zuruf** (Kandidaten: Kurzhantel- und
    Schraegbank-Kurzhantel-Druecken); Herunterladen nur mit Gabriels Ja.
7. **Vorgaben nachrechnen, sobald echte Laeufe da sind:** Ablauf in
    `docs/laufplan-vorgaben.md` Abschnitt 5; Garmin-Abgleich zuerst in
    `scripts/runmatch-test.mjs`.
8. Rueckmeldungen in die Plananpassung einbauen (`lauf-cloud.mjs holen`,
    Regeln in `docs/laufplan-format.md` Abschnitt 5) — seit v2.12 mit
    Zyklustag (`feedback.cycleDay`) und ungeplanten Laeufen ("Stattdessen: ...").
9. Wdh-Luecke erneut gemeldet: Diagnose in die App bauen, nicht raten.
10. Paket 3 des Laufplaners (Wochenbericht per Telegram) nur nach
    ausdruecklicher Freigabe.

## Offen
- **Im intervals.icu-Konto von user2 liegt noch keine Aktivitaet** (seit
  19.07.); erster echter Garmin-Test mit einem Plan-Lauf.
- **Der erste Lauf von user1 ist der eigentliche Test der Garmin-Anbindung**
  — das Konto bekommt nur Laeufe nach dem Verbinden (Stand 10.09.). Seit
  v2.12 auch: ein spontaner Lauf, den die Uhr dem geplanten zuordnet, laesst
  sich per "Anders gelaufen" umhaengen (nur im Test mit Testdaten belegt).
- Zurueckgestellt, nur auf Zuruf: **V8**, **I1**, **I5**, **I8**,
  **I9** — Beschreibungen in `verbesserungen.md`.

## Was Gabriel selbst tun muss
- [ ] Umstieg auf 2.20.0 auf beiden Handys, einmal noch der alte Weg: App ganz schliessen, oeffnen, 30 s warten, ganz schliessen, oeffnen; unter Settings -> Info muss 2.20.0 stehen. Danach Handy-Test docs/tests/v2.20.0-handy.md (erster Block sofort, zweiter beim naechsten Update) (seit 2026-11-28)
- [ ] Handy-Test v2.19.0: docs/tests/v2.19.0-handy.md (Hantel-Bildchen, Groesse am Handy beurteilen) (seit 2026-11-27)
- [ ] Gerätetest v2.17.0: docs/tests/geraetetest-plan-steigern-erinnerung.md durchklicken (seit 2026-11-18)
- [ ] Handy-Test v2.17.1: docs/tests/v2.17.1-handy.md (gestrichelter Ring, drei volle Wochen) (seit 2026-11-22)
- [ ] Je Person die letzte echte Deload-Woche eintragen (Startbildschirm, Zeile antippen, Woche in der Liste antippen), sonst steht dort "Noch keine Deload-Woche eingetragen" (seit 2026-11-22)
- [ ] Handy-Test v2.18.0: docs/tests/v2.18.0-handy.md (Deload-Wochen) (seit 2026-11-22)
