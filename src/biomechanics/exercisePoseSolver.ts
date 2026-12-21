import { EXTRA_POSE_ARCHETYPE_MAP } from '../data/exercisesExtra';
import type { Exercise } from '../types/gym';
import { enforcePoseClearance } from './poseCollisionSolver';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BilateralPair {
  left: Vec3;
  right: Vec3;
}

export type PostureOrientation = 'upright' | 'supine' | 'prone';

export interface BenchProp {
  kind: 'flat' | 'incline' | 'seated' | 'preacher' | 'hip_thrust' | 'prone_pad' | 'chest_pad';
  seatPos: Vec3;
  backAngleDeg: number; // angle of backrest from horizontal (0 = flat, 90 = vertical)
  seatLength?: number;
  backCenterOverride?: Vec3; // computed by poseCollisionSolver for flush anatomical contact
  backLength?: number;
}

export interface CableProp {
  anchors: Vec3[]; // pulley origin points in world space
  targets: Vec3[]; // corresponding hand/grip attachment points
  handleKind: 'bar' | 'rope' | 'single';
}

export type MachineProp =
  | { kind: 'bench_rack'; rackX: number; rackWidth: number; hookY: number; safetyY: number }
  | { kind: 'squat_rack'; rackX: number; rackWidth: number; hookY: number }
  | { kind: 'smith_machine'; barX: number; barY: number; rackWidth: number }
  | { kind: 'chest_press'; seatPos: Vec3; backAngleDeg: number; leftHand: Vec3; rightHand: Vec3 }
  | { kind: 'shoulder_press'; seatPos: Vec3; backAngleDeg: number; leftHand: Vec3; rightHand: Vec3 }
  | { kind: 'pec_deck'; seatPos: Vec3; backAngleDeg: number; leftHand: Vec3; rightHand: Vec3; chestPadFront?: boolean }
  | { kind: 'lat_pulldown'; towerX: number; seatPos: Vec3; kneePos: Vec3; barLeft: Vec3; barRight: Vec3; pulleyPos: Vec3 }
  | { kind: 'seated_row'; towerX: number; seatPos: Vec3; footPos: Vec3; pulleyPos: Vec3; leftHand: Vec3; rightHand: Vec3 }
  | { kind: 'leg_press_45'; seatPos: Vec3; backAngleDeg: number; footPos: Vec3 }
  | { kind: 'hack_squat'; backPos: Vec3; shoulderPos: Vec3; footPos: Vec3 }
  | { kind: 'leg_rotary'; mode: 'extension' | 'seated_curl' | 'lying_curl'; seatPos: Vec3; backAngleDeg: number; pivot: Vec3; anklePad: Vec3 }
  | { kind: 'calf_standing'; blockPos: Vec3; shoulderPos: Vec3 }
  | { kind: 'calf_seated'; seatPos: Vec3; blockPos: Vec3; kneePos: Vec3 }
  | { kind: 'hip_abductor'; seatPos: Vec3; backAngleDeg: number; kneeLeft: Vec3; kneeRight: Vec3 }
  | { kind: 'lateral_machine'; seatPos: Vec3; elbowLeft: Vec3; elbowRight: Vec3 }
  | { kind: 'preacher_frame'; seatPos: Vec3; padCenter: Vec3; padAngleDeg: number; barY: number }
  | { kind: 'tbar_row'; pivotX: number; barCenter: Vec3; chestPad?: { seatPos: Vec3; backAngleDeg: number } }
  | { kind: 'roman_chair'; hipPad: Vec3; footPos: Vec3 }
  | {
      kind: 'cable_towers';
      towers: {
        x: number;
        z: number;
        pulleyY: number;
        target?: Vec3;
        attachment?: {
          kind: 'rope' | 'bar' | 'd_handle';
          left: Vec3;
          right: Vec3;
          apex?: Vec3;
        };
      }[];
    }
  | { kind: 'ab_wheel'; center: Vec3 };

export interface ExerciseApparatus {
  barbell?: {
    center: Vec3;
    halfLength: number;
    plateRadius: number;
    plateThickness: number;
  };
  dumbbells?: {
    left: Vec3;
    right: Vec3;
    axis: 'z' | 'x' | 'y' | 'forearm';
  };
  bench?: BenchProp;
  pullupBar?: { x: number; y: number; width: number };
  dipBars?: { y: number; spacing: number };
  cable?: CableProp;
  calfBlock?: { x: number; y: number };
  legSled?: { footPos: Vec3; angleDeg: number };
  machine?: MachineProp;
}

export interface ExercisePose3D {
  orientation: PostureOrientation;
  pelvisCenter: Vec3;
  neckBase: Vec3;
  head: Vec3;
  lumbarCurveOffsetM: number;
  thoracicCurveOffsetM: number;
  shoulders: BilateralPair;
  elbows: BilateralPair;
  wrists: BilateralPair;
  hips: BilateralPair;
  knees: BilateralPair;
  ankles: BilateralPair;
  footHeels: BilateralPair;
  footToes: BilateralPair;
  palmDir: Vec3;
  apparatus: ExerciseApparatus;
  cameraTarget: Vec3;
  cameraDist: number;
  telemetry: {
    phase: 'eccentric' | 'concentric' | 'peak';
    stretchFactor: number; // 0 = shortened, 1 = lengthened
    tensionFactor: number; // 0..1 live mechanical tension according to resistanceProfile
    peakPhaseP: number; // 0..1 cycle position where peak mechanical tension occurs
    primaryJointKey: 'shoulder' | 'elbow' | 'hip' | 'knee' | 'ankle' | 'spine';
    primaryAngleDeg: number;
    secondaryJointKey?: 'shoulder' | 'elbow' | 'hip' | 'knee' | 'ankle' | 'spine';
    secondaryAngleDeg?: number;
  };
}

// Standard anthropometric segment lengths (meters) aligned to BodyParts3D (~1.72m)
const SEG = {
  torso: 0.51,
  head: 0.21,
  thigh: 0.42,
  shin: 0.37,
  footLen: 0.16,
  upperArm: 0.30,
  forearm: 0.27,
  hipHalfW: 0.09,
  shoulderHalfW: 0.185,
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function v3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

function len(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

function norm(a: Vec3): Vec3 {
  const l = len(a);
  if (l < 1e-6) return { x: 0, y: 1, z: 0 };
  return { x: a.x / l, y: a.y / l, z: a.z / l };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Analytical 3D Two-Link Inverse Kinematics solver.
 * Given root A, target B, link lengths L1 & L2, and a pole direction hint,
 * returns exact middle joint M (elbow or knee) and clamped endpoint B'.
 */
function solveIK3D(a: Vec3, b: Vec3, l1: number, l2: number, poleHint: Vec3): { mid: Vec3; end: Vec3 } {
  const diff = sub(b, a);
  let d = len(diff);
  const minD = Math.abs(l1 - l2) + 0.015;
  const maxD = l1 + l2 - 0.008;
  const dir = d > 1e-5 ? scale(diff, 1 / d) : v3(0, -1, 0);
  d = clamp(d, minD, maxD);
  const end = add(a, scale(dir, d));

  // Law of cosines for distance along AB and perpendicular offset
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const perpSq = Math.max(0, l1 * l1 - along * along);
  const perp = Math.sqrt(perpSq);

  // Project poleHint orthogonal to dir
  let pole = sub(poleHint, scale(dir, dot(poleHint, dir)));
  if (len(pole) < 1e-4) {
    // Fallback orthogonal axis
    const fallback = Math.abs(dir.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0);
    pole = cross(dir, fallback);
  }
  pole = norm(pole);

  const mid = add(add(a, scale(dir, along)), scale(pole, perp));
  return { mid, end };
}

/**
 * Computes interior joint angle in degrees at joint M formed by segments A->M and M->B.
 */
function jointAngleDeg(a: Vec3, m: Vec3, b: Vec3): number {
  const u = norm(sub(a, m));
  const v = norm(sub(b, m));
  const c = clamp(dot(u, v), -1, 1);
  return Math.round((Math.acos(c) * 180) / Math.PI);
}

/**
 * Smooth cosine wave: p in [0,1] -> depth in [0,1] (0 at p=0 & p=1, 1 at p=0.5).
 */
function cycleDepth(p: number): number {
  const wrapped = ((p % 1) + 1) % 1;
  return 0.5 - 0.5 * Math.cos(wrapped * Math.PI * 2);
}

/**
 * Helper to create symmetric bilateral pair in world coordinates (+Z right, -Z left).
 */
function pair(x: number, y: number, halfZ: number): BilateralPair {
  return {
    left: v3(x, y, -halfZ),
    right: v3(x, y, halfZ),
  };
}

function makeFeet(ankles: BilateralPair, floorY = 0, toePitchDeg = 0): {
  heels: BilateralPair;
  toes: BilateralPair;
} {
  const rad = (toePitchDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * 0.13;
  const dy = Math.sin(rad) * 0.13;
  return {
    heels: {
      left: v3(ankles.left.x - 0.04, Math.max(floorY, ankles.left.y - 0.05), ankles.left.z),
      right: v3(ankles.right.x - 0.04, Math.max(floorY, ankles.right.y - 0.05), ankles.right.z),
    },
    toes: {
      left: v3(ankles.left.x + dx, Math.max(floorY, ankles.left.y - 0.05 + dy), ankles.left.z),
      right: v3(ankles.right.x + dx, Math.max(floorY, ankles.right.y - 0.05 + dy), ankles.right.z),
    },
  };
}

/**
 * Helper to build a clean standing torso given pelvis position & forward lean angle (deg from vertical).
 */
function buildUprightTorso(pelvis: Vec3, leanForwardDeg: number, headTiltDeg = 0) {
  const rad = (leanForwardDeg * Math.PI) / 180;
  const upDir = v3(Math.sin(rad), Math.cos(rad), 0);
  const neckBase = add(pelvis, scale(upDir, SEG.torso));
  const headRad = ((leanForwardDeg * 0.55 + headTiltDeg) * Math.PI) / 180;
  const head = add(neckBase, scale(v3(Math.sin(headRad), Math.cos(headRad), 0), SEG.head));
  const shCenter = add(pelvis, scale(upDir, SEG.torso - 0.04));
  const shoulders = pair(shCenter.x, shCenter.y, SEG.shoulderHalfW);
  const hips = pair(pelvis.x, pelvis.y - 0.03, SEG.hipHalfW);
  return { neckBase, head, shoulders, hips, upDir };
}

/**
 * Helper to build a seated posture on a bench at height seatY with backrest recline from vertical (deg).
 * reclineDeg = 0 -> upright vertical; 30 -> 60° incline; 60 -> 30° incline; 90 -> supine flat bench!
 */
function buildBenchTorso(pelvis: Vec3, reclineDeg: number) {
  const rad = (reclineDeg * Math.PI) / 180;
  // Recline leans torso backward (-X) while remaining facing +X/+Y
  const upDir = v3(-Math.sin(rad), Math.cos(rad), 0);
  const neckBase = add(pelvis, scale(upDir, SEG.torso));
  const head = add(neckBase, scale(upDir, SEG.head));
  const shCenter = add(pelvis, scale(upDir, SEG.torso - 0.04));
  const shoulders = pair(shCenter.x, shCenter.y, SEG.shoulderHalfW);
  const hips = pair(pelvis.x, pelvis.y - 0.02, SEG.hipHalfW);
  return { neckBase, head, shoulders, hips, upDir };
}

/**
 * Helper to solve symmetric legs in standing/seated/hinge poses.
 */
function solveSymmetricLegs(
  hips: BilateralPair,
  ankles: BilateralPair,
  kneePole: Vec3,
  floorY = 0,
  toePitchDeg = 0
) {
  const l = solveIK3D(hips.left, ankles.left, SEG.thigh, SEG.shin, kneePole);
  const r = solveIK3D(hips.right, ankles.right, SEG.thigh, SEG.shin, kneePole);
  const fixedAnkles: BilateralPair = { left: l.end, right: r.end };
  const feet = makeFeet(fixedAnkles, floorY, toePitchDeg);
  return {
    knees: { left: l.mid, right: r.mid },
    ankles: fixedAnkles,
    footHeels: feet.heels,
    footToes: feet.toes,
  };
}

/**
 * Helper to solve symmetric arms with custom left/right elbow pole hints.
 */
function solveSymmetricArms(
  shoulders: BilateralPair,
  wristsTarget: BilateralPair,
  poleLeft: Vec3,
  poleRight: Vec3
) {
  const l = solveIK3D(shoulders.left, wristsTarget.left, SEG.upperArm, SEG.forearm, poleLeft);
  const r = solveIK3D(shoulders.right, wristsTarget.right, SEG.upperArm, SEG.forearm, poleRight);
  return {
    elbows: { left: l.mid, right: r.mid },
    wrists: { left: l.end, right: r.end },
  };
}

/**
 * Constant-radius spherical arc target relative to a shoulder socket.
 * Keeps ||wrist - shoulder|| strictly fixed so IK maintains a TRUE locked soft elbow bend (~15°-22°)
 * throughout every fly exercise (NO press collapsing!).
 * yawDeg: 0 = straight out laterally (±Z), 90 = straight forward (+X).
 * pitchDeg: + = upward (+Y), - = downward (-Y).
 */
function solveFlyArcWrist(
  shoulder: Vec3,
  sideSign: -1 | 1,
  yawDeg: number,
  pitchDeg: number,
  radius = 0.55
): Vec3 {
  const yr = (yawDeg * Math.PI) / 180;
  const pr = (pitchDeg * Math.PI) / 180;
  const horiz = Math.cos(pr) * radius;
  return v3(
    shoulder.x + Math.sin(yr) * horiz,
    shoulder.y + Math.sin(pr) * radius,
    shoulder.z + sideSign * Math.cos(yr) * horiz
  );
}

/**
 * Maps an Exercise (built-in ID or custom exercise metadata) to a canonical kinematic template key.
 */
function resolveExerciseArchetype(ex: Exercise): string {
  // Direct 1-to-1 match for all 36 built-in exercises
  const knownIds = new Set([
    'ex_panca_piana_bil',
    'ex_spinte_inclinata_man',
    'ex_croci_cavi_bassi',
    'ex_chest_press_convergente',
    'ex_dip_parallele',
    'ex_trazioni_prone',
    'ex_lat_machine_neutra',
    'ex_rematore_bilanciere',
    'ex_rematore_chest_supported',
    'ex_pulley_basso_singolo',
    'ex_pullover_cavo_corda',
    'ex_military_press_bil',
    'ex_lento_manubri_seduto',
    'ex_alzate_laterali_cavo',
    'ex_alzate_laterali_man',
    'ex_face_pull_cavo',
    'ex_reverse_pec_deck',
    'ex_back_squat_bil',
    'ex_hack_squat',
    'ex_leg_press_45',
    'ex_bulgarian_split_squat',
    'ex_leg_extension',
    'ex_stacco_rumeno_bil',
    'ex_stacco_terra_conv',
    'ex_seated_leg_curl',
    'ex_lying_leg_curl',
    'ex_hip_thrust_bil',
    'ex_standing_calf_raise',
    'ex_seated_calf_raise',
    'ex_curl_inclinata_man',
    'ex_curl_bayesian_cavo',
    'ex_curl_panca_scott',
    'ex_hammer_curl_man',
    'ex_french_press_cavo_overhead',
    'ex_pushdown_cavo_barra',
    'ex_skullcrusher_ez',
    'ex_cable_crunch',
    'ex_hanging_leg_raise',
    // Dedicated extra archetypes (every built-in exercise maps 1-to-1)
    'ex_panca_inclinata_bil',
    'ex_panca_piana_man',
    'ex_croci_manubri_panca',
    'ex_pec_deck_fly',
    'ex_pushup_corpo_libero',
    'ex_panca_presa_stretta_bil',
    'ex_trazioni_supine_chinup',
    'ex_lat_machine_larga',
    'ex_rematore_manubrio_singolo',
    'ex_pulley_basso_bilaterale',
    'ex_scrollate_bilanciere',
    'ex_tbar_row_bil',
    'ex_arnold_press_man',
    'ex_shoulder_press_macchina',
    'ex_alzate_laterali_macchina',
    'ex_alzate_posteriori_cavi',
    'ex_alzate_frontali_man',
    'ex_front_squat_bil',
    'ex_goblet_squat_man',
    'ex_affondi_camminati_man',
    'ex_squat_smith',
    'ex_step_up_man',
    'ex_sissy_squat_corpo',
    'ex_stacco_sumo_bil',
    'ex_rdl_manubri',
    'ex_good_morning_bil',
    'ex_back_extension_45',
    'ex_glute_bridge_bil',
    'ex_cable_pull_through',
    'ex_abductor_machine',
    'ex_leg_press_calf_raise',
    'ex_single_leg_calf_man',
    'ex_curl_bilanciere_dritto',
    'ex_curl_alternato_man',
    'ex_curl_concentrato_man',
    'ex_cable_rope_hammer_curl',
    'ex_preacher_curl_man',
    'ex_estensioni_tricipiti_man_overhead',
    'ex_pushdown_cavo_corda',
    'ex_dip_panca_tricipiti',
    'ex_ab_wheel_rollout',
    'ex_plank_zavorrato',
    'ex_cable_woodchopper',
    'ex_russian_twist_kb',
  ]);
  if (knownIds.has(ex.id)) return ex.id;
  if (EXTRA_POSE_ARCHETYPE_MAP[ex.id]) return EXTRA_POSE_ARCHETYPE_MAP[ex.id];

  // Smart fallback for custom user-created exercises based on primary muscle, pattern & equipment
  if (ex.primaryMuscle === 'Petto') {
    if (ex.movementPattern === 'Isolamento Monoarticolare') return 'ex_croci_cavi_bassi';
    if (ex.equipment === 'Corpo Libero') return 'ex_dip_parallele';
    if (ex.equipment === 'Manubri') return 'ex_spinte_inclinata_man';
    if (ex.equipment === 'Macchina Isotonica') return 'ex_chest_press_convergente';
    return 'ex_panca_piana_bil';
  }
  if (ex.primaryMuscle === 'Dorsali') {
    if (ex.movementPattern === 'Isolamento Monoarticolare') return 'ex_pullover_cavo_corda';
    if (ex.movementPattern === 'Tirata Orizzontale') return 'ex_pulley_basso_singolo';
    if (ex.equipment === 'Corpo Libero') return 'ex_trazioni_prone';
    return 'ex_lat_machine_neutra';
  }
  if (ex.primaryMuscle === 'Centro Schiena & Trapezio') {
    return ex.equipment === 'Macchina Isotonica'
      ? 'ex_rematore_chest_supported'
      : 'ex_rematore_bilanciere';
  }
  if (ex.primaryMuscle === 'Deltoidi Anteriori') {
    return ex.equipment === 'Manubri' ? 'ex_lento_manubri_seduto' : 'ex_military_press_bil';
  }
  if (ex.primaryMuscle === 'Deltoidi Laterali') {
    return ex.equipment === 'Cavi' ? 'ex_alzate_laterali_cavo' : 'ex_alzate_laterali_man';
  }
  if (ex.primaryMuscle === 'Deltoidi Posteriori') {
    return ex.equipment === 'Macchina Isotonica' ? 'ex_reverse_pec_deck' : 'ex_face_pull_cavo';
  }
  if (ex.primaryMuscle === 'Quadricipiti') {
    if (ex.movementPattern === 'Isolamento Monoarticolare') return 'ex_leg_extension';
    if (ex.equipment === 'Manubri') return 'ex_bulgarian_split_squat';
    if (ex.equipment === 'Macchina Isotonica') return 'ex_hack_squat';
    return 'ex_back_squat_bil';
  }
  if (ex.primaryMuscle === 'Femorali') {
    if (ex.movementPattern === 'Isolamento Monoarticolare') return 'ex_seated_leg_curl';
    return 'ex_stacco_rumeno_bil';
  }
  if (ex.primaryMuscle === 'Glutei') return 'ex_hip_thrust_bil';
  if (ex.primaryMuscle === 'Polpacci') return 'ex_standing_calf_raise';
  if (ex.primaryMuscle === 'Bicipiti') {
    if (ex.equipment === 'Cavi') return 'ex_curl_bayesian_cavo';
    if (ex.equipment === 'Bilanciere') return 'ex_curl_panca_scott';
    return 'ex_hammer_curl_man';
  }
  if (ex.primaryMuscle === 'Tricipiti') {
    if (ex.equipment === 'Bilanciere') return 'ex_skullcrusher_ez';
    return ex.resistanceProfile === 'allungamento'
      ? 'ex_french_press_cavo_overhead'
      : 'ex_pushdown_cavo_barra';
  }
  return ex.equipment === 'Corpo Libero' ? 'ex_hanging_leg_raise' : 'ex_cable_crunch';
}

function computeTension(stretch: number, profile: Exercise['resistanceProfile']): number {
  if (profile === 'allungamento') {
    return clamp(0.18 + 0.82 * Math.pow(stretch, 0.85), 0, 1);
  }
  if (profile === 'accorciamento') {
    return clamp(0.18 + 0.82 * Math.pow(1 - stretch, 0.85), 0, 1);
  }
  // Mid-range bell curve peaking around stretch = 0.5
  const distMid = Math.abs(stretch - 0.5) * 2;
  return clamp(0.25 + 0.75 * (1 - distMid * distMid), 0, 1);
}

/**
 * Solves a full 3D anatomical pose + synchronized gym equipment + ROM telemetry
 * for ANY FERRO exercise at normalized cycle phase p ∈ [0, 1].
 */
export function solveExercisePose3D(exercise: Exercise, p: number): ExercisePose3D {
  const wrapped = ((p % 1) + 1) % 1;
  const d = cycleDepth(wrapped); // 0 -> 1 (at p=0.5) -> 0
  const arch = resolveExerciseArchetype(exercise);

  // Convention for every exercise:
  // `stretchFactor` = 1 when primary muscle is at maximum length (stretched), 0 at peak contraction.
  // `eccentric` = moving toward stretchFactor=1, `concentric` = moving toward stretchFactor=0.
  let stretchFactor = d;
  let stretchAtHalf = true; // true if d=1 (p=0.5) is max stretch; false if d=1 is max contraction

  const finalize = (
    base: Omit<ExercisePose3D, 'telemetry'>,
    primaryJointKey: ExercisePose3D['telemetry']['primaryJointKey'],
    primaryAngleDeg: number,
    secondaryJointKey?: ExercisePose3D['telemetry']['secondaryJointKey'],
    secondaryAngleDeg?: number
  ): ExercisePose3D => {
    const sf = clamp(stretchFactor, 0, 1);
    const tension = computeTension(sf, exercise.resistanceProfile);

    // Peak phase P in [0, 1] where mechanical tension is maximized
    let peakPhaseP = 0.5;
    if (exercise.resistanceProfile === 'allungamento') {
      peakPhaseP = stretchAtHalf ? 0.5 : 0.0;
    } else if (exercise.resistanceProfile === 'accorciamento') {
      peakPhaseP = stretchAtHalf ? 0.0 : 0.5;
    } else {
      peakPhaseP = 0.25;
    }

    const movingToHalf = wrapped < 0.5;
    let phase: 'eccentric' | 'concentric' | 'peak' =
      stretchAtHalf
        ? movingToHalf
          ? 'eccentric'
          : 'concentric'
        : movingToHalf
          ? 'concentric'
          : 'eccentric';
    if (Math.abs(wrapped - peakPhaseP) < 0.05 || (peakPhaseP === 0 && (wrapped < 0.05 || wrapped > 0.95))) {
      phase = 'peak';
    }

    const pose: ExercisePose3D = {
      ...base,
      telemetry: {
        phase,
        stretchFactor: sf,
        tensionFactor: tension,
        peakPhaseP,
        primaryJointKey,
        primaryAngleDeg,
        secondaryJointKey,
        secondaryAngleDeg,
      },
    };
    return enforcePoseClearance(pose, arch);
  };

  // =========================================================================
  // 1. SUPINE BENCH PRESS (BARBELL, DUMBBELL, CLOSE-GRIP), DB FLY & SKULLCRUSHER
  // =========================================================================
  if (
    arch === 'ex_panca_piana_bil' ||
    arch === 'ex_panca_piana_man' ||
    arch === 'ex_panca_presa_stretta_bil' ||
    arch === 'ex_croci_manubri_panca' ||
    arch === 'ex_skullcrusher_ez'
  ) {
    const benchY = 0.45;
    const pelvis = v3(-0.24, benchY + 0.11, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.11, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.12, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.04, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.18);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, 0));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const supineHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const supineToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    if (arch === 'ex_croci_manubri_panca') {
      // TRUE Supine Flat Dumbbell Chest Fly:
      // Fixed soft elbow bend (~18°, radius 0.548m), sweeping along a horizontal arc over the chest.
      // Bottom stops cleanly near torso plane (pitch >= 4°) to protect anterior shoulder capsule!
      stretchFactor = d;
      stretchAtHalf = true;
      const elevDeg = lerp(74, 8, d); // 74° = nearly overhead (converged), 8° = parallel to floor (safe stretch)
      const yawDeg = lerp(-8, -14, d); // slight hipward tilt protects shoulder (scapular plane)
      const flyR = 0.548;
      const elevRad = (elevDeg * Math.PI) / 180;
      const yawRad = (yawDeg * Math.PI) / 180;
      const horiz = Math.cos(elevRad) * flyR;
      const wristsT: BilateralPair = {
        left: v3(
          shoulders.left.x + Math.sin(yawRad) * horiz,
          shoulders.left.y + Math.sin(elevRad) * flyR,
          shoulders.left.z - Math.cos(yawRad) * horiz
        ),
        right: v3(
          shoulders.right.x + Math.sin(yawRad) * horiz,
          shoulders.right.y + Math.sin(elevRad) * flyR,
          shoulders.right.z + Math.cos(yawRad) * horiz
        ),
      };
      // Pole pushes elbows gently downward toward bench/hips to keep palms facing inward
      const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.78, -0.52, -0.25), v3(-0.78, -0.52, 0.25));
      const shAng = jointAngleDeg(v3(shoulders.right.x, shoulders.right.y, 0), shoulders.right, arms.elbows.right);

      return finalize(
        {
          orientation: 'supine',
          pelvisCenter: pelvis,
          neckBase,
          head,
          lumbarCurveOffsetM: -0.02,
          thoracicCurveOffsetM: -0.01,
          shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips,
          knees,
          ankles,
          footHeels: supineHeels,
          footToes: supineToes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0.02, 0.78, 0),
          cameraDist: 2.55,
        },
        'shoulder',
        shAng
      );
    }

    if (arch === 'ex_panca_piana_bil' || arch === 'ex_panca_piana_man' || arch === 'ex_panca_presa_stretta_bil') {
      stretchFactor = d;
      stretchAtHalf = true;
      const isClose = arch === 'ex_panca_presa_stretta_bil';
      const isDb = arch === 'ex_panca_piana_man';
      // J-curve bar path: starts over shoulders, lowers toward lower sternum (-X toward hips)
      const barY = lerp(benchY + 0.65, benchY + (isDb ? 0.24 : 0.27), d);
      const barX = lerp(shoulders.left.x - 0.03, shoulders.left.x - (isClose ? 0.21 : 0.17), d);
      const gripHalfZ = isClose ? 0.19 : isDb ? lerp(0.22, 0.30, d) : 0.31;
      const wristsT = pair(barX, barY, gripHalfZ);
      // Strong hipward (-X) + modest lateral (±Z) elbow pole guarantees 45°-55° tuck (NEVER 90° flare!)
      const poleL = isClose ? v3(-0.88, -0.45, -0.22) : v3(-0.80, -0.45, -0.42);
      const poleR = isClose ? v3(-0.88, -0.45, 0.22) : v3(-0.80, -0.45, 0.42);
      const arms = solveSymmetricArms(shoulders, wristsT, poleL, poleR);
      const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);
      const shAng = jointAngleDeg(hips.right, shoulders.right, arms.elbows.right);

      return finalize(
        {
          orientation: 'supine',
          pelvisCenter: pelvis,
          neckBase,
          head,
          lumbarCurveOffsetM: -0.028,
          thoracicCurveOffsetM: -0.012,
          shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips,
          knees,
          ankles,
          footHeels: supineHeels,
          footToes: supineToes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
            ...(isDb
              ? { dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' as const } }
              : {
                  barbell: {
                    center: v3(barX, barY, 0),
                    halfLength: 0.92,
                    plateRadius: 0.21,
                    plateThickness: 0.048,
                  },
                  machine: {
                    kind: 'bench_rack' as const,
                    rackX: shoulders.left.x + 0.17,
                    rackWidth: 1.06,
                    hookY: benchY + 0.56,
                    safetyY: benchY + 0.18,
                  },
                }),
          },
          cameraTarget: v3(0.02, 0.76, 0),
          cameraDist: 2.55,
        },
        'elbow',
        elbowAng,
        'shoulder',
        shAng
      );
    } else {
      // Skullcrusher EZ (Triceps): upper arms stay locked ~15° past vertical toward head (+X)
      stretchFactor = d;
      stretchAtHalf = true;
      const uRad = (75 * Math.PI) / 180;
      const elbows = {
        left: v3(shoulders.left.x + Math.cos(uRad) * SEG.upperArm, shoulders.left.y + Math.sin(uRad) * SEG.upperArm, -0.15),
        right: v3(shoulders.right.x + Math.cos(uRad) * SEG.upperArm, shoulders.right.y + Math.sin(uRad) * SEG.upperArm, 0.15),
      };
      const fRad = (lerp(76, -32, d) * Math.PI) / 180;
      const wrists = {
        left: v3(elbows.left.x + Math.cos(fRad) * SEG.forearm, elbows.left.y + Math.sin(fRad) * SEG.forearm, -0.14),
        right: v3(elbows.right.x + Math.cos(fRad) * SEG.forearm, elbows.right.y + Math.sin(fRad) * SEG.forearm, 0.14),
      };
      const barX = wrists.right.x;
      const barY = wrists.right.y;
      const elbowAng = jointAngleDeg(shoulders.right, elbows.right, wrists.right);

      return finalize(
        {
          orientation: 'supine',
          pelvisCenter: pelvis,
          neckBase,
          head,
          lumbarCurveOffsetM: -0.015,
          thoracicCurveOffsetM: -0.008,
          shoulders,
          elbows,
          wrists,
          hips,
          knees,
          ankles,
          footHeels: supineHeels,
          footToes: supineToes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
            barbell: {
              center: v3(barX, barY, 0),
              halfLength: 0.62,
              plateRadius: 0.14,
              plateThickness: 0.036,
            },
          },
          cameraTarget: v3(0.14, 0.74, 0),
          cameraDist: 2.2,
        },
        'elbow',
        elbowAng
      );
    }
  }

  // =========================================================================
  // 2. INCLINE BENCH PRESS (30° DB / BARBELL) & CONVERGING CHEST PRESS MACHINE
  // =========================================================================
  if (
    arch === 'ex_spinte_inclinata_man' ||
    arch === 'ex_panca_inclinata_bil' ||
    arch === 'ex_chest_press_convergente'
  ) {
    const isChestMachine = arch === 'ex_chest_press_convergente';
    const isBarIncline = arch === 'ex_panca_inclinata_bil';
    stretchFactor = d;
    stretchAtHalf = true;
    const seatY = 0.46;
    const pelvis = v3(-0.08, seatY + 0.08, 0);
    // Gold-standard 30° incline bench = 60° recline from vertical
    const recline = isChestMachine ? 16 : 60;
    const torso = buildBenchTorso(pelvis, recline);
    const ankles = pair(0.38, 0.06, 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.35, 0), 0);

    // On 60° recline, torso hipward vector is (+0.866, -0.5, 0), chest outward is (+0.5, +0.866, 0).
    // Touching upper chest / clavicular line keeps forearms vertical and elbows tucked ~45°-55°!
    const startW = isChestMachine
      ? pair(torso.shoulders.left.x + 0.50, torso.shoulders.left.y - 0.01, 0.14)
      : pair(torso.shoulders.left.x + 0.06, torso.shoulders.left.y + 0.51, isBarIncline ? 0.30 : 0.21);
    const endW = isChestMachine
      ? pair(torso.shoulders.left.x + 0.15, torso.shoulders.left.y - 0.07, 0.31)
      : pair(torso.shoulders.left.x + 0.16, torso.shoulders.left.y + 0.14, 0.30);

    const wristsT: BilateralPair = {
      left: v3(
        lerp(startW.left.x, endW.left.x, d),
        lerp(startW.left.y, endW.left.y, d),
        lerp(startW.left.z, endW.left.z, d)
      ),
      right: v3(
        lerp(startW.right.x, endW.right.x, d),
        lerp(startW.right.y, endW.right.y, d),
        lerp(startW.right.z, endW.right.z, d)
      ),
    };
    // Shoulder-safe scapular-plane pole: pushes elbows TOWARD HIPS (+X, -Y), NOT toward ears (-X)!
    const poleL = isChestMachine ? v3(-0.22, -0.82, -0.52) : v3(0.58, -0.74, -0.35);
    const poleR = isChestMachine ? v3(-0.22, -0.82, 0.52) : v3(0.58, -0.74, 0.35);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, poleL, poleR);
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.015,
        thoracicCurveOffsetM: -0.01,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: {
            kind: isChestMachine ? 'seated' : 'incline',
            seatPos: v3(pelvis.x, seatY, 0),
            backAngleDeg: 90 - recline,
          },
          ...(isChestMachine
            ? {
                machine: {
                  kind: 'chest_press' as const,
                  seatPos: v3(pelvis.x, seatY, 0),
                  backAngleDeg: 90 - recline,
                  leftHand: arms.wrists.left,
                  rightHand: arms.wrists.right,
                },
              }
            : isBarIncline
              ? {
                  barbell: {
                    center: v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0),
                    halfLength: 0.92,
                    plateRadius: 0.21,
                    plateThickness: 0.048,
                  },
                  machine: {
                    kind: 'bench_rack' as const,
                    rackX: torso.shoulders.left.x - 0.14,
                    rackWidth: 1.06,
                    hookY: torso.shoulders.left.y + 0.42,
                    safetyY: torso.shoulders.left.y + 0.05,
                  },
                }
              : {
                  dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' as const },
                }),
        },
        cameraTarget: v3(-0.08, 0.88, 0),
        cameraDist: isChestMachine ? 2.75 : 2.5,
      },
      'elbow',
      elbowAng,
      'shoulder',
      shAng
    );
  }

  // =========================================================================
  // 2B. PEC DECK / BUTTERFLY MACHINE (TRUE CONSTANT-BEND ROTARY FLY)
  // =========================================================================
  if (arch === 'ex_pec_deck_fly') {
    stretchFactor = 1 - d; // d=0 open stretch, d=1 squeezed together
    stretchAtHalf = false;
    const seatY = 0.46;
    const pelvis = v3(-0.08, seatY + 0.08, 0);
    const torso = buildBenchTorso(pelvis, 10);
    const ankles = pair(0.32, 0.06, 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.35, 0), 0);

    // True horizontal adduction arc at shoulder height, elbows locked softly (~18°-20° bend)
    const yawDeg = lerp(8, 76, d);
    const wristsT: BilateralPair = {
      left: solveFlyArcWrist(torso.shoulders.left, -1, yawDeg, -4, 0.546),
      right: solveFlyArcWrist(torso.shoulders.right, 1, yawDeg, -4, 0.546),
    };
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      v3(-0.22, -0.35, -0.9),
      v3(-0.22, -0.35, 0.9)
    );
    const shAng = jointAngleDeg(torso.shoulders.left, torso.shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'seated', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 80 },
          machine: {
            kind: 'pec_deck',
            seatPos: v3(pelvis.x, seatY, 0),
            backAngleDeg: 80,
            leftHand: arms.wrists.left,
            rightHand: arms.wrists.right,
            chestPadFront: false,
          },
        },
        cameraTarget: v3(-0.08, 1.02, 0),
        cameraDist: 2.85,
      },
      'shoulder',
      shAng
    );
  }

  // =========================================================================
  // 2C. PRONE PUSH-UP (PIEGAMENTI SULLE BRACCIA)
  // =========================================================================
  if (arch === 'ex_pushup_corpo_libero') {
    stretchFactor = d;
    stretchAtHalf = true;
    const footX = -0.78;
    const footY = 0.05;
    // Rigid plank body tilts from ~26° at top down to ~10° at bottom chest-near-floor
    const bodyDeg = lerp(26, 9, d);
    const bRad = (bodyDeg * Math.PI) / 180;
    const dirX = Math.cos(bRad);
    const dirY = Math.sin(bRad);
    const ankles = pair(footX, footY, 0.14);
    const knees = pair(footX + dirX * SEG.shin, footY + dirY * SEG.shin, 0.14);
    const hips = pair(footX + dirX * (SEG.shin + SEG.thigh), footY + dirY * (SEG.shin + SEG.thigh), SEG.hipHalfW);
    const pelvis = v3((hips.left.x + hips.right.x) * 0.5, (hips.left.y + hips.right.y) * 0.5 + 0.02, 0);
    const neckBase = v3(pelvis.x + dirX * SEG.torso, pelvis.y + dirY * SEG.torso, 0);
    const head = v3(neckBase.x + dirX * SEG.head, neckBase.y + dirY * SEG.head, 0);
    const shoulders = pair(neckBase.x - dirX * 0.05, neckBase.y - dirY * 0.05, SEG.shoulderHalfW);
    const handX = neckBase.x - 0.10;
    const wristsT = pair(handX, 0.04, 0.30);
    // Prone elbow tuck ~45° toward hips (-X, +Y)
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.78, 0.52, -0.35), v3(-0.78, 0.52, 0.35));
    const heels = pair(footX - 0.02, 0.11, 0.14);
    const toes = pair(footX + 0.04, 0.01, 0.14);
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: 0.0,
        thoracicCurveOffsetM: 0.0,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels: heels,
        footToes: toes,
        palmDir: v3(1, 0, 0),
        apparatus: {},
        cameraTarget: v3(0.0, 0.42, 0),
        cameraDist: 2.35,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 3. LOW-TO-HIGH CABLE FLY (CROCI AI CAVI BASSI — CONSTANT-BEND ARC)
  // =========================================================================
  if (arch === 'ex_croci_cavi_bassi') {
    stretchFactor = 1 - d; // d=0 wide stretch, d=1 converged upper-chest contraction
    stretchAtHalf = false;
    const pelvis = v3(0, 0.88, 0);
    const torso = buildUprightTorso(pelvis, 14);
    const ankles = { left: v3(-0.18, 0.06, -0.14), right: v3(0.18, 0.06, 0.14) };
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.15, 0), 0);

    // Low-to-high cable fly: arcs smoothly from low-wide hip plane (-34°) up to converged upper chest (+18°)
    const yawDeg = lerp(12, 78, d);
    const pitchDeg = lerp(-34, 18, d);
    const wristsT: BilateralPair = {
      left: solveFlyArcWrist(torso.shoulders.left, -1, yawDeg, pitchDeg, 0.548),
      right: solveFlyArcWrist(torso.shoulders.right, 1, yawDeg, pitchDeg, 0.548),
    };
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      v3(-0.22, -0.35, -0.90),
      v3(-0.22, -0.35, 0.90)
    );
    const shAng = jointAngleDeg(torso.shoulders.left, torso.shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          cable: {
            anchors: [v3(-0.56, 0.34, -1.04), v3(-0.56, 0.34, 1.04)],
            targets: [arms.wrists.left, arms.wrists.right],
            handleKind: 'single',
          },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: -0.56,
                z: -1.04,
                pulleyY: 0.34,
                target: arms.wrists.left,
                attachment: { kind: 'd_handle', left: arms.wrists.left, right: arms.wrists.left },
              },
              {
                x: -0.56,
                z: 1.04,
                pulleyY: 0.34,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
            ],
          },
        },
        cameraTarget: v3(0.0, 1.02, 0),
        cameraDist: 3.05,
      },
      'shoulder',
      shAng
    );
  }

  // =========================================================================
  // 4. DIP ALLE PARALLELE & BENCH TRICEPS DIP
  // =========================================================================
  if (arch === 'ex_dip_parallele' || arch === 'ex_dip_panca_tricipiti') {
    stretchFactor = d;
    stretchAtHalf = true;
    if (arch === 'ex_dip_panca_tricipiti') {
      const benchY = 0.45;
      const pelvis = v3(0.06, lerp(0.46, 0.24, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(6, 12, d));
      const ankles = pair(0.76, 0.06, 0.14);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(0.2, 1, 0), 0);
      const wristsT = pair(-0.18, benchY, 0.24);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.75, 0.55, -0.35), v3(-0.75, 0.55, 0.35));
      const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          ...legs,
          palmDir: v3(1, 0, 0),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(-0.34, benchY, 0), backAngleDeg: 0, seatLength: 0.44 },
          },
          cameraTarget: v3(0.18, 0.55, 0),
          cameraDist: 2.35,
        },
        'elbow',
        elbowAng
      );
    }

    const barY = 1.24;
    const pelvisY = lerp(1.26, 0.94, d);
    const pelvis = v3(lerp(0.0, -0.06, d), pelvisY, 0);
    const torso = buildUprightTorso(pelvis, lerp(18, 28, d));
    const thighAng = (-76 * Math.PI) / 180;
    const shinAng = (-138 * Math.PI) / 180;
    const knees = {
      left: v3(torso.hips.left.x + Math.cos(thighAng) * SEG.thigh, torso.hips.left.y + Math.sin(thighAng) * SEG.thigh, -0.11),
      right: v3(torso.hips.right.x + Math.cos(thighAng) * SEG.thigh, torso.hips.right.y + Math.sin(thighAng) * SEG.thigh, 0.11),
    };
    const ankles = {
      left: v3(knees.left.x + Math.cos(shinAng) * SEG.shin, knees.left.y + Math.sin(shinAng) * SEG.shin, -0.10),
      right: v3(knees.right.x + Math.cos(shinAng) * SEG.shin, knees.right.y + Math.sin(shinAng) * SEG.shin, 0.10),
    };
    const feet = makeFeet(ankles, 0.08, -28);
    const wristsT = pair(0.06, barY, 0.28);
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      v3(-0.85, 0.2, -0.45),
      v3(-0.85, 0.2, 0.45)
    );
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: 0.006,
        thoracicCurveOffsetM: 0.004,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees,
        ankles,
        footHeels: feet.heels,
        footToes: feet.toes,
        palmDir: v3(1, 0, 0),
        apparatus: {
          dipBars: { y: barY, spacing: 0.56 },
        },
        cameraTarget: v3(0, 1.15, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 5. PULL-UPS (TRAZIONI / CHIN-UP) & HANGING LEG RAISE
  // =========================================================================
  if (arch === 'ex_trazioni_prone' || arch === 'ex_trazioni_supine_chinup' || arch === 'ex_hanging_leg_raise') {
    const barY = 2.32;
    if (arch === 'ex_trazioni_prone' || arch === 'ex_trazioni_supine_chinup') {
      const isChin = arch === 'ex_trazioni_supine_chinup';
      stretchFactor = 1 - d; // d=0 dead hang (stretched), d=1 chin/chest at bar
      stretchAtHalf = false;
      const pelvisY = lerp(1.31, 1.79, d);
      const pelvis = v3(lerp(0.02, -0.07, d), pelvisY, 0);
      const torso = buildUprightTorso(pelvis, lerp(-5, -14, d));
      const thighAng = (-84 * Math.PI) / 180;
      const shinAng = (-132 * Math.PI) / 180;
      const knees = {
        left: v3(torso.hips.left.x + Math.cos(thighAng) * SEG.thigh, torso.hips.left.y + Math.sin(thighAng) * SEG.thigh, -0.10),
        right: v3(torso.hips.right.x + Math.cos(thighAng) * SEG.thigh, torso.hips.right.y + Math.sin(thighAng) * SEG.thigh, 0.10),
      };
      const ankles = {
        left: v3(knees.left.x + Math.cos(shinAng) * SEG.shin, knees.left.y + Math.sin(shinAng) * SEG.shin, -0.09),
        right: v3(knees.right.x + Math.cos(shinAng) * SEG.shin, knees.right.y + Math.sin(shinAng) * SEG.shin, 0.09),
      };
      const feet = makeFeet(ankles, 0.1, -25);
      const wristsT = pair(0, barY, isChin ? 0.23 : 0.36);
      const arms = solveSymmetricArms(
        torso.shoulders,
        wristsT,
        isChin ? v3(0.75, -0.45, -0.35) : v3(0.35, -0.4, -0.85),
        isChin ? v3(0.75, -0.45, 0.35) : v3(0.35, -0.4, 0.85)
      );
      const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.012,
          thoracicCurveOffsetM: -0.01,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: isChin ? v3(1, 0, 0) : v3(-1, 0, 0),
          apparatus: {
            pullupBar: { x: 0, y: barY, width: 1.25 },
          },
          cameraTarget: v3(0, 1.62, 0),
          cameraDist: 2.95,
        },
        'elbow',
        elbowAng
      );
    } else {
      // Hanging leg raise: hands locked solidly on bar, legs & posterior pelvic tilt curl smoothly up
      stretchFactor = 1 - d; // d=1 legs raised high (shortened abs)
      stretchAtHalf = false;
      const pelvis = v3(lerp(0, -0.05, d), 1.33, 0);
      const torso = buildUprightTorso(pelvis, lerp(-2, -11, d));
      const legAng = lerp(-86, 22, d); // degrees from +X horizontal
      const rad = (legAng * Math.PI) / 180;
      const kneeOff = v3(Math.cos(rad) * SEG.thigh, Math.sin(rad) * SEG.thigh, 0);
      const shinAng = ((legAng - lerp(6, 18, d)) * Math.PI) / 180;
      const sDirX = Math.cos(shinAng);
      const sDirY = Math.sin(shinAng);
      const fFwdX = -sDirY;
      const fFwdY = sDirX;
      const shinOff = v3(sDirX * SEG.shin, sDirY * SEG.shin, 0);
      const knees = {
        left: add(torso.hips.left, kneeOff),
        right: add(torso.hips.right, kneeOff),
      };
      const ankles = {
        left: add(knees.left, shinOff),
        right: add(knees.right, shinOff),
      };
      const feet = {
        heels: {
          left: v3(ankles.left.x + sDirX * 0.05 - fFwdX * 0.04, ankles.left.y + sDirY * 0.05 - fFwdY * 0.04, ankles.left.z),
          right: v3(ankles.right.x + sDirX * 0.05 - fFwdX * 0.04, ankles.right.y + sDirY * 0.05 - fFwdY * 0.04, ankles.right.z),
        },
        toes: {
          left: v3(ankles.left.x + sDirX * 0.05 + fFwdX * 0.14, ankles.left.y + sDirY * 0.05 + fFwdY * 0.14, ankles.left.z),
          right: v3(ankles.right.x + sDirX * 0.05 + fFwdX * 0.14, ankles.right.y + sDirY * 0.05 + fFwdY * 0.14, ankles.right.z),
        },
      };
      const wristsT = pair(0, barY, 0.24);
      const arms = solveSymmetricArms(
        torso.shoulders,
        wristsT,
        v3(0.4, 0, -0.8),
        v3(0.4, 0, 0.8)
      );
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, knees.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: lerp(0, 0.045, d),
          thoracicCurveOffsetM: lerp(0, 0.02, d),
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            pullupBar: { x: 0, y: barY, width: 1.2 },
          },
          cameraTarget: v3(0.15, 1.38, 0),
          cameraDist: 2.95,
        },
        'hip',
        hipAng
      );
    }
  }

  // =========================================================================
  // 6. LAT MACHINE (NEUTRAL / WIDE) & PULLEY BASSO (SINGLE / BILATERAL)
  // =========================================================================
  if (
    arch === 'ex_lat_machine_neutra' ||
    arch === 'ex_lat_machine_larga' ||
    arch === 'ex_pulley_basso_singolo' ||
    arch === 'ex_pulley_basso_bilaterale'
  ) {
    const isLat = arch === 'ex_lat_machine_neutra' || arch === 'ex_lat_machine_larga';
    const isWideLat = arch === 'ex_lat_machine_larga';
    const isBiRow = arch === 'ex_pulley_basso_bilaterale';
    stretchFactor = 1 - d; // d=0 arms extended (stretched), d=1 pulled in
    stretchAtHalf = false;
    const seatY = 0.48;
    const pelvis = v3(-0.10, seatY + 0.08, 0);
    // Evidence-based slight lean (10°-22° on lat, 8° forward -> 6° upright on seated cable row)
    const torso = buildBenchTorso(pelvis, isLat ? lerp(10, 22, d) : lerp(-8, 6, d));
    // Soft ~25°-30° knee bend on seated row (NOT locked 180°!) so feet plant cleanly on angled footplates
    const ankles = pair(isLat ? 0.26 : 0.48, isLat ? 0.06 : 0.28, 0.16);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.55, 0), 0, isLat ? 0 : 32);

    const wristsT = isLat
      ? pair(
          lerp(torso.shoulders.left.x + 0.10, torso.shoulders.left.x + 0.14, d),
          lerp(torso.shoulders.left.y + 0.50, torso.shoulders.left.y - 0.04, d),
          isWideLat ? 0.36 : 0.16
        )
      : isBiRow
        ? pair(
            lerp(torso.shoulders.left.x + 0.50, torso.shoulders.left.x + 0.13, d),
            lerp(torso.shoulders.left.y - 0.10, torso.shoulders.left.y - 0.22, d),
            0.10
          )
        : {
            left: v3(
              lerp(torso.shoulders.left.x + 0.50, torso.shoulders.left.x + 0.12, d),
              lerp(torso.shoulders.left.y - 0.10, torso.shoulders.left.y - 0.22, d),
              -0.16
            ),
            right: v3(torso.shoulders.right.x + 0.20, pelvis.y + 0.11, 0.20),
          };
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      isLat
        ? isWideLat
          ? v3(0.45, -0.5, -0.75)
          : v3(0.85, -0.45, -0.25)
        : v3(-0.92, -0.32, -0.28),
      isLat
        ? isWideLat
          ? v3(0.45, -0.5, 0.75)
          : v3(0.85, -0.45, 0.25)
        : isBiRow
          ? v3(-0.92, -0.32, 0.28)
          : v3(-0.3, -0.8, 0.4)
    );
    const elbowAng = jointAngleDeg(torso.shoulders.left, arms.elbows.left, arms.wrists.left);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.01,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: isWideLat ? v3(-1, 0, 0) : v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.52 },
          machine: isLat
            ? {
                kind: 'lat_pulldown',
                towerX: 0.68,
                seatPos: v3(pelvis.x, seatY, 0),
                kneePos: legs.knees.right,
                barLeft: arms.wrists.left,
                barRight: arms.wrists.right,
                pulleyPos: v3(0.08, 2.22, 0),
              }
            : {
                kind: 'seated_row',
                towerX: 1.06,
                seatPos: v3(pelvis.x, seatY, 0),
                footPos: ankles.right,
                pulleyPos: v3(1.02, 0.64, isBiRow ? 0 : -0.16),
                leftHand: arms.wrists.left,
                rightHand: isBiRow ? arms.wrists.right : arms.wrists.left,
              },
        },
        cameraTarget: v3(0.22, 1.02, 0),
        cameraDist: isLat ? 3.15 : 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 7. ROWS (BARBELL, CHEST-SUPPORTED, T-BAR, ONE-ARM DB), SHRUGS & PULLOVER
  // =========================================================================
  if (
    arch === 'ex_rematore_bilanciere' ||
    arch === 'ex_rematore_chest_supported' ||
    arch === 'ex_tbar_row_bil' ||
    arch === 'ex_rematore_manubrio_singolo' ||
    arch === 'ex_scrollate_bilanciere' ||
    arch === 'ex_pullover_cavo_corda'
  ) {
    if (arch === 'ex_scrollate_bilanciere') {
      stretchFactor = 1 - d; // d=0 depressed traps (stretch), d=1 shrugged up (shortened)
      stretchAtHalf = false;
      const pelvis = v3(0, 0.89, 0);
      const torso = buildUprightTorso(pelvis, 4);
      const shLift = lerp(0, 0.055, d);
      const sh = {
        left: v3(torso.shoulders.left.x, torso.shoulders.left.y + shLift, torso.shoulders.left.z),
        right: v3(torso.shoulders.right.x, torso.shoulders.right.y + shLift, torso.shoulders.right.z),
      };
      const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.15, 0), 0);
      const barY = sh.left.y - 0.54;
      const wristsT = pair(sh.left.x + 0.12, barY, 0.25);
      const arms = solveSymmetricArms(sh, wristsT, v3(-0.3, 0, -0.5), v3(-0.3, 0, 0.5));
      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.005,
          shoulders: sh,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          ...legs,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            barbell: {
              center: v3(sh.left.x + 0.12, barY, 0),
              halfLength: 0.90,
              plateRadius: 0.21,
              plateThickness: 0.048,
            },
          },
          cameraTarget: v3(0, 0.98, 0),
          cameraDist: 2.55,
        },
        'shoulder',
        Math.round(lerp(0, 22, d))
      );
    }

    if (arch === 'ex_rematore_manubrio_singolo') {
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const benchY = 0.45;
      const pelvis = v3(-0.24, benchY + 0.34, 0.14);
      const torso = buildUprightTorso(pelvis, 74, -14);
      const leftKneeOnBench = v3(-0.24, benchY + 0.055, -0.02);
      const leftAnkleOnBench = v3(-0.56, benchY + 0.055, -0.02);
      const rightLeg = solveIK3D(
        { x: torso.hips.right.x, y: torso.hips.right.y, z: 0.26 },
        v3(-0.18, 0.06, 0.28),
        SEG.thigh,
        SEG.shin,
        v3(1, 0.2, 0)
      );
      const ankles = { left: leftAnkleOnBench, right: rightLeg.end };
      const knees = { left: leftKneeOnBench, right: rightLeg.mid };
      const feet = makeFeet(ankles, 0, 0);
      const leftHand = v3(torso.shoulders.left.x + 0.02, benchY + 0.03, -0.02);
      const rightHand = v3(
        lerp(torso.shoulders.right.x + 0.04, torso.shoulders.right.x - 0.14, d),
        lerp(torso.shoulders.right.y - 0.50, torso.shoulders.right.y - 0.18, d),
        0.24
      );
      const arms = solveSymmetricArms(torso.shoulders, { left: leftHand, right: rightHand }, v3(-0.2, 0.2, -0.5), v3(-0.85, 0.35, 0.35));
      const elbowAngR = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);
      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.008,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.15 },
            dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0.02, 0.72, 0),
          cameraDist: 2.35,
        },
        'elbow',
        elbowAngR
      );
    }

    stretchFactor = 1 - d; // d=0 stretched, d=1 contracted
    stretchAtHalf = false;
    const isChestSupp = arch === 'ex_rematore_chest_supported';
    const isTbar = arch === 'ex_tbar_row_bil';
    const isPullover = arch === 'ex_pullover_cavo_corda';
    const isPendlay = arch === 'ex_rematore_bilanciere';

    // Pendlay row: deep ~76° hip hinge with knees softly bent so barbell starts cleanly near mid-shin/floor
    const pelvis = isPendlay
      ? v3(-0.26, 0.74, 0)
      : v3(-0.18, isChestSupp ? 0.78 : 0.80, 0);
    const leanDeg = isPullover ? 40 : isPendlay ? 76 : isChestSupp ? 48 : 56;
    const torso = buildUprightTorso(pelvis, leanDeg, isPendlay ? -22 : -18);
    const ankles = pair(isPendlay ? -0.02 : isChestSupp ? -0.18 : 0.04, 0.06, 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.25, 0), 0);

    let wristsT: BilateralPair;
    let pulloverRad = 0;
    if (isPullover) {
      // Constant-radius straight-arm pullover arc with locked soft elbow (~22°)
      // Sweeps smoothly from overhead stretch (+48°) down to mid-thigh contraction (-62°)
      const armAngle = lerp(48, -62, d);
      pulloverRad = (armAngle * Math.PI) / 180;
      const rLen = 0.535;
      wristsT = pair(
        torso.shoulders.left.x + Math.cos(pulloverRad) * rLen,
        torso.shoulders.left.y + Math.sin(pulloverRad) * rLen,
        0.14
      );
    } else if (isPendlay) {
      // Pure vertical pull from near floor/mid-shin (plates ~floor) straight up under lower sternum
      const shX = torso.shoulders.left.x;
      const shY = torso.shoulders.left.y;
      wristsT = pair(
        lerp(shX + 0.02, shX - 0.04, d),
        lerp(0.28, shY - 0.16, d),
        0.30
      );
    } else {
      const startY = torso.shoulders.left.y - 0.50;
      const endY = torso.shoulders.left.y - 0.18;
      const startX = torso.shoulders.left.x + 0.06;
      const endX = torso.shoulders.left.x - 0.12;
      wristsT = pair(lerp(startX, endX, d), lerp(startY, endY, d), isTbar ? 0.12 : isChestSupp ? 0.28 : 0.26);
    }

    // Dynamic perpendicular pole hint for pullover so elbows stay gently bent & NEVER flip across horizontal!
    const pulloverPole = v3(-Math.sin(pulloverRad) * 0.4 - 0.2, Math.cos(pulloverRad) * -0.5, 0);
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      isPullover
        ? v3(pulloverPole.x, pulloverPole.y, -0.85)
        : v3(-0.65, 0.55, -0.52),
      isPullover
        ? v3(pulloverPole.x, pulloverPole.y, 0.85)
        : v3(-0.65, 0.55, 0.52)
    );
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);
    const barCenter = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );

    // Build V-rope apex slightly toward the high pulley so split rope + stopper ends read clearly
    const poPulley = v3(1.16, 1.96, 0);
    const poDir = norm(sub(poPulley, barCenter));
    const poApex = add(barCenter, scale(poDir, 0.16));

    // Wrist-safe palm direction: strictly perpendicular to forearm on pullover (neutral rope grip!)
    const rowPalmDir = isPullover
      ? v3(0, 0, -1)
      : isPendlay
        ? v3(-1, -0.25, 0)
        : v3(-1, 0, 0);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.01,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: rowPalmDir,
        apparatus: isPullover
          ? {
              machine: {
                kind: 'cable_towers',
                towers: [
                  {
                    x: poPulley.x,
                    z: 0,
                    pulleyY: poPulley.y,
                    target: poApex,
                    attachment: {
                      kind: 'rope',
                      left: arms.wrists.left,
                      right: arms.wrists.right,
                      apex: poApex,
                    },
                  },
                ],
              },
            }
          : isTbar
            ? {
                machine: {
                  kind: 'tbar_row',
                  pivotX: -0.62,
                  barCenter,
                },
              }
            : isChestSupp
              ? {
                  bench: {
                    kind: 'chest_pad',
                    seatPos: v3(-0.22, 0.62, 0),
                    backAngleDeg: 42,
                    seatLength: 0.40,
                  },
                  machine: {
                    kind: 'tbar_row',
                    pivotX: 0.85,
                    barCenter,
                    chestPad: { seatPos: v3(-0.22, 0.62, 0), backAngleDeg: 42 },
                  },
                }
              : {
                  barbell: {
                    center: barCenter,
                    halfLength: 0.88,
                    plateRadius: 0.20,
                    plateThickness: 0.045,
                  },
                },
        cameraTarget: v3(0.05, isPendlay ? 0.72 : 0.88, 0),
        cameraDist: isPullover || isTbar ? 2.85 : 2.55,
      },
      isPullover ? 'shoulder' : 'elbow',
      isPullover ? shAng : jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right)
    );
  }

  // =========================================================================
  // 8. OVERHEAD PRESS (MILITARY PRESS, SEATED DB, ARNOLD PRESS, SHOULDER MACHINE)
  // =========================================================================
  if (
    arch === 'ex_military_press_bil' ||
    arch === 'ex_lento_manubri_seduto' ||
    arch === 'ex_arnold_press_man' ||
    arch === 'ex_shoulder_press_macchina'
  ) {
    const isShMachine = arch === 'ex_shoulder_press_macchina';
    const isArnold = arch === 'ex_arnold_press_man';
    const isSeated = arch === 'ex_lento_manubri_seduto' || isArnold || isShMachine;
    stretchFactor = 1 - d; // d=0 bottom rack (stretched), d=1 overhead lockout
    stretchAtHalf = false;

    const pelvis = isSeated ? v3(-0.08, 0.54, 0) : v3(0, 0.89, 0);
    const torso = isSeated ? buildBenchTorso(pelvis, 14) : buildUprightTorso(pelvis, lerp(-4, 2, d));
    const ankles = isSeated ? pair(0.32, 0.06, 0.17) : pair(0.0, 0.06, 0.16);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.2, 0), 0);

    const wY = lerp(torso.shoulders.left.y + 0.07, torso.shoulders.left.y + 0.53, d);
    const wX = isArnold
      ? lerp(torso.shoulders.left.x + 0.19, torso.shoulders.left.x + 0.03, d)
      : lerp(torso.shoulders.left.x + 0.13, torso.shoulders.left.x + 0.03, d);
    const wZ = isArnold
      ? lerp(0.14, 0.20, d)
      : isSeated
        ? lerp(0.30, isShMachine ? 0.16 : 0.19, d)
        : 0.27;
    const wristsT = pair(wX, wY, wZ);
    // Arnold starts elbows tucked in front (palms facing athlete) and opens into scapular plane overhead
    const poleL = isArnold
      ? v3(lerp(0.90, 0.55, d), lerp(-0.35, -0.55, d), -lerp(0.24, 0.62, d))
      : v3(0.55, -0.55, -0.62);
    const poleR = isArnold
      ? v3(lerp(0.90, 0.55, d), lerp(-0.35, -0.55, d), lerp(0.24, 0.62, d))
      : v3(0.55, -0.55, 0.62);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, poleL, poleR);
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

    const arnoldPalm = norm(v3(Math.cos(d * Math.PI), 0, -Math.sin(d * Math.PI)));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.015,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: isArnold ? arnoldPalm : v3(-1, 0, 0),
        apparatus: isShMachine
          ? {
              bench: { kind: 'seated', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 76 },
              machine: {
                kind: 'shoulder_press',
                seatPos: v3(pelvis.x, 0.46, 0),
                backAngleDeg: 76,
                leftHand: arms.wrists.left,
                rightHand: arms.wrists.right,
              },
            }
          : isSeated
            ? {
                bench: { kind: 'seated', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 76 },
                dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' },
              }
            : {
                barbell: {
                  center: v3(wX, wY, 0),
                  halfLength: 0.90,
                  plateRadius: 0.18,
                  plateThickness: 0.042,
                },
                machine: {
                  kind: 'squat_rack',
                  rackX: 0.18,
                  rackWidth: 1.08,
                  hookY: 1.32,
                },
              },
        cameraTarget: v3(-0.08, isSeated ? 1.05 : 1.22, 0),
        cameraDist: isShMachine ? 2.85 : 2.75,
      },
      'shoulder',
      shAng
    );
  }

  // =========================================================================
  // 9. LATERAL/FRONT RAISES, FACE PULL, REAR DELT CABLE FLY & REVERSE PEC DECK
  // =========================================================================
  if (
    arch === 'ex_alzate_laterali_cavo' ||
    arch === 'ex_alzate_laterali_man' ||
    arch === 'ex_alzate_laterali_macchina' ||
    arch === 'ex_alzate_frontali_man' ||
    arch === 'ex_alzate_posteriori_cavi' ||
    arch === 'ex_face_pull_cavo' ||
    arch === 'ex_reverse_pec_deck'
  ) {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const isSeated = arch === 'ex_reverse_pec_deck' || arch === 'ex_alzate_laterali_macchina';
    const pelvis = isSeated ? v3(-0.08, 0.54, 0) : v3(0, 0.89, 0);
    const torso = isSeated
      ? buildBenchTorso(pelvis, arch === 'ex_reverse_pec_deck' ? -6 : 6)
      : buildUprightTorso(pelvis, arch === 'ex_alzate_posteriori_cavi' ? 14 : 5);
    const ankles = isSeated ? pair(0.28, 0.06, 0.16) : pair(0, 0.06, 0.15);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.2, 0), 0);

    let wristsT: BilateralPair;
    if (arch === 'ex_alzate_laterali_man' || arch === 'ex_alzate_laterali_macchina') {
      // True scapular plane (~26° forward of coronal plane) constant-radius arc!
      // Soft locked elbow (~18°-22°, Δ = 0.0°) prevents shoulder impingement & arm flipping.
      const pitchDeg = lerp(-76, 2, d);
      wristsT = {
        left: solveFlyArcWrist(torso.shoulders.left, -1, 26, pitchDeg, 0.542),
        right: solveFlyArcWrist(torso.shoulders.right, 1, 26, pitchDeg, 0.542),
      };
    } else if (arch === 'ex_alzate_frontali_man') {
      const pitchDeg = lerp(-80, 6, d);
      wristsT = {
        left: solveFlyArcWrist(torso.shoulders.left, -1, 86, pitchDeg, 0.546),
        right: solveFlyArcWrist(torso.shoulders.right, 1, 86, pitchDeg, 0.546),
      };
    } else if (arch === 'ex_alzate_laterali_cavo') {
      // Working RIGHT arm sweeps smoothly in scaption across front of right hip out to shoulder height
      // without clipping inside torso ribs!
      const pitchDeg = lerp(-74, 4, d);
      const yawDeg = lerp(58, 24, d);
      wristsT = {
        left: v3(torso.shoulders.left.x + 0.02, torso.shoulders.left.y - 0.46, -0.24),
        right: solveFlyArcWrist(torso.shoulders.right, 1, yawDeg, pitchDeg, 0.542),
      };
    } else if (arch === 'ex_face_pull_cavo') {
      // Textbook external-rotation face pull: hands pull apart toward temples/ears while elbows stay high & wide!
      wristsT = pair(
        lerp(torso.shoulders.left.x + 0.52, torso.shoulders.left.x + 0.14, d),
        lerp(torso.shoulders.left.y + 0.04, torso.shoulders.left.y + 0.24, d),
        lerp(0.08, 0.34, d)
      );
    } else {
      // Reverse Pec Deck & Rear Delt Cable Cross Fly: TRUE constant-bend horizontal abduction arc!
      const yawDeg = lerp(80, 6, d);
      wristsT = {
        left: solveFlyArcWrist(torso.shoulders.left, -1, yawDeg, -4, 0.546),
        right: solveFlyArcWrist(torso.shoulders.right, 1, yawDeg, -4, 0.546),
      };
    }

    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      arch === 'ex_face_pull_cavo'
        ? v3(-0.32, 0.12, -0.94)
        : arch === 'ex_alzate_laterali_man' || arch === 'ex_alzate_laterali_cavo' || arch === 'ex_alzate_laterali_macchina'
          ? v3(-0.78, 0.24, -0.58)
          : arch === 'ex_alzate_frontali_man'
            ? v3(-0.2, -0.9, -0.3)
            : v3(-0.3, -0.25, -0.9),
      arch === 'ex_face_pull_cavo'
        ? v3(-0.32, 0.12, 0.94)
        : arch === 'ex_alzate_laterali_man' || arch === 'ex_alzate_laterali_cavo' || arch === 'ex_alzate_laterali_macchina'
          ? v3(-0.78, 0.24, 0.58)
          : arch === 'ex_alzate_frontali_man'
            ? v3(-0.2, -0.9, 0.3)
            : v3(-0.3, -0.25, 0.9)
    );
    const isHorizAbd = arch === 'ex_reverse_pec_deck' || arch === 'ex_alzate_posteriori_cavi';
    const isFacePull = arch === 'ex_face_pull_cavo';
    const shAng = isHorizAbd
      ? jointAngleDeg(torso.shoulders.left, torso.shoulders.right, arms.elbows.right)
      : isFacePull
        ? jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right)
        : jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

    const fpPulley = v3(1.08, 1.54, 0);
    const fpHandMid = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );
    const fpApex = add(fpHandMid, scale(norm(sub(fpPulley, fpHandMid)), 0.17));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir:
          arch === 'ex_alzate_laterali_man' || arch === 'ex_alzate_laterali_cavo'
            ? norm(v3(0, -lerp(0.15, 1.0, d), -lerp(0.98, 0.05, d)))
            : arch === 'ex_alzate_laterali_macchina'
              ? v3(0, -1, 0)
              : arch === 'ex_face_pull_cavo' || arch === 'ex_alzate_posteriori_cavi'
                ? v3(0, 0, -1)
                : arch === 'ex_alzate_frontali_man'
                  ? v3(-1, 0, 0)
                  : v3(0, 0, -1),
        apparatus:
          arch === 'ex_alzate_laterali_man' || arch === 'ex_alzate_frontali_man'
            ? { dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' } }
            : arch === 'ex_alzate_laterali_macchina'
              ? {
                  bench: { kind: 'seated', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 84 },
                  machine: {
                    kind: 'lateral_machine',
                    seatPos: v3(pelvis.x, 0.46, 0),
                    elbowLeft: arms.elbows.left,
                    elbowRight: arms.elbows.right,
                  },
                }
              : arch === 'ex_alzate_laterali_cavo'
                ? {
                    machine: {
                      kind: 'cable_towers',
                      towers: [
                        {
                          x: 0.24,
                          z: -0.78,
                          pulleyY: 0.58,
                          target: arms.wrists.right,
                          attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
                        },
                      ],
                    },
                  }
                : arch === 'ex_alzate_posteriori_cavi'
                  ? {
                      machine: {
                        kind: 'cable_towers',
                        towers: [
                          {
                            x: 0.92,
                            z: -0.58,
                            pulleyY: 1.54,
                            target: arms.wrists.right,
                            attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
                          },
                          {
                            x: 0.92,
                            z: 0.58,
                            pulleyY: 1.54,
                            target: arms.wrists.left,
                            attachment: { kind: 'd_handle', left: arms.wrists.left, right: arms.wrists.left },
                          },
                        ],
                      },
                    }
                  : arch === 'ex_face_pull_cavo'
                    ? {
                        machine: {
                          kind: 'cable_towers',
                          towers: [
                            {
                              x: fpPulley.x,
                              z: 0,
                              pulleyY: fpPulley.y,
                              target: fpApex,
                              attachment: {
                                kind: 'rope',
                                left: arms.wrists.left,
                                right: arms.wrists.right,
                                apex: fpApex,
                              },
                            },
                          ],
                        },
                      }
                    : {
                        bench: { kind: 'chest_pad', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 84, seatLength: 0.48 },
                        machine: {
                          kind: 'pec_deck',
                          seatPos: v3(pelvis.x, 0.46, 0),
                          backAngleDeg: 84,
                          leftHand: arms.wrists.left,
                          rightHand: arms.wrists.right,
                          chestPadFront: true,
                        },
                      },
        cameraTarget: v3(0, isSeated ? 0.98 : 1.08, 0),
        cameraDist: isSeated || arch === 'ex_alzate_posteriori_cavi' ? 2.85 : 2.65,
      },
      isFacePull ? 'elbow' : 'shoulder',
      shAng
    );
  }

  // =========================================================================
  // 10. SQUATS, LUNGES, STEP-UPS, SISSY SQUAT & HACK SQUAT
  // =========================================================================
  if (
    arch === 'ex_back_squat_bil' ||
    arch === 'ex_front_squat_bil' ||
    arch === 'ex_goblet_squat_man' ||
    arch === 'ex_squat_smith' ||
    arch === 'ex_hack_squat' ||
    arch === 'ex_bulgarian_split_squat' ||
    arch === 'ex_affondi_camminati_man' ||
    arch === 'ex_step_up_man' ||
    arch === 'ex_sissy_squat_corpo'
  ) {
    stretchFactor = d;
    stretchAtHalf = true;

    if (arch === 'ex_sissy_squat_corpo') {
      // Bodyweight Sissy Squat: rise onto balls of feet, drive knees forward while hips stay extended in line with lean-back torso
      const pelvis = v3(lerp(0.0, -0.22, d), lerp(0.89, 0.54, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(0, -34, d));
      const kneeX = lerp(0.05, 0.34, d);
      const kneeY = lerp(0.47, 0.28, d);
      const knees = pair(kneeX, kneeY, 0.14);
      const ankles = pair(0.0, lerp(0.09, 0.12, d), 0.14);
      const heels = pair(-0.04, lerp(0.08, 0.12, d), 0.14);
      const toes = pair(0.09, 0.01, 0.14);
      const wristsT = pair(torso.shoulders.left.x + 0.42, torso.shoulders.left.y - 0.10, 0.18);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.2, -0.7, -0.5), v3(0.2, -0.7, 0.5));
      const kneeAng = jointAngleDeg(torso.hips.right, knees.right, ankles.right);
      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.008,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: heels,
          footToes: toes,
          palmDir: v3(0, -1, 0),
          apparatus: {},
          cameraTarget: v3(0.05, 0.72, 0),
          cameraDist: 2.55,
        },
        'knee',
        kneeAng
      );
    }

    if (arch === 'ex_step_up_man') {
      // Box Step-Up: step box IN FRONT (top y=0.36, x=0.22..0.52), working right foot planted on top,
      // trailing left foot lifts upward above the front lip before stepping onto the box
      stretchFactor = 1 - d; // d=0 bottom position with front leg loaded, d=1 standing tall on top
      stretchAtHalf = false;
      const boxY = 0.36;
      const pelvis = v3(lerp(0.02, 0.32, d), lerp(0.78, 1.20, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(20, 4, d));
      const frontAnkle = v3(0.35, boxY + 0.06, 0.14);
      const liftT = clamp(d * 1.45, 0, 1);
      const liftEase = 1 - Math.pow(1 - liftT, 2.2);
      const fwdEase = Math.pow(d, 1.35);
      const backAnkle = v3(
        lerp(-0.22, 0.28, fwdEase),
        lerp(0.06, boxY + 0.06, liftEase) + Math.sin(d * Math.PI) * 0.08,
        -0.14
      );
      const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0));
      const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.85, 0.25, 0));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(ankles.left.x - 0.04, Math.max(0.01, ankles.left.y - 0.05), ankles.left.z),
        right: v3(ankles.right.x - 0.04, boxY + 0.01, ankles.right.z),
      };
      const footToes: BilateralPair = {
        left: v3(ankles.left.x + 0.12, Math.max(0.01, ankles.left.y - 0.05), ankles.left.z),
        right: v3(ankles.right.x + 0.12, boxY + 0.01, ankles.right.z),
      };
      const wristsT = pair(torso.shoulders.left.x + 0.02, torso.shoulders.left.y - 0.54, 0.24);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.3, 0, -0.5), v3(-0.3, 0, 0.5));
      const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees: { left: legL.mid, right: legR.mid },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(0.37, boxY, 0), backAngleDeg: 0, seatLength: 0.32 },
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0.16, 0.88, 0),
          cameraDist: 2.65,
        },
        'knee',
        kneeAng
      );
    }

    if (arch === 'ex_bulgarian_split_squat' || arch === 'ex_affondi_camminati_man') {
      const isBulgarian = arch === 'ex_bulgarian_split_squat';
      const pelvisY = lerp(0.80, 0.48, d);
      const pelvis = v3(lerp(0.04, 0.12, d), pelvisY, 0);
      const torso = buildUprightTorso(pelvis, lerp(8, isBulgarian ? 22 : 12, d));
      const frontAnkle = v3(isBulgarian ? 0.24 : 0.30, 0.06, 0.14);
      const backAnkle = isBulgarian
        ? v3(-0.44, 0.45, -0.14)
        : v3(-0.40, lerp(0.09, 0.14, d), -0.14);
      const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0));
      const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.8, -0.6, 0));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = isBulgarian
        ? {
            left: v3(ankles.left.x + 0.02, ankles.left.y + 0.04, ankles.left.z),
            right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
          }
        : {
            left: v3(ankles.left.x - 0.03, ankles.left.y + 0.06, ankles.left.z),
            right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
          };
      const footToes: BilateralPair = isBulgarian
        ? {
            left: v3(ankles.left.x - 0.13, 0.43, ankles.left.z),
            right: v3(ankles.right.x + 0.13, 0.01, ankles.right.z),
          }
        : {
            left: v3(ankles.left.x + 0.06, 0.01, ankles.left.z),
            right: v3(ankles.right.x + 0.13, 0.01, ankles.right.z),
          };
      const wristsT = pair(torso.shoulders.left.x + 0.02, pelvis.y - 0.10, 0.25);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, 0, -0.6), v3(-0.4, 0, 0.6));
      const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees: { left: legL.mid, right: legR.mid },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            ...(isBulgarian
              ? { bench: { kind: 'flat' as const, seatPos: v3(-0.54, 0.42, 0), backAngleDeg: 0, seatLength: 0.42 } }
              : {}),
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0, 0.78, 0),
          cameraDist: 2.55,
        },
        'knee',
        kneeAng
      );
    }

    const isHack = arch === 'ex_hack_squat';
    const isFront = arch === 'ex_front_squat_bil';
    const isGoblet = arch === 'ex_goblet_squat_man';
    const isSmith = arch === 'ex_squat_smith';

    // Hack Squat slides collinearly down -railDir (+0.588, -0.809) onto a +34° front footplate
    const hackRailRad = (36 * Math.PI) / 180;
    const hackRailUp = v3(-Math.sin(hackRailRad), Math.cos(hackRailRad), 0);
    const hackPadNorm = v3(Math.cos(hackRailRad), Math.sin(hackRailRad), 0);
    const hackTravel = lerp(0, 0.38, d);
    const pelvis = isHack
      ? add(v3(-0.12, 0.86, 0), scale(hackRailUp, -hackTravel))
      : v3(isSmith ? -0.08 : lerp(-0.02, -0.22, d), lerp(0.88, 0.46, d), 0);
    const leanDeg = isHack ? -36 : isFront || isGoblet ? lerp(4, 18, d) : isSmith ? lerp(6, 16, d) : lerp(6, 30, d);
    const torso = buildUprightTorso(pelvis, leanDeg);
    const ankles = pair(isHack ? 0.28 : isSmith ? 0.16 : 0.0, isHack ? 0.22 : 0.06, 0.18);
    const legs = solveSymmetricLegs(
      torso.hips,
      ankles,
      isHack ? v3(0.85, 0.55, 0) : v3(1, 0.15, 0),
      isHack ? 0.12 : 0,
      isHack ? 34 : 0
    );

    const barPos = isFront
      ? v3(torso.shoulders.left.x + 0.11, torso.shoulders.left.y + 0.02, 0)
      : v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
    const hackGripBase = add(
      add(v3(torso.shoulders.left.x, torso.shoulders.left.y, 0), scale(hackPadNorm, 0.09)),
      scale(hackRailUp, -0.06)
    );
    const wristsT = isHack
      ? pair(hackGripBase.x, hackGripBase.y, 0.24)
      : isGoblet
        ? pair(torso.shoulders.left.x + 0.22, torso.shoulders.left.y - 0.14, 0.08)
        : isFront
          ? pair(barPos.x, barPos.y, 0.24)
          : pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      isHack
        ? v3(0.25, -0.65, -0.55)
        : isFront
          ? v3(0.95, 0.25, -0.15)
          : isGoblet
            ? v3(0.35, -0.8, -0.45)
            : v3(-0.55, -0.65, -0.5),
      isHack
        ? v3(0.25, -0.65, 0.55)
        : isFront
          ? v3(0.95, 0.25, 0.15)
          : isGoblet
            ? v3(0.35, -0.8, 0.45)
            : v3(-0.55, -0.65, 0.5)
    );
    const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);
    const hackTorsoMid = add(pelvis, scale(hackRailUp, SEG.torso * 0.50));
    const hackBackCenter = sub(hackTorsoMid, scale(hackPadNorm, 0.125));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: isHack ? v3(0, 0, -1) : v3(1, 0, 0),
        apparatus: isHack
          ? {
              machine: {
                kind: 'hack_squat',
                backPos: hackBackCenter,
                shoulderPos: v3(torso.shoulders.left.x, torso.shoulders.left.y, 0),
                footPos: v3(0.32, 0.18, 0),
              },
            }
          : isGoblet
            ? {
                dumbbells: {
                  left: v3(torso.shoulders.left.x + 0.22, torso.shoulders.left.y - 0.14, 0),
                  right: v3(99, 99, 99),
                  axis: 'y',
                },
              }
            : isSmith
              ? {
                  barbell: {
                    center: barPos,
                    halfLength: 0.96,
                    plateRadius: 0.22,
                    plateThickness: 0.052,
                  },
                  machine: {
                    kind: 'smith_machine',
                    barX: barPos.x,
                    barY: barPos.y,
                    rackWidth: 1.24,
                  },
                }
              : {
                  barbell: {
                    center: barPos,
                    halfLength: 0.96,
                    plateRadius: 0.22,
                    plateThickness: 0.052,
                  },
                  machine: {
                    kind: 'squat_rack',
                    rackX: 0.24,
                    rackWidth: 1.12,
                    hookY: 1.30,
                  },
                },
        cameraTarget: v3(-0.06, 0.88, 0),
        cameraDist: isHack || isSmith ? 2.95 : 2.75,
      },
      'knee',
      kneeAng,
      'hip',
      hipAng
    );
  }

  // =========================================================================
  // 11. LEG PRESS 45° & LEG PRESS CALF RAISE
  // =========================================================================
  if (arch === 'ex_leg_press_45' || arch === 'ex_leg_press_calf_raise') {
    const isCalf = arch === 'ex_leg_press_calf_raise';
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(-0.22, 0.44, 0);
    const torso = buildBenchTorso(pelvis, 56);
    const sledX = isCalf ? lerp(0.46, 0.38, d) : lerp(0.46, 0.06, d);
    const sledY = isCalf ? lerp(1.04, 0.96, d) : lerp(1.04, 0.68, d);
    const ankles = pair(sledX, sledY, 0.17);
    const legL = solveIK3D(torso.hips.left, ankles.left, SEG.thigh, SEG.shin, v3(-0.35, 0.9, 0));
    const legR = solveIK3D(torso.hips.right, ankles.right, SEG.thigh, SEG.shin, v3(-0.35, 0.9, 0));
    const fixedAnkles = { left: legL.end, right: legR.end };
    // Dynamic calf plantar/dorsiflexion angle at sled plate (~115° pointed -> ~74° stretched)
    const calfFootRad = (lerp(116, 152, d) * Math.PI) / 180;
    const footHeels: BilateralPair = isCalf
      ? {
          left: v3(fixedAnkles.left.x - Math.cos(calfFootRad) * 0.04, fixedAnkles.left.y - Math.sin(calfFootRad) * 0.04, fixedAnkles.left.z),
          right: v3(fixedAnkles.right.x - Math.cos(calfFootRad) * 0.04, fixedAnkles.right.y - Math.sin(calfFootRad) * 0.04, fixedAnkles.right.z),
        }
      : {
          left: v3(fixedAnkles.left.x + 0.04, fixedAnkles.left.y - 0.01, fixedAnkles.left.z),
          right: v3(fixedAnkles.right.x + 0.04, fixedAnkles.right.y - 0.01, fixedAnkles.right.z),
        };
    const footToes: BilateralPair = isCalf
      ? {
          left: v3(fixedAnkles.left.x + Math.cos(calfFootRad) * 0.135, fixedAnkles.left.y + Math.sin(calfFootRad) * 0.135, fixedAnkles.left.z),
          right: v3(fixedAnkles.right.x + Math.cos(calfFootRad) * 0.135, fixedAnkles.right.y + Math.sin(calfFootRad) * 0.135, fixedAnkles.right.z),
        }
      : {
          left: v3(fixedAnkles.left.x - 0.08, fixedAnkles.left.y + 0.11, fixedAnkles.left.z),
          right: v3(fixedAnkles.right.x - 0.08, fixedAnkles.right.y + 0.11, fixedAnkles.right.z),
        };
    const wristsT = pair(pelvis.x + 0.05, pelvis.y - 0.05, 0.26);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.5, -0.5, -0.7), v3(-0.5, -0.5, 0.7));
    const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, fixedAnkles.right);
    const sledPos = v3(fixedAnkles.right.x + 0.07, fixedAnkles.right.y + 0.07, 0);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles: fixedAnkles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'incline', seatPos: v3(pelvis.x, 0.36, 0), backAngleDeg: 34 },
          machine: {
            kind: 'leg_press_45',
            seatPos: v3(pelvis.x, 0.36, 0),
            backAngleDeg: 34,
            footPos: sledPos,
          },
        },
        cameraTarget: v3(0.08, 0.82, 0),
        cameraDist: 2.95,
      },
      isCalf ? 'ankle' : 'knee',
      isCalf ? jointAngleDeg(legR.mid, fixedAnkles.right, footToes.right) : kneeAng
    );
  }

  // =========================================================================
  // 12. LEG EXTENSION, SEATED LEG CURL & HIP ABDUCTOR MACHINE
  // =========================================================================
  if (arch === 'ex_leg_extension' || arch === 'ex_seated_leg_curl' || arch === 'ex_abductor_machine') {
    if (arch === 'ex_abductor_machine') {
      stretchFactor = 1 - d; // d=0 knees together, d=1 abducted wide
      stretchAtHalf = false;
      const seatY = 0.52;
      const pelvis = v3(-0.10, seatY + 0.08, 0);
      const torso = buildBenchTorso(pelvis, 10);
      const spreadZ = lerp(0.11, 0.34, d);
      const knees = pair(pelvis.x + SEG.thigh * 0.94, seatY + 0.06, spreadZ);
      const ankles = pair(knees.right.x + 0.04, 0.16, spreadZ + 0.02);
      const feet = makeFeet(ankles, 0.11, 0);
      const wristsT = pair(pelvis.x + 0.08, seatY + 0.02, 0.25);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, -0.6, -0.6), v3(-0.4, -0.6, 0.6));
      const hipAng = Math.round(lerp(18, 68, d));
      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(0, -1, 0),
          apparatus: {
            bench: { kind: 'seated', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 80 },
            machine: {
              kind: 'hip_abductor',
              seatPos: v3(pelvis.x, seatY, 0),
              backAngleDeg: 80,
              kneeLeft: knees.left,
              kneeRight: knees.right,
            },
          },
          cameraTarget: v3(0.0, 0.78, 0),
          cameraDist: 2.65,
        },
        'hip',
        hipAng
      );
    }

    const isExt = arch === 'ex_leg_extension';
    stretchFactor = isExt ? 1 - d : d;
    stretchAtHalf = !isExt;

    const seatY = 0.56;
    const pelvis = v3(-0.14, seatY + 0.08, 0);
    const torso = buildBenchTorso(pelvis, 14);
    const knees = pair(pelvis.x + SEG.thigh, seatY + 0.06, 0.14);

    const shinDeg = isExt ? lerp(-88, -6, d) : lerp(-105, -8, d);
    const rad = (shinDeg * Math.PI) / 180;
    const sDirX = Math.cos(rad);
    const sDirY = Math.sin(rad);
    const footFwdX = -sDirY;
    const footFwdY = sDirX;
    const ankles = {
      left: v3(knees.left.x + sDirX * SEG.shin, knees.left.y + sDirY * SEG.shin, knees.left.z),
      right: v3(knees.right.x + sDirX * SEG.shin, knees.right.y + sDirY * SEG.shin, knees.right.z),
    };
    const feet = {
      heels: {
        left: v3(ankles.left.x + sDirX * 0.05 - footFwdX * 0.04, ankles.left.y + sDirY * 0.05 - footFwdY * 0.04, ankles.left.z),
        right: v3(ankles.right.x + sDirX * 0.05 - footFwdX * 0.04, ankles.right.y + sDirY * 0.05 - footFwdY * 0.04, ankles.right.z),
      },
      toes: {
        left: v3(ankles.left.x + sDirX * 0.05 + footFwdX * 0.14, ankles.left.y + sDirY * 0.05 + footFwdY * 0.14, ankles.left.z),
        right: v3(ankles.right.x + sDirX * 0.05 + footFwdX * 0.14, ankles.right.y + sDirY * 0.05 + footFwdY * 0.14, ankles.right.z),
      },
    };
    const wristsT = pair(pelvis.x + 0.08, seatY + 0.02, 0.25);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, -0.6, -0.6), v3(-0.4, -0.6, 0.6));
    const kneeAng = jointAngleDeg(torso.hips.right, knees.right, ankles.right);
    const anklePadPos = v3(
      ankles.left.x + footFwdX * (isExt ? 0.065 : -0.065),
      ankles.left.y + footFwdY * (isExt ? 0.065 : -0.065),
      0
    );

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees,
        ankles,
        footHeels: feet.heels,
        footToes: feet.toes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'seated', seatPos: v3(pelvis.x + 0.05, seatY, 0), backAngleDeg: 76 },
          machine: {
            kind: 'leg_rotary',
            mode: isExt ? 'extension' : 'seated_curl',
            seatPos: v3(pelvis.x + 0.05, seatY, 0),
            backAngleDeg: 76,
            pivot: v3(knees.right.x, knees.right.y, 0),
            anklePad: anklePadPos,
          },
        },
        cameraTarget: v3(0.06, 0.78, 0),
        cameraDist: 2.65,
      },
      'knee',
      kneeAng
    );
  }

  // =========================================================================
  // 13. LYING LEG CURL (PRONE ROTARY CAM MACHINE)
  // =========================================================================
  if (arch === 'ex_lying_leg_curl') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const padY = 0.56;
    const pelvis = v3(-0.06, padY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, padY + 0.11, 0);
    const head = v3(neckBase.x + SEG.head, padY + 0.14, 0);
    const shoulders = pair(neckBase.x - 0.05, padY + 0.10, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, padY + 0.09, SEG.hipHalfW);
    const knees = pair(hips.left.x - SEG.thigh * 0.996, padY + 0.06, 0.13);

    const shinDeg = lerp(172, 62, d);
    const rad = (shinDeg * Math.PI) / 180;
    const sDirX = Math.cos(rad);
    const sDirY = Math.sin(rad);
    const footFwdX = -sDirY;
    const footFwdY = sDirX;
    const ankles = {
      left: v3(knees.left.x + sDirX * SEG.shin, knees.left.y + sDirY * SEG.shin, knees.left.z),
      right: v3(knees.right.x + sDirX * SEG.shin, knees.right.y + sDirY * SEG.shin, knees.right.z),
    };
    const heels = {
      left: v3(ankles.left.x + sDirX * 0.04 - footFwdX * 0.04, ankles.left.y + sDirY * 0.04 - footFwdY * 0.04, ankles.left.z),
      right: v3(ankles.right.x + sDirX * 0.04 - footFwdX * 0.04, ankles.right.y + sDirY * 0.04 - footFwdY * 0.04, ankles.right.z),
    };
    const toes = {
      left: v3(ankles.left.x + sDirX * 0.04 + footFwdX * 0.14, ankles.left.y + sDirY * 0.04 + footFwdY * 0.14, ankles.left.z),
      right: v3(ankles.right.x + sDirX * 0.04 + footFwdX * 0.14, ankles.right.y + sDirY * 0.04 + footFwdY * 0.14, ankles.right.z),
    };
    const wristsT = pair(0.47, padY - 0.12, 0.23);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.4, -0.7, -0.5), v3(0.4, -0.7, 0.5));
    const kneeAng = jointAngleDeg(hips.right, knees.right, ankles.right);
    const anklePadPos = v3(ankles.left.x - footFwdX * 0.065, ankles.left.y - footFwdY * 0.065, 0);

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels: heels,
        footToes: toes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'prone_pad', seatPos: v3(0.05, padY, 0), backAngleDeg: 0, seatLength: 1.15 },
          machine: {
            kind: 'leg_rotary',
            mode: 'lying_curl',
            seatPos: v3(0.05, padY, 0),
            backAngleDeg: 0,
            pivot: v3(knees.right.x, knees.right.y, 0),
            anklePad: anklePadPos,
          },
        },
        cameraTarget: v3(-0.08, 0.72, 0),
        cameraDist: 2.65,
      },
      'knee',
      kneeAng
    );
  }

  // =========================================================================
  // 14. DEADLIFTS (RDL, DB RDL, GOOD MORNING, PULL-THROUGH, CONV, SUMO) & 45° EXT
  // =========================================================================
  if (
    arch === 'ex_stacco_rumeno_bil' ||
    arch === 'ex_rdl_manubri' ||
    arch === 'ex_good_morning_bil' ||
    arch === 'ex_cable_pull_through' ||
    arch === 'ex_stacco_terra_conv' ||
    arch === 'ex_stacco_sumo_bil' ||
    arch === 'ex_back_extension_45'
  ) {
    if (arch === 'ex_back_extension_45') {
      stretchFactor = d;
      stretchAtHalf = true;
      const hipPad = v3(0.0, 0.62, 0);
      const footPos = v3(-0.56, 0.14, 0);
      const pelvis = v3(hipPad.x + 0.02, hipPad.y + 0.06, 0);
      const leanDeg = lerp(42, 114, d); // 42° aligned w/ legs -> 114° deep flexion over pad
      const torso = buildUprightTorso(pelvis, leanDeg, -14 * (1 - d));
      const ankles = pair(footPos.x + 0.04, footPos.y + 0.06, 0.13);
      const knees = pair((pelvis.x + ankles.right.x) * 0.5, (pelvis.y + ankles.right.y) * 0.5, 0.13);
      const feet = makeFeet(ankles, footPos.y, -40);
      const wristsT = pair(torso.shoulders.left.x + 0.10, torso.shoulders.left.y - 0.12, 0.14);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, -0.6, -0.5), v3(-0.4, -0.6, 0.5));
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, knees.right);
      return finalize(
        {
          orientation: 'prone',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: 0,
          thoracicCurveOffsetM: 0,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(0, -1, 0),
          apparatus: {
            machine: {
              kind: 'roman_chair',
              hipPad,
              footPos,
            },
          },
          cameraTarget: v3(-0.08, 0.62, 0),
          cameraDist: 2.55,
        },
        'hip',
        hipAng
      );
    }

    if (arch === 'ex_good_morning_bil') {
      stretchFactor = d;
      stretchAtHalf = true;
      const pelvis = v3(lerp(0.0, -0.34, d), lerp(0.865, 0.78, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(6, 78, d), -18 * d);
      const ankles = pair(-0.02, 0.06, 0.16);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.12, 0), 0);
      const barPos = add(torso.neckBase, scale(torso.upDir, -0.04));
      const barCenter = v3(barPos.x - 0.08, barPos.y, 0);
      const wristsT = pair(barCenter.x, barCenter.y, 0.34);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);
      const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);
      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.012,
          thoracicCurveOffsetM: -0.008,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          ...legs,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            barbell: {
              center: v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0),
              halfLength: 0.94,
              plateRadius: 0.20,
              plateThickness: 0.046,
            },
          },
          cameraTarget: v3(-0.05, 0.82, 0),
          cameraDist: 2.65,
        },
        'hip',
        hipAng,
        'knee',
        kneeAng
      );
    }

    if (arch === 'ex_cable_pull_through') {
      stretchFactor = d;
      stretchAtHalf = true;
      const pelvis = v3(lerp(0.02, -0.32, d), lerp(0.865, 0.74, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(6, 74, d), -14 * d);
      const ankles = pair(0.02, 0.06, 0.24);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(0.9, 0.12, 0.4), 0);
      // V-rope pulled cleanly between thighs from rear low cable tower (-X)
      const wristsT = pair(lerp(0.11, -0.18, d), lerp(pelvis.y - 0.12, pelvis.y - 0.26, d), 0.08);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.3, -0.3, -0.6), v3(-0.3, -0.3, 0.6));
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);
      const handMid = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);
      const ptPulley = v3(-0.98, 0.26, 0);
      const ptApex = add(handMid, scale(norm(sub(ptPulley, handMid)), 0.15));

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.012,
          thoracicCurveOffsetM: -0.008,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          ...legs,
          palmDir: v3(0, 0, -1),
          apparatus: {
            machine: {
              kind: 'cable_towers',
              towers: [
                {
                  x: ptPulley.x,
                  z: 0,
                  pulleyY: ptPulley.y,
                  target: ptApex,
                  attachment: {
                    kind: 'rope',
                    left: arms.wrists.left,
                    right: arms.wrists.right,
                    apex: ptApex,
                  },
                },
              ],
            },
          },
          cameraTarget: v3(-0.18, 0.76, 0),
          cameraDist: 2.95,
        },
        'hip',
        hipAng
      );
    }

    const isRdl = arch === 'ex_stacco_rumeno_bil' || arch === 'ex_rdl_manubri';
    const isDbRdl = arch === 'ex_rdl_manubri';
    const isSumo = arch === 'ex_stacco_sumo_bil';
    stretchFactor = d;
    stretchAtHalf = true;

    const pelvisY = isRdl ? lerp(0.865, 0.75, d) : isSumo ? lerp(0.855, 0.43, d) : lerp(0.865, 0.507, d);
    const pelvisX = isRdl ? lerp(0.0, -0.32, d) : isSumo ? lerp(0.0, -0.22, d) : lerp(0.0, -0.27, d);
    const pelvis = v3(pelvisX, pelvisY, 0);
    const leanDeg = isRdl ? lerp(5, 72, d) : isSumo ? lerp(4, 42, d) : lerp(5, 55, d);
    const torso = buildUprightTorso(pelvis, leanDeg, -18 * d);
    const ankles = pair(-0.02, 0.06, isSumo ? 0.36 : 0.15);
    const legs = solveSymmetricLegs(
      torso.hips,
      ankles,
      isSumo ? v3(0.65, 0.20, 0.70) : isRdl ? v3(1, 0.10, 0) : v3(1, 0.22, 0),
      0
    );

    // Deadlifts & RDLs hang arms straight (tensioned cable) directly into the barbell/dumbbells
    const shRefY = torso.shoulders.right.y;
    const armHang = 0.553;
    const barY = isRdl ? Math.max(0.32, shRefY - armHang) : Math.max(0.225, shRefY - armHang);
    const barX = isRdl ? lerp(0.135, 0.148, d) : isSumo ? lerp(0.135, 0.145, d) : lerp(0.135, 0.148, d);
    const gripHalfZ = isSumo ? 0.21 : 0.27;
    const wristsT = pair(barX, barY, gripHalfZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.08, 0, -0.35), v3(-0.08, 0, 0.35));
    const exactBarCenter = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);
    const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: isDbRdl
          ? { dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' } }
          : {
              barbell: {
                center: exactBarCenter,
                halfLength: 0.96,
                plateRadius: 0.225,
                plateThickness: 0.052,
              },
            },
        cameraTarget: v3(0, 0.78, 0),
        cameraDist: 2.65,
      },
      'hip',
      hipAng,
      'knee',
      kneeAng
    );
  }

  // =========================================================================
  // 15. HIP THRUST & FLOOR GLUTE BRIDGE
  // =========================================================================
  if (arch === 'ex_hip_thrust_bil' || arch === 'ex_glute_bridge_bil') {
    const isBridge = arch === 'ex_glute_bridge_bil';
    stretchFactor = 1 - d; // d=0 hips low (stretched), d=1 full hip extension (shortened peak)
    stretchAtHalf = false;
    const benchTopY = 0.44;
    const scapPivot = isBridge ? v3(0.30, 0.11, 0) : v3(0.28, benchTopY + 0.08, 0);
    // Torso pivots around scapulae (floor for Glute Bridge, bench edge for Hip Thrust)
    const pelvisY = isBridge ? lerp(0.11, 0.36, d) : lerp(0.18, benchTopY + 0.06, d);
    const pelvisX = scapPivot.x - Math.sqrt(Math.max(0.05, SEG.torso * SEG.torso - (scapPivot.y - pelvisY) ** 2));
    const pelvis = v3(pelvisX, pelvisY, 0);
    const neckBase = isBridge
      ? v3(scapPivot.x + 0.06, 0.11, 0)
      : v3(scapPivot.x + 0.06, scapPivot.y + lerp(0.06, 0.01, d), 0);
    const head = isBridge ? v3(neckBase.x + 0.18, 0.10, 0) : v3(neckBase.x + 0.16, neckBase.y + lerp(0.14, 0.06, d), 0);
    const shoulders = pair(scapPivot.x, scapPivot.y, SEG.shoulderHalfW);
    const hips = pair(pelvis.x, pelvis.y, SEG.hipHalfW);
    const fixedFootX = scapPivot.x - SEG.torso - 0.40;
    const ankles = pair(fixedFootX, 0.06, 0.17);
    const legL = solveIK3D(hips.left, ankles.left, SEG.thigh, SEG.shin, v3(-0.3, 1, 0));
    const legR = solveIK3D(hips.right, ankles.right, SEG.thigh, SEG.shin, v3(-0.3, 1, 0));
    const fixedAnkles = { left: legL.end, right: legR.end };
    const heels = {
      left: v3(fixedAnkles.left.x + 0.04, 0.01, fixedAnkles.left.z),
      right: v3(fixedAnkles.right.x + 0.04, 0.01, fixedAnkles.right.z),
    };
    const toes = {
      left: v3(fixedAnkles.left.x - 0.12, 0.01, fixedAnkles.left.z),
      right: v3(fixedAnkles.right.x - 0.12, 0.01, fixedAnkles.right.z),
    };
    const barCenter = v3(pelvis.x - 0.03, Math.max(0.21, pelvis.y + 0.10), 0);
    const wristsT = pair(barCenter.x, barCenter.y, 0.28);
    const arms = solveSymmetricArms(
      shoulders,
      wristsT,
      v3(0.2, 0.4, -0.8),
      v3(0.2, 0.4, 0.8)
    );
    const hipAng = jointAngleDeg(neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: 0.0,
        thoracicCurveOffsetM: 0.0,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles: fixedAnkles,
        footHeels: heels,
        footToes: toes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          ...(isBridge
            ? {}
            : { bench: { kind: 'hip_thrust' as const, seatPos: v3(0.56, benchTopY, 0), backAngleDeg: 0, seatLength: 0.56 } }),
          barbell: {
            center: barCenter,
            halfLength: 0.88,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(-0.08, isBridge ? 0.36 : 0.48, 0),
        cameraDist: 2.45,
      },
      'hip',
      hipAng
    );
  }

  // =========================================================================
  // 16. CALF RAISES (STANDING MACHINE, SEATED MACHINE & SINGLE-LEG DB)
  // =========================================================================
  if (arch === 'ex_standing_calf_raise' || arch === 'ex_seated_calf_raise' || arch === 'ex_single_leg_calf_man') {
    const isSeated = arch === 'ex_seated_calf_raise';
    const isSingle = arch === 'ex_single_leg_calf_man';
    stretchFactor = d;
    stretchAtHalf = true;
    const blockH = 0.14;
    const heelLift = lerp(0.11, -0.05, d);

    if (isSeated) {
      const seatY = 0.54;
      const pelvis = v3(-0.14, seatY + 0.08, 0);
      const torso = buildBenchTorso(pelvis, 4);
      const ankles = pair(0.24, blockH + 0.05 + heelLift, 0.15);
      const knees = pair(0.26, seatY + 0.04 + heelLift * 0.8, 0.15);
      const heels = pair(0.17, blockH + heelLift, 0.15);
      const toes = pair(0.32, blockH + 0.01, 0.15);
      const wristsT = pair(knees.left.x - 0.02, knees.left.y + 0.08, 0.18);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.2, -0.7, -0.6), v3(-0.2, -0.7, 0.6));
      const ankleAng = jointAngleDeg(knees.right, ankles.right, toes.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees,
          ankles,
          footHeels: heels,
          footToes: toes,
          palmDir: v3(0, -1, 0),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.45 },
            calfBlock: { x: 0.30, y: blockH },
            machine: {
              kind: 'calf_seated',
              seatPos: v3(pelvis.x, seatY, 0),
              blockPos: v3(0.30, blockH, 0),
              kneePos: knees.right,
            },
          },
          cameraTarget: v3(0.08, 0.56, 0),
          cameraDist: 2.45,
        },
        'ankle',
        ankleAng
      );
    } else if (isSingle) {
      const pelvis = v3(0, 0.89 + blockH + heelLift, 0);
      const torso = buildUprightTorso(pelvis, 4);
      const rightAnkle = v3(0, blockH + 0.06 + heelLift, 0.10);
      const legR = solveIK3D(torso.hips.right, rightAnkle, SEG.thigh, SEG.shin, v3(1, 0, 0));
      // Non-working left leg tucked cleanly behind
      const leftKnee = add(torso.hips.left, v3(0.02, -SEG.thigh * 0.96, -0.04));
      const leftAnkle = add(leftKnee, v3(-SEG.shin * 0.82, -SEG.shin * 0.56, 0));
      const ankles = { left: leftAnkle, right: legR.end };
      const heels = {
        left: v3(leftAnkle.x - 0.04, leftAnkle.y - 0.04, leftAnkle.z),
        right: v3(-0.07, blockH + heelLift, 0.10),
      };
      const toes = {
        left: v3(leftAnkle.x + 0.10, leftAnkle.y - 0.08, leftAnkle.z),
        right: v3(0.08, blockH + 0.01, 0.10),
      };
      const wristsT = {
        left: v3(pelvis.x + 0.06, pelvis.y + 0.04, -0.22),
        right: v3(torso.shoulders.right.x + 0.03, pelvis.y - 0.08, 0.23),
      };
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, 0, -0.5), v3(-0.3, 0, 0.5));
      const ankleAng = jointAngleDeg(legR.mid, legR.end, toes.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees: { left: leftKnee, right: legR.mid },
          ankles,
          footHeels: heels,
          footToes: toes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            calfBlock: { x: 0.07, y: blockH },
            dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0, 0.92, 0),
          cameraDist: 2.65,
        },
        'ankle',
        ankleAng
      );
    } else {
      const pelvis = v3(0, 0.89 + blockH + heelLift, 0);
      const torso = buildUprightTorso(pelvis, 2);
      const ankles = pair(0, blockH + 0.06 + heelLift, 0.14);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0, 0), 0);
      const heels = pair(-0.07, blockH + heelLift, 0.14);
      const toes = pair(0.08, blockH + 0.01, 0.14);
      const wristsT = pair(torso.shoulders.left.x + 0.12, torso.shoulders.left.y + 0.04, 0.25);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.3, -0.8, -0.5), v3(-0.3, -0.8, 0.5));
      const ankleAng = jointAngleDeg(legs.knees.right, ankles.right, toes.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees: legs.knees,
          ankles,
          footHeels: heels,
          footToes: toes,
          palmDir: v3(1, 0, 0),
          apparatus: {
            calfBlock: { x: 0.07, y: blockH },
            machine: {
              kind: 'calf_standing',
              blockPos: v3(0.07, blockH, 0),
              shoulderPos: v3(torso.shoulders.left.x, torso.shoulders.left.y, 0),
            },
          },
          cameraTarget: v3(-0.08, 0.96, 0),
          cameraDist: 2.85,
        },
        'ankle',
        ankleAng
      );
    }
  }

  // =========================================================================
  // 17. BICEPS CURLS (INCLINE, BAYESIAN, CABLE HAMMER, PREACHER BAR/DB, CONCENTRATION, ALT, BB, HAMMER)
  // =========================================================================
  if (
    arch === 'ex_curl_inclinata_man' ||
    arch === 'ex_curl_bayesian_cavo' ||
    arch === 'ex_cable_rope_hammer_curl' ||
    arch === 'ex_curl_panca_scott' ||
    arch === 'ex_preacher_curl_man' ||
    arch === 'ex_curl_concentrato_man' ||
    arch === 'ex_curl_bilanciere_dritto' ||
    arch === 'ex_curl_alternato_man' ||
    arch === 'ex_hammer_curl_man'
  ) {
    if (arch === 'ex_curl_concentrato_man') {
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const seatY = 0.46;
      const pelvis = v3(-0.08, seatY + 0.08, 0);
      const torso = buildUprightTorso(pelvis, 28);
      const rightAnkle = v3(0.32, 0.06, 0.24);
      const leftAnkle = v3(0.32, 0.06, -0.24);
      const legR = solveIK3D(torso.hips.right, rightAnkle, SEG.thigh, SEG.shin, v3(1, 0.35, 0.35));
      const legL = solveIK3D(torso.hips.left, leftAnkle, SEG.thigh, SEG.shin, v3(1, 0.35, -0.35));
      const feet = makeFeet({ left: legL.end, right: legR.end }, 0);
      const upperAngleDeg = -84;
      const uRad = (upperAngleDeg * Math.PI) / 180;
      const rightElbow = add(torso.shoulders.right, v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, -0.04));
      const leftTarget = v3(legL.mid.x - 0.04, legL.mid.y + 0.06, -0.22);
      const leftArm = solveIK3D(torso.shoulders.left, leftTarget, SEG.upperArm, SEG.forearm, v3(-0.3, 0, -0.7));
      const fRad = (lerp(-78, 42, d) * Math.PI) / 180;
      const rightWrist = add(rightElbow, v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0.02));
      const elbowAng = jointAngleDeg(torso.shoulders.right, rightElbow, rightWrist);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.008,
          shoulders: torso.shoulders,
          elbows: { left: leftArm.mid, right: rightElbow },
          wrists: { left: leftArm.end, right: rightWrist },
          hips: torso.hips,
          knees: { left: legL.mid, right: legR.mid },
          ankles: { left: legL.end, right: legR.end },
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(1, 0, 0),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.65 },
            dumbbells: { left: v3(99, 99, 99), right: rightWrist, axis: 'z' },
          },
          cameraTarget: v3(0.08, 0.72, 0),
          cameraDist: 2.35,
        },
        'elbow',
        elbowAng
      );
    }

    const isIncline = arch === 'ex_curl_inclinata_man';
    const isBayesian = arch === 'ex_curl_bayesian_cavo';
    const isCableHammer = arch === 'ex_cable_rope_hammer_curl';
    const isPreacherBar = arch === 'ex_curl_panca_scott';
    const isPreacherDb = arch === 'ex_preacher_curl_man';
    const isPreacher = isPreacherBar || isPreacherDb;
    const isBarbellCurl = arch === 'ex_curl_bilanciere_dritto';
    const isHammer = arch === 'ex_hammer_curl_man';
    const isAlt = arch === 'ex_curl_alternato_man';

    // Alternating Curl: right arm curls during p in [0..0.5], left arm curls during p in [0.5..1] (both C1-smooth)
    const dR = isAlt ? (wrapped < 0.5 ? cycleDepth(wrapped * 2) : 0) : d;
    const dL = isAlt ? (wrapped >= 0.5 ? cycleDepth((wrapped - 0.5) * 2) : 0) : d;
    stretchFactor = 1 - Math.max(dR, dL);
    stretchAtHalf = false;

    const pelvis = isIncline || isPreacher ? v3(-0.08, 0.54, 0) : v3(0, 0.89, 0);
    const torso = isIncline
      ? buildBenchTorso(pelvis, 38)
      : isPreacher
        ? buildUprightTorso(pelvis, 18)
        : buildUprightTorso(pelvis, isBayesian ? 8 : 3);
    const ankles = isIncline || isPreacher ? pair(0.28, 0.06, 0.16) : pair(0, 0.06, 0.15);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.25, 0), 0);

    const upperAngleDeg = isIncline ? -94 : isBayesian ? -114 : isPreacher ? -44 : -88;
    const uRad = (upperAngleDeg * Math.PI) / 180;
    const elbowOff = v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, 0);
    const hammerOut = isHammer ? 0.036 : isAlt ? 0.032 : isCableHammer ? 0.02 : 0.02;
    const elbows = isBayesian
      ? {
          left: add(torso.shoulders.left, v3(0.02, -SEG.upperArm, -0.02)),
          right: add(torso.shoulders.right, v3(elbowOff.x, elbowOff.y, 0.02)),
        }
      : isPreacherDb
        ? {
            left: add(torso.shoulders.left, v3(-0.04, -SEG.upperArm * 0.94, -0.05)),
            right: add(torso.shoulders.right, v3(elbowOff.x, elbowOff.y, -0.02)),
          }
        : {
            left: add(torso.shoulders.left, v3(elbowOff.x, elbowOff.y, isPreacher ? 0.02 : -hammerOut)),
            right: add(torso.shoulders.right, v3(elbowOff.x, elbowOff.y, isPreacher ? -0.02 : hammerOut)),
          };

    const flexStart = upperAngleDeg + (isPreacher ? 12 : 6);
    const flexEnd = upperAngleDeg + (isPreacher ? 115 : isHammer ? 124 : 132);
    const fRadL = (lerp(flexStart, flexEnd, dL) * Math.PI) / 180;
    const fRadR = (lerp(flexStart, flexEnd, dR) * Math.PI) / 180;
    const wristFlare = isHammer ? 0.018 : isCableHammer ? -0.08 : 0;
    const foreOffL = v3(Math.cos(fRadL) * SEG.forearm, Math.sin(fRadL) * SEG.forearm, -wristFlare);
    const foreOffR = v3(Math.cos(fRadR) * SEG.forearm, Math.sin(fRadR) * SEG.forearm, wristFlare);

    const wrists: BilateralPair = isBayesian
      ? {
          left: add(elbows.left, v3(0.04, -SEG.forearm, 0)),
          right: add(elbows.right, foreOffR),
        }
      : isPreacherDb
        ? {
            left: add(elbows.left, v3(0.16, -0.08, 0.02)),
            right: add(elbows.right, foreOffR),
          }
        : {
            left: add(elbows.left, foreOffL),
            right: add(elbows.right, foreOffR),
          };
    const elbowAng =
      isPreacherDb || isBayesian
        ? jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right)
        : Math.min(
            jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right),
            jointAngleDeg(torso.shoulders.left, elbows.left, wrists.left)
          );
    const barCenter = v3(
      (wrists.left.x + wrists.right.x) * 0.5,
      (wrists.left.y + wrists.right.y) * 0.5,
      0
    );
    const hcPulley = v3(0.92, 0.34, 0);
    const hcApex = add(barCenter, scale(norm(sub(hcPulley, barCenter)), 0.15));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows,
        wrists,
        hips: torso.hips,
        ...legs,
        palmDir: isHammer || isCableHammer ? v3(0, 0, -1) : v3(1, 0, 0),
        apparatus: isIncline
          ? {
              bench: { kind: 'incline', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 52 },
              dumbbells: { left: wrists.left, right: wrists.right, axis: 'z' },
            }
          : isBayesian
            ? {
                machine: {
                  kind: 'cable_towers',
                  towers: [
                    {
                      x: -0.92,
                      z: 0.18,
                      pulleyY: 0.35,
                      target: wrists.right,
                      attachment: { kind: 'd_handle', left: wrists.right, right: wrists.right },
                    },
                  ],
                },
              }
            : isCableHammer
              ? {
                  machine: {
                    kind: 'cable_towers',
                    towers: [
                      {
                        x: hcPulley.x,
                        z: 0,
                        pulleyY: hcPulley.y,
                        target: hcApex,
                        attachment: { kind: 'rope', left: wrists.left, right: wrists.right, apex: hcApex },
                      },
                    ],
                  },
                }
              : isPreacher
                ? {
                    bench: { kind: 'preacher', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 45 },
                    ...(isPreacherDb
                      ? { dumbbells: { left: v3(99, 99, 99), right: wrists.right, axis: 'z' as const } }
                      : {
                          barbell: {
                            center: barCenter,
                            halfLength: 0.48,
                            plateRadius: 0.12,
                            plateThickness: 0.032,
                          },
                        }),
                    machine: {
                      kind: 'preacher_frame',
                      seatPos: v3(pelvis.x, 0.46, 0),
                      padCenter: v3(pelvis.x + 0.25, 0.83, 0),
                      padAngleDeg: 45,
                      barY: 0.62,
                    },
                  }
                : isBarbellCurl
                  ? {
                      barbell: {
                        center: barCenter,
                        halfLength: 0.68,
                        plateRadius: 0.14,
                        plateThickness: 0.036,
                      },
                    }
                  : {
                      dumbbells: { left: wrists.left, right: wrists.right, axis: isHammer ? 'x' : 'z' },
                    },
        cameraTarget: v3(0.04, isIncline || isPreacher ? 0.84 : 1.04, 0),
        cameraDist: isBayesian || isCableHammer ? 2.85 : 2.35,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 18. TRICEPS OVERHEAD (CABLE ROPE / DUMBBELL) & PUSHDOWN (BAR / ROPE)
  // =========================================================================
  if (
    arch === 'ex_french_press_cavo_overhead' ||
    arch === 'ex_estensioni_tricipiti_man_overhead' ||
    arch === 'ex_pushdown_cavo_barra' ||
    arch === 'ex_pushdown_cavo_corda'
  ) {
    const isOverhead = arch === 'ex_french_press_cavo_overhead' || arch === 'ex_estensioni_tricipiti_man_overhead';
    const isDbOverhead = arch === 'ex_estensioni_tricipiti_man_overhead';
    const isRopePush = arch === 'ex_pushdown_cavo_corda';
    stretchFactor = 1 - d;
    stretchAtHalf = false;

    const pelvis = v3(0, 0.89, 0);
    const torso = buildUprightTorso(pelvis, isDbOverhead ? 6 : isOverhead ? 18 : 10);
    const ankles = { left: v3(-0.15, 0.06, -0.14), right: v3(0.15, 0.06, 0.14) };
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.15, 0), 0);

    const upperDeg = isDbOverhead ? 76 : isOverhead ? 58 : -78;
    const uRad = (upperDeg * Math.PI) / 180;
    const elZ = isDbOverhead ? -0.05 : 0.04;
    const elbows = {
      left: add(torso.shoulders.left, v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, elZ)),
      right: add(torso.shoulders.right, v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, -elZ)),
    };
    const fDeg = isDbOverhead ? lerp(206, 70, d) : isOverhead ? lerp(195, 58, d) : lerp(18, -86, d);
    const fRad = (fDeg * Math.PI) / 180;
    const ropeSpread = isRopePush ? lerp(0.02, -0.08, d) : 0.02;
    const wrists = {
      left: add(elbows.left, v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, isDbOverhead ? -0.06 : ropeSpread)),
      right: add(elbows.right, v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, isDbOverhead ? 0.06 : -ropeSpread)),
    };
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right);
    const handMid = v3((wrists.left.x + wrists.right.x) * 0.5, (wrists.left.y + wrists.right.y) * 0.5, 0);
    const pushPulley = v3(0.58, 2.02, 0);
    const pushApex = add(handMid, scale(norm(sub(pushPulley, handMid)), 0.14));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows,
        wrists,
        hips: torso.hips,
        ...legs,
        palmDir: isOverhead || isRopePush ? v3(0, 0, -1) : v3(-1, 0, 0),
        apparatus: isDbOverhead
          ? {
              dumbbells: {
                left: handMid,
                right: v3(99, 99, 99),
                axis: 'forearm',
              },
            }
          : {
              machine: {
                kind: 'cable_towers',
                towers: isOverhead
                  ? [
                      {
                        x: -0.82,
                        z: 0,
                        pulleyY: 1.15,
                        target: add(handMid, scale(norm(sub(v3(-0.82, 1.15, 0), handMid)), 0.14)),
                        attachment: {
                          kind: 'rope',
                          left: wrists.left,
                          right: wrists.right,
                          apex: add(handMid, scale(norm(sub(v3(-0.82, 1.15, 0), handMid)), 0.14)),
                        },
                      },
                    ]
                  : isRopePush
                    ? [
                        {
                          x: pushPulley.x,
                          z: 0,
                          pulleyY: pushPulley.y,
                          target: pushApex,
                          attachment: {
                            kind: 'rope',
                            left: wrists.left,
                            right: wrists.right,
                            apex: pushApex,
                          },
                        },
                      ]
                    : [
                        {
                          x: pushPulley.x,
                          z: 0,
                          pulleyY: pushPulley.y,
                          target: handMid,
                          attachment: {
                            kind: 'bar',
                            left: v3(wrists.left.x, wrists.left.y, wrists.left.z - 0.08),
                            right: v3(wrists.right.x, wrists.right.y, wrists.right.z + 0.08),
                          },
                        },
                      ],
              },
            },
        cameraTarget: v3(0.05, 1.15, 0),
        cameraDist: isDbOverhead ? 2.45 : 2.85,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 19. CORE (CABLE CRUNCH, AB WHEEL, PLANK, WOODCHOPPER, RUSSIAN TWIST)
  // =========================================================================
  if (arch === 'ex_plank_zavorrato') {
    stretchFactor = 0.5;
    stretchAtHalf = false;
    const breath = Math.sin(wrapped * Math.PI * 2) * 0.008;
    const footX = -0.82;
    const bDeg = 12;
    const bRad = (bDeg * Math.PI) / 180;
    const dirX = Math.cos(bRad);
    const dirY = Math.sin(bRad);
    const ankles = pair(footX, 0.06, 0.14);
    const knees = pair(footX + dirX * SEG.shin, 0.06 + dirY * SEG.shin, 0.14);
    const hips = pair(footX + dirX * (SEG.shin + SEG.thigh), 0.06 + dirY * (SEG.shin + SEG.thigh), SEG.hipHalfW);
    const pelvis = v3((hips.left.x + hips.right.x) * 0.5, (hips.left.y + hips.right.y) * 0.5 + breath, 0);
    const neckBase = v3(pelvis.x + dirX * SEG.torso, pelvis.y + dirY * SEG.torso, 0);
    const head = v3(neckBase.x + dirX * SEG.head, neckBase.y + dirY * SEG.head, 0);
    const shoulders = pair(neckBase.x - dirX * 0.05, neckBase.y - dirY * 0.05, SEG.shoulderHalfW);
    const elbows = pair(shoulders.left.x + 0.02, 0.05, 0.18);
    const wrists = pair(elbows.left.x + 0.25, 0.04, 0.13);
    const heels = pair(footX - 0.02, 0.11, 0.14);
    const toes = pair(footX + 0.04, 0.01, 0.14);
    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: 0,
        thoracicCurveOffsetM: 0,
        shoulders,
        elbows,
        wrists,
        hips,
        knees,
        ankles,
        footHeels: heels,
        footToes: toes,
        palmDir: v3(0, -1, 0),
        apparatus: {},
        cameraTarget: v3(0.0, 0.36, 0),
        cameraDist: 2.35,
      },
      'spine',
      178
    );
  }

  if (arch === 'ex_ab_wheel_rollout') {
    stretchFactor = d;
    stretchAtHalf = true;
    const knees = pair(-0.56, 0.08, 0.14);
    const ankles = pair(-0.90, 0.06, 0.14);
    const pelvis = v3(lerp(-0.56, -0.02, d), lerp(0.50, 0.26, d), 0);
    const leanDeg = lerp(18, 76, d);
    const torso = buildUprightTorso(pelvis, leanDeg, -10);
    const wheelPos = v3(lerp(-0.18, 0.68, d), 0.10, 0);
    const wristsT = pair(wheelPos.x, 0.10, 0.14);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.3, -0.6, -0.4), v3(-0.3, -0.6, 0.4));
    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: 0,
        thoracicCurveOffsetM: 0,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees,
        ankles,
        footHeels: pair(-0.94, 0.08, 0.14),
        footToes: pair(-0.90, 0.01, 0.14),
        palmDir: v3(0, -1, 0),
        apparatus: {
          machine: {
            kind: 'ab_wheel',
            center: wheelPos,
          },
        },
        cameraTarget: v3(-0.04, 0.42, 0),
        cameraDist: 2.55,
      },
      'spine',
      Math.round(lerp(155, 178, d))
    );
  }

  if (arch === 'ex_cable_woodchopper') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.89, 0);
    const torso = buildUprightTorso(pelvis, 8);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.24), v3(1, 0.15, 0), 0);
    const sweepZ = lerp(-0.28, 0.28, d);
    const sweepY = lerp(1.52, 0.78, d);
    const handMid = v3(0.33, sweepY, sweepZ);
    const wristsT = {
      left: v3(0.33, sweepY, sweepZ - 0.055),
      right: v3(0.33, sweepY, sweepZ + 0.055),
    };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, -0.55, -0.45), v3(-0.35, -0.55, 0.45));
    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: 0,
        thoracicCurveOffsetM: 0,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(1, 0, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 0.45,
                z: -0.96,
                pulleyY: 1.78,
                target: handMid,
                attachment: {
                  kind: 'bar',
                  left: arms.wrists.left,
                  right: arms.wrists.right,
                },
              },
            ],
          },
        },
        cameraTarget: v3(0.05, 1.05, 0),
        cameraDist: 2.95,
      },
      'spine',
      Math.round(lerp(135, 165, d))
    );
  }

  if (arch === 'ex_russian_twist_kb') {
    stretchFactor = 0.5;
    stretchAtHalf = false;
    const twist = Math.sin(wrapped * Math.PI * 2); // -1 left .. +1 right
    const pelvis = v3(-0.08, 0.14, 0);
    const torso = buildBenchTorso(pelvis, 38);
    const knees = pair(0.28, 0.36, 0.14);
    const ankles = pair(0.56, 0.18, 0.13);
    const feet = makeFeet(ankles, 0.12, 24);
    const handZ = twist * 0.32;
    const wristsT = {
      left: v3(0.24, 0.52, handZ - 0.06),
      right: v3(0.24, 0.52, handZ + 0.06),
    };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.2, -0.8, -0.4), v3(-0.2, -0.8, 0.4));
    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: 0.02,
        thoracicCurveOffsetM: 0.015,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees,
        ankles,
        footHeels: feet.heels,
        footToes: feet.toes,
        palmDir: v3(1, 0, 0),
        apparatus: {
          dumbbells: {
            left: v3(0.24, 0.52, handZ),
            right: v3(99, 99, 99),
            axis: 'z',
          },
        },
        cameraTarget: v3(0.08, 0.42, 0),
        cameraDist: 2.25,
      },
      'spine',
      Math.round(90 + Math.abs(twist) * 42)
    );
  }

  // Cable Crunch (Kneeling Spine Flexion + Cable Tower)
  stretchFactor = 1 - d;
  stretchAtHalf = false;
  const pelvis = v3(-0.14, 0.48, 0);
  const leanDeg = lerp(24, 78, d);
  const torso = buildUprightTorso(pelvis, leanDeg, 20 * d);
  const knees = pair(-0.12, 0.08, 0.14);
  const ankles = pair(-0.46, 0.06, 0.14);
  const heels = pair(-0.50, 0.05, 0.14);
  const toes = pair(-0.48, 0.01, 0.14);
  const wristsT = pair(torso.head.x - 0.02, torso.head.y - 0.04, 0.16);
  const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.7, -0.5, -0.45), v3(0.7, -0.5, 0.45));
  const spineAng = Math.round(lerp(172, 118, d));
  const crunchMid = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);

  return finalize(
    {
      orientation: 'upright',
      pelvisCenter: pelvis,
      neckBase: torso.neckBase,
      head: torso.head,
      lumbarCurveOffsetM: lerp(0.0, 0.065, d),
      thoracicCurveOffsetM: lerp(0.0, 0.045, d),
      shoulders: torso.shoulders,
      elbows: arms.elbows,
      wrists: arms.wrists,
      hips: torso.hips,
      knees,
      ankles,
      footHeels: heels,
      footToes: toes,
      palmDir: v3(-1, 0, 0),
      apparatus: {
        machine: {
          kind: 'cable_towers',
          towers: [
            {
              x: -0.78,
              z: 0,
              pulleyY: 1.92,
              target: add(crunchMid, scale(norm(sub(v3(-0.78, 1.92, 0), crunchMid)), 0.14)),
              attachment: {
                kind: 'rope',
                left: arms.wrists.left,
                right: arms.wrists.right,
                apex: add(crunchMid, scale(norm(sub(v3(-0.78, 1.92, 0), crunchMid)), 0.14)),
              },
            },
          ],
        },
      },
      cameraTarget: v3(-0.08, 0.78, 0),
      cameraDist: 2.85,
    },
    'spine',
    spineAng
  );
}
