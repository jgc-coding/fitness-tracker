// Vertragstest fuer das Aufteilen einer Uebung in zwei Varianten
// (scripts/lib/uebungen-aufteilen-kern.mjs). Der Test ist der Vertrag: wer die
// Regeln aendert, erweitert ZUERST diesen Test.
//
// Anlass (Gabriel 30.12.2026): Hip Abduction und seated leg extension gibt es
// als Kabelzug- und als Gewichte-Geraet; user1 trainiert am einen, user2 und
// user3 am anderen.
//
// Aufruf:  node ./scripts/uebungen-aufteilen-test.mjs

import { planeAufteilung, anzahlVorgaenge, standDanach, vergleicheSaetze } from './lib/uebungen-aufteilen-kern.mjs'

let fehler = 0

function pruefe(beschreibung, bedingung) {
  if (bedingung) {
    console.log(`  OK   ${beschreibung}`)
  } else {
    fehler++
    console.error(`  FEHL ${beschreibung}`)
  }
}

const JETZT = '2026-12-30T20:00:00.000Z'
const REGEL = {
  id: 'alt',
  vorher: { name: 'Beinstrecker', equipment: 'machine_weight' },
  bleibt: { name: 'Kabelzug: Beinstrecker', equipment: 'machine_cable', nutzer: ['user1'] },
  neu: { id: 'neu', name: 'Gewichte: Beinstrecker', equipment: 'machine_weight', nutzer: ['user2', 'user3'] },
  bis: '2026-12-30'
}

const satz = (id, userId, date, extra = {}) => ({
  id, userId, date, exerciseId: 'alt', workoutLogId: `log-${date}`, setNumber: 1, weight: 40, reps: 8,
  createdAt: `${date}T10:00:00.000Z`, updatedAt: `${date}T10:00:00.000Z`, ...extra
})

function bestand(extra = {}) {
  return {
    exercises: [
      { id: 'alt', name: 'Beinstrecker', muscleGroup: 'legs', equipment: 'machine_weight', notes: '', imageKey: 'leg-extension' },
      { id: 'presse', name: 'Beinpresse', muscleGroup: 'legs', equipment: 'machine_weight', notes: '', imageKey: 'leg-press' }
    ],
    setLogs: [
      satz('a1', 'user1', '2026-12-30'),
      satz('a2', 'user1', '2026-12-30', { setNumber: 2 }),
      satz('b1', 'user2', '2026-12-17', { weight: 100, reps: 15, increaseNextTime: true }),
      satz('b2', 'user2', '2026-12-30', { weight: 100, reps: 11 }),
      satz('c1', 'user3', '2026-11-10', { weight: 22.5, reps: 14 }),
      satz('p1', 'user2', '2026-12-30', { exerciseId: 'presse', weight: 180 })
    ],
    trainingDays: [
      { id: 'beine', title: 'Legs', exercises: [
        { exerciseId: 'presse', sets: 2, notes: '', alternativen: [], bevorzugt: {} },
        { exerciseId: 'alt', sets: 2, notes: 'langsam', alternativen: [], bevorzugt: {} }
      ] },
      { id: 'push', title: 'Push', exercises: [{ exerciseId: 'presse', sets: 2 }] }
    ],
    workoutLogs: [
      { id: 'log-2026-12-30', date: '2026-12-30', ausgelasseneSaetze: [
        { exerciseId: 'alt', userId: 'user1', saetze: [3] },
        { exerciseId: 'alt', userId: 'user2', saetze: [2] }
      ] },
      { id: 'log-2026-12-17', date: '2026-12-17' }
    ],
    exerciseNotes: [{ id: 'alt_user1', exerciseId: 'alt', userId: 'user1', text: 'Sitz 3' }],
    meta: [{ key: 'wdhBereich_user1_alt', value: { min: 6, max: 9 } }],
    ...extra
  }
}

console.log('[aufteilen-test] erster Lauf:')
{
  const vorher = bestand()
  const kopie = JSON.stringify(vorher)
  const plan = planeAufteilung(vorher, [REGEL], JETZT)
  const nachher = standDanach(vorher, plan)
  pruefe('keine Gruende dagegen', plan.gruende.length === 0)
  pruefe('Eingabe bleibt unveraendert', JSON.stringify(vorher) === kopie)
  const alt = nachher.exercises.find(u => u.id === 'alt')
  const neu = nachher.exercises.find(u => u.id === 'neu')
  pruefe('alte Uebung wird zum Kabelzug, behaelt Bild und Gruppe',
    alt.name === 'Kabelzug: Beinstrecker' && alt.equipment === 'machine_cable' && alt.imageKey === 'leg-extension' && alt.muscleGroup === 'legs')
  pruefe('neue Uebung mit Name, Geraet, Gruppe und Bild',
    neu.name === 'Gewichte: Beinstrecker' && neu.equipment === 'machine_weight' && neu.imageKey === 'leg-extension' && neu.muscleGroup === 'legs')
  pruefe('neue Uebung gilt als zuletzt benutzt am Tag des letzten umgehaengten Satzes', neu.lastUsedAt === '2026-12-30T10:00:00.000Z')
  const bei = (id) => nachher.setLogs.filter(s => s.exerciseId === id).map(s => s.id).join()
  pruefe('user1 bleibt beim Kabelzug', bei('alt') === 'a1,a2')
  pruefe('user2 und user3 ziehen zu Gewichte', bei('neu') === 'b1,b2,c1')
  pruefe('andere Uebungen bleiben unberuehrt', bei('presse') === 'p1')
  pruefe('kein Satz verloren, keine Werte geaendert (auch der Steigern-Merker)',
    vergleicheSaetze(vorher.setLogs, nachher.setLogs, [REGEL]).length === 0 && nachher.setLogs.find(s => s.id === 'b1').increaseNextTime === true)
  const platz = nachher.trainingDays[0].exercises[1]
  pruefe('Plan-Platz: gleiche Stelle, neue Uebung als Alternative, Notiz bleibt',
    platz.exerciseId === 'alt' && platz.alternativen.join() === 'neu' && platz.notes === 'langsam' && platz.sets === 2)
  pruefe('Plan-Platz: jede Person hat ihren Stern',
    JSON.stringify(platz.bevorzugt) === JSON.stringify({ user1: 'alt', user2: 'neu', user3: 'neu' }))
  pruefe('nur der Trainingstag mit der Uebung wird geschrieben', plan.tagePatch.length === 1 && plan.tagePatch[0].id === 'beine')
  pruefe('ausgelassene Saetze: nur die der umziehenden Person wandern',
    nachher.workoutLogs[0].ausgelasseneSaetze.map(x => `${x.userId}:${x.exerciseId}`).join() === 'user1:alt,user2:neu')
  pruefe('Trainings ohne Ausgelassenes werden nicht geschrieben', plan.logsPatch.length === 1)

  console.log('[aufteilen-test] zweiter Lauf:')
  pruefe('aendert nichts', anzahlVorgaenge(planeAufteilung(nachher, [REGEL], JETZT)) === 0)
  const spaeter = { ...nachher, setLogs: [...nachher.setLogs, satz('b3', 'user2', '2027-01-07')] }
  const p2 = planeAufteilung(spaeter, [REGEL], JETZT)
  pruefe('ein spaeterer Satz am Kabelzug bleibt dort', anzahlVorgaenge(p2) === 0 && p2.gruende.length === 0)
  const nachzuegler = { ...nachher, setLogs: [...nachher.setLogs, satz('b4', 'user2', '2026-12-03')] }
  pruefe('ein nachtraeglich hochgeladener alter Satz zieht nach',
    planeAufteilung(nachzuegler, [REGEL], JETZT).saetzePatch.map(p => p.id).join() === 'b4')
  const umbenannt = standDanach(nachher, { uebungenNeu: [], saetzePatch: [], logsPatch: [], tagePatch: [{ id: 'beine', exercises: [] }],
    uebungenPatch: [{ id: 'alt', name: 'Eigener Name' }] })
  const p3 = planeAufteilung(umbenannt, [REGEL], JETZT)
  pruefe('spaeter in der App geaenderter Name und Plan bleiben stehen', anzahlVorgaenge(p3) === 0 && p3.gruende.length === 0)
}

console.log('[aufteilen-test] Bremsen (lieber anhalten als raten):')
{
  const grund = (extra, muster) => planeAufteilung(bestand(extra), [REGEL], JETZT).gruende.some(g => muster.test(g))
  const b = bestand()
  pruefe('Uebung fehlt', grund({ exercises: [] }, /fehlt/))
  pruefe('Uebung heisst unerwartet anders', grund({ exercises: [{ ...b.exercises[0], name: 'Strecker' }] }, /erwartet/))
  pruefe('Name der neuen Variante gibt es schon',
    grund({ exercises: [...b.exercises, { id: 'x', name: 'gewichte beinstrecker' }] }, /gibt es schon/))
  pruefe('Person ohne Variante', grund({ setLogs: [...b.setLogs, satz('d1', 'user9', '2026-12-01')] }, /user9/))
  pruefe('Satz ohne Datum', grund({ setLogs: [satz('b1', 'user2', '2026-12-17', { date: undefined })] }, /kein Datum/))
  pruefe('Notiz einer umziehenden Person',
    grund({ exerciseNotes: [{ id: 'alt_user2', exerciseId: 'alt', userId: 'user2', text: 'Sitz 5' }] }, /Notiz/))
  pruefe('leere Notiz stoert nicht',
    !grund({ exerciseNotes: [{ id: 'alt_user2', exerciseId: 'alt', userId: 'user2', text: '' }] }, /Notiz/))
  pruefe('Wdh-Bereich einer umziehenden Person', grund({ meta: [{ key: 'wdhBereich_user2_alt', value: {} }] }, /Wdh-Bereich/))
  pruefe('Uebung ist anderswo selbst eine Alternative',
    grund({ trainingDays: [{ id: 't', title: 'T', exercises: [{ exerciseId: 'presse', alternativen: ['alt'] }] }] }, /Alternative/))
  pruefe('mehr als vier Alternativen',
    grund({ trainingDays: [{ id: 't', title: 'T', exercises: [{ exerciseId: 'alt', alternativen: ['1', '2', '3', '4'] }] }] }, /mehr als 4/))
}

console.log('[aufteilen-test] Satz-Vergleich findet Schaeden:')
{
  const s = bestand().setLogs
  pruefe('fehlender Satz', vergleicheSaetze(s, s.slice(1), [REGEL]).length === 1)
  pruefe('geaendertes Gewicht', vergleicheSaetze(s, s.map(x => (x.id === 'b1' ? { ...x, weight: 99 } : x)), [REGEL]).length === 1)
  pruefe('falsche Uebung', vergleicheSaetze(s, s.map(x => (x.id === 'b1' ? { ...x, exerciseId: 'presse' } : x)), [REGEL]).length === 1)
  pruefe('ein neuer Satz stoert nicht', vergleicheSaetze(s, [...s, satz('n', 'user1', '2027-01-01')], [REGEL]).length === 0)
}

if (fehler > 0) {
  console.error(`[aufteilen-test] ROT: ${fehler} Pruefung(en) fehlgeschlagen`)
  process.exitCode = 1
} else {
  console.log('[aufteilen-test] alles gruen')
}
