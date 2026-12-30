// Standardliste der Uebungen: was "Standard-Uebungen laden" (Einstellungen)
// anlegt, sofern eine Uebung gleichen Namens noch fehlt (Vergleich ohne
// Gross-/Kleinschreibung). Namen stehen EXAKT wie in der App, inklusive
// Anfuehrungszeichen und Doppelpunkten — der Bild-Vertrag in
// scripts/uebungsbilder-matching-test.mjs prueft, dass jede hier genannte
// Uebung ein Bild findet.
//
// Reines JS ohne Vite-Eigenheiten: die App (SettingsView), der Vertragstest
// und scripts/uebungen-cloud.mjs (Abgleich mit dem echten Bestand in der
// Cloud) lesen dieselbe Liste.
//
// NEUE Uebung hier eintragen: nach dem Release legt Claude sie per
// scripts/uebungen-anlegen.mjs direkt in der Cloud an (seit 03.12.2026),
// niemand muss mehr in die Einstellungen.
export const STANDARD_UEBUNGEN = [
  // Legs
  { name: 'Hack Squat', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'Leg Press', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'Leg curl', muscleGroup: 'legs', equipment: 'machine_weight' },
  // Geraete von hip thrusts, lunges und chest supported row am 28.09.2026 von
  // Gabriel korrigiert (so stehen sie im Studio). Die Liste wirkt nur beim
  // Neuanlegen; in der Cloud am 02.10.2026 nachgezogen per
  // scripts/uebungen-korrigieren.mjs (Gruppe "geraete").
  { name: 'hip thrusts', muscleGroup: 'legs', equipment: 'machine_weight' },
  // Bis v2.6 hiessen die beiden nur "bad girl" und "good girl" (Gabriel
  // 30.09.2026: richtiger Name, Spitzname in Klammern).
  // Seit v2.24.0 (Gabriel 30.12.2026) zwei Varianten: Kabelzug-Geraet und
  // Geraet mit Gewichtsscheiben. Die Variante steht VORN, weil die Karte im
  // Training lange Namen hinten abschneidet.
  { name: 'Kabelzug: Hip Abduction (Bad Girl)', muscleGroup: 'legs', equipment: 'machine_cable' },
  { name: 'Gewichte: Hip Abduction (Bad Girl)', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'Hip Adduction (Good Girl)', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'seated leg curl', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'Kabelzug: seated leg extension', muscleGroup: 'legs', equipment: 'machine_cable' },
  { name: 'Gewichte: seated leg extension', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'calve raises', muscleGroup: 'legs', equipment: 'machine_weight' },
  { name: 'lunges', muscleGroup: 'legs', equipment: 'barbell' },
  // Seit v2.21.0 (Gabriel 01.12.2026): hinterer Fuss auf der Bank, je Hand
  // eine Kurzhantel
  { name: 'Bulgarian Split Squats DB', muscleGroup: 'legs', equipment: 'dumbbell' },

  // Chest
  { name: 'DB Bench press', muscleGroup: 'chest', equipment: 'dumbbell' },
  { name: 'DB incline Bench press', muscleGroup: 'chest', equipment: 'dumbbell' },
  // proSeite: Scheiben auf zwei Seiten, im Rad zusaetzlich "Pro Seite" wie
  // bei der Langhantel (Gabriel 17.10.2026, utils/gewichtProSeite.js)
  { name: 'machine: chest press', muscleGroup: 'chest', equipment: 'machine_weight', proSeite: true },
  { name: 'machine: incline chest press', muscleGroup: 'chest', equipment: 'machine_weight', proSeite: true },
  { name: 'Cable Crossover', muscleGroup: 'chest', equipment: 'machine_cable' },
  { name: 'BB Bench press', muscleGroup: 'chest', equipment: 'barbell' },
  { name: 'BB incline Bench press', muscleGroup: 'chest', equipment: 'barbell' },
  // In der App nachgetragen, seit 24.09.2026 Standard (Namen, Gruppe und
  // Geraet exakt wie in der Cloud, gelesen mit scripts/uebungen-cloud.mjs)
  { name: 'Butterfly', muscleGroup: 'chest', equipment: 'machine_cable' },
  { name: 'Dips', muscleGroup: 'chest', equipment: 'bodyweight' },

  // Back
  { name: 'weighted pull up', muscleGroup: 'back', equipment: 'bodyweight' },
  { name: 'Chin Up', muscleGroup: 'back', equipment: 'bodyweight' },
  { name: 'Latzug', muscleGroup: 'back', equipment: 'machine_cable' },
  { name: 'chest supported row', muscleGroup: 'back', equipment: 'machine_weight' },
  { name: 'low row', muscleGroup: 'back', equipment: 'machine_cable' },
  { name: 'cable row (without chest support)', muscleGroup: 'back', equipment: 'machine_cable' },
  { name: 'lower back', muscleGroup: 'back', equipment: 'machine_weight' },
  { name: 'DB Shrugs', muscleGroup: 'back', equipment: 'dumbbell' },

  // Shoulders
  { name: 'shoulder press', muscleGroup: 'shoulders', equipment: 'machine_weight', proSeite: true },
  { name: 'BB overhead press', muscleGroup: 'shoulders', equipment: 'barbell' },
  { name: 'DB Side lateral', muscleGroup: 'shoulders', equipment: 'dumbbell' },
  { name: 'Butterfly reverse', muscleGroup: 'shoulders', equipment: 'machine_cable' },

  // Arms
  { name: 'Standing Concentration Curl', muscleGroup: 'arms', equipment: 'dumbbell' },
  { name: 'Cable Bicep Curl', muscleGroup: 'arms', equipment: 'machine_cable' },
  { name: 'Cable Rope Triceps Pushdown', muscleGroup: 'arms', equipment: 'machine_cable' },
  { name: 'Cable Overhead Triceps Extension', muscleGroup: 'arms', equipment: 'machine_cable' },
  // Seit v2.13.0 (Gabriel 08.10.2026): Scheiben-Maschine, darum machine_weight
  // (Rad in 1,25-kg-Schritten)
  { name: 'Bizeps Machine', muscleGroup: 'arms', equipment: 'machine_weight' },

  // Core
  { name: 'core', muscleGroup: 'core', equipment: 'bodyweight' }
]
