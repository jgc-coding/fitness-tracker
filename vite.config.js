import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// Single source of truth for the app version: package.json. Exposed to the app
// as the __APP_VERSION__ compile-time constant (used in SettingsView).
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

export default defineConfig({
  base: '/fitness-tracker/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  plugins: [
    vue(),
    // version.json: die Online-Versionsnummer fuer Einstellungen -> Info
    // (v2.20.0). Liegt bewusst NICHT im Precache (globPatterns ohne json),
    // sonst laese die App immer nur ihre eigene Nummer.
    {
      name: 'fittrack-version-json',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ version: pkg.version }) + '\n'
        })
      }
    },
    VitePWA({
      // Update-Weg seit v2.20.0 (composables/useAppUpdate.js): eine neue
      // Version wird still geladen und wartet, eingespielt wird NUR per Tipp.
      // Bis v2.19 ('autoUpdate' + skipWaiting) schaltete sie still um, ohne
      // neu zu laden -- die alte Seite verlor dabei Teile, die sie noch
      // nachladen wollte, und zeigte die neue Version erst beim 2. Start.
      // Registriert wird ueber virtual:pwa-register, kein registerSW.js.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['logo.svg'],
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webp}'],
        // Inject our notificationclick handler into the generated SW so tapping
        // the workout notification opens/focuses the app (see public/sw-custom.js).
        importScripts: ['sw-custom.js']
        // Bewusst KEINE eigene Regel fuer Firestore (bis v2.23.0 stand hier
        // eine mit NetworkOnly): damit liefe die Dauerverbindung zur Cloud
        // durch den Service Worker, er waere nie fertig, und Chrome laesst
        // die neue Version erst uebernehmen, wenn der alte nichts mehr zu
        // tun hat -- "Update hakt". Ohne Regel geht die Anfrage direkt ins
        // Netz und wird ebenso wenig zwischengespeichert.
      },
      manifest: {
        id: '/fitness-tracker/',
        name: 'Keto Hybrid Fitness Tracker',
        short_name: 'FitTrack',
        description: 'Kraftsport Tracker fuer zwei',
        theme_color: '#911f2f',
        background_color: '#f3f6f7',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/fitness-tracker/',
        scope: '/fitness-tracker/',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        // Long-Press aufs App-Icon: Schnellzugriffe. Ein "heutiges Workout"
        // gibt es nicht (Trainingstage haengen nicht am Wochentag), darum
        // Individuelles Training + History.
        shortcuts: [
          {
            name: 'Individuelles Training',
            short_name: 'Individuell',
            url: '/fitness-tracker/tracking?start=custom',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'History',
            short_name: 'History',
            url: '/fitness-tracker/history',
            icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }]
          }
        ]
      },
    })
  ]
})
