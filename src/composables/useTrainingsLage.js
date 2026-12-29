import { reactive } from 'vue'
import { db } from '../db/dexie.js'
import { addDaysToDate, getToday } from '../utils/dateHelpers.js'
import { LAGE_MAX_TAGE, lageImTraining, lageStand } from '../utils/trainingsLage.js'

// Laedt je Uebung und Person, in welcher Lage sie zuletzt trainiert wurde und
// was in jeder Lage zuletzt ging (Regeln: utils/trainingsLage.js). Nur lesen.
//
// staende[exerciseId][userId] = { letzte, werte: { erste, nach } }
export function useTrainingsLage(gruppeVon) {
  const staende = reactive({})

  // paare: [{ exerciseId, userId }]; das laufende Training zaehlt nie mit
  async function ladeLagen(paare, ohneWorkoutLogId) {
    const heute = getToday()
    const ab = addDaysToDate(heute, -LAGE_MAX_TAGE)
    const eigene = await Promise.all(paare.map(async p => ({
      ...p,
      saetze: (await db.setLogs.where('[exerciseId+userId]').equals([p.exerciseId, p.userId]).toArray())
        .filter(s => s.date >= ab && s.workoutLogId !== ohneWorkoutLogId)
    })))

    // Die Trainings dazu, jedes einmal: Eintrag, alle Saetze, Plan-Liste
    const logIds = [...new Set(eigene.flatMap(p => p.saetze.map(s => s.workoutLogId)))]
    const logs = new Map((await db.workoutLogs.bulkGet(logIds)).filter(Boolean).map(l => [l.id, l]))
    const jeLog = new Map(logIds.map(id => [id, []]))
    for (const s of await db.setLogs.where('workoutLogId').anyOf(logIds).toArray()) jeLog.get(s.workoutLogId)?.push(s)
    const tagIds = [...new Set([...logs.values()].map(l => l.trainingDayId).filter(Boolean))]
    const tage = new Map((await db.trainingDays.bulkGet(tagIds)).filter(Boolean).map(t => [t.id, t]))

    for (const { exerciseId, userId, saetze } of eigene) {
      const jeTag = new Map()
      for (const s of saetze) {
        if (!jeTag.has(s.date)) jeTag.set(s.date, [])
        jeTag.get(s.date).push(s)
      }
      const einheiten = [...jeTag].map(([date, einheit]) => {
        const log = logs.get(einheit[0].workoutLogId) || null
        const liste = log?.exercises?.length ? log.exercises : tage.get(log?.trainingDayId)?.exercises
        return {
          date,
          saetze: einheit,
          lage: lageImTraining({ exerciseId, userId, liste, log, saetze: jeLog.get(einheit[0].workoutLogId) || einheit, gruppeVon })
        }
      })
      if (!staende[exerciseId]) staende[exerciseId] = {}
      staende[exerciseId][userId] = lageStand(einheiten, heute)
    }
  }

  return { staende, ladeLagen }
}
