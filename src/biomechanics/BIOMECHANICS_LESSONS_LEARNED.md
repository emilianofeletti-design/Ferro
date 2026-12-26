# FERRO 3D Biomechanics — Errori Rilevati & Regole di Correzione

Questo documento raccoglie tutti gli errori biomeccanici, geometrici e di attrezzatura rilevati e corretti durante la creazione delle animazioni 3D in `exercisePoseSolver.ts`, `anatomyAtlas3d.ts` e `gymMachines3d.ts`. **Va consultato e verificato tramite `npx tsx scripts/audit-biomechanics.ts` prima di pubblicare ogni nuovo esercizio.**

---

## 1. Gambe montate al contrario su panca supina (`orientation: 'supine'`)
- **Errore osservato**: Su `ex_pullover_manubrio_panca`, l'uso di `solveSymmetricLegs(...)` ha generato piedi rivolti in `+X` (`footToes.x = ankles.x + 0.13`, cioè sotto la panca verso la testa). Poiché `anatomyAtlas3d.ts` orienta la tibia in base a `footToes - footHeels`, le gambe risultavano montate al contrario.
- **Regola obbligatoria**: Su TUTTI gli esercizi supini su panca (`flat`, `incline`, `decline`), **non usare mai `solveSymmetricLegs`**. Costruire le gambe con `solveIK3D` (poli `v3(-0.35, 1, ±0.24)`) e piedi puntati lontano dalla panca lungo **`-X`**:
  - `footHeels.x = ankles.x + 0.04`
  - `footToes.x = ankles.x - 0.12` (quindi `footToes.x < footHeels.x`).

## 2. Cavo che trapassa il corpo o le gambe (`cable_towers`)
- **Errori osservati**:
  - `ex_alzate_frontali_cavo`: torre troppo lontana dietro (`x = -0.78`) → il cavo rettilineo tagliava bacino e busto.
  - `ex_alzate_laterali_egiziane_cavo` e `ex_abduzione_anca_cavo`: torre sullo stesso piano `x = 0` delle gambe → il cavo attraversava stinchi e cosce.
- **Regole obbligatorie**:
  - **Cavo basso tra le gambe (Front Raise / Pull-Through)**: tenere l'atleta vicino alla carrucola (`towerX ≈ -0.24`, `pelvis.x ≈ +0.06`), passo largo (`ankles.z ≈ ±0.24`) e leggera inclinazione avanti (`~10°`), così che il cavo passi pulito in aria ~30 cm sotto il bacino tra le cosce in ogni frame.
  - **Cavo laterale di fianco all'atleta (Egyptian Lateral Raise, Hip Abduction, External Rotation)**: posizionare sempre la torre **davanti** al piano frontale delle gambe/busto (`towerX ≥ +0.22..+0.26`, corpo arretrato a `x ≤ -0.06`), con arto lavorante che si muove nel piano anteriore/scapolare → almeno `≥ 6–13 cm` di aria libera davanti alle gambe in tutti i 25 frame.
  - **Verifica automatica**: calcolare sempre la distanza 3D segmento-capsula tra cavo (`pulley → apex/target`) e tutte le capsule del corpo non collegate (`minAirM > 0`).

## 3. Sicurezza spalla: rotazione del manubrio nelle alzate posteriori / laterali
- **Errore osservato**: Su `ex_alzate_posteriori_90_man`, `palmDir: v3(0, 0, -1)` costante faceva ruotare progressivamente i manubri in **rotazione interna** ("versare l'acqua", pollici in giù) man mano che l'avambraccio si allineava a `±Z`, simulando una posizione a rischio impingement subacromiale.
- **Regola obbligatoria**: Nelle alzate posteriori (90° o panca inclinata) e alzate laterali con manubri, mantenere la presa **neutra o in leggera rotazione esterna** (pollici avanti/leggermente verso l'alto, mai verso il basso).
  - Usare `palmDir` continuo dentro il ramo `palmDir.y <= -0.35` di `anatomyAtlas3d.ts` (evitando salti sulla soglia `|pDir.y| < 0.3`), ad es.:
    `norm(v3(lerp(0.06, 0.32, d), lerp(-0.38, -0.94, d), lerp(-0.92, -0.04, d)))`.
  - Verificare che il vettore pollice (`cross(fDir, handAnt)` per la destra) resti sempre con `thumb.y >= 0`.

## 4. Piedi che sprofondano nello step nei Calf Raise (`calfBlock`)
- **Errore osservato**: Con `calfBlock: { x: 0.07, y: 0.14 }` (larghezza `0.18m`, quindi `x ∈ [-0.02, +0.16]`), le caviglie a `x = 0` e i talloni in discesa a `y = 0.09` attraversavano lo spigolo posteriore dello step e la suola sprofondava sotto `y = 0.14`.
- **Regola obbligatoria**: Su TUTTI i calf raise in piedi / Smith / unilaterali / Donkey:
  - Spostare lo step avanti a **`calfBlock: { x: 0.175, y: 0.14 }`** (spigolo posteriore a `x = +0.085`).
  - Tenere avampiede/punte appoggiati **sopra** lo step (`toes.x = +0.152`, `toes.y = blockH + 0.038`) e talloni liberi **dietro** lo spigolo (`heelX = lerp(0.005, -0.025, d)`, `heelY = blockH + lerp(0.112, -0.022, d)`).
  - Verificare che l'asse del piede resti sempre sopra lo spigolo posteriore (`yAtEdge - blockH >= 0.015 m`).

## 5. Direzione e corsa del pacco pesi ai cavi (`stackLift01` & `stackTravelM`)
- **Errore osservato**: Su `ex_pallof_press_cavo`, con torre a `x = +0.24` (quasi davanti al petto), estendendo le braccia il cavo si allungava solo di 6 cm mentre il pacco pesi saliva di 36 cm (6× troppo), dando una percezione innaturale/invertita.
- **Regola obbligatoria**:
  - In `anatomyAtlas3d.ts`, `stackLift01 = 1 - stretchFactor` solleva le piastre selezionate (`k >= 3`) verso l'alto quando `stackLift01` cresce (`0 → 1`).
  - Pertanto la geometria deve **sempre** rispettare la conservazione della lunghezza del cavo: quando `stackLift01` cresce, la distanza 3D `pulley → target` deve **aumentare** (`ΔL > 0`).
  - Quando la corsa reale del cavo è inferiore ai 36 cm standard (es. Pallof Press, Extrarotazioni), impostare `stackTravelM` su `cable_towers` in rapporto ~1:1 con `ΔL`.

## 6. Crunch: vero arricciamento spinale ("C-curl") vs flessione rigida ad asse dritto
- **Errore osservato**: Su `ex_crunch_declinata`, ruotare rigidamente `pelvis → neckBase` da `-18°` a `+36°` a lunghezza costante con curva minima generava un sit-up a schiena piatta anziché un crunch con arricciamento.
- **Regola obbligatoria**: Per i crunch (panca declinata, cavo, crunch inverso):
  - Ancorare il bacino/tratto lombare alla panca (o arrotolare il bacino verso le costole nel crunch inverso).
  - Accorciare progressivamente la corda `pelvis → neckBase` (`SEG.torso → SEG.torso * 0.80`) durante la flessione.
  - Usare curvature spinali marcate (`lumbarCurveOffsetM` fino a `~0.145`, `thoracicCurveOffsetM` fino a `~0.215`) e posizionare le spalle lungo la tangente toracica curvata (`spineTop → neckBase`), non sulla corda dritta.

## 7. Isolamento gluteo negli slanci posteriori (`ex_glute_kickback_cavo`)
- **Errore osservato**: Flettere e stendere il ginocchio durante lo slancio al cavo coinvolge i femorali e riduce la pulizia del focus gluteo; inoltre stare troppo vicini alla torre impedisce inclinazione del busto e chiusura d'anca.
- **Regola obbligatoria**: Distanziare adeguatamente l'atleta dalla carrucola bassa, inclinare il busto (`~40–45°`) e bloccare il ginocchio della gamba lavorante in leggera semiflessione costante (`~150–160°`) così che tutto il ROM avvenga in pura estensione d'anca.

## 8. Coerenza tra `calf_standing` / `machine` e `apparatus` + Zero Collisioni
- Ogni nuovo esercizio deve:
  1. Essere registrato in `knownIds` dentro `resolveExerciseArchetype` in `exercisePoseSolver.ts`.
  2. Avere `auditPoseCollisions(pose).length === 0` su tutti i 25 frame (`p = 0..1`).
  3. Mantenere costanti le lunghezze anatomiche dei segmenti (errore `< 3 mm`).
  4. Superare `npx tsx scripts/audit-biomechanics.ts` e rigenerare `animations/` via `npm run export:animations`.

## 9. Panca che si allunga/accorcia o trasla durante l'animazione (`Static Bench Invariance`)
- **Errore osservato**: Su `ex_crunch_inverso_panca`, `poseCollisionSolver.ts` ricalcolava `b.seatLength` e `b.seatPos.x` a ogni frame in base a `hipX`/`kneeX`, facendo allungare e accorciare la panca di 36 cm! Su `ex_donkey_calf_raise`, `supportX` dipendeva da `torso.shoulders.left.x`, facendo slittare avanti e indietro la panca di appoggio.
- **Regola obbligatoria**:
  - Tutte le panche fisse, rack, torri cavo e step devono avere coordinate e dimensioni **100% costanti** in tutti i 25 frame (`dx, dy, dl <= 0.015 m`).
  - In `poseCollisionSolver.ts`, l'auto-trim di `seatLength` per esercizi supini è consentito **solo** se le ginocchia scendono effettivamente sotto il bordo panca (`kneeY < seatPos.y + 0.08`), mai nei crunch supini.

## 10. Manichino "sospeso" sopra la panca negli esercizi seduti (`Seated Flush Contact`)
- **Errore osservato**: Su `ex_alzate_laterali_seduto_man` (e `ex_panca_inclinata_smith` / `ex_french_press_inclinata_ez`), una panca troppo lunga (`seatLength: 0.72`) con cosce inclinate verso il basso faceva abbassare `seatPos.y` a `0.394` mentre `pelvis.y = 0.54`, creando ~5 cm di luce visibile sotto i glutei.
- **Regola obbligatoria**:
  - Per esercizi seduti su panca piana o inclinata, usare `seatY = 0.42`, `pelvis.y = seatY + 0.09` (`0.51`), `seatLength = 0.42–0.44` centrato sotto i glutei (`seatPos.x ≈ pelvis.x`), con piedi vicini alla verticale delle ginocchia (`ankles.x ≈ 0.32–0.36`).
  - Verificare che `pelvisCenter.y - bench.seatPos.y <= 0.120 m` in tutti i frame.

## 11. Presa al contrario su Panca Inclinata / French Press Inclinata (`palmDir`)
- **Errore osservato**: Su `ex_panca_inclinata_smith` e `ex_french_press_inclinata_ez`, `palmDir: v3(1, 0, 0)` invertiva di 180° l'orientamento di polsi e dita rispetto a tutte le altre panche inclinate.
- **Regola obbligatoria**: Su `buildBenchTorso(...)` inclinato (30°–45°) con avambracci rivolti verso `+Y` (spinte con bilanciere/Multipower, French Press EZ dietro la testa), usare sempre **`palmDir: v3(-1, 0, 0)`** (presa prona/semi-prona anatomica).

## 12. Rematore unilaterale al cavo basso in piedi (`Low Pulley + Hip Hinge`)
- **Errore osservato**: Posizionare la carrucola a `pulleyY = 0.92` con busto quasi eretto (`14°`) rendeva incoerente un "rematore al cavo basso" e disallineava braccio libero, cavo e busto.
- **Regola obbligatoria**: Nei rematori in piedi al cavo basso: carrucola realmente bassa (`pulleyY ≈ 0.34–0.40`), stance sfalsato con gamba opposta avanti, busto in hip hinge atletico (~32–36°), mano libera saldamente appoggiata sulla coscia anteriore e traiettoria di tirata collineare al cavo sul lato esterno della gamba di lavoro.

## 13. Categorizzazione corretta di Multipower (Smith) e Stacchi (`Equipment & Muscle`)
- **Errore osservato**: Gli esercizi `_smith` avevano `equipment: 'Macchina Isotonica'` anziché `'Multipower (Smith)'`, e `ex_rack_pull_bil` era finito sotto `'Centro Schiena & Trapezio'` anziché nella catena posteriore (`'Femorali'`).
- **Regola obbligatoria**:
  - Ogni esercizio al Multipower/Smith **deve** avere `equipment: 'Multipower (Smith)'`.
  - Tutti gli stacchi (convenzionale, rumeno, gambe tese, sumo, mezzo stacco / rack pull) vanno categorizzati sotto `'Femorali'` o `'Glutei'` (con `'Centro Schiena & Trapezio'` tra i muscoli secondari).

## 14. Piegamenti declinati: testa/faccia nel pavimento e mani troppo avanzate (`Prone Head Floor Clearance`)
- **Errore osservato**: Su `ex_pushup_declinati`, `bodyPitchRad = lerp(1, -21, d)` faceva scendere `head.y` a `0.009 m` (faccia sprofondata nel pavimento!), con `handX = 0.46` troppo avanzato rispetto al petto.
- **Regola obbligatoria**: Negli esercizi proni vicino al pavimento (piegamenti, plank), limitare l'inclinazione (`lerp(1, -13, d)`) in modo che **`head.y >= 0.145 m`** (almeno ~4–11 cm di aria tra viso e pavimento), e posizionare le mani sotto il **petto medio** (`handX ≈ shoulders.x - 0.09`), mai davanti alle spalle.

## 15. Rematore con bilanciere: inclinazione del busto coerente (`Row Torso Lean`)
- **Errore osservato**: Su `ex_rematore_supino_bil`, un busto a `44°` dalla verticale appariva troppo eretto per un rematore con bilanciere.
- **Regola obbligatoria**: Nei rematori con bilanciere in piedi, inclinare il tronco ad almeno **`60°–65°`** dalla verticale (o `~78°–80°` per Pendlay Row), tirando il bilanciere dalla verticale delle spalle verso il basso addome.

## 16. Sbarra che trapassa busto/gola nel rematore inverso (`Pullup Bar Body Clearance`)
- **Errore osservato**: Su `ex_australian_pullup_corpo`, la sbarra fissa `(barX = 0.24, barY = 0.96)` coincideva con la posizione di testa e collo al picco (`d = 1`), trapassando il manichino all'altezza della gola.
- **Regola obbligatoria**: Nei rematori inversi alla sbarra, calcolare `(barX, barY)` così che al picco (`d = 1`) la sbarra si trovi esattamente sopra lo **sterno medio** (`~70–75%` lungo il torso), con **`minAir >= +3 cm`** rispetto alla capsula `thorax` e **`>= 22 cm`** di distanza da collo e testa, verificando la raggiungibilità delle braccia (`dist < 0.56 m`) anche in basso (`d = 0`).

## 17. Lento avanti con manubri: mano sempre sulla verticale del gomito (`Vertical Forearm Stacking`)
- **Errore osservato**: Su `ex_lento_avanti_man_in_piedi`, l'IK con polo esterno spingeva il gomito a `z = 0.415` mentre il polso era a `z = 0.265`, inclinando l'avambraccio di ~43° e ruotando di conseguenza i manubri in modo innaturale.
- **Regola obbligatoria**: Nelle spinte sopra la testa con manubri (in piedi o seduti), usare **cinematica diretta (FK)** o target coerenti con l'arco dell'omero così che il polso resti **sempre sulla verticale del gomito** (`angolo avambraccio dalla verticale <= 10°` durante tutta la spinta), mantenendo i manubri perfettamente orizzontali/livellati.

## 18. Hip Thrust al Multipower: direzione corretta basso→alto (`Hip Thrust Direction`)
- **Errore osservato**: Su `ex_hip_thrust_smith`, `torsoDeg = lerp(146, 178, d)` generava `sin(146°) > 0`, facendo partire il bacino in alto (`y = 0.76`) per poi scendere (`y = 0.52`), esattamente al contrario dell'esercizio!
- **Regola obbligatoria**: In tutti gli Hip Thrust (bilanciere, Multipower, monopodalico), il bacino **deve** partire in basso vicino al pavimento (`pelvisY ≈ 0.18 m` a `d = 0`, sotto `bench.seatPos.y`) e spingere verso l'alto fino al ponte orizzontale (`pelvisY ≈ 0.50 m` a `d = 1`), con scapole appoggiate al bordo anteriore della panca fissa e tibie verticali al picco.

## 19. Continuità di polpacci e glutei/cosce senza rotazioni di 180° (`Continuous Leg Anterior Normals`)
- **Errori osservati**:
  - Su `ex_v_up_corpo`, i piedi definiti con offset fisso `(-0.08, +0.12)` facevano cambiare segno al prodotto scalare con `_tibAnt` a metà sollevamento gambe, capovolgendo di 180° i polpacci (`BONE.SHIN`).
  - Su `ex_mountain_climber_corpo`, la riga `else if (isProne && _femAnt.y > 0) _femAnt.negate()` in `anatomyAtlas3d.ts` capovolgeva di 180° coscia e gluteo (`BONE.THIGH`) appena il ginocchio superava la verticale dell'anca (`thRad = -90°`).
- **Regole obbligatorie**:
  - In `anatomyAtlas3d.ts`, non basare mai il flip di `_femAnt` sul segno di `_femAnt.y`: usare la direzione del torso (`isProne && _torsoUp.x < 0`), garantendo continuità su tutti i 360° di flessione d'anca.
  - Negli esercizi in cui le gambe ruotano molto nello spazio (V-Up, Leg Raise, Mountain Climber), calcolare `footHeels` e `footToes` lungo la **normale anteriore perpendicolare alla tibia** (`shinAnt`), mai con vettori mondo fissi.
  - Verificare automaticamente nell'audit che `_femAnt` e `_tibAnt` non abbiano mai salti `> 60°` tra frame consecutivi!

## 20. Vincolo fisico delle caviglie / contro-leva (`Nordic Hamstring Bench`)
- **Errore osservato**: Su `ex_nordic_hamstring_curl`, l'atleta era inginocchiato sul pavimento vuoto (`apparatus: {}`) senza alcun fermo caviglie: fisiologicamente impossibile scendere in avanti senza ribaltarsi se le caviglie non sono bloccate meccanicamente.
- **Regola obbligatoria**: Ogni esercizio che richiede un contro-vincolo meccanico (come `ex_nordic_hamstring_curl`) **deve** renderizzare esplicitamente il proprio attrezzo dedicato (`machine: { kind: 'nordic_bench', kneePos, anklePos }`), completo di base a slitta a terra, cuscino ginocchia, pedana verticale posteriore dietro i talloni e doppi rulli imbottiti superiori che bloccano saldamente i tendini d'Achille.

## 21. Meadows Row: bilanciere perpendicolare e presa diretta sul manicotto spesso (`Meadows Landmine`)
- **Errore osservato**: Su `ex_meadows_row_bil`, era stato usato `kind: 'tbar_row'` parallelo al busto con maniglia a V, invece della tecnica reale di John Meadows.
- **Regola obbligatoria**: Nel Meadows Row, il perno landmine va posizionato **lateralmente/perpendicolarmente** rispetto all'atleta (`kind: 'meadows_landmine'`), con posizione sfalsata (piede controlaterale avanti e avambraccio non lavorante appoggiato sulla coscia anteriore), dischi compatti da 10 kg caricati internamente rispetto alla mano e **presa prona diretta sul manicotto cilindrico spesso da 50 mm** dell'estremità del bilanciere (senza alcuna maniglia a V).

## 22. Parametro `floorY` di `solveSymmetricLegs` (`Never Pass Toe-Out as 4th Arg`)
- **Errore osservato**: Su `ex_squat_zercher_bil` e `ex_hack_squat_inverso_smith`, passare `0.16` o `0.10` come 4° argomento di `solveSymmetricLegs(..., floorY)` sollevava talloni e punte **sopra la caviglia (`y = 0.06`)**, torcendo/spezzando visivamente la tibia.
- **Regola obbligatoria**: Il 4° argomento di `solveSymmetricLegs(hips, ankles, kneePole, floorY = 0)` è **sempre** la quota del pavimento (`0` per tutti gli esercizi in piedi a terra). Verificare sempre che `footHeels.y < ankles.y` negli esercizi in piedi.

## 23. Bilanciere al Multipower dietro le spalle/trapezi (`Smith Upper-Trap Bar Placement`)
- **Errore osservato**: Su `ex_calf_raise_monopodalico_smith` e `ex_good_morning_smith`, posizionare il bilanciere a `shoulders.x - 0.02, shoulders.y + 0.05` collideva con il collo, spingendo il correttore automatico a spostarlo `+16 cm` davanti al viso.
- **Regola obbligatoria**: Per Calf Raise, Squat e Good Morning al Multipower, posizionare il bilanciere **dietro il collo sui trapezi superiori** lungo la normale dorsale del busto (`neckBase.x - cos(lean)*0.115` o `neckBase.x - 0.08, neckBase.y - 0.02` in posizione eretta), con `barX` costante lungo le guide verticali del Multipower.

## 24. Curl Concentrato: tricipite/gomito realmente appoggiato sull'interno coscia (`Concentration Curl Thigh Brace`)
- **Errore osservato**: Su `ex_curl_concentrato_cavo`, con soli `22°` di inclinazione del busto il gomito lavorante fluttuava a mezz'aria `24 cm` sopra la coscia.
- **Regola obbligatoria**: Nel Curl Concentrato seduto (manubrio o cavo), inclinare profondamente il busto in avanti (`~56°–58°`) con gambe divaricate, ancorando fisicamente il lato posteriore del **braccio/gomito lavorante contro la faccia interna della coscia distale** (distanza centro-asse `~12 cm`, a contatto anatomico senza compenetrazione) e appoggiando l'altra mano sulla coscia opposta.

## 25. Zercher Squat: tangenza geometrica esatta nella piega del gomito (`Elbow-Crook Bisector Tangency`)
- **Errore osservato**: Su `ex_squat_zercher_bil`, posizionare il bilanciere a `elbows + (0.03, 0.03)` con gomiti chiusi a `~47°` faceva trapassare gli avambracci e i bicipiti dall'asta.
- **Regola obbligatoria**: Quando il bilanciere poggia nella piega del gomito (Zercher Squat / Zercher Hold), aprire l'angolo del gomito a **`~75°`** con avambracci inclinati avanti-alto e calcolare `barCenter` lungo la **bisettrice geometrica XY** della V omero-avambraccio a distanza `(r_arm + r_bar) / sin(halfAngle)` (`~6.0–6.4 cm` dai segmenti), ottenendo contatto tangente pulito e 0 mm di compenetrazione.

## 26. Curl Concentrato al Cavo: orientamento obliquo a 45° per tensione in allungamento (`45° Oblique Cable Line`)
- **Errore osservato**: Su `ex_curl_concentrato_cavo`, con la carrucola esattamente frontale in linea col braccio, a gomito esteso il cavo era quasi parallelo all'avambraccio (braccio di momento quasi nullo in allungamento).
- **Regola obbligatoria**: Nei curl al cavo concentrati o monolaterali, orientare la linea di trazione a **`~45°` obliqui** rispetto al piano sagittale del manichino (carrucola diagonale avanti-lato libero, priva di interferenze con le gambe), garantendo un angolo avambraccio-cavo di `~75°–90°` già in pieno allungamento e tensione continua fino al picco di contrazione.

## 27. Orientamento obbligatorio Testa `+X` / Piedi `-X` per pose `supine` e `prone` (`Renderer Torso & Shin Normals`)
- **Errore osservato**: Su `ex_crunch_gambe_90_corpo`, posizionare la testa a `-X` in modalità `supine` ribaltava `_torsoAnt.y = _torsoUp.x < 0` (manichino a faccia in giù e ginocchia invertite). Su `ex_iperestensioni_inversa_panca`, il segno invertito di `shAnt` puntava i piedi verso il soffitto capovolgendo i polpacci di 180°.
- **Regola obbligatoria**: Il renderer `anatomyAtlas3d.ts` calcola `_torsoAnt = (-up.y, +up.x)` per `supine` e `(+up.y, -up.x)` per `prone`. Pertanto **ogni** esercizio `supine` (panca piana, crunch, dead bug) o `prone` (reverse hyper, leg curl sdraiato) **deve** avere la testa verso **`+X`** e gambe/piedi verso **`-X`**. Per gambe prone dirette a `-X`, la normale anteriore della tibia è **`(-shDir.y, +shDir.x, 0)`** (punte verso il basso `-Y`). Verificato automaticamente dai nuovi Check 14 e 15 dell'audit.

## 28. Flessione gomito realistica (`>= 35°`) e Panca Scott dedicata (`kind: 'preacher'`)
- **Errore osservato**: Su `ex_curl_concentrato_cavo` (`7°`) e `ex_curl_martello_cavo_unilaterale` (`24°`), l'avambraccio collassava dentro il bicipite al picco del curl; su `ex_curl_panca_scott_cavo` era stata usata una `chest_pad` prona invece della panca Scott seduta.
- **Regola obbligatoria**: Non superare mai una chiusura del gomito inferiore a **`35°–45°`** nei curl (verificato dal nuovo Check 16 dell'audit) e utilizzare sempre `bench: { kind: 'preacher' }` con atleta seduto (`orientation: 'upright'`) per tutte le varianti di Curl su Panca Scott (bilanciere, manubri o cavo basso).

## 29. Crunch a terra fisiologicamente possibili (`Human Floor Crunch C-Curl`)
- **Errore osservato**: Su `ex_crunch_gambe_90_corpo`, inclinare l'intero busto rigido a `46°` (`headPitchRad = 84°`) sollevava tutta la schiena di 33 cm a mezz'aria senza alcun fermo ai piedi — fisicamente impossibile per un essere umano — e piegava il collo quasi in verticale.
- **Regola obbligatoria**: Su tutti i crunch a terra (`ex_crunch_gambe_90_corpo`, `ex_bicycle_crunch_corpo`):
  - Mantenere il bacino e la zona lombare incollati al tappetino (`pelvis.y = 0.11`), limitando l'inclinazione della corda dorsale a **`3° → 22°`** con accorciamento `SEG.torso → SEG.torso * 0.86` e curvature `lumbarCurv <= 0.075`, `thoracicCurv <= 0.145` (~15 cm di distacco reale delle scapole).
  - Mantenere la curva cervicale naturale (`headPitchRad <= 48°–52°`), evitando di spezzare il mento in verticale.

## 30. Alzate laterali bilaterali ai cavi bassi: incrocio obbligatorio (`Cross-Body Monotonic Cable Tension`)
- **Errore osservato**: Su `ex_alzate_laterali_cavo_incrociato`, collegare la carrucola sinistra alla mano sinistra e la destra alla mano destra faceva accorciare il cavo nella prima metà dell'abduzione (tensione invertita).
- **Regola obbligatoria**: Nelle alzate laterali bilaterali tra due torri basse, **incrociare sempre i cavi** davanti alle cosce (`tower z = -0.96 → wrists.right`, `tower z = +0.96 → wrists.left`, con `towerX ≈ +0.44` davanti al corpo) verificando che la lunghezza del cavo cresca monotonicamente dal basso al picco (`ΔL > 0` su ogni sotto-intervallo).

## 31. Panca declinata (`thigh/bench clearance`) e Piegamenti inclinati su panca (`Straight Plank`)
- **Errori osservati**:
  - Su `ex_panca_declinata_smith` e `ex_crunch_declinata`, una panca declinata troppo lunga (`seatLength = 1.24`, `seatCenter.x = 0.02`) faceva compenetrare la coscia nello spigolo alto della panca (`5.8–7.6 cm`).
  - Su `ex_pushup_inclinati_panca`, una discesa troppo profonda (`18°`) faceva entrare il torace nella panca (`5.6 cm`) mentre le gambe rimanevano piegate a `145°`.
- **Regole obbligatorie**:
  - Su panca declinata (`kind: 'decline'`), usare `seatCenter.x ≈ +0.10`, `seatLength ≈ 1.04 m` e `pelvis` sul bordo superiore (`x ≈ -0.22`, `+0.125 * padUp`), così le cosce scavalcano pulite il bordo senza collisioni.
  - Sui piegamenti inclinati su panca, mantenere le gambe in plank quasi rettilineo (`knee >= 164°`), mani sul bordo anteriore e discesa fino a sfiorare la panca (`plankDeg: 42° → 24°`, lockout gomiti `~160°`).

## 32. Rematore Landmine Unilaterale Parallelo: perno sempre dietro l'atleta (`Rear-Pivot Iliac Lat Arc`)
- **Errore osservato**: Su `ex_rematore_landmine_singolo`, posizionare il perno del landmine davanti all'atleta (`+X`) faceva descrivere all'asta un arco in salita verso l'avanti, lontano dal fianco/anca.
- **Regola obbligatoria**: Nel rematore landmine unilaterale parallelo, l'atleta deve sempre posizionarsi **di spalle al perno** (`pivotPos.x ≈ -1.26` dietro l'atleta, lato esterno all'anca lavorante `z ≈ +0.30`): in questo modo l'arco circolare dell'estremità anteriore guida naturalmente la mano **in alto e indietro** direttamente verso la tasca dell'anca lungo le fibre del gran dorsale.


