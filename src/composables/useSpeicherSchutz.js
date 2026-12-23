// Bittet den Browser, die Trainingsdaten auch bei vollem Handy-Speicher nicht
// wegzuraeumen (v2.22.0). Ohne diese Bitte darf Chrome die Datenbank einer
// Web-App loeschen, wenn der Platz knapp wird — bitter, solange Saetze aus
// dem Flugmodus noch nicht in der Cloud sind. Chrome entscheidet ohne
// Rueckfrage, bei installierten Apps in der Regel mit Ja.
import { ref } from 'vue'

export const speicherSchutz = ref('unbekannt') // 'geschuetzt' | 'ungeschuetzt' | 'unbekannt'

export async function sichereSpeicher() {
  try {
    const speicher = navigator.storage
    if (!speicher?.persist || !speicher?.persisted) return
    const ja = (await speicher.persisted()) || (await speicher.persist())
    speicherSchutz.value = ja ? 'geschuetzt' : 'ungeschuetzt'
    if (!ja) console.info('[FitTrack] [INFO] Speicher: dauerhafte Ablage nicht gewaehrt')
  } catch (err) {
    console.warn('[FitTrack] [WARN] Speicher: dauerhafte Ablage nicht pruefbar', err)
  }
}
