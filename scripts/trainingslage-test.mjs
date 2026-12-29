// Vertragstest fuer die Trainings-Lage (src/utils/trainingsLage.js): War eine
// Uebung im Training die ERSTE ihrer Muskelgruppe oder kam sie NACH einer
// anderen derselben Gruppe? Der Test ist der Vertrag: wer die Regeln aendert,
// erweitert ZUERST diesen Test.
//
// Wozu (Gabriel 29.12.2026, Variante A): Wer die Reihenfolge aendert, hat bei
// der spaeteren Uebung weniger Kraft. Die Karte zeigt dann zusaetzlich, was
// zuletzt in DIESER Lage ging. Der Vorwert selbst aendert sich nie.
//
// Aufruf:  node ./scripts/trainingslage-test.mjs

import {
  LAGE_MAX_TAGE,
  lageImTraining,
  lageStand,
  lageVergleich,
  lageText,
  lageHinweis,
  lageZeile
} from '../src/utils/trainingsLage.js'

let fehler = 0

function pruefe(beschreibung, bedingung) {
  if (bedingung) {
    console.log(`  OK   ${beschreibung}`)
  } else {
    fehler++
    console.error(`  FEHL ${beschreibung}`)
  }
}

// klimm, rudern, latzug, shrugs = Ruecken; curl = Arme; ohne = keine Gruppe
const GRUPPEN = { klimm: 'back', rudern: 'back', latzug: 'back', shrugs: 'back', curl: 'arms', press: 'chest' }
const gruppeVon = (id) => GRUPPEN[id] || null

const karte = (id, alternativen = []) => ({ exerciseId: id, basisExerciseId: id, alternativen })
// Satz nach `min` Minuten Training
const satz = (exerciseId, min, userId = 'user1', setNumber = 1) => ({
  exerciseId, userId, setNumber, weight: 40, reps: 8,
  createdAt: new Date(Date.UTC(2026, 11, 1, 17, 0, 0) + min * 60000).toISOString()
})
const lage = (exerciseId, liste, saetze, mehr = {}) =>
  lageImTraining({ exerciseId, userId: 'user1', liste, saetze, gruppeVon, ...mehr })

const PLAN = [karte('klimm', ['latzug']), karte('rudern'), karte('curl')]

console.log('[trainingslage-test] Heute, noch nichts gespeichert (Reihenfolge der Karten):')
pruefe('oberste Ruecken-Uebung ist die erste', lage('klimm', PLAN, []) === 'erste')
pruefe('die zweite kommt nach einer anderen', lage('rudern', PLAN, []) === 'nach')
pruefe('andere Muskelgruppe darueber zaehlt nicht', lage('curl', PLAN, []) === 'erste')
const GEDREHT = [PLAN[1], PLAN[0], PLAN[2]]
pruefe('nach oben gezogen: jetzt die erste', lage('rudern', GEDREHT, []) === 'erste')
pruefe('nach unten gerutscht: jetzt danach', lage('klimm', GEDREHT, []) === 'nach')
pruefe('Alternative auf der Karte zaehlt wie die Karte selbst',
  lage('latzug', [{ ...PLAN[0], exerciseId: 'latzug' }, PLAN[1]], []) === 'erste')
pruefe('Alternative ueber mir zaehlt mit ihrer Muskelgruppe',
  lage('rudern', [{ ...PLAN[0], exerciseId: 'latzug' }, PLAN[1]], []) === 'nach')
pruefe('Uebung ohne Muskelgruppe: keine Aussage', lage('fremd', [karte('fremd')], []) === null)

console.log('[trainingslage-test] Heute, andere Uebung schon gespeichert (ohne Verschieben):')
pruefe('Rudern zuerst gemacht: Klimmzug kommt danach, auch wenn die Karte oben steht',
  lage('klimm', PLAN, [satz('rudern', 1)]) === 'nach')
pruefe('gilt auch, wenn die andere Person gespeichert hat', lage('klimm', PLAN, [satz('rudern', 1, 'user2')]) === 'nach')
pruefe('andere Muskelgruppe gespeichert: weiter die erste', lage('klimm', PLAN, [satz('curl', 1)]) === 'erste')
pruefe('eigene Karte (Alternative davor) zaehlt nicht als andere Uebung',
  lage('klimm', PLAN, [satz('latzug', 1)]) === 'erste')

console.log('[trainingslage-test] Ausgelassene Uebungen:')
const aus = { log: { ausgelasseneSaetze: [{ exerciseId: 'klimm', userId: 'user1', saetze: [1, 2, 3] }] } }
pruefe('ganz ausgelassen: die naechste ist die erste', lage('rudern', PLAN, [], aus) === 'erste')
pruefe('ein Satz gemacht, Rest ausgelassen: zaehlt als gemacht',
  lage('rudern', PLAN, [satz('klimm', 0)], { log: { ausgelasseneSaetze: [{ exerciseId: 'klimm', userId: 'user1', saetze: [2, 3] }] } }) === 'nach')
pruefe('nur die andere Person hat ausgelassen: fuer mich zaehlt sie',
  lage('rudern', PLAN, [], { log: { ausgelasseneSaetze: [{ exerciseId: 'klimm', userId: 'user2', saetze: [1] }] } }) === 'nach')

console.log('[trainingslage-test] Frueheres Training (Zeiten der Saetze):')
const planmaessig = [satz('klimm', 0), satz('klimm', 3, 'user1', 2), satz('rudern', 12), satz('curl', 25)]
pruefe('planmaessig: Klimmzug erste', lage('klimm', PLAN, planmaessig) === 'erste')
pruefe('planmaessig: Rudern danach', lage('rudern', PLAN, planmaessig) === 'nach')
const gedreht = [satz('rudern', 0), satz('klimm', 12), satz('curl', 25)]
pruefe('gedreht gemacht, Karten im Plan-Stand: Zeiten gewinnen',
  lage('rudern', PLAN, gedreht) === 'erste' && lage('klimm', PLAN, gedreht) === 'nach')
pruefe('nicht gespeicherte Karte darueber zaehlt als gemacht (wer nur wenig speichert)',
  lage('rudern', PLAN, [satz('rudern', 0), satz('curl', 15)]) === 'nach')
pruefe('nicht gespeicherte Karte darunter zaehlt nicht', lage('klimm', PLAN, [satz('klimm', 0), satz('curl', 15)]) === 'erste')

console.log('[trainingslage-test] Schnell nachgetragen (Zeiten sagen nichts):')
const nachgetragen = [satz('rudern', 0), satz('klimm', 0.5), satz('curl', 1)]
pruefe('unter 2 Minuten je Uebung: die Karten entscheiden',
  lage('rudern', PLAN, nachgetragen) === 'nach' && lage('klimm', PLAN, nachgetragen) === 'erste')
pruefe('nachgetragen und keine Liste: keine Aussage', lage('rudern', null, nachgetragen) === null)
pruefe('kaputte Zeitangabe: die Karten entscheiden',
  lage('rudern', PLAN, [{ ...satz('rudern', 0), createdAt: 'kaputt' }, satz('klimm', 12)]) === 'nach')

console.log('[trainingslage-test] Ohne Liste oder nicht mehr im Plan (nie raten):')
pruefe('keine Liste, nur diese Uebung: keine Aussage', lage('rudern', null, [satz('rudern', 0)]) === null)
pruefe('keine Liste, aber eine andere davor: danach', lage('klimm', null, gedreht) === 'nach')
pruefe('keine Liste, alle anderen spaeter: erste', lage('rudern', null, gedreht) === 'erste')
pruefe('Uebung fehlt in der Liste, andere derselben Gruppe offen: keine Aussage',
  lage('shrugs', PLAN, [satz('shrugs', 0), satz('curl', 10)]) === null)
pruefe('Uebung fehlt in der Liste, alle anderen gespeichert: Zeiten entscheiden',
  lage('shrugs', PLAN, [satz('shrugs', 0), satz('klimm', 10), satz('rudern', 20)]) === 'erste')

console.log('[trainingslage-test] Stand aus den letzten Einheiten:')
const HEUTE = '2026-12-29'
const einheit = (date, l, weight = 40) => ({ date, lage: l, saetze: [{ setNumber: 1, weight, reps: 8 }] })
const stand = lageStand([
  einheit('2026-12-09', 'erste', 40), einheit('2026-12-22', 'nach', 37), einheit('2026-12-15', 'nach', 36), einheit('2026-12-02', 'erste', 39)
], HEUTE)
pruefe('letzte Lage ist die der juengsten Einheit (Reihenfolge egal)', stand.letzte === 'nach')
pruefe('je Lage der juengste Wert', stand.werte.erste.date === '2026-12-09' && stand.werte.nach.date === '2026-12-22')
pruefe('hoechstens 70 Tage alt', LAGE_MAX_TAGE === 70 &&
  lageStand([einheit('2026-10-20', 'erste')], HEUTE).werte.erste?.date === '2026-10-20' &&
  lageStand([einheit('2026-10-19', 'erste')], HEUTE).werte.erste === null)
pruefe('unklare Einheit zaehlt nicht als Vergleich', lageStand([einheit('2026-12-22', null)], HEUTE).letzte === null)
pruefe('ohne Einheiten: nichts bekannt', lageStand([], HEUTE).letzte === null)

console.log('[trainingslage-test] Wann die Zeile erscheint:')
pruefe('gleiche Lage wie letztes Mal: keine Zeile', lageVergleich(stand, 'nach') === null)
pruefe('andere Lage: der letzte Wert aus dieser Lage', lageVergleich(stand, 'erste')?.wert?.saetze[0].weight === 40)
const nurNach = lageStand([einheit('2026-12-22', 'nach')], HEUTE)
pruefe('andere Lage, noch kein Wert: nur Hinweis', lageVergleich(nurNach, 'erste')?.wert === null && lageVergleich(nurNach, 'erste')?.letzte === 'nach')
pruefe('letzte Lage unbekannt: keine Zeile', lageVergleich(lageStand([], HEUTE), 'erste') === null)
pruefe('juengste Einheit unklar: keine Zeile, auch wenn aeltere klar sind',
  lageVergleich(lageStand([einheit('2026-12-22', null), einheit('2026-12-15', 'nach')], HEUTE), 'erste') === null)
pruefe('heutige Lage unbekannt: keine Zeile', lageVergleich(stand, null) === null)
pruefe('noch nichts geladen: keine Zeile', lageVergleich(undefined, 'erste') === null)

console.log('[trainingslage-test] Texte:')
pruefe('erste', lageText('erste', 'back') === 'Als 1. Rücken-Übung')
pruefe('nach', lageText('nach', 'legs') === 'Nach Bein-Übung')
pruefe('Hinweis ohne Wert: letztes Mal erste', lageHinweis('erste', 'chest') === 'Letztes Mal war das die 1. Brust-Übung')
pruefe('Hinweis ohne Wert: letztes Mal danach', lageHinweis('nach', 'arms') === 'Letztes Mal kam das nach einer Arm-Übung')
pruefe('unbekannte Gruppe bricht nicht', lageText('erste', 'neu') === 'Als 1. Übung')

console.log('[trainingslage-test] Die Zeile auf der Karte (alle Personen zusammen):')
const p = (userId, l, v, text) => ({ userId, lage: l, vergleich: v, text })
const W = { letzte: 'nach', wert: {} }
const OHNE = { letzte: 'nach', wert: null }
pruefe('niemand weicht ab: keine Zeile', lageZeile([p('user1', 'erste', null), p('user2', 'erste', null)], 'back') === null)
const z1 = lageZeile([p('user1', 'erste', W, '40× 12 · 12'), p('user2', 'erste', W, '35 × 8')], 'back')
pruefe('zwei Werte: ein Vorsatz, beide Personen dahinter', z1.length === 1 && z1[0].text === 'Als 1. Rücken-Übung' &&
  z1[0].werte.map(w => `${w.userId} ${w.text}`).join('|') === 'user1 40× 12 · 12|user2 35 × 8')
const z2 = lageZeile([p('user1', 'erste', W, '40× 12'), p('user2', 'erste', OHNE)], 'back')
pruefe('nur eine Person hat einen Wert: nur sie steht da', z2.length === 1 && z2[0].werte.length === 1 && z2[0].werte[0].userId === 'user1')
const z3 = lageZeile([p('user1', 'erste', OHNE), p('user2', 'erste', null)], 'back')
pruefe('niemand hat einen Wert: ein Hinweis', z3.length === 1 && z3[0].text === 'Letztes Mal kam das nach einer Rücken-Übung' && z3[0].werte.length === 0)
const z4 = lageZeile([p('user1', 'erste', W, '40× 12'), p('user2', 'nach', { letzte: 'erste', wert: {} }, '35 × 8')], 'back')
pruefe('verschiedene Lagen (eine Person hat ausgelassen): je Lage ein Vorsatz',
  z4.map(z => z.text).join('|') === 'Als 1. Rücken-Übung|Nach Rücken-Übung')

if (fehler > 0) {
  console.error(`[trainingslage-test] ROT: ${fehler} Pruefung(en) fehlgeschlagen`)
  process.exitCode = 1
} else {
  console.log('[trainingslage-test] alles gruen')
}
