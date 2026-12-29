// Trainings-Lage einer Uebung (reine Funktionen, v2.23.0).
//
// Lage = war die Uebung im Training die ERSTE ihrer Muskelgruppe ('erste')
// oder kam sie NACH einer anderen derselben Gruppe ('nach')? Aendert jemand
// die Reihenfolge, fehlt bei der spaeteren Uebung Kraft — dann zeigt die Karte
// zusaetzlich, was zuletzt in DIESER Lage ging (Variante A, Gabriel
// 29.12.2026). Der Vorwert bleibt der von letztem Mal; die App rechnet keinen
// Abschlag. Weiss die Regel etwas nicht sicher, sagt sie nichts (null).
//
// Nur zwei Zustaende, keine Platznummern: mehr Lagen haetten je Lage zu wenige
// Vergleichswerte.
//
// Vertrag: scripts/trainingslage-test.mjs — zuerst Test, dann Regeln.
import { ringFuer } from './uebungsRing.js'
import { ausgelasseneAusLog } from './saetze.js'
import { daysBetweenDates } from './dateHelpers.js'

/** Aeltere Vergleichswerte sagen ueber die Kraft von heute zu wenig. */
export const LAGE_MAX_TAGE = 70

/** Liegen die Uebungen im Schnitt dichter beieinander, wurde nachgetragen. */
export const MIN_JE_UEBUNG_MS = 2 * 60 * 1000

// Fuer die Zeile auf der Karte (Einzahl: "Bein-Übung", nicht "Beine")
const GRUPPEN_WORT = {
  chest: 'Brust-Übung',
  back: 'Rücken-Übung',
  shoulders: 'Schulter-Übung',
  legs: 'Bein-Übung',
  arms: 'Arm-Übung',
  core: 'Core-Übung',
  full_body: 'Ganzkörper-Übung'
}
const wort = (gruppe) => GRUPPEN_WORT[gruppe] || 'Übung'

// Alle Uebungen, die zu dieser Karte gehoeren (geplante, Alternativen, freier
// Tausch) — untereinander zaehlen sie nie als "andere Uebung"
function kartenIds(eintrag) {
  return new Set([...ringFuer(eintrag), eintrag.exerciseId])
}

// Je Uebung der Zeitpunkt des ersten gespeicherten Satzes, alle Personen
// zusammen: wer zu zweit trainiert, geht gemeinsam von Uebung zu Uebung.
function ersteZeiten(saetze) {
  const zeiten = new Map()
  for (const s of saetze || []) {
    const zeit = Date.parse(s.createdAt)
    const bisher = zeiten.get(s.exerciseId)
    zeiten.set(s.exerciseId, bisher === undefined ? zeit : Math.min(bisher, zeit))
  }
  return zeiten
}

// Taugen die Zeiten als Reihenfolge? Nicht, wenn eine fehlt oder alles in
// einem Rutsch nachgetragen wurde.
function zeitenTaugen(zeiten) {
  const liste = [...zeiten.values()]
  if (liste.some(z => !Number.isFinite(z))) return false
  if (liste.length < 2) return true
  return (Math.max(...liste) - Math.min(...liste)) / (liste.length - 1) >= MIN_JE_UEBUNG_MS
}

/**
 * Lage einer Uebung in EINEM Training: 'erste' | 'nach' | null (unbekannt).
 *   liste      Karten des Trainings (Override am Log, sonst die Plan-Liste)
 *   saetze     alle setLogs dieses Trainings, alle Personen
 *   log        fuer die ausgelassenen Saetze (optional)
 *   gruppeVon  (exerciseId) => Muskelgruppe
 *
 * Gespeichertes zaehlt nach der Zeit, nicht Gespeichertes nach der Karte:
 * eine Karte darueber gilt als gemacht (wer nur wenig speichert, hat sie
 * trotzdem trainiert). Von der Person ganz Ausgelassenes zaehlt nicht. Hat die
 * Uebung selbst noch keinen Satz, war jede schon gespeicherte vorher dran.
 */
export function lageImTraining({ exerciseId, userId, liste, saetze = [], log = null, gruppeVon }) {
  const gruppe = gruppeVon(exerciseId)
  if (!gruppe) return null
  const karten = Array.isArray(liste) ? liste.filter(Boolean) : []
  const platzVon = (id) => karten.findIndex(k => kartenIds(k).has(id))
  const meinPlatz = platzVon(exerciseId)
  const meineKarte = meinPlatz >= 0 ? kartenIds(karten[meinPlatz]) : new Set([exerciseId])

  const zeiten = ersteZeiten(saetze)
  const ausgelassen = (id) =>
    ausgelasseneAusLog(log, id, userId).length > 0 &&
    !saetze.some(s => s.exerciseId === id && s.userId === userId)

  const andere = [...zeiten.keys()].filter(id =>
    !meineKarte.has(id) && gruppeVon(id) === gruppe && !ausgelassen(id))
  // Karten derselben Gruppe, zu denen nichts gespeichert ist
  const offen = karten
    .map((k, platz) => ({ k, platz }))
    .filter(({ k, platz }) =>
      platz !== meinPlatz && gruppeVon(k.exerciseId) === gruppe &&
      ![...kartenIds(k)].some(id => zeiten.has(id)) && !ausgelassen(k.exerciseId))

  if (!zeiten.has(exerciseId)) {
    if (andere.length > 0) return 'nach'
  } else if (zeitenTaugen(zeiten)) {
    const meine = zeiten.get(exerciseId)
    if (andere.some(id => zeiten.get(id) < meine)) return 'nach'
    if (karten.length === 0 && andere.length === 0) return null
  } else {
    if (meinPlatz < 0 || andere.some(id => platzVon(id) < 0)) return null
    if (andere.some(id => platzVon(id) < meinPlatz)) return 'nach'
  }

  if (offen.length > 0 && meinPlatz < 0) return null
  return offen.some(({ platz }) => platz < meinPlatz) ? 'nach' : 'erste'
}

/**
 * Aus den Einheiten EINER Person in EINER Uebung ({ date, lage, saetze }, ohne
 * das laufende Training): die Lage der juengsten und je Lage der juengste Wert.
 */
export function lageStand(einheiten, heute) {
  const frisch = (einheiten || [])
    .filter(e => daysBetweenDates(e.date, heute) <= LAGE_MAX_TAGE)
    .sort((a, b) => b.date.localeCompare(a.date))
  const juengste = (lage) => {
    const e = frisch.find(x => x.lage === lage)
    return e ? { date: e.date, saetze: e.saetze } : null
  }
  return {
    letzte: frisch[0]?.lage ?? null,
    werte: { erste: juengste('erste'), nach: juengste('nach') }
  }
}

/**
 * Braucht die Karte die Zusatz-Zeile? Nur wenn die Uebung heute anders liegt
 * als beim letzten Mal: { letzte, wert } — wert null heisst, in dieser Lage
 * gibt es noch nichts zum Vergleichen.
 */
export function lageVergleich(stand, lageHeute) {
  if (!stand?.letzte || !lageHeute || stand.letzte === lageHeute) return null
  return { letzte: stand.letzte, wert: stand.werte[lageHeute] || null }
}

/** Vorsatz vor den Werten: "Als 1. Rücken-Übung" / "Nach Rücken-Übung" */
export function lageText(lage, gruppe) {
  return lage === 'erste' ? `Als 1. ${wort(gruppe)}` : `Nach ${wort(gruppe)}`
}

/** Noch kein Vergleichswert: nur sagen, dass es letztes Mal anders lag */
export function lageHinweis(letzte, gruppe) {
  return letzte === 'erste'
    ? `Letztes Mal war das die 1. ${wort(gruppe)}`
    : `Letztes Mal kam das nach einer ${wort(gruppe)}`
}

/**
 * Was unter den Werten steht, fuer alle Personen der Karte zusammen: null oder
 * [{ text, werte: [{ userId, text }] }]. `personen` = { userId, lage,
 * vergleich, text }; Personen ohne Vergleichswert fehlen, solange eine andere
 * einen hat. Hat niemand einen, bleibt ein Hinweis ohne Werte.
 */
export function lageZeile(personen, gruppe) {
  const betroffen = (personen || []).filter(p => p.vergleich)
  if (betroffen.length === 0) return null
  const mitWert = betroffen.filter(p => p.vergleich.wert)
  if (mitWert.length === 0) return [{ text: lageHinweis(betroffen[0].vergleich.letzte, gruppe), werte: [] }]
  const lagen = [...new Set(mitWert.map(p => p.lage))]
  return lagen.map(lage => ({
    text: lageText(lage, gruppe),
    werte: mitWert.filter(p => p.lage === lage).map(p => ({ userId: p.userId, text: p.text }))
  }))
}
