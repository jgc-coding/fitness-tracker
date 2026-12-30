// Eine Uebung in zwei Varianten aufteilen (reine Funktionen, ohne Cloud).
// Vertrag: scripts/uebungen-aufteilen-test.mjs — zuerst Test, dann Regeln.
//
// Regeln:
// - Die alte Uebung BLEIBT unter ihrer Id und wird zur einen Variante (neuer
//   Name, neues Geraet). So behaelt die Person mit den meisten Saetzen alles,
//   was an der Id haengt: Saetze, Notiz, Wdh-Bereich, Plan-Platz.
// - Die andere Variante ist eine neue Uebung mit fester Id. Dorthin wandern
//   nur die Saetze der genannten Personen, und nur bis zum Stichtag `bis`:
//   danach waehlt jeder selbst per Wisch, ein zweiter Lauf darf das nie
//   zuruecksortieren.
// - Der Plan-Platz bekommt die neue Uebung als Alternative (Wisch auf der
//   Karte) und je Person ihren Stern.
// - Plan und Name werden nur beim ERSTEN Lauf angefasst. Gibt es die neue
//   Uebung schon, gehoeren Name, Stern und Alternativen wieder Gabriel.
// - Nichts wird geraten: Was nicht eindeutig ist, landet in `gruende`, und das
//   aufrufende Skript schreibt dann gar nichts.

import { normalisiereName } from '../../src/utils/uebungsBilder.js'

// Hartes Maximum aus der App (Plan-Eintrag, CLAUDE.md "Alternativen-Ring")
const MAX_ALTERNATIVEN = 4

const satzSchluessel = (s, exerciseId = s.exerciseId) =>
  `${s.workoutLogId}|${exerciseId}|${s.userId}|${s.setNumber}`

// daten = { exercises, trainingDays, workoutLogs, setLogs, exerciseNotes, meta }
// (ohne Datensaetze mit Loesch-Merker). Aendert nichts an der Eingabe.
// Rueckgabe: nur die Felder, die zu schreiben sind.
export function planeAufteilung(daten, aufteilungen, jetzt) {
  const plan = { gruende: [], uebungenNeu: [], uebungenPatch: [], saetzePatch: [], tagePatch: [], logsPatch: [] }
  const tage = new Map()
  const logs = new Map()

  for (const a of aufteilungen) {
    const alt = daten.exercises.find(u => u.id === a.id)
    if (!alt) {
      plan.gruende.push(`Uebung ${a.id} ("${a.vorher.name}") fehlt oder ist geloescht`)
      continue
    }
    const traegt = (stand) => alt.name === stand.name && alt.equipment === stand.equipment
    const neuDa = daten.exercises.some(u => u.id === a.neu.id)
    const ersterLauf = traegt(a.vorher) && !neuDa
    if (!ersterLauf && !neuDa) {
      plan.gruende.push(`Uebung ${a.id} heisst "${alt.name}" [${alt.equipment}], erwartet war "${a.vorher.name}" [${a.vorher.equipment}]`)
      continue
    }

    // Wer steht in keiner der beiden Gruppen? Dann ist die Zuordnung offen
    const bekannt = new Set([...a.bleibt.nutzer, ...a.neu.nutzer])
    const zieht = new Set(a.neu.nutzer)
    const saetzeAlt = daten.setLogs.filter(s => s.exerciseId === a.id)
    for (const userId of new Set(saetzeAlt.map(s => s.userId))) {
      if (!bekannt.has(userId)) plan.gruende.push(`"${a.vorher.name}": Saetze von ${userId} haben keine Variante`)
    }

    // Saetze bis zum Stichtag umhaengen
    const belegt = new Set(daten.setLogs.filter(s => s.exerciseId === a.neu.id).map(s => satzSchluessel(s)))
    const umzug = []
    for (const s of saetzeAlt.filter(x => zieht.has(x.userId))) {
      if (!s.date) {
        plan.gruende.push(`Satz ${s.id} von ${s.userId} hat kein Datum`)
        continue
      }
      if (s.date > a.bis) continue
      if (belegt.has(satzSchluessel(s, a.neu.id))) {
        plan.gruende.push(`Satz ${s.setNumber} von ${s.userId} am ${s.date} gaebe es bei "${a.neu.name}" doppelt`)
        continue
      }
      umzug.push(s)
      plan.saetzePatch.push({ id: s.id, exerciseId: a.neu.id, updatedAt: jetzt })
    }

    // Ausgelassene Saetze stehen am Training, nicht als Satz
    for (const l of daten.workoutLogs) {
      const liste = logs.get(l.id) || l.ausgelasseneSaetze || []
      const trifft = (x) => x.exerciseId === a.id && zieht.has(x.userId)
      if (!l.date || l.date > a.bis || !liste.some(trifft)) continue
      logs.set(l.id, liste.map(x => (trifft(x) ? { ...x, exerciseId: a.neu.id } : { ...x })))
    }

    // Notiz und Wdh-Bereich haengen an Id-Schluesseln und ziehen nicht mit:
    // lieber anhalten, als sie still bei der falschen Variante zu lassen
    if (ersterLauf) {
      for (const n of daten.exerciseNotes) {
        if (n.exerciseId === a.id && zieht.has(n.userId) && n.text) {
          plan.gruende.push(`"${a.vorher.name}": ${n.userId} hat eine Notiz, die mitziehen muesste`)
        }
      }
      for (const userId of zieht) {
        if (daten.meta.some(m => m.key === `wdhBereich_${userId}_${a.id}`)) {
          plan.gruende.push(`"${a.vorher.name}": ${userId} hat einen Wdh-Bereich, der mitziehen muesste`)
        }
      }
    }
    if (!ersterLauf) continue

    // Namen duerfen danach nur einmal vorkommen
    for (const name of [a.bleibt.name, a.neu.name]) {
      const doppelt = daten.exercises.find(u => u.id !== a.id && normalisiereName(u.name) === normalisiereName(name))
      if (doppelt) plan.gruende.push(`"${name}" gibt es schon (${doppelt.id})`)
    }
    plan.uebungenPatch.push({ id: a.id, name: a.bleibt.name, equipment: a.bleibt.equipment, updatedAt: jetzt })
    const zuletzt = umzug.map(s => s.createdAt || '').sort().at(-1)
    plan.uebungenNeu.push({
      id: a.neu.id,
      name: a.neu.name,
      muscleGroup: alt.muscleGroup,
      equipment: a.neu.equipment,
      notes: '',
      imageKey: alt.imageKey ?? null,
      ...(zuletzt ? { lastUsedAt: zuletzt } : {}),
      createdAt: jetzt,
      updatedAt: jetzt
    })

    // Plan-Plaetze: neue Uebung als Alternative, je Person ihr Stern
    for (const tag of daten.trainingDays) {
      const liste = tage.get(tag.id) || tag.exercises || []
      if (liste.some(e => (e.alternativen || []).includes(a.id))) {
        plan.gruende.push(`Trainingstag "${tag.title || tag.id}": "${a.vorher.name}" ist dort selbst eine Alternative`)
      }
      if (!liste.some(e => e.exerciseId === a.id)) continue
      tage.set(tag.id, liste.map(e => {
        if (e.exerciseId !== a.id) return e
        const alternativen = [...(e.alternativen || []), a.neu.id]
        if (alternativen.length > MAX_ALTERNATIVEN) {
          plan.gruende.push(`Trainingstag "${tag.title || tag.id}": mehr als ${MAX_ALTERNATIVEN} Alternativen`)
        }
        const sterne = Object.fromEntries([
          ...a.bleibt.nutzer.map(u => [u, a.id]),
          ...a.neu.nutzer.map(u => [u, a.neu.id])
        ])
        return { ...e, alternativen, bevorzugt: { ...sterne, ...(e.bevorzugt || {}) } }
      }))
    }
  }

  for (const [id, exercises] of tage) plan.tagePatch.push({ id, exercises, updatedAt: jetzt })
  for (const [id, ausgelasseneSaetze] of logs) plan.logsPatch.push({ id, ausgelasseneSaetze, updatedAt: jetzt })
  return plan
}

export const anzahlVorgaenge = (plan) =>
  ['uebungenNeu', 'uebungenPatch', 'saetzePatch', 'tagePatch', 'logsPatch'].reduce((n, k) => n + plan[k].length, 0)

// Stand nach dem Schreiben, rein im Speicher
export function standDanach(daten, plan) {
  const patche = (liste, patches) => liste.map(r => ({ ...r, ...(patches.find(p => p.id === r.id) || {}) }))
  return {
    ...daten,
    exercises: [...patche(daten.exercises, plan.uebungenPatch), ...plan.uebungenNeu],
    setLogs: patche(daten.setLogs, plan.saetzePatch),
    trainingDays: patche(daten.trainingDays, plan.tagePatch),
    workoutLogs: patche(daten.workoutLogs, plan.logsPatch)
  }
}

// Kein Satz darf verloren gehen oder sich im Wert aendern: vergleicht alle
// Saetze ohne die Uebungs-Id. Fuer umgehaengte Saetze ist nur das Paar
// alt -> neu erlaubt. Gibt Abweichungen als Saetze zurueck (leer = gut).
// Saetze, die erst danach entstanden, stoeren nicht.
export function vergleicheSaetze(vorher, nachher, aufteilungen) {
  const paare = new Map(aufteilungen.map(a => [a.id, a.neu.id]))
  const nach = new Map(nachher.map(s => [s.id, s]))
  const kern = (s) => JSON.stringify(Object.keys(s).filter(k => k !== 'exerciseId' && k !== 'updatedAt').sort().map(k => [k, s[k]]))
  const abweichungen = []
  for (const s of vorher) {
    const n = nach.get(s.id)
    if (!n) abweichungen.push(`Satz ${s.id} (${s.userId}, ${s.date}) fehlt danach`)
    else if (kern(n) !== kern(s)) abweichungen.push(`Satz ${s.id} (${s.userId}, ${s.date}) hat andere Werte`)
    else if (n.exerciseId !== s.exerciseId && paare.get(s.exerciseId) !== n.exerciseId) {
      abweichungen.push(`Satz ${s.id} (${s.userId}, ${s.date}) steht bei einer fremden Uebung`)
    }
  }
  return abweichungen
}
