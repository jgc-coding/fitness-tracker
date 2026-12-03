#!/usr/bin/env node
/*
 * Neue Standard-Uebungen samt Bild direkt in der Cloud anlegen und leere
 * Bild-Felder fuellen — damit niemand mehr in die Einstellungen muss.
 *
 * Aufruf (Windows PowerShell, aus dem Hauptbaum):
 *   node .\scripts\uebungen-anlegen.mjs           (Trockenlauf, schreibt nichts)
 *   node .\scripts\uebungen-anlegen.mjs --jetzt   (Sicherung, dann schreiben)
 * Aus einem Worktree (dort fehlt privat\):
 *   ... --konto "C:\Projekte\Fitness Tracker\privat\firebase-konto.json"
 *
 * WOZU (Gabriel 03.12.2026): Bisher erreichte eine neue Standard-Uebung die
 * Handys erst, wenn jemand nach dem Update Einstellungen -> "Standard-Uebungen
 * laden" und danach "Bilder automatisch zuordnen" tippte. Jetzt legt Claude
 * sie nach dem Release von hier aus in der Cloud an. Die Handys holen sie
 * ueber den normalen Abgleich, sofort und ohne Update. Das Bild selbst steckt
 * in der App und erscheint mit dem naechsten Update; bis dahin zeigt die
 * Karte die Muskelgrafik (ein unbekannter Key ist kein Fehler).
 *
 * REIHENFOLGE: erst ausliefern (version.json zeigt die neue Version), dann
 * dieses Skript. Regeln wie die Knoepfe in den Einstellungen, aus
 * src/utils/standardAbgleich.js (Vertrag scripts/standardabgleich-test.mjs).
 *
 * WAS ES TUT:
 *   - Legt jede Uebung der Standardliste (src/data/standardUebungen.js) an,
 *     deren Name in der Cloud fehlt, mit dem Bild-Key aus dem Manifest.
 *     Verglichen wird mit ALLEN Uebungs-Dokumenten, auch geloeschten, die
 *     noch herumliegen: im Zweifel nichts anlegen.
 *   - Fuellt bei lebenden Uebungen leere oder verwaiste Bild-Keys, wenn der
 *     Name ein Bild findet. Eine gueltige Zuordnung bleibt immer stehen.
 *   - Benennt nie um und loescht nie.
 *
 * SICHERHEIT:
 *   - Ohne --jetzt IMMER ein Trockenlauf.
 *   - Zeigt der Trockenlauf mehr Uebungen zum Anlegen als die neue(n), hat
 *     jemand eine Standard-Uebung geloescht: erst Gabriel fragen, ob sie
 *     zurueckkommen soll.
 *   - Neu angelegt wird nur, was es unter dieser Id noch nicht gibt
 *     (currentDocument exists: false); Bild-Keys nur an bestehenden
 *     Dokumenten und nur in den Feldern imageKey und updatedAt.
 *   - Bremse fuer Bild-Keys an BESTEHENDEN Uebungen: Laeuft heute ein
 *     unfertiges Training, wird nichts geschrieben. Ein Handy ohne Netz
 *     koennte sonst beim naechsten Satz seinen alten Stand der Uebung
 *     (ohne Bild) zurueckschreiben. Neues Anlegen betrifft das nicht.
 *   - Vor dem Schreiben liegt die komplette Uebungsliste als Sicherung in
 *     privat\ (neben der Zugangsdatei). Geschrieben wird in EINEM atomaren
 *     Schritt; danach liest das Skript die Cloud neu und prueft.
 *
 * ZUGANG wie scripts/lauf-cloud.mjs: privat\firebase-konto.json
 *   { "email": "...", "password": "..." } — das Passwort wird nie ausgegeben.
 *
 * Ausgabe bewusst ohne Umlaute und Sonderzeichen (Windows-Konsole).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  Abbruch, abbruch, arg, hatFlagge, heute, lebende, tombstoneMerker,
  anmelden, holeCollection, schreibeAtomar, nachFirestore, docPfad
} from './lib/cloud-rest.mjs'
import { fehlendeStandardUebungen, neueStandardUebung, bildNachtrag } from '../src/utils/standardAbgleich.js'
import { STANDARD_UEBUNGEN } from '../src/data/standardUebungen.js'
import { MUSCLE_GROUPS, EQUIPMENT_TYPES } from '../src/utils/constants.js'

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KONTO = path.resolve(arg('konto', path.join(WURZEL, 'privat', 'firebase-konto.json')))
const MANIFEST = path.join(WURZEL, 'src', 'data', 'uebungskatalog.json')

// Gleiches Format wie generateId in src/db/dexie.js (dort haengt Dexie dran,
// das laeuft unter Node nicht)
const neueId = () => Date.now().toString(36) + Math.random().toString(36).substring(2, 9)

async function holeStand(sitzung) {
  const [uebungen, logs, deletions] = await Promise.all(
    ['exercises', 'workoutLogs', 'deletions'].map(n => holeCollection(sitzung, n))
  )
  const merker = tombstoneMerker(deletions)
  // Die Id ist der Dokumentpfad (dorthin wird geschrieben), nicht das Feld
  const roh = uebungen.map(u => ({ ...u, id: u._docId }))
  return {
    roh,
    uebungen: lebende(roh, 'exercises', merker),
    logs: lebende(logs, 'workoutLogs', merker)
  }
}

// Was zu tun ist: neue Datensaetze und Bild-Nachtraege
function plane(stand, katalog, jetzt) {
  const anlegen = fehlendeStandardUebungen(STANDARD_UEBUNGEN, stand.roh)
    .map(ex => neueStandardUebung(ex, katalog, { id: neueId(), jetzt }))
  const { zuordnen, ohneBild } = bildNachtrag(stand.uebungen, katalog)
  return { anlegen, bilder: zuordnen, ohneBild }
}

function bremse(stand, plan) {
  const gruende = []
  const gruppen = new Set(MUSCLE_GROUPS.map(g => g.id))
  const geraete = new Set(EQUIPMENT_TYPES.map(g => g.id))
  for (const u of plan.anlegen) {
    if (!u.imageKey) gruende.push(`"${u.name}" findet kein Bild im Manifest (Bild-Vertrag pruefen)`)
    if (!gruppen.has(u.muscleGroup)) gruende.push(`"${u.name}": Gruppe "${u.muscleGroup}" steht nicht in MUSCLE_GROUPS`)
    if (!geraete.has(u.equipment)) gruende.push(`"${u.name}": Geraet "${u.equipment}" steht nicht in EQUIPMENT_TYPES`)
  }
  if (plan.bilder.length) {
    const offen = stand.logs.filter(l => l.date === heute() && !l.completedAt)
    if (offen.length) {
      gruende.push(`Heute laeuft ein unfertiges Training (${offen.map(l => l.id).join(', ')}) — ` +
        'Bild-Keys an bestehenden Uebungen erst morgen oder nach "Workout beenden"')
    }
  }
  return gruende
}

function baueWrites(projectId, plan, jetzt) {
  const neu = plan.anlegen.map(u => ({
    update: { name: docPfad(projectId, 'exercises', u.id), fields: nachFirestore(u).mapValue.fields },
    currentDocument: { exists: false }
  }))
  const bilder = plan.bilder.map(b => {
    const felder = { imageKey: b.imageKey, updatedAt: jetzt }
    return {
      update: { name: docPfad(projectId, 'exercises', b.id), fields: nachFirestore(felder).mapValue.fields },
      updateMask: { fieldPaths: Object.keys(felder) },
      currentDocument: { exists: true }
    }
  })
  return [...neu, ...bilder]
}

async function main() {
  const katalog = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))
  const sitzung = await anmelden(WURZEL, KONTO)
  console.log(`\n[uebungen-anlegen] Angemeldet · Projekt ${sitzung.projectId}`)
  const stand = await holeStand(sitzung)
  console.log(`  Gelesen: ${stand.uebungen.length} Uebungen (${stand.roh.length} Dokumente), ` +
    `Standardliste ${STANDARD_UEBUNGEN.length}`)

  const jetzt = new Date().toISOString()
  const plan = plane(stand, katalog, jetzt)
  console.log('')
  for (const u of plan.anlegen) {
    console.log(`  ANLEGEN  "${u.name}"  [${u.muscleGroup}, ${u.equipment}${u.proSeite ? ', pro Seite' : ''}]  Bild ${u.imageKey || 'keins'}  Id ${u.id}`)
  }
  for (const b of plan.bilder) {
    console.log(`  BILD     ${b.id}  "${b.name}"  ${b.vorher || '(leer)'} -> ${b.imageKey}`)
  }
  for (const o of plan.ohneBild) {
    console.log(`  HINWEIS  ${o.id}  "${o.name}" findet kein Bild (bleibt, wie sie ist; siehe uebungen-cloud.mjs)`)
  }

  const gruende = bremse(stand, plan)
  if (gruende.length) {
    console.error('\n  BREMSE — es wird NICHTS geschrieben:')
    for (const g of gruende) console.error(`    - ${g}`)
    abbruch('Erst die Gruende oben klaeren, dann erneut laufen lassen.')
  }
  if (!plan.anlegen.length && !plan.bilder.length) {
    console.log('  Alles schon erledigt. Nichts zu tun.\n')
    return
  }

  const writes = baueWrites(sitzung.projectId, plan, jetzt)
  if (!hatFlagge('jetzt')) {
    console.log(`\n  TROCKENLAUF — es wurde nichts geschrieben (${writes.length} Vorgaenge vorbereitet).`)
    if (plan.anlegen.length) {
      console.log('  Pruefen: Steht oben mehr als die neue Uebung, wurde eine Standard-Uebung')
      console.log('  geloescht. Dann erst Gabriel fragen, ob sie zurueckkommen soll.')
    }
    console.log('  Zum wirklichen Schreiben denselben Befehl mit --jetzt wiederholen.\n')
    return
  }

  const sicherung = path.join(path.dirname(KONTO), `cloud-sicherung-uebungen-${jetzt.replace(/[:.]/g, '-')}.json`)
  fs.writeFileSync(sicherung, JSON.stringify({ geholt: jetzt, exercises: stand.roh }, null, 2) + '\n', 'utf8')
  console.log(`\n  Sicherung der Uebungsliste: ${sicherung}`)

  console.log(`  Schreibe ${writes.length} Vorgaenge in einem Schritt ...`)
  await schreibeAtomar(sitzung, writes)

  // Nachkontrolle: frisch aus der Cloud lesen; nichts darf mehr fehlen, und
  // jede neue Uebung steht unter ihrer Id mit Name und Bild
  const neu = await holeStand(sitzung)
  const kontrolle = plane(neu, katalog, jetzt)
  const abweichungen = [
    ...kontrolle.anlegen.map(u => `"${u.name}" fehlt weiterhin`),
    ...kontrolle.bilder.map(b => `"${b.name}" hat weiterhin kein gueltiges Bild`),
    ...plan.anlegen
      .filter(u => !neu.uebungen.some(x => x.id === u.id && x.name === u.name && x.imageKey === u.imageKey))
      .map(u => `"${u.name}" steht nicht wie geplant unter ${u.id}`)
  ]
  if (abweichungen.length) {
    console.error('\n  NACHKONTROLLE MELDET ABWEICHUNGEN:')
    for (const a of abweichungen) console.error(`    - ${a}`)
    abbruch('Bitte melden. Die Sicherung liegt oben.')
  }
  console.log(`\n  Nachkontrolle bestanden: ${plan.anlegen.length} angelegt, ${plan.bilder.length} Bild(er) nachgetragen.`)
  console.log('  Die Handys uebernehmen es sofort, wenn die App offen ist, sonst beim naechsten Start.')
  console.log('  Das Bild erscheint dort mit dem naechsten Update, bis dahin die Muskelgrafik.\n')
}

// Planung von aussen pruefbar (Probelauf ohne Schreiben); main laeuft nur
// beim direkten Aufruf
export { holeStand, plane, bremse, baueWrites }

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    if (err instanceof Abbruch) {
      console.error(`\n[uebungen-anlegen] ${err.message}`)
      if (err.hinweis) console.error(`  ${err.hinweis}`)
    } else {
      console.error('\n[uebungen-anlegen] Unerwarteter Fehler:', err)
    }
    process.exitCode = 1
  })
}
