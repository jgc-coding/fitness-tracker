import { ref, onBeforeUnmount } from 'vue'
import { zielNachKante, versatz } from '../utils/planReihenfolge.js'

// Halten und ziehen, um eine Liste umzusortieren (v2.23.0). Derselbe Ablauf
// wie in PlanningView.vue (dort seit 27.09.2026 fest eingebaut), hier als
// Baustein: Finger auf den Griff, kurz still halten (Vibrieren), ziehen,
// loslassen. Bewegt sich der Finger vorher, ist es Scrollen oder Wischen, und
// nichts passiert.
//
// Touch- und Maus-Events, KEINE Pointer-Events: nur ein nicht-passiver
// touchmove kann das Scrollen der Seite stoppen. Bewusst kein `touch-action:
// none` am Griff — die Griffe liegen rechts untereinander, genau dort scrollt
// der Daumen. Zielplatz und Platzmachen: utils/planReihenfolge.js.
//
// Aufruf:
//   const { ziehen, start, stil, istGezogen, onKontextmenue } =
//     useZiehSortieren({ eintrag: '.exercise-card', onLosgelassen, onVerschoben })
//   eintrag        CSS-Auswahl eines Listeneintrags (Geschwister = die Liste)
//   onVerschoben   (von, nach) — nur, wenn sich der Platz geaendert hat
//   onLosgelassen  nach jedem Anheben, auch ohne Platzwechsel (Nachklick)
const WACKEL_PX = 10
const RAND_PX = 70
const RAND_TEMPO = 10

function punkt(e) {
  const t = e.touches?.[0] || e.changedTouches?.[0]
  return t ? { x: t.clientX, y: t.clientY } : { x: e.clientX, y: e.clientY }
}

// Gescrollt wird nicht das Fenster, sondern .app-main (App.vue)
function scrollBehaelter(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY
    if (oy === 'auto' || oy === 'scroll') return n
  }
  return document.scrollingElement || document.documentElement
}

export function useZiehSortieren({ eintrag, onVerschoben, onLosgelassen, haltenMs = 300 }) {
  // { von, nach, dy, hoehe, oben, unten, mitten, startY, scrollStart } solange
  // gezogen wird; oben/unten = Kanten des gezogenen Eintrags beim Anheben
  const ziehen = ref(null)
  let halten = null // { idx, x, y, el, timer }
  let letztesY = 0
  let scroller = null
  let randSchleife = null

  function start(e, idx) {
    if (ziehen.value || halten) return
    if (e.type === 'mousedown') {
      if (e.button !== 0) return
      // Kein Markieren von Text und kein "Bild wegziehen" des Browsers: hebt
      // sich die Karte, liegt sonst ein Bild unter dem Zeiger, und Chrome
      // bricht die Mausbewegung ab. Ein click kommt trotzdem.
      e.preventDefault()
    }
    const el = e.currentTarget.closest(eintrag)
    if (!el) return
    const p = punkt(e)
    halten = { idx, x: p.x, y: p.y, el, timer: setTimeout(hebeAn, haltenMs) }
    letztesY = p.y
    window.addEventListener('touchmove', onBewegung, { passive: false })
    window.addEventListener('touchend', onLoslassen)
    window.addEventListener('touchcancel', onAbbruch)
    window.addEventListener('mousemove', onBewegung)
    window.addEventListener('mouseup', onLoslassen)
  }

  function hebeAn() {
    const h = halten
    if (!h) return
    h.timer = null
    const liste = [...h.el.parentElement.children].filter(c => c.matches(eintrag))
    if (!h.el.isConnected || liste[h.idx] !== h.el) return beende()
    scroller = scrollBehaelter(h.el)
    const oben = scroller.scrollTop
    const rects = liste.map(g => g.getBoundingClientRect())
    // Eintrag samt Abstand zum naechsten: genau so viel Platz wird frei
    const nachbar = h.idx + 1 < rects.length ? h.idx : h.idx - 1
    const abstand = nachbar >= 0 ? rects[nachbar + 1].top - rects[nachbar].bottom : 0
    ziehen.value = {
      von: h.idx,
      nach: h.idx,
      dy: 0,
      hoehe: rects[h.idx].height + abstand,
      // Im Inhalt gemessen, damit Mitscrollen nichts verschiebt
      oben: rects[h.idx].top + oben,
      unten: rects[h.idx].bottom + oben,
      mitten: rects.map(r => r.top + oben + r.height / 2),
      startY: h.y,
      scrollStart: oben
    }
    try { navigator.vibrate?.(30) } catch { /* Vibrieren ist nur ein Hinweis */ }
    randSchleife = requestAnimationFrame(randScroll)
  }

  function folgeFinger() {
    const z = ziehen.value
    if (!z) return
    z.dy = letztesY - z.startY + (scroller.scrollTop - z.scrollStart)
    z.nach = zielNachKante(z.mitten, z.oben + z.dy, z.unten + z.dy, z.von)
  }

  function onBewegung(e) {
    const p = punkt(e)
    if (!ziehen.value) {
      if (halten && Math.hypot(p.x - halten.x, p.y - halten.y) > WACKEL_PX) beende()
      return
    }
    if (e.cancelable) e.preventDefault() // Seite scrollt nicht mit dem Finger
    letztesY = p.y
    folgeFinger()
  }

  // Am Rand scrollt die Seite mit; unten liegt die Navigationsleiste ueber dem Inhalt
  function randScroll() {
    if (!ziehen.value) return
    const box = scroller.getBoundingClientRect()
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 0
    const oben = Math.max(box.top, 0)
    const unten = Math.min(box.bottom, window.innerHeight) - nav
    const tempo = letztesY < oben + RAND_PX ? -RAND_TEMPO : letztesY > unten - RAND_PX ? RAND_TEMPO : 0
    if (tempo) {
      scroller.scrollTop += tempo
      folgeFinger()
    }
    randSchleife = requestAnimationFrame(randScroll)
  }

  // Alles zuruecksetzen; gibt den letzten Zieh-Stand zurueck
  function beende() {
    if (halten?.timer) clearTimeout(halten.timer)
    halten = null
    if (randSchleife) cancelAnimationFrame(randSchleife)
    randSchleife = null
    window.removeEventListener('touchmove', onBewegung)
    window.removeEventListener('touchend', onLoslassen)
    window.removeEventListener('touchcancel', onAbbruch)
    window.removeEventListener('mousemove', onBewegung)
    window.removeEventListener('mouseup', onLoslassen)
    const z = ziehen.value
    ziehen.value = null
    return z
  }

  function onLoslassen() {
    const z = beende()
    if (!z) return
    onLosgelassen?.()
    if (z.von !== z.nach) onVerschoben(z.von, z.nach)
  }

  function onAbbruch() {
    if (beende()) onLosgelassen?.()
  }

  function istGezogen(idx) {
    return ziehen.value?.von === idx
  }

  function stil(idx) {
    const z = ziehen.value
    if (!z) return null
    if (idx === z.von) return { transform: `translateY(${z.dy}px)` }
    return { transform: `translateY(${versatz(idx, z.von, z.nach, z.hoehe)}px)`, transition: 'transform 0.15s ease' }
  }

  // Android zeigt bei langem Druck sonst das Kontextmenue
  function onKontextmenue(e) {
    if (halten || ziehen.value) e.preventDefault()
  }

  onBeforeUnmount(beende)

  return { ziehen, start, stil, istGezogen, onKontextmenue }
}
