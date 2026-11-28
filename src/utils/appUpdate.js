// Update-Weg der App (Gabriel 28.11.2026, v2.20.0): Versionsvergleich und was
// Leiste und Einstellungen je Zustand zeigen. Reine Funktionen ohne Vue und
// Service Worker -- Vertrag: scripts/appupdate-test.mjs. Den Ablauf (suchen,
// herunterladen, einspielen) steuert composables/useAppUpdate.js.
//
// Eingespielt wird NUR per Tipp (Gabriels Wahl): die neue Version wartet
// fertig geladen, bis jemand "Aktualisieren" antippt -- oder bis die App
// einmal ganz geschlossen war, dann uebernimmt der Browser sie von selbst.

// Solange die App offen ist: stuendlich nachsehen
export const PRUEF_ABSTAND_MS = 60 * 60 * 1000
// Automatisch (Start, Zurueckholen) hoechstens einmal pro Minute -- das
// Handy wird zwischen zwei Saetzen oft kurz entsperrt
export const MIN_ABSTAND_MS = 60 * 1000
// So lange darf das Einspielen dauern, dann zeigt die App einen Fehler
export const EINSPIELEN_FRIST_MS = 10 * 1000

// "2.20.0" -> [2, 20, 0]; alles andere -> null
export function versionsTeile(v) {
  if (typeof v !== 'string') return null
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v.trim())
  return m ? m.slice(1).map(Number) : null
}

// -1 = a aelter, 0 = gleich, 1 = a neuer, null = nicht vergleichbar
export function vergleicheVersion(a, b) {
  const x = versionsTeile(a)
  const y = versionsTeile(b)
  if (!x || !y) return null
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1
  }
  return 0
}

export function istNeuer(online, lokal) {
  return vergleicheVersion(online, lokal) === 1
}

// Von Hand immer; automatisch erst nach MIN_ABSTAND_MS. Steht die Uhr vor
// der letzten Suche (Uhr verstellt), wird gesucht statt ewig gewartet.
export function sollPruefen(letzteMs, jetztMs, vonHand = false) {
  if (vonHand || letzteMs == null) return true
  if (jetztMs < letzteMs) return true
  return jetztMs - letzteMs >= MIN_ABSTAND_MS
}

// "heute 14:05" bzw. "27.11. 21:40" -- lokale Zeit, Kalendertag
export function suchZeitText(ms, jetztMs) {
  if (ms == null) return ''
  const d = new Date(ms)
  const j = new Date(jetztMs)
  const zwei = n => String(n).padStart(2, '0')
  const uhr = `${zwei(d.getHours())}:${zwei(d.getMinutes())}`
  const gleicherTag = d.getFullYear() === j.getFullYear() &&
    d.getMonth() === j.getMonth() && d.getDate() === j.getDate()
  return gleicherTag ? `heute ${uhr}` : `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}. ${uhr}`
}

// Was Leiste und Einstellungen zeigen.
//   lokal   Version dieser App (__APP_VERSION__)
//   online  Version laut version.json auf dem Server, null = unbekannt
//   phase   'ruhe' | 'sucht' | 'laedt' | 'bereit' | 'einspielen' | 'einspielen-fehler'
//   fehler  { ursache, id } der letzten Suche bzw. des Einspielens, sonst null
//   gesucht mindestens eine Suche ist fertig
// Ergebnis: { zustand, text, diagnose, knopf: { text, aktion, primaer },
//   leiste: null | { text, knopfText } }. aktion 'suchen' | 'einspielen' | null
//   (null = Knopf gesperrt). Die Leiste gibt es nur, wenn eine neue Version
//   bereitliegt oder gerade eingespielt wird.
export function updateAnzeige({ lokal, online = null, phase = 'ruhe', fehler = null, gesucht = false }) {
  const neu = istNeuer(online, lokal) ? online : null
  const suchen = { text: 'Nach Update suchen', aktion: 'suchen', primaer: false }
  const gesperrt = text => ({ text, aktion: null, primaer: false })
  const diagnose = fehler ? `Technische Ursache: ${fehler.ursache} · ID ${fehler.id}` : null
  const ergebnis = (zustand, text, knopf, leiste = null, mitDiagnose = false) =>
    ({ zustand, text, knopf, leiste, diagnose: mitDiagnose ? diagnose : null })

  if (phase === 'einspielen-fehler') {
    return ergebnis('einspielen-fehler',
      'Das Update ließ sich nicht einspielen. Bitte die App einmal ganz schließen und wieder öffnen.',
      { text: 'Erneut versuchen', aktion: 'einspielen', primaer: true },
      { text: 'Update hakt. App einmal ganz schließen und neu öffnen.', knopfText: 'Erneut' },
      true)
  }
  if (phase === 'einspielen') {
    return ergebnis('einspielen', 'Die neue Version wird eingespielt …',
      gesperrt('Wird eingespielt …'),
      { text: 'Wird aktualisiert …', knopfText: null })
  }
  if (phase === 'bereit') {
    return ergebnis('bereit',
      neu ? `Version ${neu} ist bereit.` : 'Eine neue Version ist bereit.',
      { text: 'Jetzt aktualisieren', aktion: 'einspielen', primaer: true },
      { text: neu ? `Version ${neu} ist bereit` : 'Neue Version ist bereit', knopfText: 'Aktualisieren' })
  }
  if (phase === 'laedt') {
    return ergebnis('laedt',
      neu ? `Version ${neu} wird heruntergeladen …` : 'Eine neue Version wird heruntergeladen …',
      gesperrt('Wird heruntergeladen …'))
  }
  if (phase === 'sucht') {
    return ergebnis('sucht', 'Suche nach Updates …', gesperrt('Suche …'))
  }
  if (fehler) {
    return ergebnis('fehler',
      'Die Suche nach Updates hat nicht geklappt. Bitte in einer Minute erneut versuchen.',
      suchen, null, true)
  }
  if (neu) {
    // Server hat schon die neue Nummer, der Service Worker aber noch keine
    // neue Version gefunden (GitHub Pages liefert bis zu 10 min den alten Stand)
    return ergebnis('unterwegs',
      `Online steht schon Version ${neu}, sie ist aber noch unterwegs. Bitte in ein paar Minuten erneut suchen.`,
      suchen)
  }
  if (gesucht) {
    return ergebnis('aktuell', 'Die App ist aktuell.', suchen)
  }
  return ergebnis('unbekannt', '', suchen)
}
