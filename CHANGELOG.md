# Changelog

Alle nennenswerten Aenderungen am Keto Hybrid Fitness Tracker.
Format: Datum + Stichpunkte je Version (SemVer).

## [2.24.0] — 2026-12-30

Anlass: Gabriel trainiert Hip Abduction und Beinstrecker am Geraet mit
Gewichtsscheiben, user1 am Kabelzug. Die Kilo beider Geraete lassen sich nicht
vergleichen, lagen aber unter einer Uebung.

### Neu
- **Hip Abduction und seated leg extension gibt es je zweimal:** "Kabelzug:
  ..." und "Gewichte: ...". Die Variante steht vorn, damit sie auf der Karte
  lesbar bleibt. Beide zeigen dasselbe Bild.
- Im Beinplan bleibt es je EINE Karte: Ein Wisch wechselt die Variante, wie bei
  den anderen Alternativen fuer alle zusammen (Entscheidung Gabriel). Jedes
  Handy startet mit der Variante seines Standard-Nutzers.

### Daten (Cloud, ohne Update auf allen Handys)
- History aufgeteilt per `scripts/uebungen-aufteilen.mjs`: user1 bleibt beim
  Kabelzug, die Saetze von user2 und user3 ziehen zu Gewichte.

### Intern
- Neu: `scripts/uebungen-aufteilen.mjs` (Trockenlauf, `--jetzt`, Sicherung,
  atomar, Nachkontrolle), Regeln in `scripts/lib/uebungen-aufteilen-kern.mjs`,
  Vertrag `scripts/uebungen-aufteilen-test.mjs` im Gate.
- Datenbank-Schema unveraendert.

## [2.23.2] — 2026-12-29

### Geaendert
- **Echte Umlaute in allen Texten der App** (I16): "Übung", "Sätze",
  "nächsten" statt "Uebung", "Saetze", "naechsten" — auch auf den Knoepfen
  des Sperrbildschirms, in den Fehlermeldungen und in der CSV-Kopfzeile.
  Gespeicherte Daten und Kennungen sind unveraendert.

### Intern
- Neuer Waechter `scripts/umlaute-test.mjs` im Pruef-Gate, der alle
  sichtbaren Texte liest (`scripts/lib/sichtbare-texte.mjs`).
- Datenbank-Schema unveraendert.

## [2.23.1] — 2026-12-29

Anlass: Gabriel meldet, dass "Aktualisieren" oft mit "Update hakt" endet.

### Behoben
- **Updates haengen nicht mehr, solange die App mit der Cloud verbunden ist**
  (V20): Die Dauerverbindung zu Firestore lief durch den Service Worker der
  alten Version. Der war damit nie fertig, und Chrome laesst die neue Version
  erst uebernehmen, wenn der alte nichts mehr zu tun hat. Die Verbindung geht
  jetzt direkt ins Netz.
- **Einmal noch der alte Weg:** Der Sprung AUF 2.23.1 kann noch haken, weil
  dabei der alte Service Worker laeuft. Dann die App ganz schliessen und neu
  oeffnen.

### Intern
- Laufzeit-Regel fuer Firestore aus `vite.config.js` entfernt, der Vertrag
  `scripts/appupdate-test.mjs` haelt sie draussen.
- Datenbank-Schema unveraendert.

## [2.23.0] — 2026-12-29

Anlass: Wunsch von Gabriel fuer user1 (alle Saetze sehen, Reihenfolge
wechseln), so kompakt wie moeglich.

### Neu
- **Die Karte zeigt alle Saetze vom letzten Mal** (I12): Wer mehrere Saetze
  je Uebung erfasst, sieht je Satz ein Feld mit den Wiederholungen, das
  Gewicht steht davor und bei gleichem Gewicht nur einmal ("40x 8 8 7").
  Gefuellt = heute gespeichert, kursiv = letztes Mal, gestrichelt = letztes
  Mal nicht gemacht, durchgestrichen = heute ausgelassen. Mit einem Satz je
  Uebung bleibt die Anzeige wie bisher.
- **Uebungen im Training verschieben** (I14): das Pfeil-Symbol der Karte
  gedrueckt halten und ziehen. Antippen tauscht weiter die Uebung. Gilt nur
  fuer das heutige Training, der Plan bleibt.
- **Vergleich passend zur Reihenfolge** (I13): Liegt eine Uebung heute anders
  als beim letzten Mal (als erste ihrer Muskelgruppe oder nach einer anderen),
  steht darunter eine Zeile mit dem letzten Wert aus derselben Lage, auch im
  Rad. Der Vorschlag selbst bleibt unveraendert.

### Geaendert
- **Weniger scrollen:** Der Name des Trainings steht in der Kopfleiste, Datum,
  Zyklustag und Deload in einer Zeile. Notiz und Alternative stehen klein
  unter dem Uebungsnamen. Bei 360 x 780 zu zweit sind bei Push und Pull alle
  sechs Uebungen ohne Scrollen zu sehen.

### Behoben
- Ein Satz vom Sperrbildschirm, der ankam, waehrend das Training noch lud,
  erschien weder auf der Karte noch unter "Hochladen" (gespeichert war er).
- Eine Alternative, die per "dauerhaft tauschen" zur ersten Wahl wurde, stand
  danach zusaetzlich noch unter den Alternativen.

### Intern
- Regeln `utils/trainingsLage.js` (Vertrag `scripts/trainingslage-test.mjs`,
  im Pruef-Gate), `satzFelder` in `utils/saetze.js`, `zielNachKante` in
  `utils/planReihenfolge.js`; Zieh-Baustein
  `composables/useZiehSortieren.js`.
- Datenbank-Schema unveraendert.

## [2.22.0] — 2026-12-23

Anlass: Gabriel trainiert eine Woche lang im Flugmodus.

### Neu
- **Einstellungen -> Cloud-Sync sagt die Wahrheit:** Ohne Netz steht dort
  "Offline" statt weiter "Aktiv", und die neue Zeile "Hochladen" nennt die
  Zahl der Aenderungen, die noch auf dem Handy warten — auch nach einem
  Neustart. "Alles hochgeladen" erscheint nur, wenn der Server es
  bestaetigt hat. Der Punkt oben rechts wird ohne Netz grau.
- **Schutz vor dem Aufraeumen:** Die App bittet den Browser, die
  Trainingsdaten auch bei vollem Handy-Speicher zu behalten. Ob er
  zustimmt, steht unter Info in der Zeile "Daten".

### Behoben
- "Rueckgaengig" nach dem Speichern und das Loeschen im Laufplan warteten
  ohne Netz auf die Cloud: Der Satz war zwar weg, das Rad sprang aber nicht
  zurueck. Jetzt laeuft die Cloud im Hintergrund.
- Scheitert der Abgleich mit der Cloud, stand das nur im Log. Jetzt steht
  es rot in den Einstellungen, mit Diagnose-Zeile und Fehler-ID.
- Was in den ersten Sekunden nach dem Start gespeichert wird, bevor die
  Anmeldung geladen ist, geht jetzt sofort in die Warteschlange (vorher
  erst beim naechsten Abgleich).

### Intern
- Regeln und Texte in `src/utils/syncAnzeige.js`, Vertrag
  `scripts/syncanzeige-test.mjs` (im Pruef-Gate). Die Zahl kommt aus
  Firestore (`hasPendingWrites`) plus `syncQueue`, jede Aenderung einmal.
- Browser-Test mit Anmeldung gegen den lokalen Firebase-Emulator:
  Trainings im Flugmodus, harte Neustarts, danach Vergleich Handy/Cloud.
- Datenbank-Schema unveraendert.

## Intern — 2026-12-03 (ohne neue App-Version, die App ist unveraendert)

- **Waechter gegen personenbezogene Daten im oeffentlichen Repo** (V19):
  `scripts/namen-waechter.mjs` sucht die Vornamen der Nutzer und die
  Konto-E-Mail (Quellen nur lokal: `CLAUDE.local.md`,
  `privat\firebase-konto.json`) im Pruef-Gate und als Git-Hook vor jedem
  Commit samt Nachricht (`.githooks/`). Anlass: ein save-state hatte am
  01.12. Vornamen in `weitermachen.md` geschrieben, vier Tage nach der
  Bereinigung vom 27.11.
- Historie erneut bereinigt: die drei Commits ab dem save-state vom 01.12.
  neu aufgebaut (nur zwei Zeilen in `weitermachen.md` anders), Tag
  `v2.21.1` zeigt auf den neuen Release-Commit. Inhalt der App und aller
  anderen Versionen unveraendert.

## [2.21.1] — 2026-12-03

### Geaendert
- **Neue Uebungen kommen von selbst** (Wunsch Gabriel): Claude legt jede
  neue Standard-Uebung nach dem Release direkt in der Cloud an. Alle
  Handys bekommen sie ueber den normalen Abgleich, ohne Update und ohne
  den Weg ueber die Einstellungen. Das Bild kommt mit dem naechsten
  Update, bis dahin zeigt die Karte die Muskelgrafik.
- Einstellungen -> Uebungskatalog: Der Text sagt jetzt, dass die Knoepfe
  nur noch der Notweg sind. "Standard-Uebungen laden" setzt das Bild
  gleich mit, "Bilder automatisch zuordnen" ist danach nicht mehr noetig.

### Intern
- Regeln fuer "welche Standard-Uebung fehlt", "welche Felder bekommt sie"
  und "welches Bild fehlt" an einer Stelle: `src/utils/standardAbgleich.js`,
  Vertrag `scripts/standardabgleich-test.mjs` (im Pruef-Gate). Die
  Einstellungen und das neue Skript `scripts/uebungen-anlegen.mjs` nutzen
  sie beide. Namen werden jetzt wie beim Bild-Matching verglichen (auch
  ohne Doppelpunkt und Anfuehrungszeichen) — im Zweifel keine Dublette.
- Das Skript legt nur an und fuellt leere Bild-Keys; es benennt nie um und
  loescht nie. Trockenlauf ohne `--jetzt`, Sicherung, ein atomarer
  Schritt, Nachkontrolle. Ein geloeschtes Dokument, das noch in der Cloud
  liegt, verhindert eine Neuanlage.
- `scripts/lib/cloud-rest.mjs`: `heute`, `lebende`, `tombstoneMerker`.

## [2.21.0] — 2026-12-01

### Features
- **Neue Uebung "Bulgarian Split Squats DB"** (Wunsch Gabriel): Beine,
  Kurzhanteln, hinterer Fuss auf der Bank. Steht in der Standardliste und
  im Bild-Manifest mit eigener Zeichnung (Start und Ende), Hauptmuskel
  Quadrizeps, dazu Gesaess, Beinbeuger, Adduktoren und Waden. Das Rad
  springt in 1-kg-Schritten.
- Ins Handy kommt sie ueber Einstellungen -> "Standard-Uebungen laden",
  ihr Bild danach ueber "Bilder automatisch zuordnen".
- Bekannt: Im Ende-Bild steht der vordere Fuss etwas weiter von der Bank
  weg als im Start-Bild (drei ChatGPT-Versuche); in der Ueberblendung
  erscheint er leicht doppelt. Ein besseres Bild ist I10.

### Intern
- Bild-Vertrag `scripts/uebungsbilder-matching-test.mjs` auf 38 Namen
  erweitert, mit Schreibweisen wie "Bulgarian Split Squat" oder
  "Bulgarische Split Squats"; "lunges" behaelt sein eigenes Bild.
- Zeichnung aus `scripts/uebungsbilder-quellen/neu-17.webp` (ChatGPT, im
  Stil der anderen); Vorbild-Bogen `vorbild-ausfallschritt-kurzhanteln.png`.

## [2.20.1] — 2026-12-01

### Geaendert
- **Deload-Saetze zaehlen wie alle anderen** (Gabriel: im Deload halbiert er
  die Saetze, geht aber an dieselbe Grenze). Bis v2.20.0 uebersprang die App
  sie: Nach einer Deload-Woche schlug die Karte die Werte von davor vor, oft
  leichtere. Bei user2 betraf das drei Uebungen aus der Woche 23.–29.11.
  Jetzt kommt der Vorschlag aus dem letzten Training, auch wenn es in einer
  Deload-Woche lag; der Steigern-Merker sitzt an denselben Saetzen.
- Steigern-Erinnerung: Eine Steigerung in der Deload-Woche zaehlt als
  Steigerung, 12 Wdh dort loesen den gestrichelten Ring aus. Die
  Deload-Woche selbst zaehlt weiter nie als Woche ohne Steigerung, und in
  ihr gibt es weiter keinen Ring.
- Auswertung: Deload-Tage zaehlen beim Vergleich erster gegen letzter Tag
  mit; der Zusatz "ohne Deload-Wochen" entfaellt. Gruene Baender und die
  Markierung in der Tabelle bleiben.

### Intern
- `letzteEinheit` (utils/deload.js) ohne Deload-Wissen, `veraenderung`
  (utils/auswertung.js) ohne dritten Wert, `stillstandWochen`
  (utils/steigerung.js) nimmt Deload-Wochen ueber einen dritten Wert aus.
  Vertraege `deload-test`, `steigerung-test`, `auswertung-test` angepasst.
- Keine Datenbank-Aenderung, Trainingsdaten bleiben unberuehrt.

## [2.20.0] — 2026-11-28

### Features
- **Update per Knopf** (Wunsch Gabriel): Die App sucht beim Start, beim
  Zurueckholen aus dem Hintergrund (hoechstens einmal pro Minute) und
  stuendlich, solange sie offen ist, nach einer neuen Version und laedt sie
  still herunter. Liegt sie bereit, erscheint oben eine dezente Leiste
  "Version x ist bereit" mit dem Knopf "Aktualisieren". Ein Tipp spielt sie
  ein, die App laedt sich in etwa einer Sekunde neu und bleibt auf derselben
  Seite. Schliessen und neu oeffnen ist nicht mehr noetig.
- **Einstellungen -> Info** zeigt die Version auf dem Handy, die Version
  online, wann zuletzt gesucht wurde, einen Satz zum Stand und den Knopf
  "Nach Update suchen" bzw. "Jetzt aktualisieren". Klappt die Suche nicht,
  steht dort ein Satz plus "Technische Ursache: ... · ID ...".
- Eingespielt wird nur per Tipp, nie automatisch (Gabriels Wahl). Wer die
  Leiste wegklickt, bekommt das Update beim naechsten echten Neustart der
  App vom Browser.

### Bugfixes
- **Alte Version verlor Teile:** Bis v2.19 schaltete eine im Hintergrund
  geladene neue Version sofort um, ohne die Seite neu zu laden, und raeumte
  dabei die Teile der alten weg. Eine danach erstmals geoeffnete Seite (etwa
  die Einstellungen) konnte sich dann nicht oeffnen. Jetzt wartet die neue
  Version, bis jemand tippt; bis dahin bleibt die alte vollstaendig.

### Intern
- `vite.config.js`: `registerType: 'prompt'` statt `autoUpdate`, ohne
  `skipWaiting`, Registrierung ueber `virtual:pwa-register` statt
  eingefuegtem `registerSW.js`. Neue Datei `version.json` im Build (nicht im
  Precache), Nummer aus package.json.
- Regeln und Texte in `utils/appUpdate.js` mit Vertragstest
  `scripts/appupdate-test.mjs` (im Gate), Ablauf in
  `composables/useAppUpdate.js`, Leiste `components/layout/UpdateLeiste.vue`.

### Achtung beim Umstieg
- Diese Version kommt selbst noch auf dem alten Weg aufs Handy: einmal die
  App ganz schliessen, oeffnen, kurz warten, wieder ganz schliessen und
  oeffnen. Danach steht unter Einstellungen -> Info "2.20.0", und ab dann
  reicht die Leiste. Keine Datenbank-Aenderung, Trainingsdaten bleiben
  unberuehrt.

## [2.19.0] — 2026-11-27

### Features
- **Hantel-Bildchen vor DB und BB** (Wunsch Gabriel): Vor dem Kuerzel DB
  stehen zwei kleine Kurzhanteln, vor BB eine lange Stange. Das Kuerzel
  bleibt stehen, so lernt man es nebenbei. Das Bild erscheint ueberall,
  wo Uebungsnamen stehen: Trainingskarte, Rad-Fenster beim Eintragen,
  Wechsel-Zeile, Tauschen und Hinzufuegen, Detailansicht, Planung samt
  Alternativen, History-Tabelle, Auswertung und Katalog.
- **Je Person ein- und ausschaltbar** unter Einstellungen -> Benutzer ->
  Hantel-Bildchen, gilt auf allen Handys. Standard: an fuer Person 1 und
  Person 3, aus fuer Person 2. Sichtbar, sobald eine der ausgewaehlten
  Personen es an hat; trainiert Person 2 allein, bleibt alles wie bisher.

### Intern
- Neuer Baustein `UebungsName.vue` fuer jeden angezeigten Uebungsnamen,
  Regeln in `utils/hantelBild.js` mit Vertragstest
  `scripts/hantelbild-test.mjs` (prueft auch, dass jedes DB/BB der
  Standardliste zum hinterlegten Geraet passt). `Modal.vue` hat einen
  optionalen Slot `titel`.
- Bildnachweis (Pinhead Map Icons, CC0) in Einstellungen -> Info und
  `public/uebungsbilder/LIZENZ.md`.

## [2.18.0] — 2026-11-22

### Features
- **Deload-Wochen je Person** (Wunsch Gabriel): Auf dem Startbildschirm
  steht unter den Farbkreisen je ausgewaehlter Person eine Zeile, z.B.
  "Deload in 2 Wochen · letzte vor 7 Wochen". Nach jeder Deload-Woche
  folgen 8 normale Wochen, die neunte schlaegt die App vor. Ist sie
  faellig, faerbt sich die Zeile dezent und bleibt so, bis die Woche
  eingetragen ist — kein Banner, keine Meldung. Ein Tipp oeffnet ein
  Fenster: "Diese Woche ist Deload" mit einem Tipp, dazu eine Liste von
  Wochen zum Nachtragen, Vorplanen oder Entfernen. Eine vorgeplante Woche
  ersetzt den Vorschlag. Was man eintraegt, gilt fuer die oben gewaehlten
  Personen (vorbelegt: wer gerade trainiert) und auf allen Handys.
- **Training in der Deload-Woche:** Im Trainingskopf steht "Deload-Woche"
  (mit Punkten, wenn nicht alle Deload haben). Der Steigern-Ring bleibt
  aus, und die leichten Saetze zaehlen nicht fuer die Steigern-Regel —
  sonst saehe die Woche danach wie eine Steigerung aus.
- **Nach dem Deload schlaegt die Karte wieder die Werte von davor vor**,
  nicht die leichten. Der Steigern-Tipp schreibt seinen Merker an dieselbe
  Einheit.
- **History markiert Deload-Wochen:** In der Tabelle ist die Spalte gruen
  gehaucht und traegt "Deload" unter dem Datum; das Tages-Detail nennt,
  wer Deload hatte. In der Auswertung liegen gruene Baender hinter den
  Diagrammen, und "Veraenderung im Zeitraum" vergleicht ohne Deload-Tage
  (die leichten Gewichte sind kein Rueckgang).

### Entfernt
- **Alter Schalter "Deload-Wochen alle X Wochen" in der Planung** samt
  Banner "Volumen um 50% reduzieren". Er rechnete nur von einem Startdatum
  aus und kannte weder Personen noch eingetragene Wochen. Seine Felder an
  alten Plaenen bleiben in den Daten, werden aber nicht mehr gelesen; die
  Planung zeigt stattdessen einen Hinweis auf den Startbildschirm.

## [2.17.1] — 2026-11-22

### Geaendert
- **Steigern-Erinnerung erst nach drei vollen Trainingswochen** (Wunsch
  Gabriel): Nach einer Steigerung bleibt die Erinnerung drei volle Wochen
  aus und kommt erst in der vierten Woche. Gezaehlt werden Kalenderwochen
  (Montag bis Sonntag), in denen die Uebungsgruppe wirklich trainiert
  wurde; die Woche der Steigerung und die laufende Woche zaehlen nicht.
  Wochen ohne Training (Urlaub, krank) verlaengern die Ruhe. Vorher kam
  die Erinnerung schon beim dritten Training, weil der Tag der Steigerung
  selbst als erstes von drei Trainings zaehlte. Die Erinnerung "oben im
  Wdh-Bereich" bleibt unveraendert sofort. Vorleseprogramme sagen jetzt
  "3 Wochen ohne Steigerung".
- **Gestrichelter statt pulsierender Ring** (Wunsch Gabriel, Variante 2 aus
  den Symbol-Entwuerfen): Die Erinnerung zeigt einen ruhigen gestrichelten
  Ring in der Personenfarbe; nichts bewegt sich mehr. Gestrichelt heisst
  Vorschlag, nach dem Tipp wird daraus der durchgezogene Rahmen von
  "markiert".

## [2.17.0] — 2026-11-18

### Features
- **Die App erinnert ans Steigern** (Wunsch Gabriel): Ist eine Steigerung
  faellig, pulsiert um den Steigern-Knopf neben dem Wert ein Ring in der
  Personenfarbe — nur bei der betroffenen Person. Faellig ist sie, wenn die
  Person beim letzten Mal in allen Saetzen am oberen Ende ihres
  Wdh-Bereichs war (z.B. 12 bei 8-12), oder wenn sie in dieser
  Uebungsgruppe (Uebung samt Alternativen) dreimal nacheinander nicht
  gesteigert hat — dann beim vierten Mal. Steigerung heisst mehr Gewicht
  oder gleiches Gewicht mit mehr Wdh. Es zaehlen nur Trainings, in denen
  in der Gruppe wirklich ein Satz gespeichert wurde. Ein Tipp nimmt die
  Erinnerung an: der Vorschlag steht sofort einen Schritt hoeher. Die App
  erhoeht nie von selbst. Vorleseprogramme nennen den Grund, bei
  reduzierter Bewegung steht der Ring still.
- **Einstellung "Steigern-Erinnerung"** unter "Saetze je Uebung": je
  Person an oder aus, Standard an, gilt auf allen Geraeten.
- **Wdh-Bereich je Person und Uebung:** In der Detailansicht einer Uebung
  steht je Person "Wdh-Bereich 8-12"; ein Tipp oeffnet zwei Raeder zum
  Aendern. Ohne Eintrag gilt 8-12. Nach dem Aendern rechnet die Karte die
  Erinnerung beim Schliessen sofort neu.

### Behoben
- **"Markiert" vergass sich:** Nach einem Neustart sah ein markierter
  Steigern-Knopf wieder blass aus, und ein Tipp hob die Markierung auf,
  statt sie zu setzen. Der Zustand kommt jetzt aus den gespeicherten
  Saetzen.
- **Der Vorschlag sprang erst nach einem Neustart:** Wer vor dem ersten
  Satz von heute markierte, sah den hoeheren Vorschlag erst spaeter. Er
  springt jetzt sofort.
- Der markierte Knopf nutzt kein `color-mix` mehr (alte Android-WebViews).

### Daten
- Keine Schema-Aenderung (Datenbank bleibt Version 4). Einstellung und
  Bereich sind neue, gesyncte Eintraege in der vorhandenen meta-Tabelle;
  aeltere App-Versionen ignorieren sie.
- Startwerte fuer die Wdh-Bereiche aus der Trainingshistorie schreibt
  Claude erst nach Gabriels Freigabe der Analyse-Tabelle in die Cloud.

### Tests
- Neuer Vertrag `scripts/steigerung-test.mjs` im Pruef-Gate, Browser-Test
  bei 360 px (Bericht `docs/tests/v2.17.0-browsertest.md`), Handy-Liste
  `docs/tests/v2.17.0-handy.md`. Die Regressionstests v2.15 und v2.16
  erwarten in den Einstellungen jetzt 2.17.0 statt 2.16.0 (gewollt: neue
  Version).

## [2.16.0] — 2026-11-14

### Features
- **Zyklustag ganz oben im Training** (Wunsch Gabriel): Trainiert die
  Person mit Zyklus-Erfassung mit, steht ueber der ersten Uebung dezent
  "Zyklustag 21 · ändern". Die App rechnet den Tag aus dem letzten Eintrag
  weiter und traegt ihn beim Start gleich ein — nichts tun gilt als
  Bestaetigung. Ein Tipp oeffnet das Rad zum Korrigieren, dazu neu
  "Tag 1 — neuer Zyklus" fuer den Beginn der Periode. Steigt die Person
  mitten im Training ein, bekommt sie ihren Tag genauso. Der Zyklus-Knopf
  in der Werkzeugzeile entfaellt dafuer.
- **Zyklustag in der History:** In der Tabelle der Person eine eigene Zeile
  "Zyklustag" ueber den Uebungen, im Verlauf jeder Uebung unter jedem
  Eintrag und in der Ablesezeile ueber dem Diagramm. Eingetragene Tage
  stehen dunkel, errechnete blass mit "≈" (aeltere Trainings ohne Eintrag).
  Das Tages-Detail zeigt den errechneten Tag ebenfalls, und das Rad zum
  Nachtragen startet dort.

### Behoben
- **Alte Sperrbildschirm-Meldung** (V17): Wurde ein Training nicht beendet,
  blieb seine Meldung stehen, und ihr Schnell-Speichern-Knopf haette beim
  naechsten Training beim alten Datum eingetragen. Die App entfernt sie
  jetzt beim Start, und der Knopf nimmt nur noch Saetze fuer heute an.
  Wichtig: Ohne "Workout beenden" geht nichts verloren — jeder Satz ist ab
  "Speichern" gesichert.

### Geaendert
- Der Punkt an einem Datum in der History-Tabelle markiert nur noch eine
  Notiz; der Zyklustag hat seine eigene Zeile.

### Daten
- Keine Schema-Aenderung. Der Stempel nutzt das bestehende Feld
  `cycleDays` am Trainings-Eintrag. Aeltere App-Versionen zeigen den Wert
  wie einen von Hand eingetragenen.

## [2.15.0] — 2026-11-12

### Features
- **Saetze auslassen** (Wunsch Gabriel: manchmal nur 2 statt 3 Saetze, je
  Uebung verschieden). Wer mehrere Saetze erfasst, hat im Rad neben
  "Speichern" einen Knopf "Satz 3 auslassen". Steht man auf Satz 2, heisst
  er "Satz 2–3 auslassen" — wer einen Satz auslaesst, hoert mit der Uebung
  auf. Danach geht das Rad weiter wie nach dem Speichern, 5 Sekunden lang
  mit "Rückgängig". Auf der Karte ist der Punkt durchgestrichen, der Reiter
  im Rad gestrichelt mit "ausgelassen". Ein Tipp auf den Reiter und "Wieder
  öffnen" macht ihn wieder offen; einfach doch speichern geht auch. Der
  Sperrbildschirm bietet ausgelassene Saetze nicht mehr an und zaehlt sie
  nicht mit ("2/2" statt "2/3").
- **History zeigt ausgelassene Saetze:** In der Tabelle steht unter dem Wert
  klein "2/3 Sätze", im Tages-Detail "Butterfly: Satz 2 und 3 ausgelassen",
  in der Verlaufsliste einer Uebung "· Satz 3 ausgelassen".
- **Auswertung in der History** (Wunsch Gabriel): Umschalter "Tabelle |
  Auswertung". Zeitraum 3/6/12 Monate, Alle oder frei von–bis; Auswahl
  "Alle" (jede Uebung mit mindestens zwei Eintraegen im Zeitraum), je
  Workout des aktiven Plans (Push, Pull, Legs — der Name vor der Klammer,
  Woche A und B zusammen) oder "Eigene" mit Mehrfachauswahl. Oben eine
  Rangliste "Veränderung im Zeitraum" (Gewicht oder geschaetztes 1RM, erster
  gegen letzten Trainingstag), darunter je Uebung ein kleines Diagramm mit
  Gewicht und 1RM auf derselben Zeitachse, antippbar zum Ablesen, mit Sprung
  in den Einzelverlauf. Reine Koerpergewicht-Uebungen zaehlen Wdh. Die
  Einstellungen merkt sich das Handy.

### Daten
- Ausgelassene Saetze liegen als Satznummern am Trainings-Eintrag
  (`ausgelasseneSaetze`), nicht als eigene Saetze. Aeltere App-Versionen
  ignorieren das Feld; dort erscheint der Satz nur als offen. Keine
  Schema-Aenderung, keine Migration.

## [2.14.1] — 2026-10-17

### Verbessert
- **Pro Seite und Gesamt drehen live mit** (Wunsch Gabriel): Waehrend man
  eines der beiden Gewichts-Raeder zieht, dreht das andere gleichzeitig mit,
  nicht erst nach dem Loslassen — Pro Seite eine Position weiter heisst
  Gesamt zwei, Gesamt eine Position heisst Pro Seite eine halbe. Auch beim
  Nachlaufen nach einem schnellen Wisch.

### Daten
- Der falsche Bankdrueck-Wert (40 kg vom 08.04.) ist auf Gabriels Wort aus
  der Cloud geloescht, mit Merker gegen Wiederauftauchen und Sicherung in
  `privat\`.

## [2.14.0] — 2026-10-17

### Features
- **Rueckgaengig nach dem Speichern** (Wunsch Gabriel: Gewicht im falschen
  Namens-Reiter eingetragen und so das der anderen Person ueberschrieben).
  Nach jedem Speichern steht 5 Sekunden lang "Eins: 60 kg × 8 gespeichert ·
  Rückgängig" bereit, im Rad unter "Speichern" bzw. unten ueber der
  Navigation, wenn das Rad schon zu ist. Ein Tipp stellt den Stand davor her,
  auch in der Cloud: ein neuer Satz verschwindet wieder, ein ueberschriebener
  bekommt seinen alten Wert zurueck. Das Rad bleibt, wo es ist — meist steht
  es dann schon bei der Person, fuer die der Wert gedacht war.
- **Pro Seite bei Langhantel und Scheiben-Maschinen:** Das Rad hat dort drei
  Spalten: links "Pro Seite", in der Mitte "Gesamt" wie bisher, rechts Reps.
  Dreht man links oder in der Mitte, dreht das andere Rad mit. Gesamt ist
  die Summe der Scheiben ohne Stange, pro Seite genau die Haelfte; ein
  ungerades Gesamt zeigt die Haelfte exakt (58,75 -> 29,375). Gespeichert
  wird nur das Gesamt. Gilt fuer alle Langhantel-Uebungen und fuer die
  Maschinen mit Haken "Scheiben auf zwei Seiten" im Katalog (gesetzt fuer
  machine: chest press, machine: incline chest press, shoulder press).

### Daten
- **Alte Pro-Seite-Eintraege umgerechnet:** Eine Person hatte an diesen
  Uebungen immer pro Seite eingetragen, die anderen das Gesamt. Ihre alten
  Werte sind in der Cloud verdoppelt (`scripts/gewicht-pro-seite-umrechnen.mjs`,
  Sicherung in `privat\`); jeder umgerechnete Satz traegt den alten Wert in
  `gewichtVorUmrechnung` (Schutz gegen doppeltes Umrechnen, Rueckweg mit
  `--zurueck`). Ein offensichtlich falscher Wert blieb unangetastet.

## [2.13.0] — 2026-10-09

### Features
- **Neue Uebung "Bizeps Machine"** (Wunsch Gabriel): die Scheiben-Maschine
  fuer Bizeps-Curls aus dem Studio, Gruppe Arme, Geraet "Maschine
  (Gewichte)" (Rad in 1,25-kg-Schritten). Eigenes Bild im Stil der anderen
  (Start- und Endhaltung, von ChatGPT nach Gabriels Fotos gezeichnet),
  Muskelgrafik Bizeps, Unterarme mit. Ins Handy kommt sie ueber
  Einstellungen -> "Standard-Uebungen laden", das Bild danach ueber "Bilder
  automatisch zuordnen". Auch von Hand angelegt als "Bizeps Maschine",
  "Biceps Machine" oder "Bicep Curl Machine" findet sie ihr Bild.

## [2.12.0] — 2026-10-07

### Features
- **Anders gelaufen** (Wunsch Gabriel, Idee I7): Im Blatt eines geplanten
  Laufs steht unter "Erledigt" der Knopf "Anders gelaufen ...". Dort traegt
  man ein, was man stattdessen gelaufen ist: Art, optional einen Titel, Tag,
  Kilometer, Minuten, Puls, Anstrengung und Notiz. Daraus wird ein eigener,
  ungeplanter Lauf. Der geplante wird als ausgelassen markiert („Stattdessen:
  ...") oder bleibt auf Wunsch offen, um ihn nachzuholen. Hatte die Uhr den
  Lauf schon dem geplanten zugeordnet, wandern Werte, Uhr-Kennung und
  Rueckmeldung mit — nichts zaehlt doppelt, nichts kommt zweimal von der Uhr.
- **+ Lauf eintragen:** Unter der Wochenansicht laesst sich ein spontaner
  Lauf auch ohne geplanten Lauf eintragen, z.B. am Ruhetag, fuer jede Person.
- **Ungeplante Laeufe bearbeiten:** Selbst eingetragene und von der Uhr
  gekommene ungeplante Laeufe haben "Bearbeiten"; selbst eingetragene lassen
  sich nach Rueckfrage loeschen.
- **Zyklustag beim Laufen:** Fuer die Person mit Zyklus-Erfassung zeigen
  "Erledigt", "Wie war es?" und "Anders gelaufen" den Zyklustag, errechnet aus
  dem letzten Eintrag (Training oder Lauf) plus den Tagen seitdem, mit
  Herkunft. Er laesst sich mit − / + oder per Eingabe korrigieren und wird mit
  der Rueckmeldung gespeichert; er reist im Status-Export und im
  Rueckmeldungs-Text mit zu Claude.
- **Zyklus-Rad im Krafttraining** startet beim errechneten Tag statt bei 1
  und nennt die Herkunft. Eingetragen wird weiter erst mit "Speichern".
- **"optional" statt "freiwillig"** in allen Texten.

### Fixes
- Das Lauf-Blatt warf ein halb ausgefuelltes Formular weg, sobald sich der
  Lauf aenderte (z.B. per Sync vom anderen Handy). Es setzt sich jetzt nur
  noch zurueck, wenn ein anderer Lauf geoeffnet wird.

### Format
- `feedback.cycleDay` (1-45, optional) in `docs/laufplan-format.md`; fehlt,
  wenn nicht gesetzt — aeltere Rueckmeldungen bleiben unveraendert.

## [2.11.0] — 2026-10-05

### Features
- **Trainingstage umsortieren** (Wunsch Gabriel): In der Planung steht ueber
  den Tagen eines Plans der Knopf "Reihenfolge". Er oeffnet ein Fenster mit
  nur den Tagesnamen; dort zieht man eine Zeile mit Finger oder Maus an ihren
  neuen Platz, ohne vorher zu halten. Jedes Loslassen speichert sofort,
  "Fertig" schliesst nur. Die Tageskarten selbst waren zum Ziehen zu lang.
- Dieselbe Reihenfolge zeigt der Startbildschirm unter "Training starten"
  und die Auswahl "Trainingstag waehlen".
- Bei Plaenen mit Woche A und B sortiert das Fenster die gerade gewaehlte
  Woche.

### Fixes
- **Reihenfolge der Tage konnte nach einem Neustart springen** (Befund V16):
  Wurde ein Tag geloescht und danach ein neuer angelegt, bekamen zwei Tage
  denselben Platz, und ihre Reihenfolge hing davon ab, wie die Datenbank sie
  lieferte. Neue Tage kommen jetzt hinter den letzten; bei altem Gleichstand
  steht der aeltere Tag vorn.

## [2.10.0] — 2026-10-04

### Features
- **Uebung wechseln gilt fuer alle zusammen** (Wunsch Gabriel): Ein Wisch
  ueber die Karte oder ein Tipp auf den Wechsel-Knopf wechselt die Uebung fuer
  jede Person im Training, bei zwei wie bei drei. Vorher wechselte ein Wisch
  nur eine Person, die andere blieb unbemerkt auf der alten Uebung, und man
  sah nicht, zu welcher Uebung ihr Gewicht gehoerte. Jede Karte hat jetzt
  EINE Wechsel-Zeile statt einer je Person; allein trainiert steht sie wie
  bisher rechts neben dem Wert.
- **Der Stern merkt den Standard fuer alle:** Er gilt fuer diesen Platz im
  Plan, jedes Training beginnt dort fuer alle mit dieser Uebung. Der Stern
  ist jetzt gold statt in einer Personenfarbe. Alte Sterne einzelner
  Personen gelten weiter, und zwar fuer die ganze Karte.

### Datenschutz
- **Keine Namen mehr im oeffentlichen Code und in der Doku** (Befund V15):
  Die drei Personen heissen dort nur noch user1 bis user3. Die echten Namen
  stehen in der App-Datenbank (Einstellungen -> Benutzer) und kommen per Sync
  auf jedes Handy. Ohne gespeicherten Namen zeigt die App "Person 1" usw.
- Namen, die der Sync spaeter bringt, erscheinen sofort, nicht erst beim
  naechsten Wechsel der Ansicht; ebenso nach einem Backup-Import.

### Hinweise
- Ein Training, das beim Update schon laeuft und bei dem jemand einzeln
  gewechselt hatte, zeigt dessen Uebung weiter farbig in dessen Bereich. Der
  naechste Wechsel bringt alle zusammen.
- Die Git-Historie enthaelt die alten Namen weiterhin.

## [2.9.2] — 2026-10-02

### Fixes
- **Brustpresse und sitzender Beinbeuger noch einmal neu** (Gabriel hat
  2.9.1 am Handy geprueft): Beim Beinbeuger lag das Polster im Startbild vor
  dem Knoechel, jetzt liegen die Knoechel oben auf dem Polster. Bei der
  Brustpresse hielt der Mann im Endbild eine einzelne Stange, waehrend die
  Hebel stillstanden; jetzt Seitenansicht, Griff und Gewichtsscheibe haengen
  an einem Hebel und wandern mit den Haenden nach vorn. Der Ausfallschritt
  aus 2.9.1 bleibt.

### Intern
- Neue Quellbilder `neu-14.webp` (Beinbeuger) und `neu-15.webp`
  (Brustpresse, Querformat mit nur einer Uebung).

## [2.9.1] — 2026-10-02

### Fixes
- **Drei Uebungsbilder neu** (Wunsch Gabriel), damit die Ueberblendung von
  Start zu Ende nicht mehr springt: Die Brustpresse an der Maschine zeigte im
  Endbild eine andere Maschine, der Ausfallschritt drehte sich zur Seite, und
  beim sitzenden Beinbeuger (seated leg curl) lag das untere Polster im
  Endbild vor dem Schienbein statt hinter der Wade. Beim Ausfallschritt
  leuchtet jetzt der vordere Oberschenkel, wie im Manifest vorgesehen.

### Intern
- Neues Reihenbild `scripts/uebungsbilder-quellen/neu-13.webp`, Rahmen in
  `scripts/uebungsbilder-zuschnitt.mjs`; die Prompt-Lehren stehen in
  `docs/uebungsbilder-chatgpt.md`.

## Cloud-Daten — 2026-10-02 (keine neue App-Version)
- **Geraete wie im Studio** (Auftrag Gabriel): lunges auf Langhantel, hip
  thrusts und chest supported row auf Maschine (Gewichte). Die Standardliste
  trug das seit 28.09., die Eintraege in der App noch nicht. Das Rad springt
  bei den dreien jetzt in 1,25-kg-Schritten; Saetze und Notizen bleiben an
  der Uebung. Sicherung davor in `privat\`, Rueckweg
  `node .\scripts\uebungen-korrigieren.mjs --zurueck --gruppe geraete --jetzt`.
- `scripts/uebungen-korrigieren.mjs` kann jetzt auch das Geraet umstellen;
  jede Korrektur gehoert einer Gruppe, der Rueckweg verlangt `--gruppe`.

## [2.9.0] — 2026-10-02

Geschaetztes 1RM im Verlauf (Wunsch Gabriel: das Gewicht allein sagt wenig,
die Wdh gehoeren dazu).

### Features
- **Geschaetztes 1RM als gestrichelte Linie** im Verlauf einer Uebung, auf
  derselben kg-Achse wie das Gewicht (Gabriel 02.10.: eine Skala — eine
  zweite Skala liesse die Linien sich scheinbar kreuzen). Steigt das Gewicht
  und sinken dafuer die Wdh, zeigt die 1RM-Linie, ob man insgesamt staerker
  geworden ist.
- Formel nach Epley: Gewicht x (1 + Wdh/30), bei 1 Wdh das Gewicht selbst.
  Je Tag zaehlt der beste aller Saetze, Aufwaermsaetze nicht. Ab etwa 12 Wdh
  wird die Schaetzung grob.
- Ueber dem Diagramm steht "47,5 kg × 9 · 1RM ≈ 62 kg" fuer den angetippten
  Tag, darunter eine kleine Legende; in der Liste steht das 1RM klein und
  grau vor jedem Eintrag. Angezeigt in ganzen kg.
- Ohne Wdh gibt es fuer den Tag kein 1RM (die Linie laeuft darueber hinweg);
  reine Koerpergewicht-Uebungen zeigen weiter nur die Wdh.

### Intern
- `einRM` und `mitEinRM` in `src/utils/verlauf.js`, `verlaufPunkte` liefert
  je Tag `e1rm`; 16 neue Faelle in `scripts/verlauf-test.mjs`.

## [2.8.1] — 2026-10-01

### Fixes
- **Kein Sprung mehr ins Training des anderen Handys:** Trainierte user1 auf
  dem eigenen Handy, setzte das Handy von user2 beim Start dieses offene
  Training fort — mit user1 als Nutzer, mitten im Workout (gemeldet von Gabriel am 01.10.;
  der Fehler bestand seit beide Handys dieselben Daten teilen). Jedes Handy
  hat jetzt eine eigene Kennung, jedes Training merkt sich, auf welchem
  Handy es gestartet wurde, und nur dieses Handy setzt es fort oder startet
  denselben Tag darin neu. Trainings von vor diesem Update gelten als fremd.
- Das Legs-Training von user1 vom 01.10. trug durch den Fehler user2 als Besetzung;
  in der Cloud wieder auf user1 gestellt (die 15 Saetze waren unberuehrt,
  Sicherung des Datensatzes in `privat\`).

### Intern
- Regel in `src/utils/trainingGeraet.js`, Vertrag
  `scripts/training-geraet-test.mjs` (im Gate). Kennung im auth store
  (`deviceId`, localStorage), als `deviceId` am workoutLog.

## [2.8.0] — 2026-10-01

Gewichtsverlauf je Uebung direkt in der Detailansicht (Wunsch Gabriel).

### Features
- **"Verlauf ansehen"** in der Detailansicht einer Uebung (Tipp aufs
  Vorschaubild im Workout oder im Katalog): ein Liniendiagramm mit einem
  Punkt je Trainingstag (der schwerste Satz des Tages), darunter alle Werte
  als Liste, juengste zuerst — bei mehreren Saetzen mit jedem Satz.
- **Zeitraum** 3 Monate (Standard), 6 Monate, 1 Jahr oder Alle. Liegt im
  Zeitraum nichts, nennt die Ansicht den letzten Eintrag und bietet "Alle
  anzeigen" an.
- **Wessen Verlauf:** Farbkreise wie auf dem Startbildschirm; zuerst der
  Standard-Nutzer, wenn er mittrainiert, sonst der erste, der trainiert.
- Antippen oder Ziehen im Diagramm liest den naechsten Punkt ab (Datum und
  Gewicht x Wdh ueber dem Diagramm); Tipp auf eine Zeile der Liste markiert
  ihren Punkt. Beschriftet sind nur der juengste und der hoechste Punkt.
- Reine Koerpergewicht-Uebungen (ueberall 0 kg) zeigen die Wdh statt einer
  flachen Null-Linie. Aufwaermsaetze zaehlen nicht.

### Intern
- Regeln in `src/utils/verlauf.js` (Zeitraum in Kalendermonaten, Punkt je
  Tag, Achse mit runden Schritten, deutsches Komma, Monatsmarken), Vertrag
  `scripts/verlauf-test.mjs` (40 Faelle, im Pruef-Gate). Diagramm als eigenes
  SVG ohne neue Abhaengigkeit (`UebungsVerlauf.vue`). Der Verlauf ersetzt den
  Inhalt der Detailansicht statt ein zweites Fenster zu oeffnen — zwei
  offene Fenster gingen bei Android-Zurueck gemeinsam zu.

## [2.7.1] — 2026-10-01

### Intern
- **Deploy-Workflow angehoben (V14):** `actions/checkout@v7`,
  `actions/setup-node@v7` mit Node 24 (wie lokal), `upload-pages-artifact@v5`,
  `deploy-pages@v5`. Die alten v4-Bausteine liefen nur noch erzwungen auf
  Node 24; ohne Anheben haette ein spaeterer Deploy brechen koennen. Die App
  selbst ist unveraendert.

## [2.7.0] — 2026-09-30

Wer trainiert, waehlt man jetzt direkt auf dem Startbildschirm; dazu zwei
Korrekturen an Uebungsnamen (Wunsch Gabriel).

### Features
- **Nutzerwahl ohne Dialog:** Unter den Trainingskarten steht nach einem
  duennen Strich je Person ein Farbkreis mit Anfangsbuchstaben. Der
  Standard-Nutzer ist ausgewaehlt (volle Farbe mit Ring), ein Tipp nimmt
  jemanden dazu oder heraus; einer bleibt immer ausgewaehlt. Wer allein
  trainiert, tippt direkt auf den Trainingstag. Der Dialog "Wer trainiert?"
  beim App-Start entfaellt; beim App-Start und nach "Workout beenden"
  springt die Auswahl auf den Standard-Nutzer zurueck. Im laufenden Workout
  aendert man die Besetzung wie bisher ueber die Kreise im Kopf.

### Fixes
- **Seated Leg Curl und Seated Leg Extension waren von Anfang an vertauscht**
  eingetragen: Die beiden Uebungen haben in der Cloud Name und Bild
  getauscht. Alle Saetze (user1 und user2, samt Ausgangswerten), Notizen und
  Geraete-Einstellungen stehen damit bei der Uebung, die wirklich gemacht
  wurde. Im Beinplan steht an Platz 3 jetzt Leg Extension, an Platz 7 Leg
  Curl — so wurde trainiert; umsortieren geht per Finger in der Planung.

### Aenderungen
- "bad girl" heisst jetzt **Hip Abduction (Bad Girl)** (Beine auseinander),
  "good girl" **Hip Adduction (Good Girl)** (Beine zusammen). Bilder und
  Verlauf bleiben; die alten Namen finden weiter ihr Bild (alte Backups).

### Intern
- `scripts/uebungen-korrigieren.mjs`: benennt Uebungen in der Cloud um bzw.
  tauscht Name und Bild zweier Uebungen (Tabelle im Skript, Trockenlauf,
  Bremse bei laufendem Training, Sicherung, ein atomarer Schritt,
  `--zurueck` als Rueckweg). Neue Komponente `StartNutzerwahl.vue`; der
  Startdialog in `App.vue` und `startVorauswahl` im auth store sind weg,
  dafuer `resetActiveUsers`.

## [2.6.0] — 2026-09-28

Neue Uebungsbilder und eine neue Muskelgrafik (Wunsch Gabriel): alles aus
einem Guss, im Stil der bisher besten Bilder.

### Features
- **Alle 36 Uebungsbilder neu:** mit ChatGPT gezeichnet, je Uebung Start-
  und Endhaltung, meist mehr als doppelt so gross wie bisher und scharf
  (die Rueckenuebungen waren vorher verwaschen). Leg curl, Core und
  Butterfly reverse zeigen jetzt ebenfalls farbige Bilder statt
  Strichzeichnungen. Der Rueckenstrecker ("lower back") zeigt das Geraet aus
  dem Studio, gezeichnet nach Gabriels Foto.
- **Neue Muskelgrafik:** eine gezeichnete Figur von vorn und hinten statt
  Rechtecken und Kreisen. Die App faerbt je Uebung den Hauptmuskel kraeftig
  und die Hilfsmuskeln hell ein; in der Detailansicht ist sie groesser.

### Fixes
- **Gewichts-Rad springt nicht mehr auf den kleinsten Wert:** Passte der
  Vorwert nicht ins Raster (etwa 22 kg bei 1,25-kg-Schritten, nachdem eine
  Uebung im Katalog ein anderes Geraet bekommen hat), markierte das Rad
  1,25 kg. Jetzt steht genau der Vorwert als eigene Position im Rad; gleiches
  gilt fuer Wdh und Zyklustag (V15).

### Aenderungen
- Standardliste: Geraete von lunges (Langhantel), hip thrusts (Maschine) und
  chest supported row (Maschine) korrigiert. Das wirkt nur beim Neuanlegen;
  die vorhandenen Uebungen in der App tragen noch das alte Geraet (im Katalog
  umstellbar, seit dem Rad-Fix gefahrlos).
- Aufgeraeumt: die alten Strichzeichnungen, drei unbenutzte Zwischenbilder
  und die sieben alten Sammelbilder sind geloescht (stehen in der
  Git-Historie). Einstellungen -> Info nennt nur noch KI-Bilder; der
  Workout-Guide-Nachweis steht als Historie in `LIZENZ.md`.

### Intern
- `scripts/muskelgrafik-bauen.mjs` baut aus der farbigen KI-Figur
  (`muskelfigur-farbig.webp`) die graue Grundfigur und je Muskel eine Maske
  (`public/muskelgrafik/`). Muskel-Ids und Grobgruppen stehen jetzt in
  `src/data/muskelgrafik.js`; Komponente, Bau-Skript und Tests lesen sie dort.
- Schneide-Skript kennt weissen Hintergrund ohne Beschriftung
  (`hintergrund: 'weiss'`, `schilder: 0`); die Schnitt-Tabelle nutzt nur noch
  die Reihenbilder `neu-01` bis `neu-12`.
- Vertragstests angepasst: 36 KI-Bilder, START + ENDE je Uebung (Plank ein
  Standbild); die MuscleMap-Pruefung prueft Grundfigur und alle 18 Masken.
- Neuer Vertragstest `scripts/radwerte-test.mjs` (im Pruef-Gate), Regel in
  `src/utils/radWerte.js`; `scripts/uebungsbilder-reihen-messen.mjs` misst
  neue Reihenbilder aus, Ablauf in `docs/uebungsbilder-chatgpt.md`.

## [2.5.0] — 2026-09-27

Die Uebungsliste der Planung war doppelt; dazu laesst sich die Reihenfolge
eines Trainingstags jetzt mit dem Finger aendern (Wunsch Gabriel).

### Features
- **Reihenfolge per Finger aendern:** In der Planung lange auf eine Uebung
  druecken, bis es kurz vibriert, dann nach oben oder unten ziehen und
  loslassen. Die Alternativen, gemerkten Standards, Saetze und Notiz wandern
  mit. Die anderen Uebungen machen Platz, am Bildschirmrand scrollt die
  Seite mit. Wer den Finger sofort bewegt, scrollt wie gewohnt; Satz-Feld und
  Knoepfe reagieren wie bisher.

### Fixes
- **Alle Uebungen doppelt in der Planung:** "Standard-Uebungen laden" hatte
  am 27.09. auf einem Handy, das die Cloud noch nicht kannte, alle 36
  Standard-Uebungen ein zweites Mal angelegt. Der Knopf vergleicht jetzt mit
  dem Stand direkt in der Cloud und geht nur noch mit Anmeldung und Internet.
  Die vorhandenen Kopien fuehrt das neue PC-Skript
  `scripts/uebungen-dubletten.mjs` zusammen: jeder Verweis (Plan,
  Alternativen, Standards, Trainings, Saetze, Notizen) zeigt danach auf das
  Original, die Kopien werden mit Merker geloescht. Eine Bremse vergleicht
  vorher und nachher nach Uebungsnamen und schreibt bei jeder Abweichung
  nichts.

### Intern
- Neue Vertragstests `scripts/uebungsdubletten-test.mjs` und
  `scripts/planreihenfolge-test.mjs` (beide im Pruef-Gate), Regeln in
  `src/utils/uebungsDubletten.js` und `src/utils/planReihenfolge.js`.
- `scripts/lib/cloud-rest.mjs`: Anmeldung und Firestore-Zugriff fuer
  PC-Skripte an einer Stelle (bisher nur vom Dubletten-Skript genutzt).

## [2.4.0] — 2026-09-26

Feinschliff nach den ersten Wochen mit den Alternativ-Uebungen (Wuensche
von Gabriel und user1): jeder Satz laesst sich einzeln erfassen, die Karten sind
kompakter, der Wechsel zur Alternative schiebt sichtbar zur Seite.

### Features
- **Jeder Satz einzeln (Einstellung je Person):** Einstellungen -> "Saetze je
  Uebung" 1 bis 5. Bei 1 bleibt alles wie bisher, ab 2 zeigt die Karte je
  Satz einen Punkt und das Rad Reiter "Satz 1/2/3" mit Wert und Haken. Ein
  neuer Satz startet mit den Werten des vorigen Satzes; darueber steht, was
  die Person letztes Mal in diesem Satz geschafft hat. Nach dem Speichern
  kommt erst der Partner dran, dann der naechste eigene Satz. Der
  Sperrbildschirm-Knopf traegt Satz fuer Satz ein ("Latzug S2 ..."), die
  Zeilen zeigen den Stand ("(2/3)"). Die Einstellung gilt auf allen Handys.
- **Kompaktere Tracking-Karten (Variante A aus zwei Skizzen, Wahl Gabriel):**
  kleines Vorschaubild neben dem Titel, Farbkreis mit Anfangsbuchstaben statt
  Name, weniger Rand. Eine Karte ist rund 30 % niedriger, zu zweit
  zwei Bereiche nebeneinander, allein und zu dritt je Person eine Zeile.
- **Wechsel-Knopf nennt die Alternative:** Statt der aktuellen Uebung (die
  schon im Titel steht) zeigt der Knopf, wohin ein Tipp wechselt. Macht
  jemand gerade eine andere Uebung als im Titel, steht ihr Name in seiner
  Farbe dabei.
- **Schiebe-Animation beim Wechsel:** Nach Tipp oder Wisch rutscht die Uebung
  zur Seite weg und die neue kommt von der anderen Seite herein (Wisch nach
  rechts: umgekehrt).
- **Planung: Alternativen sichtbar** eingerueckt mit Pfeil unter der 1. Wahl,
  jede mit eigenem x zum Entfernen; Tipp auf den Namen oeffnet die Auswahl.

### Fixes
- **Suche hinter der Tastatur:** Beim Tippen in "Uebung waehlen" (und allen
  anderen Suchfenstern) verschwanden die Treffer hinter der Tastatur. Die
  Fenster rutschen jetzt ueber die Tastatur, die Treffer stehen direkt unter
  dem Suchfeld.
- "Letztes Mal" und die Empfehlung im Rad zeigen nach einem Neuladen mitten
  im Training wieder die letzte Einheit statt der Saetze von heute.

### Technik
- Neue Regeln als reine Funktionen: `utils/saetze.js` mit Vertragstest
  `scripts/saetze-test.mjs` (im Pruef-Gate), dazu `wechselAnzeige` in
  `utils/uebungsRing.js` mit erweitertem Ring-Test.
- Keine Schema-Aenderung: weitere Saetze sind normale setLogs mit
  `setNumber` 2..n, die Einstellung liegt in `db.meta` (`saetze_<userId>`).
  History und CSV zeigen pro Tag weiterhin den schwersten Satz.

### Hinweise
- Nach dem Update beide Handys neu starten. Eine alte App-Version zeigt
  die Saetze 2 und 3 von user1 nicht an, verliert sie aber nicht.
- Fuer user1 einmal Einstellungen -> "Saetze je Uebung" -> 3 tippen.

## [2.3.0] — 2026-09-24

Nutzer-Anzeige und Notiz-Knopf im Tracking sitzen jetzt stimmig im Layout
(Variante C aus drei Skizzen, Wahl Gabriel). Die in der App nachgetragenen
Uebungen sind jetzt Standard-Uebungen wie alle anderen.

### Features
- **Nachgetragene Uebungen sind Standard:** Butterfly, Butterfly reverse,
  DB Shrugs und Dips stehen mit ihrem Namen aus der App in der Standardliste
  und im Bild-Vertrag. "Standard-Uebungen laden" legt sie auf einem neuen
  Geraet mit an.
- **Butterfly reverse hat ein Bild:** vorerst die Linienzeichnung
  "Reverse Pec Deck" aus Workout Guide (CC BY-SA 4.0), bis ein farbiges
  KI-Bild kommt. Es greift nach "Bilder automatisch zuordnen".
- **Wer trainiert:** Farbkreise mit Anfangsbuchstaben in der Nutzerfarbe
  rechts im Workout-Kopf statt einer einzelnen Namens-Pill unter dem Titel.
  Ein Tipp oeffnet wie bisher "Wer trainiert?". Das Datum steht klein unter
  dem Titel und ist besser lesbar (Kontrast 4,7:1 statt 2,5:1).
- **Werkzeugzeile unter der Liste:** "+ Uebung", "Notiz" und mit user1
  "Zyklus" als gleich hohe Knoepfe in einer Reihe, darunter "Workout
  beenden". Eine gespeicherte Notiz und ein gesetzter Zyklustag toenen ihren
  Knopf leicht ein. "Zyklus" statt "Zyklustag", damit alle drei Knoepfe auf
  360-px-Handys in eine Reihe passen.

### Technik
- Neues Produktprofil `PRODUCT.md` (Nutzer, Anmutung "ruhig und kraftvoll",
  No-Gos, Grundsaetze) als Grundlage fuer kuenftige Design-Arbeit mit dem
  Skill impeccable.
- Neues Skript `scripts/uebungen-cloud.mjs`: liest alle Uebungen der App aus
  der Cloud (nur lesen) und zeigt je Uebung Standardliste, Bild, Plan und
  Anzahl Saetze. So sieht Claude auch Uebungen, die nur in der App angelegt
  wurden.
- Die Standardliste liegt jetzt in `src/data/standardUebungen.js`; App,
  Vertragstest und Cloud-Abgleich lesen dieselbe Liste. Der Test prueft,
  dass jede Standard-Uebung ein Bild findet.

### Hinweise
- Nach dem Update einmal "Bilder automatisch zuordnen" tippen, damit
  Butterfly reverse sein Bild bekommt.

## [2.2.0] — 2026-09-24

Farbige Bilder auch fuer die Arm-Uebungen, neu ein Bild fuer Dips; der
Notiz-Knopf sitzt unter der Uebungsliste.

### Features
- **KI-Bilder fuer die vier Arm-Uebungen** (Konzentrations-Curl, Kabel-Curl,
  Trizepsdruecken am Seil, Trizeps ueber Kopf) aus Gabriels Sammelbild 6
  statt der Linienzeichnungen. Die Bild-Schluessel bleiben gleich, bereits
  zugeordnete Uebungen zeigen das neue Bild ohne weiteren Schritt. Bei den
  beiden Curls zeigt das Vorschaubild die Endhaltung.
- **Neues Bild: Dips** (Sammelbild 7). Es greift, wenn die Uebung in der App
  "Dips", "Dip", "Barrendips", "Dips (Körpergewicht)" oder aehnlich heisst;
  sonst im Katalog unter Bearbeiten das Bild "Dips" waehlen. Die
  Detailansicht blendet zwischen oberer und unterer Position.
- **Notiz- und Zyklustag-Knopf unter der Uebungsliste** (direkt vor
  "Workout beenden") statt ueber der Liste — die Uebungen stehen damit
  direkt unter der Nutzer-Zeile.

### Technik
- Schnitt-Tabelle um die Sammelbilder 6 (Arme) und 7 (Dips) erweitert. Bild 7
  kam rund 1,3-fach vergroessert an; Karomuster und Schilder erkennt das
  Skript nur im Massstab der anderen Bilder, darum liegt es auf 1536 px
  verkleinert in `scripts/uebungsbilder-quellen/`. Beim Trizeps ueber Kopf
  richtet sich die Ueberblendung nach der Person statt nach dem Kabelturm.
- Bildnachweis: nur noch Leg Curl liegend und Core sind Workout-Guide-
  Zeichnungen (CC BY-SA 4.0), die Angabe bleibt.

### Hinweise
- Nach dem Update einmal Einstellungen -> "Bilder automatisch zuordnen"
  tippen, damit die Dips-Uebung ihr Bild bekommt. Trainingsdaten sind nicht
  betroffen.
- Dips: die KI hat das Gestell je Phase unterschiedlich breit gezeichnet,
  beim Ueberblenden verrutscht der hintere Holm etwas. An den Knoecheln hat
  die Karo-Entfernung etwas helle Haut weiss gemacht.

## [2.1.0] — 2026-09-23

Farbige Uebungsbilder statt Linienzeichnungen fuer 28 Uebungen.

### Features
- **KI-generierte Uebungsbilder:** Gabriel hat fuenf Sammelbilder (Brust,
  Ruecken, Schultern, Beine, Abduktion/Adduktion) erzeugen lassen; daraus sind
  je Uebung zwei Bewegungsphasen und ein Vorschaubild geschnitten. Die
  Detailansicht blendet wie bisher zwischen beiden Phasen ueber. Wo die
  mittlere Phase die eigentliche Bewegung zeigt (Beinpresse, Beinbeuger
  sitzend, Ausfallschritte), wird sie statt der Endphase genutzt. "Bad Girl"
  und "Good Girl" kommen aus dem nachgelieferten Bild 5 (Abduktion bzw.
  Adduktion), die falsch gezeichneten Varianten aus Bild 4 bleiben ungenutzt.
- **Eigene Bilder statt geteilter Motive:** Brustpresse und Schraegbank-
  Brustpresse (Maschine) sowie Low Row und Cable Row haben jetzt je ein
  eigenes Bild. Neu im Bild-Manifest: **Butterfly** und **Shrugs** (greifen,
  wenn die Uebung in der App so heisst; nicht im Standard-Katalog).
- Die sechs Uebungen ohne neues Bild (Leg Curl liegend, Konzentrations- und
  Kabel-Curl, beide Trizeps-Uebungen, Core) behalten ihre Linienzeichnung.
- **Bildnachweis** in Einstellungen -> Info und `public/uebungsbilder/LIZENZ.md`
  um die KI-Herkunft ergaenzt; die CC-BY-SA-Angabe bleibt fuer die
  verbliebenen Zeichnungen.

### Technik
- Neues Skript `scripts/uebungsbilder-schneiden.mjs` mit Schnitt-Tabelle
  `scripts/uebungsbilder-zuschnitt.mjs` und den Sammelbildern in
  `scripts/uebungsbilder-quellen/`: entfernt das eingemalte
  "Transparenz"-Karomuster (Muster-Erkennung statt Helligkeit, damit die
  Haut-Schattierung bleibt), uebermalt die Schilder, richtet die zweite Phase
  an der ersten aus und schreibt WebP. `--bogen` erzeugt einen
  Uebersichtsbogen zum Pruefen, `--vermessen` ein Koordinatengitter fuer
  neue Bilder.
- Manifest-Feld `quelle` (`ki` oder `workout-guide`); `uebungsbilder-holen.mjs`
  fasst nur noch Workout-Guide-Eintraege an. Der Matching-Test prueft
  zusaetzlich Quelle, Dateiformat und die Schnitt-Tabelle.

### Hinweise
- **Nach dem Update einmal "Bilder automatisch zuordnen" tippen** (Einstellungen):
  Die frueher geteilten Bild-Schluessel der beiden Brustpressen und Ruder-
  Uebungen gibt es nicht mehr, bis dahin zeigen diese vier Uebungen die
  Muskel-Grafik. Trainingsdaten sind nicht betroffen.
- Bild 2 (Ruecken) ist schon im Original unscharf; dort bleiben die Bilder
  weicher und an den Stangen etwas kruemelig.

## [2.0.0] — 2026-09-22

Aus der Zwei-Personen-App wird eine Drei-Personen-App (user1, user2, user3) mit
Nutzerwahl beim Start. Dazu Uebungsfotos mit Muskel-Grafik, Notizen je Nutzer,
Alternativ-Uebungen mit Schnellwechsel, Workout-Notiz, Zyklustag und ein
Tages-Detail in der History. Umgesetzt als Autopilot-Lauf nach
`docs/plan-fittrack-v2.md` (Pakete P1-P13).

### Features
- **Dritter Nutzer user3** (gruen) mit eigenen Gewichten/Wiederholungen — derselbe
  gemeinsame Plan wie bisher.
- **Startdialog "Wer trainiert?":** Beim App-Start (ausser ein heutiges Workout
  laeuft noch) waehlt man 1 bis 3 aktive Nutzer; die Auswahl ist geraete-lokal
  gespeichert und im Workout ueber eine antippbare Chip-Zeile aenderbar. Karten,
  Rad, Empfehlungen und Sperrbildschirm-Knoepfe zeigen nur aktive Nutzer; das
  Karten-Layout passt sich an (1 volle Breite, 2 nebeneinander, 3 untereinander).
- **Uebungszeichnungen und Muskel-Grafik:** moderne Linienzeichnungen fuer alle
  32 Katalog-Uebungen (30 Motive, im Repo, offline verfuegbar) plus eine
  selbst gezeichnete Koerper-Silhouette (MuscleMap) mit markierten Muskeln.
  Kraeftigeres Vorschaubild auf der Tracking-Karte und im Katalog; in den
  Einstellungen ordnet "Bilder automatisch zuordnen" die Zeichnungen den
  Katalog-Uebungen per Namensabgleich zu. Bildnachweis unter Einstellungen ->
  Info. (Nachtrag 22.09.2026: ersetzt die zunaechst verwendeten, altmodisch
  wirkenden Fotos.)
- **Uebungs-Detailansicht:** Tipp aufs Vorschaubild (Tracking oder Katalog)
  oeffnet eine grosse Zeichnung mit Bewegungs-Eindruck (Start- und Endposition
  blenden alle 1,2 s weich ineinander; vier Uebungen ohne passendes Bildpaar
  als Standbild, bei "Bewegung reduzieren" im System immer Standbild),
  MuscleMap, gemeinsame Uebungs-Notiz und ein eigenes Notizfeld je Nutzer
  (gesynct, workout-unabhaengig).
- **Alternativ-Uebungen:** In der Planung lassen sich je Uebung bis zu 4
  Alternativen hinterlegen. Im Workout wechselt man per Tipp aufs
  Wechsel-Symbol oder horizontalem Wischen auf der Karte durch den Ring
  (Basis + Alternativen, Punktreihe zeigt die Position); das bestehende
  Tausch-Modal bleibt fuer den freien Tausch.
- **Workout-Notiz und Zyklustag:** Im aktiven Workout eine Notiz zum Training
  und (nur fuer user1) das Zyklustag-Rad 1-45; beides haengt am
  Workout-Protokoll und wird gesynct.
- **History mit Tages-Detail:** Datums-Kopfzellen sind antippbar und zeigen
  alle Trainings des Tages (Titel, Teilnehmer, Notiz, Zyklustag); Notiz und
  Zyklustag sind dort nachtraeglich editierbar. Tage mit Notiz oder Zyklustag
  tragen einen kleinen Punkt.
- **Standard-Nutzer als Start-Vorauswahl** (Nachtrag 22.09.2026): Im
  Startdialog ist immer genau der in den Einstellungen gewaehlte
  Standard-Nutzer des Geraets vorausgewaehlt; Mittrainierende werden je
  Training dazugehakt. So startet jedes Handy mit dem eigenen Nutzer. Die
  Chip-Zeile im laufenden Workout zeigt weiterhin nur die aktuelle Besetzung.
- **Uebung "Chin Up"** (Unterhandgriff, staerkerer Bizeps-Anteil) im
  Standard-Katalog und Bild-Manifest (Nachtrag 22.09.2026); in den Katalog
  kommt sie ueber Settings -> "Standard-Uebungen laden". Zusaetzlich matchen
  "Unterer Ruecken"/"Unterer Rücken" jetzt als Namens-Aliasse die
  Rueckenstrecker-Zeichnung ("lower back").
- **Standard-Uebung je Nutzer im Alternativen-Ring** (Nachtrag 22.09.2026):
  Jeder Nutzer hat an einer Uebungsposition seine EIGENE aktive Uebung —
  Der Bereich von user1 kann Latzug zeigen, waehrend user2 Klimmzuege macht.
  Der Wechsler sitzt jetzt als eigene Zeile im Nutzer-Bereich (Tipp aufs
  Symbol oder Wischen auf dem eigenen Bereich wechselt nur diesen Nutzer);
  der Stern daneben merkt die aktive Uebung als persoenlichen Standard im
  Plan (gesynct, gilt auf allen Geraeten) — damit startet der Nutzer kuenftig
  automatisch, erneuter Stern-Tipp entfernt den Standard. Saetze,
  Empfehlungen, Rad-Titel und Sperrbildschirm-Knoepfe folgen je Nutzer
  seiner Uebung; der freie Tausch bleibt eine gemeinsame Karten-Entscheidung
  und setzt individuelle Staende zurueck. Regeln per Vertragstest abgesichert
  (`scripts/uebungsring-test.mjs`, jetzt Teil des Pruef-Gates wie
  matching- und musclemap-Test).

### Entscheidungen (Gabriel, 2026-09-22)
- **user3 startet frisch** — keine Uebernahme seiner Daten aus der Single-App.
- **Bildquelle ist die Sammlung Workout Guide** (Bryl Lim, teils nach
  Everkinetic, Lizenz CC BY-SA 4.0 — Namensnennung Pflicht). Die Zeichnungen
  werden einmal per Skript geholt, eingefaerbt und liegen dann im Repo — zur
  Laufzeit wird nichts von fremden Servern geladen. Die Muskel-Grafik ist
  selbst gebaut. (Zuerst waren es Fotos aus `yuhonas/free-exercise-db`; die
  wirkten altmodisch. Der gewuenschte 3D-Anatomie-Stil von Gymvisual ist
  kostenpflichtig und darf nicht ins oeffentliche Repo, darum die kostenlose
  Sammlung — Entscheidung Gabriel 22.09.2026.)
- **Alternativen-Bedienung: Tippen UND Wischen** (beides, nicht eins von beiden).

### Entfernt
- **Die Single-Variante ist komplett entfernt** (Ordner `single/`, eigener
  Build, Drift-Waechter). ACHTUNG: `/fitness-tracker/single/` ist nach dem
  naechsten Deploy weg — das Backup von user3 vorher exportieren.

### Technik
- Dexie-Schema v4 (additiv, verlustfrei): neue Tabelle `exerciseNotes` fuer
  die Notizen je Nutzer je Uebung; haengt an Sync und JSON-Backup. Alle
  weiteren Felder (`userIds`, `note`, `cycleDays`, `alternativen`,
  `basisExerciseId`, `imageKey`) sind optional — alte Datensaetze und ein
  Handy mit v1.8.1 bleiben gueltig.
- Neue Vertragstests im Done-Gate-Umfeld: `scripts/musclemap-pruefen.mjs`
  (18 Muskel-Ids) und `scripts/uebungsbilder-matching-test.mjs`
  (Namensabgleich aller 31 Katalognamen).

## [1.8.1] — 2026-09-16

Ein Fehler aus dem Training (Gabriel): Nach einem Uebungstausch fehlte die
Wiederholungszahl auf allen Karten, das Gewicht blieb stehen. Nach einem
Neustart der App war sie wieder da.

### Fixes
- **Gewicht und Wiederholungen kommen jetzt aus demselben Satz.** Vorher lagen
  sie in zwei getrennten Speichern, die nacheinander gefuellt wurden: der
  Gewichtsvorschlag nur bei einem Treffer, die Wiederholungen dagegen immer —
  auch mit einem leeren Abfrageergebnis. Blieb die zweite Abfrage leer, zeigte
  die Karte das Gewicht ohne Wdh, bis die App neu startete. `getLastReps` liest
  die Wdh jetzt aus dem Datensatz, aus dem auch der Gewichtsvorschlag stammt;
  ein halbes Paar kann damit nicht mehr entstehen. Welcher Ausloeser die Abfrage
  auf dem Handy leer ausgehen liess, ist NICHT bewiesen — der halbe Zustand war
  im Browser nur waehrend des Ladens sichtbar ("42.5kg" ohne Wdh, gemessen 120 ms
  nach dem Start). Die Aenderung macht ihn unabhaengig vom Ausloeser unmoeglich.
- **Zweiter Eintrag am selben Tag mischt nichts mehr** (Befund V15): Wurde
  dieselbe Uebung fuer denselben Nutzer an einem Tag zweimal gespeichert, kam das
  Gewicht vom neuesten Eintrag, die Wdh aber vom aeltesten. Beide stammen jetzt
  aus demselben Satz. Bei alten Mehrsatz-Daten zeigt die Karte deshalb die Wdh
  des zuletzt eingetragenen Satzes statt der des ersten (oft ein Aufwaermsatz).

### Entscheidungen
- **Eine Datenbank-Abfrage weniger je Uebung und Nutzer.** Der Ladelauf im
  Tracking kommt mit zwei statt drei Abfragen aus; der separate Wdh-Speicher
  (`lastSetsCache`) ist ersatzlos entfallen. Weniger Code, und der Vorwert kann
  nicht mehr auseinanderlaufen.

## [1.8.0] — 2026-09-13

Ein Wunsch aus dem Training (Gabriel): Waehrend des Workouts steht neben dem
letzten Gewicht jetzt auch die Wiederholungszahl.

### Features
- **Wiederholungen neben dem Vorwert:** Ist eine Uebung heute noch nicht
  eingetragen, zeigt die Karte je Nutzer "42.5kg x 10" statt nur "42.5kg" —
  den Gewichtsvorschlag (mit Pfeil, wenn gesteigert) und die Wdh der letzten
  Einheit. Dieselbe Zahl steht in der Empfehlungszeile ueber dem Rad und in
  der Uebungsliste auf dem Sperrbildschirm ("~42.5kg x10").

### Fixes
- **Wdh werden auf schmalen Handys nicht mehr abgeschnitten:** Bei 360 px
  Bildschirmbreite passte schon der gespeicherte Wert "42.5kg x 10" nicht in
  die halbe Karte, das Ende wurde abgeschnitten. Der Wert bricht jetzt vor dem
  "x" in eine zweite Zeile um; auf breiteren Handys bleibt es bei einer Zeile.

### Entscheidungen
- **Eine Quelle fuer die Wdh:** Karte, Empfehlungszeile, Vorbelegung des Rads,
  Quick-Log-Knopf und Sperrbildschirm lesen dieselbe Hilfsfunktion
  (`getLastReps` in der TrackingView). Die Karte zeigt damit immer die Zahl,
  mit der das Rad startet. Am Verhalten der Vorbelegung aendert sich nichts.

## [1.7.1] — 2026-09-09

Nur Werkzeuge, die App selbst ist unveraendert. Beim ersten echten Einsatz von
`lauf-cloud.mjs` sind zwei Dinge aufgefallen:

- **Sauberer Fehlercode statt Laufzeit-Absturz.** Ein hartes `process.exit()`
  nach einem `fetch` bringt unter Windows die Node-Laufzeit zum Meckern und
  liefert Rueckgabewert 127 statt 1 — eine Fehlermeldung, die die eigentliche
  verdeckt. Das Skript wirft jetzt und setzt den Rueckgabewert am Ende.
- **Sicherungen landen dort, wo die Daten liegen.** Mit `--konto` gilt jetzt
  dessen Ordner. Vorher schrieb ein Lauf aus einem Worktree die Sicherung in
  ebendiesen Worktree — und der wird irgendwann geloescht. Eine Sicherung,
  die mit ihm verschwindet, ist keine.
- Die Meldung bei abgelehnter Anmeldung sagt jetzt, dass Firebase absichtlich
  offen laesst, ob E-Mail oder Passwort falsch war, und wo die richtige Adresse
  steht.

## [1.7.0] — 2026-09-07

Zwei Dinge: Laufplaene lassen sich jetzt direkt aus der Cloud lesen und dorthin
schreiben, und jeder geplante Lauf traegt eine Puls- und Tempovorgabe, die aus
der eigenen Laufhistorie abgeleitet ist. Kraft-Training bleibt unveraendert.

### Features
- **Puls- und Tempovorgabe je Lauf** (`targets` im Dateiformat): eine Liste von
  Abschnitten, weil ein Tempolauf mehrere Tempi hat. Sichtbar im Lauf-Blatt als
  eigene Zeilen unter der Vorgabe — Bezeichnung, Pulsspanne, Tempospanne.
  Hoechstens vier Abschnitte je Lauf.
- **Zugang zur Cloud vom PC** (`scripts/lauf-cloud.mjs`): `holen` schreibt den
  Stand als normale Plandatei nach `privat\`, `schreiben` fuehrt eine Plandatei
  mit der Cloud zusammen. Ohne `--jetzt` immer nur ein Trockenlauf; vor jedem
  echten Schreibvorgang eine Sicherung. Anleitung: `docs/laufplan-cloud.md`.
- **Puls-zu-Tempo-Modell** aus der Garmin-Historie
  (`scripts/lib/pace-modell-kern.mjs`, Bericht mit `scripts/pace-modell.mjs`):
  beruecksichtigt Gelaende und Dauer, gewichtet juengere Laeufe staerker,
  sortiert Ausreisser aus und meldet sie namentlich.
- **Vorgaben in einen Plan eintragen** (`scripts/laufplan-vorgaben.mjs`) nach
  Regeln aus einem Profil unter `privat\`. Anleitung: `docs/laufplan-vorgaben.md`.

### Absicherung
- `scripts/pace-modell-test.mjs` (19 Faelle) prueft die Schaetzung gegen
  erfundene Daten mit bekanntem Zusammenhang — laeuft im Done-Gate mit.
- `scripts/laufplan-merge-test.mjs` von 86 auf 112 Faelle (T1 bis T13 fuer die
  neue Vorgabe): leer bleibt `null` statt `[]`, erledigte Laeufe bleiben
  unberuehrt, ein zweiter Import bleibt neutral, rueckwaerts laufende Bereiche
  werden abgelehnt.

### Entscheidungen
- **Die Vorgabe gehoert dem Plan, die Rueckmeldung dem Laeufer.** Bringt eine
  neue Datei keine `targets` mit, ist die alte zurueckgenommen — genau
  umgekehrt zu `feedback`, das nie verloren geht.
- **Ausserhalb der gemessenen Pulsspanne wird die Hochrechnung gedaempft**
  (60 Prozent je Schlag). Eine verlaengerte Gerade ergaebe ein Schwellentempo,
  das niemand laufen kann.
- **Trainingswissen liegt in `privat\`, nicht im Repo.** Pulsbereiche sind
  Gesundheitsdaten, das Repo ist oeffentlich.
- `formatVersion` bleibt 1: alte Plandateien bleiben gueltig.

## [1.6.0] — 2026-09-07

Rueckmeldung nach dem Lauf: Wie anstrengend war es, und was ist aufgefallen?
Beides ist freiwillig und reist mit dem Status-Export zurueck zu Claude, damit
der Plan daran angepasst werden kann. Kraft-Training bleibt unveraendert.

### Features
- **Anstrengung 1 bis 5** je Lauf (1 = sehr locker bis 5 = maximal), als fuenf
  Knoepfe im Lauf-Blatt. Nochmal auf dieselbe Stufe tippen loescht sie wieder.
- **Notiz in eigenen Worten** neben der Stufe, zum Beispiel „letzte 5 km schwer,
  Magen war ok".
- **Zwei Wege dorthin:** beim Abhaken direkt im Formular „Erledigt", und bei
  bereits abgehakten Laeufen ueber den Knopf „Wie war es?" — der Normalfall,
  seit die Uhr den Haken selbst setzt.
- **„Nur Rueckmeldungen kopieren"** unter Laufen -> Plan: kurzer Text der
  letzten acht Wochen mit Plan- und Ist-Werten, Stufe und Notiz. Passt in eine
  Chat-Nachricht, im Gegensatz zum vollstaendigen Jahresplan.

### Regeln (per Test abgesichert)
- Die Rueckmeldung ist Teil des Dateiformats (`feedback: { rpe, note, at }`,
  siehe `docs/laufplan-format.md`) und geht mit dem Status-Export an Claude.
- **Ein Import loescht sie nie.** Bringt eine Plandatei fuer einen noch
  geplanten Lauf keine eigene Rueckmeldung mit, bleibt die vorhandene stehen;
  erledigte Laeufe fasst ein Import ohnehin nicht an.
- **Der Garmin-Abgleich fasst sie nicht an** — er traegt Zahlen nach, das
  Gefuehl kennt nur der Laeufer.
- Sind Stufe und Notiz leer, wird nichts gespeichert. So bleibt die Rueckreise
  Export -> Import ein „keine Aenderung" statt einer Scheinaenderung.
- Die technische Notiz der Uhr (z.B. „Gesamtzeit 12:00 h") und der Grund fuer
  einen ausgelassenen Lauf bleiben getrennt davon in `actual.note`.
- Testumfang: `laufplan-merge-test.mjs` 86 Faelle (vorher 64),
  `runmatch-test.mjs` 48 Faelle (vorher 43).

## [1.5.0] — 2026-09-07

Laufplaner, Paket 2 (Bauplan: `docs/laufplaner-plan.md` Abschnitt 6): Laeufe von
der Garmin-Uhr landen ueber intervals.icu automatisch im Plan. Der Laufplaner
selbst und das Kraft-Training bleiben unveraendert.

### Features
- **Verbindung intervals.icu** unter Laufen -> Plan: Athleten-Id und Schluessel
  eintragen, "Verbinden und testen". Der Zugang liegt nur auf dem Geraet, an dem
  er eingetragen wurde (localStorage) — nicht in der Cloud, nicht im Backup.
  Jeder traegt seinen eigenen Zugang ein; die Ist-Werte wandern anschliessend
  ueber den normalen Sync auf das andere Handy.
- **Automatischer Abgleich** beim Oeffnen des Reiters "Laufen", hoechstens alle
  15 Minuten, dazu der Knopf "Jetzt abgleichen". Abgefragt wird ab dem letzten
  Abgleich minus drei Tage (Garmin liefert manchmal verspaetet), hoechstens
  30 Tage zurueck.
- **Zuordnung ohne Zutun:** Ein Lauf von der Uhr sucht sich den geplanten Lauf
  desselben Tages und traegt Strecke, Zeit und Puls ein. Bei mehreren
  Kandidaten gewinnt der mit der kleinsten Abweichung zum Planwert.
- **Ungeplante Laeufe gehen nicht verloren:** Was zu keinem Plan-Eintrag passt,
  erscheint als eigener Lauf mit dem Namen der Aktivitaet.
- **Abruf-Skript fuer den PC:** `node .\scripts\intervals-abruf.mjs --user user2
  --von 2026-09-01 --bis 2026-09-30` schreibt die Laeufe nach `privat\` und
  druckt eine Tabelle — Grundlage fuer Anpass-Sitzungen mit Claude.

### Regeln (per Test abgesichert)
- Die App **loescht nie etwas und entfernt nie einen Haken.** Ein von Hand
  gesetzter Haken bekommt die Ist-Werte nur nachgetragen, eine von Hand
  geschriebene Notiz bleibt stehen.
- Dieselbe Aktivitaet kommt **nie zweimal** herein (Kennung `athleteId:id`).
- Gehen und Wandern zaehlen nur fuer ein geplantes Geh-Training, Kraft-Eintraege
  sind nie Ziel einer Zuordnung.
- **Runden-Laeufe rechnen mit der Gesamtzeit**, alle anderen mit der Zeit in
  Bewegung; der jeweils andere Wert steht in der Notiz. Beim Backyard 2026 sind
  das 12:00 h gegen 9:24 h — der Unterschied ist zu gross, um ihn zu verlieren.
- 43 Node-Testfaelle sichern diese Regeln ab: `node .\scripts\runmatch-test.mjs`.

### Technik
- Neu: `src/utils/intervalsApi.js` (Abruf und Umrechnung, laeuft in Browser und
  Node) und `src/utils/runMatch.js` (reine Zuordnungsfunktion).
- Feldnamen an einer echten Antwort geprueft (07.09.2026), nicht geraten:
  `distance` in Metern, `moving_time`/`elapsed_time` in Sekunden,
  `start_date_local` ohne Zeitzone, `id` als Text mit i-Praefix.
- Der Zugriff aus dem Browser von `jgc-coding.github.io` wurde vor dem Bau
  gegen die echte Adresse geprueft — kein eigener Server noetig.
- Fehler zweistufig: ein Satz fuer den Menschen ("Schluessel oder Athleten-Id
  stimmen nicht"), darunter die Diagnose-Zeile mit Fehler-ID, dieselbe ID im Log.
- Anleitung fuer die Einrichtung: `docs/garmin-anbindung.md`.

## [1.4.0] — 2026-09-05

Laufplaner, Paket 1 (Bauplan: `docs/laufplaner-plan.md`). Claude erstellt den
Jahresplan, die App zeigt ihn an und fuehrt Buch. Kraft-Training bleibt
unveraendert.

### Features
- **Neuer Reiter "Laufen"** mit drei Unterreitern: **Woche** (sieben Tage, beide
  Nutzer nebeneinander, Wochenziel als Balken), **Jahr** (Zielkarte mit
  Countdown, Phasen und Wochenzielen mit Erfuellungsgrad) und **Plan**
  (Import, Status-Export, Plan loeschen).
- **Jahresplan aus Claude importieren:** JSON-Datei waehlen oder einfuegen. Die
  Datei wird zuerst vollstaendig geprueft, danach zeigt die App eine Vorschau
  ("2 Plaene neu · 17 Laeufe neu"); geschrieben wird erst nach Bestaetigung.
  Bei einem einzigen Fehler wird nichts importiert, die Meldung nennt die
  Stelle in der Datei (`plans[0].sessions[3].date: kein gueltiges Datum`).
- **Stand zurueck an Claude:** Kopieren, Herunterladen oder Teilen — dasselbe
  Format, angereichert um Haken, Ist-Werte und Verschiebungen.
- **Laeufe pflegen:** Antippen oeffnet die Detailansicht mit Erledigt (km,
  Minuten, Puls, Notiz — mit Planwerten vorbelegt), Ausgelassen, Verschieben
  (14 Tages-Chips oder Datumsfeld), Tauschen mit einem anderen Lauf derselben
  Woche und Zurueck auf geplant.
- **Merge statt Ueberschreiben:** Ein erneuter Import behaelt Erledigtes und
  Ausgelassenes, uebernimmt neue Vorgaben fuer noch geplante Laeufe und
  entfernt nur geplante Laeufe in der Zukunft, die Claude gestrichen hat.
  Der eigene Status-Export ergibt beim Re-Import "keine Aenderung".
- **FitTrack Single** bekommt denselben Reiter mit einem Nutzer.

### Technisch
- Dexie-Schema **v3** (additiv): neue Tabellen `runPlans` und `runSessions`.
  Bestehende Daten bleiben unangetastet (Upgrade v2 -> v3 im Browser geprueft).
- Beide Tabellen haengen am Cloud-Sync und am JSON-Backup (Export-Version 3).
- Format-Vertrag: `docs/laufplan-format.md` + `docs/laufplan-beispiel.json`.
- Pruefmodul `src/utils/runPlanSchema.js` und Merge-Logik
  `src/utils/runPlanMerge.js` sind reine Funktionen und werden von App und
  Skripten gemeinsam genutzt: `scripts/laufplan-pruefen.mjs` prueft eine Datei
  vor dem Import, `scripts/laufplan-merge-test.mjs` sichert die Merge-Regeln
  mit 64 Faellen ab.
- Sechster Tab in der Navigation; unter 340 px Breite blenden sich die
  Beschriftungen aus.

## [1.3.0] — 2026-08-28

Drei Wuensche aus dem Training (Gabriel).

### Features
- **Standard-Nutzer in den Einstellungen:** Unter "Benutzer" laesst sich
  festlegen, wer beim Eintragen der Gewichte und beim Oeffnen der History
  vorausgewaehlt ist. Die Einstellung gilt bewusst nur auf dem jeweiligen
  Geraet (localStorage statt Cloud) — sonst wuerden sich beide Handys den
  Wert gegenseitig ueberschreiben.
- **"Workout beenden" in der Benachrichtigung:** Das Training laesst sich vom
  Sperrbildschirm aus abschliessen, auch bei geschlossener App (der Service
  Worker setzt completedAt direkt in der Datenbank, Sync holt es nach). Da
  Android nur zwei Knoepfe zeigt, bleibt Platz 1 dem Quick-Log des
  Standard-Nutzers (hat der alles eingetragen, rueckt der andere nach),
  Platz 2 gehoert fest dem Beenden.
- **Passende Uebungen zuerst beim Hinzufuegen:** Die Liste hinter
  "+ Uebung hinzufuegen" ist wie die Tausch-Liste zweigeteilt — erst die
  Muskelgruppen des laufenden Workouts (Pull-Tag: Ruecken, Arme), darunter
  alle uebrigen.

### Fixes
- **Kein leeres "aktives" Workout mehr:** Wurde das Training ausserhalb der
  Tracking-Ansicht beendet (Notification-Knopf, waehrend die App auf einem
  anderen Tab stand), zeigte die Ansicht danach ein aktives Workout ohne
  Uebungen. Der Speicherstand wird jetzt geleert, wenn in der Datenbank kein
  offenes Training mehr liegt.

## [1.2.0] — 2026-08-16

Gym-UX-Release (Befunde V2-V13 + Ideen I2-I4 der /improve-Runde "Gym-UX").
Zusaetzlich zur Entscheidung dokumentiert: Es bleibt bewusst bei EINEM
getrackten Satz je Uebung (Referenzwert), kein Multi-Set-Tracking.

### Features
- **Quick-Log vom Sperrbildschirm (I3):** Die Workout-Benachrichtigung hat je
  Nutzer einen Knopf "Name OK: Uebung Gewicht x Wdh" — ein Tap traegt den Satz
  mit den vorgeschlagenen Werten ein, ohne die App zu oeffnen (der Service
  Worker schreibt direkt in die lokale Datenbank; Sync holt es nach).
- **Tausch nur heute oder dauerhaft (I2):** Beim Uebungs-Tausch fragt die App,
  ob der Ersatz nur fuer heute gilt oder den Plan dauerhaft aendern soll.
- **Zuletzt benutzt zuerst (I2):** Tausch-, Hinzufuegen- und Individuell-Listen
  sortieren nach zuletzt benutzter Uebung; die Tausch-Liste zeigt zusaetzlich
  die gleiche Muskelgruppe zuerst (V7).
- **App-Shortcuts (I4):** Long-Press aufs App-Icon bietet "Individuelles
  Training" und "History".

### Fixes
- **Tausch/Quick-Add ueberleben Tab-Wechsel und Reload (V2):** Abweichungen vom
  Plan werden am Workout-Protokoll gespeichert statt nur in der Ansicht.
  Vorher verschwand die getauschte Uebung (samt sichtbarem Satz) beim
  Zurueckkommen.
- **Individuelles Training ist reload-fest (V3):** Es liegt jetzt wie
  Plan-Workouts in der Datenbank und wird nach App-Neustart fortgesetzt.
- **0-kg-Vorschlag (V4):** Koerpergewichtsuebungen mit 0 kg bekommen nicht mehr
  faelschlich 20 kg vorgeschlagen.
- **Katalog-Sortierung (V5):** Uebungen sortieren jetzt sprachbewusst; klein-
  geschriebene Namen landen nicht mehr am Listenende.
- **Loesch-Warnung (V6):** Uebung mit Trainingseintraegen loeschen warnt, dass
  die Eintraege aus History und Export verschwinden.
- **History oeffnet bei den neuesten Trainings (V9)** statt ganz links bei den
  aeltesten.
- **Steigern-Merker wirkt (V10):** Der Vorschlag rechnet die Schrittweite
  (1,25 kg Langhantel/Maschine, sonst 1 kg) direkt ein.

### Intern
- v1.1.0 (Sicherheits-Release) in diesen Stand gemergt — Deploy-Reihenfolge
  siehe `weitermachen.md` (Firebase-Schritte VOR dem Merge auf master!).
- Prozess: `.claude/pruefen.txt` (Done-Gate), Prozess-Stufe "Produkt" in
  CLAUDE.md, echtes README statt Vite-Vorlage (V11-V13).
- verbesserungen.md als dauerhaftes Befund-Register eingefuehrt.

## [1.1.0] — 2026-07-07

Sicherheits- und Robustheits-Release (alle Punkte des /improve-Audits ausser Multi-Set).

### Sicherheit
- **Cloud-Zugriff abgesichert:** E-Mail/Passwort-Login (gemeinsames Konto)
  statt anonymer Anmeldung; Firestore-Regeln nur noch fuer das Konto
  (Vorlage in `firestore.rules`, Anleitung in `docs/firebase-absicherung.md`).
  Vorher konnte jeder Besucher der App-URL alle Daten lesen/aendern/loeschen.
- Dependencies: `npm audit fix` (Vite 6.4.3) — 0 bekannte Schwachstellen.

### Sync
- **Tombstones:** Geloeschte Eintraege koennen nicht mehr durch ein Geraet,
  das waehrend der Loeschung offline war, "wiederauferstehen"
  (neue `deletions`-Tabelle, Dexie-Schema v2, additiv/verlustfrei).
- **Sichtbare Push-Fehler:** Fehlgeschlagene Uploads landen in einer
  Warteschlange, werden automatisch nachgeholt (App-Start, wieder online,
  naechster Erfolg) und in den Einstellungen rot angezeigt.

### Features
- **Backup-Import in der App:** Einstellungen → Backup. Export enthaelt jetzt
  auch Benutzernamen (meta) und Loesch-Merker; Import ist merge-only
  (loescht nie) und gleicht danach mit der Cloud ab.
- **Android-Zurueck schliesst Dialoge** statt die App zu verlassen.

### Fixes
- CSV-Export: UTF-8-BOM (Excel-Umlaute) und keine leeren Uebungszeilen mehr.
- History: Uebungen ohne geloggte Werte erzeugen keine leeren Zeilen mehr.
- Notification-Klick fokussiert nur noch echte App-Fenster (strikter
  Scope-Match statt Substring) — wahrscheinliche Ursache fuer
  "App oeffnet im Browser statt als App".
- Viewport erlaubt wieder Zoomen (`user-scalable=no` entfernt).

### Intern
- Drift-Waechter `scripts/check-drift.mjs`: geteilte Dateien zwischen
  `src/` und `single/src/` muessen byte-identisch sein; laeuft vor jedem
  Build/Deploy. Alle Fixes in beide Apps gespiegelt.
- Toter Code entfernt (volumeCalc, ungenutzte useHistory-Funktionen,
  Scaffold-Assets in beiden Apps).
- CHANGELOG.md (dieses Dokument) rueckwirkend angelegt, CLAUDE.md
  aktualisiert, `.gitattributes` gegen Zeilenenden-Drift.
- UI-Feinschliff: weichere Schatten, aktive Nav-Pill, Fokus-Ringe,
  Button-Feedback, Modal-Grabber (bewusst ohne color-mix — kompatibel
  mit aelteren Android-WebViews).

## [1.0.8] — 2026-06-30
- FitTrack Single: unabhaengige Einzelnutzer-Variante unter
  `/fitness-tracker/single/` (eigene IndexedDB, kein Cloud-Sync,
  eigene PWA); Deploy baut beide Apps (`build:all`).
  (Als Feature-Merge ohne Versions-Bump veroeffentlicht.)

## [1.0.7] — 2026-05-30
- Technische Verbesserungen: Firebase lazy geladen (kleineres Bundle),
  Version aus package.json als Single Source of Truth (`__APP_VERSION__`),
  Sync-Status in den Einstellungen.

## [1.0.6] — 2026-05-30
- Empfehlung zeigt letzten statt maximalen Wert.
- Individuelles Training (freie Uebungsauswahl ohne Plan).
- Klick auf die Workout-Benachrichtigung oeffnet/fokussiert die App.

## [1.0.5] — 2026-04-18
- Bugfixes aus Code-Audit.

## [1.0.4] — 2026-04-15
- Uebungsauswahl: Sortierung + Gruppierung, DB/BB-Abkuerzungen.

## [1.0.3] — 2026-04-15
- Firebase-Cloud-Sync zwischen den Geraeten (damals anonyme Anmeldung).

## [1.0.2] — 2026-04-14
- Dezentes Steigern-Icon, Plan loeschen, Title-Case-Namen, Notizen inline.

## [1.0.0] — 2026-04-09
- Erstversion: PWA mit Tracking (WheelPicker, zwei Nutzer), Planung
  (Plaene/Trainingstage, Woche A/B, Deload), History-Spreadsheet,
  Uebungskatalog, CSV/JSON-Export, Seed-Daten, GitHub-Pages-Deploy.
