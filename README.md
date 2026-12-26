# FERRO — Logbook Palestra & Database Biomeccanico 3D

**FERRO** è un logbook offline-first (PWA) per l'allenamento in palestra con gestione di carichi, timer di recupero, periodizzazione, analisi volumi diretti/indiretti e un **database biomeccanico interattivo 3D da 223 esercizi** (localizzati in italiano, inglese, spagnolo e francese).

---

## Come scaricare i modelli 3D e le animazioni

Esistono **4 modi** per ottenere e riutilizzare i modelli 3D e le animazioni di FERRO, a seconda che ti serva un file 3D `.glb` da importare in Blender/Unity/Three.js, un player HTML pronto all'uso o la mesh anatomica di base.

### 1. Scaricare un modello 3D animato (`.glb`) direttamente dall'app (consigliato)

Ogni esercizio del database (inclusi eventuali esercizi personalizzati futuri) può essere esportato in tempo reale direttamente dal browser:

1. Apri **FERRO** e vai nella sezione **Database Esercizi**.
2. Seleziona l'esercizio desiderato per aprire il visualizzatore 3D interattivo.
3. Sotto la scena 3D, clicca il pulsante **Esporta animazione**.
4. Scegli il formato da scaricare:
   - **Modello 3D (`.glb`)** — File **glTF 2.0 binario** completo di manichino anatomico (scheletro + muscoli BodyParts3D), attrezzatura 3D (bilanciere, manubri, cavi, panche, Multipower, macchine) e traccia di animazione ciclica keyframed. Apribile direttamente in **Blender**, **Three.js**, **Unity**, **Unreal Engine**, **Cinema 4D**, **macOS Quick Look** e **Windows 3D Viewer**.
   - **Player HTML autonomo (`.html`)** — Singolo file autonomo apribile offline con doppio clic in qualsiasi browser (nessun server, nessuna libreria esterna), completo di rotazione 3D, zoom, Play/Pausa, velocità, scrubber fase e telemetria muscolare.
   - **Dati animazione (`.json`)** — Keyframe 3D completi (`schemaVersion: "ferro.animation.v1"`, 32 frame) con posizioni dei giunti anatomici, attrezzatura, framing camera e curva di tensione meccanica.
   - **Video loop (`.webm`)** — Registrazione video fluida a 30 fps del ciclo completo (3,2 secondi).

> **Suggerimento per Blender / Unity**: il file `.glb` esportato dall'app usa il sistema standard **Y-up** in **metri** (`1 unità = 1 m`) con animazione ciclica già pronta nella timeline. In Blender basta fare `File → Import → glTF 2.0 (.glb/.gltf)` e premere `Spazio` per avviare l'animazione.

---

### 2. Scaricare le animazioni 3D già pronte dal repository (`animations/`)

La cartella [`animations/`](./animations/README.md) contiene tutti i **223 esercizi** già pre-esportati e pronti al download senza dover avviare l'app:

- `animations/standalone/<id>.html` — **1 file = 1 esercizio** (es. `animations/standalone/ex_panca_piana_bil.html`).
- `animations/json/<id>.json` — Dati keyframe 3D completi per singolo esercizio.
- `animations/player.js` — Player ES Module **zero-dependency** da incorporare in qualsiasi sito web o app.
- `animations/index.json` — Indice completo con ID, nomi (`it`, `en`, `es`, `fr`), muscoli, attrezzatura e percorsi file.

#### Scaricare un singolo esercizio da GitHub (senza clonare il repo)
1. Apri la cartella `animations/standalone/` su GitHub.
2. Clicca sul file dell'esercizio (es. `ex_panca_piana_bil.html`).
3. Clicca l'icona **Download raw file** in alto a destra.
4. Fai doppio clic sul file scaricato per aprirlo nel browser (funziona anche offline).

#### Scaricare tutta la libreria `animations/` in locale
- **Archivio ZIP**: su GitHub clicca **Code → Download ZIP** e decomprimi la cartella `animations/`.
- **Solo la cartella `animations/` con Git (sparse-checkout)**:
  ```bash
  git clone --filter=blob:none --no-checkout <URL_REPOSITORY> ferro-3d
  cd ferro-3d
  git sparse-checkout init --cone
  git sparse-checkout set animations public/models
  git checkout
  ```

#### Incorporare un'animazione 3D in qualsiasi pagina web
```html
<div id="demo" style="width: 480px; height: 360px;"></div>
<script type="module">
  import { mountFerroAnimation } from './animations/player.js';
  await mountFerroAnimation('#demo', './animations/json/ex_panca_piana_bil.json');
</script>
```

---

### 3. Mesh anatomica 3D di base (`public/models/atlas-fast.bin`) e sorgente BodyParts3D

Il manichino anatomico 3D ad alta fedeltà utilizzato da FERRO è **già incluso nel repository** e nella cache offline della PWA — non serve alcun download manuale per eseguire l'app:

- **File ottimizzato pronto all'uso**: [`public/models/atlas-fast.bin`](./public/models/atlas-fast.bin) (~451 KB, mesh muscolare e tendinea compressa caricata automaticamente da `src/biomechanics/anatomyAtlas3d.ts`).
- **Download diretto del file binario**: scarica `public/models/atlas-fast.bin` (pulsante **Download raw file** su GitHub) se vuoi ispezionare o riutilizzare direttamente l'asset binario dell'app.
- **Dataset anatomico originale (STL / sorgente completa)**:
  - Dataset originale **BodyParts3D release 3.0** (DBCLS): [dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html)
  - Conversioni binarie STL usate come sorgente: [github.com/Kevin-Mattheus-Moerman/BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) (`assets/BodyParts3D_data/stl/`, commit `f0eeb6e`)
- **Licenza e attribuzione obbligatoria**: la mesh anatomica è derivata da **BodyParts3D** (© The Database Center for Life Science) con licenza **[CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)**. In caso di ridistribuzione dei modelli 3D o di immagini/video derivati, conserva sempre l'attribuzione completa indicata in [`public/models/ATTRIBUTION.md`](./public/models/ATTRIBUTION.md).

---

### 4. Avvio in locale, rigenerazione animazioni e verifica biomeccanica

#### Requisiti
- Node.js 20+ (o Bun)

#### Comandi principali
```bash
# Installa le dipendenze
npm install

# Avvia il server di sviluppo (http://localhost:3000)
npm run dev

# Compilazione di produzione (PWA inclusa)
npm run build

# Controllo tipi TypeScript
npm run lint
```

#### Rigenerare tutti i file in `animations/` dopo modifiche agli esercizi
```bash
npm run export:animations
```

#### Audit biomeccanico automatico (collisioni, cavi, angoli articolari, panche, Multipower)
Prima di pubblicare nuovi esercizi o modifiche alle pose 3D, consulta le regole in [`src/biomechanics/BIOMECHANICS_LESSONS_LEARNED.md`](./src/biomechanics/BIOMECHANICS_LESSONS_LEARNED.md) e lancia l'audit:
```bash
# Controlla tutto il catalogo
npx tsx scripts/audit-biomechanics.ts

# Controlla uno o più esercizi specifici
npx tsx scripts/audit-biomechanics.ts ex_panca_piana_bil ex_rematore_landmine_singolo
```
