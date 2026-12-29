#!/usr/bin/env node
/*
 * Waechter fuer echte Umlaute (I16, v2.23.2): Was jemand in der App liest,
 * schreibt "Übung", nicht "Uebung". Kommentare, Protokollzeilen und
 * Kennungen ('laeuft', saetze_user1) bleiben ohne Umlaute.
 *
 * Aufruf (Windows PowerShell):  node .\scripts\umlaute-test.mjs
 * Exit 0 = gruen, Exit 1 = mindestens eine Stelle.
 * Schlaegt er bei einem richtigen Wort an ("Mauer"), gehoert es in ERLAUBT.
 */
import { fileURLToPath } from 'node:url'
import { sichtbareTexte } from './lib/sichtbare-texte.mjs'

// Woerter, in denen ae/oe/ue richtig ist (Wortanfang, klein geschrieben)
const ERLAUBT = /^(neu|aktuel|individuel|dauer|zuerst|enqueue)/
const OHNE_ESZETT = /(schliess|liess|gross|groess|ausser|draussen|heiss|fuss|strasse|weiss|gemaess|stoss|spass)/
// Texte dieser Dateien sieht nur, wer die Skripte am PC startet
const NUR_AM_PC = ['src/utils/uebungsDubletten.js', 'src/utils/gewichtProSeite.js', 'src/utils/standardAbgleich.js']

const falsch = (wort) => {
  const w = wort.toLowerCase()
  return (/[aou]e/.test(w) && !ERLAUBT.test(w)) || OHNE_ESZETT.test(w)
}

let fehler = 0
for (const [wort, erwartet] of [['Uebung', true], ['naechsten', true], ['schliessen', true], ['Übung', false],
  ['neue', false], ['aktuell', false], ['dauerhaft', false], ['passt', false]]) {
  if (falsch(wort) !== erwartet) { fehler++; console.log(`  ROT  Selbsttest "${wort}"`) }
}
const texte = sichtbareTexte(fileURLToPath(new URL('..', import.meta.url)), NUR_AM_PC)
// Findet der Sammler fast nichts, waere "kein Fund" wertlos
if (texte.length < 500) { fehler++; console.log(`  ROT  nur ${texte.length} Texte gefunden, der Sammler greift nicht`) }
for (const t of texte) {
  const woerter = (t.text.match(/[A-Za-zÄÖÜäöüß]+/g) || []).filter(falsch)
  if (woerter.length) { fehler++; console.log(`  ROT  ${t.datei}:${t.zeile}  ${[...new Set(woerter)].join(', ')}`) }
}
console.log(fehler ? `umlaute-test: ${fehler} ROT` : `umlaute-test: ${texte.length} Texte gruen`)
process.exitCode = fehler ? 1 : 0
