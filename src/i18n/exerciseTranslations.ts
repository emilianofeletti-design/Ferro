import { getBuiltInExerciseMistakes } from '../data/exerciseMistakes';
import { EXTRA_BUNDLE_MAP } from '../data/exercisesExtra';
import type { Exercise } from '../types/gym';
import type { Language } from './translations';

interface ExerciseLocaleEntry {
  name: string;
  setup: string;
  execution: string;
  cues: string;
}

const EXERCISE_I18N: Record<Exclude<Language, 'it'>, Record<string, ExerciseLocaleEntry>> = {
  en: {
    ex_panca_piana_bil: {
      name: 'Flat Barbell Bench Press',
      setup: 'Eyes under the bar, scapulae retracted and depressed, natural thoracic arch, feet firmly planted for leg drive.',
      execution: 'Lower under control (2–3s) to the lower sternum with elbows at 45°–60°. Brief pause on the chest and press in a slight J-curve.',
      cues: 'Peak mechanical tension in the lengthened bottom position. Avoid bouncing off the chest or losing shoulder depression.',
    },
    ex_spinte_inclinata_man: {
      name: '30° Incline Dumbbell Press',
      setup: 'Set bench to 30° to target upper clavicular pec fibers without excessive front delt takeover. Stack wrists over elbows.',
      execution: 'Lower deeply into a full upper-chest stretch with vertical forearms, then press smoothly with slight convergence.',
      cues: 'Peak load in the lengthened stretch; avoid excessive lower-back arching that flattens the press angle.',
    },
    ex_croci_cavi_bassi: {
      name: 'High-to-Low Cable Chest Fly',
      setup: 'Set pulleys high above shoulder height, staggered stance, 15° forward torso lean with chest proud.',
      execution: 'With a soft fixed elbow bend, sweep arms down and inward to converge in front of the lower sternum. Hold 1s at peak contraction.',
      cues: 'High-to-low line of pull biases lower sternal pec fibers with peak tension in the shortened range. Avoid turning it into a press.',
    },
    ex_chest_press_convergente: {
      name: 'Converging Machine Chest Press',
      setup: 'Adjust seat so handles align with mid-sternum. Brace upper back and hips firmly against the pad.',
      execution: 'Press smoothly through the converging arc to near lockout, then control a 3-second eccentric into full stretch.',
      cues: 'High external stability makes it ideal for high-intensity sets (0–1 RIR) with low systemic fatigue.',
    },
    ex_dip_parallele: {
      name: 'Parallel Bar Dips (Chest Focus)',
      setup: 'Grip slightly wider than shoulders, lean torso forward ~25°–30°, bring knees slightly ahead.',
      execution: 'Descend under control until shoulders drop just below elbow level within comfortable mobility, then press forcefully.',
      cues: 'Powerful lengthened-position stimulus; prevent shoulders from rolling forward at the bottom.',
    },
    ex_trazioni_prone: {
      name: 'Pronated Pull-Ups',
      setup: 'Overhand grip ~1.2× shoulder width. Start from an active dead hang by depressing scapulae before pulling.',
      execution: 'Drive elbows down toward your ribs until chest approaches the bar. Lower slowly (2–3s) to a full lat stretch.',
      cues: 'Highest mechanical tension in the lengthened half. Avoid kipping or leg swing.',
    },
    ex_lat_machine_neutra: {
      name: 'Close Neutral-Grip Lat Pulldown',
      setup: 'Lock thighs tightly under pads, torso nearly upright with mild thoracic extension, shoulder-width neutral grip.',
      execution: 'Pull elbows down toward your pockets along the sagittal plane. Let scapulae elevate fully at the top to stretch lats.',
      cues: 'Think "pull with your elbows" rather than your hands to minimize premature biceps fatigue.',
    },
    ex_rematore_bilanciere: {
      name: 'Bent-Over Barbell Row',
      setup: 'Solid hip hinge with torso at 30°–45°, neutral spine, braced core, overhand grip just outside shoulders.',
      execution: 'Row the bar toward the lower sternum/navel while forcefully retracting scapulae at the top. Control the descent.',
      cues: 'Longest lever arm at the top (shortened rhomboids and mid-traps). Keep hips steady.',
    },
    ex_rematore_chest_supported: {
      name: 'Chest-Supported T-Bar / Machine Row',
      setup: 'Rest sternum on the pad leaving shoulders free to fully protract and retract. Wide grip targets upper back.',
      execution: 'Initiate by retracting scapulae and pulling elbows at 45°–60°. Pause briefly at peak squeeze, then protract on the eccentric.',
      cues: 'Removes lower-back fatigue so you can push upper-back muscles close to technical failure.',
    },
    ex_pulley_basso_singolo: {
      name: 'Single-Arm Cable Row (Lat Focus)',
      setup: 'Sit or kneel aligned with the cable line using a single handle. Keep elbow tucked close to the side.',
      execution: 'Pull along the lat fiber line stopping elbow at the torso midline, then reach forward for a deep stretch.',
      cues: 'Excellent for correcting side-to-side imbalances and loading lats in the stretched range.',
    },
    ex_pullover_cavo_corda: {
      name: 'Cable Straight-Arm Pullover',
      setup: 'High pulley, two steps back, 45° hip hinge with flat back and arms extended overhead.',
      execution: 'Extend shoulders in a clean arc down to the thighs with locked soft elbows, then return slowly into full overhead stretch.',
      cues: 'Isolates shoulder extension without biceps becoming the limiting factor.',
    },
    ex_military_press_bil: {
      name: 'Standing Barbell Overhead Press',
      setup: 'Bar resting on front delts, grip just outside shoulders, elbows slightly ahead of the bar, glutes and abs braced.',
      execution: 'Press vertically clearing the chin slightly back, then bring head through once the bar passes the forehead.',
      cues: 'Highest torque at the bottom; keep glutes tight to prevent lower-back hyperextension.',
    },
    ex_lento_manubri_seduto: {
      name: 'Seated Dumbbell Shoulder Press',
      setup: 'Set bench to 75°–80° and keep elbows ~30° forward in the scapular plane for joint health.',
      execution: 'Lower dumbbells to ear/shoulder height with vertical forearms, then press smoothly overhead.',
      cues: 'Scapular plane protects the rotator cuff while maximizing front delt force production.',
    },
    ex_alzate_laterali_cavo: {
      name: 'Wrist-Height Cable Lateral Raise',
      setup: 'Set pulley to hip/wrist height so peak tension starts immediately in the lengthened bottom position.',
      execution: 'Abduct arm in the scapular plane (~30° forward) reaching out away from the body to shoulder height.',
      cues: 'Superior lengthened tension curve compared to free dumbbells.',
    },
    ex_alzate_laterali_man: {
      name: 'Dumbbell Lateral Raise',
      setup: 'Standing or seated with slight torso lean, dumbbells at sides, shoulders depressed.',
      execution: 'Raise dumbbells in the scapular plane leading with elbows up to 90°, pause briefly at top, lower slowly.',
      cues: 'Peak load in the fully shortened position at 90°. Pairs great with cable lateral raises.',
    },
    ex_face_pull_cavo: {
      name: 'Rope Cable Face Pull',
      setup: 'Pulley at face height, hold rope with thumbs pointing back toward you.',
      execution: 'Pull rope apart toward forehead/ears while externally rotating shoulders so wrists finish behind elbows.',
      cues: 'Moderate load and strict control in the shortened range; great for rear delts and shoulder health.',
    },
    ex_reverse_pec_deck: {
      name: 'Reverse Pec Deck Fly',
      setup: 'Chest flush against the pad, neutral grip, arms extended at shoulder height.',
      execution: 'Sweep arms horizontally outward and back without aggressively pinching shoulder blades together.',
      cues: 'Stop once arms align with the torso to keep tension on rear delts rather than traps.',
    },
    ex_back_squat_bil: {
      name: 'High-Bar Barbell Back Squat',
      setup: 'Bar high on traps, shoulder-width stance with toes turned out 15°–25°. Deep diaphragmatic brace.',
      execution: 'Break at knees and hips together keeping torso upright and balance over mid-foot. Squat below parallel and drive up.',
      cues: 'Massive mechanical tension in the fully lengthened bottom position for quads and glutes.',
    },
    ex_hack_squat: {
      name: 'Machine Hack Squat',
      setup: 'Back and pelvis locked against the pad, feet placed mid-to-low on the platform to maximize knee flexion.',
      execution: 'Lower slowly (3s) to full knee flexion without heels lifting or pelvis tucking, then drive explosively.',
      cues: 'Premier lengthened-range hypertrophy movement for quads thanks to total stability.',
    },
    ex_leg_press_45: {
      name: '45° Leg Press',
      setup: 'Feet low and hip-width on the sled; pull yourself down into the seat handles to anchor the pelvis.',
      execution: 'Lower to maximum depth right before the sacrum lifts off the pad, then press smoothly without hyperextending knees.',
      cues: 'Track knees cleanly over the second/third toe throughout the rep.',
    },
    ex_bulgarian_split_squat: {
      name: 'Dumbbell Bulgarian Split Squat',
      setup: 'Rear instep resting on a knee-height bench, medium stride for quads or slightly longer with torso lean for glutes.',
      execution: 'Drop rear knee straight toward the floor while the front knee travels forward stably. Drive through the full front foot.',
      cues: 'Huge stretched stimulus for quads and glutes with minimal axial spinal fatigue.',
    },
    ex_leg_extension: {
      name: 'Seated Leg Extension',
      setup: 'Align knee joint axis with the machine cam pivot, slightly reclined backrest to pre-stretch rectus femoris.',
      execution: 'Extend knees fully with control, hold a 1-second peak contraction at the top, and lower in 2–3 seconds.',
      cues: 'Uniquely loads the quads and rectus femoris in full shortening.',
    },
    ex_stacco_rumeno_bil: {
      name: 'Barbell Romanian Deadlift (RDL)',
      setup: 'Bar against thighs, soft 15° knee bend kept fixed, lats tight to keep bar over mid-foot.',
      execution: 'Push hips straight back horizontally with a neutral spine until hips stop traveling backward, then drive hips forward.',
      cues: 'Top-tier lengthened-range hamstring stimulus. Never round the lower back to chase extra depth.',
    },
    ex_stacco_terra_conv: {
      name: 'Conventional Barbell Deadlift',
      setup: 'Bar over mid-foot, shins 2–3 cm from bar, grip just outside legs, pull slack out of the bar engaging lats.',
      execution: 'Push the floor away maintaining back angle past the knees, then lock out by driving hips into the bar.',
      cues: 'High systemic stimulus; schedule generous rest intervals (180–240s).',
    },
    ex_seated_leg_curl: {
      name: 'Seated Leg Curl',
      setup: '90° flexed hip pre-stretches biarticular hamstrings (Maeo et al., 2021). Lock thigh pad down firmly.',
      execution: 'Curl heels smoothly underneath the seat, pause briefly, and control the return to full knee extension.',
      cues: 'Superior hamstring hypertrophy stimulus due to loading at longer muscle lengths.',
    },
    ex_lying_leg_curl: {
      name: 'Lying Leg Curl',
      setup: 'Angled bench, press hips down firmly into the pad by squeezing glutes so pelvis stays anchored.',
      execution: 'Curl pad smoothly toward glutes without arching the lower back, then lower under full control.',
      cues: 'Emphasizes the shortened range and short head of the biceps femoris.',
    },
    ex_hip_thrust_bil: {
      name: 'Barbell Hip Thrust',
      setup: 'Lower scapulae across a stable bench, padded bar over hip crease, vertical shins at top lockout.',
      execution: 'Drive through heels to full hip extension forming a straight shoulder-hip-knee line with slight posterior pelvic tilt.',
      cues: 'Peak glute loading in full shortening. Keep chin tucked to avoid lumbar hyperextension.',
    },
    ex_standing_calf_raise: {
      name: 'Standing Calf Raise',
      setup: 'Balls of feet stable on platform, knees nearly straight to maximize gastrocnemius recruitment.',
      execution: 'Drop into a deep stretch and PAUSE 2 SECONDS at the bottom to remove Achilles tendon bounce, then press to full plantarflexion.',
      cues: 'Pause and lengthened-range tension maximize gastrocnemius hypertrophy.',
    },
    ex_seated_calf_raise: {
      name: 'Seated Calf Raise (Soleus Focus)',
      setup: 'Seated with knees at 90° and pad positioned right above the knees.',
      execution: 'Perform deep dorsiflexion with a 1–2s stretch pause at the bottom, then press smoothly to peak contraction.',
      cues: 'Bent knee reduces gastrocnemius contribution, isolating the soleus.',
    },
    ex_curl_inclinata_man: {
      name: '45° Incline Dumbbell Curl',
      setup: 'Backrest at 45°–60°, shoulders anchored back with arms hanging behind torso to pre-stretch the long head.',
      execution: 'Flex elbows keeping upper arms pinned behind the body with full wrist supination. Lower all the way down.',
      cues: 'High tension in the stretched position; use controlled loads without swinging elbows forward.',
    },
    ex_curl_bayesian_cavo: {
      name: 'Bayesian Low-Cable Curl',
      setup: 'Facing away from a low pulley, step forward so the arm extends behind your torso under constant tension.',
      execution: 'Curl with shoulder locked behind the torso, squeeze at top, and return slowly into a deep stretch.',
      cues: 'Optimal lengthened-range resistance profile with zero dead zones.',
    },
    ex_curl_panca_scott: {
      name: 'EZ-Bar Preacher Curl',
      setup: 'Armpits seated over the top edge of the pad, triceps flat against the cushion to eliminate momentum.',
      execution: 'Lower under strict control to near full extension (peak load at bottom), then curl to ~100°–110°.',
      cues: 'Very high tension in the lengthened range; never drop the weight into the bottom.',
    },
    ex_hammer_curl_man: {
      name: 'Dumbbell Hammer Curl',
      setup: 'Standing or seated with dumbbells at sides and neutral thumbs-forward grip.',
      execution: 'Flex elbows keeping wrists neutral and elbows pinned at your sides; control the lowering phase.',
      cues: 'Strongly develops brachialis and brachioradialis for overall arm thickness.',
    },
    ex_french_press_cavo_overhead: {
      name: 'Overhead Cable Rope Triceps Extension',
      setup: 'Facing away from a waist-to-chest pulley, slight forward lean, arms elevated overhead to stretch the long head.',
      execution: 'Extend elbows cleanly to lockout, then allow forearms to fold deeply behind the head.',
      cues: 'Research (Maeo et al., 2022) shows substantially greater long-head hypertrophy from overhead stretch loading.',
    },
    ex_pushdown_cavo_barra: {
      name: 'Cable Triceps Pushdown (Bar / V-Bar)',
      setup: 'Facing high pulley, slight step back, elbows locked slightly in front of ribs, chest tall.',
      execution: 'Extend elbows forcefully to full triceps shortening, pause briefly, return just past 90° without moving upper arms.',
      cues: 'Great for lateral and medial heads in shortened range with low elbow joint stress.',
    },
    ex_skullcrusher_ez: {
      name: 'Flat Bench EZ-Bar French Press',
      setup: 'Lying flat, hold EZ-bar with medium grip and angle upper arms ~15° back past vertical for constant tension.',
      execution: 'Flex elbows lowering the bar behind the head (not onto the forehead) for full long-head stretch, then extend smoothly.',
      cues: 'Keep elbows steady and avoid flaring excessively outward.',
    },
    ex_cable_crunch: {
      name: 'Kneeling Rope Cable Crunch',
      setup: 'Kneeling in front of a high pulley, rope anchored beside neck/temples, hips fixed vertically over knees.',
      execution: 'Flex the thoracic and lumbar spine curling sternum toward pelvis while exhaling deeply.',
      cues: 'Easily overloadable abdominal movement; do not simply hinge at the hips sitting onto heels.',
    },
    ex_hanging_leg_raise: {
      name: 'Hanging Leg Raise',
      setup: 'Hanging from a pull-up bar with active shoulders to eliminate body swing.',
      execution: 'Raise legs while actively curling the pelvis upward (posterior pelvic tilt) in the top half, then lower under control.',
      cues: 'Without pelvic curl, hip flexors perform most of the work instead of the rectus abdominis.',
    },
  },
  es: {
    ex_panca_piana_bil: {
      name: 'Press de Banca Plano con Barra',
      setup: 'Ojos bajo la barra, escápulas retraídas y deprimidas, arco torácico natural y pies firmes para leg drive.',
      execution: 'Desciende controlado (2–3s) hasta la parte baja del esternón con codos a 45°–60°. Breve pausa y empuja en ligera curva J.',
      cues: 'Máxima tensión en elongación abajo. Evita rebotes sobre el pecho y no pierdas la retracción escapular.',
    },
    ex_spinte_inclinata_man: {
      name: 'Press Inclinado 30° con Mancuernas',
      setup: 'Banco a 30° para priorizar el haz clavicular sin sobrecargar el deltoides anterior. Muñecas alineadas sobre codos.',
      execution: 'Baja profundamente sintiendo estiramiento completo del pectoral superior y empuja convergiendo suavemente.',
      cues: 'Carga máxima en elongación; evita arquear en exceso la zona lumbar.',
    },
    ex_croci_cavi_bassi: {
      name: 'Aperturas en Polea Alta (High-to-Low)',
      setup: 'Poleas altas por encima de los hombros, paso escalonado y ligera inclinación de 15° con pecho abierto.',
      execution: 'Con codos semiflexionados fijos, aduce de arriba hacia abajo juntando las manos frente al esternón bajo. Mantén 1s de pico.',
      cues: 'La línea descendente enfatiza las fibras inferiores del pectoral con máxima tensión en acortamiento.',
    },
    ex_chest_press_convergente: {
      name: 'Press de Pecho Convergente en Máquina',
      setup: 'Ajusta el asiento para alinear los agarres con la línea media del esternón. Espalda pegada al respaldo.',
      execution: 'Empuja siguiendo el arco convergente hasta casi bloquear y controla 3 segundos de bajada.',
      cues: 'Alta estabilidad ideal para series intensas (RIR 0–1) con baja fatiga sistémica.',
    },
    ex_dip_parallele: {
      name: 'Fondos en Paralelas (Enfoque Pecho)',
      setup: 'Agarre algo más ancho que hombros, inclina el torso ~25°–30° hacia adelante.',
      execution: 'Baja controlado hasta que el hombro quede justo bajo el codo según tu movilidad y empuja firme.',
      cues: 'Gran estímulo en elongación; evita que los hombros se cierren hacia adelante abajo.',
    },
    ex_trazioni_prone: {
      name: 'Dominadas con Agarre Prono',
      setup: 'Agarre prono ~1.2× ancho de hombros. Inicia desde suspensión activa deprimiendo escápulas.',
      execution: 'Tira llevando codos hacia las costillas hasta acercar el pecho a la barra. Baja en 2–3s al estiramiento total.',
      cues: 'Máxima tensión en la mitad estirada. Evita impulsos con las piernas.',
    },
    ex_lat_machine_neutra: {
      name: 'Jalón al Pecho Agarre Neutro Estrecho',
      setup: 'Fija muslos bajo los rodillos, torso casi vertical, agarre neutro ancho de hombros.',
      execution: 'Lleva los codos hacia los bolsillos en plano sagital y deja subir escápulas arriba para estirar el dorsal.',
      cues: 'Piensa en tirar desde los codos para reducir la fatiga prematura del bíceps.',
    },
    ex_rematore_bilanciere: {
      name: 'Remo con Barra Inclinado',
      setup: 'Bisagra de cadera firme con torso a 30°–45°, columna neutra y abdomen en bracing.',
      execution: 'Rema hacia la parte baja del esternón retrayendo escápulas arriba. Controla la bajada.',
      cues: 'Máximo brazo de momento arriba (acortamiento de romboides y trapecio medio).',
    },
    ex_rematore_chest_supported: {
      name: 'Remo con Apoyo de Pecho (T-Bar / Máquina)',
      setup: 'Apoya el esternón en el cojín permitiendo protraer y retraer hombros completamente.',
      execution: 'Inicia retrayendo escápulas y tirando con codos a 45°–60°. Pausa breve arriba y estira al bajar.',
      cues: 'Elimina fatiga lumbar permitiendo trabajar la espalda media cerca del fallo.',
    },
    ex_pulley_basso_singolo: {
      name: 'Remo Unilateral en Polea (Enfoque Dorsal)',
      setup: 'Sentado o de rodillas alineado con la polea con agarre individual, codo pegado al costado.',
      execution: 'Tira a lo largo de las fibras del dorsal deteniendo el codo en la línea del tronco, luego estira adelante.',
      cues: 'Ideal para corregir asimetrías y estimular el dorsal en elongación.',
    },
    ex_pullover_cavo_corda: {
      name: 'Pullover en Polea Alta con Cuerda/Barra',
      setup: 'Polea alta, torso inclinado a 45° con espalda neutra y brazos extendidos arriba.',
      execution: 'Extiende hombros en arco hasta los muslos manteniendo codos casi bloqueados, vuelve lento al estiramiento.',
      cues: 'Aísla la extensión de hombro sin limitación del bíceps.',
    },
    ex_military_press_bil: {
      name: 'Press Militar de Pie con Barra',
      setup: 'Barra sobre deltoides anteriores, codos ligeramente delante, glúteos y abdomen firmes.',
      execution: 'Empuja verticalmente apartando ligeramente el mentón y bloquea sobre el centro del pie.',
      cues: 'Máximo torque abajo; contrae glúteos para evitar hiperextensión lumbar.',
    },
    ex_lento_manubri_seduto: {
      name: 'Press de Hombros Sentado con Mancuernas',
      setup: 'Respaldo a 75°–80° y codos ~30° adelante en el plano escapular.',
      execution: 'Baja mancuernas a la altura de las orejas con antebrazos verticales y empuja arriba.',
      cues: 'El plano escapular protege el manguito rotador y maximiza la fuerza.',
    },
    ex_alzate_laterali_cavo: {
      name: 'Elevaciones Laterales en Polea (Altura Muñeca)',
      setup: 'Polea a la altura de la cadera/muñeca para tener tensión máxima desde el inicio.',
      execution: 'Abduce el brazo en plano escapular (~30° adelante) alejando la mano hasta altura del hombro.',
      cues: 'Curva de tensión en elongación superior a las mancuernas libres.',
    },
    ex_alzate_laterali_man: {
      name: 'Elevaciones Laterales con Mancuernas',
      setup: 'De pie o sentado con ligera inclinación, hombros deprimidos.',
      execution: 'Eleva en plano escapular guiando con los codos hasta 90°, pausa breve y baja controlado.',
      cues: 'Pico de carga en acortamiento a 90°. Excelente junto con elevaciones en polea.',
    },
    ex_face_pull_cavo: {
      name: 'Face Pull en Polea con Cuerda',
      setup: 'Polea a la altura de la cara, pulgares apuntando hacia atrás.',
      execution: 'Tira separando la cuerda hacia la frente rotando externamente hombros al final.',
      cues: 'Control estricto en acortamiento; ideal para deltoides posterior y salud escapular.',
    },
    ex_reverse_pec_deck: {
      name: 'Aperturas Posteriores en Pec Deck Inversa',
      setup: 'Pecho apoyado, agarre neutro con brazos extendidos a la altura de los hombros.',
      execution: 'Abre horizontalmente hacia atrás sin apretar en exceso las escápulas.',
      cues: 'Detente cuando los brazos se alineen con el torso para aislar deltoides posterior.',
    },
    ex_back_squat_bil: {
      name: 'Sentadilla Trasera con Barra (High Bar)',
      setup: 'Barra alta sobre trapecios, pies ancho de hombros con puntas 15°–25° afuera y bracing fuerte.',
      execution: 'Flexiona rodillas y caderas a la vez bajando bajo el paralelo con peso en mediopié y sube firme.',
      cues: 'Altísima tensión mecánica en elongación profunda para cuádriceps y glúteos.',
    },
    ex_hack_squat: {
      name: 'Hack Squat en Máquina',
      setup: 'Espalda y pelvis pegadas al respaldo, pies en zona media-baja para máxima flexión de rodilla.',
      execution: 'Baja en 3s hasta flexión máxima sin despegar talones ni sacro, luego empuja potente.',
      cues: 'Uno de los mejores estímulos hipertróficos en elongación para cuádriceps.',
    },
    ex_leg_press_45: {
      name: 'Prensa de Piernas 45°',
      setup: 'Pies bajos y ancho de cadera; sujeta fuerte los agarres para fijar la pelvis al asiento.',
      execution: 'Baja hasta justo antes de que se levante el sacro y empuja sin hiperextender rodillas.',
      cues: 'Alinea las rodillas con los dedos del pie durante todo el recorrido.',
    },
    ex_bulgarian_split_squat: {
      name: 'Sentadilla Búlgara con Mancuernas',
      setup: 'Empeine trasero sobre banco a altura de rodilla, zancada media para cuádriceps o algo más larga para glúteo.',
      execution: 'Desciende verticalmente llevando la rodilla trasera hacia el suelo y sube con todo el pie delantero.',
      cues: 'Gran estiramiento bajo carga con baja fatiga axial en columna.',
    },
    ex_leg_extension: {
      name: 'Extensión de Cuádriceps en Máquina',
      setup: 'Alinea la rodilla con el eje de la máquina, respaldo ligeramente reclinado para estirar el recto femoral.',
      execution: 'Extiende completamente con pausa de 1s arriba y baja en 2–3 segundos.',
      cues: 'Carga al máximo el recto femoral y vastos en acortamiento total.',
    },
    ex_stacco_rumeno_bil: {
      name: 'Peso Muerto Rumano (RDL) con Barra',
      setup: 'Barra pegada a muslos, rodillas semiflexionadas fijas (15°) y dorsales activos.',
      execution: 'Empuja la cadera hacia atrás horizontalmente con espalda neutra hasta su límite y extiende fuerte.',
      cues: 'Estímulo excepcional en elongación para isquiotibiales sin redondear la lumbar.',
    },
    ex_stacco_terra_conv: {
      name: 'Peso Muerto Convencional',
      setup: 'Barra sobre mediopié, espinillas a 2–3 cm, quita la holgura de la barra activando dorsales.',
      execution: 'Empuja el suelo manteniendo el ángulo de espalda hasta pasar rodillas y bloquea con cadera.',
      cues: 'Alto estímulo sistémico; programa descansos amplios (180–240s).',
    },
    ex_seated_leg_curl: {
      name: 'Curl Femoral Sentado',
      setup: 'Cadera flexionada a 90° pre-estira los isquiotibiales biarticulares (Maeo et al., 2021). Fija bien el rodillo.',
      execution: 'Flexiona rodillas llevando talones bajo el asiento, pausa breve y vuelve controlado a extensión total.',
      cues: 'Superior para hipertrofia femoral gracias a la mayor longitud muscular bajo carga.',
    },
    ex_lying_leg_curl: {
      name: 'Curl Femoral Tumbado',
      setup: 'Cadera presionada firmemente contra el banco contrayendo glúteos para evitar arqueo lumbar.',
      execution: 'Flexiona rodillas hacia glúteos con control y desciende suavemente.',
      cues: 'Enfatiza el acortamiento y la cabeza corta del bíceps femoral.',
    },
    ex_hip_thrust_bil: {
      name: 'Hip Thrust con Barra',
      setup: 'Escápulas bajas en banco estable, barra acolchada en cadera, tibias verticales arriba.',
      execution: 'Empuja con talones extendiendo completamente la cadera con leve retroversión pélvica.',
      cues: 'Máxima carga de glúteos en acortamiento. Mantén el mentón recogido.',
    },
    ex_standing_calf_raise: {
      name: 'Elevación de Talones de Pie (Gemelos)',
      setup: 'Antepiés firmes, rodillas casi extendidas para priorizar el gastrocnemio.',
      execution: 'Baja al máximo estiramiento con PAUSA DE 2 SEGUNDOS abajo para eliminar rebote tendinoso y sube completo.',
      cues: 'La pausa en elongación maximiza la hipertrofia del gastrocnemio.',
    },
    ex_seated_calf_raise: {
      name: 'Elevación de Talones Sentado (Sóleo)',
      setup: 'Sentado con rodillas a 90° y almohadilla justo encima de rodillas.',
      execution: 'Dorsiflexión profunda con pausa de 1–2s abajo y sube a máxima contracción.',
      cues: 'Con la rodilla flexionada se aísla eficazmente el sóleo.',
    },
    ex_curl_inclinata_man: {
      name: 'Curl Inclinado 45° con Mancuernas',
      setup: 'Respaldo a 45°–60°, brazos perpendiculares detrás del torso para estirar la cabeza larga.',
      execution: 'Flexiona codos manteniéndolos atrás con supinación completa y baja al estiramiento total.',
      cues: 'Gran tensión en elongación; evita adelantar los codos.',
    },
    ex_curl_bayesian_cavo: {
      name: 'Curl Bayesiano en Polea Baja',
      setup: 'De espaldas a la polea baja, un paso adelante con el brazo extendido detrás del tronco.',
      execution: 'Flexiona el codo manteniendo el hombro estable atrás y regresa lento al estiramiento.',
      cues: 'Curva de resistencia ideal en elongación sin puntos muertos.',
    },
    ex_curl_panca_scott: {
      name: 'Curl Predicador (Banco Scott con Barra EZ)',
      setup: 'Axilas bien apoyadas en el borde superior, tríceps firmes sobre el cojín.',
      execution: 'Desciende controlado hasta casi extensión total (máxima carga abajo) y flexiona hasta ~100°–110°.',
      cues: 'Altísima tensión en elongación; no dejes caer el peso abajo.',
    },
    ex_hammer_curl_man: {
      name: 'Curl Martillo con Mancuernas',
      setup: 'De pie o sentado con agarre neutro (pulgares al frente).',
      execution: 'Flexiona codos fijos a los costados controlando la bajada sin balanceo.',
      cues: 'Desarrolla intensamente braquial y braquiorradial.',
    },
    ex_french_press_cavo_overhead: {
      name: 'Extensión de Tríceps Sobre Cabeza en Polea',
      setup: 'De espaldas a la polea a altura media, brazos sobre la cabeza para estirar la cabeza larga.',
      execution: 'Extiende codos completamente y deja flexionar detrás de la nuca al máximo estiramiento.',
      cues: 'Estudios muestran notablemente mayor hipertrofia de cabeza larga con carga en estiramiento.',
    },
    ex_pushdown_cavo_barra: {
      name: 'Extensión de Tríceps en Polea Alta (Barra)',
      setup: 'Frente a polea alta, codos fijos delante de costillas, pecho alto.',
      execution: 'Extiende codos hasta acortamiento completo, pausa breve y sube justo sobre 90°.',
      cues: 'Excelente para cabezas lateral y medial con bajo estrés articular.',
    },
    ex_skullcrusher_ez: {
      name: 'Press Francés en Banco Plano (Barra EZ)',
      setup: 'Tumbado, inclina brazos ~15° atrás respecto a la vertical para tensión continua.',
      execution: 'Flexiona codos llevando la barra detrás de la cabeza y extiende de forma fluida.',
      cues: 'Mantén los codos estables evitando abrirlos en exceso.',
    },
    ex_cable_crunch: {
      name: 'Crunch Abdominal en Polea de Rodillas',
      setup: 'De rodillas frente a polea alta, cuerda junto al cuello y cadera fija sobre rodillas.',
      execution: 'Flexiona la columna acercando el esternón al pubis mientras exhalas profundamente.',
      cues: 'Abdominal fácilmente sobrecargable; no te sientes sobre los talones.',
    },
    ex_hanging_leg_raise: {
      name: 'Elevación de Piernas Colgado',
      setup: 'Colgado de la barra con hombros activos para eliminar el balanceo.',
      execution: 'Eleva las piernas rotando activamente la pelvis arriba y baja controlado.',
      cues: 'Sin retroversión pélvica solo trabajan los flexores de cadera.',
    },
  },
  fr: {
    ex_panca_piana_bil: {
      name: 'Développé Couché Barre',
      setup: 'Yeux sous la barre, omoplates serrées et abaissées, cambrure thoracique naturelle, pieds ancrés pour le leg drive.',
      execution: 'Descendez sous contrôle (2–3s) sur le bas du sternum, coudes à 45°–60°. Courte pause et poussez en légère courbe en J.',
      cues: 'Pic de tension en bas en étirement. Évitez tout rebond sur la poitrine.',
    },
    ex_spinte_inclinata_man: {
      name: 'Développé Incliné 30° Haltères',
      setup: 'Banc à 30° pour cibler le faisceau claviculaire sans surcharge des épaules. Poignets au-dessus des coudes.',
      execution: 'Descendez profondément en étirement complet du haut des pectoraux, puis poussez en convergeant légèrement.',
      cues: 'Charge maximale en étirement ; évitez de trop cambrer le bas du dos.',
    },
    ex_croci_cavi_bassi: {
      name: 'Écartés Poulie Haute (Haut vers Bas)',
      setup: 'Poulies hautes au-dessus des épaules, appui décalé, buste penché à 15° avec poitrine ouverte.',
      execution: 'Coudes légèrement fléchis et fixes, rapprochez les bras de haut en bas devant le bas du sternum avec 1s de pic.',
      cues: 'La trajectoire descendante cible les fibres inférieures des pectoraux avec tension maximale en raccourcissement.',
    },
    ex_chest_press_convergente: {
      name: 'Chest Press Convergente Machine',
      setup: 'Réglez le siège pour aligner les poignées avec le milieu du sternum. Dos plaqué.',
      execution: 'Poussez le long de l’arc convergent puis contrôlez une descente de 3 secondes.',
      cues: 'Stabilité élevée idéale pour les séries intenses (RIR 0–1) à faible fatigue nerveuse.',
    },
    ex_dip_parallele: {
      name: 'Dips aux Barres Parallèles (Focus Pecs)',
      setup: 'Prise légèrement plus large que les épaules, buste incliné à ~25°–30° vers l’avant.',
      execution: 'Descendez sous contrôle jusqu’à ce que l’épaule passe juste sous le coude, puis poussez.',
      cues: 'Fort stimulus en étirement ; évitez l’enroulement des épaules en bas.',
    },
    ex_trazioni_prone: {
      name: 'Tractions Pronation',
      setup: 'Prise pronation ~1.2× largeur d’épaules. Départ en suspension active en abaissant les omoplates.',
      execution: 'Tirez les coudes vers les côtes jusqu’à la poitrine, puis descendez lentement (2–3s) en étirement total.',
      cues: 'Tension maximale dans la moitié étirée. Évitez le balancement des jambes.',
    },
    ex_lat_machine_neutra: {
      name: 'Tirage Vertical Prise Neutre Serrée',
      setup: 'Cuisses calées, buste quasi vertical, prise neutre largeur d’épaules.',
      execution: 'Ramenez les coudes vers les hanches dans le plan sagittal et laissez monter les omoplates en haut.',
      cues: 'Tirez par les coudes pour limiter la fatigue prématurée des biceps.',
    },
    ex_rematore_bilanciere: {
      name: 'Rowing Barre Buste Penché',
      setup: 'Charnière de hanche solide, buste à 30°–45°, dos neutre et gainage ferme.',
      execution: 'Tirez la barre vers le bas du sternum en serrant les omoplates, puis contrôlez la descente.',
      cues: 'Bras de levier maximal en haut (raccourcissement des trapèzes moyens et rhomboïdes).',
    },
    ex_rematore_chest_supported: {
      name: 'Rowing Appui Ventral (T-Bar / Machine)',
      setup: 'Sternum sur le support en laissant les épaules libres de s’étirer et de se rétracter.',
      execution: 'Initiez par la rétraction scapulaire, coudes à 45°–60°, pause 1s en haut puis étirement contrôlé.',
      cues: 'Supprime la fatigue lombaire pour pousser le haut du dos proche de l’échec.',
    },
    ex_pulley_basso_singolo: {
      name: 'Tirage Unilatéral Poulie (Focus Grand Dorsal)',
      setup: 'Assis ou à genoux aligné avec le câble, poignée simple, coude proche du flanc.',
      execution: 'Tirez dans l’axe des fibres du dorsal jusqu’au buste, puis étirez complètement vers l’avant.',
      cues: 'Excellent pour corriger les asymétries et charger le dorsal en étirement.',
    },
    ex_pullover_cavo_corda: {
      name: 'Pullover Poulie Haute (Corde / Barre)',
      setup: 'Poulie haute, buste penché à 45° dos plat, bras tendus au-dessus de la tête.',
      execution: 'Amenez la barre en arc jusqu’aux cuisses coudes fixes, puis remontez lentement en étirement.',
      cues: 'Isole l’extension d’épaule sans limitation des biceps.',
    },
    ex_military_press_bil: {
      name: 'Développé Militaire Debout Barre',
      setup: 'Barre sur les deltoïdes antérieurs, coudes légèrement devant, fessiers et abdos contractés.',
      execution: 'Poussez verticalement en reculant légèrement le menton puis verrouillez au-dessus du milieu du pied.',
      cues: 'Couple maximal en bas ; gardez les fessiers serrés contre l’hyperextension lombaire.',
    },
    ex_lento_manubri_seduto: {
      name: 'Développé Épaules Assis Haltères',
      setup: 'Dossier à 75°–80° et coudes avancés de ~30° dans le plan scapulaire.',
      execution: 'Descendez à hauteur d’oreilles avant-bras verticaux, puis poussez au-dessus de la tête.',
      cues: 'Le plan scapulaire protège la coiffe des rotateurs et optimise la force.',
    },
    ex_alzate_laterali_cavo: {
      name: 'Élévations Latérales Poulie (Hauteur Poignet)',
      setup: 'Poulie réglée à hauteur de hanche/poignet pour une tension maximale dès le début.',
      execution: 'Élevez le bras dans le plan scapulaire (~30° avant) jusqu’à hauteur d’épaule.',
      cues: 'Courbe de tension en étirement nettement supérieure aux haltères.',
    },
    ex_alzate_laterali_man: {
      name: 'Élévations Latérales Haltères',
      setup: 'Debout ou assis, léger buste penché, épaules abaissées.',
      execution: 'Élevez dans le plan scapulaire guidé par les coudes jusqu’à 90°, pause courte et descente lente.',
      cues: 'Pic de charge en raccourcissement à 90°. Complémentaire de la poulie.',
    },
    ex_face_pull_cavo: {
      name: 'Face Pull Poulie Corde',
      setup: 'Poulie à hauteur du visage, pouces orientés vers l’arrière.',
      execution: 'Tirez en écartant la corde vers le front avec rotation externe des épaules en fin de geste.',
      cues: 'Contrôle strict en raccourcissement ; idéal pour l’arrière d’épaule et la santé articulaire.',
    },
    ex_reverse_pec_deck: {
      name: 'Oiseau Machine (Reverse Pec Deck)',
      setup: 'Poitrine collée au dossier, prise neutre, bras tendus à hauteur d’épaules.',
      execution: 'Ouvrez horizontalement vers l’arrière sans trop pincer les omoplates.',
      cues: 'Arrêtez-vous dans l’alignement du buste pour isoler les deltoïdes postérieurs.',
    },
    ex_back_squat_bil: {
      name: 'Back Squat Barre (High Bar)',
      setup: 'Barre haute sur les trapèzes, pieds largeur d’épaules ouverts à 15°–25°, gainage diaphragmatique.',
      execution: 'Fléchissez genoux et hanches ensemble sous la parallèle poids centré sur le pied, puis poussez.',
      cues: 'Tension mécanique massive en étirement complet des quadriceps et fessiers.',
    },
    ex_hack_squat: {
      name: 'Hack Squat Machine',
      setup: 'Dos et bassin plaqués au dossier, pieds placés bas sur la plateforme pour maximiser la flexion du genou.',
      execution: 'Descendez lentement (3s) jusqu’en flexion complète sans décoller les talons, puis poussez.',
      cues: 'Stimulus d’hypertrophie de référence en étirement pour les quadriceps.',
    },
    ex_leg_press_45: {
      name: 'Presse à Cuisses 45°',
      setup: 'Pieds bas largeur de bassin ; tirez-vous dans le siège par les poignées pour fixer le bassin.',
      execution: 'Descendez juste avant que le sacrum ne décolle, puis poussez sans hyperextension des genoux.',
      cues: 'Gardez les genoux alignés dans l’axe des orteils.',
    },
    ex_bulgarian_split_squat: {
      name: 'Squat Bulgare Haltères',
      setup: 'Pied arrière sur banc à hauteur du genou, foulée moyenne (quads) ou longue buste penché (fessiers).',
      execution: 'Descendez verticalement genou arrière vers le sol et poussez sur tout le pied avant.',
      cues: 'Grand étirement sous charge avec faible contrainte vertébrale.',
    },
    ex_leg_extension: {
      name: 'Leg Extension Assis',
      setup: 'Alignez l’axe du genou avec le pivot, dossier légèrement incliné pour étirer le droit fémoral.',
      execution: 'Tendez complètement avec 1s de contraction en haut puis descendez en 2–3s.',
      cues: 'Charge de façon unique les quadriceps et le droit fémoral en raccourcissement.',
    },
    ex_stacco_rumeno_bil: {
      name: 'Soulevé de Terre Roumain (RDL) Barre',
      setup: 'Barre collée aux cuisses, genoux souples fixes (15°), dorsaux engagés.',
      execution: 'Reculez les hanches horizontalement dos neutre jusqu’à leur limite, puis tendez les hanches.',
      cues: 'Stimulus majeur en étirement des ischio-jambiers sans arrondir les lombaires.',
    },
    ex_stacco_terra_conv: {
      name: 'Soulevé de Terre Conventionnel',
      setup: 'Barre au-dessus du milieu du pied, tibias à 2–3 cm, mettez la barre en tension avec les dorsaux.',
      execution: 'Poussez le sol en gardant l’angle du dos jusqu’aux genoux puis verrouillez avec les hanches.',
      cues: 'Stimulus systémique élevé ; prévoyez 180 à 240s de récupération.',
    },
    ex_seated_leg_curl: {
      name: 'Leg Curl Assis',
      setup: 'Hanche fléchie à 90° pré-étirant les ischio-jambiers bi-articulaires (Maeo et al., 2021).',
      execution: 'Fléchissez les genoux sous le siège, pause courte, retour contrôlé en extension complète.',
      cues: 'Hypertrophie supérieure grâce au travail en position allongée.',
    },
    ex_lying_leg_curl: {
      name: 'Leg Curl Allongé',
      setup: 'Bassin fermement plaqué au banc en contractant les fessiers pour éviter la cambrure.',
      execution: 'Ramenez le boudin vers les fessiers sous contrôle puis descendez lentement.',
      cues: 'Met l’accent sur le raccourcissement et la courte portion du biceps fémoral.',
    },
    ex_hip_thrust_bil: {
      name: 'Hip Thrust Barre',
      setup: 'Bas des omoplates sur banc stable, barre protégée au pli des hanches, tibias verticaux en haut.',
      execution: 'Poussez dans les talons jusqu’à extension complète avec légère rétroversion pelvienne.',
      cues: 'Pic de charge des fessiers en raccourcissement. Menton rentré.',
    },
    ex_standing_calf_raise: {
      name: 'Mollets Debout Machine',
      setup: 'Avant-pieds stables, genoux quasi tendus pour cibler les gastrocnémiens.',
      execution: 'Descendez en étirement maximal avec PAUSE DE 2 SECONDES en bas, puis montez complètement.',
      cues: 'La pause supprime le rebond tendineux et maximise l’hypertrophie.',
    },
    ex_seated_calf_raise: {
      name: 'Mollets Assis (Focus Soléaire)',
      setup: 'Assis genoux à 90°, boudin juste au-dessus des genoux.',
      execution: 'Dorsiflexion profonde avec pause 1–2s en bas puis contraction complète.',
      cues: 'Le genou fléchi isole efficacement le soléaire.',
    },
    ex_curl_inclinata_man: {
      name: 'Curl Incliné 45° Haltères',
      setup: 'Dossier à 45°–60°, bras à la verticale derrière le buste pour étirer la longue portion.',
      execution: 'Fléchissez coudes fixes en supination complète, puis redescendez en étirement total.',
      cues: 'Tension élevée en étirement ; évitez d’avancer les coudes.',
    },
    ex_curl_bayesian_cavo: {
      name: 'Curl Bayésien Poulie Basse',
      setup: 'Dos à la poulie basse, un pas en avant avec le bras tendu derrière le buste.',
      execution: 'Fléchissez le coude épaule fixe en arrière, contractez et revenez lentement en étirement.',
      cues: 'Courbe de tension continue optimale en étirement.',
    },
    ex_curl_panca_scott: {
      name: 'Curl Pupitre (Banc Larry Scott Barre EZ)',
      setup: 'Aisselles calées en haut du pupitre, triceps collés au coussin sans triche.',
      execution: 'Descendez sous contrôle jusqu’en quasi extension (charge max en bas), puis fléchissez à ~100°–110°.',
      cues: 'Forte tension en étirement ; ne lâchez pas la charge en bas.',
    },
    ex_hammer_curl_man: {
      name: 'Curl Marteau Haltères',
      setup: 'Debout ou assis, prise neutre pouces vers l’avant.',
      execution: 'Fléchissez les coudes collés au corps en contrôlant la phase excentrique.',
      cues: 'Développe fortement le brachial et le brachio-radial.',
    },
    ex_french_press_cavo_overhead: {
      name: 'Extension Triceps Overhead Poulie (Corde)',
      setup: 'Dos à la poulie hauteur taille/poitrine, bras au-dessus de la tête pour étirer la longue portion.',
      execution: 'Tendez les coudes puis laissez fléchir profondément derrière la nuque.',
      cues: 'Forte supériorité hypertrophique démontrée sur la longue portion en étirement.',
    },
    ex_pushdown_cavo_barra: {
      name: 'Extension Triceps Poulie Haute (Barre)',
      setup: 'Face à la poulie haute, coudes fixes devant les côtes, poitrine haute.',
      execution: 'Tendez jusqu’au raccourcissement complet, courte pause, remontez juste au-dessus de 90°.',
      cues: 'Idéal pour les chefs latéral et médial avec faible stress au coude.',
    },
    ex_skullcrusher_ez: {
      name: 'Barre au Front / French Press (Barre EZ)',
      setup: 'Allongé, inclinez les bras de ~15° en arrière de la verticale pour une tension continue.',
      execution: 'Fléchissez les coudes derrière la tête en plein étirement, puis tendez de façon fluide.',
      cues: 'Gardez les coudes stables sans les écarter excessivement.',
    },
    ex_cable_crunch: {
      name: 'Crunch Poulie Haute à Genoux',
      setup: 'À genoux face à la poulie, corde près des tempes, hanches fixes au-dessus des genoux.',
      execution: 'Enroulez la colonne en rapprochant le sternum du pubis tout en expirant.',
      cues: 'Abdominaux facilement surchargeables ; ne vous asseyez pas sur les talons.',
    },
    ex_hanging_leg_raise: {
      name: 'Relevé de Jambes Suspendu',
      setup: 'Suspendu à la barre, épaules actives pour supprimer le balancement.',
      execution: 'Montez les jambes en enroulant activement le bassin vers le haut, puis descendez contrôlé.',
      cues: 'Sans enroulement du bassin, seuls les fléchisseurs de hanche travaillent.',
    },
  },
};

export function localizeBuiltInExercise(exercise: Exercise, lang: Language): Exercise {
  if (exercise.isCustom) return exercise;
  const extra = EXTRA_BUNDLE_MAP.get(exercise.id);
  if (extra) {
    return {
      ...exercise,
      name: extra.names[lang] ?? extra.names.it,
      techniqueSetup: extra.setup[lang] ?? extra.setup.it,
      techniqueExecution: extra.execution[lang] ?? extra.execution.it,
      techniqueCues: extra.cues[lang] ?? extra.cues.it,
      commonMistakes: extra.mistakes[lang] ?? extra.mistakes.it,
    };
  }
  const commonMistakes = getBuiltInExerciseMistakes(exercise.id, lang);
  if (lang === 'it') {
    return {
      ...exercise,
      commonMistakes,
    };
  }
  const entry = EXERCISE_I18N[lang]?.[exercise.id];
  if (!entry) {
    return {
      ...exercise,
      commonMistakes,
    };
  }
  return {
    ...exercise,
    name: entry.name,
    techniqueSetup: entry.setup,
    techniqueExecution: entry.execution,
    techniqueCues: entry.cues,
    commonMistakes,
  };
}
