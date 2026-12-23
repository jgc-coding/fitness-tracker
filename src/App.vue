<template>
  <div class="app-shell">
    <UpdateLeiste />
    <main class="app-main">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <BottomNav />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import BottomNav from './components/layout/BottomNav.vue'
import UpdateLeiste from './components/layout/UpdateLeiste.vue'
import { starteAppUpdate } from './composables/useAppUpdate.js'
import { sichereSpeicher } from './composables/useSpeicherSchutz.js'
import { initSync } from './services/syncService.js'
import { db } from './db/dexie.js'
import { getToday } from './utils/dateHelpers.js'
import { useAuthStore } from './stores/auth.js'
import { offenesTrainingDiesesGeraets } from './utils/trainingGeraet.js'
import { dismissWorkoutNotification } from './utils/notifications.js'

const authStore = useAuthStore()

onMounted(async () => {
  // Update-Weg (v2.20.0): registriert den Service Worker und sucht nach
  // einer neuen Version — vor allem anderen, damit ein DB-Fehler unten das
  // Update nie verhindert
  starteAppUpdate()
  sichereSpeicher()
  initSync()

  // Wer trainiert: jeder App-Start beginnt mit dem Standard-Nutzer (seit v2.7
  // ohne Dialog — die Farbkreise auf dem Startbildschirm zeigen die Auswahl).
  // Nicht mitten in ein laufendes Training hinein: liegt heute ein unfertiges
  // Workout DIESES Geraets in der DB (gleiche Regel wie resumeTodaysWorkout,
  // utils/trainingGeraet.js), gilt dessen Besetzung. Ein offenes Training des
  // anderen Handys zaehlt nicht (v2.8.1).
  // Ohne offenes Training von heute geht auch eine alte Sperrbildschirm-
  // Meldung weg (V17, v2.16.0): ein nie beendetes Training liess sie stehen,
  // und ihr Quick-Log-Knopf haette Saetze beim alten Datum eingetragen.
  try {
    const heute = getToday()
    const logs = await db.workoutLogs.where({ date: heute }).toArray()
    if (!offenesTrainingDiesesGeraets(logs, heute, authStore.deviceId)) {
      authStore.resetActiveUsers()
      dismissWorkoutNotification()
    }
  } catch (e) {
    // DB nicht lesbar: trotzdem zuruecksetzen — die Kreise zeigen es sichtbar an
    console.warn('[FitTrack] [WARN] Pruefung auf offenes Workout fehlgeschlagen:', e)
    authStore.resetActiveUsers()
  }
})
</script>

<style scoped>
.app-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
</style>
