import fs from 'node:fs';
import path from 'node:path';
import {
  buildFerroAnimationPackage,
  buildStandaloneAnimationHtml,
  buildUniversalPlayerJs,
  FERRO_ANIMATION_SCHEMA,
  slugifyAnimationId,
} from '../src/biomechanics/animationPackage';
import { BUILT_IN_EXERCISES } from '../src/data/exercises';
import { localizeBuiltInExercise } from '../src/i18n/exerciseTranslations';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'animations');
const JSON_DIR = path.join(OUT_DIR, 'json');
const STANDALONE_DIR = path.join(OUT_DIR, 'standalone');

function resetDir(dir: string) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  resetDir(JSON_DIR);
  resetDir(STANDALONE_DIR);

  const manifestEntries: Array<{
    id: string;
    name: string;
    names: { it: string; en: string; es: string; fr: string };
    primaryMuscle: string;
    secondaryMuscles: string[];
    equipment: string;
    movementPattern: string;
    resistanceProfile: string;
    durationSec: number;
    frameCount: number;
    jsonFile: string;
    standaloneHtmlFile: string;
  }> = [];

  for (const ex of BUILT_IN_EXERCISES) {
    const names = {
      it: localizeBuiltInExercise(ex, 'it').name,
      en: localizeBuiltInExercise(ex, 'en').name,
      es: localizeBuiltInExercise(ex, 'es').name,
      fr: localizeBuiltInExercise(ex, 'fr').name,
    };

    const pkg = buildFerroAnimationPackage(ex, {
      frameCount: 32,
      durationSec: 3.2,
      names,
    });

    const slug = slugifyAnimationId(ex.id || ex.name);
    const jsonFileName = `${slug}.json`;
    const htmlFileName = `${slug}.html`;

    fs.writeFileSync(
      path.join(JSON_DIR, jsonFileName),
      JSON.stringify(pkg),
      'utf-8'
    );

    fs.writeFileSync(
      path.join(STANDALONE_DIR, htmlFileName),
      buildStandaloneAnimationHtml(pkg),
      'utf-8'
    );

    manifestEntries.push({
      id: ex.id,
      name: ex.name,
      names,
      primaryMuscle: ex.primaryMuscle,
      secondaryMuscles: ex.secondaryMuscles,
      equipment: ex.equipment,
      movementPattern: ex.movementPattern,
      resistanceProfile: ex.resistanceProfile,
      durationSec: pkg.durationSec,
      frameCount: pkg.frameCount,
      jsonFile: `json/${jsonFileName}`,
      standaloneHtmlFile: `standalone/${htmlFileName}`,
    });
  }

  // Write index.json
  const manifest = {
    schemaVersion: FERRO_ANIMATION_SCHEMA,
    generatedAt: new Date().toISOString().slice(0, 10),
    count: manifestEntries.length,
    playerModule: 'player.js',
    exercises: manifestEntries,
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'index.json'),
    JSON.stringify(manifest, null, 2),
    'utf-8'
  );

  // Write universal zero-dependency ES module player
  fs.writeFileSync(path.join(OUT_DIR, 'player.js'), buildUniversalPlayerJs(), 'utf-8');

  // Write concise README.md for GitHub users
  const sample = manifestEntries[0];
  const readme = `# FERRO Standalone Exercise Animations

Cartella autonoma con tutte le animazioni biomeccaniche di **FERRO** (${manifestEntries.length} esercizi), esportate come file separati e pronti all'uso senza dipendenze esterne.

## Struttura della cartella

- \`standalone/<id>.html\` — **File HTML5 autonomi (1 file = 1 esercizio)**. Puoi scaricare un singolo file da GitHub e aprirlo con doppio clic in qualsiasi browser (anche offline, zero server, zero librerie esterne): include viewport 3D interattivo (rotazione drag, zoom rotella, Play/Pausa, velocità, scrubber fase, telemetria muscolare).
- \`json/<id>.json\` — **Dati keyframe 3D autonomi** (\`schemaVersion: "${FERRO_ANIMATION_SCHEMA}"\`) con coordinate di tutti i giunti anatomici, attrezzatura (bilanciere, manubri, cavi, panche, macchine), framing camera e curva di tensione meccanica.
- \`player.js\` — **Player ES Module zero-dependency** riutilizzabile in qualsiasi sito web, app React/Vue o pagina HTML statica.
- \`index.json\` — Indice completo di tutti gli esercizi con nomi localizzati (\`it\`, \`en\`, \`es\`, \`fr\`) e percorsi ai rispettivi file.

## Come scaricare i modelli 3D e le animazioni

### 1. Scaricare il modello 3D animato (\`.glb\`) direttamente dall'app
1. Apri l'esercizio nel **Database Esercizi** di FERRO.
2. Sotto il visualizzatore 3D clicca **Esporta animazione**.
3. Scegli il formato:
   - **Modello 3D (\`.glb\`)** — file glTF 2.0 binario (Y-up, scala in metri) con scheletro + muscoli BodyParts3D + attrezzatura + animazione ciclica pronta per **Blender, Three.js, Unity, Unreal Engine**.
   - **Player HTML autonomo (\`.html\`)**
   - **Dati animazione (\`.json\`)**
   - **Video loop (\`.webm\`)**

### 2. Scaricare un singolo file da GitHub (uso immediato senza codice)
Apri \`animations/standalone/\` su GitHub, seleziona l'esercizio (es. \`${sample?.standaloneHtmlFile ?? 'standalone/ex_panca_piana_bil.html'}\`), clicca **Download raw file** e aprilo con doppio clic nel browser (anche offline).

### 3. Scaricare solo le cartelle 3D (\`animations/\` + \`public/models/\`) con Git
\`\`\`bash
git clone --filter=blob:none --no-checkout <URL_REPOSITORY> ferro-3d
cd ferro-3d
git sparse-checkout init --cone
git sparse-checkout set animations public/models
git checkout
\`\`\`

### 4. Incorporare in qualsiasi sito web con \`player.js\` + \`json/\`
\`\`\`html
<div id="demo" style="width: 480px; height: 360px;"></div>
<script type="module">
  import { mountFerroAnimation } from './animations/player.js';
  await mountFerroAnimation('#demo', './animations/${sample?.jsonFile ?? 'json/ex_panca_piana_bil.json'}');
</script>
\`\`\`

### 5. Mesh anatomica di base e licenza
La mesh anatomica ottimizzata è in \`../public/models/atlas-fast.bin\` (derivata da **BodyParts3D**, licenza **CC BY-SA 2.1 Japan** — dettagli e link sorgente in \`../public/models/ATTRIBUTION.md\` e nel \`README.md\` principale).

### 6. Aggiornare questa cartella dopo aver aggiunto nuovi esercizi nel codice
\`\`\`bash
npm run export:animations
\`\`\`
`;

  fs.writeFileSync(path.join(OUT_DIR, 'README.md'), readme, 'utf-8');

  console.log(
    `Exported ${manifestEntries.length} standalone exercise animations to ${path.relative(ROOT_DIR, OUT_DIR)}/`
  );
}

main();
