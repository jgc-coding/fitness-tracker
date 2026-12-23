#!/usr/bin/env node
/*
 * Vertragstest fuer die Sync-Anzeige (src/utils/syncAnzeige.js, v2.22.0).
 *
 * Laeuft in Node ohne Browser und Firebase.
 * Aufruf (Windows PowerShell):  node .\scripts\syncanzeige-test.mjs
 * Exit 0 = alles gruen, Exit 1 = mindestens ein Fall ist rot.
 * Ausgabe bewusst ohne Umlaute und Sonderzeichen (Windows-Konsole).
 */
import { readFileSync } from 'node:fs'
import { syncZustand, zaehleAusstehend, hochladenAnzeige } from '../src/utils/syncAnzeige.js'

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

// --- S1 Zustand -------------------------------------------------------------
const z = (phase, browserOnline, vomServer) => syncZustand({ phase, browserOnline, vomServer })
equal('S1 mit Netz und Serverstand: synced', z('sitzung', true, true), 'synced')
equal('S1 Flugmodus: offline, auch wenn der letzte Stand vom Server war', z('sitzung', false, true), 'offline')
equal('S1 Flugmodus beim Start, Anmeldung noch unklar: offline', z('connecting', false, false), 'offline')
equal('S1 WLAN ohne Internet: verbinde, nie synced', z('sitzung', true, false), 'connecting')
equal('S1 Start mit Netz: verbinde', z('connecting', true, false), 'connecting')
equal('S1 nicht angemeldet bleibt sichtbar, auch offline', z('auth-required', false, false), 'auth-required')
equal('S1 Fehler bleibt sichtbar, auch offline', z('error', false, false), 'error')
equal('S1 nicht gestartet', z('idle', true, false), 'idle')

// --- S2 Zaehlen -------------------------------------------------------------
equal('S2 nichts', zaehleAusstehend({}, []), 0)
equal('S2 fehlende Angaben', zaehleAusstehend(undefined, undefined), 0)
equal('S2 je Sammlung', zaehleAusstehend({ setLogs: ['a', 'b'], workoutLogs: ['w'] }, []), 3)
equal('S2 gleiche Id in zwei Sammlungen zaehlt zweimal', zaehleAusstehend({ setLogs: ['a'], meta: ['a'] }, []), 2)
equal('S2 Firestore und Queue: dieselbe Aenderung einmal',
  zaehleAusstehend({ setLogs: ['a'] }, [{ collection: 'setLogs', recordId: 'a', op: 'set' }]), 1)
equal('S2 zweimal in der Queue: einmal',
  zaehleAusstehend({}, [{ collection: 'setLogs', recordId: 'a', op: 'set' }, { collection: 'setLogs', recordId: 'a', op: 'set' }]), 1)
equal('S2 Loeschung in Queue und als Merker: einmal',
  zaehleAusstehend({ deletions: ['setLogs:a'] }, [{ collection: 'setLogs', recordId: 'a', op: 'delete' }]), 1)

// --- S3 Text ----------------------------------------------------------------
const t = (status, ausstehend, abgleich = 'fertig', fehler = null) => hochladenAnzeige({ status, ausstehend, abgleich, fehler })
equal('S3 fertig', t('synced', 0).text, 'Alles hochgeladen')
equal('S3 fertig ist gut', t('synced', 0).ton, 'gut')
equal('S3 online, eine', t('synced', 1).text, '1 Änderung wird hochgeladen …')
equal('S3 online, mehrere', t('synced', 4).text, '4 Änderungen werden hochgeladen …')
equal('S3 offline, eine', t('offline', 1).text, '1 Änderung wartet')
equal('S3 offline, mehrere', t('offline', 14).text, '14 Änderungen warten')
check('S3 offline mit Wartenden: Hinweis, dass alles auf dem Handy liegt', /gespeichert/.test(t('offline', 2).hinweis))
equal('S3 offline ist kein Fehler', t('offline', 2).ton, 'normal')
equal('S3 offline ohne Wartende', t('offline', 0).text, 'Nichts wartet')
equal('S3 Verbindung im Aufbau', t('connecting', 0).text, 'Wird geprüft …')

// "Alles hochgeladen" darf ausschliesslich in EINEM Fall erscheinen
for (const status of ['idle', 'connecting', 'offline', 'synced', 'error']) {
  for (const n of [0, 3]) {
    for (const abgleich of ['offen', 'laeuft', 'fertig', 'fehler']) {
      for (const fehler of [null, { ursache: 'x', id: '1' }]) {
        const darf = status === 'synced' && n === 0 && abgleich === 'fertig' && !fehler
        const steht = t(status, n, abgleich, fehler).text === 'Alles hochgeladen'
        check(`S4 ${status}/${n}/${abgleich}/${fehler ? 'Fehler' : 'ok'}`, steht === darf)
      }
    }
  }
}

const f = t('synced', 2, 'fehler', { ursache: 'permission-denied', id: 'abc123' })
equal('S5 Fehler: Text', f.text, '2 Änderungen hängen')
equal('S5 Fehler: Ton', f.ton, 'fehler')
equal('S5 Fehler: Diagnose', f.diagnose, 'Technische Ursache: permission-denied · ID abc123')
check('S5 Fehler ohne Zahl bleibt sichtbar', t('synced', 0, 'fehler', { ursache: 'x', id: '1' }).ton === 'fehler')

// --- S6 Einbau: nichts darf im Flugmodus auf die Cloud warten ----------------
// Ein Firestore-Schreibvorgang ohne Netz kehrt erst mit Netz zurueck. Wer
// darauf wartet, haengt (bis v2.21 "Rueckgaengig" und Loeschen im Laufplan).
const dienst = readFileSync(new URL('../src/services/syncService.js', import.meta.url), 'utf8')
const pushDelete = dienst.slice(dienst.indexOf('export async function pushDelete'), dienst.indexOf('async function loescheInCloud'))
check('S6 pushDelete gefunden', pushDelete.length > 100)
check('S6 pushDelete wartet nicht auf die Cloud', !/await\s+(fb\.|Promise\.all)/.test(pushDelete))
check('S6 Listener melden auch reine Zustandswechsel', /includeMetadataChanges:\s*true/.test(dienst))

if (failures.length) {
  console.error(`[Fitness Tracker] [ERROR] syncanzeige-test: ${failures.length} rot, ${passed} gruen`)
  for (const x of failures) console.error('  ROT ' + x)
  process.exitCode = 1
} else {
  console.log(`[Fitness Tracker] [INFO] syncanzeige-test: ${passed} Faelle gruen`)
}
