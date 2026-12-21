import type { Language } from '../i18n/translations';
import type { ExerciseMistake } from '../types/gym';

export const EXERCISE_MISTAKES: Record<Language, Record<string, ExerciseMistake[]>> = {
  it: {
    ex_panca_piana_bil: [
      {
        mistake: 'Gomiti aperti a 90° rispetto al busto',
        fix: 'Ruota leggermente i gomiti a 45–60° verso il tronco per proteggere la cuffia dei rotatori e allineare le fibre pettorali.',
      },
      {
        mistake: 'Rimbalzo del bilanciere sul petto e perdita di compattezza',
        fix: 'Controlla la discesa per 2–3 secondi e fai un breve fermo al petto mantenendo le scapole addotte e depresse.',
      },
      {
        mistake: 'Sollevamento dei glutei dalla panca in spinta',
        fix: 'Spingi con i piedi in direzione orizzontale verso la testa (leg drive) mantenendo i glutei sempre ancorati alla panca.',
      },
    ],
    ex_spinte_inclinata_man: [
      {
        mistake: 'Panca troppo verticale (oltre 45°), spostando il carico sui deltoidi',
        fix: 'Imposta lo schienale a 30° per colpire il fascio clavicolare del pettorale limitando l’intervento della spalla anteriore.',
      },
      {
        mistake: 'Polsi piegati indietro o gomiti che scendono dietro l’asse dei manubri',
        fix: 'Mantieni gli avambracci sempre verticali al pavimento e i polsi neutri in linea con i gomiti.',
      },
      {
        mistake: 'Schiacciare i manubri l’uno contro l’altro in cima perdendo tensione',
        fix: 'Fermati a pochi centimetri di distanza in alto spingendo i bicipiti verso il centro del petto senza sbattere i pesi.',
      },
    ],
    ex_croci_cavi_bassi: [
      {
        mistake: 'Piegare ed estendere i gomiti trasformando le croci in una spinta',
        fix: 'Blocca i gomiti a una leggera flessione costante (~15–20°) per tutto l’arco, muovendo solo l’articolazione della spalla.',
      },
      {
        mistake: 'Spalle anteposte e petto chiuso durante la chiusura',
        fix: 'Tieni lo sterno alto e le scapole stabili; avvicina i bicipiti davanti al petto senza far ruotare le spalle in avanti.',
      },
      {
        mistake: 'Slanciare il busto in avanti usando il peso del corpo',
        fix: 'Usa un passo sfalsato stabile, contrai il core e riduci il carico per isolare la adduzione orizzontale.',
      },
    ],
    ex_chest_press_convergente: [
      {
        mistake: 'Sedile troppo alto o basso con impugnature all’altezza delle spalle',
        fix: 'Regola il sedile in modo che le maniglie si trovino all’altezza del petto medio-basso con avambracci orizzontali.',
      },
      {
        mistake: 'Protrarre le spalle staccandole dallo schienale a fine spinta',
        fix: 'Mantieni le scapole piantate contro lo schienale per tutta la serie, concentrando la spinta sui pettorali.',
      },
      {
        mistake: 'Eccentrica troppo rapida che fa sbattere il pacco pesi',
        fix: 'Frena il ritorno in 2–3 secondi fino al massimo allungamento attivo prima di invertire la spinta.',
      },
    ],
    ex_dip_parallele: [
      {
        mistake: 'Spalle incassate verso le orecchie in fondo al movimento',
        fix: 'Deprimi attivamente le scapole spingendo via le parallele e limita la discesa alla tua mobilità articolare controllata.',
      },
      {
        mistake: 'Busto completamente verticale quando il focus è sul petto',
        fix: 'Inclina leggermente il busto in avanti (~20–25°) e lascia i gomiti leggermente aperti rispetto ai fianchi.',
      },
      {
        mistake: 'Oscillare le gambe per darsi slancio in salita',
        fix: 'Incrocia le caviglie con addome e glutei contratti e risali in modo fluido senza colpi d’anca.',
      },
    ],
    ex_trazioni_prone: [
      {
        mistake: 'Mezze ripetizioni senza distensione completa in basso',
        fix: 'Scendi fino a braccia distese controllando le spalle, poi inizia ogni rep deprimendo le scapole prima di piegare i gomiti.',
      },
      {
        mistake: 'Kipping e slancio delle ginocchia verso l’alto',
        fix: 'Tieni il corpo teso in hollow body (glutei e addome attivi) e guida la salita portando i gomiti verso i fianchi.',
      },
      {
        mistake: 'Allungare il collo oltre la sbarra chiudendo le spalle in avanti',
        fix: 'Punta a portare lo sterno verso la sbarra tenendo il petto aperto e le spalle basse.',
      },
    ],
    ex_lat_machine_neutra: [
      {
        mistake: 'Oscillare fortemente il busto indietro trasformandola in un rematore',
        fix: 'Mantieni una leggera inclinazione fissa (~10–15°) bloccando bene le cosce sotto i rulli.',
      },
      {
        mistake: 'Tirare con i bicipiti facendo andare i gomiti dietro il busto',
        fix: 'Immagina di spingere i gomiti dritti verso il basso e vicino ai fianchi fino allo sterno alto.',
      },
      {
        mistake: 'Non completare l’allungamento del dorsale in risalita',
        fix: 'Lascia risalire le braccia e le scapole in controllo fino alla piena estensione prima della trazione successiva.',
      },
    ],
    ex_rematore_bilanciere: [
      {
        mistake: 'Arrotondare la zona lombare sotto carico',
        fix: 'Imposta un solido hip hinge con schiena neutra e bracing addominale; riduci il carico se la colonna flette.',
      },
      {
        mistake: 'Sollevare il busto a ogni ripetizione usando lo slancio lombare',
        fix: 'Mantieni costante l’inclinazione del tronco (~45°) per tutta la serie, tirando il bilanciere verso l’ombelico.',
      },
      {
        mistake: 'Tirare il bilanciere verso il petto alto con gomiti larghi',
        fix: 'Porta i gomiti vicino ai fianchi e il bilanciere verso l’addome basso per caricare dorsali e centro schiena.',
      },
    ],
    ex_rematore_chest_supported: [
      {
        mistake: 'Staccare il petto dal cuscino in chiusura per dare slancio',
        fix: 'Tieni lo sterno incollato al supporto per tutta la ripetizione, isolando completamente la trazione scapolare.',
      },
      {
        mistake: 'Alzare le spalle verso le orecchie sovraccaricando il trapezio superiore',
        fix: 'Deprimi le spalle e tira i gomiti indietro lungo i fianchi stringendo le scapole in cima.',
      },
      {
        mistake: 'Accorciare l’escursione non lasciando protrarre le scapole in avanti',
        fix: 'Consenti alle scapole di aprirsi completamente in controllo in avanti prima di iniziare la tirata.',
      },
    ],
    ex_pulley_basso_singolo: [
      {
        mistake: 'Ruotare eccessivamente il tronco per compensare il carico',
        fix: 'Mantieni bacino e spalle quadrati in avanti stabilizzando il core contro la torsione.',
      },
      {
        mistake: 'Tirare troppo in alto verso la spalla con gomito aperto',
        fix: 'Guida il gomito rasente al fianco verso la cresta iliaca per allineare la trazione alle fibre del gran dorsale.',
      },
      {
        mistake: 'Perdere la tensione estendendo il busto in avanti senza controllo',
        fix: 'Accompagna il braccio in avanti lasciando allungare la scapola senza crollare con la zona lombare.',
      },
    ],
    ex_pullover_cavo_corda: [
      {
        mistake: 'Piegare ed estendere i gomiti facendo lavorare i tricipiti',
        fix: 'Mantieni un angolo fisso ai gomiti (~15–20°) per tutta la traiettoria, muovendo solo la spalla.',
      },
      {
        mistake: 'Inarcare la schiena o oscillare il busto verso il basso',
        fix: 'Blocca il busto inclinato a 30–40° con addome contratto e porta la corda fino alle cosce aprendo le mani.',
      },
      {
        mistake: 'Posizionarsi troppo vicino alla puleggia riducendo l’allungamento',
        fix: 'Fai 1–2 passi indietro finché il cavo tira le braccia ben oltre la linea della testa in partenza.',
      },
    ],
    ex_military_press_bil: [
      {
        mistake: 'Iperestendere la zona lombare spingendo indietro le spalle',
        fix: 'Contrai forte glutei e addome (costole giù) per creare una colonna rigida prima di ogni spinta.',
      },
      {
        mistake: 'Spingere il bilanciere in avanti aggirando il viso',
        fix: 'Arretra leggermente il mento in partenza e rientra con la testa appena il bilanciere supera la fronte.',
      },
      {
        mistake: 'Gomiti puntati dietro il bilanciere e polsi collassati',
        fix: 'Posiziona i gomiti leggermente davanti al bilanciere con avambracci verticali e presa piena.',
      },
    ],
    ex_lento_manubri_seduto: [
      {
        mistake: 'Staccare la schiena dallo schienale creando un ponte lombare',
        fix: 'Imposta lo schienale a ~80°, pianta i piedi a terra e mantieni costole e lombi aderenti al supporto.',
      },
      {
        mistake: 'Gomiti completamente aperti sullo stesso piano delle spalle',
        fix: 'Avanza i gomiti di ~25–30° sul piano scapolare per spingere senza conflitto sub-acromiale.',
      },
      {
        mistake: 'Discesa parziale fermandosi sopra le orecchie',
        fix: 'Scendi in controllo fino a portare i manubri all’altezza di orecchie/spalle mantenendo gli avambracci verticali.',
      },
    ],
    ex_alzate_laterali_cavo: [
      {
        mistake: 'Scrollare la spalla verso l’orecchio coinvolgendo il trapezio',
        fix: 'Tieni la spalla bassa e pensa a spingere la mano lontano verso la parete laterale, non solo verso l’alto.',
      },
      {
        mistake: 'Carrucola rasoterra che azzera la tensione o slancio del busto',
        fix: 'Posiziona la carrucola all’altezza del polso/coscia e stabilizza il tronco tenendo il montante con la mano libera.',
      },
      {
        mistake: 'Sollevare il braccio esattamente sul piano laterale puro a 90°',
        fix: 'Abduci il braccio 20–30° avanti sul piano scapolare fino all’altezza della spalla.',
      },
    ],
    ex_alzate_laterali_man: [
      {
        mistake: 'Slanciare il busto avanti e indietro per alzare manubri troppo pesanti',
        fix: 'Riduci il carico, fissa il tronco e solleva i manubri con salita controllata e discesa lenta di 2–3 secondi.',
      },
      {
        mistake: 'Ruotare internamente il pollice verso il basso ("versare la brocca")',
        fix: 'Mantieni polso neutro o leggerissima rotazione esterna con gomito leggermente sopra la mano.',
      },
      {
        mistake: 'Salire molto oltre la linea delle spalle attivando il trapezio',
        fix: 'Fermati all’altezza della spalla (circa 90°) dove la leva sul deltoide laterale è massima.',
      },
    ],
    ex_face_pull_cavo: [
      {
        mistake: 'Gomiti più alti dei polsi in chiusura (rotazione interna)',
        fix: 'Ruota esternamente le spalle portando i pugni indietro oltre le orecchie, sopra o in linea con i gomiti.',
      },
      {
        mistake: 'Usare troppo peso facendosi trascinare avanti o inarcando i lombi',
        fix: 'Scegli un carico moderato, usa un passo sfalsato e mantieni il picco di contrazione per 1 secondo.',
      },
      {
        mistake: 'Tirare la corda verso il petto o il collo basso',
        fix: 'Imposta il cavo all’altezza degli occhi e tira aprendo le mani verso le tempie.',
      },
    ],
    ex_reverse_pec_deck: [
      {
        mistake: 'Stringere con forza le scapole facendo lavorare soprattutto i romboidi',
        fix: 'Mantieni le scapole leggermente depresse e neutre, pensando a spingere le mani lontano lungo un arco ampio.',
      },
      {
        mistake: 'Alzare le spalle verso le orecchie durante l’apertura',
        fix: 'Regola il sedile in modo che le braccia siano appena sotto la linea delle spalle e tieni il collo rilassato.',
      },
      {
        mistake: 'Staccare il petto dal cuscino per guadagnare slancio',
        fix: 'Mantieni lo sterno appoggiato al supporto e controlla lentamente il rientro delle braccia.',
      },
    ],
    ex_back_squat_bil: [
      {
        mistake: 'Ginocchia che cedono verso l’interno (valgo) in risalita',
        fix: 'Spingi attivamente le ginocchia in fuori allineate con la seconda/terza punta del piede e attiva i glutei.',
      },
      {
        mistake: 'Sollevamento dei talloni o spostamento del peso sulle punte',
        fix: 'Distribuisci il carico sul treppiede del piede (tallone, alluce, mignolo); usa scarpe da squat o un rialzo se la caviglia è rigida.',
      },
      {
        mistake: 'Scendere poco o perdere la neutralità lombare (butt wink marcato)',
        fix: 'Riempi l’addome di aria (bracing 360°), trova la larghezza stance più comoda per le tue anche e scendi appena sotto il parallelo.',
      },
    ],
    ex_hack_squat: [
      {
        mistake: 'Staccare glutei e bassa schiena dallo schienale in fondo alla discesa',
        fix: 'Fermati subito prima che il bacino si arrotoli in avanti e mantieni i lombi saldamente aderenti al cuscino.',
      },
      {
        mistake: 'Talloni che si sollevano dalla pedana',
        fix: 'Avanza leggermente i piedi sulla pedana o usa scarpe con tacco rialzato mantenendo tutta la pianta incollata.',
      },
      {
        mistake: 'Bloccare violentemente le ginocchia in iperestensione in cima',
        fix: 'Estendi con controllo lasciando una micro-flessione morbida per mantenere tensione continua sui quadricipiti.',
      },
    ],
    ex_leg_press_45: [
      {
        mistake: 'Staccare il sacro dal sedile quando le ginocchia si avvicinano al petto',
        fix: 'Afferra saldamente le maniglie laterali per ancorare il bacino e arresta la discesa prima che il sedere si sollevi.',
      },
      {
        mistake: 'Iperestendere e bloccare le ginocchia sotto carico pesante',
        fix: 'Fermati appena prima del blocco completo mantenendo controllo muscolare continuo in cima.',
      },
      {
        mistake: 'Poggiare le mani sulle ginocchia per aiutarsi nella spinta',
        fix: 'Tieni le mani sulle maniglie del sedile e riduci il carico se non riesci a risalire con le sole gambe.',
      },
    ],
    ex_bulgarian_split_squat: [
      {
        mistake: 'Piede posteriore troppo distante o appoggiato troppo in alto',
        fix: 'Usa un supporto all’altezza del ginocchio e regola la distanza così che il ginocchio anteriore segua comodamente la punta del piede.',
      },
      {
        mistake: 'Spingere con la gamba posteriore invece che con quella davanti',
        fix: 'Carica l’80–90% del peso sul piede anteriore e usa la panca dietro solo per l’equilibrio.',
      },
      {
        mistake: 'Ginocchio anteriore che collassa verso l’interno',
        fix: 'Mantieni l’anca livellata e guida il ginocchio in linea con le dita del piede per tutta la discesa e risalita.',
      },
    ],
    ex_leg_extension: [
      {
        mistake: 'Slanciare il rullo verso l’alto con un colpo d’anca e alzare il sedere',
        fix: 'Tieni saldamente le maniglie per ancorare i glutei al sedile ed estendi in modo fluido con 1 secondo di fermo in cima.',
      },
      {
        mistake: 'Perno della macchina non allineato con l’asse del ginocchio',
        fix: 'Regola lo schienale affinché l’articolazione del ginocchio coincida col perno e il rullo poggi subito sopra le caviglie.',
      },
      {
        mistake: 'Far cadere velocemente il peso in discesa',
        fix: 'Controlla l’eccentrica per 2–3 secondi fino alla massima flessione confortevole del ginocchio.',
      },
    ],
    ex_stacco_rumeno_bil: [
      {
        mistake: 'Trasformare l’esercizio in uno squat piegando troppo le ginocchia',
        fix: 'Mantieni una flessione fissa di 15–20° alle ginocchia e spingi le anche dritto indietro finché il bacino smette di arretrare.',
      },
      {
        mistake: 'Allontanare il bilanciere dalle gambe sovraccaricando la schiena',
        fix: 'Attiva i dorsali come se volessi "piegare" la sbarra e fai scivolare il bilanciere sempre a contatto con cosce e tibie.',
      },
      {
        mistake: 'Scendere fino a terra arrotondando la colonna lombare',
        fix: 'Fermati a metà tibia non appena senti il massimo allungamento dei femorali a schiena perfettamente neutra.',
      },
    ],
    ex_stacco_terra_conv: [
      {
        mistake: 'Strappare il bilanciere da terra con le braccia piegate',
        fix: 'Metti prima in tensione la sbarra ("pull the slack"), braccia tese come corde e dorsali attivi, poi spingi il pavimento con le gambe.',
      },
      {
        mistake: 'Anche che salgono troppo in fretta prima del petto (schienata)',
        fix: 'Spingi con i quadricipiti da terra facendo salire simultaneamente anche e spalle fino al ginocchio.',
      },
      {
        mistake: 'Iperestendere violentemente la schiena in chiusura',
        fix: 'Chiudi l’alzata contraendo i glutei in avanti fino a posizione eretta neutra senza piegarti indietro.',
      },
    ],
    ex_seated_leg_curl: [
      {
        mistake: 'Cuscino cosce lento che lascia sollevare il bacino in chiusura',
        fix: 'Blocca saldamente il pad sopra le ginocchia per fissare il femore e massimizzare la leva sui femorali.',
      },
      {
        mistake: 'Inarcare la schiena staccandola dallo schienale per chiudere il peso',
        fix: 'Resta ben appoggiato (o leggermente proteso in avanti a schiena dritta) concentrando la flessione solo sul ginocchio.',
      },
      {
        mistake: 'Estensione parziale che non allunga completamente i femorali',
        fix: 'Ritorna lentamente fino a quasi completa estensione delle gambe prima di iniziare la ripetizione successiva.',
      },
    ],
    ex_lying_leg_curl: [
      {
        mistake: 'Sollevare i fianchi dalla panca durante la chiusura',
        fix: 'Spingi attivamente il pube contro la panca contraendo glutei e addome per impedire compensi lombari.',
      },
      {
        mistake: 'Slanciare il rullo verso i glutei perdendo tensione a metà corsa',
        fix: 'Riduci il carico, fletti in modo uniforme con pausa di 1 secondo in cima e frena la discesa per 2–3 secondi.',
      },
      {
        mistake: 'Flettere plantarmente troppo i polpacci (punte tirate) causando crampi',
        fix: 'Mantieni le caviglie neutre o leggermente dorsiflesse per scaricare i gastrocnemi e isolare i femorali.',
      },
    ],
    ex_hip_thrust_bil: [
      {
        mistake: 'Iperestendere la zona lombare in cima invece di ruotare il bacino',
        fix: 'Tieni il mento leggermente chiuso verso lo sterno (costole basse) ed esegui una retroversione del bacino contraendo forte i glutei.',
      },
      {
        mistake: 'Piedi troppo lontani (lavorano i femorali) o troppo vicini (quadricipiti)',
        fix: 'Posiziona i piedi in modo che in cima all’alzata le tibie siano perfettamente verticali (90° al ginocchio).',
      },
      {
        mistake: 'Scivolare sulla panca spingendo indietro con la testa',
        fix: 'Appoggia la base inferiore delle scapole sul bordo stabile della panca e muovi tronco e bacino come un unico blocco.',
      },
    ],
    ex_standing_calf_raise: [
      {
        mistake: 'Rimbalzare velocemente in basso sfruttando il tendine d’Achille',
        fix: 'Fai 1–2 secondi di pausa reale al massimo allungamento in basso prima di spingere verso l’alto.',
      },
      {
        mistake: 'Piegare le ginocchia per aiutare la salita con i quadricipiti',
        fix: 'Mantieni le ginocchia distese (non bloccate con forza) per isolare il gastrocnemio.',
      },
      {
        mistake: 'Spingere verso l’esterno del piede perdendo stabilità',
        fix: 'Spingi uniformemente attraverso l’avampiede soprattutto tra primo e secondo metatarso.',
      },
    ],
    ex_seated_calf_raise: [
      {
        mistake: 'Rimbalzare a scatti rapidi con escursione ridottissima',
        fix: 'Scendi fino al massimo allungamento dei talloni, pausa di 1 secondo, poi sali fino alla massima contrazione in punta.',
      },
      {
        mistake: 'Appoggiare il peso sul centro coscia anziché vicino al ginocchio',
        fix: 'Posiziona il cuscino subito sopra le ginocchia per applicare il carico direttamente sulla tibia.',
      },
      {
        mistake: 'Talloni che scivolano via dal gradino per appoggio troppo corto',
        fix: 'Poggia solidamente tutto l’avampiede sul bordo dello step lasciando libero il tallone di scendere a fondo.',
      },
    ],
    ex_curl_inclinata_man: [
      {
        mistake: 'Portare avanti i gomiti durante la salita perdendo l’allungamento del capo lungo',
        fix: 'Mantieni i gomiti ancorati dietro la linea del tronco per tutta la serie, flettendo solo l’avambraccio.',
      },
      {
        mistake: 'Staccare spalle e testa dallo schienale per darsi slancio',
        fix: 'Tieni testa e scapole appoggiate alla panca (45–55°) e usa un carico controllabile.',
      },
      {
        mistake: 'Fermarsi prima della distensione completa in basso',
        fix: 'Estendi completamente il gomito in basso contraendo brevemente il tricipite prima di ripartire.',
      },
    ],
    ex_curl_bayesian_cavo: [
      {
        mistake: 'Gomito che avanza davanti al fianco durante la salita',
        fix: 'Fissa l’omero esteso dietro il busto per tutta la ripetizione così da massimizzare la tensione in allungamento.',
      },
      {
        mistake: 'Ruotare il tronco verso il cavo per sollevare carichi eccessivi',
        fix: 'Stabilizza le spalle in linea con un passo sfalsato e lascia lavorare esclusivamente il bicipite.',
      },
      {
        mistake: 'Stare troppo vicino alla puleggia riducendo la tensione iniziale',
        fix: 'Avanza di un passo finché il braccio teso è già ben tirato dietro il fianco prima di iniziare il curl.',
      },
    ],
    ex_curl_panca_scott: [
      {
        mistake: 'Alzare i gomiti dal cuscino o inclinarsi indietro per vincere il punto morto',
        fix: 'Tieni ascelle e tricipiti saldamente appoggiati al pad per tutta l’esecuzione.',
      },
      {
        mistake: 'Lasciar cadere di colpo il bilanciere in fondo rischiando il tendine distale',
        fix: 'Controlla sempre l’ultimo tratto di discesa in 2–3 secondi senza mai "mollare" la tensione in basso.',
      },
      {
        mistake: 'Salire troppo in verticale perdendo tensione meccanica in cima',
        fix: 'Fermati poco prima che gli avambracci diventino perfettamente verticali mantenendo carico continuo.',
      },
    ],
    ex_hammer_curl_man: [
      {
        mistake: 'Oscillare la schiena e usare slancio d’anca per sollevare i manubri',
        fix: 'Blocca addome e glutei, tieni i gomiti fermi ai fianchi e solleva solo tramite flessione del gomito.',
      },
      {
        mistake: 'Supinare il polso trasformandolo in un curl classico',
        fix: 'Mantieni la presa neutra (pollici verso l’alto) per tutta l’alzata per colpire brachiale e brachioradiale.',
      },
      {
        mistake: 'Piegare i polsi verso l’interno in cima',
        fix: 'Mantieni i polsi rigidi e allineati con l’avambraccio durante salita e discesa.',
      },
    ],
    ex_french_press_cavo_overhead: [
      {
        mistake: 'Aprire molto i gomiti ai lati o muovere le spalle avanti e indietro',
        fix: 'Tieni i gomiti relativamente vicini e fissi nello spazio, estendendo solo gli avambracci.',
      },
      {
        mistake: 'Iperestendere la schiena perdendo il controllo del core',
        fix: 'Inclina leggermente il busto in avanti con passo sfalsato e addome contratto per stabilizzare il carico.',
      },
      {
        mistake: 'Non piegare abbastanza i gomiti in partenza rinunciando allo stretch',
        fix: 'Lascia che le mani scendano bene dietro la testa fino alla piena flessione del gomito prima di estendere.',
      },
    ],
    ex_pushdown_cavo_barra: [
      {
        mistake: 'Usare il peso del corpo schiacciando la barra dall’alto con spalle in avanti',
        fix: 'Tieni il petto aperto, fissa i gomiti vicino ai fianchi e spingi solo tramite estensione dell’avambraccio.',
      },
      {
        mistake: 'Far salire i gomiti durante la fase di ritorno',
        fix: 'Lascia salire gli avambracci poco oltre i 90° mantenendo gli omeri immobili accanto al busto.',
      },
      {
        mistake: 'Piegare i polsi indietro o in avanti sotto carico',
        fix: 'Mantieni i polsi neutri e rigidi spingendo in basso con la base del palmo fino al blocco controllato.',
      },
    ],
    ex_skullcrusher_ez: [
      {
        mistake: 'Tenere le braccia perfettamente verticali (90°) azzerando la tensione in cima',
        fix: 'Inclina gli omeri di ~15° verso la testa e mantienili fissi lì per tensione costante sul capo lungo.',
      },
      {
        mistake: 'Allargare eccessivamente i gomiti verso l’esterno in discesa',
        fix: 'Tieni i gomiti puntati verso l’alto e leggermente chiusi per proteggere l’articolazione e caricare il tricipite.',
      },
      {
        mistake: 'Abbassare il bilanciere verso il mento muovendo le spalle come un pullover',
        fix: 'Fai perno solo sul gomito portando il bilanciere dietro la linea della fronte, poi estendi fino a sopra la testa.',
      },
    ],
    ex_cable_crunch: [
      {
        mistake: 'Sedersi indietro sui talloni flettendo solo le anche a schiena dritta',
        fix: 'Blocca il bacino fermo sopra le ginocchia e arrotonda attivamente la colonna avvicinando lo sterno al pube.',
      },
      {
        mistake: 'Tirare la corda verso il basso con braccia e spalle',
        fix: 'Incolla le mani vicino alle tempie/collo e lascia che sia solo la flessione spinale a muovere il peso.',
      },
      {
        mistake: 'Non espirare durante la contrazione riducendo l’attivazione addominale',
        fix: 'Espira a fondo mentre chiudi il crunch e mantieni 1 secondo di contrazione piena in basso.',
      },
    ],
    ex_hanging_leg_raise: [
      {
        mistake: 'Fermare le gambe a 90° con busto dritto e senza retroversione del bacino (lavora quasi solo l’ileopsoas)',
        fix: 'Superati i 90° continua a far salire le gambe portando il bacino in retroversione e arricciando il tratto lombare verso lo sterno per attivare davvero il retto addominale.',
      },
      {
        mistake: 'Dondolare avanti e indietro usando l’inerzia',
        fix: 'Attiva le spalle in presa salda, ferma ogni oscillazione in basso e inizia ogni rep da corpo immobile.',
      },
      {
        mistake: 'Far cadere velocemente le gambe in discesa perdendo tensione',
        fix: 'Controlla la discesa per 2–3 secondi srotolando lentamente il bacino senza inarcare bruscamente i lombi.',
      },
    ],
  },

  en: {
    ex_panca_piana_bil: [
      {
        mistake: 'Flaring elbows out to 90° from the torso',
        fix: 'Tuck elbows to ~45–60° to protect the rotator cuff and align force with the pectoral fibers.',
      },
      {
        mistake: 'Bouncing the barbell off the chest and losing tightness',
        fix: 'Control a 2–3 second descent and pause briefly on the chest with scapulae retracted and depressed.',
      },
      {
        mistake: 'Lifting glutes off the bench during the press',
        fix: 'Drive feet horizontally toward your head (leg drive) while keeping glutes firmly glued to the pad.',
      },
    ],
    ex_spinte_inclinata_man: [
      {
        mistake: 'Setting the bench too upright (>45°), shifting load to front delts',
        fix: 'Set the backrest to 30° to target the clavicular upper pec while minimizing anterior deltoid takeover.',
      },
      {
        mistake: 'Wrists bending back or elbows drifting behind the dumbbells',
        fix: 'Keep forearms vertical to the floor and wrists neutral stacked directly over your elbows.',
      },
      {
        mistake: 'Clanking dumbbells together at the top and losing tension',
        fix: 'Stop just short of touching at lockout while squeezing biceps inward across the upper chest.',
      },
    ],
    ex_croci_cavi_bassi: [
      {
        mistake: 'Bending and extending elbows, turning the fly into a press',
        fix: 'Lock a slight ~15–20° bend in the elbows throughout the entire arc so only the shoulder joint moves.',
      },
      {
        mistake: 'Rolling shoulders forward and collapsing the chest at peak contraction',
        fix: 'Keep the sternum proud and scapulae stable; drive biceps together without rounding shoulders forward.',
      },
      {
        mistake: 'Lunging the torso forward with momentum',
        fix: 'Adopt a staggered stance, brace your core, and lower the weight to isolate horizontal adduction.',
      },
    ],
    ex_chest_press_convergente: [
      {
        mistake: 'Seat height misaligned so handles sit up at shoulder level',
        fix: 'Adjust the seat so handles align with mid-lower chest and forearms stay horizontal.',
      },
      {
        mistake: 'Protracting shoulders off the backrest at lockout',
        fix: 'Keep shoulder blades pinned firmly into the pad for every rep so the pecs carry the load.',
      },
      {
        mistake: 'Rushing the eccentric and slamming the weight stack',
        fix: 'Control the return for 2–3 seconds into a deep active stretch before pressing back out.',
      },
    ],
    ex_dip_parallele: [
      {
        mistake: 'Shrugging shoulders up toward ears at the bottom',
        fix: 'Actively depress your scapulae into the bars and only descend within controlled shoulder mobility.',
      },
      {
        mistake: 'Staying completely vertical when aiming for chest hypertrophy',
        fix: 'Lean the torso forward ~20–25° and allow a slight elbow flare to emphasize the lower pecs.',
      },
      {
        mistake: 'Swinging the legs for momentum out of the bottom',
        fix: 'Cross ankles with braced core and glutes, pressing smoothly without hip kick.',
      },
    ],
    ex_trazioni_prone: [
      {
        mistake: 'Cutting reps short without full dead-hang extension',
        fix: 'Lower to straight arms under control, then initiate each rep by depressing scapulae before bending elbows.',
      },
      {
        mistake: 'Kipping or swinging knees upward for momentum',
        fix: 'Hold a tight hollow-body posture (glutes and abs engaged) and drive elbows straight toward your ribs.',
      },
      {
        mistake: 'Craning the chin over the bar while rounding shoulders forward',
        fix: 'Aim to bring the sternum toward the bar while keeping the chest tall and shoulders down.',
      },
    ],
    ex_lat_machine_neutra: [
      {
        mistake: 'Leaning way back into a horizontal row using body momentum',
        fix: 'Lock thighs snugly under the pad and hold a fixed slight ~10–15° torso lean.',
      },
      {
        mistake: 'Pulling with biceps and letting elbows flare behind the torso',
        fix: 'Drive elbows straight down close to the ribcage until hands reach upper sternum level.',
      },
      {
        mistake: 'Skipping the full overhead stretch between reps',
        fix: 'Let arms and scapulae elevate smoothly on the return to fully lengthen the lats before pulling again.',
      },
    ],
    ex_rematore_bilanciere: [
      {
        mistake: 'Rounding the lower back under heavy load',
        fix: 'Lock a neutral spine in a strong hip hinge with 360° bracing; lower the weight if lumbar flexion occurs.',
      },
      {
        mistake: 'Standing up on every rep with lower-back momentum',
        fix: 'Keep torso angle fixed (~45°) throughout the set and row smoothly toward the navel.',
      },
      {
        mistake: 'Pulling high toward the chest with flared elbows',
        fix: 'Keep elbows tucked ~30–45° and pull toward the lower abdomen to load lats and mid-back.',
      },
    ],
    ex_rematore_chest_supported: [
      {
        mistake: 'Lifting the chest off the pad to heave the weight back',
        fix: 'Glue your sternum to the pad on every rep to keep tension strictly on the upper back.',
      },
      {
        mistake: 'Shrugging shoulders toward ears and overusing upper traps',
        fix: 'Keep shoulders depressed and pull elbows back along the ribs while squeezing scapulae together.',
      },
      {
        mistake: 'Cutting the stretched phase short in front',
        fix: 'Allow scapulae to protract fully under control at the bottom before initiating the next row.',
      },
    ],
    ex_pulley_basso_singolo: [
      {
        mistake: 'Twisting the torso excessively to yank heavy weight',
        fix: 'Keep hips and shoulders square forward by bracing your core against rotation.',
      },
      {
        mistake: 'Rowing too high toward the shoulder with a flared elbow',
        fix: 'Drive the elbow close to your side back toward the hip crest to line up with the lat fibers.',
      },
      {
        mistake: 'Collapsing the lumbar spine forward on the eccentric',
        fix: 'Reach the arm forward to protract the scapula while keeping the lower back neutral and braced.',
      },
    ],
    ex_pullover_cavo_corda: [
      {
        mistake: 'Bending and extending the elbows so triceps take over',
        fix: 'Freeze a slight ~15–20° bend in the elbows and move purely through shoulder extension.',
      },
      {
        mistake: 'Arching the lower back or bobbing the torso down',
        fix: 'Hold a fixed 30–40° forward hinge with tight abs and sweep the rope down to your thighs.',
      },
      {
        mistake: 'Standing too close to the pulley, losing overhead stretch',
        fix: 'Step back 1–2 paces so the cable pulls your arms well overhead at the start of each rep.',
      },
    ],
    ex_military_press_bil: [
      {
        mistake: 'Hyperextending the lower back by leaning far backward',
        fix: 'Squeeze glutes and brace abs hard (ribs stacked over pelvis) before pressing every rep.',
      },
      {
        mistake: 'Pressing the bar forward in an arc around the face',
        fix: 'Tuck your chin back at the start and push your head slightly through once the bar clears your forehead.',
      },
      {
        mistake: 'Elbows drifting behind the bar with bent wrists',
        fix: 'Keep elbows slightly in front of the bar with vertical forearms and a stacked neutral grip.',
      },
    ],
    ex_lento_manubri_seduto: [
      {
        mistake: 'Arching the lower back off the pad during tough reps',
        fix: 'Set the bench to ~80°, plant feet firmly, and keep ribs and lower back anchored to the pad.',
      },
      {
        mistake: 'Flaring elbows straight out to the sides (90° frontal plane)',
        fix: 'Angle elbows ~25–30° forward in the scapular plane for smoother, shoulder-friendly pressing.',
      },
      {
        mistake: 'Stopping halfway down above ear level',
        fix: 'Lower dumbbells under control to ear/shoulder level while keeping forearms vertical.',
      },
    ],
    ex_alzate_laterali_cavo: [
      {
        mistake: 'Shrugging the shoulder up so upper traps dominate',
        fix: 'Keep the shoulder depressed and push your hand outward toward the wall rather than straight up.',
      },
      {
        mistake: 'Pulley set on the floor or swinging the torso sideways',
        fix: 'Set the pulley at wrist/thigh height and brace with your free hand on the upright.',
      },
      {
        mistake: 'Raising straight out in a pure 90° lateral plane',
        fix: 'Sweep the arm 20–30° forward in the scapular plane up to shoulder height.',
      },
    ],
    ex_alzate_laterali_man: [
      {
        mistake: 'Swinging the torso forward and back to heave heavy dumbbells',
        fix: 'Drop the weight, lock your torso still, and lift smoothly with a 2–3 second controlled descent.',
      },
      {
        mistake: 'Internally rotating thumbs downward ("pouring the pitcher")',
        fix: 'Keep wrists neutral or slightly externally rotated with elbows leading slightly above hands.',
      },
      {
        mistake: 'Raising way past shoulder height into upper-trap dominance',
        fix: 'Stop around shoulder height (~90° abduction) where side-delt leverage peaks.',
      },
    ],
    ex_face_pull_cavo: [
      {
        mistake: 'Elbows finishing higher than wrists (internal rotation)',
        fix: 'Externally rotate shoulders so fists finish beside or behind your ears, level with or above elbows.',
      },
      {
        mistake: 'Overloading the stack and leaning back with the lower back',
        fix: 'Use a moderate weight, take a staggered stance, and pause for 1 full second at peak contraction.',
      },
      {
        mistake: 'Pulling the rope down toward the chest or neck',
        fix: 'Set the pulley at eye level and split the rope apart toward your temples.',
      },
    ],
    ex_reverse_pec_deck: [
      {
        mistake: 'Pinching shoulder blades hard together so rhomboids take over',
        fix: 'Keep scapulae relatively neutral and depressed, sweeping hands wide in a long arc for rear delts.',
      },
      {
        mistake: 'Elevating shoulders toward ears during the sweep',
        fix: 'Adjust seat height so arms sit just below shoulder line and keep your neck relaxed.',
      },
      {
        mistake: 'Peeling the chest off the pad to create momentum',
        fix: 'Keep your sternum pressed into the support and control the return slowly.',
      },
    ],
    ex_back_squat_bil: [
      {
        mistake: 'Knees caving inward (valgus) out of the bottom',
        fix: 'Actively push knees out in line with your 2nd/3rd toes while engaging glutes on the ascent.',
      },
      {
        mistake: 'Heels lifting or weight shifting onto the toes',
        fix: 'Maintain a balanced tripod foot (heel, big toe, pinky toe); use heel-elevated shoes if ankles are tight.',
      },
      {
        mistake: 'Shallow depth or pronounced lumbar rounding (butt wink)',
        fix: 'Brace 360° into your core, pick a comfortable stance width, and descend cleanly just below parallel.',
      },
    ],
    ex_hack_squat: [
      {
        mistake: 'Glutes and lower back peeling off the backrest at the bottom',
        fix: 'Stop right before pelvic tuck begins and keep your lower back pressed firmly into the pad.',
      },
      {
        mistake: 'Heels lifting off the footplate',
        fix: 'Place feet slightly higher on the plate or wear lifting shoes so the entire foot stays planted.',
      },
      {
        mistake: 'Snapping knees into hard hyperextension at the top',
        fix: 'Control the lockout stopping with a soft micro-bend to keep constant tension on the quads.',
      },
    ],
    ex_leg_press_45: [
      {
        mistake: 'Lower back and tailbone curling off the seat at depth',
        fix: 'Pull yourself down using the side handles and stop the sled right before your hips lift.',
      },
      {
        mistake: 'Violently locking knees out under heavy load',
        fix: 'Stop just short of full mechanical lockout to protect the joint and sustain quad tension.',
      },
      {
        mistake: 'Pushing hands against knees to assist the lift',
        fix: 'Keep hands firmly on the seat handles and reduce weight if you need upper-body help.',
      },
    ],
    ex_bulgarian_split_squat: [
      {
        mistake: 'Rear foot placed too far back or on an overly tall bench',
        fix: 'Use a knee-height support and adjust stance so the front knee tracks naturally over the toes.',
      },
      {
        mistake: 'Pushing heavily off the back leg instead of the front',
        fix: 'Load 80–90% of your weight onto the front foot and treat the rear bench strictly as balance.',
      },
      {
        mistake: 'Front knee collapsing inward under fatigue',
        fix: 'Keep hips level and track the front knee straight over the middle toes throughout every rep.',
      },
    ],
    ex_leg_extension: [
      {
        mistake: 'Kicking the pad up with momentum and lifting hips off the seat',
        fix: 'Grip the handles tightly to anchor your hips and extend smoothly with a 1-second squeeze at top.',
      },
      {
        mistake: 'Machine pivot misaligned with the knee joint',
        fix: 'Adjust the backrest so your knee aligns with the axis cam and the pad sits just above your ankles.',
      },
      {
        mistake: 'Letting the weight drop rapidly on the lowering phase',
        fix: 'Control the eccentric for 2–3 seconds into deep, comfortable knee flexion.',
      },
    ],
    ex_stacco_rumeno_bil: [
      {
        mistake: 'Bending knees too much and turning the RDL into a squat',
        fix: 'Lock a soft 15–20° knee bend and push hips straight back until the pelvis stops moving rearward.',
      },
      {
        mistake: 'Letting the barbell drift away from the legs',
        fix: 'Engage your lats ("bend the bar") to keep the barbell skimming your thighs and shins throughout.',
      },
      {
        mistake: 'Reaching to the floor by rounding the lower back',
        fix: 'Reverse the rep around mid-shin as soon as hamstrings hit full stretch with a neutral spine.',
      },
    ],
    ex_stacco_terra_conv: [
      {
        mistake: 'Jerking the bar off the floor with slack in the arms',
        fix: 'Pull the slack out first with straight arms and tight lats, then push the floor away smoothly.',
      },
      {
        mistake: 'Hips shooting up faster than the chest (stripper deadlift)',
        fix: 'Drive with the quads off the floor so hips and shoulders rise at the same rate until knee level.',
      },
      {
        mistake: 'Leaning way back and hyperextending the spine at lockout',
        fix: 'Finish tall by squeezing glutes forward into neutral posture without arching backward.',
      },
    ],
    ex_seated_leg_curl: [
      {
        mistake: 'Loose thigh pad allowing hips to lift during flexion',
        fix: 'Clamp the lap pad down tightly above the knees to anchor the femurs and maximize hamstring torque.',
      },
      {
        mistake: 'Arching off the backrest to heave the stack',
        fix: 'Stay anchored (or lean slightly forward with a flat back) so all motion happens at the knees.',
      },
      {
        mistake: 'Shortening the top eccentric and skipping full stretch',
        fix: 'Control the return almost to straight knees before driving your heels back under.',
      },
    ],
    ex_lying_leg_curl: [
      {
        mistake: 'Hips lifting off the bench during knee flexion',
        fix: 'Press your pelvis firmly into the pad by bracing glutes and abs to prevent lumbar compensation.',
      },
      {
        mistake: 'Swinging the pad upward and losing tension mid-range',
        fix: 'Use a controlled load, pause 1 second at peak contraction, and lower over 2–3 seconds.',
      },
      {
        mistake: 'Pointing toes hard and cramping the calves',
        fix: 'Keep ankles neutral or gently dorsiflexed to reduce calf takeover and isolate the hamstrings.',
      },
    ],
    ex_hip_thrust_bil: [
      {
        mistake: 'Hyperextending the lower back at lockout instead of tucking the pelvis',
        fix: 'Keep chin slightly tucked and ribs down, finishing with a posterior pelvic tilt and hard glute squeeze.',
      },
      {
        mistake: 'Feet too far out (hamstring-heavy) or too close (quad-heavy)',
        fix: 'Position feet so shins are vertical (90° knee angle) at the top of the lift.',
      },
      {
        mistake: 'Sliding backward on the bench by pushing through the head',
        fix: 'Anchor the lower border of your shoulder blades on the bench edge and hinge your torso as one unit.',
      },
    ],
    ex_standing_calf_raise: [
      {
        mistake: 'Bouncing rapidly at the bottom using Achilles tendon elasticity',
        fix: 'Pause 1–2 full seconds in the deepest stretch before pressing up onto the balls of your feet.',
      },
      {
        mistake: 'Bending the knees to help lift the weight with quads',
        fix: 'Keep knees straight (without forceful locking) throughout the set to isolate the gastrocnemius.',
      },
      {
        mistake: 'Rolling weight onto the outer edges of the feet',
        fix: 'Press evenly through the forefoot, especially through the first and second metatarsals.',
      },
    ],
    ex_seated_calf_raise: [
      {
        mistake: 'Fast, choppy partial bounces with minimal range of motion',
        fix: 'Drop heels into a deep stretch, pause 1 second, then drive all the way to peak plantarflexion.',
      },
      {
        mistake: 'Pad resting mid-thigh instead of directly above the knee',
        fix: 'Position the knee pad just above the kneecaps so load travels straight down the shins.',
      },
      {
        mistake: 'Feet perched too far back so heels slip off the block',
        fix: 'Plant the full balls of your feet solidly on the step so heels can sink freely.',
      },
    ],
    ex_curl_inclinata_man: [
      {
        mistake: 'Swinging elbows forward on the way up, losing long-head stretch',
        fix: 'Keep upper arms pinned behind the torso line throughout every rep, moving only the forearms.',
      },
      {
        mistake: 'Lifting head and shoulders off the bench for momentum',
        fix: 'Keep head and shoulder blades glued to the 45–55° backrest and choose a strict load.',
      },
      {
        mistake: 'Stopping short of full elbow extension at the bottom',
        fix: 'Extend elbows fully at the bottom with a brief tricep squeeze before starting the next curl.',
      },
    ],
    ex_curl_bayesian_cavo: [
      {
        mistake: 'Letting the elbow drift forward ahead of the torso',
        fix: 'Keep the humerus anchored behind your side throughout the rep to load the stretched bicep.',
      },
      {
        mistake: 'Twisting shoulders toward the cable to hoist extra weight',
        fix: 'Square your hips and shoulders in a staggered stance so only elbow flexion moves the stack.',
      },
      {
        mistake: 'Standing too close to the pulley, losing bottom tension',
        fix: 'Step forward enough that the cable pulls your straight arm behind your hip at the start.',
      },
    ],
    ex_curl_panca_scott: [
      {
        mistake: 'Lifting elbows off the pad or leaning backward past the sticking point',
        fix: 'Keep armpits and upper arms firmly planted against the preacher pad for the entire set.',
      },
      {
        mistake: 'Dropping the bar rapidly into the bottom, straining the distal tendon',
        fix: 'Always control the final eccentric portion over 2–3 seconds without relaxing at the bottom.',
      },
      {
        mistake: 'Curling too far upright where gravity tension drops to zero',
        fix: 'Stop just before forearms reach vertical so continuous load stays on the biceps.',
      },
    ],
    ex_hammer_curl_man: [
      {
        mistake: 'Swinging the back and using hip drive to lift heavy dumbbells',
        fix: 'Brace abs and glutes, lock elbows at your sides, and curl strictly with the arms.',
      },
      {
        mistake: 'Supinating the wrists into a standard bicep curl',
        fix: 'Keep thumbs pointing up (neutral grip) from bottom to top to target the brachialis and brachioradialis.',
      },
      {
        mistake: 'Flexing wrists inward at the top of the rep',
        fix: 'Maintain rigid, straight wrists aligned with the forearms throughout both phases.',
      },
    ],
    ex_french_press_cavo_overhead: [
      {
        mistake: 'Flaring elbows wide or rocking shoulders forward and back',
        fix: 'Keep elbows relatively tucked and fixed in space so only the forearms hinge.',
      },
      {
        mistake: 'Arching the lower back and losing core stability',
        fix: 'Adopt a staggered stance with a slight forward lean and tight abs to brace against the cable.',
      },
      {
        mistake: 'Cutting elbow flexion short behind the head',
        fix: 'Allow hands to travel deeply behind the head for a full long-head tricep stretch before extending.',
      },
    ],
    ex_pushdown_cavo_barra: [
      {
        mistake: 'Leaning over the bar and pushing down with shoulders and bodyweight',
        fix: 'Keep your chest tall, pin elbows beside your ribs, and press solely through elbow extension.',
      },
      {
        mistake: 'Letting elbows float upward during the eccentric return',
        fix: 'Allow forearms to rise just past 90° while upper arms stay motionless at your sides.',
      },
      {
        mistake: 'Bending wrists back or forward under heavy weight',
        fix: 'Keep wrists straight and rigid, pressing down through the heel of the palm to controlled lockout.',
      },
    ],
    ex_skullcrusher_ez: [
      {
        mistake: 'Holding arms strictly vertical (90°), losing tension at lockout',
        fix: 'Angle upper arms ~15° back toward your head and keep them fixed there for continuous long-head load.',
      },
      {
        mistake: 'Flaring elbows wide outward during the descent',
        fix: 'Point elbows toward the ceiling slightly tucked to protect the joint and isolate the triceps.',
      },
      {
        mistake: 'Dropping the bar toward the chin like a shoulder pullover',
        fix: 'Hinge strictly at the elbows, lowering behind the hairline before extending smoothly overhead.',
      },
    ],
    ex_cable_crunch: [
      {
        mistake: 'Sitting back onto the heels and hinging at the hips with a flat back',
        fix: 'Keep hips locked still over your knees and actively round the spine bringing ribs toward pelvis.',
      },
      {
        mistake: 'Pulling the rope downward with arms and shoulders',
        fix: 'Pin hands beside your temples/neck so spinal flexion alone moves the weight stack.',
      },
      {
        mistake: 'Holding your breath instead of exhaling into peak contraction',
        fix: 'Exhale forcefully as you curl down and hold a tight 1-second squeeze at the bottom.',
      },
    ],
    ex_hanging_leg_raise: [
      {
        mistake: 'Stopping legs at 90° with a rigid torso and no posterior pelvic tilt (works almost only the iliopsoas)',
        fix: 'Past 90°, keep lifting the legs while posteriorly tilting the pelvis and curling the lower torso toward the ribs to truly shorten the rectus abdominis.',
      },
      {
        mistake: 'Swinging back and forth using momentum',
        fix: 'Engage shoulders in an active hang, pause briefly at the bottom to kill swing, then lift smoothly.',
      },
      {
        mistake: 'Dropping the legs rapidly and arching the lower back',
        fix: 'Lower over 2–3 seconds uncurling the pelvis with control and constant core tension.',
      },
    ],
  },

  es: {
    ex_panca_piana_bil: [
      {
        mistake: 'Abrir los codos a 90° respecto al torso',
        fix: 'Coloca los codos a 45–60° hacia el tronco para proteger el hombro y alinear las fibras del pectoral.',
      },
      {
        mistake: 'Rebotar la barra en el pecho perdiendo la compactación',
        fix: 'Controla el descenso en 2–3 segundos y haz una breve pausa en el pecho con escápulas retraídas y deprimidas.',
      },
      {
        mistake: 'Despegar los glúteos del banco al empujar',
        fix: 'Empuja horizontalmente con los pies hacia la cabeza (leg drive) manteniendo siempre los glúteos apoyados.',
      },
    ],
    ex_spinte_inclinata_man: [
      {
        mistake: 'Banco demasiado vertical (>45°), cargando sobre todo los deltoides',
        fix: 'Ajusta el respaldo a 30° para enfocar el haz clavicular del pecho sin sobrecargar el hombro anterior.',
      },
      {
        mistake: 'Muñecas dobladas atrás o codos desalineados bajo las mancuernas',
        fix: 'Mantén los antebrazos siempre verticales al suelo y las muñecas neutras sobre los codos.',
      },
      {
        mistake: 'Chocar las mancuernas arriba perdiendo la tensión',
        fix: 'Detente justo antes de tocar arriba apretando los bíceps hacia el centro del pecho.',
      },
    ],
    ex_croci_cavi_bassi: [
      {
        mistake: 'Flexionar y extender los codos convirtiendo las aperturas en un press',
        fix: 'Mantén una ligera flexión fija de ~15–20° en los codos durante todo el arco, moviendo solo los hombros.',
      },
      {
        mistake: 'Adelantar los hombros y hundir el pecho al cerrar',
        fix: 'Mantén el esternón alto y las escápulas estables; junta los bíceps sin rotar los hombros hacia delante.',
      },
      {
        mistake: 'Lanzar el torso hacia delante usando inercia',
        fix: 'Usa una postura escalonada firme, activa el core y reduce el peso para aislar la aducción horizontal.',
      },
    ],
    ex_chest_press_convergente: [
      {
        mistake: 'Asiento mal regulado con agarres a la altura de los hombros',
        fix: 'Ajusta el asiento para que los agarres queden a la altura del pecho medio-bajo con antebrazos horizontales.',
      },
      {
        mistake: 'Despegar los hombros del respaldo al final del empuje',
        fix: 'Mantén las escápulas pegadas al respaldo toda la serie para que trabaje el pectoral.',
      },
      {
        mistake: 'Excéntrica rápida dejando golpear las placas',
        fix: 'Frena el retorno en 2–3 segundos hasta un estiramiento activo antes de volver a empujar.',
      },
    ],
    ex_dip_parallele: [
      {
        mistake: 'Encoger los hombros hacia las orejas en el punto más bajo',
        fix: 'Deprime activamente las escápulas contra las barras y baja solo hasta tu movilidad controlada.',
      },
      {
        mistake: 'Mantener el torso totalmente vertical cuando buscas pectoral',
        fix: 'Inclina el tronco ~20–25° hacia delante y abre ligeramente los codos para enfatizar el pecho.',
      },
      {
        mistake: 'Balancear las piernas para impulsarte al subir',
        fix: 'Cruza los tobillos con abdomen y glúteos tensos y sube de forma fluida sin golpes de cadera.',
      },
    ],
    ex_trazioni_prone: [
      {
        mistake: 'Medias repeticiones sin extender completamente los brazos abajo',
        fix: 'Baja hasta brazos estirados bajo control e inicia cada rep deprimiendo escápulas antes de doblar codos.',
      },
      {
        mistake: 'Balanceo (kipping) o impulso con las rodillas',
        fix: 'Mantén el cuerpo tenso en hollow body y lleva los codos hacia las costillas con control.',
      },
      {
        mistake: 'Estirar el cuello sobre la barra redondeando los hombros',
        fix: 'Apunta a llevar el esternón hacia la barra con el pecho abierto y hombros bajos.',
      },
    ],
    ex_lat_machine_neutra: [
      {
        mistake: 'Inclinarse demasiado atrás convirtiéndolo en un remo con inercia',
        fix: 'Fija bien los muslos bajo el rodillo y mantén una leve inclinación constante (~10–15°).',
      },
      {
        mistake: 'Tirar con bíceps llevando los codos por detrás del torso',
        fix: 'Dirige los codos rectos hacia abajo pegados a los costados hasta el esternón alto.',
      },
      {
        mistake: 'Acortar la subida sin estirar bien el dorsal',
        fix: 'Deja subir brazos y escápulas con control hasta extensión completa antes de la siguiente tracción.',
      },
    ],
    ex_rematore_bilanciere: [
      {
        mistake: 'Redondear la zona lumbar bajo carga',
        fix: 'Mantén bisagra de cadera con columna neutra y bracing abdominal; reduce el peso si la espalda se curva.',
      },
      {
        mistake: 'Levantar el torso en cada repetición con tirón lumbar',
        fix: 'Mantén fijo el ángulo del tronco (~45°) durante toda la serie remando hacia el ombligo.',
      },
      {
        mistake: 'Tirar alto hacia el pecho con codos muy abiertos',
        fix: 'Mantén los codos cerca del tronco y lleva la barra hacia el abdomen bajo para cargar dorsales.',
      },
    ],
    ex_rematore_chest_supported: [
      {
        mistake: 'Despegar el pecho del soporte para dar impulso',
        fix: 'Mantén el esternón pegado al cojín toda la serie para aislar el tirón escapular.',
      },
      {
        mistake: 'Subir los hombros hacia las orejas cargando el trapecio superior',
        fix: 'Deprime los hombros y lleva los codos atrás pegados al tronco juntando las escápulas.',
      },
      {
        mistake: 'No permitir que las escápulas se abran adelante',
        fix: 'Controla el estiramiento dejando que las escápulas protraigan completamente antes de remar.',
      },
    ],
    ex_pulley_basso_singolo: [
      {
        mistake: 'Rotar excesivamente el tronco para mover más peso',
        fix: 'Mantén caderas y hombros cuadrados al frente estabilizando el core contra la torsión.',
      },
      {
        mistake: 'Tirar demasiado alto hacia el hombro con codo abierto',
        fix: 'Conduce el codo pegado al costado hacia la cresta ilíaca para seguir la línea del dorsal.',
      },
      {
        mistake: 'Colapsar la zona lumbar hacia delante en la bajada',
        fix: 'Alarga el brazo y la escápula hacia delante manteniendo la espalda baja neutra y firme.',
      },
    ],
    ex_pullover_cavo_corda: [
      {
        mistake: 'Doblar y extender los codos haciendo trabajar el tríceps',
        fix: 'Fija un ligero ángulo en los codos (~15–20°) y mueve exclusivamente la articulación del hombro.',
      },
      {
        mistake: 'Arquear la zona lumbar o balancear el tronco abajo',
        fix: 'Sujeta una inclinación fija de 30–40° con abdomen tenso y lleva la cuerda hasta los muslos.',
      },
      {
        mistake: 'Colocarse muy cerca de la polea perdiendo estiramiento inicial',
        fix: 'Da 1–2 pasos atrás hasta que el cable tire de tus brazos por encima de la cabeza al inicio.',
      },
    ],
    ex_military_press_bil: [
      {
        mistake: 'Hiperextender la zona lumbar echando los hombros atrás',
        fix: 'Aprieta fuerte glúteos y abdomen (costillas abajo) antes de empujar cada repetición.',
      },
      {
        mistake: 'Empujar la barra hacia delante rodeando la cara',
        fix: 'Retrae ligeramente la barbilla al inicio y mete la cabeza en cuanto la barra pase la frente.',
      },
      {
        mistake: 'Codos detrás de la barra y muñecas vencidas',
        fix: 'Coloca los codos ligeramente delante de la barra con antebrazos verticales y agarre neutro.',
      },
    ],
    ex_lento_manubri_seduto: [
      {
        mistake: 'Despegar la zona lumbar del respaldo arqueando la espalda',
        fix: 'Ajusta el respaldo a ~80°, planta los pies y mantén costillas y lumbares firmes en el apoyo.',
      },
      {
        mistake: 'Abrir completamente los codos a 90° en línea con los hombros',
        fix: 'Adelanta los codos ~25–30° al plano escapular para empujar sin pinzamiento de hombro.',
      },
      {
        mistake: 'Bajar a medias quedándose por encima de las orejas',
        fix: 'Desciende con control hasta la altura de orejas/hombros manteniendo antebrazos verticales.',
      },
    ],
    ex_alzate_laterali_cavo: [
      {
        mistake: 'Encoger el hombro hacia la oreja activando el trapecio',
        fix: 'Mantén el hombro bajo y empuja la mano lejos hacia la pared lateral, no solo hacia arriba.',
      },
      {
        mistake: 'Polea a ras de suelo o balanceo lateral del tronco',
        fix: 'Coloca la polea a la altura de la muñeca/muslo y estabilízate sujetando la torre con la mano libre.',
      },
      {
        mistake: 'Elevar el brazo en un plano lateral puro de 90°',
        fix: 'Abduce el brazo 20–30° adelantado en el plano escapular hasta la altura del hombro.',
      },
    ],
    ex_alzate_laterali_man: [
      {
        mistake: 'Balancear el torso para subir mancuernas demasiado pesadas',
        fix: 'Baja el peso, mantén el tronco inmóvil y controla la bajada en 2–3 segundos.',
      },
      {
        mistake: 'Rotar internamente los pulgares hacia abajo',
        fix: 'Mantén muñecas neutras o muy leve rotación externa con los codos guiando ligeramente por encima.',
      },
      {
        mistake: 'Subir muy por encima de los hombros cargando el trapecio',
        fix: 'Detente a la altura del hombro (~90°), donde la palanca sobre el deltoides lateral es máxima.',
      },
    ],
    ex_face_pull_cavo: [
      {
        mistake: 'Codos más altos que las muñecas al cerrar (rotación interna)',
        fix: 'Rota externamente los hombros llevando los puños atrás a la altura o por encima de los codos.',
      },
      {
        mistake: 'Usar demasiado peso arqueando la espalda hacia atrás',
        fix: 'Usa una carga moderada, paso escalonado y pausa 1 segundo en máxima contracción.',
      },
      {
        mistake: 'Tirar de la cuerda hacia el pecho o cuello bajo',
        fix: 'Ajusta la polea a la altura de los ojos y abre la cuerda hacia las sienes.',
      },
    ],
    ex_reverse_pec_deck: [
      {
        mistake: 'Apretar con fuerza las escápulas haciendo trabajar más los romboides',
        fix: 'Mantén escápulas neutras y deprimidas pensando en alejar las manos en un arco amplio.',
      },
      {
        mistake: 'Subir los hombros hacia las orejas al abrir',
        fix: 'Ajusta el asiento para que los brazos queden justo bajo la línea del hombro con cuello relajado.',
      },
      {
        mistake: 'Despegar el pecho del soporte para coger impulso',
        fix: 'Mantén el esternón apoyado en el cojín y controla lentamente el retorno.',
      },
    ],
    ex_back_squat_bil: [
      {
        mistake: 'Rodillas cayendo hacia dentro (valgo) al subir',
        fix: 'Empuja activamente las rodillas hacia fuera alineadas con los dedos del pie activando glúteos.',
      },
      {
        mistake: 'Levantar los talones o desplazar el peso a las puntas',
        fix: 'Apoya el trípode del pie completo; usa calzado con tacón o alza si falta movilidad de tobillo.',
      },
      {
        mistake: 'Bajar poco o redondear la zona lumbar abajo (butt wink)',
        fix: 'Realiza bracing abdominal 360°, ajusta tu anchura de pies y baja con control justo bajo el paralelo.',
      },
    ],
    ex_hack_squat: [
      {
        mistake: 'Despegar glúteos y espalda baja del respaldo en el fondo',
        fix: 'Detén la bajada justo antes de que la pelvis se enrolle manteniendo los lumbares pegados al respaldo.',
      },
      {
        mistake: 'Despegar los talones de la plataforma',
        fix: 'Adelanta ligeramente los pies en la plataforma o usa calzado con elevación de talón.',
      },
      {
        mistake: 'Bloquear con golpe las rodillas en hiperextensión arriba',
        fix: 'Extiende con control dejando una leve microflexión para mantener tensión continua en cuádriceps.',
      },
    ],
    ex_leg_press_45: [
      {
        mistake: 'Levantar el sacro del asiento al acercar las rodillas al pecho',
        fix: 'Sujeta fuerte los agarres laterales para anclar la cadera y detén el carro antes de despegar glúteos.',
      },
      {
        mistake: 'Hiperextender y bloquear las rodillas bajo carga pesada',
        fix: 'Detente justo antes del bloqueo completo para proteger la articulación y mantener tensión.',
      },
      {
        mistake: 'Empujar con las manos sobre las rodillas para ayudarte',
        fix: 'Mantén las manos en los agarres del asiento y reduce el peso si necesitas ayuda.',
      },
    ],
    ex_bulgarian_split_squat: [
      {
        mistake: 'Pie trasero demasiado lejos o apoyado en un banco muy alto',
        fix: 'Usa un apoyo a la altura de la rodilla y ajusta la distancia para que la rodilla delantera siga al pie.',
      },
      {
        mistake: 'Empujar con la pierna trasera en lugar de la delantera',
        fix: 'Carga el 80–90% del peso en el pie delantero y usa el banco trasero solo para equilibrio.',
      },
      {
        mistake: 'Rodilla delantera colapsando hacia dentro',
        fix: 'Mantén la cadera nivelada y guía la rodilla alineada con los dedos del pie en todo el recorrido.',
      },
    ],
    ex_leg_extension: [
      {
        mistake: 'Patear el rodillo con inercia despegando la cadera del asiento',
        fix: 'Agarra fuerte las asas para fijar los glúteos y extiende de forma fluida con 1 segundo arriba.',
      },
      {
        mistake: 'Eje de la máquina desalineado con la articulación de la rodilla',
        fix: 'Ajusta el respaldo para alinear tu rodilla con el pivote y el rodillo justo sobre los tobillos.',
      },
      {
        mistake: 'Dejar caer el peso rápido en la bajada',
        fix: 'Frena la fase excéntrica en 2–3 segundos hasta una flexión profunda y cómoda.',
      },
    ],
    ex_stacco_rumeno_bil: [
      {
        mistake: 'Doblar demasiado las rodillas convirtiéndolo en sentadilla',
        fix: 'Fija una leve flexión de 15–20° en rodillas y empuja las caderas atrás hasta que dejen de retroceder.',
      },
      {
        mistake: 'Alejar la barra de las piernas sobrecargando los lumbares',
        fix: 'Activa los dorsales y desliza la barra pegada a muslos y tibias durante todo el recorrido.',
      },
      {
        mistake: 'Bajar hasta el suelo redondeando la espalda',
        fix: 'Invierte el movimiento a media tibia al alcanzar el máximo estiramiento femoral con espalda neutra.',
      },
    ],
    ex_stacco_terra_conv: [
      {
        mistake: 'Dar un tirón brusco desde el suelo con brazos relajados',
        fix: 'Quita la holgura de la barra primero con brazos tensos y dorsales activos, luego empuja el suelo.',
      },
      {
        mistake: 'Subir las caderas mucho más rápido que el pecho',
        fix: 'Empuja con piernas desde el suelo elevando caderas y hombros al unísono hasta las rodillas.',
      },
      {
        mistake: 'Hiperextender la espalda hacia atrás al bloquear arriba',
        fix: 'Cierra apretando glúteos hasta quedar erguido neutro sin inclinarte hacia atrás.',
      },
    ],
    ex_seated_leg_curl: [
      {
        mistake: 'Rodillo de muslos flojo dejando levantar la cadera',
        fix: 'Ajusta firme el soporte sobre las rodillas para fijar el fémur y maximizar la tensión femoral.',
      },
      {
        mistake: 'Arquear la espalda separándola del respaldo',
        fix: 'Mantén el torso fijo contra el apoyo concentrando todo el movimiento en las rodillas.',
      },
      {
        mistake: 'No extender lo suficiente arriba perdiendo el estiramiento',
        fix: 'Controla el retorno hasta casi extensión completa antes de flexionar de nuevo.',
      },
    ],
    ex_lying_leg_curl: [
      {
        mistake: 'Levantar la cadera del banco al flexionar las piernas',
        fix: 'Presiona la pelvis contra el banco apretando glúteos y abdomen para evitar compensación lumbar.',
      },
      {
        mistake: 'Impulsar el rodillo perdiendo tensión a mitad del recorrido',
        fix: 'Reduce la carga, mantén 1 segundo en pico de contracción y baja controlado en 2–3 segundos.',
      },
      {
        mistake: 'Estirar demasiado las puntas causando calambres en gemelos',
        fix: 'Mantén los tobillos neutros o ligeramente dorsiflexionados para aislar los isquiosurales.',
      },
    ],
    ex_hip_thrust_bil: [
      {
        mistake: 'Hiperextender la zona lumbar arriba en lugar de bascular la pelvis',
        fix: 'Mantén barbilla recogida y costillas bajas, cerrando con retroversión pélvica y glúteos fuertes.',
      },
      {
        mistake: 'Pies muy lejos (isquios) o muy cerca (cuádriceps)',
        fix: 'Coloca los pies para que arriba las tibias queden verticales (90° en rodilla).',
      },
      {
        mistake: 'Deslizarse sobre el banco empujando atrás con la cabeza',
        fix: 'Apoya la base inferior de las escápulas en el borde y mueve tronco y cadera en bloque.',
      },
    ],
    ex_standing_calf_raise: [
      {
        mistake: 'Rebotar rápido abajo aprovechando el tendón de Aquiles',
        fix: 'Pausa 1–2 segundos completos en estiramiento profundo antes de subir a las puntas.',
      },
      {
        mistake: 'Flexionar las rodillas ayudándote con los cuádriceps',
        fix: 'Mantén las rodillas extendidas (sin bloqueo brusco) para aislar el gastrocnemio.',
      },
      {
        mistake: 'Volcar el peso hacia el borde externo del pie',
        fix: 'Empuja de forma uniforme con el antepié, sobre todo entre el primer y segundo metatarso.',
      },
    ],
    ex_seated_calf_raise: [
      {
        mistake: 'Rebotes cortos y rápidos con muy poco recorrido',
        fix: 'Baja talones al máximo estiramiento, pausa 1 segundo y sube hasta contracción máxima.',
      },
      {
        mistake: 'Cojín apoyado a mitad del muslo en vez de sobre la rodilla',
        fix: 'Coloca el cojín justo encima de las rodillas para cargar directamente sobre la tibia.',
      },
      {
        mistake: 'Apoyo insuficiente del pie que hace resbalar el talón',
        fix: 'Apoya firmemente todo el antepié en el escalón dejando libre el talón para bajar al máximo.',
      },
    ],
    ex_curl_inclinata_man: [
      {
        mistake: 'Adelantar los codos al subir perdiendo el estiramiento del bíceps',
        fix: 'Mantén los codos fijados detrás del tronco durante toda la serie, moviendo solo los antebrazos.',
      },
      {
        mistake: 'Despegar cabeza y hombros del respaldo para coger impulso',
        fix: 'Mantén cabeza y escápulas apoyadas en el banco (45–55°) y usa un peso estricto.',
      },
      {
        mistake: 'No estirar completamente los codos abajo',
        fix: 'Extiende por completo el codo abajo con una breve contracción del tríceps antes de subir.',
      },
    ],
    ex_curl_bayesian_cavo: [
      {
        mistake: 'Dejar que el codo avance por delante del costado',
        fix: 'Fija el húmero detrás del torso toda la repetición para maximizar tensión en estiramiento.',
      },
      {
        mistake: 'Rotar los hombros hacia la polea para levantar más carga',
        fix: 'Estabiliza tronco y hombros en paso escalonado aislando únicamente la flexión de codo.',
      },
      {
        mistake: 'Colocarse muy cerca de la polea perdiendo tensión abajo',
        fix: 'Da un paso adelante hasta que el cable tire del brazo extendido detrás de la cadera al inicio.',
      },
    ],
    ex_curl_panca_scott: [
      {
        mistake: 'Levantar los codos del apoyo o echarse atrás al subir',
        fix: 'Mantén axilas y brazos pegados al banco predicador durante toda la serie.',
      },
      {
        mistake: 'Soltar la barra bruscamente abajo arriesgando el tendón distal',
        fix: 'Controla siempre la última parte de la bajada en 2–3 segundos sin perder tensión.',
      },
      {
        mistake: 'Subir demasiado en vertical donde se pierde tensión',
        fix: 'Detente justo antes de que los antebrazos queden verticales para mantener tensión continua.',
      },
    ],
    ex_hammer_curl_man: [
      {
        mistake: 'Balancear la espalda usando impulso de cadera',
        fix: 'Activa abdomen y glúteos, fija los codos a los costados y sube estrictamente con los brazos.',
      },
      {
        mistake: 'Girar las muñecas convirtiéndolo en un curl clásico',
        fix: 'Mantén agarre neutro (pulgares arriba) todo el recorrido para enfocar braquial y braquiorradial.',
      },
      {
        mistake: 'Flexionar las muñecas hacia dentro arriba',
        fix: 'Mantén las muñecas firmes y rectas alineadas con el antebrazo en ambas fases.',
      },
    ],
    ex_french_press_cavo_overhead: [
      {
        mistake: 'Abrir demasiado los codos o balancear los hombros',
        fix: 'Mantén los codos relativamente cerrados y fijos, extendiendo únicamente los antebrazos.',
      },
      {
        mistake: 'Arquear la espalda baja perdiendo estabilidad',
        fix: 'Inclina ligeramente el torso con paso escalonado y abdomen firme contra la polea.',
      },
      {
        mistake: 'Acortar la flexión detrás de la cabeza sin estirar la cabeza larga',
        fix: 'Deja bajar las manos bien detrás de la cabeza antes de extender con control.',
      },
    ],
    ex_pushdown_cavo_barra: [
      {
        mistake: 'Inclinarse encima de la barra empujando con hombros y peso corporal',
        fix: 'Mantén el pecho abierto, fija los codos a los costados y empuja solo extendiendo los codos.',
      },
      {
        mistake: 'Dejar subir los codos al retornar la barra',
        fix: 'Deja subir los antebrazos poco más de 90° manteniendo los húmeros inmóviles junto al torso.',
      },
      {
        mistake: 'Doblar las muñecas atrás o adelante bajo carga',
        fix: 'Mantén las muñecas neutras y rígidas empujando con la base de la palma hasta extensión controlada.',
      },
    ],
    ex_skullcrusher_ez: [
      {
        mistake: 'Mantener los brazos verticales (90°) perdiendo tensión arriba',
        fix: 'Inclina los húmeros ~15° hacia atrás sobre la cabeza y déjalos fijos para tensión continua.',
      },
      {
        mistake: 'Abrir en exceso los codos hacia fuera al bajar',
        fix: 'Mantén los codos apuntando arriba y ligeramente cerrados para proteger la articulación.',
      },
      {
        mistake: 'Bajar hacia la barbilla moviendo los hombros como un pullover',
        fix: 'Haz bisagra solo con los codos llevando la barra detrás de la frente antes de extender.',
      },
    ],
    ex_cable_crunch: [
      {
        mistake: 'Sentarse sobre los talones flexionando solo la cadera con espalda recta',
        fix: 'Fija la cadera sobre las rodillas y enrolla activamente la columna acercando esternón al pubis.',
      },
      {
        mistake: 'Tirar de la cuerda hacia abajo con brazos y hombros',
        fix: 'Fija las manos junto a las sienes para que solo la flexión espinal mueva la carga.',
      },
      {
        mistake: 'No exhalar al bajar reduciendo la contracción abdominal',
        fix: 'Exhala profundamente al cerrar y mantén 1 segundo de contracción plena abajo.',
      },
    ],
    ex_hanging_leg_raise: [
      {
        mistake: 'Frenar las piernas a 90° con el torso recto y sin retroversión pélvica (trabaja casi solo el iliopsoas)',
        fix: 'Pasados los 90° sigue elevando las piernas llevando la pelvis en retroversión y enrollando la zona lumbar hacia el esternón para activar el recto abdominal.',
      },
      {
        mistake: 'Balancearse hacia delante y atrás por inercia',
        fix: 'Activa los hombros, frena cualquier balanceo abajo e inicia cada rep completamente inmóvil.',
      },
      {
        mistake: 'Dejar caer las piernas rápido arqueando la espalda baja',
        fix: 'Desciende en 2–3 segundos desenrollando la pelvis con control y abdomen tenso.',
      },
    ],
  },

  fr: {
    ex_panca_piana_bil: [
      {
        mistake: 'Coudes écartés à 90° par rapport au buste',
        fix: 'Rentrez légèrement les coudes à 45–60° pour protéger la coiffe des rotateurs et aligner les pectoraux.',
      },
      {
        mistake: 'Rebondir la barre sur la poitrine en perdant la tension',
        fix: 'Contrôlez la descente sur 2–3 secondes avec une courte pause poitrine, omoplates resserrées et abaissées.',
      },
      {
        mistake: 'Décoller les fessiers du banc pendant la poussée',
        fix: 'Poussez horizontalement avec les pieds vers la tête (leg drive) tout en gardant les fessiers collés au banc.',
      },
    ],
    ex_spinte_inclinata_man: [
      {
        mistake: 'Banc trop redressé (>45°), transférant l’effort aux deltoïdes',
        fix: 'Réglez le dossier à 30° pour cibler le faisceau claviculaire sans surcharger l’avant d’épaule.',
      },
      {
        mistake: 'Poignets cassés en arrière ou coudes décalés sous les haltères',
        fix: 'Gardez les avant-bras verticaux au sol et les poignets neutres alignés sur les coudes.',
      },
      {
        mistake: 'Entrechoquer les haltères en haut en perdant la tension',
        fix: 'Arrêtez-vous juste avant le contact en rapprochant les biceps vers le centre du thorax.',
      },
    ],
    ex_croci_cavi_bassi: [
      {
        mistake: 'Plier et tendre les coudes en transformant l’écarté en développé',
        fix: 'Verrouillez une légère flexion fixe (~15–20°) aux coudes pour que seule l’épaule pivote.',
      },
      {
        mistake: 'Enrouler les épaules vers l’avant en refermant le thorax',
        fix: 'Gardez le sternum haut et les omoplates stables ; rapprochez les biceps sans enrouler les épaules.',
      },
      {
        mistake: 'Jeter le buste vers l’avant avec l’élan du corps',
        fix: 'Prenez une fente stable, gainez le tronc et réduisez la charge pour isoler l’adduction horizontale.',
      },
    ],
    ex_chest_press_convergente: [
      {
        mistake: 'Siège mal réglé plaçant les poignées à hauteur des épaules',
        fix: 'Réglez le siège pour aligner les poignées au bas/milieu des pectoraux avec avant-bras horizontaux.',
      },
      {
        mistake: 'Décoller les épaules du dossier en fin de poussée',
        fix: 'Gardez les omoplates plaquées contre le dossier toute la série pour focaliser les pectoraux.',
      },
      {
        mistake: 'Retour rapide qui fait claquer les plaques',
        fix: 'Freinez la phase excentrique sur 2–3 secondes jusqu’à l’étirement actif avant de repousser.',
      },
    ],
    ex_dip_parallele: [
      {
        mistake: 'Épaules haussées vers les oreilles en bas du mouvement',
        fix: 'Abaissez activement les omoplates sur les barres et limitez l’amplitude à votre mobilité contrôlée.',
      },
      {
        mistake: 'Buste totalement vertical pour un objectif pectoraux',
        fix: 'Penchez le buste de ~20–25° vers l’avant avec les coudes légèrement écartés.',
      },
      {
        mistake: 'Balancer les jambes pour s’aider à remonter',
        fix: 'Croisez les chevilles, gainez abdos et fessiers et remontez de façon fluide sans à-coup.',
      },
    ],
    ex_trazioni_prone: [
      {
        mistake: 'Demi-répétitions sans extension complète en bas',
        fix: 'Descendez bras tendus sous contrôle, puis amorcez chaque rep en abaissant les omoplates avant les coudes.',
      },
      {
        mistake: 'Balancement (kipping) ou coup de genoux pour monter',
        fix: 'Gardez le corps gainé en hollow body et tirez les coudes vers les côtes.',
      },
      {
        mistake: 'Tendre le cou au-dessus de la barre en enroulant les épaules',
        fix: 'Visez à amener le sternum vers la barre, poitrine ouverte et épaules basses.',
      },
    ],
    ex_lat_machine_neutra: [
      {
        mistake: 'Se pencher fortement en arrière avec élan lombaire',
        fix: 'Calez fermement les cuisses sous le boudin et gardez une légère inclinaison fixe (~10–15°).',
      },
      {
        mistake: 'Tirer avec les biceps en envoyant les coudes derrière le buste',
        fix: 'Dirigez les coudes droit vers le bas près des côtes jusqu’au haut du sternum.',
      },
      {
        mistake: 'Couper la remontée sans étirer pleinement le grand dorsal',
        fix: 'Laissez monter bras et omoplates sous contrôle jusqu’à extension complète avant de tirer.',
      },
    ],
    ex_rematore_bilanciere: [
      {
        mistake: 'Arrondir le bas du dos sous la charge',
        fix: 'Gardez une charnière de hanche neutre et un gainage solide ; baissez la charge si le dos fléchit.',
      },
      {
        mistake: 'Redresser le buste à chaque répétition par élan',
        fix: 'Conservez un angle de buste constant (~45°) toute la série en tirant vers le nombril.',
      },
      {
        mistake: 'Tirer haut vers la poitrine avec coudes très ouverts',
        fix: 'Gardez les coudes près du corps en tirant vers le bas-ventre pour cibler dorsaux et milieu du dos.',
      },
    ],
    ex_rematore_chest_supported: [
      {
        mistake: 'Décoller la poitrine du coussin pour donner de l’élan',
        fix: 'Collez le sternum au support toute la série pour isoler totalement le tirage scapulaire.',
      },
      {
        mistake: 'Hausser les épaules vers les oreilles en surchargeant le trapèze supérieur',
        fix: 'Abaissez les épaules et tirez les coudes le long des côtes en serrant les omoplates.',
      },
      {
        mistake: 'Limiter l’amplitude avant sans laisser les omoplates s’ouvrir',
        fix: 'Laissez les omoplates se protraire sous contrôle en bas avant chaque tirage.',
      },
    ],
    ex_pulley_basso_singolo: [
      {
        mistake: 'Vriller excessivement le tronc pour compenser une charge lourde',
        fix: 'Gardez hanches et épaules face à la poulie en gainant contre la rotation.',
      },
      {
        mistake: 'Tirer trop haut vers l’épaule avec le coude écarté',
        fix: 'Guidez le coude près du flanc vers la hanche pour suivre les fibres du grand dorsal.',
      },
      {
        mistake: 'Laisser le bas du dos s’affaisser vers l’avant au retour',
        fix: 'Allongez le bras et l’omoplate devant tout en gardant la colonne lombaire neutre.',
      },
    ],
    ex_pullover_cavo_corda: [
      {
        mistake: 'Fléchir et tendre les coudes en faisant travailler les triceps',
        fix: 'Bloquez une légère flexion fixe (~15–20°) aux coudes et ne bougez que l’épaule.',
      },
      {
        mistake: 'Cambrer les lombaires ou balancer le buste vers le bas',
        fix: 'Maintenez une inclinaison fixe à 30–40° avec abdos serrés et amenez la corde aux cuisses.',
      },
      {
        mistake: 'Être trop près de la poulie en perdant l’étirement initial',
        fix: 'Reculez d’un à deux pas afin que le câble étire bien les bras au-dessus de la tête au départ.',
      },
    ],
    ex_military_press_bil: [
      {
        mistake: 'Hypercambrer le bas du dos en rejetant les épaules arrière',
        fix: 'Contractez fort fessiers et abdos (côtes basses) avant chaque poussée verticale.',
      },
      {
        mistake: 'Pousser la barre vers l’avant en contournant le visage',
        fix: 'Rentrez légèrement le menton au départ puis passez la tête dès que la barre franchit le front.',
      },
      {
        mistake: 'Coudes derrière la barre et poignets cassés',
        fix: 'Placez les coudes légèrement devant la barre, avant-bras verticaux et poignets neutres.',
      },
    ],
    ex_lento_manubri_seduto: [
      {
        mistake: 'Décoller le bas du dos du dossier sur les reps difficiles',
        fix: 'Réglez le dossier à ~80°, ancrez les pieds au sol et gardez côtes et lombaires contre le banc.',
      },
      {
        mistake: 'Coudes complètement ouverts à 90° dans l’axe des épaules',
        fix: 'Avancez les coudes de ~25–30° dans le plan scapulaire pour protéger l’épaule.',
      },
      {
        mistake: 'Descente partielle au-dessus des oreilles',
        fix: 'Descendez sous contrôle jusqu’aux oreilles/épaules en gardant les avant-bras verticaux.',
      },
    ],
    ex_alzate_laterali_cavo: [
      {
        mistake: 'Hausser l’épaule vers l’oreille en recrutant le trapèze',
        fix: 'Gardez l’épaule basse et poussez la main loin vers le mur latéral plutôt que simplement vers le haut.',
      },
      {
        mistake: 'Poulie trop basse ou balancement latéral du buste',
        fix: 'Réglez la poulie à hauteur du poignet/cuisse et stabilisez-vous en tenant le montant libre.',
      },
      {
        mistake: 'Monter strictement sur le côté à 90°',
        fix: 'Élevez le bras 20–30° devant dans le plan scapulaire jusqu’à hauteur d’épaule.',
      },
    ],
    ex_alzate_laterali_man: [
      {
        mistake: 'Balancer le buste pour soulever des haltères trop lourds',
        fix: 'Allégez la charge, figez le tronc et freinez la descente sur 2–3 secondes.',
      },
      {
        mistake: 'Tourner les pouces vers le bas en rotation interne',
        fix: 'Gardez les poignets neutres ou en légère rotation externe, coudes légèrement au-dessus des mains.',
      },
      {
        mistake: 'Monter trop haut au-dessus des épaules',
        fix: 'Arrêtez-vous à hauteur d’épaule (~90°), là où le levier du deltoïde latéral est maximal.',
      },
    ],
    ex_face_pull_cavo: [
      {
        mistake: 'Coudes plus hauts que les poignets en fin de tirage (rotation interne)',
        fix: 'Effectuez une rotation externe pour amener les poings près des oreilles, au-dessus ou au niveau des coudes.',
      },
      {
        mistake: 'Charger trop lourd en cambrant le dos vers l’arrière',
        fix: 'Prenez une charge modérée, fente stable et marquez 1 seconde de contraction en fin de tirage.',
      },
      {
        mistake: 'Tirer la corde vers la poitrine ou le bas du cou',
        fix: 'Placez la poulie à hauteur des yeux et écartez la corde vers les tempes.',
      },
    ],
    ex_reverse_pec_deck: [
      {
        mistake: 'Serrer excessivement les omoplates en recrutant surtout les rhomboïdes',
        fix: 'Gardez les omoplates neutres et abaissées en balayant les mains loin vers l’extérieur.',
      },
      {
        mistake: 'Monter les épaules vers les oreilles à l’ouverture',
        fix: 'Réglez le siège pour placer les bras juste sous la ligne des épaules, nuque détendue.',
      },
      {
        mistake: 'Décoller la poitrine du coussin pour prendre de l’élan',
        fix: 'Gardez le sternum collé au coussin et contrôlez lentement le retour.',
      },
    ],
    ex_back_squat_bil: [
      {
        mistake: 'Genoux qui rentrent vers l’intérieur (valgus) à la remontée',
        fix: 'Poussez activement les genoux vers l’extérieur dans l’axe des orteils en engageant les fessiers.',
      },
      {
        mistake: 'Talons qui décollent ou poids basculé sur les pointes',
        fix: 'Répartissez l’appui sur tout le pied (trépied) ; utilisez des chaussures à talon si les chevilles manquent de mobilité.',
      },
      {
        mistake: 'Amplitude insuffisante ou bascule lombaire marquée en bas',
        fix: 'Gainez à 360°, trouvez votre largeur de pieds naturelle et descendez proprement sous la parallèle.',
      },
    ],
    ex_hack_squat: [
      {
        mistake: 'Fessiers et bas du dos qui décollent du dossier en bas',
        fix: 'Arrêtez la descente juste avant l’enroulement du bassin en gardant les lombaires collés au dossier.',
      },
      {
        mistake: 'Talons qui se soulèvent de la plateforme',
        fix: 'Avancez légèrement les pieds sur la plaque ou portez des chaussures d’haltérophilie.',
      },
      {
        mistake: 'Verrouiller brusquement les genoux en hyperextension en haut',
        fix: 'Montez sous contrôle en gardant une micro-flexion pour maintenir la tension sur les quadriceps.',
      },
    ],
    ex_leg_press_45: [
      {
        mistake: 'Décoller le sacrum du siège quand les genoux approchent du buste',
        fix: 'Agrippez fort les poignées latérales pour ancrer le bassin et stoppez avant que le bas du dos s’enroule.',
      },
      {
        mistake: 'Verrouiller violemment les genoux sous charge lourde',
        fix: 'Arrêtez-vous juste avant le blocage complet pour protéger l’articulation et garder la tension.',
      },
      {
        mistake: 'Pousser avec les mains sur les genoux pour s’aider',
        fix: 'Laissez les mains sur les poignées du siège et réduisez la charge si nécessaire.',
      },
    ],
    ex_bulgarian_split_squat: [
      {
        mistake: 'Pied arrière trop loin ou posé sur un support trop haut',
        fix: 'Utilisez un banc à hauteur de genou et ajustez l’écart pour que le genou avant suive les orteils.',
      },
      {
        mistake: 'Pousser avec la jambe arrière au lieu de la jambe avant',
        fix: 'Placez 80–90 % du poids sur le pied avant et utilisez le banc arrière uniquement pour l’équilibre.',
      },
      {
        mistake: 'Genou avant qui s’effondre vers l’intérieur',
        fix: 'Gardez le bassin horizontal et guidez le genou dans l’axe des orteils sur toute l’amplitude.',
      },
    ],
    ex_leg_extension: [
      {
        mistake: 'Donner un coup de hanche en soulevant les fessiers du siège',
        fix: 'Tenez fermement les poignées pour ancrer le bassin et tendez de façon fluide avec 1 s de pause en haut.',
      },
      {
        mistake: 'Axe de la machine décalé par rapport au genou',
        fix: 'Réglez le dossier pour aligner le genou avec le pivot et le boudin juste au-dessus des chevilles.',
      },
      {
        mistake: 'Laisser retomber la charge trop vite',
        fix: 'Contrôlez la descente sur 2–3 secondes jusqu’à une flexion complète et confortable.',
      },
    ],
    ex_stacco_rumeno_bil: [
      {
        mistake: 'Trop plier les genoux en transformant le mouvement en squat',
        fix: 'Gardez une flexion fixe de 15–20° aux genoux et poussez les hanches loin en arrière.',
      },
      {
        mistake: 'Laisser la barre s’éloigner des jambes',
        fix: 'Activez les dorsaux pour garder la barre constamment collée aux cuisses et aux tibias.',
      },
      {
        mistake: 'Descendre jusqu’au sol en arrondissant le bas du dos',
        fix: 'Remontez à mi-tibia dès l’étirement maximal des ischios avec un dos parfaitement neutre.',
      },
    ],
    ex_stacco_terra_conv: [
      {
        mistake: 'Arracher la barre du sol avec les bras mous',
        fix: 'Mettez la barre en tension (pull the slack) bras tendus et dorsaux serrés, puis poussez le sol.',
      },
      {
        mistake: 'Hanches qui montent plus vite que la poitrine',
        fix: 'Poussez avec les jambes au départ pour faire monter hanches et épaules ensemble jusqu’aux genoux.',
      },
      {
        mistake: 'Hypercambrer le dos en arrière en fin de levée',
        fix: 'Verrouillez droit en serrant les fessiers sans vous pencher en arrière.',
      },
    ],
    ex_seated_leg_curl: [
      {
        mistake: 'Boudin de cuisses mal serré laissant décoller les hanches',
        fix: 'Bloquez fermement le boudin au-dessus des genoux pour ancrer les fémurs.',
      },
      {
        mistake: 'Cambrer le dos en décollant du dossier pour tirer la charge',
        fix: 'Restez ancré (ou légèrement penché dos plat) pour que seul le genou fléchisse.',
      },
      {
        mistake: 'Amplitude raccourcie sans étirer les ischios en haut',
        fix: 'Contrôlez le retour presque jusqu’à extension complète avant la répétition suivante.',
      },
    ],
    ex_lying_leg_curl: [
      {
        mistake: 'Soulever les hanches du banc pendant la flexion',
        fix: 'Pressez le bassin contre le banc en serrant fessiers et abdos pour éviter toute cambrure.',
      },
      {
        mistake: 'Lancer le boudin avec élan en perdant la tension',
        fix: 'Utilisez une charge contrôlée, marquez 1 seconde en haut et descendez sur 2–3 secondes.',
      },
      {
        mistake: 'Pointer excessivement les pieds et cramper les mollets',
        fix: 'Gardez les chevilles neutres ou légèrement fléchies pour isoler les ischio-jambiers.',
      },
    ],
    ex_hip_thrust_bil: [
      {
        mistake: 'Hypercambrer le bas du dos en haut au lieu de basculer le bassin',
        fix: 'Rentrez légèrement le menton et les côtes, puis verrouillez par rétroversion du bassin et fessiers serrés.',
      },
      {
        mistake: 'Pieds trop loin (ischios) ou trop près (quadriceps)',
        fix: 'Placez les pieds de sorte que les tibias soient verticaux (90° au genou) en haut.',
      },
      {
        mistake: 'Glisser en arrière sur le banc en poussant avec la tête',
        fix: 'Appuyez la pointe inférieure des omoplates sur le bord et bougez tronc et bassin d’un bloc.',
      },
    ],
    ex_standing_calf_raise: [
      {
        mistake: 'Rebondir vite en bas grâce au tendon d’Achille',
        fix: 'Marquez 1–2 secondes de pause en étirement complet en bas avant de monter sur pointes.',
      },
      {
        mistake: 'Fléchir les genoux pour s’aider des quadriceps',
        fix: 'Gardez les genoux tendus (sans forcer le verrouillage) pour isoler le gastrocnémien.',
      },
      {
        mistake: 'Basculer le poids sur l’extérieur des pieds',
        fix: 'Poussez uniformément par l’avant-pied, surtout entre le premier et le deuxième métatarse.',
      },
    ],
    ex_seated_calf_raise: [
      {
        mistake: 'Petits rebonds rapides avec amplitude minimale',
        fix: 'Descendez les talons au maximum, pause 1 seconde, puis montez en contraction complète.',
      },
      {
        mistake: 'Coussin posé au milieu des cuisses au lieu du genou',
        fix: 'Placez le boudin juste au-dessus des genoux pour charger directement dans l’axe des tibias.',
      },
      {
        mistake: 'Avant-pied trop en retrait risquant de glisser',
        fix: 'Posez solidement tout l’avant-pied sur la cale en laissant le talon libre de descendre.',
      },
    ],
    ex_curl_inclinata_man: [
      {
        mistake: 'Avancer les coudes à la montée en perdant l’étirement du chef long',
        fix: 'Gardez les coudes figés derrière la ligne du buste toute la série, seuls les avant-bras bougent.',
      },
      {
        mistake: 'Décoller tête et épaules du dossier pour prendre de l’élan',
        fix: 'Maintenez tête et omoplates collées au banc (45–55°) avec une charge stricte.',
      },
      {
        mistake: 'Ne pas tendre complètement les coudes en bas',
        fix: 'Tendez totalement le bras en bas avec une brève contraction du triceps avant de remonter.',
      },
    ],
    ex_curl_bayesian_cavo: [
      {
        mistake: 'Laisser le coude passer devant le flanc pendant la montée',
        fix: 'Gardez l’humérus ancré derrière le buste toute la répétition pour charger l’étirement.',
      },
      {
        mistake: 'Tourner les épaules vers la poulie pour lever plus lourd',
        fix: 'Stabilisez bassin et épaules en fente afin que seule la flexion du coude déplace la charge.',
      },
      {
        mistake: 'Rester trop près de la poulie en perdant la tension de départ',
        fix: 'Avancez d’un pas jusqu’à ce que le câble étire déjà le bras tendu derrière la hanche.',
      },
    ],
    ex_curl_panca_scott: [
      {
        mistake: 'Décoller les coudes du pupitre ou se pencher en arrière',
        fix: 'Gardez aisselles et arrière des bras plaqués contre le pupitre toute la série.',
      },
      {
        mistake: 'Laisser tomber la barre en bas au risque de irriter le tendon distal',
        fix: 'Contrôlez toujours la fin de descente sur 2–3 secondes sans jamais relâcher en bas.',
      },
      {
        mistake: 'Monter trop verticalement où la tension disparaît',
        fix: 'Arrêtez-vous juste avant la verticale des avant-bras pour conserver une tension continue.',
      },
    ],
    ex_hammer_curl_man: [
      {
        mistake: 'Balancer le dos avec un coup de hanche pour lever les haltères',
        fix: 'Gainez abdos et fessiers, fixez les coudes aux côtes et fléchissez strictement les bras.',
      },
      {
        mistake: 'Tourner les poignets en supination comme un curl classique',
        fix: 'Gardez une prise neutre (pouces vers le haut) tout le trajet pour cibler brachial et avant-bras.',
      },
      {
        mistake: 'Casser les poignets vers l’intérieur en haut',
        fix: 'Maintenez les poignets rigides et alignés avec les avant-bras à la montée comme à la descente.',
      },
    ],
    ex_french_press_cavo_overhead: [
      {
        mistake: 'Écarter fortement les coudes ou bouger les épaules d’avant en arrière',
        fix: 'Gardez les coudes relativement proches et fixes, en n’étendant que les avant-bras.',
      },
      {
        mistake: 'Cambrer les lombaires par manque de gainage',
        fix: 'Prenez une fente avec léger buste penché et abdos serrés face à la tension du câble.',
      },
      {
        mistake: 'Limiter la flexion derrière la tête sans étirer la longue portion',
        fix: 'Laissez les mains descendre loin derrière la tête avant d’étendre sous contrôle.',
      },
    ],
    ex_pushdown_cavo_barra: [
      {
        mistake: 'Se pencher sur la barre en poussant avec les épaules et le poids du corps',
        fix: 'Gardez la poitrine ouverte, coudes collés aux flancs et poussez uniquement par extension du coude.',
      },
      {
        mistake: 'Laisser monter les coudes au retour de la barre',
        fix: 'Remontez les avant-bras juste au-delà de 90° en gardant les bras immobiles le long du buste.',
      },
      {
        mistake: 'Plier les poignets sous charge',
        fix: 'Gardez les poignets neutres et solides en poussant avec la base des paumes jusqu’à extension.',
      },
    ],
    ex_skullcrusher_ez: [
      {
        mistake: 'Garder les bras strictement verticaux (90°) en perdant la tension en haut',
        fix: 'Inclinez les bras de ~15° vers la tête et gardez-les fixes pour maintenir la tension continue.',
      },
      {
        mistake: 'Ouvrir excessivement les coudes vers l’extérieur',
        fix: 'Gardez les coudes pointés vers le plafond et légèrement rentrés pour protéger l’articulation.',
      },
      {
        mistake: 'Descendre vers le menton en bougeant les épaules comme un pullover',
        fix: 'Pivotez uniquement aux coudes en amenant la barre derrière le front avant d’étendre.',
      },
    ],
    ex_cable_crunch: [
      {
        mistake: 'S’asseoir sur les talons en pliant les hanches dos plat',
        fix: 'Gardez les hanches fixes au-dessus des genoux et enroulez la colonne en rapprochant sternum et pubis.',
      },
      {
        mistake: 'Tirer la corde vers le bas avec les bras et les épaules',
        fix: 'Fixez les mains près des tempes afin que seule la flexion spinale déplace la charge.',
      },
      {
        mistake: 'Bloquer sa respiration au lieu d’expirer en contraction',
        fix: 'Expirez à fond pendant l’enroulement et maintenez 1 seconde de contraction en bas.',
      },
    ],
    ex_hanging_leg_raise: [
      {
        mistake: 'Arrêter les jambes à 90° avec le buste figé sans rétroversion du bassin (travaille presque uniquement l’iliopsoas)',
        fix: 'Au-delà de 90°, continuez à monter les jambes en basculant le bassin en rétroversion et en enroulant le bas du buste vers les côtes pour contracter les abdominaux.',
      },
      {
        mistake: 'Se balancer d’avant en arrière avec l’élan',
        fix: 'Engagez les épaules, stoppez tout balancement en bas et démarrez chaque rep immobile.',
      },
      {
        mistake: 'Laisser retomber les jambes vite en cambrant le dos',
        fix: 'Freinez la descente sur 2–3 secondes en déroulant le bassin avec contrôle.',
      },
    ],
  },
};

export function getBuiltInExerciseMistakes(
  exerciseId: string,
  lang: Language
): ExerciseMistake[] {
  return EXERCISE_MISTAKES[lang]?.[exerciseId] ?? EXERCISE_MISTAKES.it[exerciseId] ?? [];
}
