<template>
  <div class="tracking-view">
    <!-- Im laufenden Training steht oben der Trainingstag (v2.23.0): spart die
         eigene Titelzeile darunter -->
    <TopBar :title="workoutStore.isWorkoutActive ? (currentDay?.title || 'Workout') : 'Tracking'">
      <template #right>
        <button v-if="workoutStore.isWorkoutActive" class="btn btn-ghost" @click="showDaySelector = true">
          Tag wechseln
        </button>
      </template>
    </TopBar>

    <div class="container page-content">
      <!-- Sync paused banner: no signed-in account -->
      <router-link v-if="syncStatus === 'auth-required'" to="/settings" class="sync-banner">
        Cloud-Sync pausiert — zum Anmelden hier tippen
      </router-link>

      <!-- Notification permission banner -->
      <div v-if="showNotifBanner" class="notif-banner" @click="enableNotifications">
        Tippe hier, um Workout-Info auf dem Sperrbildschirm zu aktivieren
        <button class="notif-dismiss" @click.stop="showNotifBanner = false">&times;</button>
      </div>

      <!-- No active workout: choose what to start -->
      <div v-if="!workoutStore.isWorkoutActive" class="start-section">
        <h2 class="section-title">Training starten</h2>
        <div class="day-cards">
          <button
            v-for="day in availableDays"
            :key="day.id"
            class="card day-card"
            @click="startWorkout(day)"
          >
            <span class="day-title">{{ day.title }}</span>
            <span class="day-exercises">{{ day.exercises.length }} Uebungen</span>
          </button>

          <!-- Individual training — always available, independent of the plan -->
          <button class="card day-card day-card-custom" @click="openCustomPicker">
            <span class="day-title">Individuelles Training</span>
            <span class="day-exercises">Uebungen frei waehlen</span>
          </button>
        </div>

        <StartNutzerwahl />
        <!-- Deload-Wochen je ausgewaehlter Person (v2.18.0, Gabriel 22.11.2026) -->
        <DeloadLeiste />

        <p v-if="!plansStore.activePlan" class="no-plan-hint">
          Kein aktiver Trainingsplan — du kannst trotzdem ein individuelles Training
          starten oder in der <router-link to="/planning">Planung</router-link> einen Plan anlegen.
        </p>
      </div>

      <!-- Active workout -->
      <div v-else class="workout-active">
        <!-- Eine Zeile Kopf (v2.23.0, Gabriel 29.12.2026: so wenig scrollen wie
             moeglich): Datum, Zyklustag, Deload links, Farbkreise rechts.
             Passt links nicht alles nebeneinander, rutscht es in eine zweite
             Zeile. -->
        <div class="workout-header">
          <div class="workout-info">
            <span class="workout-date">{{ formattedDate }}</span>
            <!-- Zyklustag (v2.16.0, Gabriel 14.11.2026): Beim Start steht der
                 errechnete Tag schon drin (Stempel im Store) — nichts tun gilt
                 als Bestaetigung, ein Tipp korrigiert. Blass mit "≈" nur, wenn
                 das Training keinen Tag traegt (alter Stand, bewusst entfernt).
                 Nur wenn die Zyklus-Person mittrainiert. -->
            <button
              v-if="zyklusUser"
              type="button"
              class="zyklus-zeile"
              :style="{ '--user-color': zyklusUser.color }"
              :aria-label="zyklusLabel"
              @click="openCycleModal"
            >
              <span class="zyklus-punkt" aria-hidden="true"></span>
              <span v-if="currentCycleDay != null" class="zyklus-wert">Zyklustag {{ currentCycleDay }}</span>
              <span v-else-if="zyklusErrechnet" class="zyklus-wert zyklus-errechnet">Zyklustag ≈ {{ zyklusErrechnet.tag }}</span>
              <span v-else class="zyklus-wert zyklus-errechnet">Zyklustag eintragen</span>
            </button>
            <!-- Deload-Woche (v2.18.0): nur bei den Personen, die sie
                 eingetragen haben; ersetzt das alte Banner aus der Planung -->
            <span
              v-if="deloadImTraining.length"
              class="deload-chip"
              role="img"
              :aria-label="deloadLabel"
              :title="deloadLabel"
            >
              Deload
              <template v-if="deloadImTraining.length < authStore.activeUsers.length">
                <span
                  v-for="user in deloadImTraining"
                  :key="user.id"
                  class="deload-chip-punkt"
                  :style="{ background: user.color }"
                  aria-hidden="true"
                >{{ user.name.charAt(0) }}</span>
              </template>
            </span>
          </div>

          <!-- Wer trainiert: Farbkreise mit Anfangsbuchstaben rechts im Kopf
               (Variante C, Gabriel 24.09.2026 — vorher eine Chip-Zeile unter
               dem Titel). Tipp oeffnet den Dialog. -->
          <button
            class="user-avatare"
            :aria-label="`Wer trainiert: ${aktiveNamen}. Tippen zum Aendern`"
            :title="`Wer trainiert: ${aktiveNamen}`"
            @click="showUserSelect = true"
          >
            <span
              v-for="user in authStore.activeUsers"
              :key="user.id"
              class="user-avatar"
              :style="{ background: user.color }"
              aria-hidden="true"
            >{{ user.name.charAt(0) }}</span>
          </button>
        </div>

        <!-- Uebungsliste, kompakt (Variante A aus zwei Skizzen, Gabriel
             26.09.2026; v2.23.0 noch flacher: Notiz und Alternative stehen
             klein unter dem Namen). Die Werte je Person rechnet `kartenZeilen`
             vor. Schluessel = geplante Uebung (`kartenSchluessel`): der
             Ringwechsel setzt seit v2.10 `exerciseId`, die Karte muss trotzdem
             bleiben (Schiebe-Animation), ebenso beim Verschieben. -->
        <div
          v-for="karte in kartenZeilen"
          :key="karte.schluessel"
          class="card exercise-card"
          :class="{ 'exercise-active': activeExerciseIndex === karte.index, 'wird-gezogen': istGezogen(karte.index) }"
          :style="ziehStil(karte.index)"
          @click="openExerciseInput(karte.index)"
          @touchstart.passive="onCardTouchStart"
          @touchend.passive="onCardTouchEnd($event, karte.index)"
        >
          <!-- Kopf: Vorschaubild und Name der Uebung der Karte (sie gilt fuer
               alle; nur Altbestand kann abweichen, dann zaehlt die Sicht des
               bevorzugten Nutzers), ohne Bild die MuscleMap klein als Platzhalter. Tipp
               aufs Vorschaubild oeffnet die Detailansicht, NICHT das
               Eingabe-Rad — darum @click.stop. Wechselt die Kopf-Uebung,
               schieben Bild und Titel zur Seite (Transition, Schluessel =
               Uebung). -->
          <div class="exercise-kopf">
            <div class="exercise-thumb" @click.stop="openExerciseDetail(karte.kopf)">
              <Transition :name="schiebeName" mode="out-in">
                <img
                  v-if="getThumbUrl(karte.kopf)"
                  :key="'bild-' + karte.kopf"
                  :src="getThumbUrl(karte.kopf)"
                  alt=""
                  class="thumb-foto"
                />
                <MuscleMap
                  v-else
                  :key="'karte-' + karte.kopf"
                  :fallback-group="getMuscleGroupId(karte.kopf)"
                  :size="32"
                />
              </Transition>
            </div>
            <Transition :name="schiebeName" mode="out-in">
              <div :key="karte.kopf" class="exercise-titel">
                <!-- Eine Zeile, lange Namen mit "…": ganz stehen sie im Rad
                     und in der Detailansicht -->
                <h3 class="exercise-name"><UebungsName :name="getExerciseName(karte.kopf)" /></h3>
                <!-- Zweite Zeile, klein: Notiz (Sitz-Einstellung) und der
                     Schnellwechsel fuer ALLE zusammen (nur mit hinterlegten
                     Alternativen, Gabriel 04.10.2026). Der Knopf nennt das ZIEL
                     eines Tipps — die aktuelle Uebung steht darueber (Gabriel
                     26.09.2026). Wischen ueber die Karte wechselt genauso. Der
                     Stern merkt die Uebung als Standard dieses Plan-Platzes
                     fuer alle (erneuter Tipp entfernt ihn). -->
                <div v-if="karte.notiz || karte.ziel" class="exercise-zusatz">
                  <span v-if="karte.notiz" class="exercise-notes-inline">{{ karte.notiz }}</span>
                  <button
                    v-if="karte.ziel"
                    class="ring-btn"
                    :aria-label="`Alle wechseln zu ${getExerciseName(karte.ziel)}`"
                    @click.stop="tapRing(karte.index)"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h13m0 0l-3-3m3 3l-3 3M20 17H7m0 0l3 3m-3-3l3-3"/></svg>
                    <span class="ring-name"><UebungsName :name="getExerciseName(karte.ziel)" /></span>
                  </button>
                  <button
                    v-if="karte.ziel && karte.standardMoeglich"
                    class="star-btn"
                    :class="{ active: karte.istStandard }"
                    :aria-pressed="karte.istStandard"
                    title="Diese Uebung als Standard fuer alle merken"
                    @click.stop="merkeStandard(karte.index)"
                  >&#9733;</button>
                </div>
              </div>
            </Transition>
            <!-- Tipp = Uebung tauschen; gedrueckt halten und ziehen =
                 Reihenfolge von heute aendern (v2.23.0, Wunsch Gabriel
                 29.12.2026). Der Plan bleibt, wie er ist. -->
            <button
              class="btn-icon karten-griff"
              aria-label="Uebung tauschen, gedrueckt halten und ziehen zum Verschieben"
              title="Tippen: tauschen. Halten und ziehen: verschieben"
              @click.stop="openSwap(karte.index)"
              @touchstart.passive="starteZiehen($event, karte.index)"
              @mousedown="starteZiehen($event, karte.index)"
              @contextmenu="onKontextmenue"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>
            </button>
          </div>

          <!-- Werte je Person, nebeneinander, solange sie passen; sonst rutscht
               die naechste Person in eine eigene Zeile (flex-wrap). -->
          <div class="exercise-values">
            <div
              v-for="z in karte.nutzer"
              :key="z.user.id"
              class="user-value"
              :class="{ 'mehr-saetze': z.felder }"
              role="group"
              :aria-label="z.user.name"
              :style="{ borderLeftColor: z.user.color }"
            >
              <div class="user-value-zeile">
                <span class="user-kreis" :style="{ background: z.user.color }" aria-hidden="true">{{ z.user.name.charAt(0) }}</span>
                <!-- Wert der aktiven Uebung dieser Person: heute gespeichert
                     fett, sonst der Vorschlag kursiv. -->
                <Transition :name="schiebeName" mode="out-in">
                  <!-- Mehrere Saetze: je Satz ein Feld mit den Wdh (v2.23.0,
                       Wunsch Gabriel 29.12.2026), gleiches Gewicht davor nur
                       einmal. Gefuellt = heute gespeichert, kursiv = letztes
                       Mal, gestrichelt = letztes Mal nicht gemacht,
                       durchgestrichen = heute ausgelassen (satzFelder). -->
                  <span
                    v-if="z.felder"
                    :key="'felder-' + z.exId"
                    class="user-value-data satz-felder"
                    role="img"
                    :aria-label="satzFelderText(z.felder)"
                    :style="{ '--user-color': z.user.color, '--user-bg': z.user.bgColor }"
                  >
                    <template v-if="z.felder.leer">--</template>
                    <template v-else>
                      <span v-for="(g, gi) in z.felder.gruppen" :key="gi" class="satz-gruppe" :class="{ heute: g.heute }">
                        <span v-if="g.weight != null" class="satz-gewicht">{{ g.weight }}×</span>
                        <span v-for="f in g.felder" :key="f.n" class="satz-feld" :class="f.zustand">{{ f.reps ?? '–' }}</span>
                      </span>
                      <span v-if="z.steigern && z.punkte.erledigt < z.punkte.slots" class="increase-hint">&#8593;</span>
                    </template>
                  </span>
                  <span v-else :key="z.exId" class="user-value-data">
                    <template v-if="z.wert">
                      <span :class="{ 'rec-hint': !z.wert.gespeichert }">{{ z.wert.weight }}</span>
                      <!-- Wdh aus DEMSELBEN Satz wie das Gewicht. {{ ' ' }} statt
                           Leerzeichen: Vue streicht Leerraum am Rand eines
                           template, und nur dort darf umbrochen werden -->
                      <template v-if="z.wert.reps != null">
                        {{ ' ' }}<span class="value-reps" :class="{ 'rec-hint': !z.wert.gespeichert }">× {{ z.wert.reps }}</span>
                      </template>
                      <span v-if="!z.wert.gespeichert && z.steigern" class="increase-hint">&#8593;</span>
                    </template>
                    <template v-else>--</template>
                  </span>
                </Transition>
                <!-- Steigern-Knopf (v2.17.0): aus | erinnern (gestrichelter
                     Ring, seit v2.17.1) | markiert. Zustand aus den gespeicherten Saetzen, nie
                     aus der Ansicht (steigernStand, ladeVorschlag). -->
                <button
                  class="increase-icon-btn"
                  :class="z.steigernZustand"
                  :style="{ '--user-color': z.user.color, '--user-bg': z.user.bgColor }"
                  :title="z.steigernText"
                  :aria-label="z.steigernText"
                  :aria-pressed="z.steigernZustand === 'markiert' ? 'true' : 'false'"
                  @click.stop="toggleIncrease(z.exId, z.user.id)"
                >
                  <img src="/logo.svg" alt="" class="increase-icon-logo" />
                </button>
              </div>
              <!-- Nur Altbestand (Training von vor v2.10, als jeder einzeln
                   wechselte): weicht die Uebung dieser Person vom Titel ab,
                   steht ihr Name in ihrer Farbe da. Der naechste Wechsel
                   bringt alle wieder zusammen. -->
              <div v-if="z.eigene" class="user-eigene" :style="{ color: z.user.color }">
                <UebungsName :name="getExerciseName(z.eigene)" />
              </div>
            </div>
          </div>

          <!-- Nur wenn die Uebung heute anders liegt als beim letzten Mal
               (zuerst statt nach einer anderen derselben Muskelgruppe oder
               umgekehrt): was zuletzt in DIESER Lage ging (v2.23.0, Variante A,
               Gabriel 29.12.2026; Regeln in utils/trainingsLage.js) -->
          <div v-if="karte.lageZeile" class="karte-lage">
            <template v-for="teil in karte.lageZeile" :key="teil.text">
              <!-- {{ ' ' }}: optisch trennt der Abstand, beim Vorlesen das
                   Leerzeichen -->
              <span>{{ teil.text }}{{ teil.werte.length ? ':' : '' }}</span>{{ ' ' }}
              <template v-for="w in teil.werte" :key="w.userId">
                <span class="lage-wert"><b :style="{ color: w.farbe }">{{ w.kuerzel }}</b> {{ w.text }}</span>{{ ' ' }}
              </template>
            </template>
          </div>
        </div>

        <!-- Werkzeugzeile unter der Uebungsliste (Variante C, Gabriel
             24.09.2026): Uebung hinzufuegen und Workout-Notiz (P11) als
             gleich hohe Knoepfe in einer Reihe, darunter "Workout beenden".
             Eine vorhandene Notiz ist am Knopf erkennbar (getoente Flaeche,
             "Notiz ✓"). Der Zyklustag steht seit v2.16.0 ganz oben. -->
        <div class="workout-werkzeuge">
          <button
            class="btn btn-secondary werkzeug-btn werkzeug-haupt"
            aria-label="Uebung hinzufuegen"
            @click="showQuickAdd = true"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            Uebung
          </button>
          <button
            class="btn btn-secondary werkzeug-btn"
            :class="{ 'hat-wert': workoutNote }"
            @click="openNoteModal"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>
            Notiz{{ workoutNote ? ' ✓' : '' }}
          </button>
        </div>

        <!-- Finish workout -->
        <button class="btn btn-primary btn-block" @click="finishWorkout" style="margin-top: var(--space-sm)">
          Workout beenden
        </button>
      </div>
    </div>

    <!-- Nutzer-Auswahl erneut oeffnen (Farbkreise im Kopf); Aenderung waehrend
         eines aktiven Workouts landet als userIds am workoutLog -->
    <UserSelectModal v-model="showUserSelect" @confirm="onActiveUsersChanged" />

    <!-- Uebungs-Detailansicht: grosses Bild, MuscleMap, Notizen je Nutzer -->
    <ExerciseDetail v-model="showExerciseDetail" :exercise="detailExercise" />

    <!-- Wheel Picker Modal for exercise input -->
    <Modal v-model="showWheelPicker" :title="activeExerciseName">
      <template #titel><UebungsName :name="activeExerciseName" /></template>
      <div v-if="activeExerciseIndex >= 0" class="picker-content">
        <!-- User tabs -->
        <div class="user-tabs">
          <button
            v-for="user in authStore.activeUsers"
            :key="user.id"
            class="user-tab"
            :class="{ active: pickerUserId === user.id }"
            :style="{ '--user-color': user.color }"
            @click="waehleImRad(user.id)"
          >
            {{ user.name }}
          </button>
        </div>

        <!-- Satz-Reiter, nur wer mehrere Saetze erfasst (Einstellungen):
             gespeicherte Saetze mit Wert und Haken, der gewaehlte umrandet.
             Vorgewaehlt ist der erste offene Satz. -->
        <div v-if="pickerSlots > 1" class="satz-tabs">
          <button
            v-for="n in pickerSlots"
            :key="n"
            class="satz-tab"
            :class="{ active: pickerSatz === n, ausgelassen: !pickerGespeichert(n) && pickerAusgelassen.includes(n) }"
            :style="{ '--user-color': pickerUserColor }"
            @click="waehleSatz(n)"
          >
            <span class="satz-tab-titel">Satz {{ n }}</span>
            <span v-if="pickerGespeichert(n)" class="satz-tab-wert fertig">
              {{ pickerGespeichert(n).weight }} × {{ pickerGespeichert(n).reps }} ✓
            </span>
            <span v-else-if="pickerAusgelassen.includes(n)" class="satz-tab-wert">ausgelassen</span>
            <span v-else class="satz-tab-wert">offen</span>
          </button>
        </div>

        <!-- Hinweis ueber dem Rad. Mehrere Saetze: was die Person letztes Mal
             in DIESEM Satz geschafft hat. Ein Satz: die Empfehlung wie bisher. -->
        <div v-if="pickerSlots > 1 && pickerLetztesMal" class="picker-rec">
          Letztes Mal, Satz {{ pickerSatz }}: {{ pickerLetztesMal.weight }}kg<template v-if="pickerLetztesMal.reps != null"> x {{ pickerLetztesMal.reps }}</template>
          <span v-if="pickerQuelle === 'vorschlag' && pickerShouldIncrease" class="increase-hint"> &#8593; erhoeht</span>
        </div>
        <div v-else-if="pickerSlots <= 1 && pickerRecommendation" class="picker-rec">
          Empfehlung: {{ pickerRecommendation.weight }}kg<template v-if="pickerLastReps != null"> x {{ pickerLastReps }}</template>
          <span v-if="pickerShouldIncrease" class="increase-hint"> &#8593; erhoeht</span>
        </div>

        <!-- Uebung liegt heute anders als letztes Mal: der Wert aus dieser
             Lage auch hier, das Rad verdeckt die Karte -->
        <div v-if="pickerLage" class="picker-lage">{{ pickerLage }}</div>

        <!-- Wheel pickers side by side. Langhantel und Scheiben-Maschinen mit
             zwei Seiten (utils/gewichtProSeite.js): links "Pro Seite", in der
             Mitte das Gesamtgewicht wie bisher — beide drehen gegenseitig mit,
             gespeichert wird nur das Gesamt. -->
        <div class="wheels-row" :class="{ drei: pickerZweiSeiten }">
          <WheelPicker
            v-if="pickerZweiSeiten"
            key="seite"
            :modelValue="pickerSeite"
            @update:modelValue="pickerWeight = gesamtAusSeite($event)"
            :values="seitenWerte"
            label="Pro Seite"
            unit="kg"
            decimals
            mitlaufen
            :liveWert="liveGewicht?.quelle === 'gesamt' ? proSeite(liveGewicht.gesamt) : null"
            @live="liveGewicht = $event == null ? null : { quelle: 'seite', gesamt: gesamtAusSeite($event) }"
          />
          <WheelPicker
            key="gewicht"
            :modelValue="pickerWeight"
            @update:modelValue="pickerWeight = $event"
            :values="weightValues"
            :label="pickerZweiSeiten ? 'Gesamt' : 'Gewicht'"
            unit="kg"
            :decimals="useDecimalSteps"
            :mitlaufen="pickerZweiSeiten"
            :liveWert="liveGewicht?.quelle === 'seite' ? liveGewicht.gesamt : null"
            @live="liveGewicht = pickerZweiSeiten && $event != null ? { quelle: 'gesamt', gesamt: $event } : null"
          />
          <WheelPicker
            key="wdh"
            :modelValue="pickerReps"
            @update:modelValue="pickerReps = $event"
            :values="repsValues"
            label="Reps"
            unit="Wdh"
          />
        </div>

        <!-- Speichern, bei mehreren Saetzen daneben "Auslassen" (v2.15.0,
             Wunsch Gabriel 12.11.2026: weniger Saetze als vorgesehen, je
             Uebung verschieden). Auslassen gilt fuer den gewaehlten Satz und
             alle spaeteren offenen — wer auslaesst, hoert mit der Uebung auf.
             Ein ausgelassener Satz laesst sich wieder oeffnen oder einfach
             doch speichern. Kein Knopf bei schon gespeicherten Saetzen. -->
        <div class="picker-aktionen">
          <button
            v-if="pickerAuslassenNeu.length > 0"
            class="btn btn-secondary auslassen-knopf"
            :aria-label="`${satzListeText(pickerAuslassenNeu)} auslassen`"
            @click="lasseAus"
          >
            {{ satzKurz(pickerAuslassenNeu) }} auslassen
          </button>
          <button
            v-else-if="pickerSatzAusgelassen"
            class="btn btn-secondary auslassen-knopf"
            @click="oeffneWieder"
          >
            Wieder öffnen
          </button>
          <button class="btn btn-primary speichern-knopf" @click="savePickerValues">
            Speichern
          </button>
        </div>

        <!-- Fuss des Rads: 5 s nach dem Speichern der Rueckgaengig-Knopf (das
             Rad steht dann meist schon bei der naechsten Person), sonst der
             Nutzer-Wechsel-Hinweis (nutzerzahl-neutral, bei nur einem aktiven
             Nutzer gibt es nichts zu wechseln). Feste Mindesthoehe: das Rad
             darueber springt nicht, wenn der Knopf kommt und geht. -->
        <div class="picker-fuss">
          <div v-if="rueckgaengig" class="rueckgaengig-zeile" :class="{ fehler: rueckgaengig.fehler }" role="status">
            <span class="rueckgaengig-text">
              {{ rueckgaengig.text }}
              <small v-if="rueckgaengig.diagnose" class="rueckgaengig-diagnose">{{ rueckgaengig.diagnose }}</small>
            </span>
            <button v-if="!rueckgaengig.fehler" class="rueckgaengig-knopf" @click="macheRueckgaengig">Rückgängig</button>
            <span v-if="!rueckgaengig.fehler" :key="rueckgaengig.nr" class="rueckgaengig-zeit" aria-hidden="true"></span>
          </div>
          <p v-else-if="authStore.activeUsers.length > 1" class="picker-hint">
            Tippe oben auf einen Namen, um fuer diese Person einzutragen.
          </p>
        </div>
      </div>
    </Modal>

    <!-- Rueckgaengig nach dem Speichern, wenn das Rad schon zu ist (letzte
         Person, letzter Satz): unten ueber der Navigation, 5 s lang -->
    <Teleport to="body">
      <Transition name="rueckgaengig">
        <div v-if="rueckgaengig && !showWheelPicker" class="rueckgaengig-leiste" :class="{ fehler: rueckgaengig.fehler }" role="status">
          <span class="rueckgaengig-text">
            {{ rueckgaengig.text }}
            <small v-if="rueckgaengig.diagnose" class="rueckgaengig-diagnose">{{ rueckgaengig.diagnose }}</small>
          </span>
          <button v-if="!rueckgaengig.fehler" class="rueckgaengig-knopf" @click="macheRueckgaengig">Rückgängig</button>
          <span v-if="!rueckgaengig.fehler" :key="rueckgaengig.nr" class="rueckgaengig-zeit" aria-hidden="true"></span>
        </div>
      </Transition>
    </Teleport>

    <!-- Workout-Notiz (P11): Freitext am workoutLog -->
    <Modal v-model="showNoteModal" title="Workout-Notiz">
      <textarea
        v-model="noteDraft"
        class="note-textarea"
        rows="5"
        placeholder="Notiz zum heutigen Training..."
      ></textarea>
      <button class="btn btn-primary btn-block" @click="saveNote">Speichern</button>
    </Modal>

    <!-- Zyklustag (P11): WheelPicker 1-45 fuer den Zyklus-Nutzer;
         "Tag 1 — neuer Zyklus" speichert direkt (v2.16.0), Entfernen
         loescht nur dessen Schluessel in cycleDays -->
    <Modal v-model="showCycleModal" :title="zyklusUser ? `Zyklustag — ${zyklusUser.name}` : 'Zyklustag'">
      <div class="cycle-wheel">
        <WheelPicker
          :modelValue="cycleDraft"
          @update:modelValue="cycleDraft = $event"
          :values="cycleValues"
          label="Zyklustag"
          unit="Tag"
        />
      </div>
      <p v-if="cycleVorschlag" class="cycle-vorschlag">
        Vorschlag: errechnet aus Tag {{ cycleVorschlag.basis.day }} am {{ formatDayShort(cycleVorschlag.basis.date) }}
      </p>
      <button class="btn btn-primary btn-block" @click="saveCycleDay">Speichern</button>
      <button
        class="btn btn-secondary btn-block"
        style="margin-top: var(--space-sm)"
        @click="saveNeuerZyklus"
      >
        Tag 1 — neuer Zyklus
      </button>
      <button
        class="btn btn-ghost btn-block"
        style="margin-top: var(--space-xs)"
        @click="removeCycleDay"
      >
        Entfernen
      </button>
    </Modal>

    <!-- Day Selector Modal -->
    <Modal v-model="showDaySelector" title="Trainingstag waehlen">
      <div class="day-cards">
        <button
          v-for="day in availableDays"
          :key="day.id"
          class="card day-card"
          @click="switchDay(day)"
        >
          <span class="day-title">{{ day.title }}</span>
          <span class="day-exercises">{{ day.exercises.length }} Uebungen</span>
        </button>
      </div>
    </Modal>

    <!-- Exercise Swap Modal -->
    <Modal v-model="showSwapModal" title="Uebung tauschen" fullHeight>
      <!-- Schritt 2: nur heute oder dauerhaft in den Plan uebernehmen? -->
      <div v-if="swapTargetId" class="swap-confirm">
        <p class="swap-confirm-text">
          <strong><UebungsName :name="getExerciseName(swapTargetId)" /></strong> statt
          <UebungsName :name="swapOriginalName" /> — nur fuer heute oder dauerhaft im Plan?
        </p>
        <button class="btn btn-primary btn-block" @click="applySwap(false)">Nur heute</button>
        <button
          v-if="canSwapPermanently"
          class="btn btn-secondary btn-block"
          style="margin-top: var(--space-sm)"
          @click="applySwap(true)"
        >
          Dauerhaft im Plan ersetzen
        </button>
      </div>

      <!-- Schritt 1: Ersatz waehlen — gleiche Muskelgruppe zuerst -->
      <template v-else>
        <input v-model="swapSearch" type="text" placeholder="Uebung suchen..." class="search-input" />
        <div class="swap-list">
          <template v-for="section in swapSections" :key="section.label">
            <div v-if="section.items.length && section.label" class="swap-section-label">{{ section.label }}</div>
            <button v-for="ex in section.items" :key="ex.id" class="swap-item" @click="swapTargetId = ex.id">
              <span class="swap-name"><UebungsName :name="toTitleCase(ex.name)" /></span>
              <span class="swap-meta">{{ getMuscleLabel(ex.muscleGroup) }}</span>
            </button>
          </template>
        </div>
      </template>
    </Modal>

    <!-- Quick Add Exercise Modal — passende Muskelgruppen zuerst -->
    <Modal v-model="showQuickAdd" title="Uebung hinzufuegen" fullHeight>
      <input v-model="quickAddSearch" type="text" placeholder="Uebung suchen..." class="search-input" />
      <div class="swap-list">
        <template v-for="section in quickAddSections" :key="section.label">
          <div v-if="section.items.length && section.label" class="swap-section-label">{{ section.label }}</div>
          <button v-for="ex in section.items" :key="ex.id" class="swap-item" @click="quickAddExercise(ex)">
            <span class="swap-name"><UebungsName :name="toTitleCase(ex.name)" /></span>
            <span class="swap-meta">{{ getMuscleLabel(ex.muscleGroup) }}</span>
          </button>
        </template>
      </div>
    </Modal>

    <!-- Individual Training: multi-select exercise picker -->
    <Modal v-model="showCustomPicker" title="Individuelles Training" fullHeight>
      <input v-model="customSearch" type="text" placeholder="Uebung suchen..." class="search-input" />
      <div class="swap-list">
        <button
          v-for="ex in filteredCustomExercises"
          :key="ex.id"
          class="swap-item"
          :class="{ 'is-selected': customSelectedIds.includes(ex.id) }"
          @click="toggleCustomExercise(ex.id)"
        >
          <span class="swap-check">
            <svg v-if="customSelectedIds.includes(ex.id)" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
          </span>
          <span class="swap-name"><UebungsName :name="toTitleCase(ex.name)" /></span>
          <span class="swap-meta">{{ getMuscleLabel(ex.muscleGroup) }}</span>
        </button>
      </div>
      <div class="picker-footer">
        <button
          class="btn btn-primary btn-block"
          :disabled="customSelectedIds.length === 0"
          @click="startCustom"
        >
          Training starten ({{ customSelectedIds.length }})
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, reactive } from 'vue'
import { useRoute } from 'vue-router'
import TopBar from '../components/layout/TopBar.vue'
import Modal from '../components/shared/Modal.vue'
import UserSelectModal from '../components/shared/UserSelectModal.vue'
import StartNutzerwahl from '../components/tracking/StartNutzerwahl.vue'
import ExerciseDetail from '../components/tracking/ExerciseDetail.vue'
import WheelPicker from '../components/shared/WheelPicker.vue'
import MuscleMap from '../components/shared/MuscleMap.vue'
import UebungsName from '../components/shared/UebungsName.vue'
import { useWorkoutStore } from '../stores/workout.js'
import { usePlansStore } from '../stores/plans.js'
import { useAuthStore } from '../stores/auth.js'
import { useExercises } from '../composables/useExercises.js'
import { useHistory } from '../composables/useHistory.js'
import { errechneZyklustagFuer } from '../composables/useZyklusTag.js'
import { formatDate, formatDayShort, getToday } from '../utils/dateHelpers.js'
import DeloadLeiste from '../components/tracking/DeloadLeiste.vue'
import { useDeloadStore } from '../stores/deload.js'
import { deloadWochenVon } from '../composables/useHistory.js'
import { MUSCLE_GROUPS } from '../utils/constants.js'
import { toTitleCase } from '../utils/formatters.js'
import { vorschauUrl, eintragFuerKey } from '../utils/uebungsBilder.js'
import {
  ringFuer,
  aktiveUebungId,
  gemeinsamWeiter,
  kartenStandard,
  startMitStandard,
  toggleStandard,
  wechselAnzeige
} from '../utils/uebungsRing.js'
import {
  satzSlots,
  offenerSatz,
  letzterSatz,
  satzAusEinheit,
  vorschlagsSatz,
  vorbelegung,
  naechsterSchritt,
  quickLogFolge,
  wirksamAusgelassen,
  auslassenAb,
  ohneSatz,
  satzStand,
  satzKurz,
  satzListeText,
  satzFelder,
  satzFelderText,
  einheitText
} from '../utils/saetze.js'
import { verschiebe } from '../utils/planReihenfolge.js'
import { lageImTraining, lageVergleich, lageText, lageZeile } from '../utils/trainingsLage.js'
import { useZiehSortieren } from '../composables/useZiehSortieren.js'
import { useTrainingsLage } from '../composables/useTrainingsLage.js'
import bildKatalog from '../data/uebungskatalog.json'
import {
  requestNotificationPermission,
  isNotificationSupported,
  showWorkoutNotification,
  dismissWorkoutNotification,
  buildExerciseLines
} from '../utils/notifications.js'
import { syncStatus, flushQueue } from '../services/syncService.js'
import { db } from '../db/dexie.js'
import { hatZweiSeiten, proSeite, gesamtAusSeite, seitenRaster } from '../utils/gewichtProSeite.js'
import { erinnerung, istMarkiert, knopfZustand, knopfText } from '../utils/steigerung.js'
import { ladeWdhBereich } from '../composables/useWdhBereich.js'

const route = useRoute()
const workoutStore = useWorkoutStore()
const plansStore = usePlansStore()
const authStore = useAuthStore()
const deloadStore = useDeloadStore()
const { exercises, loadExercises, getExerciseById } = useExercises()
const { getLastSets } = useHistory()

const showDaySelector = ref(false)
const showUserSelect = ref(false)
const showSwapModal = ref(false)
const showQuickAdd = ref(false)
const showWheelPicker = ref(false)
const swapSearch = ref('')
const quickAddSearch = ref('')
const swapIndex = ref(-1)
const recommendations = reactive({})
const increaseFlags = reactive({})
// Steigern-Knopf je Uebung und Person (v2.17.0): { markiert, faellig, grund,
// wochen, max } — gerechnet in ladeVorschlag aus den gespeicherten Saetzen.
// Die Einstellung An/Aus wirkt erst in kartenZeilen (reaktiv, auch per Sync).
const steigernStand = reactive({})
// Saetze der letzten Einheit je Uebung und Person (ohne das laufende
// Workout) — Quelle fuer "Letztes Mal, Satz n" und die Vorschlaege je Satz
const letzteEinheit = reactive({})
// In welcher Lage (erste ihrer Muskelgruppe oder danach) jede Uebung zuletzt
// dran war und was dort ging (v2.23.0)
const { staende: lageStaende, ladeLagen } = useTrainingsLage(getMuscleGroupId)
const workoutExercises = ref([])
const currentDay = ref(null)

// Individual ("custom") training: multi-select exercise picker state
const showCustomPicker = ref(false)
const customSearch = ref('')
const customSelectedIds = ref([])

// Wheel picker state
const activeExerciseIndex = ref(-1)
const pickerUserId = ref('user1')
const pickerSatz = ref(1)
const pickerWeight = ref(20)
const pickerReps = ref(10)
// Woher die Vorbelegung stammt ('heute' | 'davor' | 'vorschlag' | null) —
// nur ein Vorschlag aus der letzten Einheit traegt die Steigerung
const pickerQuelle = ref(null)

const showNotifBanner = ref(false)
const formattedDate = computed(() => formatDate(getToday()))

// Wer im laufenden Training gerade eine Deload-Woche hat (v2.18.0). Der alte
// Planungs-Schalter "Deload alle X Wochen" ist damit ersetzt.
const deloadImTraining = computed(() => {
  void deloadStore.stand
  const datum = workoutStore.activeWorkout?.date || getToday()
  return authStore.activeUsers.filter(u => deloadStore.istDeload(u.id, datum))
})

const availableDays = computed(() => plansStore.getTodaysTrainingDays())

// "Zuletzt benutzt" nach vorn, Rest alphabetisch — die eigenen Standard-
// Uebungen stehen damit oben statt irgendwo im Alphabet.
function byLastUsedThenName(a, b) {
  const la = a.lastUsedAt || ''
  const lb = b.lastUsedAt || ''
  if (la !== lb) return lb.localeCompare(la)
  return a.name.localeCompare(b.name)
}

function searchFilter(list, term) {
  if (!term) return list
  const t = term.toLowerCase()
  return list.filter(e => e.name.toLowerCase().includes(t))
}

// Tausch-Liste in zwei Abschnitten: erst dieselbe Muskelgruppe (beim
// "Geraet belegt"-Tausch fast immer das Gesuchte), dann alle anderen.
const swapSections = computed(() => {
  const current = swapIndex.value >= 0
    ? getExerciseById(kopfId(workoutExercises.value[swapIndex.value]))
    : null
  const list = searchFilter(exercises.value, swapSearch.value)
  if (!current) return [{ label: '', items: [...list].sort(byLastUsedThenName) }]
  const same = list.filter(e => e.muscleGroup === current.muscleGroup && e.id !== current.id).sort(byLastUsedThenName)
  const others = list.filter(e => e.muscleGroup !== current.muscleGroup).sort(byLastUsedThenName)
  return [
    { label: `Gleiche Muskelgruppe (${getMuscleLabel(current.muscleGroup)})`, items: same },
    { label: 'Andere Muskelgruppen', items: others }
  ]
})

// Muskelgruppen, die im laufenden Workout vorkommen — daraus ergibt sich, was
// "passt" (Pull-Tag: Ruecken/Arme). Reihenfolge aus MUSCLE_GROUPS statt aus dem
// Workout, damit die Ueberschrift bei gleichem Tag immer gleich aussieht.
const workoutMuscleGroups = computed(() => {
  const ids = new Set()
  for (const ex of workoutExercises.value) {
    const group = getExerciseById(ex.exerciseId)?.muscleGroup
    if (group) ids.add(group)
  }
  return MUSCLE_GROUPS.filter(m => ids.has(m.id)).map(m => m.id)
})

// Hinzufuegen-Liste in zwei Abschnitten wie die Tausch-Liste: erst die
// Uebungen, die zum heutigen Workout passen, darunter alle uebrigen.
const quickAddSections = computed(() => {
  const list = searchFilter(exercises.value, quickAddSearch.value)
  const groups = workoutMuscleGroups.value
  if (groups.length === 0) return [{ label: '', items: [...list].sort(byLastUsedThenName) }]
  const fitting = list.filter(e => groups.includes(e.muscleGroup)).sort(byLastUsedThenName)
  const others = list.filter(e => !groups.includes(e.muscleGroup)).sort(byLastUsedThenName)
  return [
    { label: `Passend zum Workout (${groups.map(getMuscleLabel).join(', ')})`, items: fitting },
    { label: 'Andere Muskelgruppen', items: others }
  ]
})

const filteredCustomExercises = computed(() =>
  [...searchFilter(exercises.value, customSearch.value)].sort(byLastUsedThenName)
)

// Uebung des im Rad gewaehlten Nutzers — Titel und Schrittweite wechseln
// mit dem Nutzer-Tab (jeder traegt fuer SEINE aktive Uebung ein)
const activeExerciseName = computed(() => {
  if (activeExerciseIndex.value < 0) return ''
  const ex = workoutExercises.value[activeExerciseIndex.value]
  return ex ? getExerciseName(aktiveId(ex, pickerUserId.value)) : ''
})

// Determine if exercise uses 1.25kg steps (barbell or machine_weight)
const useDecimalSteps = computed(() => {
  if (activeExerciseIndex.value < 0) return false
  const ex = workoutExercises.value[activeExerciseIndex.value]
  if (!ex) return false
  const exercise = getExerciseById(aktiveId(ex, pickerUserId.value))
  if (!exercise) return false
  return exercise.equipment === 'barbell' || exercise.equipment === 'machine_weight'
})

const weightValues = computed(() => {
  if (useDecimalSteps.value) {
    const vals = []
    for (let w = 1.25; w <= 300; w += 1.25) {
      vals.push(Math.round(w * 100) / 100)
    }
    return vals
  } else {
    const vals = []
    for (let w = 1; w <= 300; w += 1) {
      vals.push(w)
    }
    return vals
  }
})

// Zwei Seiten (Langhantel, Scheiben-Maschine mit Merker): drittes Rad
// "Pro Seite" links, Regel in utils/gewichtProSeite.js
const pickerZweiSeiten = computed(() => hatZweiSeiten(getExerciseById(pickerExId.value)))
const seitenWerte = computed(() => seitenRaster(useDecimalSteps.value ? 1.25 : 1, 300))
const pickerSeite = computed(() => proSeite(pickerWeight.value))
// Live-Kopplung (v2.14.1): waehrend ein Gewichts-Rad gezogen wird, steht hier,
// welches es ist und welches Gesamt gerade unter seiner Mitte liegt (auch
// zwischen zwei Positionen) — das andere Rad dreht im Verhaeltnis 2:1 mit.
// null = niemand zieht; der eingerastete Wert kommt wie bisher als pickerWeight.
const liveGewicht = ref(null)

const repsValues = computed(() => {
  const vals = []
  for (let r = 1; r <= 30; r++) vals.push(r)
  return vals
})

const pickerRecommendation = computed(() => {
  if (activeExerciseIndex.value < 0) return null
  const ex = workoutExercises.value[activeExerciseIndex.value]
  return ex ? (recommendations[aktiveId(ex, pickerUserId.value)]?.[pickerUserId.value] || null) : null
})

const pickerShouldIncrease = computed(() => {
  if (activeExerciseIndex.value < 0) return false
  const ex = workoutExercises.value[activeExerciseIndex.value]
  return ex ? (increaseFlags[aktiveId(ex, pickerUserId.value)]?.[pickerUserId.value] || false) : false
})

const pickerLastReps = computed(() => {
  if (activeExerciseIndex.value < 0) return null
  const ex = workoutExercises.value[activeExerciseIndex.value]
  return ex ? getLastReps(aktiveId(ex, pickerUserId.value), pickerUserId.value) : null
})

// --- Saetze im Rad (Regeln in utils/saetze.js, Vertrag scripts/saetze-test.mjs) ---

// Aktive Uebung des im Rad gewaehlten Nutzers
const pickerExId = computed(() => {
  if (activeExerciseIndex.value < 0) return null
  const ex = workoutExercises.value[activeExerciseIndex.value]
  return ex ? aktiveId(ex, pickerUserId.value) : null
})

// Wie viele Satz-Reiter das Rad zeigt (1 = keine Reiter, wie bisher)
const pickerSlots = computed(() =>
  pickerExId.value ? slotsFuer(pickerExId.value, pickerUserId.value) : 1
)

const pickerUserColor = computed(() =>
  authStore.users.find(u => u.id === pickerUserId.value)?.color || 'var(--color-accent)'
)

// "Letztes Mal, Satz n" — der Satz aus der letzten Einheit, ohne Steigerung
const pickerLetztesMal = computed(() => {
  if (!pickerExId.value) return null
  return satzAusEinheit(letzteEinheit[pickerExId.value]?.[pickerUserId.value] || [], pickerSatz.value)
})

// Heute gespeicherter Satz n des gewaehlten Nutzers (Reiter mit Haken)
function pickerGespeichert(n) {
  if (!pickerExId.value) return null
  return letzterSatz(saetzeHeute(pickerExId.value, pickerUserId.value).filter(s => s.setNumber === n))
}

// Ausgelassene Saetze des gewaehlten Nutzers (nur wirksame: ein doch
// gespeicherter Satz zaehlt als gemacht)
const pickerAusgelassen = computed(() =>
  pickerExId.value ? ausgelassenHeute(pickerExId.value, pickerUserId.value) : []
)

const pickerSatzAusgelassen = computed(() => pickerAusgelassen.value.includes(pickerSatz.value))

// Was ein Tipp auf "Auslassen" markieren wuerde (leer = kein Knopf). Nur wer
// mehrere Saetze erfasst; ein Satz je Uebung ist ein Referenzwert.
const pickerAuslassenNeu = computed(() => {
  if (!pickerExId.value || pickerSlots.value <= 1) return []
  return auslassenAb(pickerSatz.value, pickerSlots.value, saetzeHeute(pickerExId.value, pickerUserId.value), pickerAusgelassen.value)
})

// Vorauswahl im Rad und erster Notification-Knopf: der Standard-Nutzer des
// Geraets — ist er heute nicht aktiv, der erste aktive Nutzer.
const preferredUserId = computed(() => {
  const active = authStore.activeUsers
  return active.some(u => u.id === authStore.defaultUserId)
    ? authStore.defaultUserId
    : (active[0]?.id || authStore.defaultUserId)
})

function getExerciseName(exerciseId) {
  const name = getExerciseById(exerciseId)?.name
  return name ? toTitleCase(name) : 'Unbekannt'
}

function getExerciseNotes(exerciseId) {
  return getExerciseById(exerciseId)?.notes || ''
}

function getMuscleLabel(id) {
  return MUSCLE_GROUPS.find(m => m.id === id)?.label || id
}

// Vorschaubild der Uebung — nur wenn der gespeicherte imageKey im Manifest
// existiert, sonst null (kein kaputtes Bild-Icon bei verwaisten Keys).
function getThumbUrl(exerciseId) {
  return vorschauUrl(eintragFuerKey(bildKatalog, getExerciseById(exerciseId)?.imageKey))
}

// Grobgruppe fuer den MuscleMap-Platzhalter, wenn kein Foto zugeordnet ist
function getMuscleGroupId(exerciseId) {
  return getExerciseById(exerciseId)?.muscleGroup || ''
}

// Detailansicht (Tipp aufs Thumbnail — das Rad bleibt dem Karten-Tipp)
const showExerciseDetail = ref(false)
const detailExercise = ref(null)

function openExerciseDetail(exerciseId) {
  if (istWischNachklick()) return
  const ex = getExerciseById(exerciseId)
  if (!ex) return
  detailExercise.value = ex
  showExerciseDetail.value = true
}

// Die Detailansicht kann den Wdh-Bereich aendern (v2.17.0): beim Schliessen
// rechnet die Karte den Steigern-Knopf dieser Uebung neu — sonst stuende der
// Ring bis zum naechsten Satz oder Neustart noch auf dem alten Bereich
// (Browser-Test P4). Nur Uebungen, fuer die die Karte schon gerechnet hat.
watch(showExerciseDetail, (offen) => {
  const exId = detailExercise.value?.id
  if (offen || !exId || !steigernStand[exId]) return
  for (const user of authStore.activeUsers) steigernNeuRechnen(exId, user.id)
})

// Heute gespeicherte Saetze einer Person fuer eine Uebung
function saetzeHeute(exerciseId, userId) {
  return workoutStore.getSetsForExercise(exerciseId, userId)
}

// Wie viele Saetze die Person je Uebung erfasst (Einstellungen), mindestens
// so viele, wie heute schon gespeichert sind — 1 heisst: ein Referenzwert
function slotsFuer(exerciseId, userId) {
  return satzSlots(authStore.satzZahl(userId), saetzeHeute(exerciseId, userId))
}

// Heute ausgelassene Saetze (v2.15.0, liegen am workoutLog) — ohne die doch
// gespeicherten. Gilt ueberall: Rad, Karte, Auto-Wechsel, Sperrbildschirm.
function ausgelassenHeute(exerciseId, userId) {
  return wirksamAusgelassen(workoutStore.ausgelasseneSaetze(exerciseId, userId), saetzeHeute(exerciseId, userId))
}

// Gespeicherter Wert fuer Karte und Sperrbildschirm: der zuletzt
// eingetragene Satz von heute (mit einem Satz je Uebung ist das Satz 1)
function getSavedValue(exerciseId, userId, field) {
  const satz = letzterSatz(saetzeHeute(exerciseId, userId))
  return satz ? satz[field] : null
}

// Anzeige-Wert einer Person auf der Karte: heute gespeichert (fett), sonst
// der Vorschlag aus der letzten Einheit (kursiv). Gewicht und Wdh stammen
// immer aus EINEM Datensatz.
function kartenWert(exerciseId, userId) {
  const satz = letzterSatz(saetzeHeute(exerciseId, userId))
  if (satz) return { weight: satz.weight, reps: satz.reps, gespeichert: true }
  const rec = recommendations[exerciseId]?.[userId]
  if (rec) return { weight: rec.weight, reps: getLastReps(exerciseId, userId), gespeichert: false }
  return null
}

// Punkte fuer die Saetze auf der Karte — null bei einem Satz je Uebung.
// { slots, fertig, ausgelassen, erledigt, zustaende } (Regel: satzStand)
function satzPunkte(exerciseId, userId) {
  return satzStand(slotsFuer(exerciseId, userId), saetzeHeute(exerciseId, userId), ausgelassenHeute(exerciseId, userId))
}

// Felder je Satz fuer die Karte (null bei einem Satz je Uebung)
function kartenFelder(exerciseId, userId) {
  return satzFelder(
    slotsFuer(exerciseId, userId),
    saetzeHeute(exerciseId, userId),
    ausgelassenHeute(exerciseId, userId),
    letzteEinheit[exerciseId]?.[userId] || [],
    gewicht => mitSteigerung(exerciseId, userId, gewicht)
  )
}

// Liegt die Uebung heute anders als beim letzten Mal? { userId, lage,
// vergleich, text } — ohne Vergleich, sobald die Person hier fertig ist.
function lageFuer(exerciseId, userId, fertig) {
  const lage = lageImTraining({
    exerciseId,
    userId,
    liste: workoutExercises.value,
    saetze: workoutStore.currentSets,
    log: workoutStore.activeWorkout,
    gruppeVon: getMuscleGroupId
  })
  const vergleich = fertig ? null : lageVergleich(lageStaende[exerciseId]?.[userId], lage)
  return {
    userId,
    lage,
    vergleich,
    text: vergleich?.wert ? einheitText(vergleich.wert.saetze, authStore.satzZahl(userId)) : ''
  }
}

// Zusatz-Zeile unter den Werten, mit Farbe und Buchstabe je Person
function lageZeileFuer(nutzer, kopf) {
  const zeile = lageZeile(nutzer.map(z => z.lage), getMuscleGroupId(kopf))
  return zeile?.map(teil => ({
    ...teil,
    werte: teil.werte.map(w => {
      const user = nutzer.find(z => z.user.id === w.userId).user
      return { ...w, farbe: user.color, kuerzel: user.name.charAt(0) }
    })
  })) || null
}

// Schluessel je Karte: die geplante Uebung, bei doppelten mit Zaehler. Bleibt
// beim Ringwechsel UND beim Verschieben gleich (ohne Platz in der Liste), sonst
// baute Vue die Karten neu auf.
const kartenSchluessel = computed(() => {
  const gesehen = {}
  return workoutExercises.value.map(e => {
    const basis = e.basisExerciseId || e.exerciseId
    gesehen[basis] = (gesehen[basis] || 0) + 1
    return `${basis}-${gesehen[basis]}`
  })
})

// Alles, was eine Karte zeigt, einmal vorgerechnet (statt dieselben Aufrufe
// im Template mehrfach zu wiederholen). Haengt an Saetzen, Vorschlaegen,
// Nutzern und Einstellungen — Vue rechnet bei jeder Aenderung neu.
const kartenZeilen = computed(() => workoutExercises.value.map((entry, index) => {
  const kopf = kopfId(entry)
  const nutzer = authStore.activeUsers.map(user => {
    const exId = aktiveId(entry, user.id)
    const stand = steigernStand[exId]?.[user.id]
    const steigernZustand = knopfZustand({
      markiert: stand?.markiert,
      faellig: stand?.faellig,
      aktiv: authStore.steigernErinnerung(user.id)
    })
    const wert = kartenWert(exId, user.id)
    const punkte = satzPunkte(exId, user.id)
    const fertig = punkte ? punkte.erledigt >= punkte.slots : !!wert?.gespeichert
    return {
      user,
      exId,
      wert,
      felder: kartenFelder(exId, user.id),
      steigern: increaseFlags[exId]?.[user.id] || false,
      steigernZustand,
      steigernText: knopfText({ zustand: steigernZustand, grund: stand?.grund, wochen: stand?.wochen, max: stand?.max, name: user.name }),
      punkte,
      lage: lageFuer(exId, user.id, fertig),
      eigene: wechselAnzeige(entry, user.id, preferredUserId.value).eigene
    }
  })
  return {
    entry,
    index,
    schluessel: kartenSchluessel.value[index],
    kopf,
    notiz: getExerciseNotes(kopf),
    // Ziel des gemeinsamen Wechsels, gemessen an der Uebung im Titel
    ziel: wechselAnzeige(entry, preferredUserId.value, preferredUserId.value).ziel,
    standardMoeglich: kannStandardMerken(index),
    istStandard: kartenStandard(entry, standardReihenfolge.value) === kopf,
    nutzer,
    lageZeile: lageZeileFuer(nutzer, kopf)
  }
}))

// Dieselbe Auskunft im Rad, fuer den gewaehlten Satz und mit Datum:
// "Als 1. Rücken-Übung (09.12.): 40kg x 12"
const pickerLage = computed(() => {
  const z = kartenZeilen.value[activeExerciseIndex.value]?.nutzer.find(n => n.user.id === pickerUserId.value)
  const wert = z?.lage.vergleich?.wert
  if (!wert) return ''
  const satz = pickerSlots.value > 1
    ? wert.saetze.find(s => s.setNumber === pickerSatz.value)
    : letzterSatz(wert.saetze)
  if (!satz) return ''
  const wdh = satz.reps != null ? ` x ${satz.reps}` : ''
  return `${lageText(z.lage.lage, getMuscleGroupId(z.exId))} (${formatDayShort(wert.date)}): ${satz.weight}kg${wdh}`
})

// Wdh der letzten Einheit — aus DEMSELBEN gespeicherten Satz wie der
// Gewichtsvorschlag daneben. Vorher standen beide in getrennten Speichern, die
// nacheinander gefuellt wurden: der Vorschlag nur bei einem Treffer, die Wdh
// dagegen immer. Blieb die zweite Abfrage leer, zeigte die Karte das Gewicht
// ohne Wdh, bis die App neu startete (Gabriel beim Uebungstausch, 15.09.2026).
function getLastReps(exerciseId, userId) {
  return recommendations[exerciseId]?.[userId]?.reps ?? null
}

// Gewichtsschritt der Uebung: 1.25 kg fuer Langhantel/Maschine, sonst 1 kg
function getWeightStep(exerciseId) {
  const eq = getExerciseById(exerciseId)?.equipment
  return eq === 'barbell' || eq === 'machine_weight' ? 1.25 : 1
}

// Steigern-Merker auf ein Gewicht von letztem Mal: Schrittweite aufschlagen
function mitSteigerung(exerciseId, userId, gewicht) {
  return increaseFlags[exerciseId]?.[userId]
    ? Math.round((gewicht + getWeightStep(exerciseId)) * 100) / 100
    : gewicht
}

async function loadRecommendations() {
  const paare = new Map()
  for (const ex of workoutExercises.value) {
    // Je Nutzer SEINE aktive Uebung (Schnellwechsel-Ring) — der Schluessel in
    // recommendations/increaseFlags ist immer die Uebung, die er wirklich
    // macht. Die uebrigen Ring-Uebungen gleich mit: dann stehen die Werte
    // schon bereit, wenn er wechselt, und die Schiebe-Animation zeigt keine
    // leere Zeile.
    for (const user of authStore.activeUsers) {
      for (const exId of new Set([aktiveId(ex, user.id), ...ringFuer(ex)])) {
        await ladeVorschlag(exId, user.id, gruppeFuer(ex, exId))
        paare.set(`${exId}|${user.id}`, { exerciseId: exId, userId: user.id })
      }
    }
  }
  // Nur eine Zusatz-Auskunft: scheitert sie, fehlt die Zeile, sonst nichts
  try {
    await ladeLagen([...paare.values()], workoutStore.activeWorkout?.id)
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Vergleich nach Reihenfolge nicht geladen:', err)
  }
}

// Uebungsgruppe fuer die Steigern-Erinnerung: der Ring der Karte. Steht nach
// einem freien Tausch eine Uebung ausserhalb des Rings auf der Karte, zaehlt
// sie allein — ihre Saetze mit fremden Uebungen zu mischen, waere falsch.
function gruppeFuer(entry, exId) {
  const ring = ringFuer(entry)
  return ring.includes(exId) ? ring : [exId]
}

// Gruppe zu einer Uebung ohne bekannte Karte (Tipp, Speichern, Rueckgaengig):
// die erste Karte, deren Ring oder Uebung sie ist
function gruppeZuUebung(exId, userId) {
  const entry = workoutExercises.value.find(e => ringFuer(e).includes(exId) || aktiveId(e, userId) === exId)
  return entry ? gruppeFuer(entry, exId) : [exId]
}

// Alle gespeicherten Saetze der Person in den Uebungen der Gruppe (heute
// eingeschlossen: "heute zaehlt mit, sobald ein Satz da ist")
async function gruppenSaetze(gruppe, userId) {
  const listen = await Promise.all(gruppe.map(id =>
    db.setLogs.where('[exerciseId+userId]').equals([id, userId]).toArray()
  ))
  return listen.flat()
}

async function ladeVorschlag(exId, userId, gruppe = gruppeZuUebung(exId, userId)) {
  if (!recommendations[exId]) recommendations[exId] = {}
  if (!increaseFlags[exId]) increaseFlags[exId] = {}
  if (!letzteEinheit[exId]) letzteEinheit[exId] = {}
  if (!steigernStand[exId]) steigernStand[exId] = {}

  // Alle Saetze der letzten Einheit OHNE das laufende Workout — sonst wuerde
  // nach dem ersten Satz von heute "letztes Mal" zu "heute"
  const letzte = await getLastSets(exId, userId, workoutStore.activeWorkout?.id)
  letzteEinheit[exId][userId] = letzte

  const shouldInc = letzte.some(s => s.increaseNextTime)
  increaseFlags[exId][userId] = shouldInc

  // Der Satz fuer die Karte: mit einem Satz je Uebung der zuletzt
  // eingetragene (wie bis v2.3), mit mehreren Saetzen deren Satz 1
  const basis = vorschlagsSatz(letzte, authStore.satzZahl(userId))
  if (basis) {
    // Steigern-Merker wirkt direkt auf den Vorschlag: Schrittweite aufschlagen,
    // der Pfeil im UI zeigt dann nur noch an, DASS erhoeht wurde.
    const weight = mitSteigerung(exId, userId, basis.weight)
    // basis traegt die Wdh dieses Satzes mit — getLastReps liest sie von
    // hier. Ein Eintrag, ein Paar: das Rad startet mit dem, was die Karte
    // zeigt, und ein leeres Abfrageergebnis kann kein halbes Paar hinterlassen.
    recommendations[exId][userId] = { ...basis, weight }
  }

  // Steigern-Knopf: "markiert" aus demselben Ort, den der Tipp beschreibt;
  // die Erinnerung aus allen Saetzen der Gruppe (Regeln: utils/steigerung.js).
  // Ein Fehler hier darf den Vorschlag nicht kippen — dann eben kein Ring.
  const markiert = istMarkiert(saetzeHeute(exId, userId), letzte)
  try {
    const bereich = await ladeWdhBereich(userId, exId)
    const r = erinnerung({
      setLogs: await gruppenSaetze(gruppe, userId),
      gruppe,
      exerciseId: exId,
      userId,
      bereich,
      markiert,
      heute: getToday(),
      // In der Deload-Woche kein Ring, sie zaehlt nicht als Stillstand;
      // ihre Saetze zaehlen mit (v2.20.1)
      deloadWochen: await deloadWochenVon(userId)
    })
    steigernStand[exId][userId] = { markiert, faellig: r.faellig, grund: r.grund, wochen: r.wochen, max: bereich.max }
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Steigern-Erinnerung nicht berechnet:', exId, userId, err)
    steigernStand[exId][userId] = { markiert, faellig: false, grund: null, wochen: 0, max: null }
  }
}

// Vorschlag fuer Satz n aus der letzten Einheit, inkl. Steigerung. Satz 1
// (bzw. der eine Referenzwert) ist genau der Eintrag in `recommendations`,
// den auch Karte und Sperrbildschirm zeigen; jeder weitere Satz kommt aus
// demselben Satz der letzten Einheit — Gewicht und Wdh aus einem Datensatz.
function satzVorschlag(exId, userId, n) {
  if (n === 1) {
    const rec = recommendations[exId]?.[userId]
    return rec ? { weight: rec.weight, reps: getLastReps(exId, userId) } : null
  }
  const satz = satzAusEinheit(letzteEinheit[exId]?.[userId] || [], n)
  if (!satz) return null
  return { weight: mitSteigerung(exId, userId, satz.weight), reps: satz.reps }
}

// --- Workout-Notiz und Zyklustag (P11): beide Felder liegen am workoutLog ---

const showNoteModal = ref(false)
const showCycleModal = ref(false)
const noteDraft = ref('')
const cycleDraft = ref(1)

// Additiv gelesen: alte workoutLogs ohne note/cycleDays bleiben gueltig
const workoutNote = computed(() => workoutStore.activeWorkout?.note || '')

// Der Zyklus-Nutzer: der aktive Nutzer mit zyklus: true (siehe constants.js)
const zyklusUser = computed(() => authStore.activeUsers.find(u => u.zyklus) || null)

// Vorlesetext der Farbkreise im Kopf (die Namen, mit Komma getrennt)
const aktiveNamen = computed(() => authStore.activeUsers.map(u => u.name).join(', '))

const currentCycleDay = computed(() => {
  const uid = zyklusUser.value?.id
  const days = workoutStore.activeWorkout?.cycleDays
  return uid && days && days[uid] != null ? days[uid] : null
})

// Vorlesetext der Zyklustag-Zeile: sagt, was ein Tipp tut
const zyklusLabel = computed(() => {
  if (currentCycleDay.value != null) return `Zyklustag ${currentCycleDay.value}, tippen zum Aendern`
  if (zyklusErrechnet.value) return `Zyklustag errechnet ${zyklusErrechnet.value.tag}, tippen zum Bestaetigen`
  return 'Zyklustag eintragen'
})

const deloadLabel = computed(() => `Deload-Woche: ${deloadImTraining.value.map(u => u.name).join(', ')}`)

const cycleValues = computed(() => {
  const vals = []
  for (let d = 1; d <= 45; d++) vals.push(d)
  return vals
})

function openNoteModal() {
  noteDraft.value = workoutNote.value
  showNoteModal.value = true
}

async function saveNote() {
  await workoutStore.updateWorkoutNote(noteDraft.value.trim())
  showNoteModal.value = false
}

// Woraus der Vorschlag im Rad stammt (seit v2.12.0) — nur gesetzt, wenn das
// Rad mit einem errechneten Tag startet. Gespeichert wird weiter erst mit
// "Speichern".
const cycleVorschlag = ref(null)

async function openCycleModal() {
  cycleVorschlag.value = null
  if (currentCycleDay.value != null) {
    cycleDraft.value = currentCycleDay.value
  } else {
    const errechnet = await errechneZyklustagFuer(zyklusUser.value?.id, workoutStore.activeWorkout?.date)
    cycleDraft.value = errechnet?.tag ?? 1
    cycleVorschlag.value = errechnet
  }
  showCycleModal.value = true
}

async function saveCycleDay() {
  if (!zyklusUser.value) return
  await workoutStore.setCycleDay(zyklusUser.value.id, cycleDraft.value)
  showCycleModal.value = false
}

// Periode hat begonnen: ein Tipp statt das Rad bis 1 zu drehen (v2.16.0)
async function saveNeuerZyklus() {
  if (!zyklusUser.value) return
  await workoutStore.setCycleDay(zyklusUser.value.id, 1)
  showCycleModal.value = false
}

// Oben im Training (v2.16.0): traegt das Training keinen Tag, zeigt die
// Zeile blass den errechneten. Spaete Antworten (Training gewechselt, Tag
// inzwischen gespeichert) werden verworfen.
const zyklusErrechnet = ref(null)
watch(
  () => [workoutStore.activeWorkout?.id, workoutStore.activeWorkout?.date, zyklusUser.value?.id, currentCycleDay.value],
  async ([logId, datum, userId, gespeichert]) => {
    if (!logId || !userId || gespeichert != null) {
      zyklusErrechnet.value = null
      return
    }
    const errechnet = await errechneZyklustagFuer(userId, datum)
    if (workoutStore.activeWorkout?.id === logId && currentCycleDay.value == null) {
      zyklusErrechnet.value = errechnet
    }
  },
  { immediate: true }
)

async function removeCycleDay() {
  if (!zyklusUser.value) return
  await workoutStore.setCycleDay(zyklusUser.value.id, null)
  showCycleModal.value = false
}

// --- Schnellwechsel-Ring (P10, seit v2.10.0 fuer alle gemeinsam): Regeln in
// --- utils/uebungsRing.js, Vertrag in scripts/uebungsring-test.mjs ---

// Wessen Stern zuerst zaehlt, falls alte Plan-Eintraege je Nutzer
// verschiedene Standards tragen: der bevorzugte Nutzer, dann die uebrigen
// aktiven, dann alle anderen.
const standardReihenfolge = computed(() => {
  const ids = [preferredUserId.value, ...authStore.activeUsers.map(u => u.id), ...authStore.users.map(u => u.id)]
  return [...new Set(ids)]
})

// Beim Aufbau der Workout-Liste bekommt jeder Eintrag seine Basis (die
// geplante Uebung). Beim ERSTEN Aufbau aus der Plan-Liste beginnt die Karte
// mit ihrem Standard (`bevorzugt`), fuer alle. Gespeicherte Eintraege
// (Resume/Override) tragen immer `userExerciseIds` und behalten ihren Stand.
function mitBasis(list) {
  return list.map(e => {
    const eintrag = { ...e, basisExerciseId: e.basisExerciseId || e.exerciseId }
    return eintrag.userExerciseIds ? eintrag : startMitStandard(eintrag, standardReihenfolge.value)
  })
}

// Ring der Karte (fuers v-if der Wechsel-Zeile)
function getRing(entry) {
  return ringFuer(entry)
}

// Aktive Uebung eines Nutzers an dieser Karte
function aktiveId(entry, userId) {
  return aktiveUebungId(entry, userId)
}

// Kopf der Karte (Titel, Thumbnail, Detailansicht): die Uebung der Karte.
// Nur Altbestand mit Abweichungen kennt verschiedene Uebungen — dann die des
// bevorzugten Nutzers.
function kopfId(entry) {
  return aktiveUebungId(entry, preferredUserId.value)
}

// Standards lassen sich nur fuer echte Plan-Positionen merken — nicht fuer
// Quick-Adds und nicht im individuellen Training (wie beim dauerhaften Tausch).
function kannStandardMerken(index) {
  const day = currentDay.value
  if (!day?.id || workoutStore.activeWorkout?.isCustom) return false
  return planPositionFuer(index) >= 0
}

// Plan-Position eines Workout-Eintrags: ueber den Index (solange er in der
// Plan-Liste liegt und die Basis stimmt), sonst ueber die Basis-Uebung.
function planPositionFuer(index) {
  const day = currentDay.value
  const entry = workoutExercises.value[index]
  if (!day?.exercises || !entry) return -1
  if (index < day.exercises.length && day.exercises[index].exerciseId === entry.basisExerciseId) return index
  return day.exercises.findIndex(e => e.exerciseId === entry.basisExerciseId)
}

// Stern: die Uebung der Karte als Standard dieses Plan-Platzes merken, fuer
// alle Nutzer (erneuter Tipp entfernt ihn). Gesynct — gilt auf allen Geraeten.
async function merkeStandard(index) {
  if (istWischNachklick()) return
  const entry = workoutExercises.value[index]
  const day = currentDay.value
  const planIndex = planPositionFuer(index)
  if (!entry || planIndex < 0 || !day?.id) return
  // Massgeblich ist der Plan-Eintrag (er traegt den gespeicherten Stern), der
  // Ring kommt vom Workout-Eintrag (Basis + Alternativen sind dieselben)
  const planEintrag = { ...entry, bevorzugt: day.exercises[planIndex].bevorzugt }
  const neu = toggleStandard(planEintrag, authStore.users.map(u => u.id), kopfId(entry), standardReihenfolge.value)
  // Kopier-Leitplanke wie beim dauerhaften Tausch; basisExerciseId und
  // userExerciseIds gehoeren dem Workout-Log, nicht dem Plan
  const updated = day.exercises.map((e, i) => ({
    ...e,
    alternativen: [...(e.alternativen || [])],
    bevorzugt: i === planIndex ? neu : { ...(e.bevorzugt || {}) }
  }))
  await plansStore.updateTrainingDay(day.id, { exercises: updated })
  // updateTrainingDay ersetzt das Objekt im Store — Referenz nachziehen
  currentDay.value = plansStore.trainingDays.find(d => d.id === day.id) || day
  // Stern sofort sichtbar und nach Resume erhalten: auch am Workout-Eintrag
  workoutExercises.value[index] = { ...entry, bevorzugt: neu }
  await workoutStore.persistWorkoutExercises(workoutExercises.value)
}

// Richtung der Schiebe-Animation beim Wechsel (Gabriel 26.09.2026): vorwaerts
// (Tipp, Wisch nach links) rutscht die Uebung nach links weg und die neue
// kommt von rechts; rueckwaerts (Wisch nach rechts) umgekehrt. Die
// Transitions haengen am Schluessel der Uebung — der Karten-Schluessel
// bleibt beim Ringwechsel gleich, sonst gaebe es keine Animation.
const schiebeRichtung = ref('vor')
const schiebeName = computed(() => `schieben-${schiebeRichtung.value}`)

// Alle Nutzer der Karte zusammen eine Uebung weiter (Gabriel 04.10.2026 —
// vorher wechselte ein Wisch nur einen, der andere blieb unbemerkt stehen)
async function wechsleKarte(index, dir = 1) {
  const neu = gemeinsamWeiter(workoutExercises.value[index], preferredUserId.value, dir)
  if (!neu) return
  schiebeRichtung.value = dir > 0 ? 'vor' : 'zurueck'
  workoutExercises.value[index] = neu
  // Gleicher Weg wie beim Tausch: Abweichung am Log sichern, Empfehlungen
  // und Notification nachziehen
  await workoutStore.persistWorkoutExercises(workoutExercises.value)
  await loadRecommendations()
  updateNotification()
}

function tapRing(index) {
  if (istWischNachklick()) return
  wechsleKarte(index, 1)
}

// Wisch-Erkennung auf der Karte: horizontal (|dx| > 40 px und |dx| > 2|dy|)
// wechselt im Ring; vertikales Scrollen bleibt unberuehrt (passive Listener,
// kein preventDefault). Manche WebViews feuern nach einem Wisch trotzdem noch
// ein click auf das Element unterm Finger — der Zeitstempel faengt diesen
// Nachklick in allen Klick-Zielen der Karte ab.
const touchStart = { x: 0, y: 0 }
let letzterWischUm = 0

function istWischNachklick() {
  return Date.now() - letzterWischUm < 400
}

function onCardTouchStart(e) {
  touchStart.x = e.touches[0].clientX
  touchStart.y = e.touches[0].clientY
}

function onCardTouchEnd(e, index) {
  // Diese Beruehrung hat die Karte verschoben — das ist kein Wisch
  if (ziehen.value) return
  const dx = e.changedTouches[0].clientX - touchStart.x
  const dy = e.changedTouches[0].clientY - touchStart.y
  if (Math.abs(dx) <= 40 || Math.abs(dx) <= 2 * Math.abs(dy)) return
  letzterWischUm = Date.now()
  // Ohne Alternativen loest Wischen nichts aus (nur der Nachklick-Schutz greift)
  if (getRing(workoutExercises.value[index]).length <= 1) return
  // Egal wo auf der Karte: alle wechseln zusammen. Wisch nach links =
  // vorwaerts im Ring, nach rechts = zurueck
  wechsleKarte(index, dx < 0 ? 1 : -1)
}

// --- Reihenfolge von heute aendern (v2.23.0): Griff halten und ziehen ---
// Gilt nur fuer dieses Training (Liste am workoutLog), der Plan bleibt. Den
// Ablauf der Geste regelt useZiehSortieren. Nach jedem Loslassen faengt der
// Nachklick-Schutz das click ab — sonst ginge "Uebung tauschen" auf.
const { ziehen, start: starteZiehen, stil: ziehStil, istGezogen, onKontextmenue } = useZiehSortieren({
  eintrag: '.exercise-card',
  onLosgelassen: () => { letzterWischUm = Date.now() },
  onVerschoben: verschiebeKarte
})

async function verschiebeKarte(von, nach) {
  const vorher = workoutExercises.value
  // Merkt sich nur die zuletzt geoeffnete Karte; der Platz stimmt nicht mehr
  activeExerciseIndex.value = -1
  workoutExercises.value = verschiebe(vorher, von, nach)
  try {
    await workoutStore.persistWorkoutExercises(workoutExercises.value)
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Reihenfolge nicht gespeichert:', workoutStore.activeWorkout?.id, err)
    workoutExercises.value = vorher
    zeigeRueckgaengigFehler(`${err?.name || 'Fehler'} · Verschieben ${workoutStore.activeWorkout?.id}`, 'Die Reihenfolge wurde nicht gespeichert. Bitte noch einmal ziehen.')
    return
  }
  updateNotification()
}

function openExerciseInput(index) {
  if (istWischNachklick()) return
  activeExerciseIndex.value = index
  // Standard-Nutzer vorausgewaehlt (pro Geraet); nicht aktiv -> erster aktiver
  waehleImRad(preferredUserId.value)
  showWheelPicker.value = true
}

// Offener Satz einer Person an der Karte im Rad (fuer die aktive Uebung
// DIESER Person, Schnellwechsel-Ring) — null, wenn alle gespeichert sind
function offenerSatzImRad(userId) {
  const ex = workoutExercises.value[activeExerciseIndex.value]
  if (!ex) return null
  const exId = aktiveId(ex, userId)
  return offenerSatz(slotsFuer(exId, userId), saetzeHeute(exId, userId), ausgelassenHeute(exId, userId))
}

// Person (und Satz) im Rad waehlen und die Raeder vorbelegen. Ohne Satz:
// der erste offene; ist nichts mehr offen, der hoechste gespeicherte (zum
// Korrigieren — nicht ein ausgelassener), ganz ohne Saetze der letzte.
function waehleImRad(userId, satz = null) {
  pickerUserId.value = userId
  const exId = pickerExId.value
  const hoechster = exId ? letzterSatz(saetzeHeute(exId, userId))?.setNumber : null
  pickerSatz.value = satz ?? offenerSatzImRad(userId) ?? hoechster ?? pickerSlots.value
  radVorbelegen()
}

function waehleSatz(n) {
  pickerSatz.value = n
  radVorbelegen()
}

// Vorbelegung fuer den gewaehlten Satz (Regel: vorbelegung in utils/saetze.js):
// heute gespeichert -> dieser Satz, sonst der Satz davor von heute, sonst der
// Vorschlag aus der letzten Einheit, sonst 20 kg x 10. ?? statt ||: 0 kg
// (Koerpergewichtsuebung) ist ein gueltiger Wert.
function radVorbelegen() {
  const exId = pickerExId.value
  if (!exId) return
  const userId = pickerUserId.value
  liveGewicht.value = null
  const v = vorbelegung(saetzeHeute(exId, userId), pickerSatz.value, satzVorschlag(exId, userId, pickerSatz.value))
  pickerWeight.value = v?.weight ?? 20
  pickerReps.value = v?.reps ?? 10
  pickerQuelle.value = v?.quelle || null
}

async function savePickerValues() {
  const ex = workoutExercises.value[activeExerciseIndex.value]
  const userId = pickerUserId.value
  // Der Satz gehoert zur aktiven Uebung DES NUTZERS — bei Altbestand mit
  // Abweichung landet ein Latzug-Satz bei Latzug, ein Klimmzug-Satz bei Klimmzug
  const exId = aktiveId(ex, userId)
  const rueckweg = await workoutStore.saveSet(exId, userId, pickerSatz.value, pickerWeight.value, pickerReps.value)
  if (rueckweg) zeigeRueckgaengig(rueckweg, pickerSlots.value)
  weiterImRad(userId)
  // Heute zaehlt mit: wer gerade oben im Bereich ankam oder zum dritten Mal
  // gleich blieb, sieht die Erinnerung direkt nach dem Speichern
  await steigernNeuRechnen(exId, userId, ex ? gruppeFuer(ex, exId) : undefined)
}

// Vorschlag und Steigern-Knopf einer Uebung neu laden (nach Speichern,
// Rueckgaengig und Tipp auf den Knopf). Fehler nur ins Log: der Satz ist
// dann trotzdem gespeichert.
async function steigernNeuRechnen(exId, userId, gruppe) {
  try {
    await ladeVorschlag(exId, userId, gruppe)
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Vorschlag nicht neu geladen:', exId, userId, err)
  }
}

// Saetze auslassen (v2.15.0): der gewaehlte und alle spaeteren offenen
// (Regel: auslassenAb). Danach weiter wie nach dem Speichern.
async function lasseAus() {
  const exId = pickerExId.value
  const userId = pickerUserId.value
  const neu = pickerAuslassenNeu.value
  if (!exId || neu.length === 0) return
  try {
    const rueckweg = await workoutStore.setzeAusgelassen(exId, userId, [...workoutStore.ausgelasseneSaetze(exId, userId), ...neu])
    if (!rueckweg) return
    zeigeAuslassenRueckgaengig({ ...rueckweg, neu })
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Auslassen fehlgeschlagen:', exId, userId, err)
    zeigeRueckgaengigFehler(`${err?.name || 'Fehler'} · Auslassen ${exId}`, 'Auslassen hat nicht geklappt. Bitte noch einmal tippen.')
    return
  }
  weiterImRad(userId)
}

// Ausgelassenen Satz wieder oeffnen: er ist dann wieder "offen" und wird
// vorbelegt wie jeder offene Satz. Doch speichern geht auch ohne diesen Schritt.
async function oeffneWieder() {
  const exId = pickerExId.value
  const userId = pickerUserId.value
  const n = pickerSatz.value
  if (!exId) return
  try {
    await workoutStore.setzeAusgelassen(exId, userId, ohneSatz(workoutStore.ausgelasseneSaetze(exId, userId), n))
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Wieder oeffnen fehlgeschlagen:', exId, userId, n, err)
    zeigeRueckgaengigFehler(`${err?.name || 'Fehler'} · Oeffnen ${exId}`, 'Wieder öffnen hat nicht geklappt. Bitte noch einmal tippen.')
    return
  }
  radVorbelegen()
  updateNotification()
}

// Nach Speichern oder Auslassen: wohin das Rad geht
function weiterImRad(userId) {
  // Auto-Wechsel (Regel: naechsterSchritt in utils/saetze.js): reihum der
  // naechste AKTIVE Nutzer mit offenem Satz (gemessen an SEINER aktiven
  // Uebung), sonst der naechste Satz desselben Nutzers, sonst schliessen.
  // Mit einem Satz je Uebung und einem aktiven Nutzer schliesst das Rad.
  // Ausgelassene Saetze sind nicht offen.
  const schritt = naechsterSchritt(authStore.activeUsers.map(u => u.id), userId, offenerSatzImRad)
  if (schritt) {
    waehleImRad(schritt.userId, schritt.satz)
    // Bleibt das Rad beim selben Nutzer (naechster Satz), beginnt jetzt seine
    // Pause — oft mit gesperrtem Handy: der Sperrbildschirm soll den
    // gespeicherten Satz schon kennen. Beim Wechsel zum Partner wie bisher
    // erst beim Schliessen.
    if (schritt.userId === userId) updateNotification()
    return
  }

  showWheelPicker.value = false
  activeExerciseIndex.value = -1
  updateNotification()
}

// --- Rueckgaengig nach dem Speichern (v2.14.0) ---
// Gabriel 17.10.2026: im falschen Namens-Reiter eingetragen und so das
// Gewicht der anderen Person ueberschrieben. Nach jedem Speichern steht 5 s
// lang ein Knopf bereit; nur das zuletzt Gespeicherte laesst sich
// zuruecknehmen. Das Rad bleibt, wo es ist — meist steht es schon bei der
// naechsten Person, fuer die der Wert eigentlich gedacht war.
const RUECKGAENGIG_MS = 5000
const rueckgaengig = ref(null) // { rueckweg, text, nr }
let rueckgaengigTimer = null
let rueckgaengigNr = 0

function zeigeRueckgaengig(rueckweg, slots) {
  clearTimeout(rueckgaengigTimer)
  const name = authStore.users.find(u => u.id === rueckweg.userId)?.name || ''
  const satz = slots > 1 ? ` Satz ${rueckweg.setNumber}` : ''
  rueckgaengig.value = {
    rueckweg,
    text: `${name}${satz}: ${rueckweg.weight} kg × ${rueckweg.reps} gespeichert`,
    nr: ++rueckgaengigNr
  }
  rueckgaengigTimer = setTimeout(versteckeRueckgaengig, RUECKGAENGIG_MS)
}

// Dieselbe Leiste nach dem Auslassen: "Eins: Satz 3 ausgelassen · Rückgängig"
function zeigeAuslassenRueckgaengig(rueckweg) {
  clearTimeout(rueckgaengigTimer)
  const name = authStore.users.find(u => u.id === rueckweg.userId)?.name || ''
  rueckgaengig.value = {
    rueckweg,
    text: `${name}: ${satzListeText(rueckweg.neu)} ausgelassen`,
    nr: ++rueckgaengigNr
  }
  rueckgaengigTimer = setTimeout(versteckeRueckgaengig, RUECKGAENGIG_MS)
}

function versteckeRueckgaengig() {
  clearTimeout(rueckgaengigTimer)
  rueckgaengigTimer = null
  rueckgaengig.value = null
}

// Hat das Zuruecknehmen nicht geklappt, sagt die Leiste es (ohne Knopf),
// darunter die Diagnose-Zeile, die auch im Log steht
function zeigeRueckgaengigFehler(diagnose, text = 'Rückgängig hat nicht geklappt. Bitte den Wert von Hand korrigieren.') {
  clearTimeout(rueckgaengigTimer)
  rueckgaengig.value = {
    fehler: true,
    text,
    diagnose: `Technische Ursache: ${diagnose}`,
    nr: ++rueckgaengigNr
  }
  rueckgaengigTimer = setTimeout(versteckeRueckgaengig, 8000)
}

async function macheRueckgaengig() {
  const eintrag = rueckgaengig.value
  versteckeRueckgaengig()
  if (!eintrag) return
  const { rueckweg } = eintrag
  if (rueckweg.art === 'auslassen') {
    await auslassenZuruecknehmen(rueckweg)
    return
  }
  try {
    const ok = await workoutStore.undoSet(rueckweg)
    if (!ok) {
      console.warn('[Fitness Tracker] [WARN] Rueckgaengig ohne Wirkung, Satz nicht im laufenden Training:', rueckweg.setId)
      zeigeRueckgaengigFehler(`Satz nicht im laufenden Training · ID ${rueckweg.setId}`)
      return
    }
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Rueckgaengig fehlgeschlagen:', rueckweg.setId, err)
    zeigeRueckgaengigFehler(`${err?.name || 'Fehler'} · ID ${rueckweg.setId}`)
    return
  }
  // Steht das Rad noch bei derselben Person und Uebung (eine Person, mehrere
  // Saetze), zurueck auf den zurueckgenommenen Satz — mit den eben
  // eingetragenen Werten, damit nur der Fehler korrigiert werden muss
  if (showWheelPicker.value && pickerUserId.value === rueckweg.userId && pickerExId.value === rueckweg.exerciseId) {
    waehleImRad(rueckweg.userId, rueckweg.setNumber)
    pickerWeight.value = rueckweg.weight
    pickerReps.value = rueckweg.reps
  }
  updateNotification()
  await steigernNeuRechnen(rueckweg.exerciseId, rueckweg.userId)
}

// Rueckgaengig nach dem Auslassen: die Liste von vorher zurueck; steht das
// Rad noch bei derselben Person und Uebung, auf den ersten wieder offenen Satz
async function auslassenZuruecknehmen(rueckweg) {
  try {
    const ok = await workoutStore.undoAuslassen(rueckweg)
    if (!ok) {
      console.warn('[Fitness Tracker] [WARN] Rueckgaengig ohne Wirkung, Training nicht mehr aktiv:', rueckweg.workoutLogId)
      zeigeRueckgaengigFehler(`Training nicht mehr aktiv · ID ${rueckweg.workoutLogId}`, 'Rückgängig hat nicht geklappt. Bitte den Satz im Rad wieder öffnen.')
      return
    }
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Auslassen zuruecknehmen fehlgeschlagen:', rueckweg.workoutLogId, err)
    zeigeRueckgaengigFehler(`${err?.name || 'Fehler'} · ID ${rueckweg.workoutLogId}`, 'Rückgängig hat nicht geklappt. Bitte den Satz im Rad wieder öffnen.')
    return
  }
  if (showWheelPicker.value && pickerUserId.value === rueckweg.userId && pickerExId.value === rueckweg.exerciseId) {
    waehleImRad(rueckweg.userId, Math.min(...rueckweg.neu))
  }
  updateNotification()
}

// Tipp auf den Steigern-Knopf (auch auf die Erinnerung = annehmen): der
// Merker liegt an den Saetzen, danach Vorschlag und Knopf neu aus den Daten —
// vor dem ersten Satz von heute steht der Vorschlag so sofort einen Schritt
// hoeher (vorher erst nach einem Neustart)
async function toggleIncrease(exerciseId, userId) {
  if (istWischNachklick()) return
  try {
    await workoutStore.toggleIncreaseNextTime(exerciseId, userId)
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Steigern-Merker nicht gespeichert:', exerciseId, userId, err)
    zeigeRueckgaengigFehler(`${err?.name || 'Fehler'} · Steigern ${exerciseId}`, 'Steigern hat nicht geklappt. Bitte noch einmal tippen.')
    return
  }
  await steigernNeuRechnen(exerciseId, userId)
  updateNotification()
}

// Bestaetigte Nutzer-Auswahl ueber die Farbkreise im Kopf: der Store ist schon
// aktualisiert (UserSelectModal), hier bleibt nur, die Besetzung am laufenden
// Workout-Log nachzuziehen — gespeicherte Saetze bleiben unangetastet.
async function onActiveUsersChanged(userIds) {
  if (workoutStore.isWorkoutActive) {
    await workoutStore.updateWorkoutUsers(userIds)
    // Ein neu dazugekommener Nutzer braucht seine Empfehlungen, und die
    // Notification darf nur noch die aktive Besetzung zeigen.
    await loadRecommendations()
    updateNotification()
  }
}

async function enableNotifications() {
  const granted = await requestNotificationPermission()
  showNotifBanner.value = false
  if (granted && currentDay.value) {
    updateNotification()
  }
}

// Daten fuer die Knoepfe in der Sperrbildschirm-Notification: je Nutzer die
// Warteschlange der noch offenen Uebungen samt fertigem setLog-Datensatz.
// Der Service Worker schreibt beim Knopfdruck den ersten Eintrag in IndexedDB —
// auch bei geschlossener App (siehe public/sw-custom.js).
//
// Android zeigt nur ZWEI Knoepfe. Platz 2 gehoert fest "Workout beenden",
// Platz 1 dem Quick-Log des Standard-Nutzers (hat der alles eingetragen,
// rueckt der andere Nutzer nach). Dieselbe Regel steckt im Service Worker,
// der die Notification nach jedem Knopfdruck neu aufbaut.
function buildNotificationActions(userOrder, queues, userNames) {
  const actions = []
  for (const userId of userOrder) {
    const queue = queues[userId] || []
    if (queue.length > 0) {
      actions.push({ action: `log-${userId}`, title: `${userNames[userId]} OK: ${queue[0].label}` })
      break
    }
  }
  actions.push({ action: 'finish-workout', title: 'Workout beenden' })
  return actions
}

function buildNotificationQuickLog() {
  const aw = workoutStore.activeWorkout
  if (!aw) return { actions: [], data: null }
  const queues = {}
  const userNames = {}
  // Nur AKTIVE Nutzer, bevorzugter zuerst: er bekommt den einen
  // Quick-Log-Knopf (Standard-Nutzer, wenn aktiv — sonst der erste aktive)
  const orderedUsers = [
    ...authStore.activeUsers.filter(u => u.id === preferredUserId.value),
    ...authStore.activeUsers.filter(u => u.id !== preferredUserId.value)
  ]
  for (const user of orderedUsers) {
    userNames[user.id] = user.name
    const queue = []
    for (const ex of workoutExercises.value) {
      // Warteschlange je Nutzer ueber SEINE aktive Uebung (Schnellwechsel-Ring).
      // Mit einem Satz je Uebung ein Eintrag (Satz 1, falls offen), mit
      // mehreren Saetzen jeder offene Satz der Reihe nach — vorbelegt wie im
      // Rad (Regel: quickLogFolge in utils/saetze.js).
      const exId = aktiveId(ex, user.id)
      const slots = slotsFuer(exId, user.id)
      const folge = quickLogFolge(slots, saetzeHeute(exId, user.id), n => satzVorschlag(exId, user.id, n), ausgelassenHeute(exId, user.id))
      for (const satz of folge) {
        queue.push({
          label: `${getExerciseName(exId)}${slots > 1 ? ` S${satz.setNumber}` : ''} ${satz.weight}kg x${satz.reps}`,
          set: {
            workoutLogId: aw.id,
            exerciseId: exId,
            userId: user.id,
            setNumber: satz.setNumber,
            weight: satz.weight,
            reps: satz.reps,
            isWarmup: false,
            date: aw.date,
            increaseNextTime: false
          }
        })
      }
    }
    queues[user.id] = queue
  }
  const userOrder = orderedUsers.map(u => u.id)
  return {
    actions: buildNotificationActions(userOrder, queues, userNames),
    data: {
      kind: 'workout-quicklog',
      dbName: db.name,
      // Der Service Worker braucht die Log-Id, um "beenden" schreiben zu koennen
      workoutLogId: aw.id,
      title: currentDay.value?.title || 'Workout',
      userOrder,
      userNames,
      queues
    }
  }
}

function updateNotification() {
  if (!currentDay.value) return
  const lines = buildExerciseLines(
    workoutExercises.value,
    getExerciseName,
    authStore.activeUsers,
    recommendations,
    getSavedValue,
    getLastReps,
    aktiveId,
    satzPunkte
  )
  const { actions, data } = buildNotificationQuickLog()
  showWorkoutNotification(currentDay.value.title, lines, { actions, data })
}

// Vom Sperrbildschirm geloggte Saetze (Service Worker) in Ansicht und Cloud holen
async function onSwMessage(e) {
  // Ueber den Notification-Knopf beendet: der Service Worker hat completedAt
  // schon geschrieben — hier nur noch die offene Ansicht zuruecksetzen.
  if (e.data?.type === 'workout-finished') {
    versteckeRueckgaengig()
    workoutStore.clearActiveWorkout()
    clearWorkoutView()
    authStore.resetActiveUsers()
    dismissWorkoutNotification()
    flushQueue()
    return
  }
  if (e.data?.type !== 'quicklog-saved') return
  await workoutStore.loadSets()
  // Wie nach dem Speichern im Rad: Vorschlag und Steigern-Knopf neu rechnen
  // (V18 — sonst fehlt der Ring nach 12 Wdh, oder "markiert" bleibt stehen).
  // Die Meldung nennt nur die Person, darum alle Karten; Fehler nur ins Log.
  try {
    await loadRecommendations()
  } catch (err) {
    console.error('[Fitness Tracker] [ERROR] Steigern-Stand nach Quick-Log nicht neu gerechnet:', err)
  }
  updateNotification()
  flushQueue()
}

async function startWorkout(day) {
  currentDay.value = day
  await workoutStore.startWorkout(day, plansStore.activePlan.id)
  // Ein heute schon begonnener Tag kann Abweichungen (Tausch/Quick-Add) am Log
  // tragen — die gewinnen gegen die Plan-Liste.
  const aw = workoutStore.activeWorkout
  workoutExercises.value = mitBasis(aw?.exercises?.length ? aw.exercises : day.exercises)
  await loadRecommendations()
  await requestNotificationPermission()
  updateNotification()
}

async function switchDay(day) {
  showDaySelector.value = false
  versteckeRueckgaengig()
  await workoutStore.finishWorkout()
  await startWorkout(day)
}

const swapTargetId = ref(null)

const swapOriginalName = computed(() => {
  if (swapIndex.value < 0) return ''
  const ex = workoutExercises.value[swapIndex.value]
  // Der freie Tausch ist eine Karten-Entscheidung — angezeigt wird die
  // Kopf-Uebung (Sicht des bevorzugten Nutzers)
  return ex ? getExerciseName(kopfId(ex)) : ''
})

// "Dauerhaft" gibt es nur fuer Uebungen, die wirklich im Plan-Tag stehen —
// nicht fuer Quick-Adds und nicht im individuellen Training. Der Platz im Plan
// kommt aus planPositionFuer: seit die Karten verschiebbar sind (v2.23.0), ist
// der Karten-Platz nicht mehr der Plan-Platz.
const canSwapPermanently = computed(() => {
  const day = currentDay.value
  if (!day?.id || workoutStore.activeWorkout?.isCustom) return false
  return swapIndex.value >= 0 && planPositionFuer(swapIndex.value) >= 0
})

function openSwap(index) {
  if (istWischNachklick()) return
  swapIndex.value = index
  swapSearch.value = ''
  swapTargetId.value = null
  showSwapModal.value = true
}

async function applySwap(permanent) {
  const newExerciseId = swapTargetId.value
  if (!newExerciseId) return
  if (swapIndex.value >= 0 && swapIndex.value < workoutExercises.value.length) {
    const planIndex = permanent && canSwapPermanently.value ? planPositionFuer(swapIndex.value) : -1
    const eintrag = workoutExercises.value[swapIndex.value]
    workoutExercises.value[swapIndex.value] = {
      ...eintrag,
      // Dauerhaft: die neue Uebung ist ab jetzt die geplante. Bliebe die alte
      // Basis stehen, faende die Karte ihren Plan-Platz nicht mehr. Eine
      // Alternative, die zur 1. Wahl wird, ist keine Alternative mehr.
      ...(planIndex >= 0 ? {
        basisExerciseId: newExerciseId,
        alternativen: (eintrag.alternativen || []).filter(id => id !== newExerciseId)
      } : {}),
      exerciseId: newExerciseId,
      // Freier Tausch ist eine Karten-Entscheidung fuer ALLE: individuelle
      // Ring-Staende werden zurueckgesetzt, jeder folgt der neuen Uebung
      userExerciseIds: {}
    }
    // Abweichung am Workout-Log sichern — sonst ist sie nach Tab-Wechsel/Reload weg
    await workoutStore.persistWorkoutExercises(workoutExercises.value)

    if (planIndex >= 0) {
      const day = currentDay.value
      // Jeden Eintrag kopieren, `alternativen`/`bevorzugt` als frische Kopien:
      // reaktive Vue-Proxys kann IndexedDB nicht klonen (DataCloneError beim put).
      // basisExerciseId gehoert dem Workout-Log, nicht dem Plan — nicht mitschreiben.
      const updated = day.exercises.map((e, i) =>
        i === planIndex
          ? { ...e, exerciseId: newExerciseId, alternativen: (e.alternativen || []).filter(id => id !== newExerciseId), bevorzugt: { ...(e.bevorzugt || {}) } }
          : { ...e, alternativen: [...(e.alternativen || [])], bevorzugt: { ...(e.bevorzugt || {}) } }
      )
      await plansStore.updateTrainingDay(day.id, { exercises: updated })
      // updateTrainingDay ersetzt das Objekt im Store — Referenz nachziehen
      currentDay.value = plansStore.trainingDays.find(d => d.id === day.id) || day
    }

    await loadRecommendations()
    updateNotification()
  }
  swapTargetId.value = null
  showSwapModal.value = false
}

async function quickAddExercise(exercise) {
  workoutExercises.value.push({
    exerciseId: exercise.id,
    basisExerciseId: exercise.id,
    sets: 3,
    notes: ''
  })
  showQuickAdd.value = false
  await workoutStore.persistWorkoutExercises(workoutExercises.value)
  await loadRecommendations()
  updateNotification()
}

function openCustomPicker() {
  customSearch.value = ''
  customSelectedIds.value = []
  showCustomPicker.value = true
}

function toggleCustomExercise(id) {
  if (customSelectedIds.value.includes(id)) {
    customSelectedIds.value = customSelectedIds.value.filter(x => x !== id)
  } else {
    customSelectedIds.value = [...customSelectedIds.value, id]
  }
}

async function startCustom() {
  if (customSelectedIds.value.length === 0) return
  showCustomPicker.value = false
  // Preserve picker order; default to 2 sets like the planning picker does.
  const dayExercises = customSelectedIds.value.map(id => ({ exerciseId: id, basisExerciseId: id, sets: 2, notes: '' }))
  await workoutStore.startCustomWorkout(dayExercises)
  currentDay.value = { title: 'Individuelles Training', exercises: dayExercises }
  workoutExercises.value = [...dayExercises]
  await loadRecommendations()
  await requestNotificationPermission()
  updateNotification()
}

function clearWorkoutView() {
  workoutExercises.value = []
  currentDay.value = null
}

async function finishWorkout() {
  // Nach dem Beenden gibt es keinen Rueckweg mehr (undoSet prueft das Training)
  versteckeRueckgaengig()
  await workoutStore.finishWorkout()
  clearWorkoutView()
  dismissWorkoutNotification()
  // Der Startbildschirm beginnt wieder mit dem Standard-Nutzer. Nur hier und
  // im Notification-Weg — "Tag wechseln" beendet ueber den Store und behaelt
  // die Besetzung.
  authStore.resetActiveUsers()
}

onMounted(async () => {
  // VOR dem ersten await: bis v2.22 stand das hinter allen Vorschlaegen. Ein
  // Satz vom Sperrbildschirm, der waehrenddessen kam, erschien weder auf der
  // Karte noch unter "Hochladen" (erst nach dem naechsten App-Start), und wer
  // die Ansicht vorher verliess, liess den Empfaenger angemeldet zurueck.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', onSwMessage)
  }

  await loadExercises()
  await plansStore.loadPlans()
  await authStore.loadUserNames()
  // Vor den Vorschlaegen: wer mehrere Saetze erfasst, bekommt Satz 1 der
  // letzten Einheit als Vorschlag statt des zuletzt eingetragenen Satzes
  await authStore.loadSatzZahlen()
  // Steigern-Erinnerung an/aus je Person (v2.17.0; die Karte liest sie ab P3)
  await authStore.loadSteigernErinnerungen()

  // Show notification banner if not yet permitted
  if (isNotificationSupported() && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
    showNotifBanner.value = true
  }

  const resumed = await workoutStore.resumeTodaysWorkout()
  if (resumed && workoutStore.activeWorkout) {
    const aw = workoutStore.activeWorkout
    if (aw.isCustom) {
      // Individuelle Trainings liegen seit v1.2.0 in der DB und ueberleben Reloads
      currentDay.value = { title: aw.title || 'Individuelles Training', exercises: aw.exercises || [] }
      workoutExercises.value = mitBasis(aw.exercises || [])
    } else {
      const day = plansStore.trainingDays.find(d => d.id === aw.trainingDayId)
      // Abweichungen vom Plan (Tausch/Quick-Add) liegen am Log und gewinnen;
      // Fallback auf die Plan-Liste. Ohne Tag (geloescht) traegt das Log die Liste.
      currentDay.value = day || { title: 'Workout', exercises: aw.exercises || [] }
      workoutExercises.value = mitBasis(aw.exercises?.length ? aw.exercises : (day?.exercises || []))
    }
    await loadRecommendations()
  }

  // App-Shortcut "Individuelles Training" (Long-Press aufs App-Icon)
  if (route.query.start === 'custom' && !workoutStore.isWorkoutActive) {
    openCustomPicker()
  }
})

// Kommt eine Deload-Woche per Sync vom anderen Handy, rechnen Vorschlaege
// und Steigern-Ringe des laufenden Trainings neu (v2.18.0)
watch(() => deloadStore.stand, (neu, alt) => {
  if (alt !== undefined && workoutStore.isWorkoutActive) loadRecommendations()
})

onUnmounted(() => {
  versteckeRueckgaengig()
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.removeEventListener('message', onSwMessage)
  }
})
</script>

<style scoped>
.page-content {
  padding-top: var(--space-md);
  padding-bottom: calc(var(--nav-height) + var(--space-xl));
}

.notif-banner {
  background: var(--color-accent);
  color: var(--color-white);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  text-align: center;
  margin-bottom: var(--space-sm);
  cursor: pointer;
  position: relative;
}

.sync-banner {
  display: block;
  background: var(--color-user2-bg);
  color: var(--color-user2);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-user2);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-align: center;
  margin-bottom: var(--space-sm);
  text-decoration: none;
}

.notif-dismiss {
  position: absolute;
  right: var(--space-sm);
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-white);
  font-size: var(--font-size-lg);
  opacity: 0.7;
}

/* Deload-Woche im Trainingskopf (v2.18.0): dezente gruene Pille neben dem
   Datum; die Punkte nennen die Personen, wenn nicht alle Deload haben */
.deload-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  background: rgba(45, 138, 78, 0.12);
  color: var(--color-success);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.deload-chip-punkt {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  color: var(--color-white);
  font-size: 10px;
  font-weight: var(--font-weight-bold);
}

.section-title {
  font-size: var(--font-size-xl);
  margin-bottom: var(--space-md);
}

.day-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.day-card {
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: box-shadow 0.15s;
}

.day-card:active {
  box-shadow: var(--shadow-md);
}

.day-title {
  font-weight: var(--font-weight-semibold);
}

.day-exercises {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

/* Kopf in einer Zeile (v2.23.0): links Datum, Zyklustag, Deload (rutschen
   notfalls in eine zweite Zeile), rechts die Farbkreise der aktiven Nutzer */
.workout-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-sm);
  min-height: 34px;
  margin: calc(-1 * var(--space-sm)) 0 6px;
}

.workout-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 6px;
  min-width: 0;
}

/* Wer trainiert: Kreise mit Anfangsbuchstaben in der Nutzerfarbe, mehrere
   leicht ueberlappend; der Ring in Seitenfarbe trennt sie. Der Knopf ist
   44 px hoch (Tippflaeche), die Kreise 32 px. Der negative Rand rechts
   gleicht Innenabstand (4 px) und Ring (2 px) aus: die farbige Flaeche des
   letzten Kreises schliesst buendig mit den Karten ab. */
.user-avatare {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
  min-width: 44px;
  min-height: 44px;
  margin: -5px -6px -5px 0;
  padding: 0 var(--space-xs);
  border-radius: var(--radius-full);
}

.user-avatare:active {
  background: var(--color-border);
}

.user-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 2px solid var(--color-bg);
  border-radius: 50%;
  color: var(--color-white);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1;
}

.user-avatar + .user-avatar {
  margin-left: -8px;
}

/* Werkzeugzeile unter der Liste: gleich hohe Knoepfe, Breite nach Inhalt
   ("+ Uebung" bekommt den groessten Anteil). Knappe Innenabstaende; auf
   sehr schmalen Bildschirmen rutscht der letzte Knopf in eine zweite
   Zeile, statt abgeschnitten zu werden. */
.workout-werkzeuge {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
  margin-top: var(--space-md);
}

.werkzeug-btn {
  flex: 1 1 auto;
  gap: 6px;
  padding: var(--space-sm);
  white-space: nowrap;
}

.werkzeug-haupt {
  flex-grow: 2;
}

.werkzeug-btn svg {
  flex-shrink: 0;
}

/* Wert vorhanden (Notiz gespeichert): leicht getoent in
   der Akzentfarbe, wie der aktive Reiter unten. Statische Farben, kein
   color-mix (alte Android-WebViews). */
.werkzeug-btn.hat-wert {
  background: var(--color-accent-soft);
  border-color: rgba(145, 31, 47, 0.3);
  color: var(--color-accent);
}

.note-textarea {
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-md);
  font-family: inherit;
  resize: vertical;
  margin-bottom: var(--space-md);
}

.note-textarea:focus {
  outline: none;
  border-color: var(--color-accent);
}

/* Das Rad allein in der Modal-Mitte, schmaler als die Gewicht/Wdh-Reihe */
.cycle-wheel {
  max-width: 160px;
  margin: 0 auto var(--space-md);
}

.cycle-vorschlag {
  margin: calc(-1 * var(--space-sm)) 0 var(--space-md);
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

/* text-light statt text-muted: 4,7:1 statt 2,5:1 Kontrast auf dem Seitengrund */
.workout-date {
  color: var(--color-text-light);
  font-size: var(--font-size-sm);
}

/* Zyklustag im Kopf (v2.16.0, seit v2.23.0 neben dem Datum): Punkt in der
   Farbe der Person. 40 px hoch zum Antippen, der negative Rand haelt die
   Kopfzeile trotzdem flach. */
.zyklus-zeile {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  margin: -3px 0;
  padding: 0 4px;
  border: none;
  background: transparent;
  font: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}

.zyklus-punkt {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  border-radius: var(--radius-full);
  background: var(--user-color);
}

.zyklus-wert {
  font-weight: var(--font-weight-semibold);
}

.zyklus-errechnet {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

/* Kompakte Karte (Variante A, Gabriel 26.09.2026; v2.23.0 noch flacher):
   Vorschaubild neben Name und kleiner Zusatz-Zeile, darunter die Werte in
   voller Kartenbreite. Zu zweit gut 75 px je Karte — auf 360 x 780 passen
   sechs Uebungen ohne Scrollen. */
.exercise-card {
  position: relative;
  margin-bottom: 5px;
  padding: 6px 10px;
  cursor: pointer;
  transition: box-shadow 0.15s;
  /* Langer Druck soll verschieben, nicht das Android-Menue oeffnen */
  -webkit-touch-callout: none;
}

/* Angehobene Karte: folgt dem Finger, liegt ueber den anderen */
.exercise-card.wird-gezogen {
  z-index: 5;
  box-shadow: 0 0 0 1.5px var(--color-accent), 0 10px 26px rgba(30, 31, 35, 0.26);
}

.wird-gezogen .karten-griff {
  background: var(--color-accent-soft);
  color: var(--color-accent);
}

.exercise-card:active {
  box-shadow: var(--shadow-md);
}

.exercise-kopf {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-height: 32px;
  margin-bottom: 3px;
}

.exercise-thumb {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
}

.thumb-foto {
  display: block;
  width: 32px;
  height: 32px;
  object-fit: contain;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-white);
}

.exercise-titel {
  flex: 1;
  min-width: 0;
}

/* line-height 20 px: bei weniger schneidet overflow p und g unten ab */
.exercise-name {
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  line-height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Notiz, Wechsel-Ziel und Stern: eine Zeile von 14 px, die Knoepfe reichen
   mit negativem Rand darueber hinaus (Tippflaeche 24 px). Eine lange Notiz
   bricht um statt mit "…" zu enden: darin stehen die Geraete-Einstellungen,
   und die braucht man ganz. */
.exercise-zusatz {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 6px;
  margin-top: -2px;
  font-size: 12px;
  line-height: 14px;
  color: var(--color-text-light);
}

.exercise-notes-inline {
  max-width: 100%;
  overflow-wrap: anywhere;
  font-style: italic;
}

.exercise-kopf .btn-icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  margin: -2px -4px -2px 0;
  -webkit-user-select: none;
  user-select: none;
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-full);
  color: var(--color-text-light);
}

.btn-icon:active {
  background: var(--color-bg);
}

/* Werte je Person nebeneinander, solange sie passen; sonst rutscht die
   naechste Person in eine eigene Zeile. Wer mehrere Saetze erfasst, bekommt
   den groesseren Teil. */
.exercise-values {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.user-value {
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
  padding: 2px 5px;
  border-left: 3px solid;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: var(--color-bg);
  font-size: var(--font-size-sm);
}

.user-value.mehr-saetze {
  flex-grow: 3;
}

/* Zeile 1: Farbkreis, Wert oder Satz-Felder, rechts der Steigern-Knopf */
.user-value-zeile {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 24px;
  min-width: 0;
}

/* Wer eintraegt, erkennt man am Farbkreis mit Anfangsbuchstaben — wie im
   Workout-Kopf; der Name steht fuer Vorleseprogramme am Bereich */
.user-kreis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  color: var(--color-white);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  line-height: 1;
}

/* Darf notfalls umbrechen, getrennt wird nur vor dem "×" (.value-reps bleibt
   zusammen) */
.user-value-data {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: var(--font-weight-semibold);
}

.value-reps {
  white-space: nowrap;
}

.user-value-data .increase-hint {
  margin-left: 2px;
}

/* Ein Feld je Satz (v2.23.0, Wunsch Gabriel 29.12.2026): Gewicht nur, wo es
   wechselt, dahinter die Wdh. Sehr viele verschiedene Gewichte brechen
   zwischen den Gruppen um. */
.satz-felder {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 5px;
}

.satz-gruppe {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
}

.satz-gewicht {
  color: var(--color-text-muted);
  font-style: italic;
}

.satz-gruppe.heute .satz-gewicht {
  color: var(--color-text);
  font-style: normal;
}

.satz-feld {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 21px;
  height: 20px;
  padding: 0 2px;
  border: 1px solid var(--color-border);
  border-radius: 5px;
  background: var(--color-white);
  color: var(--color-text-muted);
  font-size: 13px;
  font-style: italic;
  line-height: 1;
}

/* Heute gespeichert: Personenfarbe */
.satz-feld.heute {
  border-color: var(--user-color);
  background: var(--user-bg);
  color: var(--color-text);
  font-style: normal;
}

/* Letztes Mal nicht gemacht: gestrichelt, keine Zahl */
.satz-feld.leer {
  border-style: dashed;
  background: transparent;
}

/* Heute ausgelassen: blasses Feld mit Schraegstrich (linear-gradient statt
   color-mix, alte Android-WebViews) */
.satz-feld.ausgelassen {
  border-color: var(--user-color);
  background: linear-gradient(135deg, transparent 47%, var(--user-color) 47%, var(--user-color) 53%, transparent 53%);
  color: transparent;
  opacity: 0.45;
}

/* Zusatz-Zeile, wenn die Uebung heute anders liegt als letztes Mal */
.karte-lage {
  display: flex;
  flex-wrap: wrap;
  column-gap: 7px;
  margin-top: 3px;
  font-size: 12px;
  line-height: 16px;
  color: var(--color-text-light);
}

.lage-wert {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.lage-wert b {
  font-weight: var(--font-weight-bold);
}

/* Nur Altbestand: abweichende Uebung einer Person in ihrer Farbe, als eigene
   Zeile unter dem Wert (flex-basis fuer die Reihen-Layouts mit 1 und 3) */
.user-eigene {
  flex-basis: 100%;
  min-width: 0;
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Schnellwechsel fuer alle (nur mit Alternativen): das ZIEL als kleiner Text
   neben der Notiz, daneben der Stern fuer den Standard */
.ring-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: calc(100% - 8px); /* Platz fuer den Stern */
  height: 24px;
  margin: -5px -4px;
  padding: 0 4px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: inherit;
  font: inherit;
}

.ring-btn:active {
  background: var(--color-bg);
}

.ring-btn svg {
  flex-shrink: 0;
}

.ring-name {
  line-height: 18px; /* hoeher als die Schrift: overflow schneidet sonst g und p ab */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Stern in Gold statt einer Nutzerfarbe: der Standard gilt fuer alle */
.star-btn {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  margin: -5px -6px -5px -8px;
  border: none;
  background: transparent;
  color: var(--color-border);
  font-size: 14px;
  line-height: 1;
}

.star-btn.active {
  color: var(--color-warning);
}

/* Schiebe-Animation beim Uebungswechsel (Gabriel 26.09.2026): vorwaerts
   rutscht die alte Uebung nach links weg, die neue kommt von rechts;
   rueckwaerts umgekehrt. Kurz genug, dass sie beim schnellen Wechseln nicht
   bremst. */
.schieben-vor-enter-active,
.schieben-zurueck-enter-active {
  transition: transform 0.17s ease-out, opacity 0.17s ease-out;
}

.schieben-vor-leave-active,
.schieben-zurueck-leave-active {
  transition: transform 0.11s ease-in, opacity 0.11s ease-in;
}

.schieben-vor-leave-to,
.schieben-zurueck-enter-from {
  transform: translateX(-24px);
  opacity: 0;
}

.schieben-vor-enter-from,
.schieben-zurueck-leave-to {
  transform: translateX(24px);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .schieben-vor-enter-active,
  .schieben-zurueck-enter-active,
  .schieben-vor-leave-active,
  .schieben-zurueck-leave-active {
    transition: opacity 0.1s linear;
  }

  .schieben-vor-leave-to,
  .schieben-zurueck-enter-from,
  .schieben-vor-enter-from,
  .schieben-zurueck-leave-to {
    transform: none;
  }
}

.rec-hint {
  color: var(--color-text-muted);
  font-style: italic;
}

.increase-hint {
  color: var(--color-success);
  font-weight: var(--font-weight-bold);
}

/* Steigern-Knopf: aus (blass) | erinnern (gestrichelter Ring, Variante 2 aus
   docs/entwuerfe/steigern-symbol-varianten.html, seit v2.17.1 — der
   Pulsring von v2.17.0 war Gabriel zu unruhig) | markiert (durchgezogener
   Rahmen + Flaeche): gestrichelt = Vorschlag, durchgezogen = angenommen.
   Personenfarben statisch ueber --user-color/--user-bg, kein color-mix
   (alte Android-WebViews). Der Knopf bleibt 24 px breit (border-box) — bei
   360 px bricht nichts um. */
.increase-icon-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-left: auto;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.15s, border-color 0.15s, background-color 0.15s;
}

.increase-icon-btn.aus {
  opacity: 0.35;
}

.increase-icon-btn:active {
  background: var(--color-bg);
}

.increase-icon-btn.markiert {
  border-color: var(--user-color);
  background: var(--user-bg);
}

.increase-icon-btn.erinnern {
  border: 1.5px dashed var(--user-color);
}

.increase-icon-logo {
  width: 16px;
  height: 16px;
  display: block;
}

/* Wheel Picker Modal */
.picker-content {
  display: flex;
  flex-direction: column;
}

.user-tabs {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: var(--space-md);
}

.user-tab {
  flex: 1;
  padding: var(--space-sm);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-md);
  background: var(--color-white);
  color: var(--color-text-light);
  transition: all 0.15s;
}

.user-tab.active {
  border-color: var(--user-color);
  color: var(--user-color);
  background: color-mix(in srgb, var(--user-color) 5%, white);
}

/* Satz-Reiter im Rad (nur wer mehrere Saetze erfasst): gespeicherte Saetze
   zeigen Wert und Haken, der gewaehlte ist in der Nutzerfarbe umrandet */
.satz-tabs {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: var(--space-sm);
}

.satz-tab {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: var(--space-xs) 2px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-white);
  color: var(--color-text-light);
  font-size: var(--font-size-xs);
  line-height: 1.3;
}

.satz-tab.active {
  border: 2px solid var(--user-color);
  color: var(--user-color);
  /* 1 px weniger Innenabstand gleicht den dickeren Rand aus (kein Springen) */
  padding: 3px 1px;
}

.satz-tab-titel {
  font-weight: var(--font-weight-semibold);
}

.satz-tab-wert {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.satz-tab-wert.fertig {
  color: var(--color-success);
}

/* Ausgelassener Satz: gestrichelter Rahmen, blasser Text */
.satz-tab.ausgelassen {
  border-style: dashed;
  color: var(--color-text-muted);
  background: var(--color-bg);
}

.satz-tab.ausgelassen.active {
  border-color: var(--user-color);
}

/* Speichern, bei mehreren Saetzen links daneben Auslassen / Wieder oeffnen.
   Der Nebenknopf nimmt seine Textbreite, Speichern den Rest. */
.picker-aktionen {
  display: flex;
  gap: var(--space-sm);
  margin-top: var(--space-md);
}

.auslassen-knopf {
  flex: 0 0 auto;
  padding-left: var(--space-sm);
  padding-right: var(--space-sm);
  white-space: nowrap;
}

.speichern-knopf {
  flex: 1 1 auto;
  min-width: 0;
}

.picker-rec {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-light);
  margin-bottom: var(--space-md);
  padding: var(--space-xs) var(--space-sm);
  background: var(--color-bg);
  border-radius: var(--radius-sm);
}

/* Wert in der heutigen Lage: eigene kleine Zeile, dicht am Hinweis darueber */
.picker-lage {
  margin: calc(-1 * var(--space-sm)) 0 var(--space-sm);
  text-align: center;
  font-size: 13px;
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.wheels-row {
  display: flex;
  gap: var(--space-lg);
  justify-content: center;
}

/* Drei Raeder (Pro Seite / Gesamt / Reps): auf 360 px bleiben so je Rad
   gut 100 px, genug fuer "29.375" */
.wheels-row.drei {
  gap: var(--space-sm);
}

.picker-hint {
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

/* Fuss unter "Speichern": Hinweis ODER Rueckgaengig-Zeile, gleiche Hoehe */
.picker-fuss {
  min-height: 52px;
  margin-top: var(--space-sm);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* Rueckgaengig nach dem Speichern: dunkle Leiste wie bei Android, damit sie
   sich vom weissen Rad abhebt; der Strich unten laeuft die 5 s ab */
.rueckgaengig-zeile,
.rueckgaengig-leiste {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-xs) var(--space-xs) var(--space-md);
  min-height: 44px;
  background: var(--color-text);
  color: var(--color-white);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
}

.rueckgaengig-leiste {
  position: fixed;
  left: var(--space-md);
  right: var(--space-md);
  bottom: calc(var(--nav-height) + env(safe-area-inset-bottom) + var(--space-sm));
  max-width: 568px;
  margin: 0 auto;
  z-index: 150;
  box-shadow: var(--shadow-lg);
}

.rueckgaengig-text {
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}

.rueckgaengig-diagnose {
  display: block;
  font-size: var(--font-size-xs);
  opacity: 0.75;
}

.rueckgaengig-knopf {
  flex-shrink: 0;
  min-height: 36px;
  padding: 0 var(--space-md);
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.16);
  color: var(--color-white);
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
}

.rueckgaengig-knopf:active {
  background: rgba(255, 255, 255, 0.28);
}

.rueckgaengig-zeit {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.45);
  transform-origin: left center;
  animation: rueckgaengig-ablauf 5s linear forwards;
}

@keyframes rueckgaengig-ablauf {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

.rueckgaengig-zeile.fehler,
.rueckgaengig-leiste.fehler {
  background: #fbeaec;
  color: #7a1a27;
}

.rueckgaengig-enter-active,
.rueckgaengig-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.rueckgaengig-enter-from,
.rueckgaengig-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.search-input {
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-md);
  margin-bottom: var(--space-md);
}

.search-input:focus {
  outline: none;
  border-color: var(--color-accent);
}

.swap-list {
  display: flex;
  flex-direction: column;
}

.swap-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-sm) var(--space-md);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
}

.swap-item:active {
  background: var(--color-bg);
}

.swap-section-label {
  padding: var(--space-sm) 0 var(--space-xs);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.swap-confirm-text {
  margin-bottom: var(--space-md);
  line-height: 1.5;
}

.swap-name {
  font-weight: var(--font-weight-medium);
}

.swap-meta {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.start-section {
  padding-top: var(--space-md);
}

.day-card-custom {
  border: 1px dashed var(--color-border);
}

.no-plan-hint {
  margin-top: var(--space-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.no-plan-hint a {
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
}

/* Multi-select rows in the individual-training picker */
.swap-item .swap-name {
  flex: 1;
  min-width: 0;
}

.swap-item.is-selected {
  background: var(--color-bg);
}

.swap-item.is-selected .swap-name {
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

.swap-check {
  width: 18px;
  height: 18px;
  margin-right: var(--space-xs);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-sm);
  flex-shrink: 0;
  color: var(--color-white);
}

.swap-item.is-selected .swap-check {
  background: var(--color-accent);
  border-color: var(--color-accent);
}

.picker-footer {
  position: sticky;
  bottom: 0;
  padding: var(--space-md) 0;
  background: var(--color-white);
}
</style>
