import type { Exercise, MuscleGroup, MovementPattern, EquipmentType } from '../types/gym';
import { EXTRA_BUILT_IN_EXERCISES } from './exercisesExtra';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Petto',
  'Dorsali',
  'Centro Schiena & Trapezio',
  'Deltoidi Anteriori',
  'Deltoidi Laterali',
  'Deltoidi Posteriori',
  'Quadricipiti',
  'Femorali',
  'Glutei',
  'Polpacci',
  'Bicipiti',
  'Tricipiti',
  'Addome & Core',
];

export const MOVEMENT_PATTERNS: MovementPattern[] = [
  'Spinta Orizzontale',
  'Spinta Verticale',
  'Tirata Orizzontale',
  'Tirata Verticale',
  'Accosciata (Knee-Dominant)',
  'Cerniera d\'Anca (Hip Hinge)',
  'Isolamento Monoarticolare',
  'Flessione / Estensione Gomito',
  'Abduzione / Rotazione Spalla',
  'Stabilizzazione Core',
];

export const EQUIPMENT_TYPES: EquipmentType[] = [
  'Bilanciere',
  'Manubri',
  'Cavi',
  'Macchina Isotonica',
  'Corpo Libero',
  'Multipower (Smith)',
  'Kettlebell',
];

/**
 * Scientific volume landmarks (working sets/week, direct + 0.5x indirect)
 * Reference: Schoenfeld et al., Pelland et al. (2024), Israetel hypertrophy landmarks.
 */
export const DEFAULT_MUSCLE_LANDMARKS: Record<
  MuscleGroup,
  { mev: number; mav: number; mrv: number; recoveryHours: number }
> = {
  'Petto': { mev: 8, mav: 14, mrv: 20, recoveryHours: 48 },
  'Dorsali': { mev: 10, mav: 16, mrv: 22, recoveryHours: 48 },
  'Centro Schiena & Trapezio': { mev: 8, mav: 14, mrv: 20, recoveryHours: 48 },
  'Deltoidi Anteriori': { mev: 4, mav: 10, mrv: 14, recoveryHours: 36 },
  'Deltoidi Laterali': { mev: 8, mav: 16, mrv: 24, recoveryHours: 36 },
  'Deltoidi Posteriori': { mev: 6, mav: 14, mrv: 20, recoveryHours: 36 },
  'Quadricipiti': { mev: 8, mav: 15, mrv: 20, recoveryHours: 72 },
  'Femorali': { mev: 6, mav: 12, mrv: 16, recoveryHours: 72 },
  'Glutei': { mev: 6, mav: 14, mrv: 20, recoveryHours: 60 },
  'Polpacci': { mev: 8, mav: 14, mrv: 20, recoveryHours: 36 },
  'Bicipiti': { mev: 6, mav: 14, mrv: 20, recoveryHours: 36 },
  'Tricipiti': { mev: 6, mav: 12, mrv: 18, recoveryHours: 36 },
  'Addome & Core': { mev: 4, mav: 12, mrv: 18, recoveryHours: 24 },
};

export const BUILT_IN_EXERCISES: Exercise[] = [
  // --- PETTO ---
  {
    id: 'ex_panca_piana_bil',
    name: 'Panca Piana con Bilanciere',
    primaryMuscle: 'Petto',
    secondaryMuscles: ['Deltoidi Anteriori', 'Tricipiti'],
    movementPattern: 'Spinta Orizzontale',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Occhi sotto il bilanciere, scapole addotte e depresse sulla panca, arco toracico fisiologico, piedi ben piantati a terra per generare leg drive.',
    techniqueExecution:
      'Controlla la discesa (2-3s) portando il bilanciere alla base dello sterno con gomiti inclinati a 45°-60° rispetto al busto. Mantieni un breve fermo controllato al petto e spingi lungo una leggera traiettoria a J verso le spalle.',
    techniqueCues:
      'Picco di tensione in basso (allungamento del gran pettorale). Evita rimbalzi sullo sterno e non perdere la depressione scapolare in chiusura.',
  },
  {
    id: 'ex_spinte_inclinata_man',
    name: 'Spinte su Panca Inclinata 30° con Manubri',
    primaryMuscle: 'Petto',
    secondaryMuscles: ['Deltoidi Anteriori', 'Tricipiti'],
    movementPattern: 'Spinta Orizzontale',
    equipment: 'Manubri',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Imposta lo schienale a 30° per massimizzare il reclutamento dei fasci clavicolari senza sovraccaricare i deltoidi anteriori. Polsi neutri e impilati sopra i gomiti.',
    techniqueExecution:
      'Scendi profondamente aprendo i manubri fino a percepire un pieno stiramento del pettorale superiore, mantieni gli avambracci perpendicolari al pavimento e spingi convergendo leggermente senza far toccare i manubri.',
    techniqueCues:
      'Massimo carico in allungamento; evita di inarcare eccessivamente la zona lombare trasformando il movimento in una panca piana.',
  },
  {
    id: 'ex_croci_cavi_bassi',
    name: 'Croci ai Cavi Alti (Cable Fly)',
    primaryMuscle: 'Petto',
    secondaryMuscles: ['Deltoidi Anteriori'],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Cavi',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Posiziona le carrucole in alto (sopra la linea delle spalle), passo sfalsato stabile, busto inclinato di ~15° in avanti con petto aperto.',
    techniqueExecution:
      'Con gomiti leggermente flessi ad angolo fisso, adduci gli omeri dall’alto verso il basso portando le mani a convergere davanti al basso sterno. Mantieni 1 secondo di picco.',
    techniqueCues:
      'La traiettoria dall’alto verso il basso enfatizza i fasci sternali inferiori del pettorale con resistenza massima in accorciamento. Evita di flettere ed estendere i gomiti.',
  },
  {
    id: 'ex_chest_press_convergente',
    name: 'Chest Press Convergente',
    primaryMuscle: 'Petto',
    secondaryMuscles: ['Deltoidi Anteriori', 'Tricipiti'],
    movementPattern: 'Spinta Orizzontale',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'intermedio',
    videoUrl: '',
    techniqueSetup:
      'Regola il sedile in modo che le maniglie si trovino all\'altezza della linea medio-sternale. Stabilizza schiena e bacino contro lo schienale.',
    techniqueExecution:
      'Spingi in modo esplosivo e controllato seguendo l\'arco convergente della camma fino alla quasi completa estensione, poi ritorna in 3 secondi controllando lo stiramento.',
    techniqueCues:
      'Alta stabilità ideale per serie ad alta intensità (RIR 0-1) con bassa fatica sistemica.',
  },
  {
    id: 'ex_dip_parallele',
    name: 'Dip alle Parallele (Focus Petto)',
    primaryMuscle: 'Petto',
    secondaryMuscles: ['Tricipiti', 'Deltoidi Anteriori'],
    movementPattern: 'Spinta Orizzontale',
    equipment: 'Corpo Libero',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Impugna le parallele con presa leggermente più ampia delle spalle, inclina il busto in avanti di ~25-30° e porta le ginocchia leggermente avanti.',
    techniqueExecution:
      'Scendi in controllo lasciando aprire leggermente i gomiti finché la spalla arriva appena sotto la linea del gomito (rispettando la mobilità articolare), poi spingi con forza mantenendo l\'inclinazione.',
    techniqueCues:
      'Elevatissimo stimolo in allungamento; evita di chiudere le spalle in avanti (anteposizione) nel punto più basso.',
  },

  // --- DORSALI & SCHIENA ---
  {
    id: 'ex_trazioni_prone',
    name: 'Trazioni alla Sbarra (Presa Prona)',
    primaryMuscle: 'Dorsali',
    secondaryMuscles: ['Bicipiti', 'Centro Schiena & Trapezio', 'Deltoidi Posteriori'],
    movementPattern: 'Tirata Verticale',
    equipment: 'Corpo Libero',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Presa prona circa 1.2x la larghezza delle spalle. Parti da sospensione completa attiva deprimendo le scapole prima di iniziare la tirata.',
    techniqueExecution:
      'Tira guidando i gomiti verso il basso e verso i fianchi fino a portare lo sterno verso la sbarra. Rallenta la fase eccentrica (2-3s) fino al completo allungamento dei dorsali.',
    techniqueCues:
      'Massima tensione meccanica nella prima metà del movimento (allungamento). Evita slanci con le gambe (kipping).',
  },
  {
    id: 'ex_lat_machine_neutra',
    name: 'Lat Machine Presa Neutra Stretta',
    primaryMuscle: 'Dorsali',
    secondaryMuscles: ['Bicipiti', 'Centro Schiena & Trapezio'],
    movementPattern: 'Tirata Verticale',
    equipment: 'Cavi',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Blocca saldamente le cosce sotto i rulli, busto quasi verticale con lieve estensione toracica, presa neutra larghezza spalle.',
    techniqueExecution:
      'Porta i gomiti verso le tasche dei pantaloni mantenendoli sul piano sagittale davanti al busto. Risali completamente lasciando elevare le scapole per allungare appieno il gran dorsale.',
    techniqueCues:
      'Pensa a "tirare con i gomiti" anziché con le mani per limitare il coinvolgimento prematuro dei bicipiti.',
  },
  {
    id: 'ex_rematore_bilanciere',
    name: 'Rematore con Bilanciere (Pendlay / Busto Flesso)',
    primaryMuscle: 'Centro Schiena & Trapezio',
    secondaryMuscles: ['Dorsali', 'Deltoidi Posteriori', 'Bicipiti', 'Femorali'],
    movementPattern: 'Tirata Orizzontale',
    equipment: 'Bilanciere',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Cerniera d\'anca stabile con busto inclinato a 30°-45°, colonna neutra e core in bracing. Presa prona leggermente più ampia delle spalle.',
    techniqueExecution:
      'Tira il bilanciere verso la parte bassa dello sterno / ombelico retraendo energicamente le scapole al picco. Controlla la discesa senza perdere l\'angolo della schiena.',
    techniqueCues:
      'Il braccio di leva è massimo in alto (accorciamento di romboidi e trapezio medio). Mantieni i fianchi stabili.',
  },
  {
    id: 'ex_rematore_chest_supported',
    name: 'Chest-Supported T-Bar / Row su Panca',
    primaryMuscle: 'Centro Schiena & Trapezio',
    secondaryMuscles: ['Dorsali', 'Deltoidi Posteriori', 'Bicipiti'],
    movementPattern: 'Tirata Orizzontale',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Appoggia lo sterno sul cuscino lasciando spazio libero alle spalle per protrarre e retrarre completamente. Impugnatura ampia per focus trapezio medio/romboidi.',
    techniqueExecution:
      'Inizia la tirata adducendo le scapole e aprendo i gomiti a circa 45°-60°. Mantieni un breve picco in chiusura, poi protrae le scapole in eccentrica controllata.',
    techniqueCues:
      'Elimina la fatica lombare permettendo di spingere il centro schiena vicino al cedimento tecnico.',
  },
  {
    id: 'ex_pulley_basso_singolo',
    name: 'Pulley Unilaterale al Cavo (Focus Dorsale)',
    primaryMuscle: 'Dorsali',
    secondaryMuscles: ['Bicipiti', 'Centro Schiena & Trapezio'],
    movementPattern: 'Tirata Orizzontale',
    equipment: 'Cavi',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Siediti o inginocchiati allineato alla linea del cavo con maniglia singola. Tieni il gomito aderente al fianco.',
    techniqueExecution:
      'Tira lungo la linea delle fibre del dorsale portando il gomito fino alla linea del tronco (non oltre, per evitare anteposizione di spalla). Distendi completamente il braccio in avanti lasciando allungare il dorsale.',
    techniqueCues:
      'Ottimo per correggere asimmetrie e accumulare volume mirato in allungamento.',
  },
  {
    id: 'ex_pullover_cavo_corda',
    name: 'Pullover ai Cavi con Corda / Barra',
    primaryMuscle: 'Dorsali',
    secondaryMuscles: ['Tricipiti', 'Addome & Core'],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Cavi',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Carrucola in alto, due passi indietro, busto flesso a 45° con schiena piatta e braccia quasi tese sopra la testa.',
    techniqueExecution:
      'Estendi la spalla portando la barra ad arco fino alle cosce mantenendo i gomiti bloccati. Risali lentamente fino al massimo allungamento sopra la testa.',
    techniqueCues:
      'Isola l\'estensione di spalla senza intervento limitante del bicipite.',
  },

  // --- SPALLE ---
  {
    id: 'ex_military_press_bil',
    name: 'Military Press in Piedi con Bilanciere',
    primaryMuscle: 'Deltoidi Anteriori',
    secondaryMuscles: ['Tricipiti', 'Deltoidi Laterali', 'Addome & Core'],
    movementPattern: 'Spinta Verticale',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Bilanciere appoggiato sui deltoidi anteriori, presa appena fuori le spalle, gomiti leggermente davanti alla barra, glutei e addome contratti.',
    techniqueExecution:
      'Spingi verticalmente spostando leggermente indietro il mento per far passare il bilanciere in linea retta, poi rientra con la testa appena la barra supera la fronte fino al blocco sopra il centro del piede.',
    techniqueCues:
      'Massimo momento torcente in basso; evita l\'iperestensione lombare contraendo forte i glutei.',
  },
  {
    id: 'ex_lento_manubri_seduto',
    name: 'Lento Avanti Seduto con Manubri',
    primaryMuscle: 'Deltoidi Anteriori',
    secondaryMuscles: ['Tricipiti', 'Deltoidi Laterali'],
    movementPattern: 'Spinta Verticale',
    equipment: 'Manubri',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Schienale a 75°-80° (leggermente inclinato, non 90° rigidi) per rispettare il piano scapolare. Gomiti avanzati di ~30° rispetto alla linea delle spalle.',
    techniqueExecution:
      'Scendi fino a portare i manubri all\'altezza delle orecchie/spalle con avambracci verticali, poi spingi in alto senza battere i pesi.',
    techniqueCues:
      'Il piano scapolare protegge la cuffia dei rotatori e massimizza la produzione di forza.',
  },
  {
    id: 'ex_alzate_laterali_cavo',
    name: 'Alzate Laterali al Cavo Basso (Altezza Polso)',
    primaryMuscle: 'Deltoidi Laterali',
    secondaryMuscles: ['Centro Schiena & Trapezio'],
    movementPattern: 'Abduzione / Rotazione Spalla',
    equipment: 'Cavi',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Posiziona la carrucola all\'altezza dell\'anca/polso (non rasoterra) per avere tensione massima già nei primi gradi di abduzione in allungamento.',
    techniqueExecution:
      'Abduci il braccio lungo il piano scapolare (~30° avanti) spingendo la mano lontano dal corpo fino all\'altezza della spalla. Controlla il ritorno incrociando leggermente davanti al bacino.',
    techniqueCues:
      'Profilo di resistenza nettamente superiore ai manubri nella fase di allungamento iniziale.',
  },
  {
    id: 'ex_alzate_laterali_man',
    name: 'Alzate Laterali con Manubri',
    primaryMuscle: 'Deltoidi Laterali',
    secondaryMuscles: ['Centro Schiena & Trapezio'],
    movementPattern: 'Abduzione / Rotazione Spalla',
    equipment: 'Manubri',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'In piedi o seduto con lieve inclinazione del busto, manubri ai fianchi, spalle depresse.',
    techniqueExecution:
      'Eleva i manubri sul piano scapolare guidando con i gomiti fino a 90° di abduzione, mantieni 0.5s di controllo in alto e scendi lentamente.',
    techniqueCues:
      'Picco di carico in massimo accorciamento a 90°. Perfetto in coppia con le alzate al cavo per stimolare tutta la curva.',
  },
  {
    id: 'ex_face_pull_cavo',
    name: 'Face Pull ai Cavi con Corda',
    primaryMuscle: 'Deltoidi Posteriori',
    secondaryMuscles: ['Centro Schiena & Trapezio'],
    movementPattern: 'Abduzione / Rotazione Spalla',
    equipment: 'Cavi',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Carrucola all\'altezza del viso, impugna la corda con pollici rivolti indietro verso di te.',
    techniqueExecution:
      'Tira separando la corda verso la fronte/orecchie extraruotando gli omeri al termine del movimento in modo che i polsi superino i gomiti.',
    techniqueCues:
      'Carico moderato, controllo assoluto in accorciamento; eccellente per salute scapolare e deltoide posteriore.',
  },
  {
    id: 'ex_reverse_pec_deck',
    name: 'Aperture Posteriori alla Pec Deck Inversa',
    primaryMuscle: 'Deltoidi Posteriori',
    secondaryMuscles: ['Centro Schiena & Trapezio'],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'intermedio',
    videoUrl: '',
    techniqueSetup:
      'Petto aderente al supporto, impugnatura neutra con braccia distese all\'altezza delle spalle.',
    techniqueExecution:
      'Esegui un\'abduzione orizzontale spingendo le mani verso l\'esterno e indietro senza strizzare eccessivamente le scapole, per isolare il capo posteriore del deltoide.',
    techniqueCues:
      'Fermati quando le braccia sono in linea con il busto per mantenere la tensione sui deltoidi posteriori anziché sul trapezio.',
  },

  // --- QUADRICIPITI ---
  {
    id: 'ex_back_squat_bil',
    name: 'Back Squat con Bilanciere (High Bar)',
    primaryMuscle: 'Quadricipiti',
    secondaryMuscles: ['Glutei', 'Addome & Core'],
    movementPattern: 'Accosciata (Knee-Dominant)',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Bilanciere alto sul trapezio, stance larghezza spalle con punte leggermente extraruotate (15°-25°). Inspira diaframmaticamente creando forte bracing addominale.',
    techniqueExecution:
      'Inizia la discesa flettendo simultaneamente ginocchia e anche mantenendo il busto eretto e il peso centrato sul mesopiede. Scendi sotto il parallelo e risali spingendo il pavimento via.',
    techniqueCues:
      'Altissima tensione meccanica in massimo allungamento di quadricipiti e glutei nella buca.',
  },
  {
    id: 'ex_hack_squat',
    name: 'Hack Squat alla Macchina',
    primaryMuscle: 'Quadricipiti',
    secondaryMuscles: ['Glutei'],
    movementPattern: 'Accosciata (Knee-Dominant)',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Schiena e bacino completamente incollati allo schienale, piedi posizionati nella parte medio-bassa della pedana per massimizzare la flessione del ginocchio.',
    techniqueExecution:
      'Scendi in modo controllato (3s) fino alla massima flessione del ginocchio senza sollevare i talloni né staccare il bacino, poi risali con potenza.',
    techniqueCues:
      'Uno dei migliori stimoli ipertrofici in allungamento per i quadricipiti grazie alla stabilità totale.',
  },
  {
    id: 'ex_leg_press_45',
    name: 'Leg Press 45°',
    primaryMuscle: 'Quadricipiti',
    secondaryMuscles: ['Glutei'],
    movementPattern: 'Accosciata (Knee-Dominant)',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Piedi bassi e larghezza bacino sulla pedana, impugna saldamente le maniglie tirandoti dentro il sedile per impedire la retroversione pelvica.',
    techniqueExecution:
      'Scendi fino al punto massimo prima che il sacro inizi a sollevarsi dal cuscino, inverti senza rimbalzo e spingi fino a quasi estensione (evita il blocco iperesteso delle ginocchia).',
    techniqueCues:
      'Mantieni le ginocchia tracciate in linea con la seconda/terza falange del piede.',
  },
  {
    id: 'ex_bulgarian_split_squat',
    name: 'Bulgarian Split Squat con Manubri',
    primaryMuscle: 'Quadricipiti',
    secondaryMuscles: ['Glutei', 'Femorali'],
    movementPattern: 'Accosciata (Knee-Dominant)',
    equipment: 'Manubri',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Collo del piede posteriore appoggiato su panca (altezza ginocchio), passo medio per focus quadricipite o leggermente più lungo con busto inclinato per glutei.',
    techniqueExecution:
      'Scendi verticalmente portando il ginocchio posteriore verso terra mentre quello anteriore avanza stabilmente. Spingi con l\'intero piede anteriore per risalire.',
    techniqueCues:
      'Grande stiramento sotto carico di quadricipite e gluteo con basso sovraccarico assiale sulla colonna.',
  },
  {
    id: 'ex_leg_extension',
    name: 'Leg Extension',
    primaryMuscle: 'Quadricipiti',
    secondaryMuscles: [],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Allinea l\'asse di rotazione del ginocchio con il perno della macchina, schienale leggermente reclinato per allungare il retto femorale, rullo sopra le caviglie.',
    techniqueExecution:
      'Estendi completamente le ginocchia con controllo, mantieni 1 secondo di contrazione di picco in alto e scendi in 2-3 secondi fino a flessione completa.',
    techniqueCues:
      'Unico esercizio a caricare al massimo il retto femorale e i vasti in completo accorciamento.',
  },

  // --- FEMORALI & GLUTEI ---
  {
    id: 'ex_stacco_rumeno_bil',
    name: 'Stacco Rumeno (RDL) con Bilanciere',
    primaryMuscle: 'Femorali',
    secondaryMuscles: ['Glutei', 'Centro Schiena & Trapezio'],
    movementPattern: 'Cerniera d\'Anca (Hip Hinge)',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Bilanciere aderente alle cosce, ginocchia morbide (15° fissi per tutto il movimento), spalle depresse e dorsali attivi per tenere la barra vicino al baricentro.',
    techniqueExecution:
      'Spingi il bacino indietro orizzontalmente mantenendo la schiena neutra finché il bacino smette di arretrare (tipicamente sotto il ginocchio), poi estendi l\'anca spingendo i glutei in avanti.',
    techniqueCues:
      'Stimolo eccezionale in allungamento per gli ischiocrurali. Non scendere oltre la tua mobilità flettendo la zona lombare.',
  },
  {
    id: 'ex_stacco_terra_conv',
    name: 'Stacco da Terra Convenzionale',
    primaryMuscle: 'Femorali',
    secondaryMuscles: ['Glutei', 'Centro Schiena & Trapezio', 'Quadricipiti', 'Dorsali'],
    movementPattern: 'Cerniera d\'Anca (Hip Hinge)',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Bilanciere sopra il centro del piede, tibie a 2-3 cm dalla barra, impugna appena fuori le gambe, metti in tensione il bilanciere ("pull the slack") attivando i dorsali.',
    techniqueExecution:
      'Spingi il pavimento con le gambe mantenendo l\'angolo della schiena costante fino al ginocchio, poi chiudi spingendo le anche contro la barra senza iperestendere la schiena.',
    techniqueCues:
      'Esercizio sistemico ad alto stimolo meccanico; programma recuperi adeguati (180-240s).',
  },
  {
    id: 'ex_seated_leg_curl',
    name: 'Seated Leg Curl (Leg Curl Seduto)',
    primaryMuscle: 'Femorali',
    secondaryMuscles: ['Polpacci'],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'L\'anca flessa a 90° pre-allunga gli ischiocrurali biarticolari (come dimostrato da Maeo et al., 2021). Blocca fermamente il rullo sopra le cosce.',
    techniqueExecution:
      'Fletti le ginocchia portando i talloni sotto il sedile in modo fluido, tieni una pausa breve in chiusura e controlla lentamente il ritorno fino a estensione completa.',
    techniqueCues:
      'Superiore al leg curl sdraiato per l\'ipertrofia grazie alla posizione di maggiore lunghezza muscolare.',
  },
  {
    id: 'ex_lying_leg_curl',
    name: 'Lying Leg Curl (Leg Curl Sdraiato)',
    primaryMuscle: 'Femorali',
    secondaryMuscles: ['Polpacci'],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Panca angolata, bacino premuto saldamente contro il cuscino (glutei contratti per evitare sollevamento del bacino), perno allineato al ginocchio.',
    techniqueExecution:
      'Fletti le ginocchia portando il rullo verso i glutei senza inarcare la bassa schiena, controlla la fase eccentrica fino a completa estensione.',
    techniqueCues:
      'Enfatizza il lavoro in accorciamento e il capo breve del bicipite femorale.',
  },
  {
    id: 'ex_hip_thrust_bil',
    name: 'Hip Thrust con Bilanciere',
    primaryMuscle: 'Glutei',
    secondaryMuscles: ['Femorali', 'Quadricipiti'],
    movementPattern: 'Cerniera d\'Anca (Hip Hinge)',
    equipment: 'Bilanciere',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Scapole basse appoggiate su panca stabile, bilanciere imbottito sulle pieghe dell\'anca, tibie verticali al picco del movimento.',
    techniqueExecution:
      'Spingi attraverso i talloni estendendo completamente le anche fino a formare una linea retta spalle-bacino-ginocchia con lieve retroversione pelvica e mento retratto.',
    techniqueCues:
      'Massimo carico sui glutei in completo accorciamento. Evita di guardare il soffitto per non iperestendere la schiena.',
  },

  // --- POLPACCI ---
  {
    id: 'ex_standing_calf_raise',
    name: 'Standing Calf Raise (Polpacci in Piedi)',
    primaryMuscle: 'Polpacci',
    secondaryMuscles: [],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Avampiedi stabili sul gradino, ginocchia quasi completamente distese (estese per massimizzare il gastrocnemio).',
    techniqueExecution:
      'Scendi fino al massimo allungamento della caviglia e fai una PAUSA DI 2 SECONDI in basso per eliminare il riflesso elastico del tendine d\'Achille, poi sali in piena flessione plantare.',
    techniqueCues:
      'La letteratura recente conferma che la pausa e i parziali in allungamento massimizzano la crescita del gastrocnemio.',
  },
  {
    id: 'ex_seated_calf_raise',
    name: 'Seated Calf Raise (Focus Soleo)',
    primaryMuscle: 'Polpacci',
    secondaryMuscles: [],
    movementPattern: 'Isolamento Monoarticolare',
    equipment: 'Macchina Isotonica',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Seduto con ginocchia a 90° e cuscino posizionato appena sopra le ginocchia.',
    techniqueExecution:
      'Esegui dorsiflessione profonda con pausa di 1-2s in allungamento, poi spingi fino alla massima contrazione in punta di piedi.',
    techniqueCues:
      'Con il ginocchio flesso il gastrocnemio è parzialmente disattivato, isolando il soleo.',
  },

  // --- BICIPITI ---
  {
    id: 'ex_curl_inclinata_man',
    name: 'Curl su Panca Inclinata 45° con Manubri',
    primaryMuscle: 'Bicipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Manubri',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Schienale a 45°-60°, spalle stabili e braccia perpendicolari al pavimento dietro la linea del busto per pre-allungare il capo lungo del bicipite.',
    techniqueExecution:
      'Fletti i gomiti mantenendoli fermi indietro con supinazione completa del polso. Rallenta l\'eccentrica fino alla totale estensione del gomito.',
    techniqueCues:
      'Eccellente tensione in posizione allungata; usa carichi controllati evitando di portare i gomiti in avanti.',
  },
  {
    id: 'ex_curl_bayesian_cavo',
    name: 'Bayesian Curl al Cavo Basso',
    primaryMuscle: 'Bicipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Cavi',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Di spalle alla carrucola bassa, un passo in avanti affinché il braccio sia esteso dietro il tronco in tensione continua già a gomito esteso.',
    techniqueExecution:
      'Fletti il gomito mantenendo la spalla estesa e stabile, contrai il bicipite al massimo e ritorna lentamente in pieno stiramento.',
    techniqueCues:
      'Curva di forza ottimale in allungamento senza punti morti.',
  },
  {
    id: 'ex_curl_panca_scott',
    name: 'Preacher Curl (Panca Scott con Bilanciere EZ)',
    primaryMuscle: 'Bicipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Ascelle ben appoggiate sul bordo superiore del leggio, tricipiti aderenti al cuscino per eliminare ogni cheating.',
    techniqueExecution:
      'Scendi in modo estremamente controllato fino a quasi totale estensione (massimo carico in basso), poi fletti fino a circa 100°-110° dove la tensione resta attiva.',
    techniqueCues:
      'Elevatissimo stimolo meccanico nella porzione allungata; non far cadere il peso negli ultimi gradi di discesa.',
  },
  {
    id: 'ex_hammer_curl_man',
    name: 'Hammer Curl (Presa a Martello)',
    primaryMuscle: 'Bicipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Manubri',
    resistanceProfile: 'intermedio',
    videoUrl: '',
    techniqueSetup:
      'In piedi o seduto con manubri ai fianchi, presa neutra (pollici rivolti avanti).',
    techniqueExecution:
      'Fletti il gomito mantenendo i polsi neutri e i gomiti fissi ai lati del busto; controlla la discesa senza oscillazioni.',
    techniqueCues:
      'Sviluppa fortemente brachiale e brachioradiale dando spessore al braccio.',
  },

  // --- TRICIPITI ---
  {
    id: 'ex_french_press_cavo_overhead',
    name: 'Estensioni Tricipiti Overhead ai Cavi (Corda)',
    primaryMuscle: 'Tricipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Cavi',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Di spalle al cavo impostato all\'altezza della vita/petto, busto leggermente inclinato avanti, braccia elevate sopra la testa per massimo allungamento del capo lungo.',
    techniqueExecution:
      'Estendi completamente i gomiti tenendoli stabili e leggermente convergenti, poi lascia flettere l\'avambraccio fino a massimo stiramento dietro la nuca.',
    techniqueCues:
      'Studi recenti (Maeo et al., 2022) mostrano fino al ~40% di ipertrofia in più rispetto al solo pushdown grazie allo stiramento del capo lungo.',
  },
  {
    id: 'ex_pushdown_cavo_barra',
    name: 'Triceps Pushdown ai Cavi (Barra Dritta / V-Bar)',
    primaryMuscle: 'Tricipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Cavi',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Di fronte al cavo alto, leggero passo indietro, gomiti bloccati leggermente davanti ai fianchi, petto alto.',
    techniqueExecution:
      'Estendi energicamente i gomiti fino al completo accorciamento del tricipite, pausa breve in basso, poi risali fino a poco oltre i 90° senza muovere l\'omero.',
    techniqueCues:
      'Ottimo per capi laterale e mediale in accorciamento e bassa fatica articolare sul gomito.',
  },
  {
    id: 'ex_skullcrusher_ez',
    name: 'French Press su Panca Piana (Bilanciere EZ)',
    primaryMuscle: 'Tricipiti',
    secondaryMuscles: [],
    movementPattern: 'Flessione / Estensione Gomito',
    equipment: 'Bilanciere',
    resistanceProfile: 'allungamento',
    videoUrl: '',
    techniqueSetup:
      'Disteso su panca piana, impugna il bilanciere EZ con presa media e inclina le braccia leggermente indietro (~15° oltre la verticale) per tensione costante.',
    techniqueExecution:
      'Fletti i gomiti portando il bilanciere dietro la testa (non sulla fronte) per massimo allungamento del capo lungo, poi estendi in modo fluido.',
    techniqueCues:
      'Mantieni i gomiti stabili ed evita aperture eccessive verso l\'esterno.',
  },

  // --- ADDOME & CORE ---
  {
    id: 'ex_cable_crunch',
    name: 'Cable Crunch in Ginocchio',
    primaryMuscle: 'Addome & Core',
    secondaryMuscles: [],
    movementPattern: 'Stabilizzazione Core',
    equipment: 'Cavi',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'In ginocchio di fronte al cavo alto, corda bloccata ai lati del collo/tempie, bacino fermo sopra le ginocchia.',
    techniqueExecution:
      'Fletti la colonna vertebrale arrotolando lo sterno verso il pube mentre espiri profondamente. Evita di piegare semplicemente le anche sedendoti sui talloni.',
    techniqueCues:
      'Uno dei pochi esercizi per il retto addominale facilmente sovraccaricabile progressivamente nel tempo.',
  },
  {
    id: 'ex_hanging_leg_raise',
    name: 'Hanging Leg Raise (Sospensione)',
    primaryMuscle: 'Addome & Core',
    secondaryMuscles: [],
    movementPattern: 'Stabilizzazione Core',
    equipment: 'Corpo Libero',
    resistanceProfile: 'accorciamento',
    videoUrl: '',
    techniqueSetup:
      'Appeso alla sbarra con presa prona o cinghie, spalle attive per azzerare le oscillazioni.',
    techniqueExecution:
      'Solleva le gambe ruotando attivamente il bacino verso lo sterno (retroversione pelvica) nella seconda metà del movimento, poi scendi in pieno controllo.',
    techniqueCues:
      'Senza retroversione del bacino lavorano solo i flessori dell\'anca (ileopsoas) anziché il retto addominale.',
  },
  ...EXTRA_BUILT_IN_EXERCISES,
];
