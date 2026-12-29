// Sammelt alle Texte, die jemand in der App lesen oder hoeren kann: Text im
// Template, Attribute wie title und aria-label, dazu Texte im Skript.
// Nicht dabei: Kommentare, Protokollzeilen ("[FitTrack] ..."), Kennungen wie
// 'laeuft' oder `saetze_${id}`, Klassen und Importe. Benutzt von
// scripts/umlaute-test.mjs. Der Parser kommt mit Vue, kein eigenes Paket.
import fs from 'node:fs'
import path from 'node:path'
import { parse as parseVue } from '@vue/compiler-sfc'
import { parse as parseJs } from '@babel/parser'

const TEXT_ATTRIBUTE = new Set(['title', 'aria-label', 'placeholder', 'description', 'alt', 'label', 'text'])
const VERGLEICH = new Set(['===', '!==', '==', '!=', 'in'])

function* dateienIn(ordner) {
  for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
    const p = path.join(ordner, e.name)
    if (e.isDirectory()) yield* dateienIn(p)
    else if (/\.(vue|js)$/.test(e.name)) yield p
  }
}

// streng = im Skript: nur, was nach Text aussieht (Leerzeichen oder grosser
// Anfang). Im Template ({{ }}) ist jede Zeichenkette sichtbar, ausser sie
// wird verglichen oder ist ein Schluessel.
function ausJs(ast, ab, streng, melde) {
  const geh = (n, eltern, feld) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) { for (const x of n) geh(x, eltern, feld); return }
    if (n.type === 'ImportDeclaration') return
    if (n.type === 'StringLiteral') {
      const kennung = (eltern?.type === 'BinaryExpression' && VERGLEICH.has(eltern.operator)) ||
        (eltern?.type === 'SwitchCase' && feld === 'test') ||
        (eltern?.type === 'ObjectProperty' && feld === 'key') ||
        (eltern?.type === 'MemberExpression' && feld === 'property')
      if (!kennung && (!streng || /\s/.test(n.value) || /^[A-ZÄÖÜ]/.test(n.value))) melde(ab + n.start, ab + n.end, n.value)
      return
    }
    if (n.type === 'TemplateLiteral') {
      const ganz = n.quasis.map(q => q.value.cooked || '').join('|')
      if (!ganz.startsWith('[') && (!streng || /\s/.test(ganz) || /^[A-ZÄÖÜ]/.test(ganz))) {
        for (const q of n.quasis) melde(ab + q.start, ab + q.end, q.value.cooked || '')
      }
      geh(n.expressions, n, 'expressions')
      return
    }
    for (const k in n) if (k !== 'loc' && !/omments$/.test(k)) geh(n[k], n, k)
  }
  geh(ast.program, null, '')
}

export function sichtbareTexte(wurzel, ohne = []) {
  const treffer = []
  const dateien = [...dateienIn(path.join(wurzel, 'src')), path.join(wurzel, 'public', 'sw-custom.js'), path.join(wurzel, 'vite.config.js')]
  for (const datei of dateien) {
    const rel = path.relative(wurzel, datei).replace(/\\/g, '/')
    if (ohne.includes(rel)) continue
    const s = fs.readFileSync(datei, 'utf8')
    const melde = (start, ende, text) => {
      if (!text.trim() || /^\[(FitTrack|Fitness Tracker)\]/.test(text)) return
      treffer.push({ datei: rel, zeile: s.slice(0, start).split('\n').length, start, ende, text })
    }
    const js = (code, ab, streng) => ausJs(parseJs(code, { sourceType: 'module', errorRecovery: true }), ab, streng, melde)
    if (!datei.endsWith('.vue')) { js(s, 0, true); continue }

    const { descriptor: d } = parseVue(s)
    for (const b of [d.script, d.scriptSetup]) if (b) js(b.content, b.loc.start.offset, true)
    const geh = (n) => {
      if (n.type === 2) melde(n.loc.start.offset, n.loc.end.offset, n.content)
      if (n.type === 5) js(s.slice(n.content.loc.start.offset, n.content.loc.end.offset), n.content.loc.start.offset, false)
      for (const p of n.props || []) {
        if (p.type === 6 && p.value && TEXT_ATTRIBUTE.has(p.name)) melde(p.value.loc.start.offset, p.value.loc.end.offset, p.value.content)
        if (p.type === 7 && p.name === 'bind' && p.exp && TEXT_ATTRIBUTE.has(p.arg?.content)) {
          js(s.slice(p.exp.loc.start.offset, p.exp.loc.end.offset), p.exp.loc.start.offset, false)
        }
      }
      for (const k of n.children || []) geh(k)
    }
    if (d.template) for (const n of d.template.ast.children) geh(n)
  }
  return treffer
}
