#!/usr/bin/env node
/*
 * Eine Uebung in der Cloud in zwei Varianten aufteilen und die History je
 * Person der richtigen Variante zuordnen.
 *
 * Aufruf (Windows PowerShell, aus dem Hauptbaum):
 *   node .\scripts\uebungen-aufteilen.mjs            (Trockenlauf, schreibt nichts)
 *   node .\scripts\uebungen-aufteilen.mjs --jetzt    (Sicherung, dann schreiben)
 *   node .\scripts\uebungen-aufteilen.mjs --warten   (wartet, bis kein Training
 *                                                     von heute mehr offen ist,
 *                                                     schreibt NICHTS)
 * Aus einem Worktree (dort fehlt privat\):
 *   ... --konto "C:\Projekte\Fitness Tracker\privat\firebase-konto.json"
 *
 * WOZU (Gabriel 30.12.2026): Hip Abduction und seated leg extension gibt es im
 * Studio als Kabelzug- und als Scheiben-Geraet ("Gewichte"). Alle Saetze lagen
 * bisher unter EINER Uebung, obwohl user1 immer am Kabelzug und user2 immer am
 * Geraet mit Gewichten trainiert (user3: ein Satz, ebenfalls Gewichte). Die
 * Kilo beider Geraete lassen sich nicht vergleichen.
 *
 * Regeln: scripts/lib/uebungen-aufteilen-kern.mjs, Vertrag:
 * scripts/uebungen-aufteilen-test.mjs. Die Tabelle steht unten (AUFTEILUNGEN).
 *
 * SICHERHEIT:
 *   - Ohne --jetzt IMMER ein Trockenlauf.
 *   - Bremse: Laeuft heute ein unfertiges Training, wird nichts geschrieben —
 *     ein Handy ohne Netz koennte sonst alte Namen oder Saetze zurueckschreiben.
 *     Dazu alles, was die Regeln als unklar melden.
 *   - Vor dem Schreiben liegt der komplette Stand der betroffenen Collections
 *     als Sicherung in privat\ (neben der Zugangsdatei).
 *   - EIN atomarer Schritt, nur die genannten Felder; danach liest das Skript
 *     die Cloud neu und vergleicht jeden Satz mit dem Stand davor.
 *   - Ein zweiter Lauf aendert nichts (feste Ids, Stichtag `bis`).
 *
 * Ausgabe bewusst ohne Umlaute und Sonderzeichen (Windows-Konsole).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  Abbruch, abbruch, arg, hatFlagge, heute, lebende, tombstoneMerker,
  anmelden, holeCollection, schreibeAtomar, nachFirestore, docPfad
} from './lib/cloud-rest.mjs'
import { planeAufteilung, anzahlVorgaenge, vergleicheSaetze } from './lib/uebungen-aufteilen-kern.mjs'
import { STANDARD_UEBUNGEN } from '../src/data/standardUebungen.js'
import { findeImageKey } from '../src/utils/uebungsBilder.js'

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KONTO = path.resolve(arg('konto', path.join(WURZEL, 'privat', 'firebase-konto.json')))
const MANIFEST = path.join(WURZEL, 'src', 'data', 'uebungskatalog.json')

const COLLECTIONS = ['exercises', 'trainingDays', 'workoutLogs', 'setLogs', 'exerciseNotes', 'meta']
const WARTE_MS = 3 * 60 * 1000

// Die alten Ids stehen in der Cloud (gelesen am 30.12.2026)
export const AUFTEILUNGEN = [
  {
    id: 'mnugrxizbfppul9',
    vorher: { name: 'Hip Abduction (Bad Girl)', equipment: 'machine_weight' },
    bleibt: { name: 'Kabelzug: Hip Abduction (Bad Girl)', equipment: 'machine_cable', nutzer: ['user1'] },
    neu: { id: 'mya9hipabdgewicht', name: 'Gewichte: Hip Abduction (Bad Girl)', equipment: 'machine_weight', nutzer: ['user2', 'user3'] },
    bis: '2026-12-30'
  },
  {
    id: 'mnugrxj59z8fsjp',
    vorher: { name: 'seated leg extension', equipment: 'machine_weight' },
    bleibt: { name: 'Kabelzug: seated leg extension', equipment: 'machine_cable', nutzer: ['user1'] },
    neu: { id: 'mya9legextgewicht', name: 'Gewichte: seated leg extension', equipment: 'machine_weight', nutzer: ['user2', 'user3'] },
    bis: '2026-12-30'
  }
]

async function holeStand(sitzung) {
  const [deletions, ...listen] = await Promise.all(['deletions', ...COLLECTIONS].map(n => holeCollection(sitzung, n)))
  const merker = tombstoneMerker(deletions)
  const roh = Object.fromEntries(COLLECTIONS.map((n, i) => [n, listen[i]]))
  const lebend = Object.fromEntries(COLLECTIONS.map(n => [n, lebende(roh[n], n, merker, r => r.id ?? r.key)]))
  return { roh, lebend }
}

const offeneHeute = (logs) => logs.filter(l => l.date === heute() && !l.completedAt)

// Namen, Geraet und Bild muessen zur ausgelieferten Standardliste passen —
// sonst legte "Standard-Uebungen laden" sie ein zweites Mal an
function pruefeStandardliste(katalog, uebungen) {
  const gruende = []
  for (const a of AUFTEILUNGEN) {
    const imageKey = uebungen.find(u => u.id === a.id)?.imageKey
    for (const v of [a.bleibt, a.neu]) {
      const s = STANDARD_UEBUNGEN.find(x => x.name === v.name)
      if (!s || s.equipment !== v.equipment) gruende.push(`"${v.name}" steht nicht (oder mit anderem Geraet) in der Standardliste`)
      if (findeImageKey(katalog, v.name) !== imageKey) gruende.push(`"${v.name}" findet im Manifest nicht das Bild ${imageKey}`)
    }
  }
  return gruende
}

function zeige(plan, stand) {
  for (const p of plan.uebungenPatch) {
    const alt = stand.exercises.find(u => u.id === p.id)
    console.log(`  UMBENENNEN  ${p.id}  "${alt.name}" [${alt.equipment}] -> "${p.name}" [${p.equipment}]`)
  }
  for (const u of plan.uebungenNeu) console.log(`  ANLEGEN     ${u.id}  "${u.name}" [${u.equipment}]  Bild ${u.imageKey}`)
  for (const p of plan.saetzePatch) {
    const s = stand.setLogs.find(x => x.id === p.id)
    console.log(`  SATZ        ${s.date}  ${s.userId}  ${s.weight} kg x ${s.reps}  -> ${p.exerciseId}`)
  }
  for (const p of plan.logsPatch) console.log(`  AUSGELASSEN Training ${p.id}`)
  for (const p of plan.tagePatch) {
    const t = stand.trainingDays.find(x => x.id === p.id)
    console.log(`  PLAN        "${t.title || t.id}"`)
    p.exercises.forEach((e, i) => {
      if (JSON.stringify(e) !== JSON.stringify(t.exercises[i])) {
        console.log(`                Platz ${i + 1}: Alternativen ${JSON.stringify(e.alternativen)}, Standard ${JSON.stringify(e.bevorzugt)}`)
      }
    })
  }
  console.log('\n  Saetze je Person, die bei der alten Uebung bleiben:')
  const zieht = new Set(plan.saetzePatch.map(p => p.id))
  for (const a of AUFTEILUNGEN) {
    const zahl = {}
    for (const s of stand.setLogs) if (s.exerciseId === a.id && !zieht.has(s.id)) zahl[s.userId] = (zahl[s.userId] || 0) + 1
    console.log(`    "${a.bleibt.name}": ${Object.entries(zahl).map(([u, n]) => `${u} ${n}`).join(', ') || 'keine'}`)
  }
}

function baueWrites(projectId, plan) {
  const patch = (collection, liste) => liste.map(({ id, ...felder }) => ({
    update: { name: docPfad(projectId, collection, id), fields: nachFirestore(felder).mapValue.fields },
    updateMask: { fieldPaths: Object.keys(felder) },
    currentDocument: { exists: true }
  }))
  return [
    ...plan.uebungenNeu.map(u => ({
      update: { name: docPfad(projectId, 'exercises', u.id), fields: nachFirestore(u).mapValue.fields },
      currentDocument: { exists: false }
    })),
    ...patch('exercises', plan.uebungenPatch),
    ...patch('setLogs', plan.saetzePatch),
    ...patch('workoutLogs', plan.logsPatch),
    ...patch('trainingDays', plan.tagePatch)
  ]
}

// Neu anmelden je Runde: das Token gilt nur eine Stunde. Ein Netzfehler
// beendet das Warten nicht, er wird gemeldet.
async function warte() {
  for (;;) {
    try {
      const sitzung = await anmelden(WURZEL, KONTO)
      const offen = offeneHeute(await holeCollection(sitzung, 'workoutLogs'))
      if (!offen.length) {
        console.log(`[uebungen-aufteilen] ${new Date().toLocaleString('de-DE')}: kein offenes Training von heute mehr.`)
        return
      }
    } catch (err) {
      console.warn(`[uebungen-aufteilen] ${new Date().toLocaleString('de-DE')}: ${err.message}`)
    }
    await new Promise(r => setTimeout(r, WARTE_MS))
  }
}

async function main() {
  if (hatFlagge('warten')) return warte()

  const katalog = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))
  const sitzung = await anmelden(WURZEL, KONTO)
  console.log(`\n[uebungen-aufteilen] Angemeldet · Projekt ${sitzung.projectId}`)
  const { roh, lebend } = await holeStand(sitzung)
  console.log(`  Gelesen: ${COLLECTIONS.map(n => `${n} ${lebend[n].length}`).join(', ')}\n`)

  const jetzt = new Date().toISOString()
  const plan = planeAufteilung(lebend, AUFTEILUNGEN, jetzt)
  zeige(plan, lebend)

  const gruende = [...plan.gruende, ...pruefeStandardliste(katalog, lebend.exercises)]
  const offen = offeneHeute(lebend.workoutLogs)
  if (offen.length) gruende.push(`Heute laeuft ein unfertiges Training (${offen.map(l => l.id).join(', ')}) — erst beenden`)
  if (gruende.length) {
    console.error('\n  BREMSE — es wird NICHTS geschrieben:')
    for (const g of gruende) console.error(`    - ${g}`)
    abbruch('Erst die Gruende oben klaeren, dann erneut laufen lassen.')
  }
  if (!anzahlVorgaenge(plan)) {
    console.log('\n  Alles schon erledigt. Nichts zu tun.\n')
    return
  }

  const writes = baueWrites(sitzung.projectId, plan)
  if (!hatFlagge('jetzt')) {
    console.log(`\n  TROCKENLAUF — es wurde nichts geschrieben (${writes.length} Vorgaenge vorbereitet).`)
    console.log('  Zum wirklichen Schreiben denselben Befehl mit --jetzt wiederholen.\n')
    return
  }

  const sicherung = path.join(path.dirname(KONTO), `cloud-sicherung-aufteilen-${jetzt.replace(/[:.]/g, '-')}.json`)
  fs.writeFileSync(sicherung, JSON.stringify({ geholt: jetzt, ...roh }, null, 2) + '\n', 'utf8')
  console.log(`\n  Sicherung: ${sicherung}`)
  console.log(`  Schreibe ${writes.length} Vorgaenge in einem Schritt ...`)
  await schreibeAtomar(sitzung, writes)

  // Nachkontrolle: frisch lesen, nichts mehr zu tun, kein Satz verloren
  const { lebend: neu } = await holeStand(sitzung)
  const rest = planeAufteilung(neu, AUFTEILUNGEN, jetzt)
  const abweichungen = [...rest.gruende, ...vergleicheSaetze(lebend.setLogs, neu.setLogs, AUFTEILUNGEN)]
  if (anzahlVorgaenge(rest)) abweichungen.push(`${anzahlVorgaenge(rest)} Vorgaenge stehen noch aus`)
  for (const p of [...plan.uebungenPatch, ...plan.uebungenNeu]) {
    const u = neu.exercises.find(x => x.id === p.id)
    if (u?.name !== p.name || u?.equipment !== p.equipment) abweichungen.push(`"${p.name}" steht nicht wie geplant unter ${p.id}`)
  }
  for (const p of plan.tagePatch) {
    const t = neu.trainingDays.find(x => x.id === p.id)
    for (const a of AUFTEILUNGEN) {
      if (!t?.exercises.some(e => e.exerciseId === a.id && e.alternativen?.includes(a.neu.id))) {
        abweichungen.push(`Trainingstag ${p.id}: "${a.neu.name}" fehlt als Alternative`)
      }
    }
  }
  if (abweichungen.length) {
    console.error('\n  NACHKONTROLLE MELDET ABWEICHUNGEN:')
    for (const x of abweichungen) console.error(`    - ${x}`)
    abbruch('Bitte melden. Die Sicherung liegt oben.')
  }
  console.log(`\n  Nachkontrolle bestanden: ${plan.saetzePatch.length} Saetze umgehaengt, alle ${lebend.setLogs.length} Saetze`)
  console.log('  mit unveraenderten Werten da, beide Varianten stehen im Plan.')
  console.log('  Die Handys uebernehmen es sofort, wenn die App offen ist, sonst beim naechsten Start.\n')
}

main().catch((err) => {
  if (err instanceof Abbruch) {
    console.error(`\n[uebungen-aufteilen] ${err.message}`)
    if (err.hinweis) console.error(`  ${err.hinweis}`)
  } else {
    console.error('\n[uebungen-aufteilen] Unerwarteter Fehler:', err)
  }
  process.exitCode = 1
})
