import { ref, computed } from 'vue'
import { db } from '../db/dexie.js'
import { syncZustand, zaehleAusstehend } from '../utils/syncAnzeige.js'

// Firebase APIs + instances are loaded lazily in initSync() so the Firebase SDK
// is code-split out of the main bundle. Until that runs these stay null and the
// push* helpers below no-op (they guard on `fb`).
let fb = null
let firestore = null
let auth = null

// Collections we sync. Each entry describes a Dexie table + its primary key field.
// For most tables the key field is `id`, but `meta` uses `key`.
const SYNCED = [
  { name: 'exercises', keyField: 'id' },
  { name: 'plans', keyField: 'id' },
  { name: 'trainingDays', keyField: 'id' },
  { name: 'workoutLogs', keyField: 'id' },
  { name: 'setLogs', keyField: 'id' },
  { name: 'runPlans', keyField: 'id' },
  { name: 'runSessions', keyField: 'id' },
  { name: 'exerciseNotes', keyField: 'id' },
  { name: 'meta', keyField: 'key' }
]

// Reactive state for UI. Regeln und Texte: utils/syncAnzeige.js (v2.22.0).
// 'auth-required' = no signed-in account; sync is paused until login (Settings).
const phase = ref('idle') // 'idle' | 'connecting' | 'auth-required' | 'sitzung' | 'error'
const browserOnline = ref(typeof navigator === 'undefined' || navigator.onLine !== false)
// Je Sammlung, was Firestore zuletzt meldete: { vomServer, wartend: [ids] }.
// `wartend` ueberlebt einen Neustart — Firestore merkt sich unbestaetigte
// Schreibvorgaenge selbst auf dem Handy.
const sammlungsStand = ref({})
const queueEintraege = ref([])

export const syncStatus = computed(() => syncZustand({
  phase: phase.value,
  browserOnline: browserOnline.value,
  // +1: neben den SYNCED-Sammlungen laeuft der Listener fuer `deletions`
  vomServer: Object.values(sammlungsStand.value).filter(s => s.vomServer).length === SYNCED.length + 1
}))
// Nur Zeiten, zu denen der Server wirklich geantwortet hat
export const lastSyncAt = ref(null)
export const authUserEmail = ref(null)
// Aenderungen, die noch nicht in der Cloud sind (0 = nichts wartet)
export const pendingPushCount = computed(() => zaehleAusstehend(
  Object.fromEntries(Object.entries(sammlungsStand.value).map(([name, s]) => [name, s.wartend])),
  queueEintraege.value
))
// Vergleich Handy <-> Cloud: 'offen' | 'laeuft' | 'fertig' | 'fehler'
export const abgleichStand = ref('offen')
// Letzter Fehler beim Hochladen oder Abgleichen: { ursache, id } oder null
export const syncFehler = ref(null)

let initialized = false
let sessionStarted = false
// Bis Firebase die gespeicherte Anmeldung geladen hat (ohne Netz bis zu
// mehreren Sekunden), kommt Gespeichertes in die Queue statt ins Leere
let anmeldungKlar = false
const unsubscribers = []

function merkeFehler(text, err) {
  const ursache = err?.code || err?.name || 'unbekannt'
  const id = Math.random().toString(36).slice(2, 8)
  syncFehler.value = { ursache, id }
  console.error(`[FitTrack] [ERROR] Sync: ${text} (${ursache}) - ID ${id}`, err)
}

// Haelt je Sammlung fest, ob der Stand vom Server ist und was noch wartet
function merkeStand(name, snapshot) {
  const wartend = []
  if (snapshot.metadata.hasPendingWrites) {
    snapshot.forEach((d) => { if (d.metadata.hasPendingWrites) wartend.push(d.id) })
  }
  const vomServer = !snapshot.metadata.fromCache
  sammlungsStand.value = { ...sammlungsStand.value, [name]: { vomServer, wartend } }
  if (vomServer) lastSyncAt.value = new Date()
}

// Strip Vue reactive proxies + ensure no undefined values (Firestore rejects them)
function toPlain(obj) {
  return JSON.parse(JSON.stringify(obj))
}

// Determine if remote version should overwrite local.
// Returns true if remote should win (apply it), false if local is newer/equal.
// Handles missing timestamps defensively so a ghost remote without updatedAt
// can't overwrite a local record.
function shouldApplyRemote(local, remote) {
  if (!local) return true
  const lt = local.updatedAt || local.createdAt || null
  const rt = remote.updatedAt || remote.createdAt || null
  // If remote has no timestamp, never let it win.
  if (!rt) return false
  // If local has no timestamp, remote wins (fills in missing data).
  if (!lt) return true
  // Otherwise lexicographic ISO-string compare: apply on equal-or-newer.
  return rt >= lt
}

async function applyRemoteChange(tableName, keyField, change) {
  const table = db[tableName]
  if (!table) return
  const remoteData = change.doc.data()
  const remoteKey = change.doc.id

  if (change.type === 'removed') {
    await table.delete(remoteKey)
    return
  }

  // Zombie-Schutz: Wurde der Datensatz hier geloescht (Tombstone) und die
  // Remote-Kopie ist nicht neuer als die Loeschung, ignorieren wir sie und
  // raeumen sie in der Cloud gleich mit weg (self-healing gegen Altbestaende
  // von Geraeten ohne Tombstone-Logik). Ist die Remote-Kopie NEUER, wurde der
  // Datensatz nach der Loeschung bewusst neu angelegt -> Tombstone aufheben.
  const tombstone = await db.deletions.get(`${tableName}:${remoteKey}`)
  if (tombstone) {
    const rt = remoteData.updatedAt || remoteData.createdAt || null
    if (!rt || rt <= tombstone.deletedAt) {
      if (fb && auth?.currentUser) {
        fb.deleteDoc(fb.doc(firestore, tableName, remoteKey)).catch(() => {})
      }
      return
    }
    await db.deletions.delete(tombstone.id)
  }

  // added or modified
  const local = await table.get(remoteKey)
  if (!shouldApplyRemote(local, remoteData)) return

  // Ensure the key field matches the document ID
  const record = { ...remoteData, [keyField]: remoteKey }
  await table.put(record)
}

// Apply a tombstone that arrived from the cloud: delete the local record and
// remember the tombstone so reconcile never re-uploads the record.
async function applyTombstone(t) {
  if (!t?.collection || !t?.recordId) return
  const table = db[t.collection]
  if (table) await table.delete(t.recordId)
  await db.deletions.put({
    id: t.id || `${t.collection}:${t.recordId}`,
    collection: t.collection,
    recordId: t.recordId,
    deletedAt: t.deletedAt || new Date().toISOString()
  })
}

async function handleDeletionsSnapshot(snapshot) {
  merkeStand('deletions', snapshot)
  const touched = new Set()
  for (const change of snapshot.docChanges()) {
    if (change.type === 'removed') continue
    try {
      const t = change.doc.data()
      await applyTombstone(t)
      if (t?.collection) touched.add(t.collection)
    } catch (err) {
      console.error(`[sync] tombstone apply failed for ${change.doc.id}:`, err)
    }
  }
  for (const collection of touched) {
    window.dispatchEvent(
      new CustomEvent('fitness-sync-changed', { detail: { collection } })
    )
  }
}

async function handleSnapshot(tableName, keyField, snapshot) {
  merkeStand(tableName, snapshot)
  // docChanges() laesst reine Zustandswechsel (Netz weg, Schreiben bestaetigt)
  // aus — dann gibt es nichts zu uebernehmen und nichts neu zu laden
  const changes = snapshot.docChanges()
  if (changes.length === 0) return
  for (const change of changes) {
    try {
      await applyRemoteChange(tableName, keyField, change)
    } catch (err) {
      console.error(`[sync] apply failed for ${tableName}/${change.doc.id}:`, err)
    }
  }
  // Notify stores to reload reactive state from Dexie
  window.dispatchEvent(
    new CustomEvent('fitness-sync-changed', { detail: { collection: tableName } })
  )
}

// Sync tombstones both ways BEFORE reconciling records: pull remote deletions
// (and apply them locally), push local deletions the cloud doesn't know yet
// (and delete their target docs remotely).
async function reconcileDeletions() {
  const remoteSnap = await fb.getDocs(fb.collection(firestore, 'deletions'))
  const remoteIds = new Set()
  const remoteTombs = []
  remoteSnap.forEach((d) => {
    remoteIds.add(d.id)
    remoteTombs.push(d.data())
  })

  for (const t of remoteTombs) {
    try {
      await applyTombstone(t)
    } catch (err) {
      console.error('[sync] applying remote tombstone failed:', err)
    }
  }

  const locals = await db.deletions.toArray()
  for (const t of locals) {
    if (remoteIds.has(t.id)) continue
    try {
      await fb.setDoc(fb.doc(firestore, 'deletions', t.id), toPlain(t))
      await fb.deleteDoc(fb.doc(firestore, t.collection, t.recordId))
    } catch (err) {
      console.error('[sync] pushing local tombstone failed:', err)
    }
  }
}

// Push all local records of a collection that don't have a remote counterpart,
// or whose updatedAt is newer than the remote copy. Tombstoned records are
// never pushed (that's what caused deleted data to "resurrect").
async function reconcileCollection(tableName, keyField) {
  const table = db[tableName]
  if (!table) return
  const locals = await table.toArray()
  if (locals.length === 0) return

  const tombstoned = new Set(
    (await db.deletions.where('collection').equals(tableName).toArray()).map((t) => t.recordId)
  )

  // Fetch remote once
  const remoteSnap = await fb.getDocs(fb.collection(firestore, tableName))
  const remoteMap = new Map()
  remoteSnap.forEach((d) => remoteMap.set(d.id, d.data()))

  for (const local of locals) {
    const id = local[keyField]
    if (!id) continue
    if (tombstoned.has(String(id))) continue
    const remote = remoteMap.get(id)
    if (!remote) {
      // Not in cloud yet — push it
      await fb.setDoc(fb.doc(firestore, tableName, String(id)), toPlain(local))
    } else {
      // Compare timestamps; push local if strictly newer.
      const lt = local.updatedAt || local.createdAt || null
      const rt = remote.updatedAt || remote.createdAt || null
      if (lt && (!rt || lt > rt)) {
        await fb.setDoc(fb.doc(firestore, tableName, String(id)), toPlain(local))
      }
    }
  }
}

export async function initSync() {
  if (initialized) return
  initialized = true
  phase.value = 'connecting'
  updateQueueStand()

  try {
    // Lazily load Firebase (code-split out of the main bundle) plus the APIs we use.
    const [{ initFirebase }, authMod, fsMod] = await Promise.all([
      import('../db/firebase.js'),
      import('firebase/auth'),
      import('firebase/firestore')
    ])
    const instances = await initFirebase()
    firestore = instances.firestore
    auth = instances.auth
    fb = {
      signInWithEmailAndPassword: authMod.signInWithEmailAndPassword,
      onAuthStateChanged: authMod.onAuthStateChanged,
      signOut: authMod.signOut,
      collection: fsMod.collection,
      doc: fsMod.doc,
      setDoc: fsMod.setDoc,
      deleteDoc: fsMod.deleteDoc,
      onSnapshot: fsMod.onSnapshot,
      getDocs: fsMod.getDocs,
      getDocsFromServer: fsMod.getDocsFromServer
    }

    // Sync runs only for a signed-in email/password account (the shared
    // fitness account). Anonymous sessions from older app versions are
    // signed out so those devices land on the login form in Settings.
    fb.onAuthStateChanged(auth, (user) => {
      anmeldungKlar = true
      if (user && user.isAnonymous) {
        fb.signOut(auth).catch(() => {})
        return
      }
      if (user) {
        authUserEmail.value = user.email
        startSyncSession()
      } else {
        authUserEmail.value = null
        stopListeners()
        phase.value = 'auth-required'
      }
    })
  } catch (err) {
    merkeFehler('Start fehlgeschlagen', err)
    phase.value = 'error'
  }
}

// Sign in with the shared account. Errors bubble up to the caller (Settings
// UI shows them); onAuthStateChanged then starts the sync session.
export async function signIn(email, password) {
  if (!fb || !auth) throw new Error('Sync ist noch nicht initialisiert')
  await fb.signInWithEmailAndPassword(auth, email, password)
}

export async function signOutSync() {
  if (!fb || !auth) return
  await fb.signOut(auth)
}

// Start listeners + reconcile once a user is signed in. Guarded so a repeated
// auth event (e.g. token refresh) doesn't register duplicate listeners.
function startSyncSession() {
  if (sessionStarted) return
  sessionStarted = true
  phase.value = 'sitzung'

  // includeMetadataChanges: die Listener melden auch "Netz weg/wieder da" und
  // "Schreiben bestaetigt" — davon leben Status und Zahl in den Einstellungen.
  const optionen = { includeMetadataChanges: true }

  // Tombstones first: the deletions listener keeps deletes flowing in live.
  const unsubDeletions = fb.onSnapshot(
    fb.collection(firestore, 'deletions'),
    optionen,
    (snap) => handleDeletionsSnapshot(snap),
    (err) => {
      merkeFehler('Listener fuer deletions', err)
      phase.value = 'error'
    }
  )
  unsubscribers.push(unsubDeletions)

  // Set up real-time listeners for each collection.
  // The first firing delivers the current Firestore state.
  for (const { name, keyField } of SYNCED) {
    const unsub = fb.onSnapshot(
      fb.collection(firestore, name),
      optionen,
      (snap) => handleSnapshot(name, keyField, snap),
      (err) => {
        merkeFehler(`Listener fuer ${name}`, err)
        phase.value = 'error'
      }
    )
    unsubscribers.push(unsub)
  }

  // Reconcile in background; don't block status update.
  gleicheAb()
}

// Order matters: tombstones first (so reconcileCollection skips deleted
// records), then records, then retry anything still parked in the queue.
// Laufen zwei Abgleiche zugleich (Start und Import), zaehlt der letzte.
let abgleichNr = 0
async function gleicheAb() {
  const nr = ++abgleichNr
  abgleichStand.value = 'laeuft'
  try {
    await reconcileDeletions()
    await Promise.all(SYNCED.map(({ name, keyField }) => reconcileCollection(name, keyField)))
    if (nr === abgleichNr) abgleichStand.value = 'fertig'
  } catch (err) {
    merkeFehler('Abgleich abgebrochen', err)
    if (nr === abgleichNr) abgleichStand.value = 'fehler'
  }
  // Auch nach einem abgebrochenen Abgleich: die Queue steht fuer sich
  await flushQueue()
}

function stopListeners() {
  for (const unsub of unsubscribers) unsub()
  unsubscribers.length = 0
  sessionStarted = false
  sammlungsStand.value = {}
  abgleichStand.value = 'offen'
  syncFehler.value = null
}

// Push a single record (add or update) to Firestore.
// Called by stores after every successful local Dexie write.
// Failures land in the persistent retry queue (visible in Settings) instead
// of silently disappearing; not-signed-in is covered by reconcile on login.
// Ohne Netz ist das KEIN Fehler: Firestore legt den Schreibvorgang auf dem
// Handy ab, und das await kehrt erst mit Netz zurueck — darum nie in der
// Oberflaeche auf pushRecord warten.
export async function pushRecord(collectionName, id, data) {
  if (!id) return
  if (!anmeldungKlar) return enqueueRetry(collectionName, String(id), 'set')
  if (!fb || !auth?.currentUser) return
  try {
    await fb.setDoc(fb.doc(firestore, collectionName, String(id)), toPlain(data))
    lastSyncAt.value = new Date()
    if (queueEintraege.value.length > 0) flushQueue()
  } catch (err) {
    merkeFehler(`Hochladen von ${collectionName}/${id}`, err)
    await enqueueRetry(collectionName, String(id), 'set')
  }
}

// Delete a record: write a local tombstone FIRST (works offline), then push
// the tombstone + delete the remote doc. The tombstone prevents other devices
// from re-uploading the record via reconcile ("resurrection").
// Fertig ist der Aufruf, sobald der lokale Merker steht. Die Cloud laeuft im
// Hintergrund weiter: ohne Netz kehrt ein Schreibvorgang nicht zurueck, und
// "Rueckgaengig" sowie Loeschen im Laufplan blieben haengen (bis v2.21).
export async function pushDelete(collectionName, id) {
  if (!id) return
  const tombstone = {
    id: `${collectionName}:${id}`,
    collection: collectionName,
    recordId: String(id),
    deletedAt: new Date().toISOString()
  }
  try {
    await db.deletions.put(tombstone)
  } catch (err) {
    console.error(`[sync] tombstone write failed for ${tombstone.id}:`, err)
  }

  if (!fb || !auth?.currentUser) return // reconcileDeletions pusht nach Login
  loescheInCloud(tombstone)
}

// Merker und Loeschung sofort nacheinander absetzen, nicht erst nach der
// Bestaetigung: Firestore haelt die Reihenfolge ein, und beide ueberleben so
// auch einen Neustart ohne Netz.
async function loescheInCloud(tombstone) {
  const { collection, recordId } = tombstone
  try {
    await Promise.all([
      fb.setDoc(fb.doc(firestore, 'deletions', tombstone.id), toPlain(tombstone)),
      fb.deleteDoc(fb.doc(firestore, collection, recordId))
    ])
    lastSyncAt.value = new Date()
  } catch (err) {
    merkeFehler(`Loeschen von ${collection}/${recordId}`, err)
    await enqueueRetry(collection, recordId, 'delete')
  }
}

// Bulk delete helper.
export async function pushBulkDelete(collectionName, ids) {
  for (const id of ids) {
    await pushDelete(collectionName, id)
  }
}

// ---------------------------------------------------------------------------
// Retry queue: failed pushes persist in the (Dexie) syncQueue table and are
// retried on session start, when the browser comes back online, and after the
// next successful push. Settings zeigt die Zahl (zusammen mit dem, was bei
// Firestore selbst wartet) und einen Fehler in Rot.
// ---------------------------------------------------------------------------

let flushing = false

async function enqueueRetry(collectionName, recordId, op) {
  try {
    await db.syncQueue.add({ collection: collectionName, recordId, op, timestamp: Date.now() })
  } catch (err) {
    console.error('[sync] enqueue failed:', err)
  }
  await updateQueueStand()
}

async function updateQueueStand() {
  try {
    queueEintraege.value = await db.syncQueue.toArray()
  } catch (err) {
    console.error('[FitTrack] [ERROR] Sync: Warteschlange nicht lesbar', err)
  }
}

// Work through the retry queue in order. Records are re-read from Dexie at
// flush time so we always push the latest state (no stale snapshots).
// Immer der aelteste zuerst und frisch gelesen: ohne Netz haengt der erste, und
// was bis dahin dazukommt (Quick-Log), geht im selben Durchlauf mit.
export async function flushQueue() {
  await updateQueueStand() // auch der Service Worker schreibt hinein
  if (flushing || !fb || !auth?.currentUser) return
  flushing = true
  try {
    for (;;) {
      const item = await db.syncQueue.orderBy('id').first()
      if (!item) break
      try {
        if (item.op === 'delete') {
          const t = await db.deletions.get(`${item.collection}:${item.recordId}`)
          if (t) await fb.setDoc(fb.doc(firestore, 'deletions', t.id), toPlain(t))
          await fb.deleteDoc(fb.doc(firestore, item.collection, item.recordId))
        } else {
          const table = db[item.collection]
          const record = table ? await table.get(item.recordId) : null
          if (record) {
            await fb.setDoc(fb.doc(firestore, item.collection, item.recordId), toPlain(record))
          }
          // Record inzwischen geloescht -> nichts zu pushen, Eintrag verwerfen
        }
        await db.syncQueue.delete(item.id)
        await updateQueueStand()
        lastSyncAt.value = new Date()
      } catch (err) {
        merkeFehler('Nachholen fehlgeschlagen', err)
        break // Reihenfolge wahren; naechster Trigger versucht es erneut
      }
    }
  } finally {
    flushing = false
    await updateQueueStand()
  }
  // Alles nachgeholt: ein frueherer Fehler beim Hochladen ist erledigt
  if (queueEintraege.value.length === 0 && abgleichStand.value !== 'fehler' && phase.value !== 'error') {
    syncFehler.value = null
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    browserOnline.value = true
    flushQueue()
  })
  window.addEventListener('offline', () => { browserOnline.value = false })
}

// Alle Uebungen direkt vom Server — nie aus dem Zwischenspeicher, der auf
// einem frischen Geraet leer ist. Wirft ohne Anmeldung oder ohne Netz.
// Grund: "Standard-Uebungen laden" hat am 27.09.2026 auf einem Handy, das die
// Cloud noch nicht kannte, alle Standard-Uebungen doppelt angelegt.
export async function holeCloudUebungen() {
  if (!fb || !auth?.currentUser) throw new Error('nicht angemeldet')
  const snap = await fb.getDocsFromServer(fb.collection(firestore, 'exercises'))
  const out = []
  snap.forEach((d) => out.push({ ...d.data(), id: d.id }))
  return out
}

// Full re-reconcile on demand, e.g. after a backup import brought in local
// data the cloud doesn't know yet. No-op when not signed in (login triggers
// the same reconcile anyway).
export async function resyncAll() {
  if (!fb || !auth?.currentUser) return
  await gleicheAb()
}

export function stopSync() {
  stopListeners()
  initialized = false
  fb = null
  anmeldungKlar = false
  phase.value = 'idle'
}
