# Weitermachen — Stand 2026-12-30 (v2.24.0)

## Stand

- **v2.24.0 (30.12.2026): Hip Abduction und seated leg extension je als
  "Kabelzug: ..." und "Gewichte: ..."** (Auftrag Gabriel; eine Karte, wischen).
  **OFFENER AUFTRAG, falls hier nicht "erledigt" steht:** die History in der
  Cloud aufteilen, sobald kein Training von heute mehr offen ist (die Bremse
  prueft das): `node .\scripts\uebungen-aufteilen.mjs` als Trockenlauf
  (30.12.: 14 Saetze ziehen um, 59 von user1 bleiben), dann `--jetzt`.
  **Geprueft:** Gate gruen, `v224-test.mjs` 2 x 16, Regression v2211 und v223
  gruen. **Nicht geprueft:** echtes Handy.
- **v2.23.2 live (29.12.2026): echte Umlaute in allen App-Texten** (I16),
  Waechter `scripts/umlaute-test.mjs` im Gate. **Geprueft:** Gate und
  Browser-Tests v215 bis v223 und v2231 gruen, ausser v222 (Firebase-
  Emulator nicht gestartet; in der Cloud-Anbindung aenderten sich nur drei
  Protokolltexte).
- **v2.23.1 live (29.12.2026): "Update hakt" behoben** (V20). Regel in der
  CLAUDE.md ("Der Service Worker fasst Firestore nie an"). **Geprueft:** Gate
  gruen, neuer Browser-Test `v2231-test.mjs` (Update bei offener
  Cloud-Verbindung), Regression v220, v2211, v219, v223 gruen. **Am Handy
  bestaetigt** (Gabriel 29.12.2026): Sprung von 2.23.1 auf 2.23.2 per Tipp
  ohne Haken.
- **v2.23.0 live (29.12.2026): Karte zeigt alle Saetze vom letzten Mal,
  Uebungen im Training verschieben, Vergleich passend zur Reihenfolge**
  (I12-I14, Freigabe Gabriel). Dazu flacherer Kopf und flachere Karten.
  Regeln in der CLAUDE.md ("Karte im Training", "Uebungen im Training
  verschieben", "Vergleich nach Reihenfolge").
- **Geprueft:** Gate gruen; neuer Browser-Test `v223-test.mjs` 38/38 und
  18/18; Regression v215, v216, v2171, v218, v219, v220, v2211 und v222
  (Firebase-Emulator) gruen. v222 fand dabei einen alten Fehler: Saetze vom
  Sperrbildschirm waehrend des Ladens blieben unsichtbar (behoben).
  **Nicht geprueft:** echtes Handy (Ziehgefuehl, Vibrieren, Lesbarkeit) —
  `docs/tests/v2.23.0-handy.md`.
- **v2.22.0 live (23.12.2026): ehrliche Sync-Anzeige** (Anlass: Gabriel
  trainiert in der Woche nach dem 23.12. im Flugmodus). Einstellungen ->
  Cloud-Sync zeigt "Offline" und die Zahl der wartenden Aenderungen,
  "Alles hochgeladen" nur nach Bestaetigung vom Server; Fehler rot mit ID;
  "Rueckgaengig" und Loeschen haengen ohne Netz nicht mehr; Bitte an den
  Browser, die Daten zu behalten. Regeln in der CLAUDE.md und in
  `src/utils/syncAnzeige.js`.
- **Geprueft:** Gate gruen; neuer Browser-Test `v222-test.mjs` 37/37 mit
  Anmeldung gegen den Firebase-Emulator (zwei Trainings im Flugmodus, harte
  Neustarts, danach Handy und Cloud gleich); Regression v215, v216, v2171,
  v218, v219, v220, v2211 gruen. **Nicht geprueft:** echtes Handy, und ob
  Android den Speicherschutz gewaehrt (am PC lehnt Chrome ab).
- **v2.21.1 live (03.12.2026): neue Uebungen kommen ohne Einstellungen auf
  alle Handys** (Wunsch Gabriel, Weg 1 von drei: Claude schreibt sie per
  Skript in die Cloud). Neu: `scripts/uebungen-anlegen.mjs` (Trockenlauf,
  `--jetzt`, Sicherung, atomar, Nachkontrolle), Regeln in
  `src/utils/standardAbgleich.js`, Vertrag
  `scripts/standardabgleich-test.mjs` (im Gate). Die beiden Knoepfe in den
  Einstellungen nutzen dieselben Regeln und sind nur noch Notweg;
  "Standard-Uebungen laden" setzt das Bild gleich mit. Ablauf in der
  CLAUDE.md und im Projekt-Skill `/deploy` (Schritt 9).
- **Geprueft:** Gate gruen, neuer Browser-Test `v2211-test.mjs` 19/19,
  Regression `v219-test.mjs` 31/31. Trockenlauf gegen die echte Cloud:
  "nichts zu tun" (Bulgarian Split Squats DB stand schon samt Bild drin).
  Ein Probelauf im Speicher zeigte: Eine neu angelegte Uebung bekaeme genau
  die Felder und Typen, die die App selbst schreibt. Deploy-Lauf gruen,
  `version.json` meldet 2.21.1, der neue Text steckt im ausgelieferten
  Bundle.
- **Noch nie echt geschrieben:** Den ersten `--jetzt`-Lauf gibt es erst mit
  der naechsten neuen Uebung (siehe Naechste Schritte 1).
- **V19 erledigt (03.12.2026):** Vornamen aus der oeffentlichen Historie
  entfernt (drei Commits ab dem save-state vom 01.12. neu, Force-Push mit
  Freigabe Gabriel, Tag v2.21.1 neu), Waechter `scripts/namen-waechter.mjs`
  im Gate und als Git-Hook. Sicherung des alten Stands:
  `privat\historie-vor-umschreiben-2026-12-03.bundle` (enthaelt die Namen,
  nie hochladen).
- **Rueckkehrpunkte:** `ae0d23c` (vor v2.24.0), `8feab86` (v2.23.2), `4756ab2` (vor v2.23.2), `6b33c08` (v2.23.1), `4b441e3` (vor v2.23.1), `7aa9615` (v2.23.0), `d27cb65` (vor v2.23.0),
  `1421ae3` (v2.22.0), `2789c7d` (vor v2.22.0),
  `c160f4e` (v2.21.1), `19e93d2` (vor v2.21.1),
  `76c60ac` (v2.21.0), `a13d6b9` (v2.20.1), `e0b4814` (vor v2.20.1),
  `aae7e16` (v2.20.0), `ae449eb` (vor v2.19.0), `60583bc` (v2.18.0),
  `fff294e` (v2.17.1), `3884fef` (v2.17.0), `81f8cf4` (v2.16.0), `c93e0cc`
  (v2.15.0), `8d218e3` (v2.14.1), `cc437fd` (v2.14.0), `8dcb6fe` (v2.13.0);
  jede Version auch ueber ihren Tag. Datenbank-Schema seit v2.x
  unveraendert (Dexie v4). Commit-Kennungen von vor dem 27.11. gelten nicht
  mehr, ebenso `6d6cd4f`, `5e8c2fa` und `25fe9cd` (01.-03.12.); die alten
  Historien liegen in `privat\historie-vor-umschreiben-2026-11-27.bundle`
  und `...-2026-12-03.bundle` (enthalten die Namen, nie hochladen).

## Stolperfallen (aktuell)
- **Der Sprung von 2.23.0 oder aelter kann noch haken** (der alte Service
  Worker laeuft noch): App ganz schliessen, neu oeffnen. Gabriels Handy stand am 29.12. auf
  2.22.0.
- **ChatGPT-Gratis-Konto: drei Bilder je 24 Stunden.** Chat mit den drei
  Bulgarian-Bildern: `chatgpt.com/c/6b0f02de-8734-83ed-96ce-dca6127c5078`.
- **Analyse-Werkzeug (nur lesend, ausserhalb des Repos):**
  `C:\Users\chime\fittrack-analyse\holen.mjs` holt alle Collections ueber
  `scripts/lib/cloud-rest.mjs` als JSON, `zeitreihe.js` zeigt je Uebung die
  Saetze von user2, `workouts.js` die Trainings mit Satzzahl je Person.
  Enthaelt Echtdaten — nie ins Repo.
- **`v215-regress.mjs` und `v216-test.mjs` starten KEINEN eigenen Server:**
  vorher `node node_modules/vite/bin/vite.js preview --port 4199 --strictPort`
  starten (lauscht nur auf ::1), danach beenden. `v2211-test`, `v220-test`,
  `v219-test`, `v218-test` und `v2171-test` starten ihren eigenen Server.
- **`v222-test.mjs` braucht den Firebase-Emulator** (`firebase-tools@14`,
  laeuft mit Java 17; ab Version 15 braucht er Java 21). Er lag im
  Arbeitsordner der Sitzung und ist nicht fest installiert. Ports 4281/4282,
  Start im Kopf des Tests. Vorher den Test-Build neu bauen (`v222-build`),
  sonst prueft er die alte App.
- **Freie Ports nie per `netstat | grep LISTENING` pruefen:** das deutsche
  Windows schreibt "ABHOEREN", der Fund bleibt leer. `Get-NetTCPConnection
  -State Listen` nehmen.
- **Browser-Tests einzeln oder hoechstens zu dritt starten:** zu viert lief
  `v219-test` am 23.12. einmal rot und danach allein gruen.
- **Browser-Tests liegen in `privat\browsertests\`** (gitignoriert, nur im
  Hauptbaum): `v224-test.mjs` (Varianten Kabelzug/Gewichte), `v223-test.mjs` (Karte, Verschieben, Vergleich; ohne
  Argument laufen beide Teile gleichzeitig), `v222-test.mjs` (Flugmodus und Cloud), `v2211-test.mjs` (Knoepfe im Uebungskatalog der
  Einstellungen), `v220-test.mjs` (Update-Weg, gut 2 min), `v219-test.mjs`
  (Hantel-Bildchen), `v218-test.mjs` (Deload-Wochen, seit 01.12. mit
  Deload ueber das Volumen), `v2171-test.mjs` (Steigern-Erinnerung),
  `v216-test.mjs` (Zyklus), `v215-regress.mjs`. `v217-test.mjs` ist
  veraltet. Bricht ein Test bei "[Einstellung] Zeitueberschreitung" ab,
  einfach erneut laufen lassen.
- **Quick-Log vom Sperrbildschirm** ist im Browser nur nachgestellt; der
  echte Service Worker laeuft nur am Handy.
- **Vue entfernt den Leerraum zwischen Spans:** `textContent` klebt die Teile
  zusammen. Im Test die Kinder einzeln lesen.
- **Browser-Test mit zwei Personen:** `resetActiveUsers` setzt beim Start
  ohne eigenes Training zurueck — zweite Person per Farbkreis
  (`.start-nutzer-kreis`, title = Name) dazunehmen.
- **Headless-Chrome aus Claude heraus:** Profilordner NICHT unter AppData
  (IndexedDB scheitert mit "backing store"). Erprobt:
  `C:\Users\chime\fittrack-testprofil-<zeit>`, danach loeschen.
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
  Headless. `preview_start` oeffnet sie auf `localhost` — dort keine Testdaten.
- **Thumbnail-Tipps stoppen die Weiterleitung** (`@click.stop`);
  **UserSelectModal uebernimmt nur ueber Bestaetigen** — beibehalten.

## Naechste Schritte (Claude)
0. **Rueckmeldung zu v2.23.0 abwarten:** Haltezeit (300 ms) in
   `useZiehSortieren.js`, Kartenhoehe und Feldgroesse in `TrackingView.vue`
   (`.satz-feld`), Vergleichszeile nur in `utils/trainingsLage.js`. Fotos
   und Masse mit einer Datenkopie: `privat\entwuerfe\schau.mjs`. I15
   (Planung auf den gemeinsamen Zieh-Baustein) nur auf Zuruf.
1. **Erster echter Lauf von `uebungen-anlegen.mjs` mit der naechsten neuen
   Uebung:** erst ausliefern, dann Trockenlauf (steht dort mehr als die neue
   Uebung, erst Gabriel fragen), dann `--jetzt`. Danach Gabriel bitten zu
   pruefen, ob sie auf beiden Handys ohne Knopf erscheint, das Bild nach dem
   Update. Keine Gabriel-Aufgabe "Standard-Uebungen laden" mehr anlegen.
2. **Update-Weg am Handy: bestaetigt** (Gabriel 29.12.2026, siehe Stand).
3. **I10 Bulgarian-Bild ohne rutschenden Vorderfuss, nur auf Zuruf:** Prompts
   und Ergebnis in `docs/entwuerfe/bulgarian-split-squat-prompt.md`, Ideen
   fuer den naechsten Versuch in `docs/uebungsbilder-chatgpt.md`
   ("Standfuss bleibt nicht stehen"). Vor dem Herunterladen den Abstand
   Bank-Fuss je Haelfte per Canvas messen.
4. **Hantel-Bildchen nach Gabriels Rueckmeldung nachjustieren:** Groesse und
   Farbe nur in `src/components/shared/UebungsName.vue` (`.hantel-bild`),
   die Regel nur in `src/utils/hantelBild.js`.
5. **Handy-Tests v2.10.0 bis v2.16.0 bestanden** (Gabriel 17.11.2026). Kommt
   doch noch etwas: Regeln in der CLAUDE.md, Aenderungen im CHANGELOG,
   Checklisten unter `docs/tests/`.
6. **Alte Commit-Links:** am 27.11. lieferten alte Kennungen bei GitHub
   schon 404. Taucht ein alter Stand doch wieder auf, Support bitten,
   "cached views" zu entfernen. **Nach V19 (03.12.) lieferten `6d6cd4f`
   und `5e8c2fa` direkt danach noch 200** (nur per direktem Link, in
   keinem Branch und keinem Tag). Beim naechsten Mal pruefen:
   `gh api repos/jgc-coding/fitness-tracker/commits/6d6cd4f`; steht er
   nach einigen Tagen noch da, Gabriel den Support-Weg vorschlagen.
7. **Fruehere Versionen:** v2.9 1RM in `utils/verlauf.js`; v2.8.1
   `utils/trainingGeraet.js`; v2.8 `UebungsVerlauf.vue`; v2.7
   `StartNutzerwahl.vue`, `resetActiveUsers`; v2.4 Tastatur `Modal.vue`,
   Saetze `scripts/saetze-test.mjs`; Quick-Log `buildNotificationQuickLog`,
   `public/sw-custom.js`; v2.5 `PlanningView.vue`; v2.6 Bilder nach
   `docs/uebungsbilder-chatgpt.md`. Neue Uebungen: zuerst `uebungen-cloud.mjs`.
8. **Weitere Bilder nur auf Zuruf** (Kandidaten: Kurzhantel- und
   Schraegbank-Kurzhantel-Druecken); Herunterladen nur mit Gabriels Ja.
9. **Vorgaben nachrechnen, sobald echte Laeufe da sind:** Ablauf in
   `docs/laufplan-vorgaben.md` Abschnitt 5; Garmin-Abgleich zuerst in
   `scripts/runmatch-test.mjs`.
10. Rueckmeldungen in die Plananpassung einbauen (`lauf-cloud.mjs holen`,
    Regeln in `docs/laufplan-format.md` Abschnitt 5) — seit v2.12 mit
    Zyklustag (`feedback.cycleDay`) und ungeplanten Laeufen ("Stattdessen: ...").
11. Wdh-Luecke erneut gemeldet: Diagnose in die App bauen, nicht raten.
12. Paket 3 des Laufplaners (Wochenbericht per Telegram) nur nach
    ausdruecklicher Freigabe.

## Offen
- **Fuenf Trainings von user2 ohne einen Satz in der Cloud** (25.10.,
  27.10., 30.10., 12.11., 26.11., teils ueber zwei Stunden). Unklar, ob
  nichts gespeichert wurde oder das Hochladen haengt — Gabriel prueft am
  Handy (siehe unten). Seit v2.22.0 zeigt die Zeile "Hochladen" in den
  Einstellungen dieses Handys, ob etwas wartet oder scheitert (mit ID).
  Haengt es: V-Nummer und Diagnose.
- **Deload-Art je Person (I11), nur falls noetig:** Seit v2.20.1 zaehlen
  Deload-Saetze fuer alle drei. Hebt user1 oder user3 im Deload weniger
  Gewicht, saehe sie danach die leichten Werte als Vorschlag.
- **Im intervals.icu-Konto von user2 liegt noch keine Aktivitaet** (seit
  19.07.); erster echter Garmin-Test mit einem Plan-Lauf.
- **Der erste Lauf von user1 ist der eigentliche Test der Garmin-Anbindung**
  — das Konto bekommt nur Laeufe nach dem Verbinden (Stand 10.09.). Seit
  v2.12 auch: ein spontaner Lauf, den die Uhr dem geplanten zuordnet, laesst
  sich per "Anders gelaufen" umhaengen (nur im Test mit Testdaten belegt).
- Zurueckgestellt, nur auf Zuruf: **V8**, **I1**, **I5**, **I8**, **I9**,
  **I10**, **I11** — Beschreibungen in `verbesserungen.md`.

## Was Gabriel selbst tun muss
- [ ] Alle Handys auf 2.24.0 bringen (hakt es ein letztes Mal: App ganz schliessen, neu oeffnen; Settings -> Info zeigt 2.24.0) und im naechsten Training docs/tests/v2.23.0-handy.md durchgehen (seit 2026-12-29)
- [ ] VOR der Woche im Flugmodus: Handy auf 2.22.0 bringen und docs/tests/v2.22.0-handy.md durchgehen (drei Minuten); danach Flugmodus aus und warten, bis "Alles hochgeladen" steht (seit 2026-12-23)
- [ ] Beide Handys auf 2.22.0 bringen (Leiste "Version x ist bereit" antippen; ein Handy noch unter 2.21.0 braucht einmal den alten Weg: App ganz schliessen, oeffnen, 30 s warten, ganz schliessen, oeffnen; Settings -> Info zeigt 2.22.0). Danach Handy-Test docs/tests/v2.21.0-handy.md (die Uebung ist schon angelegt, die Knoepfe in den Settings braucht es nicht mehr; verweist auf v2.20.1 und den ersten Block von v2.20.0) (seit 2026-12-01)
- [ ] In der History am Handy nachsehen, ob am 26.11. (Beine) Werte von user2 stehen — in der Cloud ist das Training leer (seit 2026-12-01)
- [ ] Handy-Test v2.19.0: docs/tests/v2.19.0-handy.md (Hantel-Bildchen, Groesse am Handy beurteilen) (seit 2026-11-27)
- [ ] Gerätetest v2.17.0: docs/tests/geraetetest-plan-steigern-erinnerung.md durchklicken (seit 2026-11-18)
- [ ] Handy-Test v2.17.1: docs/tests/v2.17.1-handy.md (gestrichelter Ring, drei volle Wochen) (seit 2026-11-22)
- [ ] Fuer user1 und user3 die letzte echte Deload-Woche eintragen (Startbildschirm, Zeile antippen, Woche in der Liste antippen); user2 hat 23.11. eingetragen (seit 2026-11-22)
- [ ] Handy-Test v2.18.0: docs/tests/v2.18.0-handy.md (Deload-Wochen; der Punkt "Werte von vor dem Deload" ist mit 2.20.1 entfallen) (seit 2026-11-22)
