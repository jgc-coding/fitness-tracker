<template>
  <!-- Update-Leiste (v2.20.0): erscheint nur, wenn eine neue Version fertig
       geladen bereitliegt. Eingespielt wird nur per Tipp; x blendet sie bis
       zur naechsten Version aus (Einstellungen -> Info zeigt es weiter). -->
  <div v-if="leiste" class="update-leiste" role="status">
    <span class="update-text">{{ leiste.text }}</span>
    <button
      v-if="leiste.knopfText"
      class="update-knopf"
      @click="einspielen"
    >
      {{ leiste.knopfText }}
    </button>
    <button
      v-if="anzeige.zustand !== 'einspielen'"
      class="update-zu"
      aria-label="Hinweis ausblenden"
      @click="leisteSchliessen"
    >
      &times;
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAppUpdate } from '../../composables/useAppUpdate.js'

const { anzeige, leisteZu, einspielen, leisteSchliessen } = useAppUpdate()

const leiste = computed(() => {
  const l = anzeige.value.leiste
  if (!l) return null
  // Weggeklickt bleibt weg -- ausser beim Einspielen und wenn es hakt
  if (leisteZu.value && anzeige.value.zustand === 'bereit') return null
  return l
})
</script>

<style scoped>
.update-leiste {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-height: 44px;
  padding: 2px var(--space-xs) 2px var(--space-md);
  background: var(--color-accent-soft);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: var(--font-size-sm);
}

.update-text {
  flex: 1;
  min-width: 0;
}

.update-knopf {
  flex-shrink: 0;
  min-height: 40px;
  padding: 0 var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-accent);
  color: var(--color-white);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.update-knopf:active {
  background: var(--color-accent-dark);
}

.update-zu {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  color: var(--color-text-light);
  font-size: var(--font-size-lg);
  line-height: 1;
}
</style>
