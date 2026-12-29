#!/usr/bin/env node
/*
 * Vertragstest fuer den Update-Weg (src/utils/appUpdate.js, v2.20.0).
 *
 * Laeuft in Node ohne Browser und Service Worker.
 * Aufruf (Windows PowerShell):  node .\scripts\appupdate-test.mjs
 * Exit 0 = alles gruen, Exit 1 = mindestens ein Fall ist rot.
 * Ausgabe bewusst ohne Umlaute und Sonderzeichen (Windows-Konsole).
 */
import {
  versionsTeile,
  vergleicheVersion,
  istNeuer,
  sollPruefen,
  suchZeitText,
  updateAnzeige,
  MIN_ABSTAND_MS,
  PRUEF_ABSTAND_MS,
  EINSPIELEN_FRIST_MS
} from '../src/utils/appUpdate.js'
import { readFileSync } from 'node:fs'

let passed = 0
const failures = []
function check(name, condition, detail = '') {
  if (condition) passed++
  else failures.push(`${name}${detail ? ' -> ' + detail : ''}`)
}
function equal(name, actual, expected) {
  const a = JSON.stringify(actual)
  const e = JSON.stringify(expected)
  check(name, a === e, `erwartet ${e}, bekommen ${a}`)
}

// --- U1 Versionen lesen -----------------------------------------------------
equal('U1 normale Version', versionsTeile('2.20.0'), [2, 20, 0])
equal('U1 Leerraum egal', versionsTeile(' 2.20.0\n'), [2, 20, 0])
equal('U1 zwei Teile ungueltig', versionsTeile('2.20'), null)
equal('U1 Vorabversion ungueltig', versionsTeile('2.20.0-beta'), null)
equal('U1 null ungueltig', versionsTeile(null), null)
equal('U1 Zahl ungueltig', versionsTeile(2), null)

// --- U2 Vergleich: Zahlen, nicht Text ("2.20" ist neuer als "2.9") ----------
equal('U2 Minor zweistellig', vergleicheVersion('2.20.0', '2.9.0'), 1)
equal('U2 Patch', vergleicheVersion('2.19.1', '2.19.0'), 1)
equal('U2 Major', vergleicheVersion('3.0.0', '2.99.99'), 1)
equal('U2 aelter', vergleicheVersion('2.18.0', '2.19.0'), -1)
equal('U2 gleich', vergleicheVersion('2.19.0', '2.19.0'), 0)
equal('U2 unbekannt', vergleicheVersion(null, '2.19.0'), null)
check('U2 istNeuer ja', istNeuer('2.20.0', '2.19.0') === true)
check('U2 istNeuer gleich', istNeuer('2.19.0', '2.19.0') === false)
check('U2 istNeuer aelter', istNeuer('2.18.0', '2.19.0') === false)
check('U2 istNeuer unbekannt', istNeuer(null, '2.19.0') === false)
check('U2 istNeuer Unsinn', istNeuer('<html>', '2.19.0') === false)

// --- U3 Wie oft gesucht wird -------------------------------------------------
const T = 1_700_000_000_000
check('U3 erste Suche', sollPruefen(null, T) === true)
check('U3 von Hand immer', sollPruefen(T, T + 1, true) === true)
check('U3 automatisch zu frueh', sollPruefen(T, T + MIN_ABSTAND_MS - 1) === false)
check('U3 automatisch nach Abstand', sollPruefen(T, T + MIN_ABSTAND_MS) === true)
check('U3 Uhr zurueckgestellt', sollPruefen(T, T - 5000) === true)
check('U3 Abstaende sinnvoll', MIN_ABSTAND_MS < PRUEF_ABSTAND_MS && EINSPIELEN_FRIST_MS >= 5000)

// --- U4 Zeit der letzten Suche: lokal, Kalendertag ---------------------------
const heute = new Date(2026, 10, 28, 14, 5).getTime()
equal('U4 heute', suchZeitText(new Date(2026, 10, 28, 7, 3).getTime(), heute), 'heute 07:03')
equal('U4 gestern spaet', suchZeitText(new Date(2026, 10, 27, 23, 59).getTime(), heute), '27.11. 23:59')
equal('U4 kurz nach Mitternacht ist heute', suchZeitText(new Date(2026, 10, 28, 0, 1).getTime(), heute), 'heute 00:01')
equal('U4 nie gesucht', suchZeitText(null, heute), '')
// Zeitumstellung (letzter Oktober-Sonntag): Kalendertag, keine 24-h-Rechnung
const nachUmstellung = new Date(2026, 9, 25, 12, 0).getTime()
equal('U4 Tag der Zeitumstellung', suchZeitText(new Date(2026, 9, 25, 0, 30).getTime(), nachUmstellung), 'heute 00:30')
equal('U4 Vortag der Zeitumstellung', suchZeitText(new Date(2026, 9, 24, 23, 30).getTime(), nachUmstellung), '24.10. 23:30')

// --- U5 Anzeige je Zustand ---------------------------------------------------
const L = '2.20.0'
const a = (o) => updateAnzeige({ lokal: L, ...o })

let z = a({ phase: 'bereit', online: '2.21.0' })
equal('U5 bereit Zustand', z.zustand, 'bereit')
equal('U5 bereit Text mit Nummer', z.text, 'Version 2.21.0 ist bereit.')
equal('U5 bereit Knopf', z.knopf, { text: 'Jetzt aktualisieren', aktion: 'einspielen', primaer: true })
equal('U5 bereit Leiste', z.leiste, { text: 'Version 2.21.0 ist bereit', knopfText: 'Aktualisieren' })

z = a({ phase: 'bereit', online: null })
equal('U5 bereit ohne Nummer', z.text, 'Eine neue Version ist bereit.')
equal('U5 bereit Leiste ohne Nummer', z.leiste.text, 'Neue Version ist bereit')
// Online gleich alt wie lokal (erneuter Deploy derselben Nummer): keine falsche Nummer
equal('U5 bereit gleiche Nummer', a({ phase: 'bereit', online: L }).text, 'Eine neue Version ist bereit.')

z = a({ phase: 'bereit', online: '2.21.0', fehler: { ursache: 'offline', id: 'x1' } })
equal('U5 bereit schlaegt Suchfehler', z.zustand, 'bereit')
equal('U5 bereit ohne Diagnose', z.diagnose, null)

z = a({ phase: 'laedt', online: '2.21.0' })
equal('U5 laedt', [z.zustand, z.text, z.knopf.aktion, z.leiste], ['laedt', 'Version 2.21.0 wird heruntergeladen …', null, null])

z = a({ phase: 'sucht' })
equal('U5 sucht', [z.zustand, z.knopf.aktion, z.leiste], ['sucht', null, null])

z = a({ phase: 'einspielen', online: '2.21.0' })
equal('U5 einspielen', [z.zustand, z.knopf.aktion, z.leiste], ['einspielen', null, { text: 'Wird aktualisiert …', knopfText: null }])

z = a({ phase: 'einspielen-fehler', fehler: { ursache: 'keine Uebernahme nach 10 s', id: 'ab12cd' } })
equal('U5 einspielen-fehler Zustand', z.zustand, 'einspielen-fehler')
equal('U5 einspielen-fehler Knopf', z.knopf.aktion, 'einspielen')
equal('U5 einspielen-fehler Diagnose', z.diagnose, 'Technische Ursache: keine Uebernahme nach 10 s · ID ab12cd')
check('U5 einspielen-fehler Leiste mit Knopf', z.leiste && z.leiste.knopfText === 'Erneut')
check('U5 einspielen-fehler sagt, was zu tun ist', /ganz schlie/.test(z.text))

z = a({ fehler: { ursache: 'offline', id: 'q9' }, gesucht: true })
equal('U5 Suchfehler', [z.zustand, z.knopf.aktion, z.leiste, z.diagnose],
  ['fehler', 'suchen', null, 'Technische Ursache: offline · ID q9'])
check('U5 Suchfehler menschlich', !/Error|TypeError|fetch/i.test(z.text))

z = a({ online: '2.21.0', gesucht: true })
equal('U5 online neuer, noch unterwegs', [z.zustand, z.knopf.aktion, z.leiste], ['unterwegs', 'suchen', null])

equal('U5 aktuell', a({ online: L, gesucht: true }).zustand, 'aktuell')
equal('U5 aktuell Text', a({ online: L, gesucht: true }).text, 'Die App ist aktuell.')
equal('U5 online aelter gilt als aktuell', a({ online: '2.19.0', gesucht: true }).zustand, 'aktuell')
equal('U5 version.json fehlt, Suche fertig', a({ online: null, gesucht: true }).zustand, 'aktuell')
equal('U5 noch nicht gesucht', [a({}).zustand, a({}).text, a({}).knopf.aktion], ['unbekannt', '', 'suchen'])

// Die Leiste gibt es NUR in den drei Zustaenden rund ums Einspielen
const mitLeiste = ['ruhe', 'sucht', 'laedt', 'bereit', 'einspielen', 'einspielen-fehler']
  .filter(p => a({ phase: p, online: '2.21.0', gesucht: true }).leiste)
equal('U5 Leiste nur rund ums Einspielen', mitLeiste, ['bereit', 'einspielen', 'einspielen-fehler'])

// Jeder Zustand hat einen Knopftext (gesperrt oder nicht)
for (const p of ['ruhe', 'sucht', 'laedt', 'bereit', 'einspielen', 'einspielen-fehler']) {
  check(`U5 Knopftext ${p}`, typeof a({ phase: p }).knopf.text === 'string' && a({ phase: p }).knopf.text.length > 0)
}

// --- U6 Build-Einstellungen: Einspielen nur per Tipp ------------------------
// Ohne diese Einstellungen schaltet der Service Worker wieder still um, und
// die alte Seite verliert Teile, die sie noch nachladen will (V-Fund 28.11.).
const config = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
check('U6 registerType prompt', /registerType:\s*'prompt'/.test(config))
check('U6 kein skipWaiting true', !/skipWaiting:\s*true/.test(config))
check('U6 version.json wird gebaut', /fileName:\s*'version\.json'/.test(config))
check('U6 version.json nicht im Precache', !/globPatterns:[^\n]*json/.test(config))
// Der Service Worker darf keine Anfrage an fremde Server selbst beantworten:
// die Dauerverbindung zu Firestore hielt ihn sonst fest, und das Einspielen
// hing, solange die App angemeldet war (v2.23.1). Kommentare zaehlen nicht.
const ohneKommentare = config.replace(/^\s*\/\/.*$/gm, '')
check('U6 keine Laufzeit-Regel im Service Worker', !/runtimeCaching/.test(ohneKommentare))

// --- Ergebnis ---------------------------------------------------------------
if (failures.length) {
  console.log(`appupdate-test: ${failures.length} ROT, ${passed} gruen`)
  for (const f of failures) console.log('  ROT  ' + f)
  process.exitCode = 1
} else {
  console.log(`appupdate-test: alle ${passed} Faelle gruen`)
}
