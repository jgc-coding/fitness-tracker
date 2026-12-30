# Keto Hybrid Fitness Tracker

**Prozess-Stufe: Produkt** (taeglich in Benutzung — Versionierung, CHANGELOG, Regressionscheck und Done-Gate gelten voll)

## Projektbeschreibung
PWA zum Tracken, Planen und Auswerten von Kraftsport-Training fuer drei Personen
(user1, user2, user3). Wer hinter welcher Kennung steht, liegt nur in der lokalen
`CLAUDE.local.md` (gitignoriert, nicht im Repo). Alle trainieren denselben Plan mit
individuellen Gewichten/Wiederholungen. Offline-first auf Android, Daten lokal in
IndexedDB, deployed auf GitHub Pages. Dazu der Reiter „Laufen" (Laufplaner).

## Tech-Stack
- **Frontend:** Vue 3 (Composition API) + Vite 6, Vue Router 4 (Lazy Loading), Pinia
- **Sprache:** JavaScript, **kein** TypeScript
- **Offline-DB:** Dexie.js v4 (IndexedDB)
- **Cloud-Sync:** Firebase (Firestore + Auth), lazy geladen; gemeinsames
  E-Mail/Passwort-Konto — Setup: `docs/firebase-absicherung.md` + `firestore.rules`
- **PWA:** vite-plugin-pwa (Workbox); **Hosting:** GitHub Pages via `deploy.yml`
- **CSS:** custom, keine UI-Bibliothek. Moderne Features wie `color-mix` fuer NEUE
  Styles meiden (alte Android-WebViews) — statische rgba-Werte bevorzugen

## Design-Tokens (`src/styles/variables.css`)
Hintergrund `#f3f6f7` · Akzent `#911f2f` · Text `#1e1f23` ·
user1 `#911f2f` (rot) · user2 `#2c5f8a` (blau) · user3 `#2f7d4f` (gruen)

## Dateistruktur (nur, was der Dateiname nicht verraet)
```
src/
  db/dexie.js            Schema v4 (exercises, plans, trainingDays, workoutLogs,
                         setLogs, syncQueue, meta, deletions, runPlans,
                         runSessions, exerciseNotes)
  services/syncService.js  Login, Firestore-Listener, Reconcile, Tombstones, Retry-Queue
  stores/running.js      Laufplaene, Laeufe, Import/Merge, Status-Export
  composables/useHistory.js  Spreadsheet-Daten, letzte Werte, Steigerungslogik
  composables/useAppUpdate.js  Update-Weg: Service Worker, Suchen, Einspielen
  composables/useSpeicherSchutz.js  Bitte an den Browser, die Daten zu behalten
  composables/useZiehSortieren.js  Halten und Ziehen einer Liste (Karten im Training)
  composables/useTrainingsLage.js  liest die Werte fuer utils/trainingsLage.js
  components/layout/UpdateLeiste.vue  Leiste "Version x ist bereit" ueber allem
  components/shared/     Modal (Android-Back schliesst; folgt der Tastatur;
                         Slot "titel" fuer Titel mit Inhalt),
                         UserSelectModal (Besetzung im laufenden Workout),
                         MuscleMap (graue KI-Figur + Maske je Muskel,
                         ohne Manifest-Eintrag die Grobgruppe),
                         UebungsName (jeder angezeigte Uebungsname, mit
                         Hantel-Bildchen vor DB/BB)
  components/tracking/   ExerciseDetail (Bild-Ueberblendung, MuscleMap, Notizen,
                         Verlauf), StartNutzerwahl (Farbkreise Startbildschirm),
                         DeloadLeiste (Deload-Zeilen + Fenster darunter),
                         UebungsVerlauf (SVG-Diagramm + Liste)
  components/history/    AuswertungsAnsicht (History -> Auswertung),
                         VerlaufMini (kleines Diagramm je Uebung)
  data/uebungskatalog.json  Bild-Manifest: key, quelle, bilder, vorschau,
                         primaer/sekundaer (Muskel-Ids), aliasse (Katalognamen)
  data/standardUebungen.js  Standardliste — liest App, Bild-Vertrag, Cloud-Abgleich
  data/muskelgrafik.js   18 Muskel-Ids, Grobgruppen, Dateien/Masse der Grafik —
                         Komponente, Bau-Skript und Tests lesen NUR hier
  utils/                 Regeln als reine Funktionen, je ein Vertragstest in
                         scripts/ (zuerst Test, dann Regeln): saetze,
                         uebungsRing, uebungsBilder, uebungsDubletten,
                         standardAbgleich,
                         planReihenfolge, radWerte (Vorwert ausserhalb des
                         Rasters nie still ersetzen), gewichtProSeite,
                         verlauf, auswertung, steigerung, deload, trainingGeraet,
                         trainingsLage,
                         hantelBild, appUpdate, syncAnzeige, runPlanMerge,
                         runMatch,
                         laufEintrag, zyklusTag;
                         dazu runPlanSchema (Format),
                         intervalsApi (Browser + Node), exportData (CSV mit
                         BOM, JSON-Backup, Import merge-only), formatters
public/sw-custom.js      notificationclick + Quick-Log (schreibt in IndexedDB)
public/uebungsbilder/    je Manifest-Key frame-<n>.webp + vorschau.webp, LIZENZ.md
public/muskelgrafik/     grundfigur.webp + je Muskel-Id eine Maske <id>.png
scripts/                 Aufruf und Flags stehen im Kopf jedes Skripts.
                         Cloud (Zugang privat\firebase-konto.json, aus dem
                         Worktree --konto <Hauptbaum>; schreibende nur mit
                         --jetzt, sonst Trockenlauf): lauf-cloud,
                         uebungen-cloud (nur lesen: Bestand vs. Standardliste
                         und Bilder), uebungen-anlegen (neue Standard-
                         Uebungen samt Bild-Key, leere Bild-Keys),
                         uebungen-dubletten, uebungen-korrigieren
                         (umbenennen/tauschen/Geraet; --zurueck nur mit
                         --gruppe), uebungen-aufteilen (eine Uebung in zwei
                         Varianten, Saetze je Person), gewicht-pro-seite-umrechnen (--nutzer,
                         --bis Pflicht, --ohne, --zurueck), wdh-bereiche
                         (Vorschlag je Uebung und Person; --jetzt schreibt
                         nur neue Eintraege aus privat\). Bilder:
                         uebungsbilder-schneiden (--bogen, --vermessen),
                         uebungsbilder-zuschnitt (Tabelle),
                         uebungsbilder-reihen-messen, uebungsbilder-holen,
                         muskelgrafik-bauen. Lauf: laufplan-pruefen,
                         laufplan-vorgaben, pace-modell, intervals-abruf.
                         Vertragstests: siehe .claude\pruefen.txt (das Gate)
docs/                    firebase-absicherung, laufplan-format (+ -beispiel.json),
                         laufplaner-plan, laufplan-cloud, laufplan-vorgaben,
                         garmin-anbindung, plan-fittrack-v2,
                         uebungsbilder-chatgpt, tests/ (Handy-Checklisten)
```

## Befehle
```bash
npm run dev       # Entwicklungsserver (Port 5173)
npm run build     # Produktions-Build nach /dist — so laeuft der Deploy
npm run preview   # Build lokal testen (Port 4173)
```

## Texte in der App
- **Sichtbare Texte mit echten Umlauten** (v2.23.2), Kommentare, Logs und
  Kennungen (`'laeuft'`, `saetze_<userId>`) ohne. Waechter
  `scripts/umlaute-test.mjs` im Gate; schlaegt er bei einem richtigen Wort an
  ("Mauer"), kommt es dort in `ERLAUBT`. Aendert sich ein Text, die
  Browser-Tests in `privat\browsertests\` danach absuchen.

## Architektur: Kraft-Training
- **Offline-first:** Alle Reads aus IndexedDB. Writes gehen in IndexedDB und (wenn
  angemeldet) direkt nach Firestore; fehlgeschlagene Pushes landen in der `syncQueue`
  und werden nachgeholt (App-Start, online-Event, naechster Erfolg).
- **Ohne Netz ist ein Push kein Fehler, er WARTET** (v2.22.0): `setDoc` kehrt
  erst mit Netz zurueck. Darum nie in der Oberflaeche auf die Cloud warten —
  `pushDelete` ist fertig, sobald der lokale Merker steht. Firestore hebt
  wartende Schreibvorgaenge selbst auf dem Handy auf (ueberleben Neustarts).
  Status und Zahl in den Einstellungen: Regeln und Texte NUR in
  `utils/syncAnzeige.js` (Vertrag `scripts/syncanzeige-test.mjs`), gespeist aus
  den Listenern (`fromCache`, `hasPendingWrites`) und der `syncQueue`.
  "Alles hochgeladen" nur nach Bestaetigung vom Server. Hochgeladen wird nur
  bei offener App.
- **Kein Sync ohne Login** (Status `auth-required`, Banner im Tracking). Anonyme
  Alt-Sessions werden aktiv abgemeldet. KEINE Registrierung — Konten entstehen nur
  in der Firebase Console.
- **Loeschen = Tombstone:** `pushDelete` schreibt erst einen Merker in `deletions`
  (lokal, offline-faehig), dann Cloud. Reconcile ueberspringt tombstoned Records —
  sonst laedt ein Offline-Geraet Geloeschtes wieder hoch.
- **Neue Tabelle** (wie `exerciseNotes`, Dexie v4 additiv): in `SYNCED`,
  `IMPORT_TABLES` und den JSON-Export aufnehmen, sonst fehlt sie in Sync/Backup.
- **Vue-Proxys nie direkt in Dexie schreiben** (`DataCloneError`): reaktive
  Objekte/Arrays vorher flach kopieren (`list.map(e => ({ ...e }))`).
- **Saetze je Uebung sind eine Einstellung JE PERSON** (Gabriel 26.09.2026):
  Einstellungen -> 1-5, in `db.meta` als `saetze_<userId>` (gesynct). 1 = ein
  Referenzwert (Standard), ab 2 je Satz ein setLog mit `setNumber` 1..n (user1: 3).
  Regeln (offener Satz, Vorbelegung, Rad nach dem Speichern, Quick-Log-Folge) in
  `utils/saetze.js`. Das Sets-Feld der Planung bleibt reine Notiz.
- **Ausgelassene Saetze sind KEINE setLogs** (v2.15.0): Satznummern am
  workoutLog, `ausgelasseneSaetze: [{ exerciseId, userId, saetze: [3] }]`
  (optional, immer mit Fallback lesen; schreiben nur ueber
  `setzeAusgelassen` im Store / `mitAusgelassenen`). Ein gespeicherter Satz
  gewinnt immer: ueberall `wirksamAusgelassen` statt der rohen Liste — die
  Liste bleibt beim Speichern stehen, darum stellt "Rueckgaengig" den
  ausgelassenen Zustand von selbst wieder her. "Auslassen" auf Satz n gilt
  fuer n und alle spaeteren offenen (`auslassenAb`). Nur ab 2 Saetzen.
  History liest ueber `ausgelasseneEintraege(logs, setLogs)`.
- **Auswertung (History -> Auswertung, v2.15.0):** Regeln in
  `utils/auswertung.js`, Vertrag `scripts/auswertung-test.mjs`. Workout-
  Gruppen = Trainingstage des AKTIVEN Plans nach Kurztitel ("Push (WE)" ->
  "Push"), Plan-Uebungen samt Alternativen plus in diesen Trainings
  zusaetzlich Gemachtes. "Alle" und Gruppen zeigen nur Uebungen mit
  mindestens zwei Tagen im Zeitraum, "Eigene" alles Gewaehlte. Kleine
  Vielfache statt einem Diagramm mit vielen Linien (eine Achse je Uebung,
  gemeinsame Zeitachse). Einstellungen und Tabelle/Auswertung sind
  GERAETE-lokal (localStorage `<db>:auswertung`, `<db>:historyAnsicht`).
- **Vorwert = Gewicht x Wdh aus EINEM Datensatz:** Karte, Empfehlung, Rad,
  Quick-Log und Sperrbildschirm lesen die Wdh nur ueber `getLastReps` aus
  `recommendations` — demselben Satz, aus dem das Gewicht kommt (zwei getrennte
  Speicher liessen in v1.8.1 Gewicht ohne Wdh stehen). Satz 1 ist der Eintrag in
  `recommendations`, Satz n kommt aus Satz n der letzten Einheit (`satzVorschlag`); "letzte Einheit" = OHNE das laufende Workout
  (`getLastSets(..., activeWorkout.id)`). Das `{{ ' ' }}` vor dem "×" ist Absicht
  (Umbruch auf 360 px).
- **Workout-Abweichungen liegen am Log:** Tausch/Quick-Add schreiben die Liste als
  `exercises`-Override an den `workoutLog` (persistWorkoutExercises); Resume nutzt
  das Override, sonst die Plan-Liste. Individuelle Trainings: `isCustom` im Log.
- **Karte im Training (Gabriel 29.12.2026, v2.23.0): so flach wie moeglich**,
  damit zu zweit moeglichst alle Uebungen ohne Scrollen passen. Name des
  Trainings in der TopBar; Datum, Zyklustag und Deload in EINER Zeile;
  Uebungsname einzeilig mit "…", Notiz (bricht um, nie abschneiden),
  Alternative und Stern klein darunter; Personen nebeneinander, Umbruch nur,
  wenn es nicht passt. Neues auf der Karte immer in Hoehe messen.
  Wer mehrere Saetze erfasst, sieht je Satz ein Feld (`satzFelder` in
  `utils/saetze.js`): heute, sonst letztes Mal; letztes Mal nicht gemacht =
  leeres Feld, NIE mit dem Satz davor auffuellen (das tut nur der Vorschlag
  im Rad). Gleiches Gewicht steht nur einmal davor.
- **Uebungen im Training verschieben** (v2.23.0): Pfeil-Symbol der Karte
  halten (300 ms) und ziehen, Antippen bleibt "Uebung tauschen". Ablauf NUR in
  `useZiehSortieren.js`: Touch- und Maus-Events, bewusst KEIN `touch-action:
  none` (dort scrollt der Daumen), Zielplatz nach der vorderen Kante
  (`zielNachKante`, sonst tauscht eine hohe Karte zu spaet). Gilt nur fuer
  heute: `verschiebeKarte` schreibt die Liste an den workoutLog, der Plan
  bleibt. Der Karten-Index ist damit NICHT der Plan-Platz — den liefert
  `planPositionFuer`.
- **Vergleich nach Reihenfolge** (Gabriel 29.12.2026, Variante A, v2.23.0):
  Regeln NUR in `utils/trainingsLage.js` (Vertrag
  `scripts/trainingslage-test.mjs`). Lage = "erste" Uebung ihrer
  Muskelgruppe oder "nach" einer anderen, aus der Zeit der gespeicherten
  Saetze (`createdAt`, alle Personen), fuer nicht Gespeichertes aus dem Platz
  der Karte; schnell Nachgetragenes zaehlt nicht als Reihenfolge. Weicht die
  Lage heute von der letzten Einheit ab, steht unter den Werten eine Zeile mit
  dem letzten Wert aus derselben Lage (hoechstens 70 Tage alt), auch im Rad.
  Unklar = keine Zeile. Der Vorwert aendert sich nie, die App rechnet keinen
  Abschlag (Rueckrechnung an echten Daten: Tauschen traf kaum besser).
- **Zuletzt benutzt:** `saveSet` stempelt `lastUsedAt`; Tausch-/Add-/Custom-Listen
  sortieren danach, die Tausch-Liste zeigt die gleiche Muskelgruppe zuerst.
- **Quick-Log aus der Notification:** je Nutzer eine Warteschlange fertiger
  setLogs in `notification.data` (buildNotificationQuickLog); der Service Worker
  schreibt sie per Knopf direkt in IndexedDB + syncQueue, auch ohne offene App.
  Nur fuer ein Training von heute (oder eines, das vor < 6 h begann,
  `istVeraltet`); ein App-Start ohne offenes Training von heute entfernt die
  Meldung (App.vue, V17) — viele Trainings werden nie beendet. Der Empfaenger
  (`onSwMessage`) wird in `onMounted` VOR dem ersten `await` angemeldet: jede
  Ladezeit davor verschluckt Meldungen (29.12.2026, `v222-test`).
- **Nur ZWEI Notification-Knoepfe (Android):** Platz 1 Quick-Log des Standard-
  Nutzers (leer -> naechster rueckt nach), Platz 2 "Workout beenden"
  (`data.workoutLogId`, danach `workout-finished` an offene Fenster). Die Regel
  steht DOPPELT — `buildNotificationActions` (TrackingView) und
  `showCompactNotification` (Service Worker) gleich halten.
- **Gewichtsschritte:** 1.25 kg fuer Barbell/Machine-Weight, 1 kg sonst.
- **Gewicht = Summe der Scheiben OHNE Stange** (Gabriel 17.10.2026, so wurde
  immer notiert). Uebungen mit zwei Seiten (`hatZweiSeiten`: Langhantel immer,
  sonst Merker `proSeite: true` an der Uebung, Haken im Katalog) zeigen im Rad
  "Pro Seite | Gesamt | Reps"; pro Seite = Gesamt / 2, gespeichert wird NUR das
  Gesamt. Das Pro-Seite-Rad hat denselben Schritt wie das Gesamt-Rad, eine
  ungerade Haelfte (29,375) steht als Zusatzwert drin (`radWerte`), nie
  gerundet. Beim Ziehen drehen beide LIVE mit (v2.14.1): das gezogene Rad
  meldet per `live` den Wert unter seiner Mitte (auch zwischen zwei
  Positionen, `wertAnStelle`), das andere stellt sich per `liveWert` dorthin
  (`stelleFuerWert`); zum Schluss `live` null, dann erst der eingerastete Wert. Bis v2.13 hatte user1 pro Seite notiert: in der Cloud verdoppelt,
  der alte Wert steht in `gewichtVorUmrechnung` (nie ohne `--bis` erneut
  umrechnen — neue Eintraege sind Gesamtwerte).
- **Rueckgaengig nach dem Speichern** (v2.14.0): `saveSet` liefert den
  Rueckweg (Satz-Id + Stand davor), `undoSet` nimmt genau das zurueck — neuer
  Satz per Tombstone weg, ueberschriebener bekommt Gewicht und Wdh zurueck
  (Regel `rueckgaengigSchritt`). 5 s, nur das zuletzt Gespeicherte, nur im
  laufenden Training; das Rad bleibt, wo es ist (meist schon bei der
  naechsten Person). Leiste im Rad unter "Speichern" (fester Fuss, nichts
  springt), bei geschlossenem Rad unten ueber der Navigation.
- **Steigern-Erinnerung** (Gabriel 17.11.2026, v2.17.0): Der Steigern-Knopf
  hat je Person drei Zustaende `aus | erinnern | markiert` (`knopfZustand`),
  "erinnern" = gestrichelter Ring in der Personenfarbe, statisch (v2.17.1,
  der Pulsring war Gabriel zu unruhig; gestrichelt = Vorschlag,
  durchgezogen = markiert). Regeln NUR in
  `utils/steigerung.js` (Vertrag `scripts/steigerung-test.mjs`): faellig,
  wenn alle Saetze der letzten Einheit der Uebung am oberen Ende des
  Wdh-Bereichs liegen (`obenImBereich`, geht vor) oder die Gruppe seit der
  letzten Steigerung `STILLSTAND_WOCHEN` (3) VOLLE Trainingswochen ohne
  Steigerung hat (`stillstandWochen`, Gabriel 22.11.2026): Kalenderwochen
  Mo-So mit Einheit der Gruppe, nach der Woche der Steigerung und vor der
  laufenden Woche — die Erinnerung kommt also fruehestens in der vierten
  Woche. Bis v2.17.0 zaehlten 3 Einheiten inkl. Steigerungstag (kam nach
  zwei Trainings). `erinnerung` braucht dafuer `heute` (lokal,
  `getToday`). Gruppe = Ring der Karte (`ringFuer`), Einheit =
  Kalendertag mit gespeichertem Satz in der Gruppe, verglichen nur je Uebung
  — leere Trainings und ausgelassene Gruppen zaehlen so nie. "Markiert"
  kommt NUR aus `increaseNextTime` an den Saetzen (`istMarkiert`), nie aus
  einer Variable der Ansicht (bis v2.16 vergass sich der Zustand beim
  Neustart). `ladeVorschlag` rechnet `steigernStand` je Uebung und Person;
  neu nach Speichern, Rueckgaengig, Tipp und Schliessen der Detailansicht
  (`steigernNeuRechnen`). Einstellung `db.meta` `steigernErinnerung_<userId>`
  (fehlt = an, nur `false` schaltet aus; auth store), Bereich
  `wdhBereich_<userId>_<exerciseId>` = `{ min, max }` (ein Eintrag je Paar,
  ohne = 8-12), gelesen und geschrieben NUR ueber
  `composables/useWdhBereich.js`. Die App erhoeht nie selbst.
- **Deload-Wochen je Person** (Gabriel 22.11.2026, v2.18.0): Regeln NUR in
  `utils/deload.js` (Vertrag `scripts/deload-test.mjs`), gelesen und
  geschrieben NUR ueber `stores/deload.js`. Speicher `db.meta`
  `deload_<userId>_<Montag>` = `true`, Entfernen schreibt `false` (keine
  Tombstones), ein Eintrag je Person und Woche. Rhythmus: nach jeder
  Deload-Woche `DELOAD_ABSTAND` (8) normale Wochen, die neunte ist der
  Vorschlag; eine eingetragene kuenftige Woche ersetzt ihn (`deloadStatus`).
  Erinnerung = NUR die dezent gefaerbte Zeile in `DeloadLeiste.vue` unter
  den Farbkreisen (eine je ausgewaehlter Person); das Fenster setzt fuer
  alle oben Gewaehlten gemeinsam (`zielWert`). **Deload heisst hier halbes
  Volumen, volle Intensitaet** (Gabriel 01.12.2026, v2.20.1): Deload-Saetze
  zaehlen ueberall wie alle anderen — Vorschlag, Steigern-Merker, "oben im
  Bereich", Auswertung. Bis v2.20.0 wurden sie uebersprungen; die App
  schlug nach dem Deload aeltere, leichtere Werte vor. Die Woche zaehlt
  trotzdem als Deload: `erinnerung(..., deloadWochen)` schweigt in ihr, und
  `stillstandWochen(..., ohneWochen)` zaehlt sie nie als Woche ohne
  Steigerung. "Letzte Einheit" fuer Vorschlag UND Steigern-Merker kommt
  aus `letzteEinheit` (ohne Deload-Wissen) — `getLastSets` und
  `toggleIncreaseNextTime` muessen dieselbe Einheit meinen. History: Spalte
  `ist-deload`, Tages-Detail, Baender in `VerlaufMini` (nur Markierung).
  Der alte Plan-Schalter (`deloadEnabled` & Co. an Plaenen) ist entfallen
  und wird nicht mehr gelesen.
- **Hantel-Bildchen vor DB/BB** (Gabriel 27.11.2026, v2.19.0): Jeder
  angezeigte Uebungsname laeuft durch `components/shared/UebungsName.vue`
  (neue Anzeigestellen auch; Modal-Titel ueber den Slot `titel`). Nur reiner
  Text bleibt ohne Bild: `aria-label`, `<option>`, Notification, Export.
  Regeln NUR in `utils/hantelBild.js` (Vertrag `scripts/hantelbild-test.mjs`):
  Bild vor dem ganzen, grossgeschriebenen Wort DB bzw. BB im angezeigten
  Namen, das Kuerzel bleibt stehen. Einstellung je Person in `db.meta`
  `hantelBild_<userId>` (gesynct, auth store); ohne Eintrag gilt
  `USERS[].hantelBilder` aus constants.js (user1 und user3 an). Sichtbar,
  sobald eine der `activeUserIds` es an hat — in jeder Ansicht, nicht nur
  im Training.
- **Exercise Picker (Planung):** sammelt lokal, speichert batch beim Schliessen.
- **Umsortieren in der Planung:** langer Druck (HALTEN_MS) hebt eine Gruppe samt
  Alternativen an. Touch- und Maus-Events, KEINE Pointer-Events (nur ein
  nicht-passiver `touchmove` stoppt das Scrollen). Gescrollt wird `.app-main`.
  `eintraege(day)` zeigt die Reihenfolge aus `gespeichert`, bis der Store sie hat.
  Eigener Ablauf in `PlanningView.vue`, nicht `useZiehSortieren` (I15).
- **Trainingstage umsortieren** (Gabriel 05.10.2026): eigenes Fenster
  "Reihenfolge" mit nur den Tagesnamen, Ziehen OHNE Halten (`touch-action:
  none` an den Zeilen), jedes Loslassen speichert. Platz = `dayOrder`; nach
  jedem Verschieben 0..n-1 (`neueTagesPlaetze`), neue Tage hinter den letzten
  (`naechsterTagesPlatz`). Gelesen wird NUR ueber `getDaysForPlan`
  (`sortiereTage`: Gleichstand -> aelterer zuerst) — Planung, Startbildschirm
  und "Tag wechseln" zeigen so dieselbe Reihenfolge. Woche A/B getrennt.
- **"Standard-Uebungen laden" vergleicht mit der Cloud, nie nur mit dem Geraet**
  (`getDocsFromServer`; ein frisches Handy legte am 27.09.2026 alles doppelt an).
  Ohne Anmeldung/Netz legt der Knopf nichts an. Dubletten zusammenfuehren:
  `scripts/uebungen-dubletten.mjs`.
- **Bildschirmtastatur ueberdeckt, statt zu verkleinern** (Android, Chrome ab 108):
  `Modal.vue` legt die Ueberlagerung auf `visualViewport`; `fullHeight`-Fenster
  bleiben voll hoch. Pruefbar nur am Handy oder mit nachgestelltem
  `visualViewport` (height/offsetTop/scale, resize-Event).
- **Nie zwei Modals uebereinander:** jedes lauscht auf Android-Zurueck, beide
  gingen gemeinsam zu. Unteransichten ersetzen den Inhalt (so der Verlauf in
  ExerciseDetail).
- **Standard-Nutzer, Nutzerwahl und Geraete-Kennung sind GERAETE-lokal**
  (localStorage, Schluessel mit DB-Namen, auth store) — nie in `db.meta`, die
  Tabelle wird gesynct und beide Handys ueberschrieben sich gegenseitig. Der
  Standard-Nutzer ist Vorauswahl im Rad, in der History und am Notification-Knopf.
  `activeUserIds` ist nie leer (Fallback `[defaultUserId]`); die Farbkreise auf dem
  Startbildschirm schreiben sie bei jedem Tipp, der letzte laesst sich nicht
  abwaehlen. `resetActiveUsers` laeuft beim App-Start ohne eigenes offenes
  Training und nach "Workout beenden" (Knopf und Notification) — NICHT bei "Tag
  wechseln". Im Workout aendert man die Besetzung per Tipp auf die Kreise im Kopf.
  Das Workout kennt nur `activeUsers`; `authStore.users` (alle drei) gehoert in
  History, Settings und Detailansicht. `startWorkout` stempelt `userIds` an den
  Log, Resume uebernimmt sie.
- **Ein Training gehoert seinem Handy:** jeder Start stempelt `deviceId` an den
  workoutLog. Fortsetzen (`resumeTodaysWorkout`, App.vue) und Wiederverwenden
  (`startWorkout`) NUR ueber `utils/trainingGeraet.js` — sonst springt ein Handy
  per Sync in das laufende Training des anderen und schreibt dessen Besetzung um
  (01.10.2026). Logs ohne `deviceId` gelten als fremd.
- **Notiz und Zyklustag haengen am workoutLog** (`note`, `cycleDays` `{ userId:
  Zahl }`, beide optional — immer mit Fallback lesen; am Lauf: Laufplaner).
  **Zyklustag-Stempel (Gabriel 14.11.2026, v2.16.0):** kommt die Person mit
  `zyklus: true` (constants.js, nur ein Nutzer) NEU ins Training (Anlegen oder
  Einstieg ueber die Besetzung), traegt der Store den errechneten Tag sofort
  ein (`zyklusPatch` -> `brauchtZyklusStempel`/`zyklusStempel`) — nichts tun
  gilt als Bestaetigung. Wer schon drin ist, wird nie neu gestempelt (sonst
  kaeme ein entfernter Tag zurueck). Der Tag steht ganz oben im Training
  neben dem Datum (`.zyklus-zeile`, Tipp = Rad mit "Tag 1 — neuer Zyklus"). Anzeige in History-Tabelle (eigene Zeile, nur bei der
  Person), Tages-Detail und Uebungsverlauf ueber `zyklusTageFuerDaten`:
  gespeichert dunkel, errechnet blass mit "≈" — errechnete Werte nur
  zeigen, nie nachtraeglich speichern. `cycleDays` IMMER als flache
  Kopie mergen, nie ersetzen. Aktives Workout: Store-Funktionen; nachtraeglich in
  der History: eigener Weg `patchLog`.
- **Notizen je Nutzer je Uebung (`exerciseNotes`)** schreibt NUR
  `useExerciseNotes`: Id `exerciseId + '_' + userId`, Leeren = `text: ''` statt
  loeschen (sonst braeuchte es Tombstones). Die Detailansicht speichert auch beim
  Schliessen, nur Geaendertes.
- **Uebungsbilder kommen aus dem Repo, nie von fremden Servern.** Das Manifest
  verbindet Namen (`aliasse`) mit Bildern und Muskeln; welche Muskeln leuchten,
  entscheidet allein das Manifest. `quelle` bestimmt das zustaendige Skript, keins
  fasst die Eintraege des anderen an: `ki` = `frame-<n>.webp` (1 START, 2 MITTE,
  3 ENDE) aus `uebungsbilder-schneiden` nach `uebungsbilder-zuschnitt`;
  `workout-guide` = `frame-<n>.svg` aus `uebungsbilder-holen`. Keys bleiben beim
  Quellwechsel stabil. Neue Bilder nur nach `docs/uebungsbilder-chatgpt.md`
  (Reihenbilder, drei Uebungen, START links, ENDE rechts); nach jeder
  Tabellen-Aenderung den `--bogen` ansehen (springt die Figur: `ausrichtung:
  'mitte'`). Pfade nur ueber `bildUrl`/`vorschauUrl`.
  `imageKey` ist `null`, nie `undefined` (Firestore lehnt ab); ohne Bild zeigt die
  Karte die MuscleMap. "Bilder automatisch zuordnen" ersetzt NUR leere und
  verwaiste Keys — eine bestehende Zuordnung aendert man mit dem Key aus dem
  Manifest.
- **In der App nachgetragene Uebungen sind keine Sonderfaelle:** "+ Neu" im
  Katalog legt sie nur in der Datenbank an. Was `uebungen-cloud.mjs` als "nur in
  der App" zeigt, kommt mit exaktem Namen, Gruppe und Geraet in die Standardliste
  und den Bild-Vertrag (der verlangt fuer jede Standard-Uebung ein Bild).
  **Eine NEUE Standard-Uebung legt Claude nach dem Release selbst in der Cloud
  an** (Gabriel 03.12.2026): erst ausliefern, dann
  `scripts/uebungen-anlegen.mjs` (Trockenlauf, dann `--jetzt`). Die Handys
  holen sie per Abgleich ohne Update; das Bild kommt mit dem naechsten Update,
  bis dahin zeigt die Karte die MuscleMap (die Anzeige liest nur `imageKey`,
  nie den Namen). Keine Gabriel-Aufgabe mehr. Zeigt der Trockenlauf mehr als
  die neue Uebung, wurde eine Standard-Uebung geloescht — erst fragen. Regeln
  fuer Skript UND die beiden Knoepfe (jetzt nur Notweg) in
  `utils/standardAbgleich.js`, Vertrag `scripts/standardabgleich-test.mjs`.
- **Uebung umbenennen = vier Stellen zugleich:** Standardliste, Alias im Manifest
  (alter Name bleibt Alias), Bild-Vertrag, Cloud per `uebungen-korrigieren.mjs`.
  Vertauschte Uebungen tauschen Name und Bild statt Saetze umzuhaengen. Bis alle
  Handys aktualisiert sind, legt "Standard-Uebungen laden" auf einer alten Version
  den alten Namen neu an.
- **Eine Uebung an zwei Geraeten = zwei Uebungen mit Variante VORN im Namen**
  (Gabriel 30.12.2026, v2.24.0): "Kabelzug: ..." und "Gewichte: ..." bei Hip
  Abduction und seated leg extension; die Karte schneidet lange Namen hinten ab.
  Gleicher Bild-Key fuer beide. Im Plan ein Platz mit der zweiten Variante als
  Alternative; Gabriel wollte ausdruecklich wischen statt "jeder seine Uebung
  auf einer Karte" oder zwei Karten. `bevorzugt` traegt dort je Person eine
  andere Variante, damit startet jedes Handy mit der seines Standard-Nutzers
  (ein Tipp auf den Stern setzt wieder einen fuer alle). Weitere Uebung
  aufteilen: Zeile in `AUFTEILUNGEN` (`scripts/uebungen-aufteilen.mjs`),
  Standardliste, Aliasse, Bild-Vertrag; erst ausliefern, dann `--jetzt`.
- **Bildnachweis ist Pflicht:** Einstellungen -> Info und
  `public/uebungsbilder/LIZENZ.md` nennen jede ausgelieferte Bildquelle — nie
  entfernen, neue ergaenzen. Seit v2.6.0 nur KI-Bilder; kommt eine
  Workout-Guide-Zeichnung (CC BY-SA 4.0) zurueck, muss ihr Nachweis zurueck in die
  App. Gymvisual-/ExerciseDB-Bilder (auch GitHub-Kopien) sind kostenpflichtig und
  duerfen nicht ins oeffentliche Repo; die KI-Bilder aehneln dem Stil, sind aber
  neu erzeugt.
- **Alternativen-Ring, Wechsel IMMER fuer alle zusammen** (Gabriel 04.10.2026 —
  vorher wechselte ein Wisch nur einen Nutzer, der andere blieb unbemerkt auf der
  alten Uebung): Ein Plan-Eintrag traegt optional `alternativen` (exerciseIds,
  hartes Maximum 4) und `bevorzugt` ({ userId: exerciseId }, gesynct). Uebungslisten
  dort NUR ueber `kopiereUebungsEintrag` neu bauen (harte Feldaufzaehlung verliert
  Felder). Im Workout ist der Ring `[basisExerciseId, ...alternativen]`, und
  `exerciseId` ist die Uebung der Karte FUER ALLE. Wisch (|dx| > 40 px und > 2|dy|,
  passive Listener, egal wo auf der Karte) und Wechsel-Knopf laufen ueber
  `gemeinsamWeiter` (setzt `exerciseId`, LEERT `userExerciseIds`), ebenso der freie
  Tausch. `userExerciseIds` ist nur noch Altbestand aus Trainings bis v2.9 (jeder
  wechselte einzeln): weiter gelesen, nie mehr gesetzt; weicht ein Nutzer ab, steht
  seine Uebung in seiner Farbe in seinem Bereich (`wechselAnzeige().eigene`).
  Saetze, Empfehlungen, Rad und Notification laufen trotzdem ueberall ueber
  `aktiveId(eintrag, userId)`. Der Stern ist der Standard des Plan-Platzes fuer
  alle: `toggleStandard` schreibt denselben Wert fuer jeden Nutzer (aeltere
  Versionen lesen je Nutzer), `kartenStandard` liest zuerst den bevorzugten Nutzer
  (alte Einzel-Sterne gelten so fuer die ganze Karte); der erste Aufbau aus der
  Plan-Liste startet damit (`startMitStandard` in `mitBasis`). Ein Standard auf
  einer entfernten Alternative wirkt nicht mehr. Eine Wechsel-Zeile je Karte, der
  Knopf nennt das ZIEL, nie die aktuelle Uebung. Der Karten-Schluessel darf beim
  Ringwechsel und beim Verschieben NICHT wechseln (sonst keine Animation) —
  darum `kartenSchluessel` aus `basisExerciseId` + Zaehler bei Doppelten, nie
  aus `exerciseId` oder dem Index. Die Wechsel-Zeile steht unter dem
  Uebungsnamen (`.exercise-zusatz`). Jeder Wechsel laeuft den
  Tausch-Weg (persist, Empfehlungen, Notification). Der 400-ms-Nachklick-Schutz
  (`istWischNachklick`) faengt das click nach einem Wisch ab — nicht entfernen.
  `alternativen`, `userExerciseIds`, `bevorzugt` als frische Kopien persistieren.

## Architektur: Laufplaner
- **Claude plant, die App zeigt und haelt fest.** Plaene entstehen als JSON-Datei von
  Claude (Vertrag: `docs/laufplan-format.md`). Der Import prueft vollstaendig, zeigt
  eine Vorschau und schreibt in EINER Dexie-Transaktion; Tombstones und Push danach.
- **Merge-Regel:** Kennungen (`id`) sind die Klammer. Erledigte und ausgelassene
  Laeufe gewinnen lokal, noch geplante uebernimmt die Datei, geloescht wird nur, was
  geplant UND in der Zukunft ist. Ohne Aenderung wird nichts geschrieben.
  Ausformuliert in `docs/laufplaner-plan.md` 5.4.
- **Der Test ist der Vertrag:** Merge- oder Abgleich-Regeln erst in
  `laufplan-merge-test.mjs` bzw. `runmatch-test.mjs` aendern.
- **Ein Satz je Lauf, ein Haken:** kein Lauf-Tracking. Haken ohne Ist-Werte erlaubt;
  in der Wochenbilanz zaehlt dann der Planwert.
- **`targets` gehoert dem PLAN, `feedback` dem LAEUFER.** `targets`: bis zu vier
  Abschnitte `{ label, hrFrom, hrTo, paceFrom, paceTo }`, Tempo "m:ss", leer =
  `null`; fehlt es in einer neuen Datei, ist es zurueckgenommen. `feedback`
  `{ rpe 1-5, note, at }` geht NIE verloren — kein Import, kein Garmin-Abgleich
  fasst es an. `actual.note` gehoert der Maschine.
- **Die Tempozahlen kommen aus der eigenen Historie** (`docs/laufplan-vorgaben.md`);
  ausserhalb des gemessenen Pulsbereichs gedaempft. Pulsbereiche nur in
  `privat\pace-profil.json`, nie im Repo.
- **Der PC kann direkt an die Cloud** (`lauf-cloud.mjs`, `docs/laufplan-cloud.md`):
  gleiches Konto, gleiche Regeln. Ohne `--jetzt` Trockenlauf, vor jedem Schreiben
  eine Sicherung, beim Loeschen ein Tombstone. Zugangsdaten NUR in
  `privat\firebase-konto.json`, nie im Chat.
- **Garmin laeuft ueber intervals.icu.** Die App holt fertige Aktivitaeten, ordnet
  sie dem Lauf desselben Tages zu und setzt Haken samt Ist-Werten. Sie loescht nie,
  entfernt nie einen Haken, ergaenzt einen von Hand gesetzten nur; dieselbe
  Aktivitaet kommt nie zweimal (`externalId` = `athleteId:id`).
- **Runden zaehlen anders:** Typ `loops` nimmt `elapsed_time`, sonst `moving_time`;
  der andere Wert landet in `actual.note`. Das Format kennt nur EIN Minutenfeld —
  ein zusaetzliches Feld in `actual` ginge beim Status-Export still verloren.
- **Der Pace Umrechner liest mit** (`C:\Projekte\Pace Umrechner`): `runPlans`,
  `runSessions`, `meta/userName_user1|2` per REST, nur lesend; Bahn-Tabellen aus
  `targets`, Dauer aus dem label ("Steigerungen 20 s"). Wer Format, Labels oder
  Firebase-Projekt aendert, zieht dort `src/lib/cloud.ts` bzw. `training.ts` mit.
- **Selbst eingetragene Laeufe** (Gabriel 07.10.2026) sind normale Laeufe mit
  `unplanned: true`, `source: 'manual'` — kein neues Feld, kein neuer Status.
  "Anders gelaufen" legt einen neuen Lauf an und setzt den geplanten auf
  `skipped` ("Stattdessen: <Titel>" in `actual.note`) oder laesst ihn `planned`;
  war er schon erledigt, WANDERN `actual`, `externalId`, `source` und `feedback`
  auf den neuen (sonst doppelt gezaehlt bzw. von der Uhr doppelt geholt). Beides
  in EINER Transaktion. Loeschen nur ohne `externalId` (die Uhr holte ihn
  zurueck), mit Tombstone. Regeln in `utils/laufEintrag.js`, Vertrag
  `scripts/laufeintrag-test.mjs`.
- **Zyklustag am Lauf = `feedback.cycleDay`** (1-45), damit gilt die
  Feedback-Regel: kein Import und kein Abgleich verliert ihn. Das Feld steht
  nur drin, wenn gesetzt (sonst Scheinaenderung bei aelteren Rueckmeldungen).
  Vorschlag = zeitlich naechster Eintrag aus Training ODER Lauf plus
  Kalendertage (`utils/zyklusTag.js`, Vertrag `scripts/zyklustag-test.mjs`);
  gespeichert wird, was im Formular stand. Versionen vor 2.12 verlieren den
  Wert, wenn sie die Rueckmeldung neu speichern.
- **Das Lauf-Blatt setzt sich nur beim Wechsel des Laufs zurueck** (Watch auf
  einen TEXT aus `modelValue|id`, nie ein Array): sonst warf jede Aenderung am
  Lauf das offene Formular weg, und die Fertig-Meldung des Unterformulars ging
  verloren (Vue verwirft Ereignisse entfernter Komponenten).
- **Schluessel fuer intervals.icu sind GERAETE-lokal:** nicht in `db.meta`, nicht in
  der Cloud, nicht im Backup. Die Athleten-Id in `externalId` ist gewollt gesynct.

## Deploy und Umgebung
- **Base-Path** `/fitness-tracker/` in Vite, Router und PWA-Manifest.
- **Update-Weg (Gabriel 28.11.2026, v2.20.0): eingespielt wird NUR per Tipp.**
  `registerType: 'prompt'` ohne `skipWaiting`; die neue Version wird still
  geladen und WARTET, bis jemand "Aktualisieren" tippt (Leiste oben,
  `UpdateLeiste.vue`, oder Einstellungen -> Info) — oder bis die App einmal
  ganz geschlossen war. Nie wieder `autoUpdate`/`skipWaiting: true`: die
  neue Version raeumte sonst die Teile der laufenden alten weg (lazy Views
  luden ins 404). Gesucht wird beim Start, beim Zurueckholen (hoechstens 1x
  pro Minute), stuendlich und von Hand. Regeln und Texte NUR in
  `utils/appUpdate.js` (Vertrag `scripts/appupdate-test.mjs`, prueft auch
  diese Build-Einstellungen), Ablauf NUR in `composables/useAppUpdate.js`
  (registriert den Service Worker, `starteAppUpdate` in App.vue). Gabriel
  hat automatisches Einspielen bewusst abgelehnt (Zeitfenster nach Uhrzeit
  geht bei einer geschlossenen Web-App ohnehin nicht).
- **Der Service Worker fasst Firestore nie an** (v2.23.1): keine
  `runtimeCaching`-Regel, auch nicht `NetworkOnly`. Die Dauerverbindung hielte
  ihn beschaeftigt, und Chrome laesst die neue Version so lange nicht
  uebernehmen ("Update hakt", nur bei angemeldeter App). Test mit offener
  Verbindung: `privat\browsertests\v2231-test.mjs`.
- **Live pruefen ohne Browser:** `https://<pages>/fitness-tracker/version.json`
  nennt die ausgelieferte Version (nicht im Precache, Nummer aus
  package.json). GitHub Pages liefert bis zu 10 min den alten Stand. Im
  Browser: Service Worker abmelden, Caches leeren, von der Wurzel starten
  (Deeplinks ohne Service Worker enden bei GitHub Pages im 404).
- **Update-Ablauf testen:** `privat\browsertests\v220-test.mjs` baut zwei
  Versionen und spielt GitHub Pages auf 127.0.0.1 nach (auf `*.localhost`
  registriert Chrome keinen Service Worker; dort zeigt Info dann einen
  Suchfehler — kein App-Fehler).
- **Sync testen, ohne die echte Cloud anzufassen:**
  `privat\browsertests\v222-test.mjs` laeuft mit Anmeldung gegen den lokalen
  Firebase-Emulator (Projekt `demo-fittrack`, eigener Build per
  `vite-emu.config.mjs`; Start steht im Kopf des Tests).
- **Die Browser-Pane registriert auf `http://*.localhost` keine Service Worker**
  ("unknown error when fetching the script") — kein App-Fehler; Offline nur am Handy.
- **Browser-Tests mit Testdaten nur auf einer frischen `*.localhost`-Subdomain**
  (eigene Herkunft ohne Anmeldung); `localhost`/`127.0.0.1` koennen angemeldet sein,
  dann landen Testsaetze in der echten Cloud. Testdaten ueber den echten
  Backup-Import (Datei-Feld per `DataTransfer`, `change` ausloesen).
  Verlaesslichster Weg: Headless-Chrome per DevTools-Protokoll (`--incognito`
  ohne Profilordner, Emulation 360-390 px, vor Fotos 0,5 s warten).
- **Preview-Port 4173 ist oft von einer anderen Sitzung belegt:** nie beenden,
  eigenen Port mit `--strictPort` nehmen; Version in Settings gegenpruefen.
- **Reine Doku-Commits mit `[skip ci]` pushen** — sonst baut jeder Push neu.
  GitHub liest dafuer nur den OBERSTEN Commit eines Pushes: liegt ein
  `[skip ci]`-Commit ueber einem Release-Commit, wird nicht deployt. Den
  Release-Commit darum zuerst allein pushen.
- **`privat\` gehoert in den Hauptbaum:** `git worktree remove` loescht ignorierte
  Dateien ohne Rueckfrage. Vorher `git status --porcelain --ignored` pruefen.

## Skills
- **`/deploy`** — Build, Commit, Push und Deploy auf GitHub Pages mit Status-Check
- **Backup ist kein Skill, sondern in der App:** Einstellungen -> Backup (ganze Datenbank als JSON; der Import fuehrt nur zusammen, `utils/exportData.js`).

## Connectoren/APIs
- Firebase-Projekt `gymtracker-ketohybrid` (Firestore + Auth), Config in
  `src/db/firebase.js`. Der API-Key ist kein Geheimnis — der Schutz liegt in den
  Firestore-Rules und der gesperrten Registrierung.
- **Zwei Logins mit derselben Adresse — die haeufigste Falle.** Die Firebase
  Console nimmt Gabriels GOOGLE-Passwort, das App-Konto (nur E-Mail/Passwort) hat
  ein EIGENES. Das Google-Passwort in `privat\firebase-konto.json` ergibt
  `INVALID_LOGIN_CREDENTIALS`. Kandidaten durchprobieren:
  `privat\passwort-pruefen.html`.
- **Dieses Repo ist OEFFENTLICH.** Keine personenbezogenen Daten, auch nicht in
  Doku, Tests, Kommentaren oder Beispiel-Pfaden: die Nutzer heissen dort nur
  user1-3. Anzeigenamen liest die App aus `db.meta` (`userName_<id>`, gesynct)
  ueber den auth store, `constants.js` traegt nur Platzhalter "Person n". Die Konto-E-Mail steht als Platzhalter `FITNESS-KONTO@BEISPIEL.DE` in
  `firestore.rules`; die echte nur in der Firebase Console und Claudes Memory.
  Commits nur mit der GitHub-noreply-Adresse (im Repo per `git config --local
  user.email` gesetzt, ein neuer Klon braucht das erneut). Die Historie wurde
  am 27.11.2026 von Namen und Mailadresse bereinigt; Commit-Kennungen von
  davor gelten nicht mehr, Versionen ueber ihre Tags finden. Am 03.12.2026
  erneut (V19: ein save-state hatte Vornamen in `weitermachen.md`
  geschrieben); neu sind die Kennungen ab dem save-state vom 01.12.
  **Waechter** `scripts/namen-waechter.mjs` sucht die Vornamen aus
  `CLAUDE.local.md` ("**userN** = Vorname") und die Konto-E-Mail aus
  `privat\firebase-konto.json`: im Gate und als Git-Hook vor jedem Commit
  samt Nachricht (`.githooks/`, eingeschaltet per `git config --local
  core.hooksPath .githooks` — ein neuer Klon braucht das erneut). Fehlt eine
  Quelle, schlaegt er fehl. Gilt auch fuer `weitermachen.md` und
  `verbesserungen.md`: dort ebenfalls nur user1-3.
- **Console-Arbeit** ueber Claude-in-Chrome: Rules-Editor ist CodeMirror 5
  (`document.querySelector('.CodeMirror').CodeMirror.setValue(...)`); der
  Anonym-Anbieter-Dialog ist nicht scrollbar — Speichern per Skript-Klick.
