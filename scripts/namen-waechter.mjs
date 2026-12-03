#!/usr/bin/env node
/*
 * Waechter: keine Vornamen und keine Konto-E-Mail im oeffentlichen Repo.
 *
 * Aufruf (aus der Projektwurzel oder einem Worktree):
 *   node ./scripts/namen-waechter.mjs                       alle versionierten und neuen
 *                                                           Dateien, dazu die Nachrichten
 *                                                           ungepushter Commits (Pruef-Gate)
 *   node ./scripts/namen-waechter.mjs --staged              nur der vorgemerkte Stand
 *                                                           (Git-Hook pre-commit)
 *   node ./scripts/namen-waechter.mjs --nachricht <datei>   eine Commit-Nachricht
 *                                                           (Git-Hook commit-msg)
 *
 * WOZU (V19, 03.12.2026): Das Repo ist oeffentlich. Am 27.11.2026 wurde die
 * Historie von den Vornamen der Nutzer bereinigt; vier Tage spaeter brachte
 * ein save-state sie ueber weitermachen.md zurueck. Seitdem prueft dieser
 * Waechter vor jedem Commit (.githooks/, eingeschaltet per
 * `git config --local core.hooksPath .githooks`) und im Pruef-Gate.
 *
 * QUELLEN (nie im Repo; beide im Hauptbaum, auch aus einem Worktree heraus
 * gefunden):
 *   - Vornamen aus CLAUDE.local.md, Zeilen "**userN** = <Vorname> ..."
 *   - Konto-E-Mail aus privat\firebase-konto.json
 * Fehlt eine Quelle, schlaegt der Waechter fehl: nie still durchwinken.
 * Die Ausgabe nennt nur "Vorname von userN" bzw. "Konto-E-Mail", nie den
 * Wert selbst.
 *
 * Ausgabe bewusst ohne Umlaute (Windows-Konsole).
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const git = (args, encoding = 'utf8') =>
  execFileSync('git', args, { encoding, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })

const BINAER = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff', '.woff2', '.ttf',
  '.pdf', '.zip', '.bundle', '.mp3', '.mp4', '.wav'])
const MAX_BYTES = 8 * 1024 * 1024

// Hauptbaum = Elternordner des gemeinsamen .git (in einem Worktree liegt dort
// nicht CLAUDE.local.md und nicht privat\)
function hauptbaum() {
  const common = git(['rev-parse', '--path-format=absolute', '--git-common-dir']).trim()
  return path.dirname(common)
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function ladeMuster(wurzel) {
  const fehler = []
  const muster = []
  const lokal = path.join(wurzel, 'CLAUDE.local.md')
  if (!fs.existsSync(lokal)) {
    fehler.push(`CLAUDE.local.md fehlt im Hauptbaum (${wurzel})`)
  } else {
    const text = fs.readFileSync(lokal, 'utf8')
    for (const m of text.matchAll(/\*\*(user\d+)\*\*\s*=\s*(\p{L}{2,})/gu)) {
      // Ganzes Wort, Gross-/Kleinschreibung zaehlt ("es gab" ist kein Name)
      muster.push({ etikett: `Vorname von ${m[1]}`, re: new RegExp(`(?<!\\p{L})${escape(m[2])}(?!\\p{L})`, 'u') })
    }
    if (!muster.length) fehler.push('CLAUDE.local.md nennt keine Vornamen (erwartet: "**userN** = Vorname")')
  }
  const konto = path.join(wurzel, 'privat', 'firebase-konto.json')
  if (!fs.existsSync(konto)) {
    fehler.push(`privat\\firebase-konto.json fehlt im Hauptbaum (${wurzel})`)
  } else {
    let email = null
    try { email = JSON.parse(fs.readFileSync(konto, 'utf8'))?.email || null } catch { /* unten gemeldet */ }
    if (!email) fehler.push('privat\\firebase-konto.json enthaelt keine "email"')
    else muster.push({ etikett: 'Konto-E-Mail', re: new RegExp(escape(email), 'i') })
  }
  return { muster, fehler }
}

function istBinaer(datei, inhalt) {
  if (BINAER.has(path.extname(datei).toLowerCase())) return true
  return inhalt.subarray(0, 8000).includes(0)
}

function pruefeText(ort, text, muster, funde) {
  const zeilen = text.split(/\r?\n/)
  zeilen.forEach((zeile, i) => {
    for (const m of muster) if (m.re.test(zeile)) funde.push(`${ort}:${i + 1}  ${m.etikett}`)
  })
}

function pruefeDatei(datei, inhalt, muster, funde) {
  if (!inhalt || inhalt.length > MAX_BYTES || istBinaer(datei, inhalt)) return
  pruefeText(datei, inhalt.toString('utf8'), muster, funde)
}

function main() {
  const args = process.argv.slice(2)
  const wurzel = hauptbaum()
  const { muster, fehler } = ladeMuster(wurzel)
  if (fehler.length) {
    console.error('[namen-waechter] Kann nicht pruefen:')
    for (const f of fehler) console.error(`  - ${f}`)
    process.exitCode = 1
    return
  }

  const funde = []
  let geprueft = 0
  const iNachricht = args.indexOf('--nachricht')
  if (iNachricht >= 0) {
    const datei = args[iNachricht + 1]
    if (!datei || !fs.existsSync(datei)) {
      console.error('[namen-waechter] --nachricht braucht eine vorhandene Datei')
      process.exitCode = 1
      return
    }
    const text = fs.readFileSync(datei, 'utf8').split(/\r?\n/).filter(z => !z.startsWith('#')).join('\n')
    pruefeText('Commit-Nachricht', text, muster, funde)
    geprueft = 1
  } else if (args.includes('--staged')) {
    const liste = git(['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR']).split('\0').filter(Boolean)
    for (const datei of liste) {
      pruefeDatei(datei, git(['show', `:${datei}`], 'buffer'), muster, funde)
      geprueft++
    }
  } else {
    const liste = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0').filter(Boolean)
    for (const datei of [...new Set(liste)]) {
      if (!fs.existsSync(datei) || fs.statSync(datei).isDirectory()) continue
      pruefeDatei(datei, fs.readFileSync(datei), muster, funde)
      geprueft++
    }
    // Nachrichten der Commits, die noch nicht auf GitHub liegen
    let ungepusht = ''
    try { ungepusht = git(['log', '@{u}..HEAD', '--format=%h%x00%B%x1e']) } catch { /* kein Upstream */ }
    for (const eintrag of ungepusht.split('\x1e').map(e => e.trim()).filter(Boolean)) {
      const [hash, text] = eintrag.split('\0')
      pruefeText(`Nachricht ${hash}`, text || '', muster, funde)
    }
  }

  if (funde.length) {
    console.error('[namen-waechter] Personenbezogene Daten gefunden — das Repo ist oeffentlich:')
    for (const f of funde) console.error(`  ${f}`)
    console.error('  Durch user1-3 bzw. FITNESS-KONTO@BEISPIEL.DE ersetzen (CLAUDE.md, "Dieses Repo ist OEFFENTLICH").')
    process.exitCode = 1
    return
  }
  console.log(`[namen-waechter] ${geprueft} Datei(en) geprueft, keine Vornamen, keine Konto-E-Mail.`)
}

main()
