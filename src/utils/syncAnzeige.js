// Was der Cloud-Sync gerade tut und was die Einstellungen dazu sagen
// (Gabriel 23.12.2026, v2.22.0). Reine Funktionen ohne Vue und Firebase --
// Vertrag: scripts/syncanzeige-test.mjs. Den Ablauf steuert
// services/syncService.js.
//
// Anlass: Eine Woche Training im Flugmodus. Bis v2.21 stand dort auch ohne
// Netz "Aktiv", und wartende Aenderungen tauchten nirgends auf: Firestore
// meldet einen Schreibvorgang ohne Netz nicht als Fehler, er wartet nur.

// phase: 'idle' | 'connecting' | 'auth-required' | 'sitzung' | 'error'
// vomServer: alle Sammlungen sind auf dem Stand des Servers (nicht nur aus
//            dem Zwischenspeicher des Handys)
export function syncZustand({ phase, browserOnline, vomServer }) {
  if (phase === 'idle' || phase === 'auth-required' || phase === 'error') return phase
  if (!browserOnline) return 'offline'
  return phase === 'sitzung' && vomServer ? 'synced' : 'connecting'
}

// Zahl der Aenderungen, die noch nicht in der Cloud sind.
// jeSammlung: { setLogs: ['id1', ...], ... } -- laut Firestore unbestaetigt
// queue: Eintraege der syncQueue ({ collection, recordId, op })
// Dieselbe Aenderung kann in beiden stehen und zaehlt dann einmal. Eine
// Loeschung zaehlt ueber ihren Merker in `deletions`.
export function zaehleAusstehend(jeSammlung, queue) {
  const schluessel = new Set()
  for (const [sammlung, ids] of Object.entries(jeSammlung || {})) {
    for (const id of ids) schluessel.add(`${sammlung}/${id}`)
  }
  for (const e of queue || []) {
    schluessel.add(e.op === 'delete'
      ? `deletions/${e.collection}:${e.recordId}`
      : `${e.collection}/${e.recordId}`)
  }
  return schluessel.size
}

const anzahl = (n, eine, viele) => (n === 1 ? `1 Änderung ${eine}` : `${n} Änderungen ${viele}`)

// Zeile "Hochladen" in den Einstellungen.
// abgleich: 'offen' | 'laeuft' | 'fertig' | 'fehler' (Vergleich Handy <-> Cloud)
// fehler: { ursache, id } oder null
// -> { text, ton: 'normal' | 'gut' | 'fehler', hinweis, diagnose }
// "Alles hochgeladen" steht NUR da, wenn der Server es bestaetigt hat.
export function hochladenAnzeige({ status, ausstehend, abgleich, fehler }) {
  const n = ausstehend || 0
  if (fehler) {
    return {
      text: n > 0 ? anzahl(n, 'hängt', 'hängen') : 'Nicht vollständig',
      ton: 'fehler',
      hinweis: 'Der Abgleich mit der Cloud hat nicht geklappt. Die Daten bleiben auf dem Handy, beim nächsten Öffnen versucht die App es erneut.',
      diagnose: `Technische Ursache: ${fehler.ursache} · ID ${fehler.id}`
    }
  }
  const ohne = { ton: 'normal', hinweis: '', diagnose: '' }
  if (status === 'synced') {
    if (n > 0) return { ...ohne, text: anzahl(n, 'wird hochgeladen …', 'werden hochgeladen …') }
    if (abgleich === 'fertig') return { ...ohne, text: 'Alles hochgeladen', ton: 'gut' }
    return { ...ohne, text: 'Wird geprüft …' }
  }
  if (n > 0) {
    return {
      ...ohne,
      text: anzahl(n, 'wartet', 'warten'),
      hinweis: 'Auf dem Handy ist alles gespeichert. Hochgeladen wird, sobald es Netz hat und die App offen ist.'
    }
  }
  return { ...ohne, text: status === 'offline' ? 'Nichts wartet' : 'Wird geprüft …' }
}
