// Standard-Uebungen und ihre Bilder abgleichen (reine Funktionen, Browser + Node).
// Vertrag: scripts/standardabgleich-test.mjs — zuerst Test, dann Regeln.
//
// Zwei Wege nutzen dieselben Regeln (Gabriel 03.12.2026):
// - Claude legt neue Standard-Uebungen nach dem Release per
//   scripts/uebungen-anlegen.mjs direkt in der Cloud an. Die Handys holen
//   sie ueber den normalen Abgleich, ohne Update und ohne Knopf.
// - Einstellungen -> "Standard-Uebungen laden" und "Bilder automatisch
//   zuordnen" bleiben als Notweg.

import { normalisiereName, findeImageKey, eintragFuerKey } from './uebungsBilder.js'

// Standard-Uebungen, deren Name im Bestand fehlt. Verglichen wird wie beim
// Bild-Matching (ohne Gross-/Kleinschreibung, Anfuehrungszeichen,
// Doppelpunkte, Mehrfach-Leerzeichen): im Zweifel lieber nichts anlegen als
// eine Dublette (27.09.2026: 36 Uebungen doppelt).
export function fehlendeStandardUebungen(standard, vorhanden) {
  const namen = new Set(
    (vorhanden || []).map(u => normalisiereName(u?.name)).filter(Boolean)
  )
  return standard.filter(ex => !namen.has(normalisiereName(ex.name)))
}

// Datensatz einer neuen Standard-Uebung — dieselben Felder auf jedem Weg.
// Das Bild kommt gleich mit (Key aus dem Manifest); ohne Treffer null, nie
// undefined (Firestore lehnt undefined ab).
export function neueStandardUebung(ex, katalog, { id, jetzt } = {}) {
  if (!id) throw new Error('neueStandardUebung: id fehlt')
  if (!jetzt) throw new Error('neueStandardUebung: Zeitpunkt fehlt')
  return {
    id,
    name: ex.name,
    muscleGroup: ex.muscleGroup,
    equipment: ex.equipment,
    // Scheiben-Maschine mit zwei Seiten ("Pro Seite" im Rad)
    ...(ex.proSeite ? { proSeite: true } : {}),
    notes: '',
    imageKey: findeImageKey(katalog, ex.name),
    createdAt: jetzt,
    updatedAt: jetzt
  }
}

// Bild-Nachtrag: nur Uebungen ohne gueltigen imageKey (leer oder verwaist,
// also ein Key, den das Manifest nicht kennt). Eine gueltige Zuordnung
// bleibt immer stehen, auch wenn der Name ein anderes Bild faende — sie
// aendert man mit dem Key aus dem Manifest. Findet der Name nichts, bleibt
// ein verwaister Key stehen (zeigt die Muskelgrafik), nie still loeschen.
export function bildNachtrag(uebungen, katalog) {
  const zuordnen = []
  const ohneBild = []
  for (const u of uebungen || []) {
    if (u.imageKey && eintragFuerKey(katalog, u.imageKey)) continue
    const key = findeImageKey(katalog, u.name)
    if (key) zuordnen.push({ id: u.id, name: u.name, vorher: u.imageKey ?? null, imageKey: key })
    else ohneBild.push({ id: u.id, name: u.name })
  }
  return { zuordnen, ohneBild }
}
