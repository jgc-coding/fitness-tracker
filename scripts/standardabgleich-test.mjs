// Vertragstest fuer den Abgleich der Standard-Uebungen
// (src/utils/standardAbgleich.js). Der Test ist der Vertrag: wer die Regeln
// aendert, erweitert ZUERST diesen Test.
//
// Anlass (Gabriel 03.12.2026): Neue Uebungen sollen ohne den Weg ueber die
// Einstellungen auf alle Handys kommen. Claude legt sie nach dem Release per
// scripts/uebungen-anlegen.mjs direkt in der Cloud an; die beiden Knoepfe in
// den Einstellungen bleiben als Notweg. Beide Wege nutzen dieselben Regeln.
//
// Aufruf:  node ./scripts/standardabgleich-test.mjs

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  fehlendeStandardUebungen,
  neueStandardUebung,
  bildNachtrag
} from '../src/utils/standardAbgleich.js'
import { normalisiereName } from '../src/utils/uebungsBilder.js'
import { STANDARD_UEBUNGEN } from '../src/data/standardUebungen.js'
import { MUSCLE_GROUPS, EQUIPMENT_TYPES } from '../src/utils/constants.js'

const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = JSON.parse(readFileSync(path.join(WURZEL, 'src', 'data', 'uebungskatalog.json'), 'utf8'))

let fehler = 0

function pruefe(beschreibung, bedingung) {
  if (bedingung) {
    console.log(`  OK   ${beschreibung}`)
  } else {
    fehler++
    console.error(`  FEHL ${beschreibung}`)
  }
}

const JETZT = '2026-12-03T10:00:00.000Z'

// Kleines Manifest fuer die Einzelfaelle
const KATALOG = [
  { key: 'bench-press', aliasse: ['bb bench press'] },
  { key: 'chest-press-machine', aliasse: ['machine: chest press'] },
  { key: 'bulgarian-split-squat', aliasse: ['bulgarian split squats db'] }
]

const STANDARD = [
  { name: 'BB Bench press', muscleGroup: 'chest', equipment: 'barbell' },
  { name: 'machine: chest press', muscleGroup: 'chest', equipment: 'machine_weight', proSeite: true },
  { name: 'Bulgarian Split Squats DB', muscleGroup: 'legs', equipment: 'dumbbell' }
]

console.log('\nfehlendeStandardUebungen')
{
  const alle = fehlendeStandardUebungen(STANDARD, [])
  pruefe('leere Cloud: alle fehlen', alle.length === 3)

  const vorhanden = [
    { id: 'a', name: 'BB Bench press' },
    { id: 'b', name: 'machine: chest press' }
  ]
  const fehlt = fehlendeStandardUebungen(STANDARD, vorhanden)
  pruefe('nur die neue Uebung fehlt', fehlt.length === 1 && fehlt[0].name === 'Bulgarian Split Squats DB')

  const alleDa = fehlendeStandardUebungen(STANDARD, [...vorhanden, { id: 'c', name: 'Bulgarian Split Squats DB' }])
  pruefe('alles da: nichts fehlt', alleDa.length === 0)

  // Gleicher Name in anderer Schreibweise zaehlt als vorhanden — lieber
  // nichts anlegen als eine Dublette (27.09.2026: 36 Uebungen doppelt)
  const schreibweisen = fehlendeStandardUebungen(STANDARD, [
    { id: 'a', name: '  bb   BENCH press ' },
    { id: 'b', name: 'Machine Chest Press' },
    { id: 'c', name: '"Bulgarian Split Squats DB"' }
  ])
  pruefe('Gross-/Kleinschreibung, Leerzeichen, Doppelpunkt und Anfuehrungszeichen egal', schreibweisen.length === 0)

  const ohneName = fehlendeStandardUebungen(STANDARD, [{ id: 'x' }, { id: 'y', name: null }, { id: 'z', name: '' }])
  pruefe('Datensaetze ohne Namen verdecken nichts', ohneName.length === 3)

  pruefe('Reihenfolge der Standardliste bleibt', fehlendeStandardUebungen(STANDARD, []).map(e => e.name).join('|') ===
    STANDARD.map(e => e.name).join('|'))
}

console.log('\nneueStandardUebung')
{
  const u = neueStandardUebung(STANDARD[2], KATALOG, { id: 'neu1', jetzt: JETZT })
  pruefe('genau die Felder der App', Object.keys(u).sort().join(',') ===
    'createdAt,equipment,id,imageKey,muscleGroup,name,notes,updatedAt')
  pruefe('Name, Gruppe und Geraet aus der Liste', u.name === 'Bulgarian Split Squats DB' && u.muscleGroup === 'legs' && u.equipment === 'dumbbell')
  pruefe('Bild kommt gleich mit (Key aus dem Manifest)', u.imageKey === 'bulgarian-split-squat')
  pruefe('createdAt und updatedAt = jetzt', u.createdAt === JETZT && u.updatedAt === JETZT)
  pruefe('notes leer, nie undefined', u.notes === '')

  const p = neueStandardUebung(STANDARD[1], KATALOG, { id: 'neu2', jetzt: JETZT })
  pruefe('proSeite nur, wenn die Liste es nennt', p.proSeite === true && !('proSeite' in u))

  const ohneBild = neueStandardUebung({ name: 'Gibt es nicht', muscleGroup: 'core', equipment: 'other' }, KATALOG, { id: 'n3', jetzt: JETZT })
  pruefe('ohne Bild: imageKey null, nie undefined (Firestore lehnt undefined ab)', ohneBild.imageKey === null)
  pruefe('kein Feld undefined', Object.values(ohneBild).every(v => v !== undefined))

  let warf = false
  try { neueStandardUebung(STANDARD[0], KATALOG, { jetzt: JETZT }) } catch { warf = true }
  pruefe('ohne Id wirft (nie still eine Uebung ohne Kennung)', warf)
  warf = false
  try { neueStandardUebung(STANDARD[0], KATALOG, { id: 'x' }) } catch { warf = true }
  pruefe('ohne Zeitpunkt wirft', warf)
}

console.log('\nbildNachtrag')
{
  const uebungen = [
    { id: 'gueltig', name: 'BB Bench press', imageKey: 'bench-press' },
    // gueltige, aber "falsche" Zuordnung bleibt: Gabriel hat sie so gewaehlt
    { id: 'gewaehlt', name: 'machine: chest press', imageKey: 'bench-press' },
    { id: 'leer', name: 'Bulgarian Split Squats DB', imageKey: null },
    { id: 'fehlt', name: 'BB Bench press' },
    { id: 'verwaist', name: 'machine: chest press', imageKey: 'alter-foto-key' },
    { id: 'verwaistOhneTreffer', name: 'Eigene Uebung', imageKey: 'alter-foto-key' },
    { id: 'leerOhneTreffer', name: 'Noch eine eigene', imageKey: '' }
  ]
  const { zuordnen, ohneBild } = bildNachtrag(uebungen, KATALOG)
  const ids = zuordnen.map(z => z.id).sort().join(',')
  pruefe('nur leere und verwaiste Keys mit Treffer werden zugeordnet', ids === 'fehlt,leer,verwaist')
  pruefe('gueltige Zuordnung bleibt, auch wenn der Name anders passen wuerde', !zuordnen.some(z => z.id === 'gueltig' || z.id === 'gewaehlt'))
  const v = zuordnen.find(z => z.id === 'verwaist')
  pruefe('verwaister Key: vorher und nachher stehen dabei', v?.vorher === 'alter-foto-key' && v?.imageKey === 'chest-press-machine')
  pruefe('fehlendes Feld zaehlt als vorher null', zuordnen.find(z => z.id === 'fehlt')?.vorher === null)
  pruefe('ohne Treffer: gemeldet, nie geloescht', ohneBild.map(o => o.id).sort().join(',') === 'leerOhneTreffer,verwaistOhneTreffer' &&
    !zuordnen.some(z => z.imageKey == null))
  const zweiterLauf = bildNachtrag(uebungen.map(u => {
    const z = zuordnen.find(x => x.id === u.id)
    return z ? { ...u, imageKey: z.imageKey } : u
  }), KATALOG)
  pruefe('zweiter Lauf aendert nichts mehr', zweiterLauf.zuordnen.length === 0)
}

console.log('\nganze Standardliste gegen das echte Manifest')
{
  const gruppen = new Set(MUSCLE_GROUPS.map(g => g.id))
  const geraete = new Set(EQUIPMENT_TYPES.map(g => g.id))
  const namen = new Set()
  let ungueltig = []
  let ohneBild = []
  let doppelt = []
  for (const ex of STANDARD_UEBUNGEN) {
    const u = neueStandardUebung(ex, MANIFEST, { id: 'probe', jetzt: JETZT })
    if (!gruppen.has(u.muscleGroup) || !geraete.has(u.equipment)) ungueltig.push(ex.name)
    if (!u.imageKey) ohneBild.push(ex.name)
    const n = normalisiereName(ex.name)
    if (namen.has(n)) doppelt.push(ex.name)
    namen.add(n)
  }
  pruefe(`jede der ${STANDARD_UEBUNGEN.length} Uebungen hat Gruppe und Geraet aus constants.js` +
    (ungueltig.length ? ` (falsch: ${ungueltig.join(', ')})` : ''), ungueltig.length === 0)
  pruefe('jede Standard-Uebung bekommt beim Anlegen gleich ihr Bild' +
    (ohneBild.length ? ` (ohne: ${ohneBild.join(', ')})` : ''), ohneBild.length === 0)
  pruefe('kein Name doppelt' + (doppelt.length ? ` (${doppelt.join(', ')})` : ''), doppelt.length === 0)
  pruefe('frischer Bestand: alle fehlen, danach keine', fehlendeStandardUebungen(STANDARD_UEBUNGEN, []).length === STANDARD_UEBUNGEN.length &&
    fehlendeStandardUebungen(STANDARD_UEBUNGEN, STANDARD_UEBUNGEN).length === 0)
}

if (fehler) {
  console.error(`\n${fehler} Pruefung(en) fehlgeschlagen.\n`)
  process.exitCode = 1
} else {
  console.log('\nAlle Pruefungen bestanden.\n')
}
