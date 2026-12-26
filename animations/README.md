# FERRO Standalone Exercise Animations

Cartella autonoma con tutte le animazioni biomeccaniche di **FERRO** (223 esercizi), esportate come file separati e pronti all'uso senza dipendenze esterne.

## Struttura della cartella

- `standalone/<id>.html` — **File HTML5 autonomi (1 file = 1 esercizio)**. Puoi scaricare un singolo file da GitHub e aprirlo con doppio clic in qualsiasi browser (anche offline, zero server, zero librerie esterne): include viewport 3D interattivo (rotazione drag, zoom rotella, Play/Pausa, velocità, scrubber fase, telemetria muscolare).
- `json/<id>.json` — **Dati keyframe 3D autonomi** (`schemaVersion: "ferro.animation.v1"`) con coordinate di tutti i giunti anatomici, attrezzatura (bilanciere, manubri, cavi, panche, macchine), framing camera e curva di tensione meccanica.
- `player.js` — **Player ES Module zero-dependency** riutilizzabile in qualsiasi sito web, app React/Vue o pagina HTML statica.
- `index.json` — Indice completo di tutti gli esercizi con nomi localizzati (`it`, `en`, `es`, `fr`) e percorsi ai rispettivi file.

## Come scaricare i modelli 3D e le animazioni

### 1. Scaricare il modello 3D animato (`.glb`) direttamente dall'app
1. Apri l'esercizio nel **Database Esercizi** di FERRO.
2. Sotto il visualizzatore 3D clicca **Esporta animazione**.
3. Scegli il formato:
   - **Modello 3D (`.glb`)** — file glTF 2.0 binario (Y-up, scala in metri) con scheletro + muscoli BodyParts3D + attrezzatura + animazione ciclica pronta per **Blender, Three.js, Unity, Unreal Engine**.
   - **Player HTML autonomo (`.html`)**
   - **Dati animazione (`.json`)**
   - **Video loop (`.webm`)**

### 2. Scaricare un singolo file da GitHub (uso immediato senza codice)
Apri `animations/standalone/` su GitHub, seleziona l'esercizio (es. `standalone/ex_panca_piana_bil.html`), clicca **Download raw file** e aprilo con doppio clic nel browser (anche offline).

### 3. Scaricare solo le cartelle 3D (`animations/` + `public/models/`) con Git
```bash
git clone --filter=blob:none --no-checkout <URL_REPOSITORY> ferro-3d
cd ferro-3d
git sparse-checkout init --cone
git sparse-checkout set animations public/models
git checkout
```

### 4. Incorporare in qualsiasi sito web con `player.js` + `json/`
```html
<div id="demo" style="width: 480px; height: 360px;"></div>
<script type="module">
  import { mountFerroAnimation } from './animations/player.js';
  await mountFerroAnimation('#demo', './animations/json/ex_panca_piana_bil.json');
</script>
```

### 5. Mesh anatomica di base e licenza
La mesh anatomica ottimizzata è in `../public/models/atlas-fast.bin` (derivata da **BodyParts3D**, licenza **CC BY-SA 2.1 Japan** — dettagli e link sorgente in `../public/models/ATTRIBUTION.md` e nel `README.md` principale).

### 6. Aggiornare questa cartella dopo aver aggiunto nuovi esercizi nel codice
```bash
npm run export:animations
```
