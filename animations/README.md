# FERRO Standalone Exercise Animations

Cartella autonoma con tutte le animazioni biomeccaniche di **FERRO** (223 esercizi), esportate come file separati e pronti all'uso senza dipendenze esterne.

## Struttura della cartella

- `standalone/<id>.html` — **File HTML5 autonomi (1 file = 1 esercizio)**. Puoi scaricare un singolo file da GitHub e aprirlo con doppio clic in qualsiasi browser (anche offline, zero server, zero librerie esterne): include viewport 3D interattivo (rotazione drag, zoom rotella, Play/Pausa, velocità, scrubber fase, telemetria muscolare).
- `json/<id>.json` — **Dati keyframe 3D autonomi** (`schemaVersion: "ferro.animation.v1"`) con coordinate di tutti i giunti anatomici, attrezzatura (bilanciere, manubri, cavi, panche, macchine), framing camera e curva di tensione meccanica.
- `player.js` — **Player ES Module zero-dependency** riutilizzabile in qualsiasi sito web, app React/Vue o pagina HTML statica.
- `index.json` — Indice completo di tutti gli esercizi con nomi localizzati (`it`, `en`, `es`, `fr`) e percorsi ai rispettivi file.

## Come usarli da GitHub

### 1. Uso immediato senza codice (HTML autonomo)
Scarica qualsiasi file da `animations/standalone/` (es. `standalone/ex_panca_piana_bil.html`) e aprilo nel browser.

### 2. Integrazione in qualsiasi sito web con `player.js` + `json/`
```html
<div id="demo" style="width: 480px; height: 360px;"></div>
<script type="module">
  import { mountFerroAnimation } from './animations/player.js';
  await mountFerroAnimation('#demo', './animations/json/ex_panca_piana_bil.json');
</script>
```

### 3. Esportazione da app (anche per esercizi futuri personalizzati)
Dentro il visualizzatore 3D dell'app FERRO, clicca **Esporta animazione** sotto il modello per scaricare in tempo reale:
- **Modello 3D (`.glb`)** animato con scheletro + muscoli + attrezzatura (compatibile con Blender, Three.js, Unity, Unreal)
- **Player HTML autonomo (`.html`)**
- **Dati keyframe (`.json`)**
- **Video loop (`.webm`)**

### 4. Aggiornare questa cartella dopo aver aggiunto nuovi esercizi nel codice
```bash
npm run export:animations
```
