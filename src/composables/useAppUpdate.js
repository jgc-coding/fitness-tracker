// Update-Weg der App (v2.20.0): sucht nach einer neuen Version, laesst sie
// still herunterladen und spielt sie NUR per Tipp ein (Leiste oben oder
// Einstellungen -> Info). Ein einziger Zustand fuer die ganze App -- Leiste
// und Einstellungen lesen dieselben Refs. Regeln und Texte stehen in
// utils/appUpdate.js (Vertrag scripts/appupdate-test.mjs).
//
// Gesucht wird beim Start, beim Zurueckholen aus dem Hintergrund (hoechstens
// 1x pro Minute), stuendlich solange die App offen ist, und von Hand.
// Eingespielt wird ueber vite-plugin-pwa (registerType 'prompt'): Tipp ->
// SKIP_WAITING an die wartende Version -> sie uebernimmt -> Seite laedt neu.
// Bis dahin bleibt die alte Version mit ALLEN ihren Teilen im Speicher.
import { ref, computed } from 'vue'
import { registerSW } from 'virtual:pwa-register'
import {
  updateAnzeige,
  sollPruefen,
  PRUEF_ABSTAND_MS,
  EINSPIELEN_FRIST_MS
} from '../utils/appUpdate.js'

const LOKAL = __APP_VERSION__
const ZEITLIMIT_MS = 15 * 1000

const online = ref(null)        // Version laut version.json, null = unbekannt
const phase = ref('ruhe')       // siehe utils/appUpdate.js
const fehler = ref(null)        // { ursache, id }
const gesucht = ref(false)
const letzteSuche = ref(null)   // ms, nur fuer diese Sitzung
const leisteZu = ref(false)     // Leiste per x weggeklickt (bis zur naechsten Version)

let gestartet = false
let einspielenAnSw = null       // von registerSW: schickt SKIP_WAITING
let registrierung = null
let registriert = null          // Promise<ServiceWorkerRegistration|null>
let registrierFehler = null     // bleibt stehen: ohne Service Worker kein Update
let laufendeSuche = null
let einspielenTimer = null

const neueId = () => Math.random().toString(36).slice(2, 8)

function ursacheVon(e) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline'
  if (e?.name === 'AbortError') return `keine Antwort nach ${ZEITLIMIT_MS / 1000} s`
  return e?.name || 'unbekannt'
}

function merkeFehler(text, e, ursache = ursacheVon(e)) {
  const id = neueId()
  fehler.value = { ursache, id }
  console.warn(`[FitTrack] [WARN] Update: ${text} (${ursache}) - ID ${id}`, e ?? '')
}

// Wartet hoechstens ZEITLIMIT_MS, damit eine haengende Suche nie alle
// weiteren blockiert
function mitZeitlimit(promise) {
  let timer
  const zeitlimit = new Promise((_, rej) => {
    timer = setTimeout(() => {
      const e = new Error('Zeitlimit')
      e.name = 'AbortError'
      rej(e)
    }, ZEITLIMIT_MS)
  })
  return Promise.race([promise, zeitlimit]).finally(() => clearTimeout(timer))
}

// Eine neue Version wird heruntergeladen: Phase zeigen, Ende beobachten
function beobachteDownload(reg) {
  const sw = reg?.installing
  if (!sw) return
  if (phase.value === 'ruhe' || phase.value === 'sucht') phase.value = 'laedt'
  sw.addEventListener('statechange', () => {
    // 'installed' meldet registerSW per onNeedRefresh (-> 'bereit').
    // Erstinstallation ohne alte Version: sie wird sofort aktiv, nichts wartet.
    if (sw.state === 'activated' && phase.value === 'laedt') phase.value = 'ruhe'
    if (sw.state === 'redundant' && phase.value === 'laedt') {
      phase.value = 'ruhe'
      merkeFehler('neue Version nicht vollstaendig geladen', null, 'Download abgebrochen')
    }
  })
}

async function holeOnlineVersion() {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ZEITLIMIT_MS)
  try {
    // Nie aus einem Zwischenspeicher: version.json liegt bewusst nicht im
    // Precache, no-store umgeht auch den HTTP-Cache des Browsers
    const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, {
      cache: 'no-store',
      signal: ctrl.signal
    })
    if (!r.ok) return null
    const daten = await r.json()
    return typeof daten?.version === 'string' ? daten.version : null
  } finally {
    clearTimeout(timer)
  }
}

async function frageServiceWorker() {
  if (!import.meta.env.PROD || !registriert) return
  const reg = await mitZeitlimit(registriert)
  if (!reg) return
  await mitZeitlimit(reg.update())
  beobachteDownload(reg)
}

// Sucht nach einer neuen Version. vonHand = Knopf in den Einstellungen.
export function suche({ vonHand = false } = {}) {
  if (laufendeSuche) return laufendeSuche
  if (phase.value === 'einspielen') return Promise.resolve()
  const jetzt = Date.now()
  if (!sollPruefen(letzteSuche.value, jetzt, vonHand)) return Promise.resolve()
  letzteSuche.value = jetzt
  if (phase.value === 'ruhe') phase.value = 'sucht'

  laufendeSuche = (async () => {
    const [version, sw] = await Promise.allSettled([holeOnlineVersion(), frageServiceWorker()])
    if (version.status === 'fulfilled') online.value = version.value ?? online.value
    if (phase.value === 'einspielen-fehler') {
      // Die Diagnose des gescheiterten Einspielens bleibt stehen
    } else if (sw.status === 'rejected') {
      merkeFehler('Suche fehlgeschlagen', sw.reason)
    } else if (version.status === 'rejected' && !registrierung) {
      // Ohne Service Worker (Entwicklung, alter Browser) zaehlt nur die Datei
      merkeFehler('version.json nicht lesbar', version.reason)
    } else {
      // Eine gescheiterte Registrierung darf keine spaetere Suche wegwischen
      fehler.value = registrierFehler
    }
    gesucht.value = true
    if (phase.value === 'sucht') phase.value = 'ruhe'
  })().finally(() => { laufendeSuche = null })
  return laufendeSuche
}

// Tipp auf "Aktualisieren": die wartende Version uebernimmt, registerSW
// laedt die Seite neu. Kommt nach EINSPIELEN_FRIST_MS kein Neuladen, sagt
// die App, was zu tun ist (ganz schliessen und neu oeffnen).
export async function einspielen() {
  if (phase.value !== 'bereit' && phase.value !== 'einspielen-fehler') return
  phase.value = 'einspielen'
  console.info('[FitTrack] [INFO] Update: neue Version wird eingespielt')
  clearTimeout(einspielenTimer)
  einspielenTimer = setTimeout(() => {
    if (phase.value !== 'einspielen') return
    phase.value = 'einspielen-fehler'
    merkeFehler('keine Uebernahme der neuen Version', null,
      `keine Uebernahme nach ${EINSPIELEN_FRIST_MS / 1000} s`)
  }, EINSPIELEN_FRIST_MS)
  try {
    await einspielenAnSw?.()
  } catch (e) {
    clearTimeout(einspielenTimer)
    phase.value = 'einspielen-fehler'
    merkeFehler('Einspielen fehlgeschlagen', e)
  }
}

export function leisteSchliessen() {
  leisteZu.value = true
}

// Einmal beim App-Start (App.vue). Registriert den Service Worker -- das
// erledigte vor v2.20.0 ein eingefuegtes registerSW.js.
export function starteAppUpdate() {
  if (gestartet) return
  gestartet = true

  let meldeRegistrierung
  registriert = new Promise(res => { meldeRegistrierung = res })
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) meldeRegistrierung(null)

  einspielenAnSw = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Auch fuer eine Version, die schon beim Start fertig geladen wartete
      phase.value = 'bereit'
      leisteZu.value = false
      fehler.value = null
      console.info('[FitTrack] [INFO] Update: neue Version liegt bereit')
    },
    onOfflineReady() {
      if (phase.value === 'laedt') phase.value = 'ruhe'
    },
    onRegisteredSW(_url, reg) {
      registrierung = reg || null
      if (reg) {
        reg.addEventListener('updatefound', () => beobachteDownload(reg))
        beobachteDownload(reg)
      }
      meldeRegistrierung(registrierung)
    },
    onRegisterError(e) {
      merkeFehler('Service Worker nicht registriert', e)
      registrierFehler = fehler.value
      meldeRegistrierung(null)
    }
  })

  suche()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') suche()
  })
  setInterval(() => {
    if (document.visibilityState === 'visible') suche()
  }, PRUEF_ABSTAND_MS)
}

const anzeige = computed(() => updateAnzeige({
  lokal: LOKAL,
  online: online.value,
  phase: phase.value,
  fehler: fehler.value,
  gesucht: gesucht.value
}))

export function useAppUpdate() {
  return {
    lokal: LOKAL,
    online,
    letzteSuche,
    leisteZu,
    anzeige,
    suche,
    einspielen,
    leisteSchliessen
  }
}
