# Verbesserungen
Stand: 2026-08-17 (Runde 1, Fokus: Gym-UX — als v1.2.0 umgesetzt, gemergt,
deployt und abgesichert; nur V8/I1/I5 sind zurueckgestellt)

Vorgeschichte: Die /improve-Runde vom 2026-07-07 (Punkte 1-12) ist in
`weitermachen.md` dokumentiert und mit v1.1.0 umgesetzt. Punkt 11 war zunaechst
"bewusst EIN getrackter Satz je Uebung" (Gabriel, 2026-08-16); am 2026-09-26
entschieden neu: Satzzahl je Person einstellbar (v2.4.0, Regel in der CLAUDE.md).

## Kernfunktionen (Pruefliste — jede Runde erneut abfahren)
1. **Plan erstellen** (Plan + Trainingstag + Uebungen zuordnen) — erwartet: Plan sichtbar, Uebungen mit Sets · zuletzt: laeuft (2026-08-16, live in Single-Variante)
2. **Workout starten + Satz loggen** — erwartet: 1 Tap Start, Vorbelegung mit letzten Werten, Satz erscheint auf Karte · zuletzt: laeuft (2026-09-13, Browser, beide Apps: Karte zeigt Gewicht x Wdh, Rad startet mit denselben Zahlen, Speichern beider Nutzer mit Auto-Wechsel)
3. **Uebung tauschen/hinzufuegen im Workout** — erwartet: Tausch ueberlebt Tab-Wechsel und Reload; Frage "nur heute / dauerhaft" · zuletzt: Tausch "nur heute" laeuft (2026-09-13, Browser); Reload nach Tausch und Hinzufuegen zuletzt 2026-08-16 geprueft
4. **Individuelles Training** — erwartet: ueberlebt App-Neustart · zuletzt: laeuft (2026-09-13, Browser — nach Neuladen wieder da)
5. **Plan-Workout-Resume nach Reload** — erwartet: aktiver Tag + Saetze wieder da · zuletzt: laeuft (2026-08-16, live)
6. **History-Spreadsheet** — erwartet: Muskelgruppen, neueste Spalte direkt sichtbar, spontane Uebungen dabei · zuletzt: laeuft (2026-08-16, live)
7. **Katalog** (Suche/Filter/eigene Uebung/Seed) — zuletzt: laeuft (2026-08-16, live)
8. **Dual-User + Cloud-Sync** — zuletzt: laut Gabriel zeigen beide Handys „Aktiv" (2026-08-17, nach Login); Datenfluss-Test Handy→Handy steht noch aus (`meine-todos.md`). Von Claude nicht interaktiv pruefbar (Echtdaten)
9. **Export CSV/JSON + Notifications inkl. Quick-Log** — zuletzt: nicht pruefbar (Download/Sperrbildschirm nur am echten Geraet)
10. **Laufplaner** (Plan importieren, Woche/Jahr, Erledigt/Verschieben/Tauschen, Status-Export) — zuletzt: laeuft (2026-09-05, im Browser gegen IndexedDB geprueft, beide Varianten)

## Offen
- [ ] **V8** (C) Direkteingabe im Gewichts-Rad — zurueckgestellt 2026-08-16 (Gabriel)
      Tipp auf den Wert oeffnet Ziffernblock; Rad bleibt fuer Feinjustage.
      Beleg: WheelPicker.vue ohne Eingabefeld; bis zu 300 Rad-Positionen. · Aufwand: S-M
- [x] **V19** (B) Vornamen wieder im oeffentlichen Repo — Entscheidung Gabriel
      Gefahr: Wer das Repo ansieht, liest in `weitermachen.md` von Commit `6d6cd4f`
      (01.12.2026, save-state) die Vornamen der drei Nutzer — vier Tage nach der
      Bereinigung der Historie (V15). In der aktuellen Datei sind sie seit 03.12.
      durch user1-3 ersetzt; in diesem einen Commit stehen sie weiter.
      Beleg: `git log -S <Vorname von user1>` findet nur `6d6cd4f`. · Aufwand: S (Waechter), M (Historie)
      Empfehlung: ein Waechter im Pruef-Gate, der die Vornamen aus
      `CLAUDE.local.md` in allen versionierten Dateien sucht (ohne die Datei
      still uebersprungen); die Historie nur auf Gabriels Wort erneut umschreiben
      (Force-Push wie am 27.11.).
      Erledigt am 2026-12-03 (Freigabe Gabriel): Waechter scripts/namen-waechter.mjs im
      Gate und als Git-Hook (.githooks/, pre-commit + commit-msg); geprueft: aktueller
      Stand gruen, Gegenproben (Name in neuer Datei, Mail vorgemerkt, Name in der
      Nachricht) rot, aus einem Worktree gruen, ohne Quelle rot mit Grund. Historie:
      die drei Commits ab dem save-state vom 01.12. neu aufgebaut (nur die zwei Zeilen
      in weitermachen.md geaendert, Endstand byte-gleich), Tag v2.21.1 neu gesetzt,
      Sicherung privat\historie-vor-umschreiben-2026-12-03.bundle.
- [x] **V15** (B) Rest: die alten Vornamen stehen noch in der Git-Historie — Entscheidung Gabriel
      Gefahr: Wer im oeffentlichen Repo alte Versionen aufruft, sieht weiter, wer die drei
      Nutzer sind und wer die Zyklustage erfasst. Code, Doku und Tests sind seit v2.10.0
      sauber (Namen nur noch in `db.meta`).
      Beleg: jeder Commit vor v2.10.0, z.B. `src/utils/constants.js`. · Aufwand: M
      Optionen: Historie neu schreiben (Force-Push, alle Kennungen und Tags aendern sich,
      GitHub haelt alte Staende noch eine Weile per Direktlink) oder Repo privat stellen
      (GitHub Pages braucht dann ein bezahltes Konto) oder so lassen.
      Erledigt am 2026-11-27: Historie mit git-filter-repo umgeschrieben (Vornamen ->
      user1/2/3, private Mailadresse -> Platzhalter, Autor -> GitHub-noreply), Force-Push
      von master und 37 Tags; geprueft: 0 Treffer in Inhalten, Nachrichten, Tags und
      Autorenangaben, heutiger Baum byte-gleich. Alte Commit-Links liefern bei GitHub 404.
- [x] **V18** (B) Steigern-Knopf nach einem Satz vom Sperrbildschirm neu rechnen — Abnahme plan-steigern-erinnerung (P3)
      Gefahr: Wer einen Satz per Quick-Log in der Benachrichtigung speichert, waehrend die
      App im Hintergrund offen ist, sieht danach einen veralteten Knopf: 12 Wdh geschafft,
      aber kein Ring; oder "markiert" steht noch da, obwohl die heutigen Saetze keinen
      Merker tragen, und ein Tipp darauf markiert, statt die Markierung aufzuheben.
      Beleg: `src/views/TrackingView.vue:1740-1745` (`onSwMessage`, 'quicklog-saved') laedt nur
      `workoutStore.loadSets()` und die Notification; `steigernNeuRechnen` bzw. `ladeVorschlag`
      fehlt dort. Die Quick-Log-Saetze tragen `increaseNextTime: false` (`TrackingView.vue:1689`).
      Plan Schritt 5 verlangt das Neurechnen nach JEDEM gespeicherten Satz; nur der Weg ueber
      das Rad (`savePickerValues`) tut es.
      Empfehlung: in `onSwMessage` nach `loadSets` die Steigern-Staende der aktiven Personen
      neu rechnen (z.B. `loadRecommendations()`), Fall im Browser-Test v217 ergaenzen. · Aufwand: S
      Erledigt am 2026-11-18: behoben in src/views/TrackingView.vue onSwMessage (loadRecommendations nach loadSets); geprueft mit privat/browsertests/v217-test.mjs, Abschnitt "Quick-Log vom Sperrbildschirm", 50/50 gruen; ohne Reparatur 48/50 (die zwei V18-Pruefungen rot)

## Ideen
- **I13** (Erweiterung) Vorwert passend zur Reihenfolge des Tages — Gabriel waehlt A (29.12.2026), Bau wartet auf sein Ja zum Kompakt-Entwurf · Aufwand: M
      Nutzen: Kommt eine Uebung heute frueher oder spaeter dran als beim
      letzten Mal, passt der Vorwert nicht. Kein neues Speichern noetig: die
      Reihenfolge steckt in `createdAt` der Saetze (alle 669 haben es).
      Entwurf: `privat\entwuerfe\` (Blatt 2). Empfehlung A: letzter Wert
      bleibt, darunter eine Zeile mit dem Wert aus derselben Lage ("erste
      Uebung der Muskelgruppe" oder "nach einer anderen").
      Rueckrechnung ab 01.10. (29.12.2026): bei user1 spaeter = rund 4-5 %
      weniger (Median, 19 Faelle); den Vorwert ganz zu tauschen traf mal
      besser, mal schlechter (12 zu 8), bei user2 zu wenige Faelle.
      Grenze: user2 speichert im Mittel nur 2 Uebungen je Training, die App
      kennt dessen Reihenfolge darum nur teilweise. Schnell nacheinander
      Nachgetragenes (unter 2 min je Uebung) nicht als Reihenfolge werten.
- **I14** (Erweiterung) Uebungen im Training mit dem Finger verschieben — Wunsch Gabriel 29.12.2026 · Aufwand: M
      Nutzen: Pfeil-Symbol der Karte halten und ziehen, Antippen bleibt
      "Uebung tauschen". Gilt nur fuer das heutige Training (Liste am
      workoutLog, `persistWorkoutExercises`), der Plan bleibt. Die Reihenfolge
      der Karten ist damit das Signal fuer I13, auch fuer Uebungen, die
      niemand speichert. Zieh-Code gibt es in `PlanningView.vue`; Wisch
      (Alternative) und Nachklick-Schutz muessen weiter gehen.
- **I12** (Erweiterung) Karte zeigt alle Saetze vom letzten Mal — bestellt von Gabriel 29.12.2026, wird mit I13 zusammen gebaut · Aufwand: S-M
      Nutzen: Wer mehrere Saetze erfasst (user1), sieht auf der Karte nur
      Satz 1. Je Satz ein Feld statt der Punkte, zu zweit je Person eine
      eigene Zeile. Letztes Mal nur zwei Saetze = drittes Feld leer: NICHT
      `satzAusEinheit` nehmen (die fuellt Luecken mit dem Satz davor).
      Entwurf: `privat\entwuerfe\` (Blatt 1). Haengt an der Satzzahl der
      Person, nicht an der Kennung.
      Kompakt-Fassung (29.12.2026, Sorge Gabriel: zu viel Scrollen), ersetzt
      die eigene Zeile je Person: gleiches Gewicht nur einmal ("40x 8 8 8"),
      Personen nebeneinander, Umbruch nur bei gemischten Gewichten; Alternative,
      Stern und Notiz als zweite Zeile unter dem Namen; Trainingsname in die
      Kopfleiste, Datum und Zyklustag in eine Zeile. Gemessen bei 360x780 mit
      `privat\entwuerfe\kompakt.mjs`: Karte 77 statt 84-126 px; Push 6 von 6
      statt 4 von 6 Uebungen sichtbar, Legs 7 von 8 statt 5 von 8.
- **I11** (Erweiterung) Deload-Art je Person (weniger Saetze oder weniger Gewicht) — Aufwand: S-M
      Nutzen: Seit v2.20.1 zaehlen Deload-Saetze fuer alle wie normale
      Saetze (Gabriel deloadet ueber das Volumen). Hebt eine Person im
      Deload weniger Gewicht, schlaegt die App danach die leichten Werte
      vor. Abgrenzung: nur bauen, wenn user1 oder user3 so deloaden;
      Einstellung in db.meta je Person, Regel in utils/deload.js.
- **I10** (Feinschliff) Bild "Bulgarian Split Squats DB" ohne rutschenden Vorderfuss — Aufwand: S
      Nutzen: Im ENDE steht der vordere Fuss rund 60 px weiter von der Bank
      weg als im START, in der Ueberblendung erscheint er doppelt (Gabriel
      hat das Bild am 01.12.2026 trotzdem freigegeben). Abgrenzung: neuer
      ChatGPT-Auftrag im Chat aus `docs/entwuerfe/bulgarian-split-squat-prompt.md`,
      dann neu-18 statt neu-17 in der Schnitt-Tabelle; Code bleibt.
- **I8** (Erweiterung) Alle Saetze eines Tages in der History zeigen — Aufwand: S-M
      Nutzen: Seit v2.4.0 erfasst user1 jeden Satz einzeln; History und CSV
      zeigen je Tag aber nur den schwersten. Abgrenzung: Tipp auf eine Zelle
      zeigt die Saetze dieses Tages; die Tabelle selbst bleibt ein Wert je Zelle.
- **I9** (Erweiterung) Einen einzelnen Satz loeschen — Aufwand: S
      Nutzen: Ein versehentlich gespeicherter Satz (z.B. per Sperrbildschirm)
      laesst sich bisher nur ueberschreiben. Abgrenzung: "Satz entfernen" im
      Rad fuer gespeicherte Saetze, Loeschen mit Tombstone (pushDelete).
- **I1** (Erweiterung) Trainingsmodus: Bildschirm-Wachhalten + Pausen-Timer — zurueckgestellt 2026-08-16 (Gabriel) · Aufwand: M
      Nutzen: Handy bleibt zwischen Saetzen an, ein Blick + ein Tap; Timer meldet den
      naechsten Satz. · Bedarf: kein wakeLock/Timer im Repo · Abgrenzung: kein Audio-Coaching.
- **I5** (Erweiterung) Dunkles Design — zurueckgestellt 2026-08-16 (Gabriel) · Aufwand: M
      Nutzen: weniger Blendung in gedimmter Gym-Beleuchtung. · Bedarf: nur helle
      Palette in variables.css · Abgrenzung: genau ein dunkles Theme.
- **I2** angenommen am 2026-08-16 → umgesetzt in v1.2.0 (Tausch dauerhaft + zuletzt benutzt)
- **I3** angenommen am 2026-08-16 → umgesetzt in v1.2.0 (Quick-Log aus der Notification)
- **I4** angenommen am 2026-08-16 → umgesetzt in v1.2.0 (App-Shortcuts)

## Abgelehnt
(noch nichts — V8/I1/I5 sind zurueckgestellt, nicht abgelehnt)

## Erledigt
- **V17** (C) Alte Sperrbildschirm-Meldung nach nie beendetem Training —
  erledigt in v2.16.0 (14.11.2026, Freigabe Gabriel). Gefunden beim Pruefen
  "wird ohne Beenden gespeichert?" (ja: 43 von 131 Trainings nie beendet,
  alle Saetze da). Die Meldung blieb aber stehen, und ihr Quick-Log haette
  beim naechsten Mal beim alten Datum eingetragen. Jetzt: App-Start ohne
  offenes Training von heute entfernt sie (App.vue), und der Service Worker
  nimmt nur Saetze fuer heute an (oder ein Training, das vor < 6 h begann);
  sonst sagt die Meldung "Training vom TT.MM. - bitte die App oeffnen".
- **I7** (Erweiterung) Ungeplanten Lauf von Hand eintragen — erledigt in
  v2.12.0 (07.10.2026, Wunsch Gabriel): "Anders gelaufen ..." im Lauf-Blatt
  und "+ Lauf eintragen" in der Woche, dazu Bearbeiten/Loeschen und der
  Zyklustag am Lauf.
- **V14** (C) Deploy-Workflow auf Node-24-faehige Actions heben — erledigt in
  v2.7.1 (01.10.2026, Freigabe Gabriel): checkout@v7, setup-node@v7 mit Node 24,
  upload-pages-artifact@v5, deploy-pages@v5. `ubuntu-latest` bleibt; der
  Wechsel auf Ubuntu 26 ab 19.10.2026 zeigt sich erst im ersten Deploy danach.
- **I6b** (Erweiterung) Laufplaner Paket 2 — erledigt in v1.5.0: Verbindung zu
  intervals.icu unter Laufen -> Plan, automatischer Abgleich beim Oeffnen und
  auf Knopfdruck, Zuordnung mit Ist-Werten, ungeplante Laeufe bleiben erhalten,
  Schluessel nur auf dem Geraet, 43 Vertragsfaelle gruen.
- **I6a** (Erweiterung) Laufplaner Paket 1 — erledigt in v1.4.0: Reiter "Laufen"
  (Woche/Jahr/Plan), Import und Status-Export des Claude-Jahresplans, Merge nach
  Kennung, Dexie v3, Sync und Backup erweitert, 64 Vertragsfaelle gruen.
- **V1** (A) Release + Absicherung — erledigt 2026-08-17: master gemergt, v1.2.0
  deployt und getaggt, alle 6 Firebase-Schritte durch (Login-Pflicht, Rules nur
  fuers gemeinsame Konto, Anonym-Anbieter aus). Der offene Vollzugriff ist zu.
- **V2** Uebungs-Tausch/Quick-Add am Workout-Log persistiert — erledigt in v1.2.0
- **V3** Individuelles Training reload-fest (db.workoutLogs) — erledigt in v1.2.0
- **V4** 0-kg-Vorschlag (`??` statt `||`) — erledigt in v1.2.0
- **V5** Katalog-Sortierung localeCompare — erledigt in v1.2.0
- **V6** Loesch-Warnung bei vorhandener Historie — erledigt in v1.2.0
- **V7** Tausch-Liste gleiche Muskelgruppe zuerst — erledigt in v1.2.0
- **V9** History oeffnet bei den neuesten Trainings — erledigt in v1.2.0
- **V10** Steigern-Merker rechnet Schrittweite in Vorschlag — erledigt in v1.2.0
- **V11** `.claude/pruefen.txt` (Done-Gate) — erledigt in v1.2.0
- **V12** Prozess-Stufe "Produkt" in CLAUDE.md — erledigt in v1.2.0
- **V13** README ersetzt Vite-Vorlage — erledigt in v1.2.0
- (v1.1.0, Vorrunde) Tombstones, sichtbare Push-Fehler, Android-Back, History-
  Leerzeilen, CSV-BOM, CHANGELOG/.gitattributes, CLAUDE.md-Drift, npm-audit-Lockfile
