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
  kind: 'flat' | 'incline' | 'decline' | 'seated' | 'preacher' | 'hip_thrust' | 'prone_pad' | 'chest_pad';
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
  | {
      kind: 'lat_pulldown';
      towerX: number;
      seatPos: Vec3;
      kneePos: Vec3;
      barLeft: Vec3;
      barRight: Vec3;
      pulleyPos: Vec3;
      handleStyle?: 'wide_bar' | 'neutral_parallel' | 'single_d_handle';
    }
  | {
      kind: 'seated_row';
      towerX: number;
      seatPos: Vec3;
      footPos: Vec3;
      pulleyPos: Vec3;
      leftHand: Vec3;
      rightHand: Vec3;
      handleStyle?: 'v_handle' | 'wide_bar';
    }
  | { kind: 'leg_press_45'; seatPos: Vec3; backAngleDeg: number; footPos: Vec3; mode?: 'press' | 'calf' }
  | { kind: 'hack_squat'; backPos: Vec3; shoulderPos: Vec3; footPos: Vec3 }
  | {
      kind: 'leg_rotary';
      mode: 'extension' | 'seated_curl' | 'lying_curl';
      seatPos: Vec3;
      backAngleDeg: number;
      pivot: Vec3;
      anklePad: Vec3;
      singleLeg?: 'left';
    }
  | { kind: 'calf_standing'; blockPos: Vec3; shoulderPos: Vec3 }
  | { kind: 'calf_seated'; seatPos: Vec3; blockPos: Vec3; kneePos: Vec3 }
  | { kind: 'hip_abductor'; seatPos: Vec3; backAngleDeg: number; kneeLeft: Vec3; kneeRight: Vec3 }
  | { kind: 'lateral_machine'; seatPos: Vec3; elbowLeft: Vec3; elbowRight: Vec3 }
  | { kind: 'preacher_frame'; seatPos: Vec3; padCenter: Vec3; padAngleDeg: number; barY: number }
  | {
      kind: 'tbar_row';
      pivotX: number;
      barCenter: Vec3;
      leftHand?: Vec3;
      rightHand?: Vec3;
      chestPad?: {
        padCenter: Vec3;
        footPos: Vec3;
        padAngleRad: number;
      };
    }
  | {
      kind: 'roman_chair';
      hipPad: Vec3;
      footPos: Vec3;
      anklePad?: Vec3;
      legAngleRad?: number;
    }
  | { kind: 'balance_support'; postPos: Vec3; handPos: Vec3 }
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
          gripAxisL?: Vec3;
          gripAxisR?: Vec3;
        };
      }[];
      stackTravelM?: number;
    }
  | { kind: 'ab_wheel'; center: Vec3 }
  | { kind: 'nordic_bench'; kneePos: Vec3; anklePos: Vec3 }
  | { kind: 'meadows_landmine'; pivotPos: Vec3; gripPos: Vec3 };

export interface ExerciseApparatus {
  barbell?: {
    center: Vec3;
    halfLength: number;
    plateRadius: number;
    plateThickness: number;
    style?: 'straight' | 'ez';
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
  handDir?: { left?: Vec3; right?: Vec3 };
  palmDirOverride?: { left?: Vec3; right?: Vec3 };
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

function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) };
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
  toePitchDeg = 0,
  kneePoleRight?: Vec3
) {
  let poleL = kneePole;
  let poleR = kneePoleRight ?? kneePole;
  // Auto-apply symmetric outward lateral knee pole when stance is wider than hips
  // and caller supplied a sagittal-only pole, preventing medial knee valgus collapse.
  if (
    !kneePoleRight &&
    Math.abs(kneePole.z) < 1e-4 &&
    hips.left.z < 0 &&
    hips.right.z > 0
  ) {
    const stanceOut = Math.max(0, Math.abs(ankles.right.z) - Math.abs(hips.right.z));
    if (stanceOut > 0.01) {
      const lat = Math.min(0.42, stanceOut * 2.4);
      poleL = v3(kneePole.x, kneePole.y, -lat);
      poleR = v3(kneePole.x, kneePole.y, lat);
    }
  }
  const l = solveIK3D(hips.left, ankles.left, SEG.thigh, SEG.shin, poleL);
  const r = solveIK3D(hips.right, ankles.right, SEG.thigh, SEG.shin, poleR);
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
 * Helper for prone chest-supported incline bench poses (30°-40° bench):
 * Knees flex naturally ANTERIOR-INFERIOR (+X, -Y) while toes/balls of the feet
 * brace firmly on the floor behind the bench (zero backward knee hyperextension!).
 */
function solveProneInclineLegs(hips: BilateralPair) {
  const ankles = pair(-0.76, 0.09, 0.20);
  const poleL = v3(0.72, -0.70, -0.14);
  const poleR = v3(0.72, -0.70, 0.14);
  const l = solveIK3D(hips.left, ankles.left, SEG.thigh, SEG.shin, poleL);
  const r = solveIK3D(hips.right, ankles.right, SEG.thigh, SEG.shin, poleR);
  const fixedAnkles: BilateralPair = { left: l.end, right: r.end };
  const footHeels: BilateralPair = {
    left: v3(fixedAnkles.left.x - 0.055, fixedAnkles.left.y + 0.015, fixedAnkles.left.z),
    right: v3(fixedAnkles.right.x - 0.055, fixedAnkles.right.y + 0.015, fixedAnkles.right.z),
  };
  const footToes: BilateralPair = {
    left: v3(fixedAnkles.left.x + 0.085, 0.015, fixedAnkles.left.z),
    right: v3(fixedAnkles.right.x + 0.085, 0.015, fixedAnkles.right.z),
  };
  return {
    knees: { left: l.mid, right: r.mid },
    ankles: fixedAnkles,
    footHeels,
    footToes,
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
    // Unilateral / monopodalic lower-body variants (10)
    'ex_pistol_squat_corpo',
    'ex_affondi_inversi_man',
    'ex_affondi_laterali_man',
    'ex_split_squat_smith',
    'ex_rdl_monopodalico_man',
    'ex_hip_thrust_monopodalico',
    'ex_leg_press_monopodalica',
    'ex_leg_extension_unilaterale',
    'ex_leg_curl_seduto_unilaterale',
    'ex_leg_curl_sdraiato_unilaterale',
    'ex_glute_kickback_cavo',
    'ex_stacco_gambe_tese_bil',
    // Additional 10 iconic staples across Back, Traps, Shoulders, Glutes, Calves & Core
    'ex_pullover_manubrio_panca',
    'ex_scrollate_manubri',
    'ex_shoulder_press_smith',
    'ex_alzate_frontali_cavo',
    'ex_alzate_laterali_egiziane_cavo',
    'ex_alzate_posteriori_90_man',
    'ex_abduzione_anca_cavo',
    'ex_calf_raise_smith',
    'ex_pallof_press_cavo',
    'ex_crunch_declinata',
    // 20 additional high-value staples & variants (Chest, Back, Shoulders, Arms, Legs, Calves, Core)
    'ex_panca_inclinata_smith',
    'ex_spinte_declinata_man',
    'ex_squeeze_press_man',
    'ex_trazioni_presa_neutra',
    'ex_rematore_cavo_in_piedi_singolo',
    'ex_rematore_smith',
    'ex_rack_pull_bil',
    'ex_alzate_laterali_seduto_man',
    'ex_tirate_mento_man',
    'ex_extrarotazioni_cavo',
    'ex_curl_zottman_man',
    'ex_curl_inverso_bil',
    'ex_drag_curl_bil',
    'ex_french_press_inclinata_ez',
    'ex_kickback_manubrio_panca',
    'ex_bulgarian_split_squat_smith',
    'ex_stacco_rumeno_smith',
    'ex_donkey_calf_raise',
    'ex_dead_bug_corpo',
    'ex_crunch_inverso_panca',
    // Batch 2: 20 additional distinct exercises & variants (143 -> 163)
    'ex_panca_piana_smith',
    'ex_pushup_declinati',
    'ex_floor_press_man',
    'ex_rematore_pendlay_bil',
    'ex_rematore_supino_bil',
    'ex_australian_pullup_corpo',
    'ex_push_press_bil',
    'ex_lento_avanti_man_in_piedi',
    'ex_alzate_y_inclinata_man',
    'ex_curl_martello_incrociato_man',
    'ex_curl_cavo_basso_singolo',
    'ex_curl_hercules_cavi',
    'ex_pushdown_presa_inversa_cavo',
    'ex_jm_press_smith',
    'ex_sumo_squat_man',
    'ex_hip_thrust_smith',
    'ex_nordic_hamstring_curl',
    'ex_stacco_valigia_man',
    'ex_v_up_corpo',
    'ex_mountain_climber_corpo',
    // Batch 3: 20 additional distinct exercises & variants (163 -> 183)
    'ex_pushup_diamante_corpo',
    'ex_spinte_inclinata_presa_neutra_man',
    'ex_croci_cavo_unilaterale_petto',
    'ex_meadows_row_bil',
    'ex_pulley_presa_inversa_cavo',
    'ex_scrollate_smith',
    'ex_pull_apart_cavi_alti',
    'ex_arnold_press_in_piedi_man',
    'ex_lento_manubrio_unilaterale_in_piedi',
    'ex_alzate_frontali_bilanciere',
    'ex_tirate_mento_bilanciere_ez',
    'ex_squat_zercher_bil',
    'ex_hack_squat_inverso_smith',
    'ex_good_morning_smith',
    'ex_stacco_sumo_manubrio',
    'ex_glute_bridge_monopodalico',
    'ex_calf_raise_monopodalico_smith',
    'ex_curl_concentrato_cavo',
    'ex_estensioni_tricipiti_singolo_man_overhead',
    'ex_hanging_knee_raise_sbarra',
    // Batch 4: 20 additional distinct exercises & variants (183 -> 203)
    'ex_panca_presa_stretta_smith',
    'ex_spinte_piana_presa_neutra_man',
    'ex_croci_cavo_seduto_petto',
    'ex_lat_machine_presa_stretta_v',
    'ex_rematore_cavo_alto_ginocchia',
    'ex_scrollate_cavo_basso',
    'ex_face_pull_seduto_cavo',
    'ex_alzate_laterali_inclinata_man',
    'ex_lento_avanti_bil_seduto',
    'ex_landmine_press_unilaterale_in_piedi',
    'ex_box_squat_bil',
    'ex_affondi_bulgari_bilanciere',
    'ex_affondi_inversi_smith',
    'ex_stacco_rumeno_unilaterale_cavo',
    'ex_iperestensioni_inversa_panca',
    'ex_calf_raise_bilanciere_in_piedi',
    'ex_curl_panca_scott_cavo',
    'ex_curl_martello_cavo_unilaterale',
    'ex_skullcrusher_manubri_panca',
    'ex_crunch_gambe_90_corpo',
    // Batch 5: 20 additional distinct exercises & variants (203 -> 223)
    'ex_panca_declinata_smith',
    'ex_floor_press_bil',
    'ex_pushup_inclinati_panca',
    'ex_pullover_bilanciere_ez',
    'ex_pulley_cavo_corda_schiena',
    'ex_lat_machine_presa_inversa_stretta',
    'ex_rematore_landmine_singolo',
    'ex_lento_manubri_presa_neutra_seduto',
    'ex_alzate_frontali_alternato_man',
    'ex_alzate_laterali_cavo_incrociato',
    'ex_shrug_bilanciere_dietro',
    'ex_front_squat_smith',
    'ex_affondi_camminati_bil',
    'ex_step_up_bilanciere',
    'ex_stacco_rumeno_unilaterale_bil',
    'ex_hip_thrust_manubrio',
    'ex_calf_raise_seduto_manubri',
    'ex_curl_bilanciere_ez',
    'ex_estensioni_tricipiti_cavo_sopra_testa_singolo',
    'ex_bicycle_crunch_corpo',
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
    arch === 'ex_panca_declinata_bil' ||
    arch === 'ex_panca_piana_man' ||
    arch === 'ex_panca_presa_stretta_bil' ||
    arch === 'ex_croci_manubri_panca' ||
    arch === 'ex_skullcrusher_ez'
  ) {
    if (arch === 'ex_panca_declinata_bil') {
      // 15° Decline Barbell Bench Press: hips higher at -X, head lower at +X, legs hooked over high pad end,
      // bar lowers strictly vertically to lower sternum with 35°-42° elbow tuck and pronated grip!
      stretchFactor = d;
      stretchAtHalf = true;
      const decDeg = 15;
      const decRad = (decDeg * Math.PI) / 180;
      const padFwd = v3(Math.cos(decRad), -Math.sin(decRad), 0); // hips (-X) -> head (+X, lower)
      const padUp = v3(Math.sin(decRad), Math.cos(decRad), 0); // outward normal from supine pad
      const seatCenter = v3(0.02, 0.56, 0);
      const seatLength = 1.24;
      const padTopAt = (x: number) => seatCenter.y - (x - seatCenter.x) * Math.sin(decRad);

      const pelvis = add(v3(-0.26, padTopAt(-0.26), 0), scale(padUp, 0.115));
      const neckBase = add(pelvis, scale(padFwd, SEG.torso));
      const head = add(neckBase, scale(padFwd, SEG.head));
      const shBase = sub(neckBase, scale(padFwd, 0.05));
      const shoulders = pair(shBase.x, shBase.y, SEG.shoulderHalfW);
      const hipBase = sub(pelvis, scale(padFwd, 0.04));
      const hips = pair(hipBase.x, hipBase.y, SEG.hipHalfW);

      const ankleTarget = pair(-0.74, 0.34, 0.17);
      const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.22));
      const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.22));
      const knees = { left: legL.mid, right: legR.mid };
      const ankles = { left: legL.end, right: legR.end };
      const decHeels = {
        left: v3(ankles.left.x + 0.03, ankles.left.y - 0.03, ankles.left.z),
        right: v3(ankles.right.x + 0.03, ankles.right.y - 0.03, ankles.right.z),
      };
      const decToes = {
        left: v3(ankles.left.x - 0.11, ankles.left.y - 0.06, ankles.left.z),
        right: v3(ankles.right.x - 0.11, ankles.right.y - 0.06, ankles.right.z),
      };

      // Vertical bar path over lower sternum (-X toward hips) with 36°-40° tucked elbows
      const barY = lerp(shoulders.left.y + 0.54, shoulders.left.y + 0.19, d);
      const barX = lerp(shoulders.left.x - 0.05, shoulders.left.x - 0.18, d);
      const wristsT = pair(barX, barY, 0.32);
      const arms = solveSymmetricArms(
        shoulders,
        wristsT,
        v3(-0.76, -0.34, -0.56),
        v3(-0.76, -0.34, 0.56)
      );
      const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);
      const shAng = jointAngleDeg(hips.right, shoulders.right, arms.elbows.right);

      return finalize(
        {
          orientation: 'supine',
          pelvisCenter: pelvis,
          neckBase,
          head,
          lumbarCurveOffsetM: -0.022,
          thoracicCurveOffsetM: -0.01,
          shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips,
          knees,
          ankles,
          footHeels: decHeels,
          footToes: decToes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            bench: { kind: 'decline', seatPos: seatCenter, backAngleDeg: -decDeg, seatLength },
            barbell: {
              center: v3(barX, barY, 0),
              halfLength: 0.92,
              plateRadius: 0.21,
              plateThickness: 0.048,
            },
            machine: {
              kind: 'bench_rack',
              rackX: shoulders.left.x + 0.18,
              rackWidth: 1.06,
              hookY: shoulders.left.y + 0.48,
              safetyY: shoulders.left.y + 0.12,
            },
          },
          cameraTarget: v3(0.0, 0.78, 0),
          cameraDist: 2.65,
        },
        'elbow',
        elbowAng,
        'shoulder',
        shAng
      );
    }
    const benchY = 0.45;
    const pelvis = v3(-0.24, benchY + 0.11, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.11, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.12, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.04, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.18);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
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
      // J-curve bar path: starts over shoulders, lowers toward mid-lower sternum (-X toward hips)
      const barY = lerp(benchY + 0.65, benchY + (isDb ? 0.24 : 0.27), d);
      const barX = lerp(shoulders.left.x - 0.03, shoulders.left.x - (isClose ? 0.19 : 0.17), d);
      const gripHalfZ = isClose ? 0.21 : isDb ? lerp(0.22, 0.30, d) : 0.32;
      const wristsT = pair(barX, barY, gripHalfZ);
      // Textbook 30°-45° humeral abduction relative to torso (~31° close-grip, ~36°-38° bench/DB)
      const poleL = isClose ? v3(-0.79, -0.34, -0.51) : v3(-0.75, -0.34, -0.56);
      const poleR = isClose ? v3(-0.79, -0.34, 0.51) : v3(-0.75, -0.34, 0.56);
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
      // Skullcrusher EZ (Triceps): upper arms stay locked ~15° past vertical toward head (+X),
      // hands centered on the ~25° angled cambered EZ-bar grip segments (z = ±0.17m) with ergonomic semi-pronated wrists
      stretchFactor = d;
      stretchAtHalf = true;
      const uRad = (75 * Math.PI) / 180;
      const elbows = {
        left: v3(shoulders.left.x + Math.cos(uRad) * SEG.upperArm, shoulders.left.y + Math.sin(uRad) * SEG.upperArm, -0.17),
        right: v3(shoulders.right.x + Math.cos(uRad) * SEG.upperArm, shoulders.right.y + Math.sin(uRad) * SEG.upperArm, 0.17),
      };
      const fRad = (lerp(76, -32, d) * Math.PI) / 180;
      const wrists = {
        left: v3(elbows.left.x + Math.cos(fRad) * SEG.forearm, elbows.left.y + Math.sin(fRad) * SEG.forearm, -0.17),
        right: v3(elbows.right.x + Math.cos(fRad) * SEG.forearm, elbows.right.y + Math.sin(fRad) * SEG.forearm, 0.17),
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
          palmDir: norm(v3(-0.905, 0, -0.425)),
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
            barbell: {
              center: v3(barX, barY, 0),
              halfLength: 0.6,
              plateRadius: 0.14,
              plateThickness: 0.036,
              style: 'ez',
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
    arch === 'ex_croci_manubri_inclinata' ||
    arch === 'ex_chest_press_convergente' ||
    arch === 'ex_chest_press_inclinata'
  ) {
    const isInclineMachine = arch === 'ex_chest_press_inclinata';
    const isChestMachine = arch === 'ex_chest_press_convergente' || isInclineMachine;
    const isBarIncline = arch === 'ex_panca_inclinata_bil';
    const isInclineFly = arch === 'ex_croci_manubri_inclinata';
    stretchFactor = d;
    stretchAtHalf = true;
    const seatY = 0.46;
    const pelvis = v3(-0.08, seatY + 0.08, 0);
    // Gold-standard 30° incline bench = 60° recline; incline chest press machine = 44° backrest (46° recline)
    const recline = isInclineMachine ? 46 : isChestMachine ? 16 : 60;
    const torso = buildBenchTorso(pelvis, recline);
    const ankles = pair(0.38, 0.06, 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.35, 0), 0);

    // On 60° recline, torso hipward vector is (+0.866, -0.5, 0), chest outward is (+0.5, +0.866, 0).
    let wristsT: BilateralPair;
    if (isInclineFly) {
      // 30° Incline Dumbbell Chest Fly: constant soft elbow bend (~18°, flyR = 0.548m)
      // sweeping from converged overhead above upper chest down into a deep clavicular stretch
      const elevDeg = lerp(74, 12, d);
      const elevRad = (elevDeg * Math.PI) / 180;
      const flyR = 0.548;
      const outLen = Math.sin(elevRad) * flyR;
      const latLen = Math.cos(elevRad) * flyR;
      const chestOut = v3(0.50, 0.866, 0);
      const torsoDown = v3(0.866, -0.50, 0);
      const hipShift = lerp(0.02, 0.09, d);
      wristsT = {
        left: add(
          add(torso.shoulders.left, scale(chestOut, outLen)),
          add(scale(torsoDown, hipShift), v3(0, 0, -latLen))
        ),
        right: add(
          add(torso.shoulders.right, scale(chestOut, outLen)),
          add(scale(torsoDown, hipShift), v3(0, 0, latLen))
        ),
      };
    } else {
      // Touching upper-mid chest with 35°-42° elbow tuck relative to torso keeps shoulders safe and forearms vertical!
      const startW = isInclineMachine
        ? pair(torso.shoulders.left.x + 0.38, torso.shoulders.left.y + 0.32, 0.18)
        : isChestMachine
          ? pair(torso.shoulders.left.x + 0.50, torso.shoulders.left.y - 0.04, 0.16)
          : pair(torso.shoulders.left.x + 0.06, torso.shoulders.left.y + 0.51, isBarIncline ? 0.34 : 0.22);
      const endW = isInclineMachine
        ? pair(torso.shoulders.left.x + 0.15, torso.shoulders.left.y - 0.05, 0.31)
        : isChestMachine
          ? pair(torso.shoulders.left.x + 0.14, torso.shoulders.left.y - 0.16, 0.30)
          : pair(torso.shoulders.left.x + 0.19, torso.shoulders.left.y + 0.10, isBarIncline ? 0.32 : 0.30);

      wristsT = {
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
    }
    // Textbook 30°-45° humeral abduction relative to torso (~37°-40°)
    const poleL = isInclineMachine
      ? v3(0.28, -0.76, -0.58)
      : isChestMachine
        ? v3(-0.28, -0.82, -0.50)
        : isInclineFly
          ? v3(0.45, -0.78, -0.42)
          : v3(0.64, -0.50, -0.58);
    const poleR = isInclineMachine
      ? v3(0.28, -0.76, 0.58)
      : isChestMachine
        ? v3(-0.28, -0.82, 0.50)
        : isInclineFly
          ? v3(0.45, -0.78, 0.42)
          : v3(0.64, -0.50, 0.58);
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
        palmDir: isInclineFly ? v3(0, 0, -1) : v3(-1, 0, 0),
        apparatus: {
          bench: {
            kind: isInclineMachine ? 'incline' : isChestMachine ? 'seated' : 'incline',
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
                  dumbbells: {
                    left: arms.wrists.left,
                    right: arms.wrists.right,
                    axis: isInclineFly ? ('x' as const) : ('z' as const),
                  },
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
    const footX = -0.82;
    const footY = 0.05;
    // Rigid plank body pivots around planted toes from ~22° at top down to ~8° at bottom (zero hand slide!)
    const bodyDeg = lerp(22, 8, d);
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
    // Hands stay solidly planted on the floor (zero sliding across the rep!)
    const wristsT = pair(0.29, 0.025, 0.29);
    // Prone elbow tuck strictly in 30°-45° window relative to torso (~39°)
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.76, 0.32, -0.56), v3(-0.76, 0.32, 0.56));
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
        palmDir: v3(0, -1, 0),
        handDir: { left: v3(1, 0, 0), right: v3(1, 0, 0) },
        apparatus: {},
        cameraTarget: v3(-0.02, 0.38, 0),
        cameraDist: 2.35,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 3. CABLE FLY TRIAD — HIGH-TO-LOW / MID-HEIGHT / LOW-TO-HIGH (CONSTANT-BEND ARC)
  // =========================================================================
  if (
    arch === 'ex_croci_cavi_bassi' ||
    arch === 'ex_croci_cavi_medi' ||
    arch === 'ex_croci_cavi_bassi_low'
  ) {
    const isMidFly = arch === 'ex_croci_cavi_medi';
    const isLowFly = arch === 'ex_croci_cavi_bassi_low';
    stretchFactor = 1 - d; // d=0 wide stretch, d=1 converged chest contraction
    stretchAtHalf = false;
    const pelvis = v3(0, 0.88, 0);
    const torso = buildUprightTorso(pelvis, isLowFly ? 8 : isMidFly ? 11 : 15);
    const ankles = { left: v3(-0.18, 0.06, -0.14), right: v3(0.18, 0.06, 0.14) };
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.15, 0), 0);

    // Pulley height & diagonal/horizontal arc tuned specifically to each chest fiber angle:
    // High-to-Low (1.78m): +24° -> -18° (lower sternal pec)
    // Mid-Cable   (1.24m):  +2° ->  -2° (mid sternocostal pec)
    // Low-to-High (0.34m): -34° -> +18° (upper clavicular pec)
    const pulleyY = isLowFly ? 0.34 : isMidFly ? 1.24 : 1.78;
    const yawDeg = isLowFly ? lerp(14, 78, d) : isMidFly ? lerp(8, 78, d) : lerp(10, 79, d);
    const pitchDeg = isLowFly ? lerp(-34, 18, d) : isMidFly ? lerp(2, -2, d) : lerp(24, -18, d);
    const wristsT: BilateralPair = {
      left: solveFlyArcWrist(torso.shoulders.left, -1, yawDeg, pitchDeg, 0.548),
      right: solveFlyArcWrist(torso.shoulders.right, 1, yawDeg, pitchDeg, 0.548),
    };
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      isLowFly ? v3(-0.28, -0.58, -0.76) : v3(-0.22, -0.20, -0.94),
      isLowFly ? v3(-0.28, -0.58, 0.76) : v3(-0.22, -0.20, 0.94)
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
        palmDir: isLowFly ? norm(v3(0.45, 0.55, -0.70)) : v3(0, 0, -1),
        apparatus: {
          cable: {
            anchors: [v3(-0.56, pulleyY, -1.06), v3(-0.56, pulleyY, 1.06)],
            targets: [arms.wrists.left, arms.wrists.right],
            handleKind: 'single',
          },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: -0.56,
                z: -1.06,
                pulleyY,
                target: arms.wrists.left,
                attachment: { kind: 'd_handle', left: arms.wrists.left, right: arms.wrists.left },
              },
              {
                x: -0.56,
                z: 1.06,
                pulleyY,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
            ],
          },
        },
        cameraTarget: v3(0.0, 1.12, 0),
        cameraDist: 3.15,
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
          palmDir: v3(0, -1, 0),
          handDir: { left: v3(1, 0, 0), right: v3(1, 0, 0) },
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
        palmDir: v3(0, 0, -1),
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
      // Hanging leg raise (2-phase textbook rectus abdominis execution):
      // Phase 1 (d 0 -> 0.45): raise legs smoothly from dead hang (-86°) up to 90° horizontal (neutral spine)
      // Phase 2 (d 0.45 -> 1.0): past 90°, legs keep rising (+48°) while the PELVIS rolls into posterior pelvic tilt
      // (retroversione) and the lower torso curls upward toward the sternum — engaging rectus abdominis, not just iliopsoas!
      stretchFactor = 1 - d; // d=1 pelvis curled & legs raised high (shortened abs)
      stretchAtHalf = false;
      const smoothStep = (e0: number, e1: number, x: number) => {
        const t = clamp((x - e0) / (e1 - e0), 0, 1);
        return t * t * (3 - 2 * t);
      };
      const curl = smoothStep(0.36, 1.0, d);
      // Anchor upper thorax cleanly beneath the pull-up bar so arms stay active and locked to bar with zero drift
      const neckBase = v3(lerp(0.0, -0.06, curl), lerp(1.84, 1.82, curl), 0);
      const head = v3(neckBase.x + lerp(0.01, 0.04, curl), neckBase.y + SEG.head - 0.01, 0);
      const shoulders = pair(neckBase.x - 0.01, neckBase.y - 0.04, SEG.shoulderHalfW);
      // Pelvis curls visibly UPWARD & FORWARD toward sternum (retroversione pelvica + accorciamento addome!)
      const pelvis = v3(lerp(0.0, 0.16, curl), lerp(1.33, 1.46, curl), 0);
      const hips = pair(pelvis.x + lerp(0.0, 0.03, curl), pelvis.y - 0.02 + lerp(0.0, 0.03, curl), SEG.hipHalfW);
      // Legs rise smoothly through 90° (0° horizontal at d≈0.48) and continue up to +48° with pelvic curl!
      const legAng = lerp(-86, 48, d); // degrees from +X horizontal (-86° dead hang -> 0° horizontal -> +48° high curl)
      const rad = (legAng * Math.PI) / 180;
      const kneeOff = v3(Math.cos(rad) * SEG.thigh, Math.sin(rad) * SEG.thigh, 0);
      const shinAng = ((legAng - lerp(6, 16, d)) * Math.PI) / 180;
      const sDirX = Math.cos(shinAng);
      const sDirY = Math.sin(shinAng);
      const fFwdX = -sDirY;
      const fFwdY = sDirX;
      const shinOff = v3(sDirX * SEG.shin, sDirY * SEG.shin, 0);
      const knees = {
        left: add(hips.left, kneeOff),
        right: add(hips.right, kneeOff),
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
        shoulders,
        wristsT,
        v3(0.4, 0, -0.8),
        v3(0.4, 0, 0.8)
      );
      const hipAng = jointAngleDeg(neckBase, pelvis, knees.right);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase,
          head,
          lumbarCurveOffsetM: lerp(0.0, 0.135, curl),
          thoracicCurveOffsetM: lerp(0.0, 0.06, curl),
          shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips,
          knees,
          ankles,
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            pullupBar: { x: 0, y: barY, width: 1.2 },
          },
          cameraTarget: v3(0.16, 1.42, 0),
          cameraDist: 2.95,
        },
        'spine',
        hipAng
      );
    }
  }

  // =========================================================================
  // 6. LAT MACHINE (NEUTRAL / WIDE / SUPINATED) & PULLEY (SINGLE / CLOSE / WIDE)
  // =========================================================================
  if (
    arch === 'ex_lat_machine_neutra' ||
    arch === 'ex_lat_machine_larga' ||
    arch === 'ex_lat_machine_supina' ||
    arch === 'ex_lat_machine_unilaterale' ||
    arch === 'ex_pulley_basso_singolo' ||
    arch === 'ex_pulley_basso_bilaterale' ||
    arch === 'ex_pulley_presa_larga'
  ) {
    if (arch === 'ex_lat_machine_unilaterale') {
      // Single-Arm High-Cable Lat Pulldown (Iliac Focus):
      // Seated on commercial Lat Pulldown station with thighs locked under padded restraint roller,
      // single D-handle clipped to overhead pulley, smooth snap-free iliac arc driving right elbow
      // straight down beside the ribcage/hip while left palm braces solidly on top of the thigh pad!
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const seatY = 0.48;
      const pelvis = v3(-0.10, seatY + 0.08, 0);
      const torso = buildBenchTorso(pelvis, lerp(8, 16, d));
      const ankles = pair(0.26, 0.06, 0.16);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.55, 0), 0, 0);

      const shR = torso.shoulders.right;
      const rightTarget = v3(
        lerp(shR.x + 0.16, shR.x + 0.19, d),
        lerp(shR.y + 0.49, shR.y - 0.02, d),
        lerp(0.17, 0.21, d)
      );
      // Stabilizing left palm rests cleanly on top of the padded thigh restraint roller
      const leftTarget = v3(legs.knees.left.x - 0.06, legs.knees.left.y + 0.185, -0.17);
      const rightPole = v3(lerp(0.32, -0.06, d), -0.92, lerp(0.34, 0.38, d));
      const arms = solveSymmetricArms(
        torso.shoulders,
        { left: leftTarget, right: rightTarget },
        v3(-0.35, -0.60, -0.72),
        rightPole
      );
      const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
          palmDirOverride: { left: v3(0, -1, 0) },
          handDir: { left: v3(0.92, -0.25, 0.08) },
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.52 },
            machine: {
              kind: 'lat_pulldown',
              towerX: 0.68,
              seatPos: v3(pelvis.x, seatY, 0),
              kneePos: legs.knees.right,
              barLeft: arms.wrists.right,
              barRight: arms.wrists.right,
              pulleyPos: v3(0.10, 2.22, 0.06),
              handleStyle: 'single_d_handle',
            },
          },
          cameraTarget: v3(0.18, 1.04, 0.04),
          cameraDist: 3.15,
        },
        'elbow',
        elbowAng
      );
    }

    const isLat =
      arch === 'ex_lat_machine_neutra' ||
      arch === 'ex_lat_machine_larga' ||
      arch === 'ex_lat_machine_supina';
    const isWideLat = arch === 'ex_lat_machine_larga';
    const isSupLat = arch === 'ex_lat_machine_supina';
    const isWideRow = arch === 'ex_pulley_presa_larga';
    const isBiRow = arch === 'ex_pulley_basso_bilaterale' || isWideRow;
    stretchFactor = 1 - d; // d=0 arms extended (stretched), d=1 pulled in
    stretchAtHalf = false;
    const seatY = 0.48;
    const pelvis = v3(-0.10, seatY + 0.08, 0);
    // Evidence-based slight lean (10°-22° on lat, 8° forward -> 6° upright on seated cable row)
    const torso = buildBenchTorso(pelvis, isLat ? lerp(10, 22, d) : lerp(-8, 6, d));
    // Soft ~25°-30° knee bend on seated row with sole aligned flush (exact 60° slope) against angled footplates!
    const ankles = pair(isLat ? 0.26 : 0.50, isLat ? 0.06 : 0.31, 0.16);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.55, 0), 0, 0);
    const rowHeels = pair(0.515, 0.245, 0.16);
    const rowToes = pair(0.515 + 0.19 * 0.50, 0.245 + 0.19 * 0.866, 0.16);
    const rowSoleMid = v3(0.5625, 0.3275, 0.16);

    const wristsT = isLat
      ? pair(
          lerp(torso.shoulders.left.x + 0.12, torso.shoulders.left.x + (isWideLat ? 0.14 : 0.18), d),
          lerp(torso.shoulders.left.y + 0.50, torso.shoulders.left.y - 0.04, d),
          isWideLat ? 0.36 : isSupLat ? 0.21 : 0.16
        )
      : isWideRow
        ? pair(
            // Wide pronated row pulls higher toward lower sternum / xiphoid with flared ~50° elbows for mid-back
            lerp(torso.shoulders.left.x + 0.50, torso.shoulders.left.x + 0.22, d),
            lerp(pelvis.y + 0.32, pelvis.y + 0.28, d),
            0.30
          )
        : isBiRow
          ? pair(
              // Pull handle low toward lower abdomen / iliac crest to keep elbow ~90°-100° (minimal biceps, maximal lats!)
              lerp(torso.shoulders.left.x + 0.51, torso.shoulders.left.x + 0.24, d),
              lerp(pelvis.y + 0.18, pelvis.y + 0.14, d),
              0.10
            )
          : {
              left: v3(
                lerp(torso.shoulders.left.x + 0.51, torso.shoulders.left.x + 0.23, d),
                lerp(pelvis.y + 0.18, pelvis.y + 0.14, d),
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
          : isSupLat
            ? v3(0.55, -0.82, -0.12)
            : v3(0.42, -0.88, -0.14)
        : isWideRow
          ? v3(-0.62, -0.18, -0.76)
          : v3(-0.92, -0.34, -0.22),
      isLat
        ? isWideLat
          ? v3(0.45, -0.5, 0.75)
          : isSupLat
            ? v3(0.55, -0.82, 0.12)
            : v3(0.42, -0.88, 0.14)
        : isWideRow
          ? v3(-0.62, -0.18, 0.76)
          : isBiRow
            ? v3(-0.92, -0.34, 0.22)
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
        ...(isLat ? {} : { footHeels: rowHeels, footToes: rowToes }),
        palmDir: isSupLat
          ? v3(1, 0, 0)
          : isWideLat || isWideRow
            ? v3(-1, 0, 0)
            : v3(0, 0, -1),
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
                handleStyle: isWideLat || isSupLat ? 'wide_bar' : 'neutral_parallel',
              }
            : {
                kind: 'seated_row',
                towerX: 1.06,
                seatPos: v3(pelvis.x, seatY, 0),
                footPos: rowSoleMid,
                pulleyPos: v3(1.02, isWideRow ? 0.72 : 0.56, isBiRow ? 0 : -0.16),
                leftHand: arms.wrists.left,
                rightHand: isBiRow ? arms.wrists.right : arms.wrists.left,
                handleStyle: isWideRow ? 'wide_bar' : 'v_handle',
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
    arch === 'ex_tbar_row_presa_larga' ||
    arch === 'ex_rematore_manubri_panca' ||
    arch === 'ex_tbar_row_bil' ||
    arch === 'ex_rematore_manubrio_singolo' ||
    arch === 'ex_scrollate_bilanciere' ||
    arch === 'ex_pullover_cavo_corda'
  ) {
    if (arch === 'ex_rematore_manubri_panca') {
      // Chest-Supported 30° Incline Bench Dumbbell Row:
      // Sternum anchored flush on 30° incline pad (zero lower-back fatigue), pulling neutral dumbbells
      // smoothly from vertical protraction back toward the hips with 35°-42° elbows!
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const pelvis = v3(-0.18, 0.62, 0);
      const torso = buildUprightTorso(pelvis, 56, -18);
      const legs = solveProneInclineLegs(torso.hips);

      const shX = torso.shoulders.right.x;
      const shY = torso.shoulders.right.y;
      const wristsT = pair(
        lerp(shX + 0.05, shX - 0.19, d),
        lerp(shY - 0.50, shY - 0.24, d),
        lerp(0.23, 0.25, d)
      );
      const arms = solveSymmetricArms(
        torso.shoulders,
        wristsT,
        v3(-0.78, 0.30, -0.54),
        v3(-0.78, 0.30, 0.54)
      );
      const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

      return finalize(
        {
          orientation: 'prone',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.006,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          ...legs,
          palmDir: v3(0, 0, -1),
          apparatus: {
            bench: { kind: 'chest_pad', seatPos: v3(0.04, 0.42, 0), backAngleDeg: 34, seatLength: 0.30 },
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0.06, 0.78, 0),
          cameraDist: 2.55,
        },
        'elbow',
        elbowAng
      );
    }
    if (arch === 'ex_scrollate_bilanciere') {
      stretchFactor = 1 - d; // d=0 depressed traps (stretch), d=1 shrugged up (shortened)
      stretchAtHalf = false;
      const pelvis = v3(0, 0.86, 0);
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
      // Realistic bench tripod: pelvis height keeps right leg planted flat on floor while left thigh & shin match exact SEG lengths
      const pelvis = v3(-0.22, benchY + 0.39, 0.06);
      const torso = buildUprightTorso(pelvis, 78, -14);
      const leftKneeY = benchY + 0.055;
      const leftKneeZ = -0.07;
      const lDy = leftKneeY - torso.hips.left.y;
      const lDz = leftKneeZ - torso.hips.left.z;
      const lDx = -Math.sqrt(Math.max(0.01, SEG.thigh * SEG.thigh - lDy * lDy - lDz * lDz));
      const leftKneeOnBench = v3(torso.hips.left.x + lDx, leftKneeY, leftKneeZ);
      // Left shin runs exact SEG.shin back past the rear edge of the bench so the foot hangs freely off the edge
      const leftAnkleOnBench = v3(leftKneeOnBench.x - SEG.shin, benchY + 0.045, leftKneeZ);
      const leftHeelOffBench = v3(leftAnkleOnBench.x - 0.02, benchY + 0.045, leftKneeZ);
      const leftToeOffBench = v3(leftAnkleOnBench.x - 0.11, benchY - 0.08, leftKneeZ);
      const rightLeg = solveIK3D(
        torso.hips.right,
        v3(-0.22, 0.06, 0.34),
        SEG.thigh,
        SEG.shin,
        v3(0.45, 0.20, 0.85)
      );
      const ankles = { left: leftAnkleOnBench, right: rightLeg.end };
      const knees = { left: leftKneeOnBench, right: rightLeg.mid };
      const feetR = makeFeet({ left: ankles.left, right: ankles.right }, 0, 0);
      // Left hand planted flat on bench pad directly below left shoulder
      const leftHand = v3(torso.shoulders.left.x + 0.02, benchY + 0.025, -0.06);
      // Right hand pulls smoothly back & up toward the right hip (elbow stays at torso height)
      const rightHand = v3(
        lerp(torso.shoulders.right.x + 0.02, torso.shoulders.right.x - 0.20, d),
        lerp(torso.shoulders.right.y - 0.50, torso.shoulders.right.y - 0.28, d),
        0.26
      );
      const arms = solveSymmetricArms(
        torso.shoulders,
        { left: leftHand, right: rightHand },
        v3(-0.25, 0.2, -0.45),
        v3(-0.80, 0.08, 0.50)
      );
      const elbowAngR = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);
      const benchRearEdge = leftAnkleOnBench.x + 0.045;
      const benchFrontEdge = leftHand.x + 0.10;
      const benchLen = benchFrontEdge - benchRearEdge;
      const benchCenterX = (benchFrontEdge + benchRearEdge) * 0.5;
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
          footHeels: { left: leftHeelOffBench, right: feetR.heels.right },
          footToes: { left: leftToeOffBench, right: feetR.toes.right },
          palmDir: v3(0, 0, -1),
          palmDirOverride: { left: v3(0, -1, 0) },
          handDir: { left: v3(1, 0, 0) },
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(benchCenterX, benchY, 0), backAngleDeg: 0, seatLength: benchLen },
            dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(-0.12, 0.72, 0),
          cameraDist: 2.45,
        },
        'elbow',
        elbowAngR
      );
    }

    stretchFactor = 1 - d; // d=0 stretched, d=1 contracted
    stretchAtHalf = false;
    const isWideChestSupp = arch === 'ex_tbar_row_presa_larga';
    const isChestSupp = arch === 'ex_rematore_chest_supported' || isWideChestSupp;
    const isTbar = arch === 'ex_tbar_row_bil';
    const isPullover = arch === 'ex_pullover_cavo_corda';
    const isPendlay = arch === 'ex_rematore_bilanciere';

    // Dedicated commercial 45° Prone Chest-Supported T-Bar Row:
    // Athlete lies chest-down on a 45° sternal pad with straight legs braced on twin angled rear footplates,
    // pulling wide U-yoke lever handles up past the chest pad while front-mounted Olympic plates arc cleanly ahead!
    if (isChestSupp) {
      const legDir = norm(v3(-0.72, -0.69, 0));
      const padAngleRad = Math.atan2(-legDir.y, -legDir.x); // +0.764 rad (+43.8°)
      const legDown = v3(-legDir.y, legDir.x, 0); // (+0.692, -0.722, 0) anterior-inferior normal
      const legUp = v3(legDir.y, -legDir.x, 0);

      const pelvis = v3(0.02, 0.78, 0);
      const torso = buildUprightTorso(pelvis, 46, -18);
      const csDz = 0.16 - SEG.hipHalfW;
      const csThighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - csDz * csDz);
      const knees = pair(
        torso.hips.right.x + legDir.x * csThighPlanar,
        torso.hips.right.y + legDir.y * csThighPlanar,
        0.16
      );
      const ankles = pair(
        knees.right.x + legDir.x * SEG.shin,
        knees.right.y + legDir.y * SEG.shin,
        0.16
      );
      const heelL = add(add(ankles.left, scale(legDir, 0.04)), scale(legUp, 0.025));
      const heelR = add(add(ankles.right, scale(legDir, 0.04)), scale(legUp, 0.025));
      const toeL = add(add(ankles.left, scale(legDir, 0.04)), scale(legDown, 0.135));
      const toeR = add(add(ankles.right, scale(legDir, 0.04)), scale(legDown, 0.135));
      const footPos = add(
        add(v3(ankles.right.x, ankles.right.y, 0), scale(legDir, 0.068)),
        scale(legDown, 0.045)
      );

      // Chest pad sits flush strictly against the sternum/ribcage (0.6cm soft foam compression, zero clipping)
      const sternumPt = lerpVec(pelvis, torso.neckBase, 0.60);
      const torsoFwd = v3(torso.upDir.y, -torso.upDir.x, 0);
      const padCenter = add(sternumPt, scale(torsoFwd, 0.172));

      // Wide T-bar handles: wide pronated variant flares elbows ~58° toward mid-back/rhomboids!
      const shX = torso.shoulders.right.x;
      const shY = torso.shoulders.right.y;
      const wristsT = isWideChestSupp
        ? pair(
            lerp(shX + 0.10, shX - 0.05, d),
            lerp(shY - 0.48, shY - 0.14, d),
            lerp(0.35, 0.40, d)
          )
        : pair(
            lerp(shX + 0.10, shX - 0.10, d),
            lerp(shY - 0.50, shY - 0.19, d),
            lerp(0.30, 0.34, d)
          );
      const arms = solveSymmetricArms(
        torso.shoulders,
        wristsT,
        isWideChestSupp ? v3(-0.34, 0.38, -0.86) : v3(-0.55, 0.45, -0.70),
        isWideChestSupp ? v3(-0.34, 0.38, 0.86) : v3(-0.55, 0.45, 0.70)
      );
      const barCenter = v3(
        (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
        (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
        0
      );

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
          footHeels: { left: heelL, right: heelR },
          footToes: { left: toeL, right: toeR },
          palmDir: v3(-1, 0, 0),
          apparatus: {
            machine: {
              kind: 'tbar_row',
              pivotX: 0.96,
              barCenter,
              leftHand: arms.wrists.left,
              rightHand: arms.wrists.right,
              chestPad: { padCenter, footPos, padAngleRad },
            },
          },
          cameraTarget: v3(0.16, 0.72, 0),
          cameraDist: 2.85,
        },
        'elbow',
        jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right)
      );
    }

    // Pendlay row: deep ~76° hip hinge with knees softly bent so barbell starts cleanly near mid-shin/floor
    const pelvis = isPendlay ? v3(-0.26, 0.74, 0) : v3(-0.18, 0.80, 0);
    const leanDeg = isPullover ? 40 : isPendlay ? 76 : 56;
    const torso = buildUprightTorso(pelvis, leanDeg, isPendlay ? -22 : -18);
    const ankles = pair(isPendlay ? -0.02 : 0.02, 0.06, isTbar ? 0.24 : 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.25, 0), 0);

    let wristsT: BilateralPair;
    let pulloverRad = 0;
    if (isPullover) {
      // Full-ROM straight-arm cable pullover arc with locked soft elbow (~20°):
      // Sweeps from overhead lat stretch (+46°) all the way back to tight hip/upper-thigh contact (-118°)
      const armAngle = lerp(46, -118, d);
      pulloverRad = (armAngle * Math.PI) / 180;
      const rLen = 0.535;
      wristsT = pair(
        torso.shoulders.left.x + Math.cos(pulloverRad) * rLen,
        torso.shoulders.left.y + Math.sin(pulloverRad) * rLen,
        lerp(0.14, 0.18, d)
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
      // Standing Landmine T-Bar Row: close neutral V-handle pulled in a clean arc toward lower chest/upper abdomen
      // with plates mounted FORWARD on the front barbell sleeve (100% clear of body!)
      const startY = torso.shoulders.left.y - 0.49;
      const endY = torso.shoulders.left.y - 0.20;
      const startX = torso.shoulders.left.x + 0.12;
      const endX = torso.shoulders.left.x - 0.02;
      wristsT = pair(lerp(startX, endX, d), lerp(startY, endY, d), 0.11);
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

    // Wrist-safe palm direction: neutral parallel grip on pullover & landmine T-bar V-handle, pronated on Pendlay barbell
    const rowPalmDir =
      isPullover || isTbar
        ? v3(0, 0, -1)
        : v3(-1, -0.25, 0);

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
                  pivotX: -0.92,
                  barCenter,
                  leftHand: arms.wrists.left,
                  rightHand: arms.wrists.right,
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
    arch === 'ex_shoulder_press_macchina' ||
    arch === 'ex_shoulder_press_smith'
  ) {
    const isShMachine = arch === 'ex_shoulder_press_macchina';
    const isSmithPress = arch === 'ex_shoulder_press_smith';
    const isArnold = arch === 'ex_arnold_press_man';
    const isDbSeated = arch === 'ex_lento_manubri_seduto';
    const isSeated = isDbSeated || isArnold || isShMachine || isSmithPress;
    stretchFactor = 1 - d; // d=0 bottom rack (stretched), d=1 overhead lockout
    stretchAtHalf = false;

    const pelvis = isSeated ? v3(-0.08, 0.54, 0) : v3(0, 0.86, 0);
    const torso = isSeated
      ? buildBenchTorso(pelvis, isDbSeated || isSmithPress ? 12 : 14)
      : buildUprightTorso(pelvis, lerp(-4, 2, d));
    const ankles = isSeated ? pair(0.32, 0.06, 0.17) : pair(0.0, 0.06, 0.16);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.2, 0), 0);

    // Textbook Arnold Press: smooth 2-phase coordinated motion:
    // 1) Start: dumbbells held in front of upper chest/front delts (palms facing athlete, elbows tucked forward below wrists)
    // 2) Open & rotate: elbows & wrists sweep OUTWARD into scapular plane (z -> 0.32) while rotating 180° to palms-forward
    // 3) Press: drive straight overhead to lockout (z -> 0.19, x -> +0.03)
    const smoothStep = (edge0: number, edge1: number, x: number) => {
      const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const arnOpen = smoothStep(0.0, 0.52, d);
    const arnPress = smoothStep(0.28, 1.0, d);
    const arnRot = smoothStep(0.06, 0.72, d);

    // Textbook Seated DB Shoulder Press (Lento Avanti) & strictly vertical Seated Smith Overhead Press
    const wY = isArnold
      ? torso.shoulders.left.y + 0.04 + arnOpen * 0.09 + arnPress * 0.40
      : isDbSeated
        ? lerp(torso.shoulders.left.y + 0.19, torso.shoulders.left.y + 0.55, d)
        : isSmithPress
          ? lerp(torso.shoulders.left.y + 0.09, torso.shoulders.left.y + 0.52, d)
          : lerp(torso.shoulders.left.y + 0.07, torso.shoulders.left.y + 0.53, d);
    const wX = isArnold
      ? torso.shoulders.left.x + lerp(0.24, 0.10, arnOpen) - arnPress * 0.07
      : isSmithPress
        ? torso.shoulders.left.x + 0.15 // strictly vertical Smith guide rails cleanly clearing chin/nose
        : isDbSeated
          ? lerp(torso.shoulders.left.x + 0.13, torso.shoulders.left.x + 0.04, d)
          : lerp(torso.shoulders.left.x + 0.13, torso.shoulders.left.x + 0.03, d);
    const wZ = isArnold
      ? lerp(lerp(0.14, 0.31, arnOpen), 0.19, arnPress)
      : isDbSeated
        ? lerp(0.41, 0.21, d)
        : isSmithPress
          ? 0.31
          : isSeated
            ? lerp(0.30, isShMachine ? 0.16 : 0.19, d)
            : 0.27;
    const wristsT = pair(wX, wY, wZ);
    // Arnold starts elbows neatly tucked directly under wrists in front of upper chest, sweeps wide into scapular plane, then presses up
    const arnLatPole = lerp(-0.18, 0.72, arnOpen);
    const arnFwdPole = lerp(0.92, 0.45, arnOpen);
    const poleL = isArnold
      ? v3(arnFwdPole, lerp(-0.34, -0.56, arnOpen), -arnLatPole)
      : isDbSeated
        ? v3(0.18, -0.96, -0.22)
        : v3(0.55, -0.55, -0.62);
    const poleR = isArnold
      ? v3(arnFwdPole, lerp(-0.34, -0.56, arnOpen), arnLatPole)
      : isDbSeated
        ? v3(0.18, -0.96, 0.22)
        : v3(0.55, -0.55, 0.62);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, poleL, poleR);
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

    const arnoldPalm = norm(v3(Math.cos(arnRot * Math.PI), 0, -Math.sin(arnRot * Math.PI)));
    // Slight ~23° inward palm turn on Seated DB Press aligns dumbbells cleanly with the 28° scapular plane & stays strictly horizontal!
    const pressPalm = isArnold
      ? arnoldPalm
      : isDbSeated
        ? norm(v3(-0.92, 0, -0.39))
        : v3(-1, 0, 0);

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
        palmDir: pressPalm,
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
          : isSmithPress
            ? {
                bench: { kind: 'seated', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 78 },
                barbell: {
                  center: v3(wX, wY, 0),
                  halfLength: 0.96,
                  plateRadius: 0.20,
                  plateThickness: 0.048,
                },
                machine: {
                  kind: 'smith_machine',
                  barX: wX,
                  barY: wY,
                  rackWidth: 1.24,
                },
              }
            : isSeated
              ? {
                  bench: { kind: 'seated', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: isDbSeated ? 78 : 76 },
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
        cameraTarget: v3(-0.04, isSeated ? 1.08 : 1.22, 0),
        cameraDist: isShMachine || isSmithPress ? 2.95 : 2.75,
      },
      'shoulder',
      shAng
    );
  }

  // =========================================================================
  // 9. LATERAL/FRONT RAISES, FACE PULL, REAR DELT FLY (CABLE / INCLINE DB) & REVERSE PEC DECK
  // =========================================================================
  if (arch === 'ex_alzate_posteriori_man_panca') {
    // Chest-Supported 30° Incline Prone Rear Delt Dumbbell Fly:
    // Sternum braced flush against 30° incline pad, legs braced straight back on floor,
    // arms sweep wide from hanging vertical to horizontal abduction (~45° from torso) with soft fixed elbows!
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.18, 0.62, 0);
    const torso = buildUprightTorso(pelvis, 56, -18);
    const legs = solveProneInclineLegs(torso.hips);

    const elevDeg = lerp(-84, 6, d);
    const elevRad = (elevDeg * Math.PI) / 180;
    const yawDeg = lerp(8, -22, d);
    const yawRad = (yawDeg * Math.PI) / 180;
    const flyR = 0.542;
    const horiz = Math.cos(elevRad) * flyR;
    const wristsT: BilateralPair = {
      left: v3(
        torso.shoulders.left.x + Math.sin(yawRad) * horiz,
        torso.shoulders.left.y + Math.sin(elevRad) * flyR,
        torso.shoulders.left.z - Math.cos(yawRad) * horiz
      ),
      right: v3(
        torso.shoulders.right.x + Math.sin(yawRad) * horiz,
        torso.shoulders.right.y + Math.sin(elevRad) * flyR,
        torso.shoulders.right.z + Math.cos(yawRad) * horiz
      ),
    };
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      v3(-0.55, 0.45, -0.70),
      v3(-0.55, 0.45, 0.70)
    );
    const shAng = jointAngleDeg(torso.shoulders.left, torso.shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.006,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'chest_pad', seatPos: v3(0.04, 0.42, 0), backAngleDeg: 34, seatLength: 0.30 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.06, 0.78, 0),
        cameraDist: 2.55,
      },
      'shoulder',
      shAng
    );
  }

  if (arch === 'ex_tirate_mento_cavo') {
    // Wide-Grip Low-Cable Upright Row (Lateral Deltoids):
    // Standing tall facing low cable pulley, wide shoulder-width+ pronated grip on straight bar,
    // elbows lead high & wide to shoulder height (~80° abduction) while bar glides close to torso (zero impingement)!
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 5);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.2, 0), 0);
    const shX = torso.shoulders.right.x;
    const shY = torso.shoulders.right.y;
    const wristsT = pair(
      lerp(shX + 0.16, shX + 0.19, d),
      lerp(shY - 0.48, shY - 0.07, d),
      lerp(0.24, 0.26, d)
    );
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      v3(-0.14, 0.62, -0.78),
      v3(-0.14, 0.62, 0.78)
    );
    const barMid = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 0.88,
                z: 0,
                pulleyY: 0.24,
                target: barMid,
                attachment: { kind: 'bar', left: arms.wrists.left, right: arms.wrists.right, apex: barMid },
              },
            ],
          },
        },
        cameraTarget: v3(0.08, 1.04, 0),
        cameraDist: 2.85,
      },
      'shoulder',
      shAng
    );
  }

  if (
    arch === 'ex_alzate_laterali_cavo' ||
    arch === 'ex_alzate_laterali_cavo_dietro' ||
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
    const isCableLat = arch === 'ex_alzate_laterali_cavo' || arch === 'ex_alzate_laterali_cavo_dietro';
    const isBehindCableLat = arch === 'ex_alzate_laterali_cavo_dietro';
    const pelvis = isSeated ? v3(-0.08, 0.54, 0) : v3(0, 0.86, 0);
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
      // Strict sagittal-plane front raise (yaw = 89.5°) so pronated dumbbells remain 100% horizontal & parallel to the ground!
      const pitchDeg = lerp(-80, 6, d);
      wristsT = {
        left: solveFlyArcWrist(torso.shoulders.left, -1, 89.5, pitchDeg, 0.546),
        right: solveFlyArcWrist(torso.shoulders.right, 1, 89.5, pitchDeg, 0.546),
      };
    } else if (isCableLat) {
      // Front or Behind-the-Back Cable Lateral Raise:
      // Behind-the-back starts slightly posterior to hip (-12°) for peak stretched-position side-delt tension!
      const pitchDeg = lerp(isBehindCableLat ? -76 : -74, 4, d);
      const yawDeg = lerp(isBehindCableLat ? -14 : 58, 24, d);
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
        : arch === 'ex_alzate_laterali_man' || isCableLat || arch === 'ex_alzate_laterali_macchina'
          ? v3(-0.78, 0.24, -0.58)
          : arch === 'ex_alzate_frontali_man'
            ? v3(-0.15, -0.99, -0.02)
            : v3(-0.3, -0.25, -0.9),
      arch === 'ex_face_pull_cavo'
        ? v3(-0.32, 0.12, 0.94)
        : arch === 'ex_alzate_laterali_man' || isCableLat || arch === 'ex_alzate_laterali_macchina'
          ? v3(-0.78, 0.24, 0.58)
          : arch === 'ex_alzate_frontali_man'
            ? v3(-0.15, -0.99, 0.02)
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
          arch === 'ex_alzate_laterali_man' || isCableLat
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
              : isCableLat
                ? {
                    machine: {
                      kind: 'cable_towers',
                      towers: [
                        {
                          x: isBehindCableLat ? -0.34 : 0.24,
                          z: -0.78,
                          pulleyY: isBehindCableLat ? 0.34 : 0.58,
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
    arch === 'ex_squat_talloni_rialzati' ||
    arch === 'ex_front_squat_bil' ||
    arch === 'ex_goblet_squat_man' ||
    arch === 'ex_squat_smith' ||
    arch === 'ex_hack_squat' ||
    arch === 'ex_bulgarian_split_squat' ||
    arch === 'ex_affondi_camminati_man' ||
    arch === 'ex_step_up_man' ||
    arch === 'ex_sissy_squat_corpo' ||
    arch === 'ex_pistol_squat_corpo' ||
    arch === 'ex_affondi_inversi_man' ||
    arch === 'ex_affondi_laterali_man' ||
    arch === 'ex_split_squat_smith'
  ) {
    stretchFactor = d;
    stretchAtHalf = true;

    if (arch === 'ex_pistol_squat_corpo') {
      // Single-Leg Pistol Squat: planted right foot, free left leg extended straight ahead off the floor,
      // both arms reaching forward as counterbalance during deep single-leg flexion.
      const pelvis = v3(lerp(0.0, -0.12, d), lerp(0.84, 0.37, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(6, 34, d));
      const rightAnkle = v3(0.0, 0.06, 0.11);
      const legR = solveIK3D(torso.hips.right, rightAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.14));

      // Extended free left leg held cleanly forward & clear of floor across full depth
      const freePitchRad = (lerp(-32, 4, d) * Math.PI) / 180;
      const fx = Math.cos(freePitchRad);
      const fy = Math.sin(freePitchRad);
      const leftKnee = v3(
        torso.hips.left.x + fx * SEG.thigh,
        torso.hips.left.y + fy * SEG.thigh,
        torso.hips.left.z - 0.01
      );
      const leftAnkle = v3(
        leftKnee.x + fx * SEG.shin,
        leftKnee.y + fy * SEG.shin,
        leftKnee.z
      );
      const ankles = { left: leftAnkle, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(leftAnkle.x - fx * 0.02, leftAnkle.y - 0.05, leftAnkle.z),
        right: v3(legR.end.x - 0.04, 0.01, legR.end.z),
      };
      const footToes: BilateralPair = {
        left: v3(leftAnkle.x + 0.05, leftAnkle.y + 0.10, leftAnkle.z),
        right: v3(legR.end.x + 0.13, 0.01, legR.end.z),
      };
      const wristsT = pair(
        torso.shoulders.left.x + lerp(0.32, 0.50, d),
        torso.shoulders.left.y - lerp(0.36, 0.06, d),
        0.18
      );
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.15, -0.8, -0.5), v3(0.15, -0.8, 0.5));
      const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.006,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees: { left: leftKnee, right: legR.mid },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(0, -1, 0),
          apparatus: {},
          cameraTarget: v3(0.08, 0.72, 0),
          cameraDist: 2.6,
        },
        'knee',
        kneeAng,
        'hip',
        hipAng
      );
    }

    if (arch === 'ex_affondi_inversi_man') {
      // Dumbbell Reverse Lunge (Glute-Biased): right lead foot stays planted firmly in front while
      // left leg steps smoothly backward into deep hip flexion with near-vertical front shin.
      const stepT = Math.min(1, d * 1.45);
      const stepEase = stepT * stepT * (3 - 2 * stepT);
      const pelvis = v3(lerp(0.11, 0.01, d), lerp(0.845, 0.51, d), 0);
      const torso = buildUprightTorso(pelvis, lerp(4, 20, d));
      const frontAnkle = v3(0.14, 0.06, 0.14);
      const backAnkleT = v3(
        lerp(0.10, -0.44, stepEase),
        0.06 + Math.sin(stepEase * Math.PI) * 0.045 + d * 0.055,
        -0.14
      );
      const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.22));
      const legL = solveIK3D(torso.hips.left, backAnkleT, SEG.thigh, SEG.shin, v3(0.85, -0.58, -0.20));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(ankles.left.x - 0.04, Math.max(0.01, ankles.left.y - 0.04 + d * 0.06), ankles.left.z),
        right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
      };
      const footToes: BilateralPair = {
        left: v3(ankles.left.x + 0.10, Math.max(0.01, 0.01 + Math.sin(stepEase * Math.PI) * 0.03), ankles.left.z),
        right: v3(ankles.right.x + 0.13, 0.01, ankles.right.z),
      };
      const wristsT = pair(torso.shoulders.left.x + 0.01, torso.shoulders.left.y - 0.54, 0.25);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, 0, -0.6), v3(-0.35, 0, 0.6));
      const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);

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
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(-0.04, 0.80, 0),
          cameraDist: 2.65,
        },
        'hip',
        hipAng,
        'knee',
        kneeAng
      );
    }

    if (arch === 'ex_affondi_laterali_man') {
      // Frontal-Plane Lateral Lunge / Cossack Squat (Goblet Dumbbell):
      // Wide stance (z = ±0.44m), pelvis shifts laterally & slightly back onto working right leg while
      // left leg stays extended straight out to the side, torso translated cleanly along +Z!
      const shiftZ = lerp(0, 0.26, d);
      const pelvis = v3(lerp(0.0, -0.14, d), lerp(0.75, 0.44, d), shiftZ);
      const baseTorso = buildUprightTorso(v3(pelvis.x, pelvis.y, 0), lerp(6, 22, d));
      const neckBase = v3(baseTorso.neckBase.x, baseTorso.neckBase.y, shiftZ);
      const head = v3(baseTorso.head.x, baseTorso.head.y, shiftZ);
      const shoulders: BilateralPair = {
        left: v3(baseTorso.shoulders.left.x, baseTorso.shoulders.left.y, baseTorso.shoulders.left.z + shiftZ),
        right: v3(baseTorso.shoulders.right.x, baseTorso.shoulders.right.y, baseTorso.shoulders.right.z + shiftZ),
      };
      const hips: BilateralPair = {
        left: v3(baseTorso.hips.left.x, baseTorso.hips.left.y, baseTorso.hips.left.z + shiftZ),
        right: v3(baseTorso.hips.right.x, baseTorso.hips.right.y, baseTorso.hips.right.z + shiftZ),
      };
      const ankleL = v3(0.0, 0.06, -0.44);
      const ankleR = v3(0.0, 0.06, 0.44);
      const legR = solveIK3D(hips.right, ankleR, SEG.thigh, SEG.shin, v3(1, 0.16, 0.28));
      const legL = solveIK3D(hips.left, ankleL, SEG.thigh, SEG.shin, v3(0.85, 0.12, -0.20));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
        right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
      };
      const footToes: BilateralPair = {
        left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z - 0.03),
        right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z + 0.03),
      };
      const dbPos = v3(shoulders.left.x + 0.22, shoulders.left.y - 0.14, shiftZ);
      const wristsT: BilateralPair = {
        left: v3(dbPos.x, dbPos.y, shiftZ - 0.075),
        right: v3(dbPos.x, dbPos.y, shiftZ + 0.075),
      };
      const arms = solveSymmetricArms(shoulders, wristsT, v3(0.35, -0.8, -0.45), v3(0.35, -0.8, 0.45));
      const kneeAng = jointAngleDeg(hips.right, legR.mid, legR.end);
      const hipAng = jointAngleDeg(neckBase, pelvis, legR.mid);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase,
          head,
          lumbarCurveOffsetM: -0.012,
          thoracicCurveOffsetM: -0.008,
          shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips,
          knees: { left: legL.mid, right: legR.mid },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(0, 0.85, -0.5),
          apparatus: {
            dumbbells: { left: dbPos, right: v3(99, 99, 99), axis: 'y' },
          },
          cameraTarget: v3(0.0, 0.72, 0.08),
          cameraDist: 2.75,
        },
        'knee',
        kneeAng,
        'hip',
        hipAng
      );
    }

    if (arch === 'ex_split_squat_smith') {
      // Smith Machine Static Split Squat: strictly vertical bar drop along guided rails, front foot
      // anchored ahead of bar line, trailing foot staggered back on toes with rear knee hovering cleanly.
      const leanDeg = lerp(5, 11, d);
      const leanRad = (leanDeg * Math.PI) / 180;
      const baseLeanRad = (5 * Math.PI) / 180;
      const pelvisX = -0.06 - (Math.sin(leanRad) - Math.sin(baseLeanRad)) * SEG.torso;
      const pelvis = v3(pelvisX, lerp(0.82, 0.52, d), 0);
      const torso = buildUprightTorso(pelvis, leanDeg);
      const frontAnkle = v3(0.24, 0.06, 0.14);
      const backAnkle = v3(-0.44, lerp(0.09, 0.13, d), -0.14);
      const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.22));
      const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.70, -0.55, -0.18));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(ankles.left.x - 0.04, ankles.left.y + 0.02, ankles.left.z),
        right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
      };
      const footToes: BilateralPair = {
        left: v3(ankles.left.x + 0.10, 0.01, ankles.left.z),
        right: v3(ankles.right.x + 0.13, 0.01, ankles.right.z),
      };
      const barPos = v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
      const wristsT = pair(barPos.x, barPos.y, 0.34);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
      const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);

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
          knees: { left: legL.mid, right: legR.mid },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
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
          },
          cameraTarget: v3(-0.08, 0.86, 0),
          cameraDist: 2.95,
        },
        'knee',
        kneeAng,
        'hip',
        hipAng
      );
    }

    if (arch === 'ex_sissy_squat_corpo') {
      // Bodyweight Sissy Squat: exact FK from fixed balls of feet up through shins & thighs with straight knee-hip-shoulder line
      const stanceZ = 0.14;
      const toes = pair(0.10, 0.01, stanceZ);
      const ankles = pair(lerp(0.0, 0.02, d), lerp(0.065, 0.125, d), stanceZ);
      const heels = pair(lerp(-0.045, -0.035, d), lerp(0.015, 0.14, d), stanceZ);
      const shinRad = (lerp(84, 24, d) * Math.PI) / 180;
      const knees = pair(
        ankles.right.x + Math.cos(shinRad) * SEG.shin,
        ankles.right.y + Math.sin(shinRad) * SEG.shin,
        stanceZ
      );
      const thighDeg = lerp(94, 128, d);
      const thighRad = (thighDeg * Math.PI) / 180;
      const thighDz = stanceZ - SEG.hipHalfW;
      const thighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - thighDz * thighDz);
      const hipX = knees.right.x + Math.cos(thighRad) * thighPlanar;
      const hipY = knees.right.y + Math.sin(thighRad) * thighPlanar;
      const pelvis = v3(hipX, hipY + 0.03, 0);
      const torso = buildUprightTorso(pelvis, -(thighDeg - 90));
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
      const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.24));
      const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.85, 0.25, -0.24));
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

    if (arch === 'ex_affondi_camminati_man') {
      // Continuous alternating Walking Lunges on an invisible treadmill:
      // Athlete walks forward endlessly (Right step p in [0..0.5), Left step p in [0.5..1))
      // while pelvis stays centered around x=0 so the camera remains rock-steady!
      const smooth = (a: number, b: number, x: number) => {
        const t = clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
      };
      const isRightStep = wrapped < 0.5;
      const u = (wrapped * 2) % 1; // 0..1 per alternating lunge stride
      const swingT = smooth(0.0, 0.38, u);
      const glideT = smooth(0.38, 1.0, u);
      const rawDrop = Math.sin(clamp((u - 0.30) / 0.64, 0, 1) * Math.PI);
      const lungeD = Math.pow(rawDrop, 1.25);
      stretchFactor = lungeD;
      stretchAtHalf = false;

      const pelvisY = lerp(0.84, 0.53, lungeD);
      const pelvisX = lerp(0.0, 0.025, lungeD);
      const pelvis = v3(pelvisX, pelvisY, 0);
      const torso = buildUprightTorso(pelvis, lerp(6, 11, lungeD));

      // Front (stepping) foot: swings smoothly forward through air (-0.28 -> +0.28), plants flat, glides back to +0.02
      const frontX = u < 0.38 ? lerp(-0.28, 0.28, swingT) : lerp(0.28, 0.02, glideT);
      const frontY = u < 0.38 ? 0.06 + Math.sin(swingT * Math.PI) * 0.11 : 0.06;
      // Back (trailing) foot: glides back from +0.02 -> -0.32, lifts heel onto toes in lunge, pushes smoothly to -0.28
      const backX = u < 0.38 ? lerp(0.02, -0.32, swingT) : lerp(-0.32, -0.28, glideT) - lungeD * 0.05;
      const backY = 0.06 + lungeD * 0.06;

      const frontAnkleT = v3(frontX, frontY, isRightStep ? 0.14 : -0.14);
      const backAnkleT = v3(backX, backY, isRightStep ? -0.14 : 0.14);
      const frontLeg = solveIK3D(
        isRightStep ? torso.hips.right : torso.hips.left,
        frontAnkleT,
        SEG.thigh,
        SEG.shin,
        v3(1, 0.15, isRightStep ? 0.24 : -0.24)
      );
      const backLeg = solveIK3D(
        isRightStep ? torso.hips.left : torso.hips.right,
        backAnkleT,
        SEG.thigh,
        SEG.shin,
        v3(0.85, -0.55, isRightStep ? -0.24 : 0.24)
      );

      const leftLeg = isRightStep ? backLeg : frontLeg;
      const rightLeg = isRightStep ? frontLeg : backLeg;
      const ankles = { left: leftLeg.end, right: rightLeg.end };
      const knees = { left: leftLeg.mid, right: rightLeg.mid };

      const makeFrontFoot = (ank: Vec3) => ({
        heel: v3(ank.x - 0.04, Math.max(0.01, ank.y - 0.05), ank.z),
        toe: v3(ank.x + 0.13, Math.max(0.01, ank.y - 0.05), ank.z),
      });
      const makeBackFoot = (ank: Vec3) => ({
        heel: v3(ank.x - 0.04, Math.max(0.01, ank.y - 0.05 + lungeD * 0.07), ank.z),
        toe: v3(ank.x + 0.09, 0.01, ank.z),
      });
      const fFront = makeFrontFoot(frontLeg.end);
      const fBack = makeBackFoot(backLeg.end);
      const footHeels: BilateralPair = isRightStep
        ? { left: fBack.heel, right: fFront.heel }
        : { left: fFront.heel, right: fBack.heel };
      const footToes: BilateralPair = isRightStep
        ? { left: fBack.toe, right: fFront.toe }
        : { left: fFront.toe, right: fBack.toe };

      const wristsT = pair(torso.shoulders.left.x + 0.02, torso.shoulders.left.y - 0.53, 0.25);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, 0, -0.6), v3(-0.4, 0, 0.6));
      const kneeAng = jointAngleDeg(
        isRightStep ? torso.hips.right : torso.hips.left,
        frontLeg.mid,
        frontLeg.end
      );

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
          knees,
          ankles,
          footHeels,
          footToes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
          },
          cameraTarget: v3(0, 0.80, 0),
          cameraDist: 2.65,
        },
        'knee',
        kneeAng
      );
    }

    if (arch === 'ex_bulgarian_split_squat') {
      const pelvisY = lerp(0.80, 0.48, d);
      const pelvis = v3(lerp(0.04, 0.12, d), pelvisY, 0);
      const torso = buildUprightTorso(pelvis, lerp(8, 22, d));
      const frontAnkle = v3(0.24, 0.06, 0.14);
      const backAnkle = v3(-0.44, 0.45, -0.14);
      const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.24));
      const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.8, -0.6, 0));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(ankles.left.x + 0.02, ankles.left.y + 0.04, ankles.left.z),
        right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
      };
      const footToes: BilateralPair = {
        left: v3(ankles.left.x - 0.13, 0.43, ankles.left.z),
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
            bench: { kind: 'flat' as const, seatPos: v3(-0.54, 0.42, 0), backAngleDeg: 0, seatLength: 0.42 },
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
    const isHeelElev = arch === 'ex_squat_talloni_rialzati';
    const isFront = arch === 'ex_front_squat_bil';
    const isGoblet = arch === 'ex_goblet_squat_man';
    const isSmith = arch === 'ex_squat_smith';

    // Hack Squat slides collinearly down -railDir (+0.588, -0.809) onto a +34° front footplate
    const hackRailRad = (36 * Math.PI) / 180;
    const hackRailUp = v3(-Math.sin(hackRailRad), Math.cos(hackRailRad), 0);
    const hackPadNorm = v3(Math.cos(hackRailRad), Math.sin(hackRailRad), 0);
    const hackTravel = lerp(0, 0.44, d);
    const pelvis = isHack
      ? add(v3(-0.12, 0.86, 0), scale(hackRailUp, -hackTravel))
      : isHeelElev
        ? v3(lerp(-0.02, -0.14, d), lerp(0.87, 0.36, d), 0)
        : v3(isSmith ? -0.08 : lerp(-0.02, -0.20, d), lerp(isSmith ? 0.83 : 0.85, 0.35, d), 0);
    const leanDeg = isHack
      ? -36
      : isHeelElev
        ? lerp(3, 14, d)
        : isFront || isGoblet
          ? lerp(4, 18, d)
          : isSmith
            ? lerp(6, 16, d)
            : lerp(6, 30, d);
    const torso = buildUprightTorso(pelvis, leanDeg);
    const ankles = pair(
      isHack ? 0.28 : isSmith ? 0.11 : 0.0,
      isHack ? 0.22 : isHeelElev ? 0.095 : 0.06,
      isHack ? 0.18 : isHeelElev ? 0.175 : 0.185
    );
    // Bilateral outward knee poles track knees dead-center over flared toes (~0.21-0.23m, zero valgus & zero frog-splay!)
    const legs = solveSymmetricLegs(
      torso.hips,
      ankles,
      isHack ? v3(0.85, 0.55, -0.22) : v3(1, 0.12, isSmith ? -0.34 : -0.28),
      isHack ? 0.12 : 0,
      isHack ? 34 : 0,
      isHack ? v3(0.85, 0.55, 0.22) : v3(1, 0.12, isSmith ? 0.34 : 0.28)
    );
    if (isHeelElev) {
      // Heels rest cleanly on top of the 4.5cm wedge block while forefeet plant flat on the floor ahead
      legs.footHeels = {
        left: v3(legs.ankles.left.x - 0.045, 0.052, legs.ankles.left.z),
        right: v3(legs.ankles.right.x - 0.045, 0.052, legs.ankles.right.z),
      };
      legs.footToes = {
        left: v3(legs.ankles.left.x + 0.125, 0.01, legs.ankles.left.z - 0.025),
        right: v3(legs.ankles.right.x + 0.125, 0.01, legs.ankles.right.z + 0.025),
      };
    } else if (!isHack) {
      legs.footToes = {
        left: v3(legs.footToes.left.x - 0.008, legs.footToes.left.y, legs.footToes.left.z - 0.032),
        right: v3(legs.footToes.right.x - 0.008, legs.footToes.right.y, legs.footToes.right.z + 0.032),
      };
    }

    const barPos = isFront
      ? v3(torso.shoulders.left.x + 0.05, torso.shoulders.left.y + 0.06, 0)
      : v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
    // Side-rail handles positioned forward & slightly lower along the sled so elbows sit naturally (~80°-90°)
    const hackGripBase = add(
      add(v3(torso.shoulders.left.x, torso.shoulders.left.y, 0), scale(hackPadNorm, 0.25)),
      scale(hackRailUp, -0.22)
    );
    const wristsT = isHack
      ? pair(hackGripBase.x, hackGripBase.y, 0.27)
      : isGoblet
        ? pair(torso.shoulders.left.x + 0.22, torso.shoulders.left.y - 0.14, 0.08)
        : isFront
          ? pair(barPos.x, barPos.y, 0.22)
          : pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(
      torso.shoulders,
      wristsT,
      isHack
        ? v3(0.25, -0.65, -0.55)
        : isFront
          ? v3(0.85, 0.45, -0.45)
          : isGoblet
            ? v3(0.35, -0.8, -0.45)
            : v3(-0.55, -0.65, -0.5),
      isHack
        ? v3(0.25, -0.65, 0.55)
        : isFront
          ? v3(0.85, 0.45, 0.45)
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
        palmDir: isHack ? v3(0, 0, -1) : isGoblet ? v3(0, 0.85, -0.5) : v3(-1, 0, 0),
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
                  ...(isHeelElev ? { calfBlock: { x: -0.06, y: 0.045 } } : {}),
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
  // 11. LEG PRESS 45° (BILATERAL, SINGLE-LEG & CALF RAISE)
  // =========================================================================
  if (
    arch === 'ex_leg_press_45' ||
    arch === 'ex_leg_press_monopodalica' ||
    arch === 'ex_leg_press_calf_raise'
  ) {
    const isCalf = arch === 'ex_leg_press_calf_raise';
    const isSingle = arch === 'ex_leg_press_monopodalica';
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(-0.22, 0.44, 0);
    const torso = buildBenchTorso(pelvis, 56);
    // For Leg Press Calf Raise, knees stay steady (~164° soft micro-bend) while the metatarsals /
    // balls of the feet perch squarely on the LOWER EDGE of the compact footplate (heels hanging free below!)
    // and drive full plantarflexion -> dorsiflexion sliding the sled ~11.5cm along the 45° chrome rails.
    const sledX = isCalf ? 0.37 : lerp(0.46, 0.06, d);
    const sledY = isCalf ? 0.96 : lerp(1.04, 0.68, d);
    const ankles: BilateralPair = isSingle
      ? { left: v3(0.22, 0.11, -0.18), right: v3(sledX, sledY, 0.09) }
      : pair(sledX, sledY, isCalf ? 0.16 : 0.17);
    const legL = solveIK3D(
      torso.hips.left,
      ankles.left,
      SEG.thigh,
      SEG.shin,
      isSingle ? v3(0.75, 0.65, -0.22) : v3(-0.35, 0.9, -0.24)
    );
    const legR = solveIK3D(torso.hips.right, ankles.right, SEG.thigh, SEG.shin, v3(-0.35, 0.9, 0.24));
    const fixedAnkles = { left: legL.end, right: legR.end };
    // Full calf ROM: 64° peak plantarflexion (d=0) -> 118° deep dorsiflexion stretch (d=1)
    const calfFootRad = (lerp(64, 118, d) * Math.PI) / 180;
    const footHeels: BilateralPair = isCalf
      ? {
          left: v3(fixedAnkles.left.x - Math.cos(calfFootRad) * 0.045, fixedAnkles.left.y - Math.sin(calfFootRad) * 0.045, fixedAnkles.left.z),
          right: v3(fixedAnkles.right.x - Math.cos(calfFootRad) * 0.045, fixedAnkles.right.y - Math.sin(calfFootRad) * 0.045, fixedAnkles.right.z),
        }
      : isSingle
        ? {
            left: v3(fixedAnkles.left.x - 0.04, 0.065, fixedAnkles.left.z),
            right: v3(fixedAnkles.right.x + 0.04, fixedAnkles.right.y - 0.01, fixedAnkles.right.z),
          }
        : {
            left: v3(fixedAnkles.left.x + 0.04, fixedAnkles.left.y - 0.01, fixedAnkles.left.z),
            right: v3(fixedAnkles.right.x + 0.04, fixedAnkles.right.y - 0.01, fixedAnkles.right.z),
          };
    const footToes: BilateralPair = isCalf
      ? {
          left: v3(fixedAnkles.left.x + Math.cos(calfFootRad) * 0.175, fixedAnkles.left.y + Math.sin(calfFootRad) * 0.175, fixedAnkles.left.z),
          right: v3(fixedAnkles.right.x + Math.cos(calfFootRad) * 0.175, fixedAnkles.right.y + Math.sin(calfFootRad) * 0.175, fixedAnkles.right.z),
        }
      : isSingle
        ? {
            left: v3(fixedAnkles.left.x + 0.12, 0.065, fixedAnkles.left.z),
            right: v3(fixedAnkles.right.x - 0.08, fixedAnkles.right.y + 0.11, fixedAnkles.right.z),
          }
        : {
            left: v3(fixedAnkles.left.x - 0.08, fixedAnkles.left.y + 0.11, fixedAnkles.left.z),
            right: v3(fixedAnkles.right.x - 0.08, fixedAnkles.right.y + 0.11, fixedAnkles.right.z),
          };
    const wristsT = pair(pelvis.x + 0.05, pelvis.y - 0.05, 0.26);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.5, -0.5, -0.7), v3(-0.5, -0.5, 0.7));
    const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, fixedAnkles.right);
    // Lock sled strictly onto the 45° chrome rail line (y - x = 0.74) flush against the balls of the feet
    let sledPos: Vec3;
    if (isCalf) {
      const sToes = (footToes.right.x + footToes.right.y) * Math.SQRT1_2;
      const sSled = sToes + 0.036;
      sledPos = v3(sSled * Math.SQRT1_2 - 0.37, sSled * Math.SQRT1_2 + 0.37, 0);
    } else {
      sledPos = v3(fixedAnkles.right.x + 0.07, fixedAnkles.right.y + 0.07, 0);
    }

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
            mode: isCalf ? 'calf' : 'press',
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
  // 12. LEG EXTENSION (BI/UNI), SEATED LEG CURL (BI/UNI) & HIP ABDUCTOR
  // =========================================================================
  if (
    arch === 'ex_leg_extension' ||
    arch === 'ex_leg_extension_unilaterale' ||
    arch === 'ex_seated_leg_curl' ||
    arch === 'ex_leg_curl_seduto_unilaterale' ||
    arch === 'ex_abductor_machine'
  ) {
    if (arch === 'ex_abductor_machine') {
      stretchFactor = 1 - d; // d=0 knees together, d=1 abducted wide
      stretchAtHalf = false;
      const seatY = 0.52;
      const pelvis = v3(-0.10, seatY + 0.08, 0);
      const torso = buildBenchTorso(pelvis, 10);
      const spreadZ = lerp(0.11, 0.34, d);
      const abDz = spreadZ - SEG.hipHalfW;
      const abDx = Math.sqrt(Math.max(0.04, SEG.thigh * SEG.thigh - abDz * abDz));
      const knees = pair(torso.hips.right.x + abDx, torso.hips.right.y, spreadZ);
      const abShinDy = Math.sqrt(SEG.shin * SEG.shin - 0.03 * 0.03);
      const ankles = pair(knees.right.x + 0.03, knees.right.y - abShinDy, spreadZ);
      const feet = makeFeet(ankles, Math.max(0.08, ankles.right.y - 0.05), 0);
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

    const isExt = arch === 'ex_leg_extension' || arch === 'ex_leg_extension_unilaterale';
    const isSingle = arch === 'ex_leg_extension_unilaterale' || arch === 'ex_leg_curl_seduto_unilaterale';
    stretchFactor = isExt ? 1 - d : d;
    stretchAtHalf = !isExt;

    const seatY = 0.56;
    const pelvis = v3(-0.14, seatY + 0.08, 0);
    const torso = buildBenchTorso(pelvis, 14);
    const knees = pair(pelvis.x + SEG.thigh, seatY + 0.06, isSingle ? 0.15 : 0.14);

    // Left leg is the working leg on unilateral rotary machines (aligned directly with z=-0.28 lever arm)
    const shinDegL = isExt ? lerp(-88, -6, d) : lerp(-105, -8, d);
    const shinDegR = isSingle ? (isExt ? -96 : -78) : shinDegL;
    const radL = (shinDegL * Math.PI) / 180;
    const radR = (shinDegR * Math.PI) / 180;
    const sDirXL = Math.cos(radL);
    const sDirYL = Math.sin(radL);
    const fFwdXL = -sDirYL;
    const fFwdYL = sDirXL;
    const sDirXR = Math.cos(radR);
    const sDirYR = Math.sin(radR);
    const fFwdXR = -sDirYR;
    const fFwdYR = sDirXR;

    const ankles = {
      left: v3(knees.left.x + sDirXL * SEG.shin, knees.left.y + sDirYL * SEG.shin, knees.left.z),
      right: v3(knees.right.x + sDirXR * SEG.shin, knees.right.y + sDirYR * SEG.shin, knees.right.z),
    };
    const feet = {
      heels: {
        left: v3(ankles.left.x + sDirXL * 0.05 - fFwdXL * 0.04, ankles.left.y + sDirYL * 0.05 - fFwdYL * 0.04, ankles.left.z),
        right: v3(ankles.right.x + sDirXR * 0.05 - fFwdXR * 0.04, ankles.right.y + sDirYR * 0.05 - fFwdYR * 0.04, ankles.right.z),
      },
      toes: {
        left: v3(ankles.left.x + sDirXL * 0.05 + fFwdXL * 0.14, ankles.left.y + sDirYL * 0.05 + fFwdYL * 0.14, ankles.left.z),
        right: v3(ankles.right.x + sDirXR * 0.05 + fFwdXR * 0.14, ankles.right.y + sDirYR * 0.05 + fFwdYR * 0.14, ankles.right.z),
      },
    };
    const wristsT = pair(pelvis.x + 0.08, seatY + 0.02, 0.25);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.4, -0.6, -0.6), v3(-0.4, -0.6, 0.6));
    const kneeAng = jointAngleDeg(torso.hips.left, knees.left, ankles.left);
    const anklePadPos = v3(
      ankles.left.x + fFwdXL * (isExt ? 0.065 : -0.065),
      ankles.left.y + fFwdYL * (isExt ? 0.065 : -0.065),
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
            pivot: v3(knees.left.x, knees.left.y, 0),
            anklePad: anklePadPos,
            ...(isSingle ? { singleLeg: 'left' as const } : {}),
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
  // 13. LYING LEG CURL (PRONE ROTARY CAM MACHINE — BILATERAL & SINGLE-LEG)
  // =========================================================================
  if (arch === 'ex_lying_leg_curl' || arch === 'ex_leg_curl_sdraiato_unilaterale') {
    const isSingle = arch === 'ex_leg_curl_sdraiato_unilaterale';
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const padY = 0.56;
    const pelvis = v3(-0.06, padY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, padY + 0.11, 0);
    const head = v3(neckBase.x + SEG.head, padY + 0.14, 0);
    const shoulders = pair(neckBase.x - 0.05, padY + 0.10, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, padY + 0.09, SEG.hipHalfW);
    const knees = pair(hips.left.x - SEG.thigh * 0.996, padY + 0.06, 0.13);

    const shinDegL = lerp(172, 62, d);
    const shinDegR = isSingle ? 175 : shinDegL;
    const radL = (shinDegL * Math.PI) / 180;
    const radR = (shinDegR * Math.PI) / 180;
    const sDirLX = Math.cos(radL);
    const sDirLY = Math.sin(radL);
    const sDirRX = Math.cos(radR);
    const sDirRY = Math.sin(radR);
    const footFwdLX = -sDirLY;
    const footFwdLY = sDirLX;
    const footFwdRX = -sDirRY;
    const footFwdRY = sDirRX;
    const ankles = {
      left: v3(knees.left.x + sDirLX * SEG.shin, knees.left.y + sDirLY * SEG.shin, knees.left.z),
      right: v3(knees.right.x + sDirRX * SEG.shin, knees.right.y + sDirRY * SEG.shin, knees.right.z),
    };
    const heels = {
      left: v3(ankles.left.x + sDirLX * 0.04 - footFwdLX * 0.04, ankles.left.y + sDirLY * 0.04 - footFwdLY * 0.04, ankles.left.z),
      right: v3(ankles.right.x + sDirRX * 0.04 - footFwdRX * 0.04, ankles.right.y + sDirRY * 0.04 - footFwdRY * 0.04, ankles.right.z),
    };
    const toes = {
      left: v3(ankles.left.x + sDirLX * 0.04 + footFwdLX * 0.14, ankles.left.y + sDirLY * 0.04 + footFwdLY * 0.14, ankles.left.z),
      right: v3(ankles.right.x + sDirRX * 0.04 + footFwdRX * 0.14, ankles.right.y + sDirRY * 0.04 + footFwdRY * 0.14, ankles.right.z),
    };
    const wristsT = pair(0.47, padY - 0.12, 0.23);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.4, -0.7, -0.5), v3(0.4, -0.7, 0.5));
    const kneeAng = jointAngleDeg(hips.left, knees.left, ankles.left);
    const anklePadPos = v3(ankles.left.x + sDirLY * 0.111, ankles.left.y - sDirLX * 0.111, 0);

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
            pivot: v3(knees.left.x, knees.left.y, 0),
            anklePad: anklePadPos,
            singleLeg: isSingle ? 'left' : undefined,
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
    arch === 'ex_stacco_gambe_tese_bil' ||
    arch === 'ex_rdl_manubri' ||
    arch === 'ex_rdl_unilaterale_man' ||
    arch === 'ex_rdl_monopodalico_man' ||
    arch === 'ex_glute_kickback_cavo' ||
    arch === 'ex_good_morning_bil' ||
    arch === 'ex_cable_pull_through' ||
    arch === 'ex_stacco_terra_conv' ||
    arch === 'ex_stacco_sumo_bil' ||
    arch === 'ex_back_extension_45'
  ) {
    if (arch === 'ex_rdl_monopodalico_man') {
      // Supported Single-Leg Dumbbell RDL (True Floating Airplane/T-Hinge):
      // Standing on planted left leg, free right leg extends straight behind in one rigid line with torso,
      // ipsilateral left hand steadies lightly on rack support rail while contralateral right hand lowers dumbbell.
      stretchFactor = d;
      stretchAtHalf = true;
      const pelvis = v3(lerp(0.0, -0.10, d), lerp(0.84, 0.77, d), 0);
      const leanDeg = lerp(5, 78, d);
      const torso = buildUprightTorso(pelvis, leanDeg, -14 * d);
      const standAnkle = v3(0.02, 0.06, -0.10);
      const legL = solveIK3D(torso.hips.left, standAnkle, SEG.thigh, SEG.shin, v3(1, 0.14, -0.06));

      // Floating right leg extends cleanly backward collinear with torso
      const backPitchRad = (lerp(-74, -4, d) * Math.PI) / 180;
      const bx = -Math.cos(backPitchRad);
      const by = Math.sin(backPitchRad);
      const rightKnee = v3(
        torso.hips.right.x + bx * SEG.thigh,
        torso.hips.right.y + by * SEG.thigh,
        torso.hips.right.z + 0.015
      );
      const rightAnkle = v3(
        rightKnee.x + bx * SEG.shin,
        rightKnee.y + by * SEG.shin,
        rightKnee.z
      );
      const ankles = { left: legL.end, right: rightAnkle };
      const footHeels: BilateralPair = {
        left: v3(legL.end.x - 0.04, 0.01, legL.end.z),
        right: v3(rightAnkle.x - bx * 0.03, rightAnkle.y + 0.04, rightAnkle.z),
      };
      const footToes: BilateralPair = {
        left: v3(legL.end.x + 0.13, 0.01, legL.end.z),
        right: v3(rightAnkle.x + 0.02, Math.max(0.04, rightAnkle.y - 0.11), rightAnkle.z),
      };

      const postPos = v3(0.32, 0, -0.38);
      const supportHand = v3(postPos.x, lerp(1.16, 1.02, d), postPos.z + 0.035);
      const dbHand = v3(
        torso.shoulders.right.x + 0.02,
        Math.max(0.24, torso.shoulders.right.y - 0.548),
        0.19
      );
      const wristsT: BilateralPair = { left: supportHand, right: dbHand };
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.2, -0.65, -0.55), v3(-0.08, 0, 0.35));
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legL.mid);
      const kneeAng = jointAngleDeg(torso.hips.left, legL.mid, legL.end);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.01,
          thoracicCurveOffsetM: -0.006,
          shoulders: torso.shoulders,
          elbows: arms.elbows,
          wrists: arms.wrists,
          hips: torso.hips,
          knees: { left: legL.mid, right: rightKnee },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(-1, 0, 0),
          palmDirOverride: { left: v3(0, 0, -1), right: v3(-1, 0, 0) },
          apparatus: {
            dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'z' },
            machine: {
              kind: 'balance_support',
              postPos,
              handPos: arms.wrists.left,
            },
          },
          cameraTarget: v3(0.0, 0.80, -0.04),
          cameraDist: 2.75,
        },
        'hip',
        hipAng,
        'knee',
        kneeAng
      );
    }

    if (arch === 'ex_glute_kickback_cavo') {
      // Standing Low-Cable Glute Kickback (pure glute isolation, semi-straight leg):
      // Stepped well back from the cable tower (pelvis x=-0.08 vs tower x=0.84) with ~48° forward
      // torso lean and braced extended arms; working right leg maintains a FIXED soft semi-straight
      // knee (~154°) from deep forward hip flexion all the way into peak posterior hip extension so
      // zero knee extension / quad contribution occurs and 100% of the torque isolates the glute max.
      stretchFactor = 1 - d; // d=0 deep forward hip flexion (stretched), d=1 peak glute hip extension
      stretchAtHalf = false;
      const pelvis = v3(-0.08, 0.855, 0);
      const torso = buildUprightTorso(pelvis, 48, -16);
      const standAnkle = v3(-0.07, 0.06, -0.12);
      const legL = solveIK3D(torso.hips.left, standAnkle, SEG.thigh, SEG.shin, v3(1, 0.10, -0.05));

      // Fixed soft knee bend (~26° bend -> ~154° knee angle) across the entire hip pendulum arc
      const thighDeg = lerp(-36, -142, d); // -36° = 54° forward hip flexion; -142° = 52° posterior hip extension
      const shinDeg = thighDeg - 26;
      const thRad = (thighDeg * Math.PI) / 180;
      const shRad = (shinDeg * Math.PI) / 180;
      const kickZ = torso.hips.right.z;
      const rightKnee = v3(
        torso.hips.right.x + Math.cos(thRad) * SEG.thigh,
        torso.hips.right.y + Math.sin(thRad) * SEG.thigh,
        kickZ
      );
      const rightAnkle = v3(
        rightKnee.x + Math.cos(shRad) * SEG.shin,
        rightKnee.y + Math.sin(shRad) * SEG.shin,
        kickZ
      );
      const ankles = { left: legL.end, right: rightAnkle };
      const footHeels: BilateralPair = {
        left: v3(legL.end.x - 0.04, 0.01, legL.end.z),
        right: v3(rightAnkle.x - 0.04, Math.max(0.02, rightAnkle.y + 0.01), rightAnkle.z),
      };
      const footToes: BilateralPair = {
        left: v3(legL.end.x + 0.13, 0.01, legL.end.z),
        right: v3(rightAnkle.x + 0.11, Math.max(0.025, rightAnkle.y - 0.035), rightAnkle.z),
      };

      const towerX = 0.84;
      const towerZ = kickZ;
      const wristsT: BilateralPair = {
        left: v3(towerX - 0.05, 1.00, towerZ - 0.065),
        right: v3(towerX - 0.05, 1.00, towerZ + 0.065),
      };
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.15, -0.55, -0.65), v3(-0.15, -0.55, 0.65));
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, rightKnee);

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
          knees: { left: legL.mid, right: rightKnee },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(0, 0, -1),
          apparatus: {
            machine: {
              kind: 'cable_towers',
              towers: [
                {
                  x: towerX,
                  z: towerZ,
                  pulleyY: 0.16,
                  target: rightAnkle,
                },
              ],
            },
          },
          cameraTarget: v3(0.08, 0.78, 0.02),
          cameraDist: 3.05,
        },
        'hip',
        hipAng
      );
    }
    if (arch === 'ex_rdl_unilaterale_man') {
      // B-Stance (Kickstand) Dumbbell RDL:
      // Working right foot planted flat ahead, rear left kickstand foot staggered back on toes for balance,
      // pelvis hinges straight back while twin dumbbells shave tightly along the lead thigh/shin!
      stretchFactor = d;
      stretchAtHalf = true;
      const pelvis = v3(lerp(0.0, -0.30, d), lerp(0.865, 0.74, d), 0);
      const leanDeg = lerp(5, 70, d);
      const torso = buildUprightTorso(pelvis, leanDeg, -16 * d);
      const leadAnkle = v3(0.06, 0.06, 0.14);
      const kickAnkle = v3(-0.26, 0.095, -0.14);
      const legR = solveIK3D(torso.hips.right, leadAnkle, SEG.thigh, SEG.shin, v3(1, 0.12, 0.10));
      const legL = solveIK3D(torso.hips.left, kickAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, -0.10));
      const ankles = { left: legL.end, right: legR.end };
      const footHeels: BilateralPair = {
        left: v3(ankles.left.x - 0.045, 0.10, ankles.left.z),
        right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
      };
      const footToes: BilateralPair = {
        left: v3(ankles.left.x + 0.095, 0.01, ankles.left.z),
        right: v3(ankles.right.x + 0.13, 0.01, ankles.right.z),
      };
      const shRefY = torso.shoulders.right.y;
      const dbY = Math.max(0.32, shRefY - 0.553);
      const dbX = lerp(0.14, 0.16, d);
      const wristsT = pair(dbX, dbY, 0.22);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.08, 0, -0.35), v3(-0.08, 0, 0.35));
      const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);
      const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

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
          knees: { left: legL.mid, right: legR.mid },
          ankles,
          footHeels,
          footToes,
          palmDir: v3(-1, 0, 0),
          apparatus: {
            dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' },
          },
          cameraTarget: v3(-0.02, 0.78, 0),
          cameraDist: 2.65,
        },
        'hip',
        hipAng,
        'knee',
        kneeAng
      );
    }
    if (arch === 'ex_back_extension_45') {
      stretchFactor = d;
      stretchAtHalf = true;
      // True 45° Roman Chair geometry: straight legs along legDir (~42.2°), split thigh pads flush
      // strictly BELOW the anterior upper thighs (along legDown), calf rollers cleanly BEHIND Achilles (along legUp)
      const legDir = norm(v3(-0.74, -0.67, 0));
      const legAngleRad = Math.atan2(-legDir.y, -legDir.x); // +0.736 rad (+42.2°)
      const legDown = v3(-legDir.y, legDir.x, 0); // (+0.671, -0.741, 0) anterior-inferior normal
      const legUp = v3(legDir.y, -legDir.x, 0); // (-0.671, +0.741, 0) posterior-superior normal

      const pelvis = v3(0.08, 0.80, 0);
      const leanDeg = lerp(45, 116, d); // 45° straight line w/ legs -> 116° deep hip-hinge over pad
      const torso = buildUprightTorso(pelvis, leanDeg, -10 * (1 - d));
      const beDz = 0.125 - SEG.hipHalfW;
      const beThighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - beDz * beDz);
      const knees = pair(
        torso.hips.right.x + legDir.x * beThighPlanar,
        torso.hips.right.y + legDir.y * beThighPlanar,
        0.125
      );
      const ankles = pair(
        knees.right.x + legDir.x * SEG.shin,
        knees.right.y + legDir.y * SEG.shin,
        0.125
      );
      // Feet pressed flat against the perpendicular angled steel footplate
      const heelL = add(add(ankles.left, scale(legDir, 0.04)), scale(legUp, 0.025));
      const heelR = add(add(ankles.right, scale(legDir, 0.04)), scale(legUp, 0.025));
      const toeL = add(add(ankles.left, scale(legDir, 0.04)), scale(legDown, 0.135));
      const toeR = add(add(ankles.right, scale(legDir, 0.04)), scale(legDown, 0.135));

      // Split thigh/hip pads sit strictly flush against the anterior upper thighs (sub-iliac crease)
      const thighContact = v3(
        lerp(torso.hips.right.x, knees.right.x, 0.20),
        lerp(torso.hips.right.y, knees.right.y, 0.20),
        0
      );
      const hipPad = add(thighContact, scale(legDown, 0.132));
      // Rear Achilles/calf rollers sit cleanly behind the distal shins
      const shinContact = v3(
        lerp(knees.right.x, ankles.right.x, 0.78),
        lerp(knees.right.y, ankles.right.y, 0.78),
        0
      );
      const anklePad = add(shinContact, scale(legUp, 0.118));
      const footPos = add(
        add(v3(ankles.right.x, ankles.right.y, 0), scale(legDir, 0.068)),
        scale(legDown, 0.045)
      );

      // Arms folded cleanly across the chest (elbows tucked near ribs, hands near sternum)
      const torsoFwd = v3(torso.upDir.y, -torso.upDir.x, 0);
      const chestFront = add(lerpVec(pelvis, torso.neckBase, 0.74), scale(torsoFwd, 0.16));
      const wristsT = pair(chestFront.x, chestFront.y, 0.075);
      const arms = solveSymmetricArms(
        torso.shoulders,
        wristsT,
        add(scale(torso.upDir, -0.65), v3(0, 0, -0.65)),
        add(scale(torso.upDir, -0.65), v3(0, 0, 0.65))
      );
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
          footHeels: { left: heelL, right: heelR },
          footToes: { left: toeL, right: toeR },
          palmDir: v3(0, -1, 0),
          apparatus: {
            machine: {
              kind: 'roman_chair',
              hipPad,
              footPos,
              anklePad,
              legAngleRad,
            },
          },
          cameraTarget: v3(-0.04, 0.66, 0),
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
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(0.9, 0.12, -0.55), 0, 0, v3(0.9, 0.12, 0.55));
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

    const isSldl = arch === 'ex_stacco_gambe_tese_bil';
    const isRdl = arch === 'ex_stacco_rumeno_bil' || arch === 'ex_rdl_manubri';
    const isDbRdl = arch === 'ex_rdl_manubri';
    const isSumo = arch === 'ex_stacco_sumo_bil';
    stretchFactor = d;
    stretchAtHalf = true;

    const pelvisY = isSldl
      ? lerp(0.878, 0.866, d)
      : isRdl
      ? lerp(0.865, 0.75, d)
      : isSumo
      ? lerp(0.81, 0.43, d)
      : lerp(0.865, 0.507, d);
    const pelvisX = isSldl
      ? lerp(-0.01, -0.09, d)
      : isRdl
      ? lerp(0.0, -0.32, d)
      : isSumo
      ? lerp(0.0, -0.22, d)
      : lerp(0.0, -0.27, d);
    const pelvis = v3(pelvisX, pelvisY, 0);
    const leanDeg = isSldl
      ? lerp(4, 92, d)
      : isRdl
      ? lerp(5, 72, d)
      : isSumo
      ? lerp(4, 42, d)
      : lerp(5, 55, d);
    const torso = buildUprightTorso(pelvis, leanDeg, isSldl ? -24 * d : -18 * d);
    const ankles = pair(-0.02, 0.06, isSumo ? 0.36 : isSldl ? 0.13 : 0.15);
    const legs = solveSymmetricLegs(
      torso.hips,
      ankles,
      isSumo ? v3(0.45, 0.15, -0.92) : isRdl || isSldl ? v3(1, 0.10, 0) : v3(1, 0.22, 0),
      0,
      0,
      isSumo ? v3(0.45, 0.15, 0.92) : undefined
    );
    if (isSumo) {
      legs.footToes = {
        left: v3(legs.footToes.left.x - 0.02, legs.footToes.left.y, legs.footToes.left.z - 0.065),
        right: v3(legs.footToes.right.x - 0.02, legs.footToes.right.y, legs.footToes.right.z + 0.065),
      };
    }

    // Deadlifts, RDLs & SLDLs hang arms straight (tensioned cable) directly into the barbell/dumbbells
    const shRefY = torso.shoulders.right.y;
    const armHang = 0.553;
    const barY = isSldl
      ? Math.max(0.23, shRefY - armHang)
      : isRdl
      ? Math.max(0.32, shRefY - armHang)
      : Math.max(0.225, shRefY - armHang);
    const barX = isSldl
      ? lerp(0.135, 0.21, d)
      : isRdl
      ? lerp(0.135, 0.148, d)
      : isSumo
      ? lerp(0.135, 0.145, d)
      : lerp(0.135, 0.148, d);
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
  // 15. HIP THRUST (BILATERAL & SINGLE-LEG) & FLOOR GLUTE BRIDGE
  // =========================================================================
  if (
    arch === 'ex_hip_thrust_bil' ||
    arch === 'ex_hip_thrust_monopodalico' ||
    arch === 'ex_glute_bridge_bil'
  ) {
    const isBridge = arch === 'ex_glute_bridge_bil';
    const isSingle = arch === 'ex_hip_thrust_monopodalico';
    stretchFactor = 1 - d; // d=0 hips low (stretched), d=1 full hip extension (shortened peak)
    stretchAtHalf = false;
    const benchTopY = 0.44;
    const scapPivot = isBridge ? v3(0.24, 0.11, 0) : v3(0.28, benchTopY + 0.08, 0);
    // Torso pivots around scapulae (floor for Glute Bridge, bench edge for Hip Thrust)
    const pelvisY = isBridge ? lerp(0.11, 0.32, d) : lerp(0.18, benchTopY + 0.06, d);
    const pelvisX = scapPivot.x - Math.sqrt(Math.max(0.05, SEG.torso * SEG.torso - (scapPivot.y - pelvisY) ** 2));
    const pelvis = v3(pelvisX, pelvisY, 0);
    const neckBase = isBridge
      ? v3(scapPivot.x + 0.06, 0.11, 0)
      : v3(scapPivot.x + 0.06, scapPivot.y + lerp(0.06, 0.01, d), 0);
    const head = isBridge ? v3(neckBase.x + 0.18, 0.10, 0) : v3(neckBase.x + 0.16, neckBase.y + lerp(0.14, 0.06, d), 0);
    const shoulders = pair(scapPivot.x, scapPivot.y, SEG.shoulderHalfW);
    const hips = pair(pelvis.x, pelvis.y, SEG.hipHalfW);
    const fixedFootX = scapPivot.x - SEG.torso - 0.40;
    const anklesBase = pair(fixedFootX, 0.06, isSingle ? 0.14 : 0.17);
    const legR = solveIK3D(hips.right, anklesBase.right, SEG.thigh, SEG.shin, v3(-0.3, 1, 0.22));

    let leftKnee: Vec3;
    let leftAnkle: Vec3;
    let heels: BilateralPair;
    let toes: BilateralPair;

    if (isSingle) {
      // Non-working left leg tucked cleanly at ~90° hip & knee flexion in mid-air
      leftKnee = v3(hips.left.x - 0.18, hips.left.y + 0.38, hips.left.z - 0.02);
      leftAnkle = v3(leftKnee.x - 0.35, leftKnee.y - 0.12, leftKnee.z);
      heels = {
        left: v3(leftAnkle.x + 0.03, leftAnkle.y - 0.03, leftAnkle.z),
        right: v3(legR.end.x + 0.04, 0.01, legR.end.z),
      };
      toes = {
        left: v3(leftAnkle.x - 0.06, leftAnkle.y + 0.10, leftAnkle.z),
        right: v3(legR.end.x - 0.12, 0.01, legR.end.z),
      };
    } else {
      const legL = solveIK3D(hips.left, anklesBase.left, SEG.thigh, SEG.shin, v3(-0.3, 1, -0.22));
      leftKnee = legL.mid;
      leftAnkle = legL.end;
      heels = {
        left: v3(leftAnkle.x + 0.04, 0.01, leftAnkle.z),
        right: v3(legR.end.x + 0.04, 0.01, legR.end.z),
      };
      toes = {
        left: v3(leftAnkle.x - 0.12, 0.01, leftAnkle.z),
        right: v3(legR.end.x - 0.12, 0.01, legR.end.z),
      };
    }

    const fixedAnkles = { left: leftAnkle, right: legR.end };
    // Elevated crease offset clears both pelvis and thigh capsules smoothly across ALL frames
    const barCenter = isBridge
      ? v3(pelvis.x + 0.04, Math.max(0.24, pelvis.y + 0.155), 0)
      : v3(pelvis.x - 0.05, Math.max(0.21, pelvis.y + 0.165), 0);
    const singleDbPos = v3(pelvis.x - 0.02, Math.max(0.24, pelvis.y + 0.155), 0.12);
    const wristsT: BilateralPair = isSingle
      ? {
          left: v3(pelvis.x + 0.04, Math.max(0.24, pelvis.y + 0.155), -0.05),
          right: singleDbPos,
        }
      : pair(barCenter.x, barCenter.y, 0.28);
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
        knees: { left: leftKnee, right: legR.mid },
        ankles: fixedAnkles,
        footHeels: heels,
        footToes: toes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          ...(isBridge
            ? {}
            : { bench: { kind: 'hip_thrust' as const, seatPos: v3(0.56, benchTopY, 0), backAngleDeg: 0, seatLength: 0.56 } }),
          ...(isSingle
            ? { dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'z' as const } }
            : {
                barbell: {
                  center: barCenter,
                  halfLength: 0.88,
                  plateRadius: 0.21,
                  plateThickness: 0.048,
                },
              }),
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
  if (
    arch === 'ex_standing_calf_raise' ||
    arch === 'ex_seated_calf_raise' ||
    arch === 'ex_single_leg_calf_man' ||
    arch === 'ex_calf_raise_smith'
  ) {
    const isSeated = arch === 'ex_seated_calf_raise';
    const isSingle = arch === 'ex_single_leg_calf_man';
    const isSmithCalf = arch === 'ex_calf_raise_smith';
    stretchFactor = d;
    stretchAtHalf = true;
    const blockH = 0.14;
    const heelLift = lerp(0.11, -0.05, d);

    if (isSeated) {
      const seatY = 0.52;
      const pelvis = v3(-0.14, seatY + 0.08, 0);
      const torso = buildBenchTorso(pelvis, 4);
      const scDz = 0.15 - SEG.hipHalfW;
      const scThighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - scDz * scDz);
      const thighRad = (lerp(10, -10, d) * Math.PI) / 180;
      const knees = pair(
        torso.hips.right.x + Math.cos(thighRad) * scThighPlanar,
        torso.hips.right.y + Math.sin(thighRad) * scThighPlanar,
        0.15
      );
      const shinDy = Math.sqrt(SEG.shin * SEG.shin - 0.02 * 0.02);
      const ankles = pair(knees.right.x - 0.02, knees.right.y - shinDy, 0.15);
      const heels = pair(ankles.right.x - 0.07, ankles.right.y - 0.05, 0.15);
      const toes = pair(ankles.right.x + 0.08, blockH + 0.01, 0.15);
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
      // Forefoot rests squarely on top of step (x ∈ [0.085, 0.265], top y = blockH = 0.14) while heel drops freely behind it
      const standHeelLift = lerp(0.112, -0.022, d);
      const standHeelX = lerp(0.005, -0.025, d);
      const standAnkleY = blockH + 0.056 + standHeelLift;
      const pelvis = v3(standHeelX + 0.03, 0.80 + standAnkleY, 0);
      const torso = buildUprightTorso(pelvis, 4);
      const rightAnkle = v3(standHeelX + 0.03, standAnkleY, 0.10);
      const legR = solveIK3D(torso.hips.right, rightAnkle, SEG.thigh, SEG.shin, v3(1, 0, 0));
      // Non-working left leg tucked cleanly behind the working ankle
      const leftKnee = add(torso.hips.left, v3(0.02, -SEG.thigh * 0.96, -0.04));
      const leftAnkle = add(leftKnee, v3(-SEG.shin * 0.82, -SEG.shin * 0.56, 0));
      const ankles = { left: leftAnkle, right: legR.end };
      const heels = {
        left: v3(leftAnkle.x - 0.04, leftAnkle.y - 0.04, leftAnkle.z),
        right: v3(standHeelX, blockH + standHeelLift, 0.10),
      };
      const toes = {
        left: v3(leftAnkle.x + 0.10, leftAnkle.y - 0.08, leftAnkle.z),
        right: v3(0.152, blockH + 0.038, 0.10),
      };
      // Left hand holds a vertical wall/rack support rail for balance while right hand holds the dumbbell
      const postPos = v3(0.24, 0, -0.36);
      const supportHand = v3(postPos.x, 1.24 + standHeelLift * 0.35, postPos.z + 0.035);
      const wristsT = {
        left: supportHand,
        right: v3(torso.shoulders.right.x + 0.03, pelvis.y - 0.12, 0.24),
      };
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.2, -0.65, -0.55), v3(-0.25, 0, 0.55));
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
          palmDirOverride: { left: v3(0, 0, -1), right: v3(0, 0, -1) },
          apparatus: {
            calfBlock: { x: 0.175, y: blockH },
            dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'x' },
            machine: {
              kind: 'balance_support',
              postPos,
              handPos: arms.wrists.left,
            },
          },
          cameraTarget: v3(0.04, 0.96, -0.06),
          cameraDist: 2.75,
        },
        'ankle',
        ankleAng
      );
    } else if (isSmithCalf) {
      // Forefoot rests squarely on top of step (x ∈ [0.085, 0.265], top y = blockH = 0.14) while heels drop cleanly behind step edge
      const standHeelLift = lerp(0.112, -0.022, d);
      const standHeelX = lerp(0.005, -0.025, d);
      const standAnkleY = blockH + 0.056 + standHeelLift;
      const pelvis = v3(standHeelX + 0.03, 0.80 + standAnkleY, 0);
      const torso = buildUprightTorso(pelvis, 2);
      const ankles = pair(standHeelX + 0.03, standAnkleY, 0.14);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0, 0), 0);
      const heels = pair(standHeelX, blockH + standHeelLift, 0.14);
      const toes = pair(0.152, blockH + 0.038, 0.14);
      const barPos = v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
      const wristsT = pair(barPos.x, barPos.y, 0.34);
      const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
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
          palmDir: v3(-1, 0, 0),
          apparatus: {
            calfBlock: { x: 0.175, y: blockH },
            barbell: {
              center: barPos,
              halfLength: 0.96,
              plateRadius: 0.21,
              plateThickness: 0.048,
            },
            machine: {
              kind: 'smith_machine',
              barX: barPos.x,
              barY: barPos.y,
              rackWidth: 1.24,
            },
          },
          cameraTarget: v3(0.0, 1.02, 0),
          cameraDist: 3.05,
        },
        'ankle',
        ankleAng
      );
    } else {
      const standHeelLift = lerp(0.112, -0.022, d);
      const standHeelX = lerp(0.005, -0.025, d);
      const standAnkleY = blockH + 0.056 + standHeelLift;
      const pelvis = v3(standHeelX + 0.03, 0.80 + standAnkleY, 0);
      const torso = buildUprightTorso(pelvis, 2);
      const ankles = pair(standHeelX + 0.03, standAnkleY, 0.14);
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0, 0), 0);
      const heels = pair(standHeelX, blockH + standHeelLift, 0.14);
      const toes = pair(0.152, blockH + 0.038, 0.14);
      // Grip side yoke handles naturally (~80° elbow, neutral inward palms)
      const wristsT = pair(torso.shoulders.left.x + 0.22, torso.shoulders.left.y - 0.14, 0.25);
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
          palmDir: v3(0, 0, -1),
          apparatus: {
            calfBlock: { x: 0.175, y: blockH },
            machine: {
              kind: 'calf_standing',
              blockPos: v3(0.175, blockH, 0),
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
    arch === 'ex_spider_curl_man' ||
    arch === 'ex_curl_bayesian_cavo' ||
    arch === 'ex_cable_rope_hammer_curl' ||
    arch === 'ex_curl_cavo_barra_ez' ||
    arch === 'ex_curl_panca_scott' ||
    arch === 'ex_preacher_curl_man' ||
    arch === 'ex_curl_concentrato_man' ||
    arch === 'ex_curl_bilanciere_dritto' ||
    arch === 'ex_curl_alternato_man' ||
    arch === 'ex_hammer_curl_man'
  ) {
    if (arch === 'ex_spider_curl_man') {
      // Prone 40° Incline Spider Curl (Dumbbell Peak-Contraction Isolation):
      // Sternum braced cleanly against the incline pad, upper arms hanging strictly vertical in front of pad,
      // elbows stationary while supinated forearms curl smoothly to full biceps contraction!
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const pelvis = v3(-0.18, 0.62, 0);
      const torso = buildUprightTorso(pelvis, 50, -16);
      const legs = solveProneInclineLegs(torso.hips);

      const uRad = (-88 * Math.PI) / 180;
      const elbows = {
        left: add(torso.shoulders.left, v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, -0.025)),
        right: add(torso.shoulders.right, v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, 0.025)),
      };
      const fRad = (lerp(-82, 46, d) * Math.PI) / 180;
      const wrists = {
        left: add(elbows.left, v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0)),
        right: add(elbows.right, v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0)),
      };
      const elbowAng = jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right);

      return finalize(
        {
          orientation: 'prone',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.006,
          thoracicCurveOffsetM: -0.005,
          shoulders: torso.shoulders,
          elbows,
          wrists,
          hips: torso.hips,
          ...legs,
          palmDir: v3(1, 0, 0),
          apparatus: {
            bench: { kind: 'chest_pad', seatPos: v3(0.04, 0.42, 0), backAngleDeg: 40, seatLength: 0.30 },
            dumbbells: { left: wrists.left, right: wrists.right, axis: 'z' },
          },
          cameraTarget: v3(0.10, 0.78, 0),
          cameraDist: 2.50,
        },
        'elbow',
        elbowAng
      );
    }
    if (arch === 'ex_curl_concentrato_man') {
      // Textbook Concentration Curl: seated wide-stance forward lean (~48°) with the working
      // triceps / elbow braced firmly against the MEDIAL inner surface of the right thigh for
      // rock-solid isolation, and the free left palm planted on the left thigh for stability.
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const seatY = 0.46;
      const pelvis = v3(-0.02, seatY + 0.08, 0);
      const torso = buildUprightTorso(pelvis, 52);
      const rightAnkle = v3(0.30, 0.06, 0.27);
      const leftAnkle = v3(0.30, 0.06, -0.27);
      const legR = solveIK3D(torso.hips.right, rightAnkle, SEG.thigh, SEG.shin, v3(1, 0.30, 0.45));
      const legL = solveIK3D(torso.hips.left, leftAnkle, SEG.thigh, SEG.shin, v3(1, 0.30, -0.45));
      const feet = makeFeet({ left: legL.end, right: legR.end }, 0);

      // Anchor working elbow flush against the medial inner surface of the right distal thigh
      const thighBrace = lerpVec(torso.hips.right, legR.mid, 0.72);
      const elbowTarget = v3(thighBrace.x + 0.02, thighBrace.y + 0.015, thighBrace.z - 0.102);
      const rightElbow = add(
        torso.shoulders.right,
        scale(norm(sub(elbowTarget, torso.shoulders.right)), SEG.upperArm)
      );

      // Non-working left palm planted flat on top of left distal thigh/knee for torso stability
      const leftTarget = v3(legL.mid.x - 0.04, legL.mid.y + 0.082, legL.mid.z);
      const leftArm = solveIK3D(torso.shoulders.left, leftTarget, SEG.upperArm, SEG.forearm, v3(-0.25, 0.1, -0.85));

      const fRad = (lerp(-86, 38, d) * Math.PI) / 180;
      const rightWrist = add(
        rightElbow,
        v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, lerp(-0.01, -0.035, d))
      );
      const elbowAng = jointAngleDeg(torso.shoulders.right, rightElbow, rightWrist);

      return finalize(
        {
          orientation: 'upright',
          pelvisCenter: pelvis,
          neckBase: torso.neckBase,
          head: torso.head,
          lumbarCurveOffsetM: -0.008,
          thoracicCurveOffsetM: -0.006,
          shoulders: torso.shoulders,
          elbows: { left: leftArm.mid, right: rightElbow },
          wrists: { left: leftArm.end, right: rightWrist },
          hips: torso.hips,
          knees: { left: legL.mid, right: legR.mid },
          ankles: { left: legL.end, right: legR.end },
          footHeels: feet.heels,
          footToes: feet.toes,
          palmDir: v3(1, 0, 0),
          handDir: { left: v3(0.7, -0.25, -0.55) },
          palmDirOverride: { left: v3(0, -1, 0) },
          apparatus: {
            bench: { kind: 'flat', seatPos: v3(pelvis.x - 0.08, seatY, 0), backAngleDeg: 0, seatLength: 0.40 },
            dumbbells: { left: v3(99, 99, 99), right: rightWrist, axis: 'z' },
          },
          cameraTarget: v3(0.10, 0.66, 0.04),
          cameraDist: 2.3,
        },
        'elbow',
        elbowAng
      );
    }

    const isIncline = arch === 'ex_curl_inclinata_man';
    const isBayesian = arch === 'ex_curl_bayesian_cavo';
    const isCableHammer = arch === 'ex_cable_rope_hammer_curl';
    const isCableBarCurl = arch === 'ex_curl_cavo_barra_ez';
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

    const pelvis = isIncline || isPreacher ? v3(-0.08, 0.54, 0) : v3(0, 0.86, 0);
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
    const hammerOut = isHammer ? 0.036 : isAlt ? 0.032 : isBarbellCurl ? -0.01 : isCableHammer ? 0.005 : 0.02;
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
            left: add(torso.shoulders.left, v3(elbowOff.x, elbowOff.y, isPreacher ? 0.015 : -hammerOut)),
            right: add(torso.shoulders.right, v3(elbowOff.x, elbowOff.y, isPreacher ? -0.015 : hammerOut)),
          };

    const flexStart = upperAngleDeg + (isPreacher ? 12 : isCableHammer ? 22 : 6);
    const flexEnd = upperAngleDeg + (isPreacher ? 115 : isHammer || isCableHammer ? 126 : 132);
    const fRadL = (lerp(flexStart, flexEnd, dL) * Math.PI) / 180;
    const fRadR = (lerp(flexStart, flexEnd, dR) * Math.PI) / 180;
    let foreOffL: Vec3;
    let foreOffR: Vec3;
    if (isCableHammer) {
      // Exact forearm bone length preserved: hands start close at bottom (z=±0.105) and open naturally to ±0.145 at peak!
      const targetWristZ = lerp(0.105, 0.145, d);
      const dzR = targetWristZ - elbows.right.z;
      const fPlanar = Math.sqrt(Math.max(0.01, SEG.forearm * SEG.forearm - dzR * dzR));
      foreOffL = v3(Math.cos(fRadL) * fPlanar, Math.sin(fRadL) * fPlanar, -dzR);
      foreOffR = v3(Math.cos(fRadR) * fPlanar, Math.sin(fRadR) * fPlanar, dzR);
    } else {
      const wristFlare = isHammer ? 0.018 : 0;
      const fPlanar = Math.sqrt(Math.max(0.01, SEG.forearm * SEG.forearm - wristFlare * wristFlare));
      foreOffL = v3(Math.cos(fRadL) * fPlanar, Math.sin(fRadL) * fPlanar, -wristFlare);
      foreOffR = v3(Math.cos(fRadR) * fPlanar, Math.sin(fRadR) * fPlanar, wristFlare);
    }

    const wrists: BilateralPair = isBayesian
      ? {
          left: add(elbows.left, v3(0.04, -SEG.forearm, 0)),
          right: add(elbows.right, foreOffR),
        }
      : isPreacherDb
        ? {
            left: add(elbows.left, scale(norm(v3(0.22, -0.14, 0.04)), SEG.forearm)),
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
    // Low floor pulley + exact thumb-to-pinky radial grip axis (90° perpendicular to forearm at every frame!)
    const hcPulley = v3(0.76, 0.16, 0);
    const hcApex = add(barCenter, scale(norm(sub(hcPulley, barCenter)), 0.21));
    const hcGripAxisL = norm(v3(-Math.sin(fRadL), Math.cos(fRadL), 0));
    const hcGripAxisR = norm(v3(-Math.sin(fRadR), Math.cos(fRadR), 0));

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
        palmDir:
          isHammer || isCableHammer
            ? v3(0, 0, -1)
            : isPreacherBar || isBarbellCurl
              ? norm(v3(0.905, 0, -0.425))
              : v3(1, 0, 0),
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
            : isCableHammer || isCableBarCurl
              ? {
                  machine: {
                    kind: 'cable_towers',
                    towers: [
                      {
                        x: isCableBarCurl ? 0.94 : hcPulley.x,
                        z: 0,
                        pulleyY: isCableBarCurl ? 0.24 : hcPulley.y,
                        target: isCableBarCurl ? barCenter : hcApex,
                        attachment: isCableBarCurl
                          ? { kind: 'bar', left: wrists.left, right: wrists.right, apex: barCenter }
                          : {
                              kind: 'rope',
                              left: wrists.left,
                              right: wrists.right,
                              apex: hcApex,
                              gripAxisL: hcGripAxisL,
                              gripAxisR: hcGripAxisR,
                            },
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
                            halfLength: 0.56,
                            plateRadius: 0.125,
                            plateThickness: 0.034,
                            style: 'ez' as const,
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
                        halfLength: 0.62,
                        plateRadius: 0.14,
                        plateThickness: 0.036,
                        style: 'ez' as const,
                      },
                    }
                  : {
                      dumbbells: { left: wrists.left, right: wrists.right, axis: isHammer ? 'x' : 'z' },
                    },
        cameraTarget: v3(0.04, isIncline || isPreacher ? 0.84 : 1.04, 0),
        cameraDist: isBayesian || isCableHammer || isCableBarCurl ? 2.85 : 2.35,
      },
      'elbow',
      elbowAng
    );
  }

  // =========================================================================
  // 18. TRICEPS OVERHEAD (CABLE ROPE / VERTICAL PLATE-GRIP DB) & PUSHDOWN (BAR / ROPE / SINGLE)
  // =========================================================================
  if (
    arch === 'ex_french_press_cavo_overhead' ||
    arch === 'ex_estensioni_tricipiti_man_overhead' ||
    arch === 'ex_pushdown_cavo_barra' ||
    arch === 'ex_pushdown_cavo_corda' ||
    arch === 'ex_pushdown_cavo_unilaterale' ||
    arch === 'ex_kickback_cavo_tricipiti'
  ) {
    if (arch === 'ex_kickback_cavo_tricipiti') {
      // Single-Arm Cable Triceps Kickback (Long-Head Peak-Contraction Isolation):
      // Hinged ~50° facing hip-height cable pulley, non-working left palm braced on left thigh,
      // right upper arm locked horizontally along ribcage while forearm extends straight back to full lockout!
      stretchFactor = 1 - d;
      stretchAtHalf = false;
      const pelvis = v3(-0.14, 0.80, 0);
      const torso = buildUprightTorso(pelvis, 50, -14);
      const ankles = { left: v3(0.14, 0.06, -0.15), right: v3(-0.18, 0.06, 0.16) };
      const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.18, 0), 0);

      const leftBrace = v3(legs.knees.left.x - 0.05, legs.knees.left.y + 0.11, legs.knees.left.z);
      const leftArm = solveIK3D(torso.shoulders.left, leftBrace, SEG.upperArm, SEG.forearm, v3(-0.2, 0.1, -0.85));

      const uRad = (164 * Math.PI) / 180;
      const rightElbow = add(
        torso.shoulders.right,
        v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, 0.03)
      );
      const fRad = (lerp(-106, -196, d) * Math.PI) / 180;
      const rightWrist = add(
        rightElbow,
        v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0.01)
      );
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
          ...legs,
          palmDir: v3(0, 0, -1),
          palmDirOverride: { left: v3(0, -1, 0) },
          handDir: { left: v3(0.75, -0.30, -0.25) },
          apparatus: {
            machine: {
              kind: 'cable_towers',
              towers: [
                {
                  x: 0.90,
                  z: 0.21,
                  pulleyY: 0.82,
                  target: rightWrist,
                  attachment: { kind: 'd_handle', left: rightWrist, right: rightWrist },
                },
              ],
            },
          },
          cameraTarget: v3(0.06, 0.86, 0),
          cameraDist: 2.80,
        },
        'elbow',
        elbowAng
      );
    }
    const isOverhead = arch === 'ex_french_press_cavo_overhead' || arch === 'ex_estensioni_tricipiti_man_overhead';
    const isDbOverhead = arch === 'ex_estensioni_tricipiti_man_overhead';
    const isRopePush = arch === 'ex_pushdown_cavo_corda';
    const isSinglePush = arch === 'ex_pushdown_cavo_unilaterale';
    stretchFactor = 1 - d;
    stretchAtHalf = false;

    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, isDbOverhead ? 13 : isOverhead ? 18 : 10);
    const ankles = { left: v3(-0.15, 0.06, -0.14), right: v3(0.15, 0.06, 0.14) };
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.15, 0), 0);

    const upperDeg = isDbOverhead ? 94 : isOverhead ? 58 : -78;
    const uRad = (upperDeg * Math.PI) / 180;
    // Overhead DB extension: elbows tucked beside temples; both hands form a diamond cradle directly
    // UNDER the UPPER weight plate while the dumbbell stays strictly VERTICAL (perpendicular to floor)!
    const elZ = isDbOverhead ? 0.045 : 0.04;
    const uPlanar = isDbOverhead ? Math.sqrt(SEG.upperArm * SEG.upperArm - elZ * elZ) : SEG.upperArm;
    const singleLeftArm = isSinglePush
      ? solveIK3D(
          torso.shoulders.left,
          v3(pelvis.x + 0.01, pelvis.y + 0.06, -0.175),
          SEG.upperArm,
          SEG.forearm,
          v3(-0.35, -0.2, -0.9)
        )
      : null;
    const elbows = singleLeftArm
      ? {
          left: singleLeftArm.mid,
          right: add(torso.shoulders.right, v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, -0.02)),
        }
      : {
          left: add(torso.shoulders.left, v3(Math.cos(uRad) * uPlanar, Math.sin(uRad) * uPlanar, elZ)),
          right: add(torso.shoulders.right, v3(Math.cos(uRad) * uPlanar, Math.sin(uRad) * uPlanar, -elZ)),
        };
    const fDeg = isDbOverhead ? lerp(224, 94, d) : isOverhead ? lerp(195, 58, d) : lerp(18, -86, d);
    const fRad = (fDeg * Math.PI) / 180;
    const ropeSpread = isRopePush ? lerp(0.02, -0.08, d) : 0.02;
    const fPlanar = isDbOverhead ? Math.sqrt(SEG.forearm * SEG.forearm - 0.075 * 0.075) : SEG.forearm;
    const wrists = singleLeftArm
      ? {
          left: singleLeftArm.end,
          right: add(elbows.right, v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0.01)),
        }
      : {
          left: add(elbows.left, v3(Math.cos(fRad) * fPlanar, Math.sin(fRad) * fPlanar, isDbOverhead ? 0.075 : ropeSpread)),
          right: add(elbows.right, v3(Math.cos(fRad) * fPlanar, Math.sin(fRad) * fPlanar, isDbOverhead ? -0.075 : -ropeSpread)),
        };
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right);
    const handMid = v3((wrists.left.x + wrists.right.x) * 0.5, (wrists.left.y + wrists.right.y) * 0.5, 0);
    // Shift vertical dumbbell center down by -0.056m so the underside of the TOP plate (local +0.066m)
    // rests directly on top of both cupped upward-facing palms!
    const dbPlateCenter = v3(handMid.x, handMid.y - 0.056, 0);
    const pushPulley = v3(0.58, 2.02, isSinglePush ? 0.18 : 0);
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
        palmDir: isSinglePush
          ? v3(0, 0, -1)
          : isOverhead || isRopePush
            ? v3(0, 0, -1)
            : v3(-1, 0, 0),
        ...(isDbOverhead
          ? {
              palmDirOverride: { left: v3(0, 1, 0), right: v3(0, 1, 0) },
              handDir: { left: v3(-0.68, 0, 0.73), right: v3(-0.68, 0, -0.73) },
            }
          : {}),
        apparatus: isDbOverhead
          ? {
              dumbbells: {
                left: dbPlateCenter,
                right: v3(99, 99, 99),
                axis: 'y',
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
                  : isSinglePush
                    ? [
                        {
                          x: pushPulley.x,
                          z: pushPulley.z,
                          pulleyY: pushPulley.y,
                          target: wrists.right,
                          attachment: {
                            kind: 'd_handle',
                            left: wrists.right,
                            right: wrists.right,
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
    const bDeg = 13.8;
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
    const elbows = pair(shoulders.left.x + 0.01, 0.05, 0.18);
    const wrists = pair(elbows.left.x + SEG.forearm, 0.04, 0.13);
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
    // Exact FK from fixed kneeling knees -> hips -> braced torso -> straight arms gripping rolling wheel
    const stanceZ = 0.14;
    const knees = pair(-0.62, 0.065, stanceZ);
    const ankles = pair(-0.62 - SEG.shin, 0.06, stanceZ);
    const thighRad = (lerp(88, 28, d) * Math.PI) / 180;
    const thighDz = stanceZ - SEG.hipHalfW;
    const thighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - thighDz * thighDz);
    const hipX = knees.right.x + Math.cos(thighRad) * thighPlanar;
    const hipY = knees.right.y + Math.sin(thighRad) * thighPlanar;
    const pelvis = v3(hipX, hipY + 0.03, 0);
    const leanDeg = lerp(74, 80, d);
    const torso = buildUprightTorso(pelvis, leanDeg, -8);
    const wheelY = 0.10;
    const shR = torso.shoulders.right;
    const armDy = wheelY - shR.y;
    const armDz = 0.14 - shR.z;
    const armReach = 0.548;
    const wheelDx = Math.sqrt(Math.max(0.01, armReach * armReach - armDy * armDy - armDz * armDz));
    const wheelPos = v3(shR.x + wheelDx, wheelY, 0);
    const wristsT = pair(wheelPos.x, wheelY, 0.14);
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
        footHeels: pair(ankles.right.x - 0.03, 0.08, stanceZ),
        footToes: pair(ankles.right.x + 0.01, 0.01, stanceZ),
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
    const pelvis = v3(0, 0.86, 0);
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
        palmDir: v3(0, 0, -1),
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
    const rtDz = 0.14 - SEG.hipHalfW;
    const rtThighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - rtDz * rtDz);
    const rtThighRad = (32 * Math.PI) / 180;
    const knees = pair(
      torso.hips.right.x + Math.cos(rtThighRad) * rtThighPlanar,
      torso.hips.right.y + Math.sin(rtThighRad) * rtThighPlanar,
      0.14
    );
    const rtShinRad = (-32 * Math.PI) / 180;
    const ankles = pair(
      knees.right.x + Math.cos(rtShinRad) * SEG.shin,
      knees.right.y + Math.sin(rtShinRad) * SEG.shin,
      0.14
    );
    const feet = makeFeet(ankles, Math.max(0.08, ankles.right.y - 0.05), 24);
    // Hold kettlebell close enough for athletic bent elbows (~95°-110°) with inward neutral palms
    const handZ = twist * 0.28;
    const wristsT = {
      left: v3(0.14, 0.44, handZ - 0.055),
      right: v3(0.14, 0.44, handZ + 0.055),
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
        palmDir: v3(0, 0, -1),
        apparatus: {
          dumbbells: {
            left: v3(0.14, 0.44, handZ),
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

  // =========================================================================
  // 21. ADDITIONAL STAPLES (PULLOVER DB, DB SHRUGS, CABLE FRONT RAISE, EGYPTIAN RAISE,
  //     BENT-OVER 90° REAR DELT FLY, CABLE HIP ABDUCTION, PALLOF PRESS, DECLINE CRUNCH)
  // =========================================================================
  if (arch === 'ex_pullover_manubrio_panca') {
    // Flat Bench Dumbbell Pullover: supine on flat bench, both hands clasping one shared dumbbell
    // sweeping in a wide constant-radius arc from above the sternum to deep overhead lat stretch behind head.
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    // Supine bench legs matching Flat Bench Press: feet planted firmly with toes pointing away from bench (-X)
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const arcDeg = lerp(94, -10, d); // 94° vertical above chest -> -10° deep overhead stretch behind head
    const arcRad = (arcDeg * Math.PI) / 180;
    const arcR = 0.542;
    const handX = shoulders.right.x + Math.cos(arcRad) * arcR;
    const handY = shoulders.right.y + Math.sin(arcRad) * arcR;
    const wristsT = pair(handX, handY, 0.055);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.05, -0.35, -0.92), v3(0.05, -0.35, 0.92));
    const dbCenter = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );
    const shAng = jointAngleDeg(hips.right, shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.018,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.0, benchY, 0), backAngleDeg: 0, seatLength: 1.24 },
          dumbbells: { left: dbCenter, right: v3(99, 99, 99), axis: 'z' },
        },
        cameraTarget: v3(0.10, 0.72, 0),
        cameraDist: 2.75,
      },
      'shoulder',
      shAng
    );
  }

  if (arch === 'ex_scrollate_manubri') {
    // Dumbbell Shrugs: upright neutral-grip dumbbells hanging cleanly outside thighs,
    // pure vertical scapular elevation toward the ears.
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const shLift = lerp(0, 0.062, d);
    const sh = {
      left: v3(torso.shoulders.left.x, torso.shoulders.left.y + shLift, torso.shoulders.left.z),
      right: v3(torso.shoulders.right.x, torso.shoulders.right.y + shLift, torso.shoulders.right.z),
    };
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.15, 0), 0);
    const wristsT = pair(sh.left.x + 0.02, sh.left.y - 0.548, 0.275);
    const arms = solveSymmetricArms(sh, wristsT, v3(-0.25, 0, -0.65), v3(-0.25, 0, 0.65));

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
        palmDir: v3(0, 0, -1),
        apparatus: {
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0, 0.98, 0),
        cameraDist: 2.55,
      },
      'shoulder',
      Math.round(lerp(0, 24, d))
    );
  }

  if (arch === 'ex_alzate_frontali_cavo') {
    // Low-Cable Rope Front Raise: standing close right in front of the low pulley in a wide athletic straddle
    // so the cable runs cleanly in open air between the thighs (~30 cm below the pelvis) and never pierces the body.
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.06, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 10);
    const legs = solveSymmetricLegs(torso.hips, pair(0.06, 0.06, 0.24), v3(1, 0.15, 0), 0);

    const pitchDeg = lerp(-76, 4, d);
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const armR = 0.544;
    const wristsT = pair(
      torso.shoulders.left.x + Math.cos(pitchRad) * armR,
      torso.shoulders.left.y + Math.sin(pitchRad) * armR,
      0.095
    );
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.12, -0.92, -0.36), v3(-0.12, -0.92, 0.36));
    const midW = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );
    const pulleyPos = v3(-0.24, 0.14, 0);
    const ropeApex = add(midW, scale(norm(sub(pulleyPos, midW)), 0.14));
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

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
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: pulleyPos.x,
                z: 0,
                pulleyY: pulleyPos.y,
                target: ropeApex,
                attachment: {
                  kind: 'rope',
                  left: arms.wrists.left,
                  right: arms.wrists.right,
                  apex: ropeApex,
                },
              },
            ],
          },
        },
        cameraTarget: v3(0.08, 0.96, 0),
        cameraDist: 2.85,
      },
      'shoulder',
      shAng
    );
  }

  if (arch === 'ex_alzate_laterali_egiziane_cavo') {
    // Leaning Cable Lateral Raise (Egyptian Raise):
    // Cable tower positioned cleanly ahead of the legs (towerX = +0.24) while athlete leans ~16° away at x = -0.06,
    // so the cable runs smoothly in front of the thighs/shins with >=14 cm air clearance across the entire ROM.
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const tiltRad = (16 * Math.PI) / 180;
    const sinT = Math.sin(tiltRad);
    const cosT = Math.cos(tiltRad);
    const baseX = -0.06;
    const baseZ = -0.14;
    const pelvis = v3(baseX, 0.06 + 0.78 * cosT, baseZ + 0.78 * sinT);
    const hips: BilateralPair = {
      left: v3(baseX, pelvis.y - SEG.hipHalfW * sinT, pelvis.z - SEG.hipHalfW * cosT),
      right: v3(baseX, pelvis.y + SEG.hipHalfW * sinT, pelvis.z + SEG.hipHalfW * cosT),
    };
    const neckBase = v3(baseX + 0.02, pelvis.y + SEG.torso * cosT, pelvis.z + SEG.torso * sinT);
    const head = v3(baseX + 0.03, neckBase.y + SEG.head * cosT, neckBase.z + SEG.head * sinT);
    const shoulders: BilateralPair = {
      left: v3(baseX + 0.01, neckBase.y - 0.04 - SEG.shoulderHalfW * sinT, neckBase.z - SEG.shoulderHalfW * cosT),
      right: v3(baseX + 0.01, neckBase.y - 0.04 + SEG.shoulderHalfW * sinT, neckBase.z + SEG.shoulderHalfW * cosT),
    };

    const ankles: BilateralPair = {
      left: v3(baseX, 0.06, baseZ - 0.09),
      right: v3(baseX, 0.06, baseZ + 0.09),
    };
    const legL = solveIK3D(hips.left, ankles.left, SEG.thigh, SEG.shin, v3(1, 0.1, -0.1));
    const legR = solveIK3D(hips.right, ankles.right, SEG.thigh, SEG.shin, v3(1, 0.1, 0.1));
    const footHeels: BilateralPair = {
      left: v3(baseX - 0.04, 0.01, ankles.left.z),
      right: v3(baseX - 0.04, 0.01, ankles.right.z),
    };
    const footToes: BilateralPair = {
      left: v3(baseX + 0.13, 0.01, ankles.left.z),
      right: v3(baseX + 0.13, 0.01, ankles.right.z),
    };

    const towerX = 0.24;
    const towerZ = -0.48;
    const pitchDeg = lerp(-70, 4, d);
    const yawDeg = lerp(52, 26, d);
    const wristsT: BilateralPair = {
      left: v3(towerX - 0.03, 1.18, towerZ + 0.05),
      right: solveFlyArcWrist(shoulders.right, 1, yawDeg, pitchDeg, 0.542),
    };
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.2, -0.65, -0.5), v3(-0.78, 0.24, 0.58));
    const shAng = jointAngleDeg(hips.right, shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.006,
        thoracicCurveOffsetM: -0.004,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles: { left: legL.end, right: legR.end },
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        palmDirOverride: { left: v3(0, 0, -1), right: v3(0, -1, 0) },
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: towerX,
                z: towerZ,
                pulleyY: 0.18,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
            ],
          },
        },
        cameraTarget: v3(0.04, 0.96, 0.04),
        cameraDist: 2.95,
      },
      'shoulder',
      shAng
    );
  }

  if (arch === 'ex_alzate_posteriori_90_man') {
    // Bent-Over 90° Dumbbell Rear Delt Fly: standing deep hip hinge (~72° forward torso lean),
    // sweeping bilateral dumbbells wide into full horizontal abduction with shoulder-safe neutral-to-external rotation
    // (thumbs stay slightly up/forward throughout the lift—never rotating inward into subacromial impingement).
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.18, 0.78, 0);
    const torso = buildUprightTorso(pelvis, 72, -16);
    const legs = solveSymmetricLegs(torso.hips, pair(-0.02, 0.06, 0.17), v3(1, 0.12, 0), 0);

    const elevDeg = lerp(-86, 4, d);
    const elevRad = (elevDeg * Math.PI) / 180;
    const armR = 0.538;
    const wX = torso.shoulders.right.x + lerp(0.04, -0.05, d);
    const wY = torso.shoulders.right.y + Math.sin(elevRad) * armR;
    const wZ = SEG.shoulderHalfW + Math.cos(elevRad) * armR;
    const wristsT = pair(wX, wY, wZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.45, 0.35, -0.82), v3(-0.45, 0.35, 0.82));
    const shAng = jointAngleDeg(torso.shoulders.left, torso.shoulders.right, arms.elbows.right);
    // Keep palmDir.y <= -0.38 for continuous branch-free shoulder-safe neutral -> slight external rotation (thumbs forward/up)
    const safePalmDir = norm(v3(lerp(0.06, 0.32, d), lerp(-0.38, -0.94, d), lerp(-0.92, -0.04, d)));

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
        palmDir: safePalmDir,
        apparatus: {
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.04, 0.76, 0),
        cameraDist: 2.75,
      },
      'shoulder',
      shAng
    );
  }

  if (arch === 'ex_abduzione_anca_cavo') {
    // Standing Low-Cable Hip Abduction (Gluteus Medius):
    // Cable tower positioned cleanly ahead of the stance leg (towerX = +0.24) while stance leg stands back at x = -0.08,
    // and working right leg sweeps smoothly forward-and-out so the cable clears the planted shin by >=16 cm at all phases.
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.08, 0.865, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const standAnkle = v3(-0.08, 0.06, -0.14);
    const legL = solveIK3D(torso.hips.left, standAnkle, SEG.thigh, SEG.shin, v3(1, 0.1, -0.05));

    const abdDeg = lerp(-4, 42, d);
    const abdRad = (abdDeg * Math.PI) / 180;
    // Soft semi-straight knee (~164°) swinging cleanly in front of the stance plane so ankle & cable stay well clear of left leg
    const thighDir = norm(v3(lerp(0.32, 0.24, d), -Math.cos(abdRad), Math.sin(abdRad)));
    const shinDir = norm(v3(lerp(0.06, -0.02, d), -Math.cos(abdRad), Math.sin(abdRad)));
    const rightKnee = add(torso.hips.right, scale(thighDir, SEG.thigh));
    const rightAnkle = add(rightKnee, scale(shinDir, SEG.shin));
    const ankles = { left: legL.end, right: rightAnkle };
    const footHeels: BilateralPair = {
      left: v3(legL.end.x - 0.04, 0.01, legL.end.z),
      right: v3(rightAnkle.x - 0.04, Math.max(0.03, rightAnkle.y - 0.02), rightAnkle.z),
    };
    const footToes: BilateralPair = {
      left: v3(legL.end.x + 0.13, 0.01, legL.end.z),
      right: v3(rightAnkle.x + 0.12, Math.max(0.03, rightAnkle.y - 0.03), rightAnkle.z),
    };

    const towerX = 0.24;
    const towerZ = -0.54;
    const wristsT: BilateralPair = {
      left: v3(towerX - 0.03, 1.16, towerZ + 0.05),
      right: v3(torso.shoulders.right.x + 0.02, 0.90, 0.23),
    };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.2, -0.65, -0.5), v3(-0.2, -0.45, 0.85));
    const hipAng = Math.round(lerp(86, 132, d));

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
        knees: { left: legL.mid, right: rightKnee },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: towerX,
                z: towerZ,
                pulleyY: 0.16,
                target: rightAnkle,
              },
            ],
          },
        },
        cameraTarget: v3(0.02, 0.86, 0.04),
        cameraDist: 2.95,
      },
      'hip',
      hipAng
    );
  }

  if (arch === 'ex_pallof_press_cavo') {
    // Cable Pallof Press (Anti-Rotation Core):
    // Athletic quarter-squat stance slightly ahead of the side pulley (towerX = -0.06, z = -0.92) so pressing
    // straight forward lengthens the cable by +15 cm and lifts the weight stack 1:1 upward (lowering on return).
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.78, 0);
    const torso = buildUprightTorso(pelvis, 10);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.24), v3(1, 0.15, 0), 0);

    const pressX = lerp(torso.shoulders.left.x + 0.20, torso.shoulders.left.x + 0.51, d);
    const pressY = torso.shoulders.left.y - 0.14;
    const wristsT = pair(pressX, pressY, 0.042);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, -0.55, -0.75), v3(-0.35, -0.55, 0.75));
    const handleCenter = v3(
      (arms.wrists.left.x + arms.wrists.right.x) * 0.5,
      (arms.wrists.left.y + arms.wrists.right.y) * 0.5,
      0
    );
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
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            stackTravelM: 0.15,
            towers: [
              {
                x: -0.06,
                z: -0.92,
                pulleyY: pressY,
                target: handleCenter,
                attachment: { kind: 'd_handle', left: handleCenter, right: handleCenter },
              },
            ],
          },
        },
        cameraTarget: v3(0.12, 0.96, -0.10),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  if (arch === 'ex_crunch_declinata') {
    // Decline Bench Crunch: true spinal C-curl ("arricciamento") — lower back stays anchored on the -18° decline pad
    // while the ribcage, thoracic spine, and head curl sharply upward and inward toward the pelvis/knees.
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const decDeg = 18;
    const decRad = (decDeg * Math.PI) / 180;
    const padUp = v3(Math.sin(decRad), Math.cos(decRad), 0);
    const seatCenter = v3(0.10, 0.56, 0);
    const seatLength = 1.04;
    const padTopAt = (x: number) => seatCenter.y - (x - seatCenter.x) * Math.sin(decRad);

    const pelvis = add(v3(-0.22, padTopAt(-0.22), 0), scale(padUp, 0.125));
    const hipBase = v3(pelvis.x - 0.04, pelvis.y + 0.01, 0);
    const hips = pair(hipBase.x, hipBase.y, SEG.hipHalfW);

    // True spinal C-curl: shallow chord pitch (-18° -> +18°), progressive chord shortening (0.48 -> 0.384m),
    // and strong lumbar/thoracic flexion curvature so pelvis/lumbar stay on the pad while the upper back rounds deeply!
    const torsoPitchRad = (lerp(-decDeg, 18, d) * Math.PI) / 180;
    const chordLen = lerp(SEG.torso, SEG.torso * 0.80, d);
    const tDir = v3(Math.cos(torsoPitchRad), Math.sin(torsoPitchRad), 0);
    const tAnt = v3(-Math.sin(torsoPitchRad), Math.cos(torsoPitchRad), 0);
    const neckBase = add(pelvis, scale(tDir, chordLen));
    const lumbarCurv = lerp(-0.012, 0.145, d);
    const thoracicCurv = lerp(-0.006, 0.215, d);
    // Match exact curled thoracic spine tangent for shoulder placement so shoulders curl with the ribcage
    const spineTopOff = lumbarCurv * 0.76 + thoracicCurv * 0.3;
    const spineTop = sub(add(pelvis, scale(tDir, chordLen * 0.59)), scale(tAnt, spineTopOff));
    const shBase = add(spineTop, scale(sub(neckBase, spineTop), 0.82));
    const shoulders = pair(shBase.x, shBase.y, SEG.shoulderHalfW);
    const headPitchRad = (lerp(-decDeg + 8, 58, d) * Math.PI) / 180;
    const head = add(neckBase, v3(Math.cos(headPitchRad) * SEG.head, Math.sin(headPitchRad) * SEG.head, 0));

    const ankleTarget = pair(-0.74, 0.38, 0.17);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.22));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.22));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const decHeels = {
      left: v3(ankles.left.x + 0.03, ankles.left.y - 0.03, ankles.left.z),
      right: v3(ankles.right.x + 0.03, ankles.right.y - 0.03, ankles.right.z),
    };
    const decToes = {
      left: v3(ankles.left.x - 0.11, ankles.left.y - 0.06, ankles.left.z),
      right: v3(ankles.right.x - 0.11, ankles.right.y - 0.06, ankles.right.z),
    };

    // Hands lightly resting near temples (zero neck pulling), elbows flared naturally outward
    const wristsT = pair(head.x - 0.03, head.y + 0.02, 0.135);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, 0.35, -0.86), v3(-0.35, 0.35, 0.86));
    const spineAng = Math.round(lerp(174, 102, d));

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lumbarCurv,
        thoracicCurveOffsetM: thoracicCurv,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels: decHeels,
        footToes: decToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'decline', seatPos: seatCenter, backAngleDeg: -decDeg, seatLength },
        },
        cameraTarget: v3(-0.14, 0.66, 0),
        cameraDist: 2.65,
      },
      'spine',
      spineAng
    );
  }

  // =========================================================================
  // 22. 20 ADDITIONAL STAPLES & VARIANTS (CHEST, BACK, SHOULDERS, ARMS, LEGS, CALVES, CORE)
  //     Built strictly adhering to all rules in BIOMECHANICS_LESSONS_LEARNED.md
  // =========================================================================

  // 22.1 Smith Machine 30° Incline Bench Press
  if (arch === 'ex_panca_inclinata_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const seatY = 0.42;
    const pelvis = v3(-0.08, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 60);
    const ankles = pair(0.32, 0.06, 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.35, 0), 0);

    // Strictly vertical Smith bar path landing on upper sternum
    const barX = torso.shoulders.left.x + 0.16;
    const barY = lerp(torso.shoulders.left.y + 0.50, torso.shoulders.left.y + 0.11, d);
    const wristsT = pair(barX, barY, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.42, -0.70, -0.58), v3(0.42, -0.70, 0.58));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.014,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'incline', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 30, seatLength: 0.42 },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.06, 0.96, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.2 Decline Dumbbell Bench Press (supine decline legs pointing -X!)
  if (arch === 'ex_spinte_declinata_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const decDeg = 15;
    const decRad = (decDeg * Math.PI) / 180;
    const padFwd = v3(Math.cos(decRad), -Math.sin(decRad), 0);
    const padUp = v3(Math.sin(decRad), Math.cos(decRad), 0);
    const seatCenter = v3(0.02, 0.56, 0);
    const seatLength = 1.24;
    const padTopAt = (x: number) => seatCenter.y - (x - seatCenter.x) * Math.sin(decRad);

    const pelvis = add(v3(-0.26, padTopAt(-0.26), 0), scale(padUp, 0.115));
    const neckBase = add(pelvis, scale(padFwd, SEG.torso));
    const head = add(neckBase, scale(padFwd, SEG.head));
    const shBase = sub(neckBase, scale(padFwd, 0.05));
    const shoulders = pair(shBase.x, shBase.y, SEG.shoulderHalfW);
    const hipBase = sub(pelvis, scale(padFwd, 0.04));
    const hips = pair(hipBase.x, hipBase.y, SEG.hipHalfW);

    const ankleTarget = pair(-0.74, 0.34, 0.17);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.22));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.22));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const decHeels = {
      left: v3(ankles.left.x + 0.03, ankles.left.y - 0.03, ankles.left.z),
      right: v3(ankles.right.x + 0.03, ankles.right.y - 0.03, ankles.right.z),
    };
    const decToes = {
      left: v3(ankles.left.x - 0.11, ankles.left.y - 0.06, ankles.left.z),
      right: v3(ankles.right.x - 0.11, ankles.right.y - 0.06, ankles.right.z),
    };

    const wX = lerp(shoulders.left.x - 0.05, shoulders.left.x - 0.15, d);
    const wY = lerp(shoulders.left.y + 0.54, shoulders.left.y + 0.18, d);
    const wZ = lerp(0.18, 0.31, d);
    const wristsT = pair(wX, wY, wZ);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.76, -0.34, -0.56), v3(-0.76, -0.34, 0.56));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.02,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels: decHeels,
        footToes: decToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'decline', seatPos: seatCenter, backAngleDeg: -decDeg, seatLength },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' },
        },
        cameraTarget: v3(-0.08, 0.68, 0),
        cameraDist: 2.65,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.3 Flat Bench Dumbbell Squeeze Press / Crush Press (supine feet pointing -X!)
  if (arch === 'ex_squeeze_press_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    // Two neutral-grip dumbbells pressed tightly together over mid-sternum (z = ±0.085)
    const wX = lerp(shoulders.left.x - 0.06, shoulders.left.x - 0.14, d);
    const wY = lerp(shoulders.left.y + 0.53, shoulders.left.y + 0.20, d);
    const wristsT = pair(wX, wY, 0.085);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.78, -0.28, -0.56), v3(-0.78, -0.28, 0.56));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.02,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0, benchY, 0), backAngleDeg: 0, seatLength: 1.24 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.06, 0.72, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.4 Neutral-Grip Pull-Up (Parallel Handles)
  if (arch === 'ex_trazioni_presa_neutra') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const barY = 2.32;
    const pelvisY = lerp(1.31, 1.80, d);
    const pelvis = v3(lerp(0.02, -0.06, d), pelvisY, 0);
    const torso = buildUprightTorso(pelvis, lerp(-4, -14, d));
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
    const wristsT = pair(0, barY, 0.24);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.82, -0.35, -0.45), v3(0.82, -0.35, 0.45));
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
        palmDir: v3(0, 0, -1),
        apparatus: {
          pullupBar: { x: 0, y: barY, width: 1.25 },
        },
        cameraTarget: v3(0, 1.62, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.5 Standing Single-Arm Low-Cable Row (athletic forward hip-hinge split stance, true low pulley, left hand braced on front thigh)
  if (arch === 'ex_rematore_cavo_in_piedi_singolo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.16, 0.77, 0);
    const torso = buildUprightTorso(pelvis, 34, -8);
    // Split stance: opposite (LEFT) leg forward braced, working-side (RIGHT) leg anchored back
    const legL = solveIK3D(torso.hips.left, v3(0.18, 0.06, -0.17), SEG.thigh, SEG.shin, v3(1, 0.25, -0.08));
    const legR = solveIK3D(torso.hips.right, v3(-0.34, 0.06, 0.17), SEG.thigh, SEG.shin, v3(1, 0.12, 0.08));
    const ankles = { left: legL.end, right: legR.end };
    const feet = makeFeet(ankles, 0, 0);

    // Genuine LOW pulley in front & cleanly on the working +Z side so cable stays collinear with forearm & clear of body/legs!
    const towerX = 1.24;
    const towerZ = 0.28;
    const pulleyY = 0.36;
    const rightHand = v3(
      lerp(torso.shoulders.right.x + 0.44, torso.shoulders.right.x - 0.02, d),
      lerp(0.76, 0.88, d),
      lerp(0.24, 0.25, d)
    );
    // Non-working left hand firmly braced on top of the front left thigh for true anti-rotation stability
    const leftThighAnchor = add(
      v3(
        lerp(torso.hips.left.x, legL.mid.x, 0.76),
        lerp(torso.hips.left.y, legL.mid.y, 0.76),
        lerp(torso.hips.left.z, legL.mid.z, 0.76)
      ),
      v3(0.0, 0.08, -0.01)
    );
    const arms = solveSymmetricArms(
      torso.shoulders,
      { left: leftThighAnchor, right: rightHand },
      v3(-0.20, 0.25, -0.92),
      v3(-0.85, 0.15, 0.45)
    );
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.014,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels: feet.heels,
        footToes: feet.toes,
        palmDir: v3(0, 0, -1),
        palmDirOverride: { left: v3(0, -1, 0) },
        apparatus: {
          machine: {
            kind: 'cable_towers',
            stackTravelM: 0.46,
            towers: [
              {
                x: towerX,
                z: towerZ,
                pulleyY,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
            ],
          },
        },
        cameraTarget: v3(0.26, 0.84, 0.06),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.6 Smith Machine Bent-Over Row
  if (arch === 'ex_rematore_smith') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.18, 0.77, 0);
    const torso = buildUprightTorso(pelvis, 50, -12);
    const legs = solveSymmetricLegs(torso.hips, pair(-0.02, 0.06, 0.18), v3(1, 0.15, 0), 0);

    // Strictly vertical Smith bar path gliding up to lower ribcage
    const barX = torso.shoulders.left.x + 0.06;
    const barY = lerp(torso.shoulders.left.y - 0.53, torso.shoulders.left.y - 0.21, d);
    const wristsT = pair(barX, barY, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.82, 0.25, -0.52), v3(-0.82, 0.25, 0.52));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.014,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.06, 0.88, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.7 Barbell Rack Pull (Above-Knee Block Pull inside Power Rack)
  if (arch === 'ex_rack_pull_bil') {
    stretchFactor = d;
    stretchAtHalf = true;
    const leanDeg = lerp(4, 42, d);
    const pelvis = v3(lerp(0.0, -0.22, d), lerp(0.84, 0.72, d), 0);
    const torso = buildUprightTorso(pelvis, leanDeg, lerp(0, -10, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.02, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const barX = 0.14;
    const barY = lerp(torso.shoulders.left.y - 0.545, 0.50, d);
    const wristsT = pair(barX, barY, 0.30);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.3, 0, -0.6), v3(-0.3, 0, 0.6));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.225,
            plateThickness: 0.052,
          },
          machine: {
            kind: 'squat_rack',
            rackX: barX,
            rackWidth: 1.12,
            hookY: 0.48,
          },
        },
        cameraTarget: v3(0.04, 0.88, 0),
        cameraDist: 2.95,
      },
      'hip',
      hipAng
    );
  }

  // 22.8 Seated Dumbbell Lateral Raise (flush seated contact on bench + scapular plane + shoulder-safe wrist rotation!)
  if (arch === 'ex_alzate_laterali_seduto_man') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.42;
    const pelvis = v3(-0.04, seatY + 0.09, 0);
    const torso = buildUprightTorso(pelvis, 8);
    // Feet directly under knees so thighs stay horizontal and flush on the bench cushion (zero floating gap!)
    const legs = solveSymmetricLegs(torso.hips, pair(0.36, 0.06, 0.18), v3(1, 0.45, 0), 0);

    const pitchDeg = lerp(-76, 4, d);
    const yawDeg = lerp(28, 30, d);
    const wristsT: BilateralPair = {
      left: solveFlyArcWrist(torso.shoulders.left, -1, yawDeg, pitchDeg, 0.542),
      right: solveFlyArcWrist(torso.shoulders.right, 1, yawDeg, pitchDeg, 0.542),
    };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.78, 0.24, -0.58), v3(-0.78, 0.24, 0.58));
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);
    // Shoulder-safe neutral-to-slight-external rotation (thumbs never dip down!)
    const safePalmDir = norm(v3(lerp(0.08, 0.26, d), lerp(-0.38, -0.95, d), lerp(-0.92, -0.06, d)));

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
        palmDir: safePalmDir,
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(-0.02, seatY, 0), backAngleDeg: 0, seatLength: 0.44 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.04, 0.86, 0),
        cameraDist: 2.65,
      },
      'shoulder',
      shAng
    );
  }

  // 22.9 Shoulder-Safe Wide-Path Dumbbell Upright Row (stops at chest height, wide hands)
  if (arch === 'ex_tirate_mento_man') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 4);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const wX = lerp(torso.shoulders.left.x + 0.12, torso.shoulders.left.x + 0.18, d);
    const wY = lerp(torso.shoulders.left.y - 0.52, torso.shoulders.left.y - 0.16, d);
    const wZ = lerp(0.22, 0.30, d);
    const wristsT = pair(wX, wY, wZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.15, 0.42, -0.90), v3(-0.15, 0.42, 0.90));
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' },
        },
        cameraTarget: v3(0.04, 1.0, 0),
        cameraDist: 2.65,
      },
      'shoulder',
      shAng
    );
  }

  // 22.10 Standing Cable Shoulder External Rotation (tower cleanly ahead at x = +0.34, zero body pass-through, 1:1 stack travel!)
  if (arch === 'ex_extrarotazioni_cavo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.08, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(-0.08, 0.06, 0.16), v3(1, 0.15, 0), 0);

    // Pin right elbow cleanly beside right ribs, rotating forearm externally from +0.06z across front out to +0.46z
    const rightElbow = v3(torso.shoulders.right.x + 0.01, torso.shoulders.right.y - SEG.upperArm, torso.shoulders.right.z + 0.02);
    const rotDeg = lerp(-18, 62, d); // -18° slightly inward in front of abs -> +62° full external rotation!
    const rotRad = (rotDeg * Math.PI) / 180;
    const rightWrist = v3(
      rightElbow.x + Math.cos(rotRad) * SEG.forearm,
      rightElbow.y + 0.01,
      rightElbow.z + Math.sin(rotRad) * SEG.forearm
    );
    const leftHand = v3(torso.shoulders.left.x + 0.02, pelvis.y + 0.04, -0.24);
    const leftArm = solveIK3D(torso.shoulders.left, leftHand, SEG.upperArm, SEG.forearm, v3(-0.3, -0.6, -0.7));

    // Tower positioned clearly ahead (+0.34) of the athlete (-0.08) so cable never touches torso or legs!
    const towerX = 0.34;
    const towerZ = -0.62;
    const pulleyY = rightWrist.y;

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: leftArm.mid, right: rightElbow },
        wrists: { left: leftArm.end, right: rightWrist },
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            stackTravelM: 0.28,
            towers: [
              {
                x: towerX,
                z: towerZ,
                pulleyY,
                target: rightWrist,
                attachment: { kind: 'd_handle', left: rightWrist, right: rightWrist },
              },
            ],
          },
        },
        cameraTarget: v3(0.08, 0.98, -0.04),
        cameraDist: 2.85,
      },
      'shoulder',
      Math.round(lerp(18, 98, d))
    );
  }

  // 22.11 Dumbbell Zottman Curl (Supinated concentric p∈[0..0.5] -> Pronated eccentric p∈[0.5..1.0]!)
  if (arch === 'ex_curl_zottman_man') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.15, 0), 0);

    const elbowBase = pair(torso.shoulders.left.x + 0.02, torso.shoulders.left.y - SEG.upperArm, 0.23);
    const curlRad = (lerp(-82, 58, d) * Math.PI) / 180;
    const wristsT = pair(
      elbowBase.left.x + Math.cos(curlRad) * SEG.forearm,
      elbowBase.left.y + Math.sin(curlRad) * SEG.forearm,
      0.24
    );
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, -0.9, -0.25), v3(-0.35, -0.9, 0.25));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    // Smooth wrist rotation at top (p ≈ 0.5) & bottom (p ≈ 0/1): +1 supinated on ascent, -1 pronated on descent!
    let pronate01 = 0;
    if (wrapped >= 0.44 && wrapped <= 0.56) {
      pronate01 = (wrapped - 0.44) / 0.12;
    } else if (wrapped > 0.56 && wrapped < 0.92) {
      pronate01 = 1;
    } else if (wrapped >= 0.92) {
      pronate01 = 1 - (wrapped - 0.92) / 0.08;
    }
    const twistRad = pronate01 * Math.PI;
    const zottPalm = v3(Math.cos(twistRad), 0, -Math.sin(twistRad));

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
        palmDir: zottPalm,
        apparatus: {
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' },
        },
        cameraTarget: v3(0.06, 0.98, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.12 Reverse-Grip EZ-Bar Curl (Pronated Brachioradialis Focus)
  if (arch === 'ex_curl_inverso_bil') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.15, 0), 0);

    const elbowBase = pair(torso.shoulders.left.x + 0.02, torso.shoulders.left.y - SEG.upperArm, 0.23);
    const curlRad = (lerp(-80, 56, d) * Math.PI) / 180;
    const barX = elbowBase.left.x + Math.cos(curlRad) * SEG.forearm;
    const barY = elbowBase.left.y + Math.sin(curlRad) * SEG.forearm;
    const wristsT = pair(barX, barY, 0.24);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, -0.9, -0.25), v3(-0.35, -0.9, 0.25));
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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.62,
            plateRadius: 0.145,
            plateThickness: 0.036,
            style: 'ez',
          },
        },
        cameraTarget: v3(0.06, 0.98, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.13 Barbell Drag Curl (Vertical Bar Path Along Torso, Elbows Driving Backward)
  if (arch === 'ex_drag_curl_bil') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.15, 0), 0);

    // Bar drags vertically up front of torso while elbows drive strongly backward (-X)
    const barX = torso.shoulders.left.x + lerp(0.14, 0.17, d);
    const barY = lerp(torso.shoulders.left.y - 0.54, torso.shoulders.left.y - 0.14, d);
    const wristsT = pair(barX, barY, 0.25);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.92, -0.35, -0.20), v3(-0.92, -0.35, 0.20));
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
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.82,
            plateRadius: 0.155,
            plateThickness: 0.04,
          },
        },
        cameraTarget: v3(0.04, 0.98, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.14 30° Incline EZ-Bar French Press (Long-Head Triceps Overhead Stretch)
  if (arch === 'ex_french_press_inclinata_ez') {
    stretchFactor = d;
    stretchAtHalf = true;
    const seatY = 0.42;
    const pelvis = v3(-0.08, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 60);
    const ankles = pair(0.32, 0.06, 0.17);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.35, 0), 0);

    // Upper arms locked angled slightly back overhead (~105° from horizontal -> -0.26, +0.966)
    const uDir = norm(v3(-0.26, 0.966, 0));
    const elbowL = add(torso.shoulders.left, scale(uDir, SEG.upperArm));
    const elbowR = add(torso.shoulders.right, scale(uDir, SEG.upperArm));
    const foreDeg = lerp(96, 212, d); // 96° near vertical lockout -> 212° deep stretch cleanly behind head!
    const foreRad = (foreDeg * Math.PI) / 180;
    const wristL = v3(elbowL.x + Math.cos(foreRad) * SEG.forearm, elbowL.y + Math.sin(foreRad) * SEG.forearm, -0.175);
    const wristR = v3(elbowR.x + Math.cos(foreRad) * SEG.forearm, elbowR.y + Math.sin(foreRad) * SEG.forearm, 0.175);
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbowR, wristR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: elbowL, right: elbowR },
        wrists: { left: wristL, right: wristR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'incline', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 30, seatLength: 0.42 },
          barbell: {
            center: v3((wristL.x + wristR.x) * 0.5, (wristL.y + wristR.y) * 0.5, 0),
            halfLength: 0.60,
            plateRadius: 0.14,
            plateThickness: 0.036,
            style: 'ez',
          },
        },
        cameraTarget: v3(-0.08, 0.96, 0),
        cameraDist: 2.65,
      },
      'elbow',
      elbowAng
    );
  }

  // 22.15 Bench-Supported Single-Arm Dumbbell Triceps Kickback
  if (arch === 'ex_kickback_manubrio_panca') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const benchY = 0.45;
    const pelvis = v3(-0.22, benchY + 0.39, 0.06);
    const torso = buildUprightTorso(pelvis, 78, -14);
    const leftKneeY = benchY + 0.055;
    const leftKneeZ = -0.07;
    const lDy = leftKneeY - torso.hips.left.y;
    const lDz = leftKneeZ - torso.hips.left.z;
    const lDx = -Math.sqrt(Math.max(0.01, SEG.thigh * SEG.thigh - lDy * lDy - lDz * lDz));
    const leftKneeOnBench = v3(torso.hips.left.x + lDx, leftKneeY, leftKneeZ);
    const leftAnkleOnBench = v3(leftKneeOnBench.x - SEG.shin, benchY + 0.045, leftKneeZ);
    const leftHeelOffBench = v3(leftAnkleOnBench.x - 0.02, benchY + 0.045, leftKneeZ);
    const leftToeOffBench = v3(leftAnkleOnBench.x - 0.11, benchY - 0.08, leftKneeZ);
    const rightLeg = solveIK3D(torso.hips.right, v3(-0.22, 0.06, 0.34), SEG.thigh, SEG.shin, v3(0.45, 0.20, 0.85));
    const ankles = { left: leftAnkleOnBench, right: rightLeg.end };
    const knees = { left: leftKneeOnBench, right: rightLeg.mid };
    const feetR = makeFeet({ left: ankles.left, right: ankles.right }, 0, 0);

    const leftHand = v3(torso.shoulders.left.x + 0.02, benchY + 0.025, -0.06);
    const leftArm = solveIK3D(torso.shoulders.left, leftHand, SEG.upperArm, SEG.forearm, v3(-0.25, 0.2, -0.45));
    // Right upper arm locked horizontal parallel to torso, forearm swinging cleanly from -88° vertical to -176° full extension!
    const rightElbow = v3(torso.shoulders.right.x - SEG.upperArm * 0.97, torso.shoulders.right.y - 0.02, torso.shoulders.right.z + 0.06);
    const kickRad = (lerp(-88, -176, d) * Math.PI) / 180;
    const rightWrist = v3(
      rightElbow.x + Math.cos(kickRad) * SEG.forearm,
      rightElbow.y + Math.sin(kickRad) * SEG.forearm,
      rightElbow.z + 0.01
    );
    const elbowAngR = jointAngleDeg(torso.shoulders.right, rightElbow, rightWrist);
    const benchRearEdge = leftAnkleOnBench.x + 0.045;
    const benchFrontEdge = leftHand.x + 0.10;
    const benchLen = benchFrontEdge - benchRearEdge;
    const benchCenterX = (benchFrontEdge + benchRearEdge) * 0.5;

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
        knees,
        ankles,
        footHeels: { left: leftHeelOffBench, right: feetR.heels.right },
        footToes: { left: leftToeOffBench, right: feetR.toes.right },
        palmDir: v3(0, 0, -1),
        palmDirOverride: { left: v3(0, -1, 0) },
        handDir: { left: v3(1, 0, 0) },
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(benchCenterX, benchY, 0), backAngleDeg: 0, seatLength: benchLen },
          dumbbells: { left: v3(99, 99, 99), right: rightWrist, axis: 'x' },
        },
        cameraTarget: v3(-0.08, 0.72, 0.06),
        cameraDist: 2.45,
      },
      'elbow',
      elbowAngR
    );
  }

  // 22.16 Smith Machine Bulgarian Split Squat
  if (arch === 'ex_bulgarian_split_squat_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvisY = lerp(0.80, 0.48, d);
    const pelvis = v3(lerp(0.02, 0.05, d), pelvisY, 0);
    const torso = buildUprightTorso(pelvis, lerp(6, 16, d));
    const frontAnkle = v3(0.24, 0.06, 0.14);
    const backAnkle = v3(-0.46, 0.48, -0.14);
    const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.24));
    const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.8, -0.6, 0));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels: BilateralPair = {
      left: v3(ankles.left.x + 0.02, ankles.left.y + 0.04, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes: BilateralPair = {
      left: v3(ankles.left.x - 0.13, 0.46, ankles.left.z),
      right: v3(ankles.right.x + 0.13, 0.01, ankles.right.z),
    };
    // Fixed vertical Smith bar resting cleanly across upper traps
    const barX = 0.02;
    const barY = torso.neckBase.y - 0.03;
    const wristsT = pair(barX, barY, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(-0.64, 0.42, 0), backAngleDeg: 0, seatLength: 0.34 },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(-0.04, 0.86, 0),
        cameraDist: 2.95,
      },
      'knee',
      kneeAng
    );
  }

  // 22.17 Smith Machine Romanian Deadlift (RDL)
  if (arch === 'ex_stacco_rumeno_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const leanDeg = lerp(4, 66, d);
    const pelvis = v3(lerp(-0.02, -0.28, d), lerp(0.84, 0.72, d), 0);
    const torso = buildUprightTorso(pelvis, leanDeg, lerp(0, -14, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.0, 0.06, 0.16), v3(1, 0.15, 0), 0);

    // Strictly vertical Smith bar descending right in front of thighs/shins
    const barX = 0.16;
    const barY = lerp(torso.shoulders.left.y - 0.545, torso.shoulders.left.y - 0.54, d);
    const wristsT = pair(barX, barY, 0.28);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.3, 0, -0.6), v3(-0.3, 0, 0.6));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);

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
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.02, 0.86, 0),
        cameraDist: 2.95,
      },
      'hip',
      hipAng
    );
  }

  // 22.18 Donkey Calf Raise on Block (75° Hip Hinge + Forefeet Squarely on Top of Step x = 0.175, Zero Sinking!)
  if (arch === 'ex_donkey_calf_raise') {
    stretchFactor = d;
    stretchAtHalf = true;
    const blockH = 0.14;
    const standHeelLift = lerp(0.112, -0.022, d);
    const standHeelX = lerp(0.005, -0.025, d);
    const standAnkleY = blockH + 0.056 + standHeelLift;
    const pelvis = v3(standHeelX + 0.02, 0.78 + standAnkleY, 0);
    const torso = buildUprightTorso(pelvis, 76, -16);
    const ankles = pair(standHeelX + 0.03, standAnkleY, 0.14);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0.08, 0), 0);
    const heels = pair(standHeelX, blockH + standHeelLift, 0.14);
    const toes = pair(0.152, blockH + 0.038, 0.14);

    // Hands braced firmly on a stationary front flat support bench/rail (never moves across frames!)
    const supportY = 0.72;
    const supportX = 0.64;
    const wristsT = pair(supportX, supportY + 0.025, 0.18);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, 0.25, -0.75), v3(-0.35, 0.25, 0.75));
    const ankleAng = jointAngleDeg(legs.knees.right, ankles.right, toes.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: legs.knees,
        ankles,
        footHeels: heels,
        footToes: toes,
        palmDir: v3(0, -1, 0),
        handDir: { left: v3(1, 0, 0), right: v3(1, 0, 0) },
        apparatus: {
          calfBlock: { x: 0.175, y: blockH },
          bench: { kind: 'flat', seatPos: v3(supportX + 0.06, supportY, 0), backAngleDeg: 0, seatLength: 0.44 },
        },
        cameraTarget: v3(0.26, 0.78, 0),
        cameraDist: 2.75,
      },
      'ankle',
      ankleAng
    );
  }

  // 22.19 Controlled Alternating Dead Bug (Supine Floor Anti-Extension Core)
  if (arch === 'ex_dead_bug_corpo') {
    // Full alternating cycle: p ∈ [0..0.5] extends Right Leg + Left Arm; p ∈ [0.5..1.0] extends Left Leg + Right Arm
    const isSecondHalf = wrapped >= 0.5;
    const subPhase = isSecondHalf ? (wrapped - 0.5) * 2 : wrapped * 2;
    const ext = cycleDepth(subPhase); // 0 -> 1 -> 0 within each half-cycle
    const extR = isSecondHalf ? 0 : ext;
    const extL = isSecondHalf ? ext : 0;
    stretchFactor = 1 - Math.max(extR, extL);
    stretchAtHalf = false;

    const pelvis = v3(-0.14, 0.125, 0);
    const neckBase = v3(pelvis.x + SEG.torso, 0.125, 0);
    const head = v3(neckBase.x + SEG.head, 0.14, 0);
    const shoulders = pair(neckBase.x - 0.05, 0.12, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, 0.115, SEG.hipHalfW);

    // Helper for supine Dead Bug leg: 90/90 tabletop (ext=0) -> near-floor extension along -X (ext=1)
    const solveDeadBugLeg = (hip: Vec3, sideZ: number, eVal: number) => {
      const thAng = (lerp(94, 166, eVal) * Math.PI) / 180; // 94° vertical up -> 166° extended near floor (-X)
      const knee = v3(hip.x + Math.cos(thAng) * SEG.thigh, hip.y + Math.sin(thAng) * SEG.thigh, sideZ);
      const shAng = (lerp(182, 174, eVal) * Math.PI) / 180; // horizontal -X tabletop -> aligned straight -X
      const ankle = v3(knee.x + Math.cos(shAng) * SEG.shin, knee.y + Math.sin(shAng) * SEG.shin, sideZ);
      // Supine foot points upward/outward cleanly relative to shin
      const heel = v3(ankle.x + 0.02, ankle.y - 0.02, sideZ);
      const toe = v3(ankle.x - 0.03, ankle.y + 0.12, sideZ);
      return { knee, ankle, heel, toe };
    };
    const lLeg = solveDeadBugLeg(hips.left, -0.14, extL);
    const rLeg = solveDeadBugLeg(hips.right, 0.14, extR);

    // Contralateral arm: vertical up (+90° when eVal=0) -> extended overhead behind head (+14° when eVal=1)
    const solveDeadBugArm = (sh: Vec3, sideZ: number, eVal: number) => {
      const aRad = (lerp(90, 14, eVal) * Math.PI) / 180;
      const wT = v3(sh.x + Math.cos(aRad) * 0.55, sh.y + Math.sin(aRad) * 0.55, sideZ);
      return solveIK3D(sh, wT, SEG.upperArm, SEG.forearm, v3(0, -0.2, sideZ > 0 ? 0.9 : -0.9));
    };
    // Right arm extends with Left leg (extL), Left arm extends with Right leg (extR)
    const lArm = solveDeadBugArm(shoulders.left, -0.19, extR);
    const rArm = solveDeadBugArm(shoulders.right, 0.19, extL);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: 0.012, // lower back pressed flat into floor!
        thoracicCurveOffsetM: 0.006,
        shoulders,
        elbows: { left: lArm.mid, right: rArm.mid },
        wrists: { left: lArm.end, right: rArm.end },
        hips,
        knees: { left: lLeg.knee, right: rLeg.knee },
        ankles: { left: lLeg.ankle, right: rLeg.ankle },
        footHeels: { left: lLeg.heel, right: rLeg.heel },
        footToes: { left: lLeg.toe, right: rLeg.toe },
        palmDir: v3(0, 0, -1),
        apparatus: {},
        cameraTarget: v3(0.0, 0.36, 0),
        cameraDist: 2.55,
      },
      'hip',
      Math.round(lerp(94, 166, Math.max(extR, extL)))
    );
  }

  // 22.20 Flat Bench Reverse Crunch (True Bottom-Up Pelvic Curl / Lumbar C-Flexion!)
  if (arch === 'ex_crunch_inverso_panca') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const benchY = 0.44;
    // Upper back anchored on bench; pelvis genuinely curls UP (+Y) and INWARD (+X) toward ribs!
    const neckBase = v3(0.28, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);

    const pelvCurlRad = (lerp(180, 144, d) * Math.PI) / 180; // 180° flat on bench -> 144° pelvis peeled up off bench!
    const chordLen = lerp(SEG.torso, SEG.torso * 0.82, d);
    const pelvis = v3(
      neckBase.x + Math.cos(pelvCurlRad) * chordLen,
      neckBase.y + Math.sin(pelvCurlRad) * chordLen,
      0
    );
    const hips = pair(pelvis.x - 0.03, pelvis.y + 0.01, SEG.hipHalfW);

    // Bent knees (~88°) tuck smoothly from above hips in over the chest as the pelvis rolls upward
    const thRad = (lerp(116, 46, d) * Math.PI) / 180;
    const knees = pair(hips.right.x + Math.cos(thRad) * SEG.thigh, hips.right.y + Math.sin(thRad) * SEG.thigh, 0.13);
    const shRad = (lerp(202, 134, d) * Math.PI) / 180;
    const shDir = v3(Math.cos(shRad), Math.sin(shRad), 0);
    const shAnt = v3(Math.sin(shRad), -Math.cos(shRad), 0);
    const ankles = pair(knees.right.x + shDir.x * SEG.shin, knees.right.y + shDir.y * SEG.shin, 0.13);
    const footHeels = pair(ankles.right.x - shAnt.x * 0.03, ankles.right.y - shAnt.y * 0.03, 0.13);
    const footToes = pair(
      ankles.right.x + shDir.x * 0.03 + shAnt.x * 0.11,
      ankles.right.y + shDir.y * 0.03 + shAnt.y * 0.11,
      0.13
    );

    // Hands gripping bench edges cleanly behind head
    const wristsT = pair(head.x + 0.02, benchY + 0.04, 0.17);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.15, 0.45, -0.88), v3(0.15, 0.45, 0.88));
    const spineAng = Math.round(lerp(174, 112, d));

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(-0.01, 0.13, d),
        thoracicCurveOffsetM: lerp(-0.005, 0.085, d),
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.0, benchY, 0), backAngleDeg: 0, seatLength: 1.24 },
        },
        cameraTarget: v3(0.0, 0.72, 0),
        cameraDist: 2.55,
      },
      'spine',
      spineAng
    );
  }

  // =========================================================================
  // 23. BATCH 2: 20 ADDITIONAL EXERCISES & VARIANTS (143 -> 163)
  // Strictly compliant with BIOMECHANICS_LESSONS_LEARNED.md Rules 1-13
  // =========================================================================

  // 23.1 Smith Machine Flat Bench Press (Supine feet pointing -X, palmDir -X, vertical Smith rails)
  if (arch === 'ex_panca_piana_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const barX = shoulders.left.x - 0.11;
    const barY = lerp(shoulders.left.y + 0.52, shoulders.left.y + 0.17, d);
    const wristsT = pair(barX, barY, 0.35);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.75, -0.35, -0.58), v3(-0.75, -0.35, 0.58));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.02,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.02, 0.78, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.2 Feet-Elevated Decline Push-Up (Hands flat on floor, toes anchored on stationary rear bench)
  if (arch === 'ex_pushup_declinati') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.42;
    const toeAnchor = pair(-0.82, benchY + 0.02, 0.12);
    const ankleY = benchY + 0.12;
    const ankleX = toeAnchor.right.x + 0.06;
    const ankles = pair(ankleX, ankleY, 0.12);
    const footToes = toeAnchor;
    const footHeels = pair(ankleX - 0.02, ankleY + 0.05, 0.12);

    // Rigid straight plank pivots around elevated toes from +1° at top (d=0) to -13° at bottom (d=1):
    // keeps head/face cleanly > 11 cm above floor with authentic chest-to-floor push-up ROM and hands stacked under mid-chest!
    const bodyPitchRad = (lerp(1, -13, d) * Math.PI) / 180;
    const dirBody = v3(Math.cos(bodyPitchRad), Math.sin(bodyPitchRad), 0);
    const knees = pair(ankles.right.x + dirBody.x * SEG.shin, ankles.right.y + dirBody.y * SEG.shin, 0.12);
    const hips = pair(knees.right.x + dirBody.x * SEG.thigh, knees.right.y + dirBody.y * SEG.thigh, SEG.hipHalfW);
    const pelvis = v3(hips.right.x, hips.right.y + 0.01, 0);
    const neckBase = add(pelvis, scale(dirBody, SEG.torso));
    const headRaw = add(neckBase, scale(dirBody, SEG.head));
    const head = v3(headRaw.x, headRaw.y + lerp(0.01, 0.025, d), 0);
    const shCenter = sub(neckBase, scale(dirBody, 0.05));
    const shoulders = pair(shCenter.x, shCenter.y - 0.02, SEG.shoulderHalfW);

    const handX = 0.37;
    const wristsT = pair(handX, 0.03, 0.27);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.72, 0.45, -0.52), v3(-0.72, 0.45, 0.52));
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
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        handDir: { left: v3(1, 0, 0), right: v3(1, 0, 0) },
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(-0.98, benchY, 0), backAngleDeg: 0, seatLength: 0.44 },
        },
        cameraTarget: v3(-0.18, 0.44, 0),
        cameraDist: 2.75,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.3 Dumbbell Floor Press (Supine directly on floor, knees bent, feet planted pointing -X, elbows touch floor)
  if (arch === 'ex_floor_press_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(-0.22, 0.125, 0);
    const neckBase = v3(pelvis.x + SEG.torso, 0.125, 0);
    const head = v3(neckBase.x + SEG.head, 0.14, 0);
    const shoulders = pair(neckBase.x - 0.05, 0.12, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, 0.115, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.56, 0.06, 0.18);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.15, 1, -0.15));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.15, 1, 0.15));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const wX = lerp(shoulders.left.x - 0.06, shoulders.left.x - 0.17, d);
    const wY = lerp(shoulders.left.y + 0.53, 0.34, d);
    const wZ = lerp(0.18, 0.31, d);
    const wristsT = pair(wX, wY, wZ);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.78, -0.20, -0.58), v3(-0.78, -0.20, 0.58));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: norm(v3(-0.86, 0, -0.50)),
        apparatus: {
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'z' },
        },
        cameraTarget: v3(-0.08, 0.34, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.4 Barbell Pendlay Row (Strict ~80° horizontal back, dead-stop from floor y=0.225 up to lower sternum)
  if (arch === 'ex_rematore_pendlay_bil') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.28, 0.72, 0);
    const torso = buildUprightTorso(pelvis, 79, -16);
    const legs = solveSymmetricLegs(torso.hips, pair(-0.02, 0.06, 0.19), v3(1, 0.18, 0), 0);

    const barX = torso.shoulders.left.x - 0.02;
    const barY = lerp(0.225, torso.shoulders.left.y - 0.14, d);
    const wristsT = pair(barX, barY, 0.35);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.62, 0.52, -0.58), v3(-0.62, 0.52, 0.58));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.225,
            plateThickness: 0.052,
          },
        },
        cameraTarget: v3(0.04, 0.68, 0),
        cameraDist: 2.75,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.5 Underhand Barbell Row / Yates Row (~62° bent-over hip hinge, supinated grip palmDir +X, pulls low to abdomen)
  if (arch === 'ex_rematore_supino_bil') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.24, 0.75, 0);
    const torso = buildUprightTorso(pelvis, 62, -13);
    const legs = solveSymmetricLegs(torso.hips, pair(-0.02, 0.06, 0.18), v3(1, 0.16, 0), 0);

    const barX = lerp(torso.shoulders.left.x, pelvis.x + 0.23, d);
    const barY = lerp(torso.shoulders.left.y - 0.535, pelvis.y + 0.05, d);
    const wristsT = pair(barX, barY, 0.28);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.85, 0.32, -0.42), v3(-0.85, 0.32, 0.42));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.014,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.02, 0.76, 0),
        cameraDist: 2.75,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.6 Inverted Bodyweight Row / Australian Pull-Up (Supine rigid body pulled cleanly to mid-sternum beneath fixed bar)
  if (arch === 'ex_australian_pullup_corpo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const ankleX = -0.94;
    const barX = ankleX + 0.74; // -0.20m: squarely above mid-sternum at peak (23cm clear of neck, 39cm clear of head!)
    const barY = 0.99;
    const ankles = pair(ankleX, 0.06, 0.12);
    const footHeels = pair(ankleX + 0.03, 0.01, 0.12);
    const footToes = pair(ankleX - 0.06, 0.13, 0.12);

    // Rigid supine plank pivots smoothly around anchored heels from 26° (full arm hang) to 42° (mid-chest meets bar!)
    const bodyDeg = lerp(26, 42, d);
    const bodyRad = (bodyDeg * Math.PI) / 180;
    const bDir = v3(Math.cos(bodyRad), Math.sin(bodyRad), 0);
    const knees = pair(ankles.right.x + bDir.x * SEG.shin, ankles.right.y + bDir.y * SEG.shin, 0.12);
    const hips = pair(knees.right.x + bDir.x * SEG.thigh, knees.right.y + bDir.y * SEG.thigh, SEG.hipHalfW);
    const pelvis = v3(hips.right.x, hips.right.y + 0.01, 0);
    const neckBase = add(pelvis, scale(bDir, SEG.torso));
    const head = add(neckBase, scale(bDir, SEG.head));
    const shCenter = sub(neckBase, scale(bDir, 0.05));
    const shoulders = pair(shCenter.x, shCenter.y, SEG.shoulderHalfW);

    const wristsT = pair(barX, barY, 0.30);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, -0.78, -0.52), v3(-0.35, -0.78, 0.52));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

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
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          pullupBar: { x: barX, y: barY, width: 1.24 },
        },
        cameraTarget: v3(-0.22, 0.62, 0),
        cameraDist: 2.85,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.7 Barbell Push Press (Quick vertical knee dip at start + explosive overhead barbell lockout)
  if (arch === 'ex_push_press_bil') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    // Knee dip occurs during early initiation (wrapped ∈ [0.0..0.18]), then legs extend powerfully driving bar up!
    const dipWave = wrapped < 0.22 ? Math.sin((wrapped / 0.22) * Math.PI) : 0;
    const pelvisY = 0.855 - dipWave * 0.105;
    const pelvis = v3(-dipWave * 0.04, pelvisY, 0);
    const torso = buildUprightTorso(pelvis, lerp(3, 1, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.0, 0.06, 0.17), v3(1, 0.22, 0), 0);

    const barX = lerp(torso.shoulders.left.x + 0.13, torso.shoulders.left.x + 0.02, d);
    const barY = lerp(torso.shoulders.left.y + 0.05, torso.shoulders.left.y + 0.545, d);
    const wristsT = pair(barX, barY, 0.30);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.65, -0.58, -0.48), v3(0.65, -0.58, 0.48));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.02, 1.18, 0),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.8 Standing Dumbbell Overhead Press (Strict upright braced stance, vertical forearms stacked over elbows!)
  if (arch === 'ex_lento_avanti_man_in_piedi') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    // Pure FK scapular-plane press: wrists remain stacked vertically over elbows (0°–7° max tilt) so dumbbells stay dead level!
    const elevRad = (lerp(-34, 72, d) * Math.PI) / 180;
    const scapYawRad = (lerp(28, 10, d) * Math.PI) / 180;
    const horiz = Math.cos(elevRad) * SEG.upperArm;
    const solvePressArm = (sh: Vec3, side: -1 | 1) => {
      const elbow = v3(
        sh.x + Math.sin(scapYawRad) * horiz,
        sh.y + Math.sin(elevRad) * SEG.upperArm,
        sh.z + side * Math.cos(scapYawRad) * horiz
      );
      const tiltX = lerp(0, -0.015, d * d);
      const tiltZ = -side * lerp(0, 0.032, d * d);
      const tiltY = Math.sqrt(SEG.forearm * SEG.forearm - tiltX * tiltX - tiltZ * tiltZ);
      const wrist = v3(elbow.x + tiltX, elbow.y + tiltY, elbow.z + tiltZ);
      return { elbow, wrist };
    };
    const armL = solvePressArm(torso.shoulders.left, -1);
    const armR = solvePressArm(torso.shoulders.right, 1);
    const elbows = { left: armL.elbow, right: armR.elbow };
    const wrists = { left: armL.wrist, right: armR.wrist };
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows,
        wrists,
        hips: torso.hips,
        ...legs,
        palmDir: norm(v3(-0.92, 0, -0.38)),
        apparatus: {
          dumbbells: { left: wrists.left, right: wrists.right, axis: 'z' },
        },
        cameraTarget: v3(0.02, 1.20, 0),
        cameraDist: 3.0,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.9 Prone Incline Bench Dumbbell Y-Raise (Chest-supported on incline pad, thumbs-up external rotation!)
  if (arch === 'ex_alzate_y_inclinata_man') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.18, 0.62, 0);
    const torso = buildUprightTorso(pelvis, 56, -18);
    const legs = solveProneInclineLegs(torso.hips);

    // Arms sweep forward-upward along a 35° Y diagonal from hanging down (-78°) to inline with inclined torso (+38°)
    const elevRad = (lerp(-78, 38, d) * Math.PI) / 180;
    const yOutZ = lerp(0.22, 0.42, d);
    const reachPlanar = Math.sqrt(Math.max(0.05, 0.548 * 0.548 - (yOutZ - SEG.shoulderHalfW) ** 2));
    const wristsT: BilateralPair = {
      left: v3(
        torso.shoulders.left.x + Math.cos(elevRad) * reachPlanar,
        torso.shoulders.left.y + Math.sin(elevRad) * reachPlanar,
        -yOutZ
      ),
      right: v3(
        torso.shoulders.right.x + Math.cos(elevRad) * reachPlanar,
        torso.shoulders.right.y + Math.sin(elevRad) * reachPlanar,
        yOutZ
      ),
    };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.15, -0.45, -0.88), v3(0.15, -0.45, 0.88));
    const shAng = jointAngleDeg(torso.hips.right, torso.shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        // Thumbs pointing straight up (neutral / external rotation for safe lower-trap Y-raise!)
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'chest_pad', seatPos: v3(0.04, 0.42, 0), backAngleDeg: 34, seatLength: 0.30 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.12, 0.88, 0),
        cameraDist: 2.75,
      },
      'shoulder',
      shAng
    );
  }

  // 23.10 Cross-Body Alternating Dumbbell Hammer Curl
  if (arch === 'ex_curl_martello_incrociato_man') {
    const isSecondHalf = wrapped >= 0.5;
    const subPhase = isSecondHalf ? (wrapped - 0.5) * 2 : wrapped * 2;
    const cVal = cycleDepth(subPhase);
    const cR = isSecondHalf ? 0 : cVal;
    const cL = isSecondHalf ? cVal : 0;
    stretchFactor = 1 - Math.max(cR, cL);
    stretchAtHalf = false;

    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.17), v3(1, 0.15, 0), 0);

    // Right arm curls across chest toward left pec; Left arm curls across chest toward right pec
    const rWrist = v3(
      lerp(torso.shoulders.right.x + 0.05, torso.shoulders.right.x + 0.24, cR),
      lerp(torso.shoulders.right.y - 0.54, torso.shoulders.right.y - 0.12, cR),
      lerp(0.24, -0.02, cR)
    );
    const lWrist = v3(
      lerp(torso.shoulders.left.x + 0.05, torso.shoulders.left.x + 0.24, cL),
      lerp(torso.shoulders.left.y - 0.54, torso.shoulders.left.y - 0.12, cL),
      lerp(-0.24, 0.02, cL)
    );
    const arms = solveSymmetricArms(torso.shoulders, { left: lWrist, right: rWrist }, v3(-0.35, -0.75, -0.55), v3(-0.35, -0.75, 0.55));
    const elbowAng = Math.min(
      jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right),
      jointAngleDeg(torso.shoulders.left, arms.elbows.left, arms.wrists.left)
    );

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
        palmDir: v3(0, 0, -1),
        apparatus: {
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.04, 1.05, 0),
        cameraDist: 2.65,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.11 Standing Single-Arm Low Cable Curl (Low pulley ahead on +Z side, clean cable outside leg!)
  if (arch === 'ex_curl_cavo_basso_singolo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.08, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 4);
    const legL = solveIK3D(torso.hips.left, v3(0.10, 0.06, -0.17), SEG.thigh, SEG.shin, v3(1, 0.15, -0.08));
    const legR = solveIK3D(torso.hips.right, v3(-0.14, 0.06, 0.16), SEG.thigh, SEG.shin, v3(1, 0.15, 0.08));
    const ankles = { left: legL.end, right: legR.end };
    const feet = makeFeet(ankles, 0, 0);

    // Working right elbow anchored beside ribs; forearm sweeps from low extended toward shoulder
    const elbowR = v3(torso.shoulders.right.x + 0.03, torso.shoulders.right.y - SEG.upperArm + 0.01, 0.24);
    const foreRad = (lerp(-64, 54, d) * Math.PI) / 180;
    const wristR = v3(elbowR.x + Math.cos(foreRad) * SEG.forearm, elbowR.y + Math.sin(foreRad) * SEG.forearm, 0.25);
    const leftRest = v3(torso.hips.left.x + 0.02, torso.hips.left.y - 0.04, -0.25);
    const armL = solveIK3D(torso.shoulders.left, leftRest, SEG.upperArm, SEG.forearm, v3(-0.25, -0.5, -0.82));
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbowR, wristR);

    // Low pulley ahead on +Z = +0.28 so cable runs cleanly outside right leg & lengthens as wrist curls up!
    const towerX = 0.86;
    const towerZ = 0.28;
    const pulleyY = 0.30;

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: elbowR },
        wrists: { left: armL.end, right: wristR },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels: feet.heels,
        footToes: feet.toes,
        palmDir: v3(1, 0, 0),
        palmDirOverride: { left: v3(0, 0, -1) },
        apparatus: {
          machine: {
            kind: 'cable_towers',
            stackTravelM: 0.32,
            towers: [
              {
                x: towerX,
                z: towerZ,
                pulleyY,
                target: wristR,
                attachment: { kind: 'd_handle', left: wristR, right: wristR },
              },
            ],
          },
        },
        cameraTarget: v3(0.20, 0.96, 0.06),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.12 High-Cable Double-Biceps Curl / Hercules Curl (Centered between dual high cable towers)
  if (arch === 'ex_curl_hercules_cavi') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.17), v3(1, 0.15, 0), 0);

    // Upper arms abducted horizontally out to ±Z at shoulder height; forearms curl inward toward temples!
    const elbowL = v3(torso.shoulders.left.x + 0.04, torso.shoulders.left.y + 0.02, torso.shoulders.left.z - SEG.upperArm + 0.01);
    const elbowR = v3(torso.shoulders.right.x + 0.04, torso.shoulders.right.y + 0.02, torso.shoulders.right.z + SEG.upperArm - 0.01);
    const curlRad = (lerp(18, 126, d) * Math.PI) / 180; // 18° out toward tower -> 126° curled above/in toward head!
    const wristL = v3(
      elbowL.x + 0.02,
      elbowL.y + Math.sin(curlRad) * SEG.forearm,
      elbowL.z - Math.cos(curlRad) * SEG.forearm
    );
    const wristR = v3(
      elbowR.x + 0.02,
      elbowR.y + Math.sin(curlRad) * SEG.forearm,
      elbowR.z + Math.cos(curlRad) * SEG.forearm
    );
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbowR, wristR);

    const towerZ = 1.04;
    const pulleyY = 1.66;

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: elbowL, right: elbowR },
        wrists: { left: wristL, right: wristR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            stackTravelM: 0.36,
            towers: [
              {
                x: 0.06,
                z: -towerZ,
                pulleyY,
                target: wristL,
                attachment: { kind: 'd_handle', left: wristL, right: wristL },
              },
              {
                x: 0.06,
                z: towerZ,
                pulleyY,
                target: wristR,
                attachment: { kind: 'd_handle', left: wristR, right: wristR },
              },
            ],
          },
        },
        cameraTarget: v3(0, 1.12, 0),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.13 Reverse-Grip Cable Triceps Pushdown (Supinated palms up palmDir +X, high pulley cleanly in front)
  if (arch === 'ex_pushdown_presa_inversa_cavo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.08, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 11);
    const legs = solveSymmetricLegs(torso.hips, pair(-0.04, 0.06, 0.16), v3(1, 0.15, 0), 0);

    const elbowL = v3(torso.shoulders.left.x + 0.03, torso.shoulders.left.y - SEG.upperArm + 0.01, -0.21);
    const elbowR = v3(torso.shoulders.right.x + 0.03, torso.shoulders.right.y - SEG.upperArm + 0.01, 0.21);
    const foreRad = (lerp(24, -76, d) * Math.PI) / 180;
    const wristL = v3(elbowL.x + Math.cos(foreRad) * SEG.forearm, elbowL.y + Math.sin(foreRad) * SEG.forearm, -0.19);
    const wristR = v3(elbowR.x + Math.cos(foreRad) * SEG.forearm, elbowR.y + Math.sin(foreRad) * SEG.forearm, 0.19);
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbowR, wristR);

    const barMid = v3((wristL.x + wristR.x) * 0.5, (wristL.y + wristR.y) * 0.5, 0);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: elbowL, right: elbowR },
        wrists: { left: wristL, right: wristR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(1, 0, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            stackTravelM: 0.38,
            towers: [
              {
                x: 0.42,
                z: 0,
                pulleyY: 2.02,
                target: barMid,
                attachment: { kind: 'bar', left: wristL, right: wristR, apex: barMid },
              },
            ],
          },
        },
        cameraTarget: v3(0.10, 1.05, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.14 Smith Machine JM Press (Supine flat bench, feet pointing -X, palmDir -X, vertical Smith bar to clavicles)
  if (arch === 'ex_jm_press_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    // Bar sits higher toward upper chest/clavicles with close grip (z=±0.21) & elbows pointing forward (-X)
    const barX = shoulders.left.x - 0.02;
    const barY = lerp(shoulders.left.y + 0.53, shoulders.left.y + 0.22, d);
    const wristsT = pair(barX, barY, 0.22);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.92, 0.25, -0.32), v3(-0.92, 0.25, 0.32));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.018,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.20,
            plateThickness: 0.046,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.02, 0.78, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 23.15 Wide-Stance Dumbbell Sumo Squat (Wide feet z=±0.34, vertical dumbbell centered between thighs)
  if (arch === 'ex_sumo_squat_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(lerp(0, -0.14, d), lerp(0.82, 0.45, d), 0);
    const torso = buildUprightTorso(pelvis, lerp(4, 18, d));
    const legL = solveIK3D(torso.hips.left, v3(0.02, 0.06, -0.34), SEG.thigh, SEG.shin, v3(0.68, 0.22, -0.70));
    const legR = solveIK3D(torso.hips.right, v3(0.02, 0.06, 0.34), SEG.thigh, SEG.shin, v3(0.68, 0.22, 0.70));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.03, 0.01, ankles.left.z + 0.02),
      right: v3(ankles.right.x - 0.03, 0.01, ankles.right.z - 0.02),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.11, 0.01, ankles.left.z - 0.08),
      right: v3(ankles.right.x + 0.11, 0.01, ankles.right.z + 0.08),
    };

    // Both hands hold the top plate of one heavy vertical dumbbell centered between the legs
    const dbPos = v3(torso.shoulders.left.x + 0.08, Math.max(0.24, torso.shoulders.left.y - 0.54), 0);
    const wristsT = { left: v3(dbPos.x, dbPos.y, -0.05), right: v3(dbPos.x, dbPos.y, 0.05) };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.15, -0.45, -0.88), v3(-0.15, -0.45, 0.88));
    const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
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
          dumbbells: { left: v3(99, 99, 99), right: dbPos, axis: 'y' },
        },
        cameraTarget: v3(0.0, 0.78, 0),
        cameraDist: 2.85,
      },
      'knee',
      kneeAng
    );
  }

  // 23.16 Smith Machine Hip Thrust (Low-to-high glute bridge on stationary hip_thrust bench, fixed vertical Smith rail!)
  if (arch === 'ex_hip_thrust_smith') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const benchTopY = 0.44;
    // Scapulae pivot cleanly on the front edge of the stationary bench (exact proven geometry matching ex_hip_thrust_bil!)
    const scapPivot = v3(0.28, benchTopY + 0.08, 0);
    const pelvisY = lerp(0.18, benchTopY + 0.06, d); // Hips start LOW near floor (0.18) and drive UP to horizontal bridge (0.50)!
    const pelvisX = scapPivot.x - Math.sqrt(Math.max(0.05, SEG.torso * SEG.torso - (scapPivot.y - pelvisY) ** 2));
    const pelvis = v3(pelvisX, pelvisY, 0);
    const neckBase = v3(scapPivot.x + 0.06, scapPivot.y + lerp(0.06, 0.01, d), 0);
    const head = v3(neckBase.x + 0.16, neckBase.y + lerp(0.14, 0.06, d), 0);
    const shoulders = pair(scapPivot.x - 0.02, scapPivot.y, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, pelvis.y - 0.01, SEG.hipHalfW);

    // Feet firmly planted so shins reach true 90° vertical at top hip lockout
    const fixedFootX = scapPivot.x - SEG.torso - 0.40;
    const anklesBase = pair(fixedFootX, 0.06, 0.17);
    const legL = solveIK3D(hips.left, anklesBase.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.22));
    const legR = solveIK3D(hips.right, anklesBase.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.22));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    // Smith machine bar travels strictly vertically along fixed rail barX over the hip crease
    const barX = -0.18;
    const barY = Math.max(0.26, pelvis.y + 0.165);
    const wristsT = pair(barX, barY, 0.30);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.3, -0.2, -0.9), v3(0.3, -0.2, 0.9));
    const hipAng = jointAngleDeg(neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(0.015, 0.0, d),
        thoracicCurveOffsetM: 0.0,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'hip_thrust', seatPos: v3(0.56, benchTopY, 0), backAngleDeg: 0, seatLength: 0.56 },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.94,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(-0.08, 0.52, 0),
        cameraDist: 2.95,
      },
      'hip',
      hipAng
    );
  }

  // 23.17 Nordic Hamstring Curl (Mounted on realistic Nordic Bench: cushioned knee pad + rear heel plate + twin Achilles hold-down rollers!)
  if (arch === 'ex_nordic_hamstring_curl') {
    stretchFactor = d;
    stretchAtHalf = true;
    const kneeX = 0.08;
    const kneeY = 0.115; // Rests flush on top of padded kneeling cushion (y=0.095)
    const knees = pair(kneeX, kneeY, 0.14);
    const ankles = pair(kneeX - SEG.shin, 0.105, 0.14); // Locked cleanly underneath twin foam Achilles rollers!
    const footHeels = pair(ankles.right.x - 0.02, 0.15, 0.14);
    const footToes = pair(ankles.right.x - 0.04, 0.03, 0.14);

    // Rigid straight thigh-pelvis-torso pivots forward around anchored knees from 86° vertical to 38° deep eccentric!
    const bodyDeg = lerp(86, 38, d);
    const bodyRad = (bodyDeg * Math.PI) / 180;
    const upDir = v3(Math.cos(bodyRad), Math.sin(bodyRad), 0);
    const hipPlanar = Math.sqrt(SEG.thigh * SEG.thigh - (0.14 - SEG.hipHalfW) ** 2);
    const hips = pair(kneeX + upDir.x * hipPlanar, kneeY + upDir.y * hipPlanar, SEG.hipHalfW);
    const pelvis = v3(hips.right.x, hips.right.y + 0.02, 0);
    const neckBase = add(pelvis, scale(upDir, SEG.torso));
    const head = add(neckBase, scale(upDir, SEG.head));
    const shBase = sub(neckBase, scale(upDir, 0.05));
    const shoulders = pair(shBase.x, shBase.y, SEG.shoulderHalfW);

    // Hands held ready in front of chest / reaching gently forward for controlled eccentric braking
    const antDir = v3(Math.sin(bodyRad), -Math.cos(bodyRad), 0);
    const handBase = add(add(shBase, scale(antDir, lerp(0.18, 0.34, d))), scale(upDir, -0.14));
    const wristsT = pair(handBase.x, Math.max(0.18, handBase.y), 0.19);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, -0.55, -0.75), v3(-0.35, -0.55, 0.75));
    const kneeAng = jointAngleDeg(hips.right, knees.right, ankles.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.004,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          machine: {
            kind: 'nordic_bench',
            kneePos: v3(kneeX, kneeY, 0),
            anklePos: v3(ankles.right.x, ankles.right.y, 0),
          },
        },
        cameraTarget: v3(0.16, 0.56, 0),
        cameraDist: 2.65,
      },
      'knee',
      kneeAng
    );
  }

  // 23.18 Single-Arm Dumbbell Suitcase Deadlift (Asymmetric right-side load, dead-level anti-lateral-flexion torso!)
  if (arch === 'ex_stacco_valigia_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const leanDeg = lerp(3, 46, d);
    const pelvis = v3(lerp(0, -0.22, d), lerp(0.84, 0.67, d), 0);
    const torso = buildUprightTorso(pelvis, leanDeg, lerp(0, -10, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.0, 0.06, 0.16), v3(1, 0.18, 0), 0);

    // Right arm hangs straight vertically beside right thigh holding heavy dumbbell; left arm poised cleanly out to -Z
    const rWrist = v3(torso.shoulders.right.x + 0.02, Math.max(0.22, torso.shoulders.right.y - 0.55), 0.28);
    const lWrist = v3(torso.shoulders.left.x + 0.06, torso.shoulders.left.y - 0.36, -0.44);
    const arms = solveSymmetricArms(torso.shoulders, { left: lWrist, right: rWrist }, v3(-0.2, -0.4, -0.88), v3(-0.2, -0.4, 0.88));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          dumbbells: { left: v3(99, 99, 99), right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.02, 0.82, 0.04),
        cameraDist: 2.75,
      },
      'hip',
      hipAng
    );
  }

  // 23.19 Floor V-Up / Abdominal Jackknife (Simultaneous spinal C-flexion + straight-leg raise into crisp V!)
  if (arch === 'ex_v_up_corpo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.08, 0.125, 0);
    // Torso rises from flat supine (2°) up to 54° V-fold with shortened spinal chord & real anterior C-curl!
    const torsoDeg = lerp(3, 56, d);
    const torsoRad = (torsoDeg * Math.PI) / 180;
    const chord = lerp(SEG.torso, SEG.torso * 0.86, d);
    const neckBase = v3(pelvis.x + Math.cos(torsoRad) * chord, pelvis.y + Math.sin(torsoRad) * chord, 0);
    const head = v3(
      neckBase.x + Math.cos(torsoRad + lerp(0.05, 0.42, d)) * SEG.head,
      neckBase.y + Math.sin(torsoRad + lerp(0.05, 0.42, d)) * SEG.head,
      0
    );
    const shCenter = v3(
      lerp(pelvis.x, neckBase.x, 0.88) - Math.sin(torsoRad) * lerp(0, 0.06, d),
      lerp(pelvis.y, neckBase.y, 0.88) + Math.cos(torsoRad) * lerp(0, 0.06, d),
      0
    );
    const shoulders = pair(shCenter.x, shCenter.y, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, pelvis.y, SEG.hipHalfW);

    // Nearly straight legs lift from hollow-body hover (170°) up to crisp V peak (120°);
    // foot vector stays aligned with exact perpendicular anterior shin normal so calves NEVER flip 180°!
    const legDeg = lerp(170, 120, d);
    const legRad = (legDeg * Math.PI) / 180;
    const knees = pair(hips.right.x + Math.cos(legRad) * SEG.thigh, hips.right.y + Math.sin(legRad) * SEG.thigh, 0.11);
    const shinRad = ((legDeg + 6) * Math.PI) / 180;
    const shinDir = v3(Math.cos(shinRad), Math.sin(shinRad), 0);
    const shinAnt = v3(Math.sin(shinRad), -Math.cos(shinRad), 0);
    const ankles = pair(knees.right.x + shinDir.x * SEG.shin, knees.right.y + shinDir.y * SEG.shin, 0.11);
    const footHeels = pair(ankles.right.x - shinAnt.x * 0.03, ankles.right.y - shinAnt.y * 0.03, 0.11);
    const footToes = pair(
      ankles.right.x + shinDir.x * 0.04 + shinAnt.x * 0.11,
      ankles.right.y + shinDir.y * 0.04 + shinAnt.y * 0.11,
      0.11
    );

    // Arms sweep smoothly from overhead hollow (+14°) forward to reach ankles/shins (+155°)!
    const armDeg = lerp(12, 148, d);
    const armRad = (armDeg * Math.PI) / 180;
    const wristsT = pair(shoulders.right.x + Math.cos(armRad) * 0.54, shoulders.right.y + Math.sin(armRad) * 0.54, 0.18);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0, -0.25, -0.95), v3(0, -0.25, 0.95));
    const spineAng = Math.round(lerp(174, 96, d));

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(0.01, 0.11, d),
        thoracicCurveOffsetM: lerp(0.005, 0.13, d),
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {},
        cameraTarget: v3(-0.04, 0.42, 0),
        cameraDist: 2.65,
      },
      'spine',
      spineAng
    );
  }

  // 23.20 Controlled Alternating Mountain Climber (High Plank with alternating knee-to-chest drive!)
  if (arch === 'ex_mountain_climber_corpo') {
    const isSecondHalf = wrapped >= 0.5;
    const subPhase = isSecondHalf ? (wrapped - 0.5) * 2 : wrapped * 2;
    const drv = cycleDepth(subPhase);
    const drvR = isSecondHalf ? 0 : drv;
    const drvL = isSecondHalf ? drv : 0;
    stretchFactor = 1 - Math.max(drvR, drvL);
    stretchAtHalf = false;

    // Crisp rigid high plank facing +X, hands planted directly beneath shoulders
    const pelvis = v3(-0.08, 0.54, 0);
    const torsoRad = (4 * Math.PI) / 180;
    const tDir = v3(Math.cos(torsoRad), Math.sin(torsoRad), 0);
    const neckBase = add(pelvis, scale(tDir, SEG.torso));
    const head = add(neckBase, scale(tDir, SEG.head));
    const shCenter = sub(neckBase, scale(tDir, 0.05));
    const shoulders = pair(shCenter.x, shCenter.y - 0.02, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.02, pelvis.y - 0.02, SEG.hipHalfW);

    const wristsT = pair(shoulders.right.x + 0.01, 0.03, 0.21);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.75, 0.25, -0.55), v3(-0.75, 0.25, 0.55));

    // Pure FK thigh + smooth monotonic shin tuck keeps exact SEG lengths and continuous anterior vectors (zero glute/calf flips!)
    const solveClimberLeg = (hip: Vec3, sideZ: number, v: number) => {
      const thRad = (lerp(-146, -48, v) * Math.PI) / 180;
      const knee = v3(hip.x + Math.cos(thRad) * SEG.thigh, hip.y + Math.sin(thRad) * SEG.thigh, sideZ);
      const shDeg = lerp(-146, -182, Math.pow(v, 0.78));
      const shRad = (shDeg * Math.PI) / 180;
      const shDir = v3(Math.cos(shRad), Math.sin(shRad), 0);
      const shAnt = v3(-shDir.y, shDir.x, 0);
      const ankle = v3(knee.x + shDir.x * SEG.shin, knee.y + shDir.y * SEG.shin, sideZ);
      const heel = v3(ankle.x - shAnt.x * 0.03, Math.max(0.02, ankle.y - shAnt.y * 0.03), sideZ);
      const toe = v3(ankle.x + shAnt.x * 0.11, Math.max(0.01, ankle.y + shAnt.y * 0.11), sideZ);
      return { knee, ankle, heel, toe };
    };
    const lLeg = solveClimberLeg(hips.left, -0.13, drvL);
    const rLeg = solveClimberLeg(hips.right, 0.13, drvR);
    const hipAng = Math.min(
      jointAngleDeg(neckBase, hips.right, rLeg.knee),
      jointAngleDeg(neckBase, hips.left, lLeg.knee)
    );

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(0.0, 0.02, Math.max(drvR, drvL)),
        thoracicCurveOffsetM: 0.01,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: lLeg.knee, right: rLeg.knee },
        ankles: { left: lLeg.ankle, right: rLeg.ankle },
        footHeels: { left: lLeg.heel, right: rLeg.heel },
        footToes: { left: lLeg.toe, right: rLeg.toe },
        palmDir: v3(0, -1, 0),
        handDir: { left: v3(1, 0, 0), right: v3(1, 0, 0) },
        apparatus: {},
        cameraTarget: v3(-0.08, 0.36, 0),
        cameraDist: 2.55,
      },
      'hip',
      hipAng
    );
  }

  // =========================================================================
  // 24. BATCH 3: 20 ADDITIONAL EXERCISES & VARIANTS (163 -> 183)
  // Strictly compliant with BIOMECHANICS_LESSONS_LEARNED.md Rules 1-20
  // =========================================================================

  // 24.1 Diamond Push-Up (Close-grip triceps push-up, rigid plank, head cleanly > 22cm above floor!)
  if (arch === 'ex_pushup_diamante_corpo') {
    stretchFactor = d;
    stretchAtHalf = true;
    const toeX = -0.76;
    const ankles = pair(toeX + 0.05, 0.11, 0.11);
    const footToes = pair(toeX, 0.015, 0.11);
    const footHeels = pair(toeX + 0.02, 0.155, 0.11);

    const bodyPitchRad = (lerp(20, 6.5, d) * Math.PI) / 180;
    const dirBody = v3(Math.cos(bodyPitchRad), Math.sin(bodyPitchRad), 0);
    const knees = pair(ankles.right.x + dirBody.x * SEG.shin, ankles.right.y + dirBody.y * SEG.shin, 0.11);
    const hips = pair(knees.right.x + dirBody.x * SEG.thigh, knees.right.y + dirBody.y * SEG.thigh, SEG.hipHalfW);
    const pelvis = v3(hips.right.x, hips.right.y + 0.01, 0);
    const neckBase = add(pelvis, scale(dirBody, SEG.torso));
    const headRaw = add(neckBase, scale(dirBody, SEG.head));
    const head = v3(headRaw.x, headRaw.y + 0.02, 0);
    const shCenter = sub(neckBase, scale(dirBody, 0.05));
    const shoulders = pair(shCenter.x, shCenter.y - 0.02, SEG.shoulderHalfW);

    // Close diamond hands placed directly under mid-sternum (z = ±0.085), elbows tucked close to ribs!
    const wristsT = pair(0.38, 0.03, 0.085);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.80, 0.42, -0.42), v3(-0.80, 0.42, 0.42));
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
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        handDir: { left: norm(v3(0.85, 0, 0.52)), right: norm(v3(0.85, 0, -0.52)) },
        apparatus: {},
        cameraTarget: v3(-0.08, 0.34, 0),
        cameraDist: 2.55,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.2 30° Incline Neutral-Grip Dumbbell Press (Flush seated contact, palms facing inward, elbows tucked!)
  if (arch === 'ex_spinte_inclinata_presa_neutra_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const seatY = 0.42;
    const pelvis = v3(-0.02, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 30);
    const legs = solveSymmetricLegs(torso.hips, pair(0.36, 0.06, 0.22), v3(1, 0.12, 0), 0);

    const wX = lerp(torso.shoulders.left.x + 0.14, torso.shoulders.left.x + 0.24, d);
    const wY = lerp(torso.shoulders.left.y + 0.50, torso.shoulders.left.y + 0.06, d);
    const wZ = lerp(0.18, 0.26, d);
    const wristsT = pair(wX, wY, wZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.25, -0.84, -0.48), v3(0.25, -0.84, 0.48));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'incline', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 30, seatLength: 0.44 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.02, 0.88, 0),
        cameraDist: 2.75,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.3 Single-Arm Mid-Cable Chest Fly (Pulley behind & lateral, right arm sweeps cleanly across midline!)
  if (arch === 'ex_croci_cavo_unilaterale_petto') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.06, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 8);
    // Athletic staggered stance: left leg forward, right leg back
    const legL = solveIK3D(torso.hips.left, v3(0.22, 0.06, -0.17), SEG.thigh, SEG.shin, v3(1, 0.15, -0.1));
    const legR = solveIK3D(torso.hips.right, v3(-0.14, 0.06, 0.18), SEG.thigh, SEG.shin, v3(1, 0.15, 0.1));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    // Working right arm sweeps in crisp horizontal adduction arc across sternum; left hand braced on hip!
    const sweepRad = (lerp(18, 118, d) * Math.PI) / 180; // 18° open lateral -> 118° past midline!
    const reach = 0.51;
    const wrR = v3(
      torso.shoulders.right.x + Math.sin(sweepRad) * reach,
      torso.shoulders.right.y - 0.06,
      torso.shoulders.right.z + Math.cos(sweepRad) * reach
    );
    const wrL = v3(pelvis.x + 0.04, pelvis.y + 0.06, -0.22);
    const armR = solveIK3D(torso.shoulders.right, wrR, SEG.upperArm, SEG.forearm, v3(-0.2, -0.45, 0.86));
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.25, -0.35, -0.90));
    const shAng = Math.round(lerp(100, 18, d));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: armR.mid },
        wrists: { left: armL.end, right: armR.end },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: -0.36,
                z: 0.62,
                pulleyY: 1.24,
                target: armR.end,
                attachment: { kind: 'd_handle', left: armR.end, right: armR.end },
              },
            ],
            stackTravelM: 0.34,
          },
        },
        cameraTarget: v3(0.08, 1.06, 0.12),
        cameraDist: 2.95,
      },
      'shoulder',
      shAng
    );
  }

  // 24.4 Single-Arm Landmine Meadows Row (Perpendicular landmine pivot to left, staggered stance with left forearm braced on front thigh, bare right overhand grip directly on thick outer Olympic sleeve!)
  if (arch === 'ex_meadows_row_bil') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.22, 0.74, -0.02);
    const torso = buildUprightTorso(pelvis, 56, -10);
    const legL = solveIK3D(torso.hips.left, v3(0.10, 0.06, -0.22), SEG.thigh, SEG.shin, v3(1, 0.20, -0.14));
    const legR = solveIK3D(torso.hips.right, v3(-0.34, 0.06, 0.20), SEG.thigh, SEG.shin, v3(1, 0.20, 0.14));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    // Left forearm/hand braced firmly across top of front left thigh for spine support!
    const wrL = v3(legL.mid.x - 0.04, legL.mid.y + 0.06, legL.mid.z + 0.06);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.35, 0.20, -0.90));

    // Perpendicular landmine pivot anchored on the floor far to the left (-Z) and clearly ahead of left shin:
    // right bare hand directly grips the thick 50mm outer Olympic sleeve along a true constant-length landmine arc!
    const pivotPos = v3(0.42, 0.07, -1.24);
    const barLen = 1.66;
    const rawTarget = v3(lerp(0.36, 0.06, d), lerp(0.42, 0.80, d), lerp(0.38, 0.36, d));
    const dir = norm(sub(rawTarget, pivotPos));
    const wrR = add(pivotPos, scale(dir, barLen));
    const armR = solveIK3D(torso.shoulders.right, wrR, SEG.upperArm, SEG.forearm, v3(-0.55, 0.42, 0.72));
    const elbowAng = jointAngleDeg(torso.shoulders.right, armR.mid, armR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: armR.mid },
        wrists: { left: armL.end, right: armR.end },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          machine: {
            kind: 'meadows_landmine',
            pivotPos,
            gripPos: armR.end,
          },
        },
        cameraTarget: v3(0.02, 0.68, -0.10),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.5 Underhand-Grip Seated Cable Row (Supinated shoulder-width straight bar, elbows tucked tight to lower lats!)
  if (arch === 'ex_pulley_presa_inversa_cavo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.42;
    const pelvis = v3(-0.22, seatY + 0.09, 0);
    const torso = buildUprightTorso(pelvis, lerp(11, -3, d));
    const rowAnkles = pair(0.56, 0.36, 0.16);
    const legs = solveSymmetricLegs(torso.hips, rowAnkles, v3(-0.12, 1, 0), 0);
    const rowHeels = pair(rowAnkles.right.x + 0.02, rowAnkles.right.y - 0.05, 0.16);
    const rowToes = pair(rowAnkles.right.x + 0.06, rowAnkles.right.y + 0.11, 0.16);
    const rowSoleMid = v3(rowAnkles.right.x + 0.05, rowAnkles.right.y + 0.02, 0);

    const wX = lerp(torso.shoulders.left.x + 0.50, pelvis.x + 0.24, d);
    const wY = lerp(0.84, 0.68, d);
    const wristsT = pair(wX, wY, 0.24);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.65, -0.52, -0.55), v3(-0.65, -0.52, 0.55));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
        footHeels: rowHeels,
        footToes: rowToes,
        palmDir: v3(1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.48 },
          machine: {
            kind: 'seated_row',
            towerX: 1.06,
            seatPos: v3(pelvis.x, seatY, 0),
            footPos: rowSoleMid,
            pulleyPos: v3(1.02, 0.64, 0),
            leftHand: arms.wrists.left,
            rightHand: arms.wrists.right,
            handleStyle: 'wide_bar',
          },
        },
        cameraTarget: v3(0.22, 0.86, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.6 Smith Machine Barbell Shrugs (Vertical guided scapular elevation, straight arms, crisp upper-trap squeeze!)
  if (arch === 'ex_scrollate_smith') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 4);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    // Pure scapular elevation (+6.5cm upward along vertical Smith rails) with straight arms!
    const shrugLift = lerp(0, 0.065, d);
    const shoulders = {
      left: v3(torso.shoulders.left.x, torso.shoulders.left.y + shrugLift, torso.shoulders.left.z),
      right: v3(torso.shoulders.right.x, torso.shoulders.right.y + shrugLift, torso.shoulders.right.z),
    };
    const barX = shoulders.right.x + 0.135;
    const barY = shoulders.right.y - 0.545;
    const wristsT = pair(barX, barY, 0.27);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, 0, -0.94), v3(-0.35, 0, 0.94));
    const shAng = Math.round(lerp(5, 28, d));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.04, 1.04, 0),
        cameraDist: 2.95,
      },
      'shoulder',
      shAng
    );
  }

  // 24.7 High-Cable Crossed Rear Delt Pull-Apart (Dual front pulleys, crossed cables sweeping cleanly wide at shoulder height!)
  if (arch === 'ex_pull_apart_cavi_alti') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.19), v3(1, 0.15, 0), 0);

    // Arms sweep smoothly from crossed front stretch (14° inward) to full 84° horizontal rear-delt abduction!
    const sweepRad = (lerp(-14, 84, d) * Math.PI) / 180;
    const reach = 0.535;
    const wrL = v3(
      torso.shoulders.left.x + Math.cos(sweepRad) * reach,
      torso.shoulders.left.y + 0.02,
      torso.shoulders.left.z - Math.sin(sweepRad) * reach
    );
    const wrR = v3(
      torso.shoulders.right.x + Math.cos(sweepRad) * reach,
      torso.shoulders.right.y + 0.02,
      torso.shoulders.right.z + Math.sin(sweepRad) * reach
    );
    const arms = solveSymmetricArms(torso.shoulders, { left: wrL, right: wrR }, v3(-0.35, -0.15, -0.92), v3(-0.35, -0.15, 0.92));
    const shAng = Math.round(lerp(14, 96, d));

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
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 0.96,
                z: 0.56,
                pulleyY: 1.48,
                target: arms.wrists.left,
                attachment: { kind: 'd_handle', left: arms.wrists.left, right: arms.wrists.left },
              },
              {
                x: 0.96,
                z: -0.56,
                pulleyY: 1.48,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
            ],
          },
        },
        cameraTarget: v3(0.26, 1.18, 0),
        cameraDist: 3.15,
      },
      'shoulder',
      shAng
    );
  }

  // 24.8 Standing Dumbbell Arnold Press (Supinated front rack smoothly rotates into vertical-forearm overhead press!)
  if (arch === 'ex_arnold_press_in_piedi_man') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    // Pure FK vertical-forearm solver: elbows open smoothly from front rack (82° yaw) to scapular plane (10° yaw) while lifting overhead!
    const elevRad = (lerp(-40, 72, d) * Math.PI) / 180;
    const yawRad = (lerp(82, 10, Math.min(1, d * 1.25)) * Math.PI) / 180;
    const horiz = Math.cos(elevRad) * SEG.upperArm;
    const solveArnoldArm = (sh: Vec3, side: -1 | 1) => {
      const elbow = v3(
        sh.x + Math.sin(yawRad) * horiz,
        sh.y + Math.sin(elevRad) * SEG.upperArm,
        sh.z + side * Math.cos(yawRad) * horiz
      );
      const tiltX = lerp(0, -0.015, d * d);
      const tiltZ = -side * lerp(0.02, 0.03, d * d);
      const tiltY = Math.sqrt(SEG.forearm * SEG.forearm - tiltX * tiltX - tiltZ * tiltZ);
      const wrist = v3(elbow.x + tiltX, elbow.y + tiltY, elbow.z + tiltZ);
      return { elbow, wrist };
    };
    const armL = solveArnoldArm(torso.shoulders.left, -1);
    const armR = solveArnoldArm(torso.shoulders.right, 1);
    const elbows = { left: armL.elbow, right: armR.elbow };
    const wrists = { left: armL.wrist, right: armR.wrist };
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right);
    const rotRad = lerp(0, Math.PI, Math.min(1, d * 1.15));
    const arnoldPalm = norm(v3(Math.cos(rotRad), 0, -Math.sin(rotRad) * 0.92));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows,
        wrists,
        hips: torso.hips,
        ...legs,
        palmDir: arnoldPalm,
        apparatus: {
          dumbbells: { left: wrists.left, right: wrists.right, axis: 'z' },
        },
        cameraTarget: v3(0.04, 1.20, 0),
        cameraDist: 3.0,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.9 Single-Arm Standing Dumbbell Overhead Press (Vertical forearm FK on right arm, free left arm counterbalance!)
  if (arch === 'ex_lento_manubrio_unilaterale_in_piedi') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.20), v3(1, 0.15, 0), 0);

    const elevRad = (lerp(-34, 72, d) * Math.PI) / 180;
    const scapYawRad = (lerp(28, 10, d) * Math.PI) / 180;
    const horiz = Math.cos(elevRad) * SEG.upperArm;
    const shR = torso.shoulders.right;
    const elR = v3(
      shR.x + Math.sin(scapYawRad) * horiz,
      shR.y + Math.sin(elevRad) * SEG.upperArm,
      shR.z + Math.cos(scapYawRad) * horiz
    );
    const tiltX = lerp(0, -0.015, d * d);
    const tiltZ = -lerp(0, 0.032, d * d);
    const tiltY = Math.sqrt(SEG.forearm * SEG.forearm - tiltX * tiltX - tiltZ * tiltZ);
    const wrR = v3(elR.x + tiltX, elR.y + tiltY, elR.z + tiltZ);

    const wrL = v3(torso.shoulders.left.x + 0.04, torso.shoulders.left.y - 0.32, -0.56);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.2, -0.45, -0.87));
    const elbowAng = jointAngleDeg(shR, elR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: elR },
        wrists: { left: armL.end, right: wrR },
        hips: torso.hips,
        ...legs,
        palmDir: norm(v3(-0.92, 0, -0.38)),
        apparatus: {
          dumbbells: { left: v3(99, 99, 99), right: wrR, axis: 'z' },
        },
        cameraTarget: v3(0.02, 1.20, 0.04),
        cameraDist: 3.0,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.10 Standing Barbell Front Raise (Strict upright stance, soft straight arms raising barbell to shoulder/eye height!)
  if (arch === 'ex_alzate_frontali_bilanciere') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const armRad = (lerp(-74, 8, d) * Math.PI) / 180;
    const reach = 0.545;
    const barX = torso.shoulders.left.x + Math.cos(armRad) * reach;
    const barY = torso.shoulders.left.y + Math.sin(armRad) * reach;
    const wristsT = pair(barX, barY, 0.25);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.15, -0.85, -0.50), v3(0.15, -0.85, 0.50));
    const shAng = Math.round(lerp(16, 98, d));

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
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.86,
            plateRadius: 0.14,
            plateThickness: 0.036,
          },
        },
        cameraTarget: v3(0.14, 1.08, 0),
        cameraDist: 2.85,
      },
      'shoulder',
      shAng
    );
  }

  // 24.11 Wide-Grip EZ-Bar Upright Row (Shoulder-safe wide grip z=±0.32, elbows lead cleanly to shoulder height!)
  if (arch === 'ex_tirate_mento_bilanciere_ez') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 4);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const barX = torso.shoulders.left.x + lerp(0.14, 0.18, d);
    const barY = lerp(torso.shoulders.left.y - 0.52, torso.shoulders.left.y - 0.11, d);
    const wristsT = pair(barX, barY, 0.32);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.12, 0.52, -0.85), v3(-0.12, 0.52, 0.85));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.78,
            plateRadius: 0.16,
            plateThickness: 0.04,
            style: 'ez',
          },
        },
        cameraTarget: v3(0.06, 1.08, 0),
        cameraDist: 2.85,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.12 Barbell Zercher Squat (Barbell cradled cleanly tangent inside ~75° flexed elbow crooks along exact XY bisector, zero arm clipping!)
  if (arch === 'ex_squat_zercher_bil') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(lerp(0, -0.22, d), lerp(0.84, 0.44, d), 0);
    const torso = buildUprightTorso(pelvis, lerp(6, 22, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.02, 0.06, 0.22), v3(1, 0.18, 0), 0);

    // Classic Zercher cradle: elbows slightly ahead of ribs, forearms angled forward-up (~75° elbow angle) with hands clasped in front of chest!
    const shR = torso.shoulders.right;
    const elX = shR.x + lerp(0.11, 0.14, d);
    const elY = shR.y - 0.275;
    const elZ = 0.21;
    const elL = v3(elX, elY, -elZ);
    const elR = v3(elX, elY, elZ);
    // Exact SEG.upperArm normalization so humerus length is strictly 0.30m
    const uDirL = norm(sub(elL, torso.shoulders.left));
    const uDirR = norm(sub(elR, shR));
    const fixedElL = add(torso.shoulders.left, scale(uDirL, SEG.upperArm));
    const fixedElR = add(shR, scale(uDirR, SEG.upperArm));
    // Forearms angled forward-and-upward (+42° pitch, clasping inward to z = ±0.06) so elbow crook forms a clean ~76° V-pocket!
    const fDirL = norm(v3(0.68, 0.60, 0.42));
    const fDirR = norm(v3(0.68, 0.60, -0.42));
    const wrL = add(fixedElL, scale(fDirL, SEG.forearm));
    const wrR = add(fixedElR, scale(fDirR, SEG.forearm));

    // Exact tangent circle center inside the XY elbow V-pocket: along bisector of (-uDir, fDir) at (r_arm + r_bar) / sin(halfAngle)
    const uUpXY = norm(v3(-uDirR.x, -uDirR.y, 0));
    const fUpXY = norm(v3(fDirR.x, fDirR.y, 0));
    const bisXY = norm(add(uUpXY, fUpXY));
    const halfAngle = Math.acos(clamp(uUpXY.x * bisXY.x + uUpXY.y * bisXY.y, -1, 1));
    const tangentDist = (0.045 + 0.017) / Math.max(0.45, Math.sin(halfAngle));
    const barCenter = v3(
      fixedElR.x + bisXY.x * tangentDist,
      fixedElR.y + bisXY.y * tangentDist,
      0
    );
    const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: fixedElL, right: fixedElR },
        wrists: { left: wrL, right: wrR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          barbell: {
            center: barCenter,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.06, 0.78, 0),
        cameraDist: 2.85,
      },
      'knee',
      kneeAng
    );
  }

  // 24.13 Feet-Forward Smith Machine Quad Squat (Feet planted +0.24m ahead of vertical Smith rail, barbell flush on upper traps!)
  if (arch === 'ex_hack_squat_inverso_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const barX = -0.06;
    const pelvisY = lerp(0.80, 0.43, d);
    const leanDeg = lerp(8, 15, d);
    const tmpTorso = buildUprightTorso(v3(0, pelvisY, 0), leanDeg);
    const pelvisX = barX - (tmpTorso.neckBase.x - 0.08);
    const pelvis = v3(pelvisX, pelvisY, 0);
    const torso = buildUprightTorso(pelvis, leanDeg);
    const legs = solveSymmetricLegs(torso.hips, pair(0.24, 0.06, 0.20), v3(1, 0.16, 0), 0);

    const barPos = v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX: barPos.x,
            barY: barPos.y,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.06, 0.82, 0),
        cameraDist: 2.95,
      },
      'knee',
      kneeAng
    );
  }

  // 24.14 Smith Machine Good Morning (Vertical Smith rail riding along dorsal normal across upper traps, deep hip hinge!)
  if (arch === 'ex_good_morning_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const barX = -0.05;
    const leanDeg = lerp(6, 58, d);
    const leanRad = (leanDeg * Math.PI) / 180;
    const pelvisY = lerp(0.84, 0.74, d);
    // Posterior/dorsal normal of upper back so bar rides cleanly ON TOP of upper traps at every lean angle
    const dorsalOffX = -Math.cos(leanRad) * 0.115;
    const dorsalOffY = Math.sin(leanRad) * 0.115 - 0.025;
    const tmpTorso = buildUprightTorso(v3(0, pelvisY, 0), leanDeg, lerp(0, -10, d));
    const pelvisX = barX - (tmpTorso.neckBase.x + dorsalOffX);
    const pelvis = v3(pelvisX, pelvisY, 0);
    const torso = buildUprightTorso(pelvis, leanDeg, lerp(0, -10, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.04, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const barPos = v3(torso.neckBase.x + dorsalOffX, torso.neckBase.y + dorsalOffY, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legs.knees.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.014,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX: barPos.x,
            barY: barPos.y,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(-0.08, 0.84, 0),
        cameraDist: 2.95,
      },
      'hip',
      hipAng
    );
  }

  // 24.15 Heavy Dumbbell Sumo Deadlift (Wide turned-out stance, deeper hip hinge than sumo squat, vertical centered DB!)
  if (arch === 'ex_stacco_sumo_manubrio') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(lerp(0, -0.26, d), lerp(0.83, 0.56, d), 0);
    const torso = buildUprightTorso(pelvis, lerp(4, 48, d), lerp(0, -10, d));
    const ankles = pair(0.0, 0.06, 0.34);
    const legL = solveIK3D(torso.hips.left, ankles.left, SEG.thigh, SEG.shin, v3(0.76, 0.14, -0.64));
    const legR = solveIK3D(torso.hips.right, ankles.right, SEG.thigh, SEG.shin, v3(0.76, 0.14, 0.64));
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z + 0.03),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z - 0.03),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.11, 0.01, ankles.left.z - 0.09),
      right: v3(ankles.right.x + 0.11, 0.01, ankles.right.z + 0.09),
    };

    const dbPos = v3(torso.shoulders.left.x + 0.05, Math.max(0.22, torso.shoulders.left.y - 0.545), 0);
    const wristsT = { left: v3(dbPos.x, dbPos.y, -0.05), right: v3(dbPos.x, dbPos.y, 0.05) };
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.18, -0.45, -0.88), v3(-0.18, -0.45, 0.88));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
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
          dumbbells: { left: v3(99, 99, 99), right: dbPos, axis: 'y' },
        },
        cameraTarget: v3(0.0, 0.74, 0),
        cameraDist: 2.85,
      },
      'hip',
      hipAng
    );
  }

  // 24.16 Single-Leg Floor Glute Bridge (Supine on floor, right foot planted, left leg held straight in line with torso!)
  if (arch === 'ex_glute_bridge_monopodalico') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const scapPivot = v3(0.30, 0.125, 0);
    const pelvisY = lerp(0.125, 0.39, d);
    const pelvisX = scapPivot.x - Math.sqrt(Math.max(0.05, SEG.torso * SEG.torso - (pelvisY - scapPivot.y) ** 2));
    const pelvis = v3(pelvisX, pelvisY, 0);
    const neckBase = v3(scapPivot.x + 0.05, 0.125, 0);
    const head = v3(neckBase.x + SEG.head, 0.145, 0);
    const shoulders = pair(scapPivot.x - 0.02, 0.12, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, pelvis.y - 0.01, SEG.hipHalfW);

    const fixedFootX = scapPivot.x - SEG.torso - 0.36;
    const legR = solveIK3D(hips.right, v3(fixedFootX, 0.06, 0.16), SEG.thigh, SEG.shin, v3(-0.35, 1, 0.18));
    const torsoLineRad = Math.atan2(pelvis.y - scapPivot.y, pelvis.x - scapPivot.x);
    const lLegRad = torsoLineRad - lerp(0.55, 0.02, d);
    const lDir = v3(Math.cos(lLegRad), Math.sin(lLegRad), 0);
    const lAnt = v3(Math.sin(lLegRad), -Math.cos(lLegRad), 0);
    const kneeL = v3(hips.left.x + lDir.x * SEG.thigh, hips.left.y + lDir.y * SEG.thigh, -0.14);
    const ankleL = v3(kneeL.x + lDir.x * SEG.shin, kneeL.y + lDir.y * SEG.shin, -0.14);
    const footHeels = {
      left: v3(ankleL.x - lAnt.x * 0.03, ankleL.y - lAnt.y * 0.03, -0.14),
      right: v3(legR.end.x + 0.04, 0.01, legR.end.z),
    };
    const footToes = {
      left: v3(ankleL.x + lDir.x * 0.03 + lAnt.x * 0.11, ankleL.y + lDir.y * 0.03 + lAnt.y * 0.11, -0.14),
      right: v3(legR.end.x - 0.12, 0.01, legR.end.z),
    };

    const wristsT = pair(shoulders.right.x - 0.44, 0.03, 0.32);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0, -0.4, -0.9), v3(0, -0.4, 0.9));
    const hipAng = jointAngleDeg(neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(0.01, -0.005, d),
        thoracicCurveOffsetM: 0.0,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: kneeL, right: legR.mid },
        ankles: { left: ankleL, right: legR.end },
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        handDir: { left: v3(-1, 0, 0), right: v3(-1, 0, 0) },
        apparatus: {},
        cameraTarget: v3(-0.16, 0.32, 0),
        cameraDist: 2.55,
      },
      'hip',
      hipAng
    );
  }

  // 24.17 Single-Leg Smith Machine Standing Calf Raise (Right forefoot on raised block edge, left knee tucked back, Smith bar flush across back of shoulders/traps!)
  if (arch === 'ex_calf_raise_monopodalico_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const blockH = 0.14;
    const toeR = v3(0.152, blockH + 0.038, 0.13);
    const heelR = v3(lerp(0.005, -0.025, d), blockH + lerp(0.112, -0.022, d), 0.13);
    const ankleR = v3(lerp(0.032, 0.005, d), blockH + lerp(0.156, 0.038, d), 0.13);
    const pelvisY = ankleR.y + SEG.shin + SEG.thigh - 0.02;
    const pelvis = v3(0.0, pelvisY, 0);
    const torso = buildUprightTorso(pelvis, 2);

    const legR = solveIK3D(torso.hips.right, ankleR, SEG.thigh, SEG.shin, v3(1, 0.10, 0.08));
    const kneeL = v3(torso.hips.left.x + 0.02, torso.hips.left.y - SEG.thigh + 0.01, -0.14);
    const shLRad = (-158 * Math.PI) / 180;
    const shLDir = v3(Math.cos(shLRad), Math.sin(shLRad), 0);
    const shLAnt = v3(-shLDir.y, shLDir.x, 0);
    const ankleL = v3(kneeL.x + shLDir.x * SEG.shin, kneeL.y + shLDir.y * SEG.shin, -0.14);
    const heelL = v3(ankleL.x - shLAnt.x * 0.03, ankleL.y - shLAnt.y * 0.03, -0.14);
    const toeL = v3(ankleL.x + shLDir.x * 0.03 + shLAnt.x * 0.11, ankleL.y + shLDir.y * 0.03 + shLAnt.y * 0.11, -0.14);

    // Smith barbell resting squarely behind the neck across upper traps/shoulders (constant vertical rail X!)
    const barPos = v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const ankleAng = Math.round(lerp(132, 74, d));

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
        knees: { left: kneeL, right: legR.mid },
        ankles: { left: ankleL, right: legR.end },
        footHeels: { left: heelL, right: heelR },
        footToes: { left: toeL, right: toeR },
        palmDir: v3(-1, 0, 0),
        apparatus: {
          calfBlock: { x: 0.175, y: blockH },
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX: barPos.x,
            barY: barPos.y,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.04, 0.98, 0),
        cameraDist: 3.05,
      },
      'ankle',
      ankleAng
    );
  }

  // 24.18 Seated Single-Arm 45°-Oblique Low-Cable Concentration Curl (Right triceps/elbow braced flush against inner thigh, pulley angled 45° diagonally forward-left for peak stretch torque & continuous tension!)
  if (arch === 'ex_curl_concentrato_cavo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.42;
    const pelvis = v3(-0.08, seatY + 0.09, 0);
    const torso = buildUprightTorso(pelvis, 58, 12);
    const legL = solveIK3D(torso.hips.left, v3(0.24, 0.06, -0.26), SEG.thigh, SEG.shin, v3(0.86, 0.16, -0.48));
    const legR = solveIK3D(torso.hips.right, v3(0.24, 0.06, 0.28), SEG.thigh, SEG.shin, v3(0.86, 0.16, 0.48));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    // Anchor back of working right upper arm / elbow flush against the inner surface of the distal right thigh!
    const shR = torso.shoulders.right;
    const thighBracePt = v3(
      lerp(torso.hips.right.x, legR.mid.x, 0.80),
      lerp(torso.hips.right.y, legR.mid.y, 0.80),
      lerp(torso.hips.right.z, legR.mid.z, 0.80)
    );
    const elRTarget = v3(thighBracePt.x + 0.02, thighBracePt.y + 0.01, thighBracePt.z - 0.118);
    const elDirR = norm(sub(elRTarget, shR));
    const elR = add(shR, scale(elDirR, SEG.upperArm));
    // Forearm curls along a clean oblique path perpendicular to the 45° forward-left low pulley at bottom stretch, stopping at anatomical ~47° peak flexion (never over-folding!)
    const fAngRad = (lerp(-46, 30, d) * Math.PI) / 180;
    const wrR = v3(
      elR.x + Math.cos(fAngRad) * SEG.forearm,
      elR.y + Math.sin(fAngRad) * SEG.forearm,
      lerp(elR.z + 0.03, elR.z + 0.02, d)
    );

    // Non-working left hand braced cleanly on left knee/thigh for stability
    const wrL = v3(legL.mid.x - 0.02, legL.mid.y + 0.06, legL.mid.z);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.20, -0.35, -0.92));
    const elbowAng = jointAngleDeg(shR, elR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: 0.008,
        thoracicCurveOffsetM: 0.012,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: elR },
        wrists: { left: armL.end, right: wrR },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0.75, 0.25, -0.60),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.44 },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                // Positioned 45° obliquely relative to the seated athlete (x=+0.74, z=-0.68) so the cable line is ~75°-90° to the forearm in full stretch and stays under continuous load!
                x: 0.74,
                z: -0.68,
                pulleyY: 0.18,
                target: wrR,
                attachment: { kind: 'd_handle', left: wrR, right: wrR },
              },
            ],
            stackTravelM: 0.26,
          },
        },
        cameraTarget: v3(0.24, 0.62, -0.10),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.19 Single-Arm Overhead Dumbbell Triceps Extension (Standing braced, right humerus locked vertical beside ear!)
  if (arch === 'ex_estensioni_tricipiti_singolo_man_overhead') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(0, 0.855, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const shR = torso.shoulders.right;
    const uDirR = norm(v3(0.06, 0.99, 0.10));
    const elR = add(shR, scale(uDirR, SEG.upperArm));
    const fRad = (lerp(82, -52, d) * Math.PI) / 180;
    const wrR = v3(elR.x - Math.cos(fRad) * SEG.forearm, elR.y + Math.sin(fRad) * SEG.forearm, elR.z - 0.03);

    const wrL = v3(pelvis.x + 0.02, pelvis.y + 0.08, -0.22);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.25, -0.35, -0.90));
    const elbowAng = jointAngleDeg(shR, elR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: elR },
        wrists: { left: armL.end, right: wrR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          dumbbells: { left: v3(99, 99, 99), right: wrR, axis: 'z' },
        },
        cameraTarget: v3(0.0, 1.24, 0.02),
        cameraDist: 3.0,
      },
      'elbow',
      elbowAng
    );
  }

  // 24.20 Hanging Knee Raise with Posterior Pelvic Curl (Overhead pull-up bar, true lumbar C-curl, zero calf spin!)
  if (arch === 'ex_hanging_knee_raise_sbarra') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const barY = 2.18;
    const neckBase = v3(0.0, 1.66, 0);
    const head = v3(0.02, 1.85, 0);
    const shoulders = pair(0.0, 1.63, SEG.shoulderHalfW);
    const wristsT = pair(0.0, barY, 0.25);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.25, 0.1, -0.95), v3(0.25, 0.1, 0.95));

    const pelvAngRad = (lerp(-90, -72, d) * Math.PI) / 180;
    const chord = lerp(SEG.torso, SEG.torso * 0.87, d);
    const pelvis = v3(neckBase.x + Math.cos(pelvAngRad) * chord, neckBase.y + Math.sin(pelvAngRad) * chord, 0);
    const hips = pair(pelvis.x + 0.02, pelvis.y - 0.01, SEG.hipHalfW);

    const thRad = (lerp(-88, 28, d) * Math.PI) / 180;
    const knees = pair(hips.right.x + Math.cos(thRad) * SEG.thigh, hips.right.y + Math.sin(thRad) * SEG.thigh, 0.13);
    const shRad = (lerp(-94, -104, d) * Math.PI) / 180;
    const shDir = v3(Math.cos(shRad), Math.sin(shRad), 0);
    const shAnt = v3(-shDir.y, shDir.x, 0);
    const ankles = pair(knees.right.x + shDir.x * SEG.shin, knees.right.y + shDir.y * SEG.shin, 0.13);
    const footHeels = pair(ankles.right.x - shAnt.x * 0.03, ankles.right.y - shAnt.y * 0.03, 0.13);
    const footToes = pair(
      ankles.right.x + shDir.x * 0.03 + shAnt.x * 0.11,
      ankles.right.y + shDir.y * 0.03 + shAnt.y * 0.11,
      0.13
    );
    const spineAng = Math.round(lerp(176, 108, d));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(0.0, 0.115, d),
        thoracicCurveOffsetM: lerp(0.0, 0.05, d),
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          pullupBar: { x: 0.0, y: barY, width: 1.24 },
        },
        cameraTarget: v3(0.06, 1.32, 0),
        cameraDist: 3.15,
      },
      'spine',
      spineAng
    );
  }

  // =========================================================================
  // 25. BATCH 4 — 20 ADDITIONAL EXERCISES & VARIANTS (183 -> 203)
  // =========================================================================

  // 25.1 Smith Machine Close-Grip Bench Press (Supine flat bench, head +X, feet pointing -X, shoulder-width grip, tucked elbows, constant vertical Smith rail!)
  if (arch === 'ex_panca_presa_stretta_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const barX = shoulders.left.x - 0.11;
    const barY = lerp(shoulders.left.y + 0.52, shoulders.left.y + 0.17, d);
    const wristsT = pair(barX, barY, 0.20);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.76, -0.58, -0.28), v3(-0.76, -0.58, 0.28));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.02,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.0, 0.72, 0),
        cameraDist: 2.95,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.2 Neutral-Grip Flat Dumbbell Bench Press (Supine flat bench, head +X, feet pointing -X, parallel neutral dumbbells!)
  if (arch === 'ex_spinte_piana_presa_neutra_man') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const wrX = shoulders.left.x - 0.07;
    const wrY = lerp(shoulders.left.y + 0.52, shoulders.left.y + 0.14, d);
    const wrZ = lerp(0.18, 0.28, d);
    const wristsT = pair(wrX, wrY, wrZ);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.68, -0.55, -0.48), v3(-0.68, -0.55, 0.48));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.02,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.0, 0.72, 0),
        cameraDist: 2.85,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.3 Seated Dual-Cable Chest Fly (75° upright back-supported bench centered between twin mid-height pulleys!)
  if (arch === 'ex_croci_cavo_seduto_petto') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.44;
    const pelvis = v3(-0.08, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 15);
    const legs = solveSymmetricLegs(torso.hips, pair(0.34, 0.06, 0.21), v3(0.95, 0.20, 0), 0);

    const shY = torso.shoulders.right.y;
    const shX = torso.shoulders.right.x;
    const flyAng = (lerp(18, 82, d) * Math.PI) / 180;
    const reach = 0.52;
    const wrX = shX + Math.sin(flyAng) * reach;
    const wrY = shY - 0.04;
    const wrZ = Math.max(0.08, 0.18 + Math.cos(flyAng) * reach);
    const wristsT = pair(wrX, wrY, wrZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.18, -0.25, -0.95), v3(-0.18, -0.25, 0.95));
    const shAng = Math.round(lerp(18, 82, d));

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
          bench: { kind: 'incline', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 75, seatLength: 0.44 },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: -0.44,
                z: -0.96,
                pulleyY: shY,
                target: arms.wrists.left,
                attachment: { kind: 'd_handle', left: arms.wrists.left, right: arms.wrists.left },
              },
              {
                x: -0.44,
                z: 0.96,
                pulleyY: shY,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
            ],
            stackTravelM: 0.36,
          },
        },
        cameraTarget: v3(0.04, 0.86, 0),
        cameraDist: 3.15,
      },
      'shoulder',
      shAng
    );
  }

  // 25.4 Close-Grip V-Bar Lat Pulldown (Seated lat station, narrow neutral parallel V-bar pulled smoothly to upper sternum!)
  if (arch === 'ex_lat_machine_presa_stretta_v') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.44;
    const pelvis = v3(-0.04, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 14);
    const legs = solveSymmetricLegs(torso.hips, pair(0.32, 0.06, 0.19), v3(0.95, 0.18, 0), 0);

    const wrX = lerp(0.10, 0.08, d);
    const wrY = lerp(1.68, 0.98, d);
    const wristsT = pair(wrX, wrY, 0.095);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, -0.88, -0.32), v3(-0.35, -0.88, 0.32));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.50 },
          machine: {
            kind: 'lat_pulldown',
            towerX: 0.68,
            seatPos: v3(pelvis.x, seatY, 0),
            kneePos: legs.knees.right,
            barLeft: arms.wrists.left,
            barRight: arms.wrists.right,
            pulleyPos: v3(0.08, 2.22, 0),
            handleStyle: 'neutral_parallel',
          },
        },
        cameraTarget: v3(0.16, 1.06, 0),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.5 Tall-Kneeling High-to-Low Cable Row (Kneeling tall facing high front cable tower, diagonal 45° lat pull!)
  if (arch === 'ex_rematore_cavo_alto_ginocchia') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const kZ = 0.15;
    const kneeY = 0.075;
    const knees = pair(-0.10, kneeY, kZ);
    const shinDx = Math.sqrt(SEG.shin * SEG.shin - (kneeY - 0.06) * (kneeY - 0.06));
    const ankles = pair(knees.right.x - shinDx, 0.06, kZ);
    const footHeels = pair(ankles.right.x - 0.03, 0.095, kZ);
    const footToes = pair(ankles.right.x - 0.08, 0.015, kZ);
    const thighDy = Math.sqrt(SEG.thigh * SEG.thigh - (kZ - SEG.hipHalfW) * (kZ - SEG.hipHalfW));
    const pelvis = v3(-0.10, kneeY + thighDy + 0.03, 0);
    const torso = buildUprightTorso(pelvis, lerp(14, 4, d));

    const wrX = lerp(0.42, 0.08, d);
    const wrY = lerp(1.30, 0.80, d);
    const wristsT = pair(wrX, wrY, 0.19);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.42, -0.84, -0.34), v3(-0.42, -0.84, 0.34));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);
    const midWr = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);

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
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 1.14,
                z: 0,
                pulleyY: 1.66,
                target: midWr,
                attachment: { kind: 'bar', left: arms.wrists.left, right: arms.wrists.right },
              },
            ],
            stackTravelM: 0.44,
          },
        },
        cameraTarget: v3(0.32, 0.86, 0),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.6 Low-Cable Straight-Bar Shrug (Standing upright facing front low pulley, straight arms slightly forward of thighs, scapular elevation!)
  if (arch === 'ex_scrollate_cavo_basso') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.18), v3(1, 0.15, 0), 0);

    const shrugLift = lerp(0, 0.08, d);
    const shoulders = {
      left: v3(torso.shoulders.left.x - lerp(0, 0.015, d), torso.shoulders.left.y + shrugLift, torso.shoulders.left.z),
      right: v3(torso.shoulders.right.x - lerp(0, 0.015, d), torso.shoulders.right.y + shrugLift, torso.shoulders.right.z),
    };
    const wrX = 0.21 - lerp(0, 0.015, d);
    const wrY = shoulders.right.y - 0.54;
    const wristsT = pair(wrX, wrY, 0.24);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, -0.25, -0.90), v3(-0.35, -0.25, 0.90));
    const midWr = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);
    const shrugDeg = Math.round(lerp(0, 18, d));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.004,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 0.82,
                z: 0,
                pulleyY: 0.24,
                target: midWr,
                attachment: { kind: 'bar', left: arms.wrists.left, right: arms.wrists.right },
              },
            ],
            stackTravelM: 0.16,
          },
        },
        cameraTarget: v3(0.24, 0.96, 0),
        cameraDist: 2.95,
      },
      'shoulder',
      shrugDeg
    );
  }

  // 25.7 Seated Cable Rope Face Pull (Seated flush on flat bench facing eye-level rope pulley, strict external shoulder rotation!)
  if (arch === 'ex_face_pull_seduto_cavo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.42;
    const pelvis = v3(-0.14, seatY + 0.09, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0.28, 0.06, 0.20), v3(0.95, 0.18, 0), 0);

    const wrX = lerp(0.40, 0.04, d);
    const wrY = lerp(1.10, 1.18, d);
    const wrZ = lerp(0.11, 0.30, d);
    const wristsT = pair(wrX, wrY, wrZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.20, -0.45, -0.87), v3(-0.20, -0.45, 0.87));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);
    const ropeApex = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5 + 0.10, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);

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
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.44 },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 1.18,
                z: 0,
                pulleyY: 1.16,
                target: ropeApex,
                attachment: { kind: 'rope', left: arms.wrists.left, right: arms.wrists.right, apex: ropeApex },
              },
            ],
            stackTravelM: 0.36,
          },
        },
        cameraTarget: v3(0.26, 0.86, 0),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.8 Chest-Supported Incline Dumbbell Lateral Raise (Prone on 45° chest pad bench, zero lumbar sway, strict scapular-plane abduction!)
  if (arch === 'ex_alzate_laterali_inclinata_man') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.18, 0.62, 0);
    const torso = buildUprightTorso(pelvis, 48, -18);
    const legs = solveProneInclineLegs(torso.hips);

    const shX = torso.shoulders.right.x;
    const shY = torso.shoulders.right.y;
    const abdRad = (lerp(12, 86, d) * Math.PI) / 180;
    const armReach = 0.53;
    const wrX = shX + Math.sin(abdRad) * armReach * 0.25;
    const wrY = shY - Math.cos(abdRad) * armReach;
    const wrZ = 0.20 + Math.sin(abdRad) * armReach * 0.94;
    const wristsT = pair(wrX, wrY, wrZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.42, 0.35, -0.84), v3(-0.42, 0.35, 0.84));
    const abdDeg = Math.round(lerp(12, 86, d));

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'chest_pad', seatPos: v3(0.04, 0.42, 0), backAngleDeg: 42, seatLength: 0.30 },
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.04, 0.80, 0),
        cameraDist: 2.85,
      },
      'shoulder',
      abdDeg
    );
  }

  // 25.9 Seated Barbell Overhead Press (High 80° bench, vertical forearm stacking <= 8°, front-clavicle to overhead lockout!)
  if (arch === 'ex_lento_avanti_bil_seduto') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.44;
    const pelvis = v3(-0.08, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 10);
    const legs = solveSymmetricLegs(torso.hips, pair(0.32, 0.06, 0.21), v3(0.95, 0.18, 0), 0);

    // Pure FK humerus arc keeping forearms strictly vertical under barbell throughout the press (Rule 17!)
    const shR = torso.shoulders.right;
    const elZ = lerp(0.33, 0.31, d);
    const elX = shR.x + lerp(0.18, 0.05, d);
    const elY = shR.y + lerp(-0.15, 0.24, d);
    const uDirR = norm(v3(elX - shR.x, elY - shR.y, elZ - shR.z));
    const uDirL = v3(uDirR.x, uDirR.y, -uDirR.z);
    const fixedElL = add(torso.shoulders.left, scale(uDirL, SEG.upperArm));
    const fixedElR = add(shR, scale(uDirR, SEG.upperArm));
    const fDirR = norm(v3(lerp(0.02, -0.02, d), 0.996, -0.03));
    const fDirL = v3(fDirR.x, fDirR.y, -fDirR.z);
    const wrL = add(fixedElL, scale(fDirL, SEG.forearm));
    const wrR = add(fixedElR, scale(fDirR, SEG.forearm));
    const barCenter = v3((wrL.x + wrR.x) * 0.5, (wrL.y + wrR.y) * 0.5, 0);
    const elbowAng = jointAngleDeg(shR, fixedElR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: fixedElL, right: fixedElR },
        wrists: { left: wrL, right: wrR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'incline', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 80, seatLength: 0.44 },
          barbell: {
            center: barCenter,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.04, 1.06, 0),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.10 Standing Single-Arm Landmine Press (Staggered stance facing front floor landmine pivot, right hand pressing thick sleeve along ~58° arc!)
  if (arch === 'ex_landmine_press_unilaterale_in_piedi') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.14, 0.84, 0);
    const torso = buildUprightTorso(pelvis, 6);
    const legL = solveIK3D(torso.hips.left, v3(0.14, 0.06, -0.18), SEG.thigh, SEG.shin, v3(1, 0.16, -0.10));
    const legR = solveIK3D(torso.hips.right, v3(-0.24, 0.06, 0.18), SEG.thigh, SEG.shin, v3(1, 0.16, 0.10));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    // Floor landmine pivot ahead (+X) so right hand presses thick sleeve up-and-forward along a constant-length ~58° overhead arc!
    const pivotPos = v3(1.38, 0.07, 0.16);
    const barLen = 1.66;
    const rawTarget = v3(lerp(0.16, 0.32, d), lerp(1.26, 1.88, d), lerp(0.22, 0.18, d));
    const dir = norm(sub(rawTarget, pivotPos));
    const wrR = add(pivotPos, scale(dir, barLen));
    const armR = solveIK3D(torso.shoulders.right, wrR, SEG.upperArm, SEG.forearm, v3(0.18, -0.82, 0.54));

    // Left arm braced cleanly at left hip for counter-stability
    const wrL = v3(torso.hips.left.x + 0.02, torso.hips.left.y + 0.04, -0.26);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.30, -0.35, -0.88));
    const elbowAng = jointAngleDeg(torso.shoulders.right, armR.mid, armR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: armR.mid },
        wrists: { left: armL.end, right: armR.end },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0.70, 0.70, 0),
        apparatus: {
          machine: {
            kind: 'meadows_landmine',
            pivotPos,
            gripPos: armR.end,
          },
        },
        cameraTarget: v3(0.32, 0.94, 0.06),
        cameraDist: 3.35,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.11 Barbell Box Squat (Sitting back cleanly onto static flat box with near-vertical shins and upper-trap bar!)
  if (arch === 'ex_box_squat_bil') {
    stretchFactor = d;
    stretchAtHalf = true;
    const boxY = 0.42;
    const pelvis = v3(lerp(0.0, -0.26, d), lerp(0.84, boxY + 0.095, d), 0);
    const leanDeg = lerp(6, 24, d);
    const leanRad = (leanDeg * Math.PI) / 180;
    const torso = buildUprightTorso(pelvis, leanDeg);
    const legs = solveSymmetricLegs(torso.hips, pair(0.06, 0.06, 0.24), v3(1, 0.16, 0), 0);

    const dorsalOffX = -Math.cos(leanRad) * 0.105;
    const dorsalOffY = Math.sin(leanRad) * 0.105 - 0.02;
    const barPos = v3(torso.neckBase.x + dorsalOffX, torso.neckBase.y + dorsalOffY, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(-0.34, boxY, 0), backAngleDeg: 0, seatLength: 0.42 },
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(-0.08, 0.80, 0),
        cameraDist: 2.95,
      },
      'knee',
      kneeAng
    );
  }

  // 25.12 Barbell Bulgarian Split Squat (Right foot forward, left instep on static rear flat bench, upper-trap barbell!)
  if (arch === 'ex_affondi_bulgari_bilanciere') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.42;
    const pelvis = v3(lerp(0.02, -0.04, d), lerp(0.82, 0.49, d), 0);
    const leanDeg = lerp(6, 18, d);
    const leanRad = (leanDeg * Math.PI) / 180;
    const torso = buildUprightTorso(pelvis, leanDeg);

    const legR = solveIK3D(torso.hips.right, v3(0.28, 0.06, 0.17), SEG.thigh, SEG.shin, v3(1, 0.18, 0.12));
    const legL = solveIK3D(torso.hips.left, v3(-0.46, 0.48, -0.15), SEG.thigh, SEG.shin, v3(0.8, -0.6, 0));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.02, ankles.left.y + 0.04, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.13, 0.46, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    const dorsalOffX = -Math.cos(leanRad) * 0.105;
    const dorsalOffY = Math.sin(leanRad) * 0.105 - 0.02;
    const barPos = v3(torso.neckBase.x + dorsalOffX, torso.neckBase.y + dorsalOffY, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(-0.64, benchY, 0), backAngleDeg: 0, seatLength: 0.34 },
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(-0.12, 0.78, 0),
        cameraDist: 3.05,
      },
      'knee',
      kneeAng
    );
  }

  // 25.13 Smith Machine Reverse Lunge (Constant vertical Smith rail across upper traps, front right foot planted, rear left leg dropping into deep lunge!)
  if (arch === 'ex_affondi_inversi_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const barX = -0.04;
    const leanDeg = lerp(5, 15, d);
    const leanRad = (leanDeg * Math.PI) / 180;
    const pelvisY = lerp(0.83, 0.50, d);
    const dorsalOffX = -Math.cos(leanRad) * 0.105;
    const dorsalOffY = Math.sin(leanRad) * 0.105 - 0.02;
    const tmpTorso = buildUprightTorso(v3(0, pelvisY, 0), leanDeg);
    const pelvisX = barX - (tmpTorso.neckBase.x + dorsalOffX);
    const pelvis = v3(pelvisX, pelvisY, 0);
    const torso = buildUprightTorso(pelvis, leanDeg);

    const legR = solveIK3D(torso.hips.right, v3(0.24, 0.06, 0.17), SEG.thigh, SEG.shin, v3(1, 0.16, 0.12));
    const rearAnkleX = lerp(-0.18, -0.52, d);
    const rearAnkleY = lerp(0.06, 0.11, d);
    const legL = solveIK3D(torso.hips.left, v3(rearAnkleX, rearAnkleY, -0.17), SEG.thigh, SEG.shin, v3(0.75, -0.65, -0.10));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.03, Math.max(0.01, ankles.left.y - 0.03), ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.08, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    const barPos = v3(torso.neckBase.x + dorsalOffX, torso.neckBase.y + dorsalOffY, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX: barPos.x,
            barY: barPos.y,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(-0.04, 0.80, 0),
        cameraDist: 3.05,
      },
      'knee',
      kneeAng
    );
  }

  // 25.14 Single-Leg Low-Cable Romanian Deadlift (Right standing leg, left counterbalance leg extending back, contralateral left arm holding front low cable!)
  if (arch === 'ex_stacco_rumeno_unilaterale_cavo') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(lerp(0.0, -0.14, d), lerp(0.84, 0.78, d), 0);
    const torso = buildUprightTorso(pelvis, lerp(6, 62, d), lerp(0, -14, d));
    const legR = solveIK3D(torso.hips.right, v3(0.02, 0.06, 0.14), SEG.thigh, SEG.shin, v3(1, 0.14, 0.06));

    // Free left counterbalance leg extends cleanly behind along continuous FK angle + shinAnt foot normal!
    const thLRad = (lerp(-94, -152, d) * Math.PI) / 180;
    const shLRad = (lerp(-102, -160, d) * Math.PI) / 180;
    const kneeL = v3(torso.hips.left.x + Math.cos(thLRad) * SEG.thigh, torso.hips.left.y + Math.sin(thLRad) * SEG.thigh, -0.14);
    const shLDir = v3(Math.cos(shLRad), Math.sin(shLRad), 0);
    const shLAnt = v3(-shLDir.y, shLDir.x, 0);
    const ankleL = v3(kneeL.x + shLDir.x * SEG.shin, kneeL.y + shLDir.y * SEG.shin, -0.14);
    const heelL = v3(ankleL.x - shLAnt.x * 0.03, ankleL.y - shLAnt.y * 0.03, -0.14);
    const toeL = v3(ankleL.x + shLDir.x * 0.03 + shLAnt.x * 0.11, ankleL.y + shLDir.y * 0.03 + shLAnt.y * 0.11, -0.14);

    // Contralateral left arm reaches smoothly toward front low pulley as torso hinges; standing tall pulls cable back!
    const pulleyPos = v3(1.18, 0.24, -0.14);
    const armLDir = norm(sub(pulleyPos, torso.shoulders.left));
    const wrL = add(torso.shoulders.left, scale(armLDir, 0.55));
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.35, -0.25, -0.90));
    const wrR = v3(torso.hips.right.x + 0.02, torso.hips.right.y + 0.03, 0.26);
    const armR = solveIK3D(torso.shoulders.right, wrR, SEG.upperArm, SEG.forearm, v3(-0.30, -0.35, 0.88));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: armR.mid },
        wrists: { left: armL.end, right: armR.end },
        hips: torso.hips,
        knees: { left: kneeL, right: legR.mid },
        ankles: { left: ankleL, right: legR.end },
        footHeels: { left: heelL, right: v3(legR.end.x - 0.04, 0.01, legR.end.z) },
        footToes: { left: toeL, right: v3(legR.end.x + 0.12, 0.01, legR.end.z) },
        palmDir: v3(0, -1, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: pulleyPos.x,
                z: pulleyPos.z,
                pulleyY: pulleyPos.y,
                target: armL.end,
                attachment: { kind: 'd_handle', left: armL.end, right: armL.end },
              },
            ],
            stackTravelM: 0.34,
          },
        },
        cameraTarget: v3(0.22, 0.78, 0),
        cameraDist: 3.15,
      },
      'hip',
      hipAng
    );
  }

  // 25.15 Bench Reverse Hyperextension (Prone flat on raised bench, hands gripping front frame, semi-straight legs extending from -72° up to horizontal!)
  if (arch === 'ex_iperestensioni_inversa_panca') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.78;
    const pelvis = v3(-0.20, seatY + 0.10, 0);
    const neckBase = v3(pelvis.x + SEG.torso, pelvis.y, 0);
    const head = v3(neckBase.x + SEG.head, neckBase.y + 0.02, 0);
    const shoulders = pair(neckBase.x - 0.04, neckBase.y, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.02, pelvis.y - 0.01, SEG.hipHalfW);

    // Hands anchored firmly onto front-underside of the raised bench
    const wristsT = pair(0.46, seatY - 0.06, 0.22);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.15, -0.75, -0.64), v3(0.15, -0.75, 0.64));

    // Semi-straight legs swing smoothly from hanging down (-112°) up to horizontal hip extension (-176°) with continuous prone anterior shin normals!
    const thRad = (lerp(-112, -176, d) * Math.PI) / 180;
    const shRad = (lerp(-118, -182, d) * Math.PI) / 180;
    const knees = pair(hips.right.x + Math.cos(thRad) * SEG.thigh, hips.right.y + Math.sin(thRad) * SEG.thigh, 0.13);
    const shDir = v3(Math.cos(shRad), Math.sin(shRad), 0);
    // Prone anterior face of shin (with head +X, legs extending -X) is (-shDir.y, +shDir.x) -> points forward-down (+X,-Y) when hanging and straight DOWN (-Y) when horizontal!
    const shAnt = v3(-shDir.y, shDir.x, 0);
    const ankles = pair(knees.right.x + shDir.x * SEG.shin, knees.right.y + shDir.y * SEG.shin, 0.13);
    const footHeels = pair(ankles.right.x - shAnt.x * 0.03, ankles.right.y - shAnt.y * 0.03, 0.13);
    const footToes = pair(
      ankles.right.x + shDir.x * 0.03 + shAnt.x * 0.11,
      ankles.right.y + shDir.y * 0.03 + shAnt.y * 0.11,
      0.13
    );
    const hipAng = Math.round(lerp(112, 176, d));

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.24, seatY, 0), backAngleDeg: 0, seatLength: 0.60 },
        },
        cameraTarget: v3(-0.18, 0.72, 0),
        cameraDist: 3.15,
      },
      'hip',
      hipAng
    );
  }

  // 25.16 Standing Barbell Calf Raise on Block (Both forefeet squarely on raised block edge, free barbell flush behind neck on upper traps!)
  if (arch === 'ex_calf_raise_bilanciere_in_piedi') {
    stretchFactor = d;
    stretchAtHalf = true;
    const blockH = 0.14;
    const standHeelLift = lerp(0.112, -0.022, d);
    const standHeelX = lerp(0.005, -0.025, d);
    const standAnkleY = blockH + 0.056 + standHeelLift;
    const pelvis = v3(standHeelX + 0.03, 0.80 + standAnkleY, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const ankles = pair(standHeelX + 0.03, standAnkleY, 0.14);
    const legs = solveSymmetricLegs(torso.hips, ankles, v3(1, 0, 0), 0);
    const heels = pair(standHeelX, blockH + standHeelLift, 0.14);
    const toes = pair(0.152, blockH + 0.038, 0.14);

    const barPos = v3(torso.neckBase.x - 0.08, torso.neckBase.y - 0.02, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          calfBlock: { x: 0.175, y: blockH },
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.02, 1.00, 0),
        cameraDist: 3.00,
      },
      'ankle',
      ankleAng
    );
  }

  // 25.17 Low-Cable Preacher Curl (Seated upright on authentic Preacher Bench with triceps braced flush on sloped Scott pad, pulling front low cable!)
  if (arch === 'ex_curl_panca_scott_cavo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(-0.08, 0.54, 0);
    const torso = buildUprightTorso(pelvis, 18);
    const legs = solveSymmetricLegs(torso.hips, pair(0.28, 0.06, 0.16), v3(1, 0.25, 0), 0);

    const upperAngleDeg = -44;
    const uRad = (upperAngleDeg * Math.PI) / 180;
    const elbowOff = v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, 0);
    const elL = add(torso.shoulders.left, v3(elbowOff.x, elbowOff.y, 0.015));
    const elR = add(torso.shoulders.right, v3(elbowOff.x, elbowOff.y, -0.015));
    const fRad = (lerp(upperAngleDeg + 12, upperAngleDeg + 112, d) * Math.PI) / 180;
    const foreOff = v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0);
    const wrL = add(elL, foreOff);
    const wrR = add(elR, foreOff);
    const midWr = v3((wrL.x + wrR.x) * 0.5, (wrL.y + wrR.y) * 0.5, 0);
    const elbowAng = jointAngleDeg(torso.shoulders.right, elR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.008,
        shoulders: torso.shoulders,
        elbows: { left: elL, right: elR },
        wrists: { left: wrL, right: wrR },
        hips: torso.hips,
        ...legs,
        palmDir: norm(v3(0.905, 0, -0.425)),
        apparatus: {
          bench: { kind: 'preacher', seatPos: v3(pelvis.x, 0.46, 0), backAngleDeg: 45 },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 1.04,
                z: 0,
                pulleyY: 0.24,
                target: midWr,
                attachment: { kind: 'bar', left: wrL, right: wrR },
              },
            ],
            stackTravelM: 0.36,
          },
        },
        cameraTarget: v3(0.20, 0.80, 0),
        cameraDist: 3.00,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.18 Single-Arm Low-Cable Hammer Curl (Standing facing away from low rear pulley, right elbow locked behind torso, neutral thumb-up hammer grip!)
  if (arch === 'ex_curl_martello_cavo_unilaterale') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.06, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 5);
    const legL = solveIK3D(torso.hips.left, v3(0.20, 0.06, -0.17), SEG.thigh, SEG.shin, v3(1, 0.14, -0.08));
    const legR = solveIK3D(torso.hips.right, v3(-0.08, 0.06, 0.17), SEG.thigh, SEG.shin, v3(1, 0.14, 0.08));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    const shR = torso.shoulders.right;
    const uDirR = norm(v3(-0.26, -0.95, 0.14));
    const elR = add(shR, scale(uDirR, SEG.upperArm));
    const fAngRad = (lerp(-82, 26, d) * Math.PI) / 180;
    const wrR = v3(elR.x + Math.cos(fAngRad) * SEG.forearm, elR.y + Math.sin(fAngRad) * SEG.forearm, elR.z + 0.02);

    const wrL = v3(torso.hips.left.x + 0.02, torso.hips.left.y + 0.02, -0.25);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.25, -0.35, -0.90));
    const elbowAng = jointAngleDeg(shR, elR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.004,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: elR },
        wrists: { left: armL.end, right: wrR },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: -0.78,
                z: 0.25,
                pulleyY: 0.24,
                target: wrR,
                attachment: { kind: 'd_handle', left: wrR, right: wrR },
              },
            ],
            stackTravelM: 0.36,
          },
        },
        cameraTarget: v3(-0.14, 0.90, 0.08),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.19 Flat-Bench Dumbbell Skullcrusher (Supine flat bench, head +X, feet pointing -X, upper arms angled 15° back for constant tension, neutral dumbbells lowering beside ears!)
  if (arch === 'ex_skullcrusher_manubri_panca') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    // Upper arms locked angled 15° back toward head (+X) so triceps stay under load even at full lockout!
    const uDirR = norm(v3(0.26, 0.96, 0.08));
    const uDirL = v3(uDirR.x, uDirR.y, -uDirR.z);
    const elL = add(shoulders.left, scale(uDirL, SEG.upperArm));
    const elR = add(shoulders.right, scale(uDirR, SEG.upperArm));
    // Forearms hinge purely at elbows from overhead extension (+78°) down beside ears (-32°) completely clear of head (z = ±0.22)!
    const fAngRad = (lerp(78, -32, d) * Math.PI) / 180;
    const fDirR = norm(v3(Math.cos(fAngRad), Math.sin(fAngRad), 0.06));
    const fDirL = v3(fDirR.x, fDirR.y, -fDirR.z);
    const wrL = add(elL, scale(fDirL, SEG.forearm));
    const wrR = add(elR, scale(fDirR, SEG.forearm));
    const elbowAng = jointAngleDeg(shoulders.right, elR, wrR);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.02,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: { left: elL, right: elR },
        wrists: { left: wrL, right: wrR },
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.02, benchY, 0), backAngleDeg: 0, seatLength: 1.18 },
          dumbbells: { left: wrL, right: wrR, axis: 'x' },
        },
        cameraTarget: v3(0.04, 0.72, 0),
        cameraDist: 2.85,
      },
      'elbow',
      elbowAng
    );
  }

  // 25.20 90-90 Legs-Elevated Floor Crunch (Supine on mat, HEAD at +X, lumbar glued to floor, realistic shallow thoracic C-curl ~16cm, fingertips lightly at temples!)
  if (arch === 'ex_crunch_gambe_90_corpo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.0, 0.11, 0);
    const hips = pair(pelvis.x - 0.02, pelvis.y, SEG.hipHalfW);

    // Natural 90-90 tabletop legs: near-vertical thighs + comfortably relaxed shins toward -X (feet pointing naturally up/forward)
    const thRad = (94 * Math.PI) / 180;
    const knees = pair(hips.right.x + Math.cos(thRad) * SEG.thigh, hips.right.y + Math.sin(thRad) * SEG.thigh, 0.14);
    const shRad = (190 * Math.PI) / 180;
    const shDir = v3(Math.cos(shRad), Math.sin(shRad), 0);
    const shAnt = v3(Math.sin(shRad), -Math.cos(shRad), 0); // at 190°: (-0.17, +0.98) -> anterior shin faces UP!
    const ankles = pair(knees.right.x + shDir.x * SEG.shin, knees.right.y + shDir.y * SEG.shin, 0.14);
    const footHeels = pair(ankles.right.x - shAnt.x * 0.03, ankles.right.y - shAnt.y * 0.03, 0.14);
    const footToes = pair(
      ankles.right.x + shDir.x * 0.04 + shAnt.x * 0.11,
      ankles.right.y + shDir.y * 0.04 + shAnt.y * 0.11,
      0.14
    );

    // Realistic human floor crunch: lower back stays pressed flat on the mat while ONLY the upper thoracic spine & shoulder blades peel up (~15-17 cm) in a true C-curl!
    const torsoPitchRad = (lerp(3, 22, d) * Math.PI) / 180;
    const chordLen = lerp(SEG.torso, SEG.torso * 0.86, d);
    const tDir = v3(Math.cos(torsoPitchRad), Math.sin(torsoPitchRad), 0);
    const tAnt = v3(-Math.sin(torsoPitchRad), Math.cos(torsoPitchRad), 0);
    const neckBase = add(pelvis, scale(tDir, chordLen));
    const lumbarCurv = lerp(0.005, 0.075, d);
    const thoracicCurv = lerp(0.008, 0.145, d);
    const spineTopOff = lumbarCurv * 0.76 + thoracicCurv * 0.3;
    const spineTop = sub(add(pelvis, scale(tDir, chordLen * 0.59)), scale(tAnt, spineTopOff));
    const shBase = add(spineTop, scale(sub(neckBase, spineTop), 0.82));
    const shoulders = pair(shBase.x, shBase.y, SEG.shoulderHalfW);
    const headPitchRad = (lerp(12, 48, d) * Math.PI) / 180;
    const head = add(neckBase, v3(Math.cos(headPitchRad) * SEG.head, Math.sin(headPitchRad) * SEG.head, 0));

    // Fingertips lightly resting at temples (zero neck pulling, elbows naturally flared wide so the C-curl is completely clear!)
    const wristsT = pair(head.x - 0.03, head.y + 0.02, 0.14);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, 0.35, -0.86), v3(-0.35, 0.35, 0.86));
    const spineAng = Math.round(lerp(176, 138, d));

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lumbarCurv,
        thoracicCurveOffsetM: thoracicCurv,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {},
        cameraTarget: v3(0.06, 0.34, 0),
        cameraDist: 2.55,
      },
      'spine',
      spineAng
    );
  }

  // =========================================================================
  // 26. BATCH 5 — 20 ADDITIONAL EXERCISES & VARIANTS (203 -> 223)
  //     Built strictly adhering to all 28 Rules in BIOMECHANICS_LESSONS_LEARNED.md
  // =========================================================================

  // 26.1 Smith Machine Decline Bench Press (15° decline bench, HEAD +X, FEET -X, constant vertical Smith rail!)
  if (arch === 'ex_panca_declinata_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const decDeg = 15;
    const decRad = (decDeg * Math.PI) / 180;
    const padFwd = v3(Math.cos(decRad), -Math.sin(decRad), 0);
    const padUp = v3(Math.sin(decRad), Math.cos(decRad), 0);
    const seatCenter = v3(0.10, 0.56, 0);
    const seatLength = 1.04;
    const padTopAt = (x: number) => seatCenter.y - (x - seatCenter.x) * Math.sin(decRad);

    const pelvis = add(v3(-0.22, padTopAt(-0.22), 0), scale(padUp, 0.125));
    const neckBase = add(pelvis, scale(padFwd, SEG.torso));
    const head = add(neckBase, scale(padFwd, SEG.head));
    const shBase = sub(neckBase, scale(padFwd, 0.05));
    const shoulders = pair(shBase.x, shBase.y, SEG.shoulderHalfW);
    const hipBase = sub(pelvis, scale(padFwd, 0.04));
    const hips = pair(hipBase.x, hipBase.y, SEG.hipHalfW);

    const ankleTarget = pair(-0.74, 0.38, 0.17);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.22));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.22));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const decHeels = {
      left: v3(ankles.left.x + 0.03, ankles.left.y - 0.03, ankles.left.z),
      right: v3(ankles.right.x + 0.03, ankles.right.y - 0.03, ankles.right.z),
    };
    const decToes = {
      left: v3(ankles.left.x - 0.11, ankles.left.y - 0.06, ankles.left.z),
      right: v3(ankles.right.x - 0.11, ankles.right.y - 0.06, ankles.right.z),
    };

    // Strictly vertical Smith rail over lower sternum
    const barX = shoulders.left.x - 0.13;
    const barY = lerp(shoulders.left.y + 0.53, shoulders.left.y + 0.19, d);
    const wristsT = pair(barX, barY, 0.33);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.76, -0.34, -0.56), v3(-0.76, -0.34, 0.56));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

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
        footHeels: decHeels,
        footToes: decToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'decline', seatPos: seatCenter, backAngleDeg: -decDeg, seatLength },
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX,
            barY,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(-0.08, 0.72, 0),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.2 Barbell Floor Press (Supine directly on floor, HEAD +X, feet pointing -X, upper arms pause gently on floor!)
  if (arch === 'ex_floor_press_bil') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(-0.22, 0.125, 0);
    const neckBase = v3(pelvis.x + SEG.torso, 0.125, 0);
    const head = v3(neckBase.x + SEG.head, 0.14, 0);
    const shoulders = pair(neckBase.x - 0.05, 0.12, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, 0.115, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.56, 0.06, 0.18);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.15, 1, -0.15));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.15, 1, 0.15));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const barX = lerp(shoulders.left.x - 0.06, shoulders.left.x - 0.16, d);
    const barY = lerp(shoulders.left.y + 0.52, 0.35, d);
    const wristsT = pair(barX, barY, 0.33);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.78, -0.18, -0.58), v3(-0.78, -0.18, 0.58));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(-0.08, 0.36, 0),
        cameraDist: 2.75,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.3 Bench Incline Push-Up (Prone straight plank, HEAD +X, hands planted squarely on static flat bench, feet on floor at -X!)
  if (arch === 'ex_pushup_inclinati_panca') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const anklePos = pair(-0.92, 0.08, 0.15);
    const plankDeg = lerp(42, 24, d); // Clean straight plank pivoting around planted toes/ankles with full lockout -> chest-near-bench ROM!
    const pRad = (plankDeg * Math.PI) / 180;
    const pDir = v3(Math.cos(pRad), Math.sin(pRad), 0);
    const pUp = v3(-Math.sin(pRad), Math.cos(pRad), 0);
    const legLen = SEG.shin + SEG.thigh - 0.004;
    const pelvis = v3(
      anklePos.right.x + pDir.x * legLen + pUp.x * 0.015,
      anklePos.right.y + pDir.y * legLen + pUp.y * 0.015,
      0
    );
    const hips = pair(pelvis.x, pelvis.y, SEG.hipHalfW);
    // Solve exact leg IK from hips to fixed floor ankles so legs form a straight ~173° athletic plank!
    const legL = solveIK3D(hips.left, anklePos.left, SEG.thigh, SEG.shin, v3(-pUp.x, -pUp.y, -0.04));
    const legR = solveIK3D(hips.right, anklePos.right, SEG.thigh, SEG.shin, v3(-pUp.x, -pUp.y, 0.04));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, ankles.left.y + 0.04, ankles.left.z),
      right: v3(ankles.right.x - 0.04, ankles.right.y + 0.04, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.08, 0.015, ankles.left.z),
      right: v3(ankles.right.x + 0.08, 0.015, ankles.right.z),
    };

    const neckBase = add(pelvis, scale(pDir, SEG.torso));
    const head = add(neckBase, scale(pDir, SEG.head));
    const shC = add(pelvis, scale(pDir, SEG.torso - 0.04));
    const shoulders = pair(shC.x, shC.y, SEG.shoulderHalfW);
    // Hands planted squarely on the front edge of the static flat bench (y = benchY + 0.03), chest clears pad cleanly at bottom!
    const wristsT = pair(0.42, benchY + 0.03, 0.26);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.76, 0.28, -0.58), v3(-0.76, 0.28, 0.58));
    const elbowAng = jointAngleDeg(shoulders.right, arms.elbows.right, arms.wrists.right);

    return finalize(
      {
        orientation: 'prone',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.56, benchY, 0), backAngleDeg: 0, seatLength: 0.46 },
        },
        cameraTarget: v3(-0.10, 0.48, 0),
        cameraDist: 2.85,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.4 EZ-Bar Flat Bench Pullover (Supine on flat bench, HEAD +X, feet pointing -X, narrow EZ-bar sweeping overhead!)
  if (arch === 'ex_pullover_bilanciere_ez') {
    stretchFactor = d;
    stretchAtHalf = true;
    const benchY = 0.44;
    const pelvis = v3(-0.22, benchY + 0.12, 0);
    const neckBase = v3(pelvis.x + SEG.torso, benchY + 0.12, 0);
    const head = v3(neckBase.x + SEG.head, benchY + 0.135, 0);
    const shoulders = pair(neckBase.x - 0.05, benchY + 0.11, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, benchY + 0.10, SEG.hipHalfW);
    const ankleTarget = pair(pelvis.x - 0.44, 0.06, 0.20);
    const legL = solveIK3D(hips.left, ankleTarget.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.24));
    const legR = solveIK3D(hips.right, ankleTarget.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.24));
    const knees = { left: legL.mid, right: legR.mid };
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const arcDeg = lerp(94, -8, d);
    const arcRad = (arcDeg * Math.PI) / 180;
    const arcR = 0.54;
    const handX = shoulders.right.x + Math.cos(arcRad) * arcR;
    const handY = shoulders.right.y + Math.sin(arcRad) * arcR;
    const wristsT = pair(handX, handY, 0.16);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.20, -0.35, -0.92), v3(-0.20, -0.35, 0.92));
    const barCenter = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);
    const shAng = jointAngleDeg(hips.right, shoulders.right, arms.elbows.right);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: -0.018,
        thoracicCurveOffsetM: -0.008,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees,
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.0, benchY, 0), backAngleDeg: 0, seatLength: 1.24 },
          barbell: {
            center: barCenter,
            halfLength: 0.62,
            plateRadius: 0.145,
            plateThickness: 0.036,
            style: 'ez',
          },
        },
        cameraTarget: v3(0.12, 0.72, 0),
        cameraDist: 2.85,
      },
      'shoulder',
      shAng
    );
  }

  // 26.5 Seated Low-Cable Rope Row (Seated tall on flat bench facing front low pulley, spreading rope ends wide beside lower ribs!)
  if (arch === 'ex_pulley_cavo_corda_schiena') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.42;
    const pelvis = v3(-0.18, seatY + 0.09, 0);
    const torso = buildUprightTorso(pelvis, lerp(14, 4, d));
    const legs = solveSymmetricLegs(torso.hips, pair(0.28, 0.06, 0.19), v3(0.95, 0.18, 0), 0);

    const wrX = lerp(0.46, -0.02, d);
    const wrY = lerp(0.76, 0.72, d);
    const wrZ = lerp(0.08, 0.27, d);
    const wristsT = pair(wrX, wrY, wrZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.62, -0.68, -0.40), v3(-0.62, -0.68, 0.40));
    const midWr = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);
    const ropeApex = v3(midWr.x + 0.12, midWr.y, 0);
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.46 },
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 1.24,
                z: 0,
                pulleyY: 0.70,
                target: ropeApex,
                attachment: { kind: 'rope', left: arms.wrists.left, right: arms.wrists.right, apex: ropeApex },
              },
            ],
            stackTravelM: 0.40,
          },
        },
        cameraTarget: v3(0.24, 0.78, 0),
        cameraDist: 3.05,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.6 Close-Grip Underhand Lat Pulldown (Seated lat station, narrow supinated grip driving elbows straight down beside ribs!)
  if (arch === 'ex_lat_machine_presa_inversa_stretta') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.44;
    const pelvis = v3(-0.04, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 12);
    const legs = solveSymmetricLegs(torso.hips, pair(0.32, 0.06, 0.19), v3(0.95, 0.18, 0), 0);

    const wrX = lerp(0.10, 0.08, d);
    const wrY = lerp(1.68, 0.98, d);
    const wristsT = pair(wrX, wrY, 0.16);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, -0.88, -0.32), v3(-0.35, -0.88, 0.32));
    const elbowAng = jointAngleDeg(torso.shoulders.right, arms.elbows.right, arms.wrists.right);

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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 0, seatLength: 0.50 },
          machine: {
            kind: 'lat_pulldown',
            towerX: 0.68,
            seatPos: v3(pelvis.x, seatY, 0),
            kneePos: legs.knees.right,
            barLeft: arms.wrists.left,
            barRight: arms.wrists.right,
            pulleyPos: v3(0.10, 2.22, 0),
            handleStyle: 'wide_bar',
          },
        },
        cameraTarget: v3(0.16, 1.06, 0),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.7 Single-Arm Parallel Landmine Row (Facing AWAY from rear landmine pivot at -X so the loaded sleeve arcs naturally up-and-back into the right hip pocket!)
  if (arch === 'ex_rematore_landmine_singolo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.06, 0.76, 0);
    const torso = buildUprightTorso(pelvis, 52, -12);
    const legL = solveIK3D(torso.hips.left, v3(0.42, 0.06, -0.18), SEG.thigh, SEG.shin, v3(1, 0.16, -0.10));
    const legR = solveIK3D(torso.hips.right, v3(-0.02, 0.06, 0.14), SEG.thigh, SEG.shin, v3(1, 0.16, 0.08));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    // Floor landmine pivot BEHIND the athlete (-X) parallel to the torso:
    // As the right hand rows the forward sleeve up, the fixed-radius arc sweeps UP AND BACK directly into the right hip pocket (exact iliac lat line)!
    const pivotPos = v3(-1.26, 0.07, 0.30);
    const barLen = 1.66;
    const barAngRad = (lerp(15, 29, d) * Math.PI) / 180;
    const wrR = v3(
      pivotPos.x + Math.cos(barAngRad) * barLen,
      pivotPos.y + Math.sin(barAngRad) * barLen,
      pivotPos.z
    );
    const armR = solveIK3D(torso.shoulders.right, wrR, SEG.upperArm, SEG.forearm, v3(-0.74, 0.44, 0.50));

    // Left forearm/hand braced cleanly on front left thigh
    const wrL = v3(legL.mid.x - 0.04, legL.mid.y + 0.08, legL.mid.z);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.30, 0.25, -0.92));
    const elbowAng = jointAngleDeg(torso.shoulders.right, armR.mid, armR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: armR.mid },
        wrists: { left: armL.end, right: armR.end },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'meadows_landmine',
            pivotPos,
            gripPos: armR.end,
          },
        },
        cameraTarget: v3(-0.18, 0.78, 0.10),
        cameraDist: 3.35,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.8 Seated Neutral-Grip Dumbbell Overhead Press (80° upright bench, parallel neutral palms, pure FK vertical forearm stacking <= 6°!)
  if (arch === 'ex_lento_manubri_presa_neutra_seduto') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const seatY = 0.44;
    const pelvis = v3(-0.08, seatY + 0.09, 0);
    const torso = buildBenchTorso(pelvis, 10);
    const legs = solveSymmetricLegs(torso.hips, pair(0.32, 0.06, 0.21), v3(0.95, 0.18, 0), 0);

    const shR = torso.shoulders.right;
    const elZ = lerp(0.24, 0.23, d);
    const elX = shR.x + lerp(0.23, 0.06, d);
    const elY = shR.y + lerp(-0.15, 0.24, d);
    const uDirR = norm(v3(elX - shR.x, elY - shR.y, elZ - shR.z));
    const uDirL = v3(uDirR.x, uDirR.y, -uDirR.z);
    const fixedElL = add(torso.shoulders.left, scale(uDirL, SEG.upperArm));
    const fixedElR = add(shR, scale(uDirR, SEG.upperArm));
    const fDirR = norm(v3(lerp(0.02, -0.02, d), 0.998, -0.02));
    const fDirL = v3(fDirR.x, fDirR.y, -fDirR.z);
    const wrL = add(fixedElL, scale(fDirL, SEG.forearm));
    const wrR = add(fixedElR, scale(fDirR, SEG.forearm));
    const elbowAng = jointAngleDeg(shR, fixedElR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: { left: fixedElL, right: fixedElR },
        wrists: { left: wrL, right: wrR },
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 0, -1),
        apparatus: {
          bench: { kind: 'incline', seatPos: v3(pelvis.x, seatY, 0), backAngleDeg: 80, seatLength: 0.44 },
          dumbbells: { left: wrL, right: wrR, axis: 'x' },
        },
        cameraTarget: v3(0.04, 1.06, 0),
        cameraDist: 3.00,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.9 Alternating Dumbbell Front Raise (Right arm raises p in [0..0.5], Left arm raises p in [0.5..1.0], strict upright torso!)
  if (arch === 'ex_alzate_frontali_alternato_man') {
    const dR = wrapped < 0.5 ? cycleDepth(wrapped * 2) : 0;
    const dL = wrapped >= 0.5 ? cycleDepth((wrapped - 0.5) * 2) : 0;
    stretchFactor = 1 - Math.max(dR, dL);
    stretchAtHalf = false;
    const pelvis = v3(0, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 2);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.17), v3(1, 0.15, 0), 0);

    const reach = 0.535;
    const angR = (lerp(-78, 4, dR) * Math.PI) / 180;
    const angL = (lerp(-78, 4, dL) * Math.PI) / 180;
    const wrRTarget = v3(
      torso.shoulders.right.x + Math.cos(angR) * reach + 0.04,
      torso.shoulders.right.y + Math.sin(angR) * reach,
      lerp(0.23, 0.16, dR)
    );
    const wrLTarget = v3(
      torso.shoulders.left.x + Math.cos(angL) * reach + 0.04,
      torso.shoulders.left.y + Math.sin(angL) * reach,
      -lerp(0.23, 0.16, dL)
    );
    const armL = solveIK3D(torso.shoulders.left, wrLTarget, SEG.upperArm, SEG.forearm, v3(-0.20, -0.55, -0.80));
    const armR = solveIK3D(torso.shoulders.right, wrRTarget, SEG.upperArm, SEG.forearm, v3(-0.20, -0.55, 0.80));
    const shAng = Math.round(lerp(12, 92, Math.max(dR, dL)));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: armR.mid },
        wrists: { left: armL.end, right: armR.end },
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, -1, 0),
        apparatus: {
          dumbbells: { left: armL.end, right: armR.end, axis: 'z' },
        },
        cameraTarget: v3(0.14, 1.02, 0),
        cameraDist: 2.95,
      },
      'shoulder',
      shAng
    );
  }

  // 26.10 Dual Low-Cable Lateral Raise (Standing between twin low towers, cables cleanly clear in front of hips!)
  if (arch === 'ex_alzate_laterali_cavo_incrociato') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.14, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 5);
    const legs = solveSymmetricLegs(torso.hips, pair(0.14, 0.06, 0.16), v3(1, 0.15, 0), 0);

    const shX = torso.shoulders.right.x;
    const shY = torso.shoulders.right.y;
    const abdRad = (lerp(16, 86, d) * Math.PI) / 180;
    const reach = 0.525;
    // Cross-body dual low-cable lateral raise: cables cross cleanly IN FRONT (+X) of thighs from opposite pulleys so tension is strictly monotonic!
    const wrX = shX + lerp(0.22, 0.16, d);
    const wrY = shY - Math.cos(abdRad) * reach;
    const wrZ = 0.08 + Math.sin(abdRad) * reach * 0.94;
    const wristsT = pair(wrX, wrY, wrZ);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.35, 0.25, -0.90), v3(-0.35, 0.25, 0.90));
    const abdDeg = Math.round(lerp(16, 86, d));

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
        palmDir: v3(0, -1, 0),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: 0.44,
                z: -0.96,
                pulleyY: 0.22,
                target: arms.wrists.right,
                attachment: { kind: 'd_handle', left: arms.wrists.right, right: arms.wrists.right },
              },
              {
                x: 0.44,
                z: 0.96,
                pulleyY: 0.22,
                target: arms.wrists.left,
                attachment: { kind: 'd_handle', left: arms.wrists.left, right: arms.wrists.left },
              },
            ],
            stackTravelM: 0.44,
          },
        },
        cameraTarget: v3(0.22, 1.00, 0),
        cameraDist: 3.30,
      },
      'shoulder',
      abdDeg
    );
  }

  // 26.11 Behind-the-Back Barbell Shrug (Standing upright, straight arms holding barbell cleanly behind glutes, pure scapular elevation!)
  if (arch === 'ex_shrug_bilanciere_dietro') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.85, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.17), v3(1, 0.15, 0), 0);

    const shrugLift = lerp(0, 0.08, d);
    const shoulders = {
      left: v3(torso.shoulders.left.x - lerp(0, 0.015, d), torso.shoulders.left.y + shrugLift, torso.shoulders.left.z),
      right: v3(torso.shoulders.right.x - lerp(0, 0.015, d), torso.shoulders.right.y + shrugLift, torso.shoulders.right.z),
    };
    const barX = -0.175;
    const barY = shoulders.right.y - 0.535;
    const wristsT = pair(barX, barY, 0.26);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, -0.20, -0.92), v3(-0.35, -0.20, 0.92));
    const shrugDeg = Math.round(lerp(0, 18, d));

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.008,
        thoracicCurveOffsetM: -0.005,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(-0.04, 0.96, 0),
        cameraDist: 2.95,
      },
      'shoulder',
      shrugDeg
    );
  }

  // 26.12 Smith Machine Front Squat (Bar resting cleanly on anterior deltoids, high elbows, constant vertical Smith rail, upright quad squat!)
  if (arch === 'ex_front_squat_smith') {
    stretchFactor = d;
    stretchAtHalf = true;
    const barX = 0.10;
    const leanDeg = lerp(4, 14, d);
    const pelvisY = lerp(0.84, 0.44, d);
    const tmpTorso = buildUprightTorso(v3(0, pelvisY, 0), leanDeg);
    const pelvisX = barX - (tmpTorso.shoulders.right.x + 0.105);
    const pelvis = v3(pelvisX, pelvisY, 0);
    const torso = buildUprightTorso(pelvis, leanDeg);
    const legs = solveSymmetricLegs(torso.hips, pair(0.14, 0.06, 0.21), v3(1, 0.16, 0), 0);

    // Strictly constant Smith barX (0.0mm horizontal drift!) resting cleanly on anterior delts with open ~46° front-rack elbows!
    const barPos = v3(barX, torso.shoulders.right.y + 0.015, 0);
    const wristsT = pair(barX + 0.015, barPos.y + 0.01, 0.28);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.95, -0.15, -0.28), v3(0.95, -0.15, 0.28));
    const kneeAng = jointAngleDeg(torso.hips.right, legs.knees.right, legs.ankles.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        ...legs,
        palmDir: v3(0, 1, 0),
        apparatus: {
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
          machine: {
            kind: 'smith_machine',
            barX: barPos.x,
            barY: barPos.y,
            rackWidth: 1.24,
          },
        },
        cameraTarget: v3(0.04, 0.80, 0),
        cameraDist: 3.05,
      },
      'knee',
      kneeAng
    );
  }

  // 26.13 Barbell Forward Lunge (Barbell across upper traps, right foot stepping forward cleanly into deep lunge & driving back!)
  if (arch === 'ex_affondi_camminati_bil') {
    stretchFactor = d;
    stretchAtHalf = true;
    const leanDeg = lerp(5, 16, d);
    const leanRad = (leanDeg * Math.PI) / 180;
    const pelvis = v3(lerp(0.0, 0.12, d), lerp(0.84, 0.49, d), 0);
    const torso = buildUprightTorso(pelvis, leanDeg);

    const frontAnkleX = lerp(0.10, 0.44, d);
    const legR = solveIK3D(torso.hips.right, v3(frontAnkleX, 0.06, 0.17), SEG.thigh, SEG.shin, v3(1, 0.16, 0.12));
    const rearAnkleY = lerp(0.06, 0.12, d);
    const legL = solveIK3D(torso.hips.left, v3(-0.34, rearAnkleY, -0.17), SEG.thigh, SEG.shin, v3(0.75, -0.65, -0.10));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.03, Math.max(0.01, ankles.left.y - 0.03), ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.08, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    const dorsalOffX = -Math.cos(leanRad) * 0.105;
    const dorsalOffY = Math.sin(leanRad) * 0.105 - 0.02;
    const barPos = v3(torso.neckBase.x + dorsalOffX, torso.neckBase.y + dorsalOffY, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
    const kneeAng = jointAngleDeg(torso.hips.right, legR.mid, legR.end);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.06, 0.78, 0),
        cameraDist: 3.05,
      },
      'knee',
      kneeAng
    );
  }

  // 26.14 Barbell Box Step-Up (Working right foot planted on static 36cm front box, barbell across upper traps!)
  if (arch === 'ex_step_up_bilanciere') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const boxY = 0.36;
    const leanDeg = lerp(20, 4, d);
    const leanRad = (leanDeg * Math.PI) / 180;
    const pelvis = v3(lerp(0.02, 0.32, d), lerp(0.78, 1.20, d), 0);
    const torso = buildUprightTorso(pelvis, leanDeg);
    const frontAnkle = v3(0.35, boxY + 0.06, 0.14);
    const liftT = clamp(d * 1.45, 0, 1);
    const liftEase = 1 - Math.pow(1 - liftT, 2.2);
    const fwdEase = Math.pow(d, 1.35);
    const backAnkle = v3(
      lerp(-0.22, 0.28, fwdEase),
      lerp(0.06, boxY + 0.06, liftEase) + Math.sin(d * Math.PI) * 0.08,
      -0.14
    );
    const legR = solveIK3D(torso.hips.right, frontAnkle, SEG.thigh, SEG.shin, v3(1, 0.15, 0.24));
    const legL = solveIK3D(torso.hips.left, backAnkle, SEG.thigh, SEG.shin, v3(0.85, 0.25, -0.24));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels: BilateralPair = {
      left: v3(ankles.left.x - 0.04, Math.max(0.01, ankles.left.y - 0.05), ankles.left.z),
      right: v3(ankles.right.x - 0.04, boxY + 0.01, ankles.right.z),
    };
    const footToes: BilateralPair = {
      left: v3(ankles.left.x + 0.12, Math.max(0.01, ankles.left.y - 0.05), ankles.left.z),
      right: v3(ankles.right.x + 0.12, boxY + 0.01, ankles.right.z),
    };

    const dorsalOffX = -Math.cos(leanRad) * 0.105;
    const dorsalOffY = Math.sin(leanRad) * 0.105 - 0.02;
    const barPos = v3(torso.neckBase.x + dorsalOffX, torso.neckBase.y + dorsalOffY, 0);
    const wristsT = pair(barPos.x, barPos.y, 0.34);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.55, -0.65, -0.5), v3(-0.55, -0.65, 0.5));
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
        palmDir: v3(-1, 0, 0),
        apparatus: {
          bench: { kind: 'flat', seatPos: v3(0.37, boxY, 0), backAngleDeg: 0, seatLength: 0.32 },
          barbell: {
            center: barPos,
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(0.16, 0.92, 0),
        cameraDist: 3.05,
      },
      'knee',
      kneeAng
    );
  }

  // 26.15 Barbell Single-Leg Romanian Deadlift (Standing on right leg, left counterbalance leg extending back, barbell tracking close down right shin!)
  if (arch === 'ex_stacco_rumeno_unilaterale_bil') {
    stretchFactor = d;
    stretchAtHalf = true;
    const pelvis = v3(lerp(0.0, -0.14, d), lerp(0.84, 0.78, d), 0);
    const torso = buildUprightTorso(pelvis, lerp(6, 62, d), lerp(0, -14, d));
    const legR = solveIK3D(torso.hips.right, v3(0.02, 0.06, 0.14), SEG.thigh, SEG.shin, v3(1, 0.14, 0.06));

    const thLRad = (lerp(-98, -152, d) * Math.PI) / 180;
    const shLRad = (lerp(-116, -162, d) * Math.PI) / 180;
    const kneeL = v3(torso.hips.left.x + Math.cos(thLRad) * SEG.thigh, torso.hips.left.y + Math.sin(thLRad) * SEG.thigh, -0.14);
    const shLDir = v3(Math.cos(shLRad), Math.sin(shLRad), 0);
    const shLAnt = v3(-shLDir.y, shLDir.x, 0);
    const ankleL = v3(kneeL.x + shLDir.x * SEG.shin, kneeL.y + shLDir.y * SEG.shin, -0.14);
    const heelL = v3(ankleL.x - shLAnt.x * 0.03, ankleL.y - shLAnt.y * 0.03, -0.14);
    const toeL = v3(ankleL.x + shLDir.x * 0.03 + shLAnt.x * 0.11, ankleL.y + shLDir.y * 0.03 + shLAnt.y * 0.11, -0.14);

    const barX = torso.shoulders.right.x + lerp(0.11, 0.02, d);
    const barY = torso.shoulders.right.y - 0.535;
    const wristsT = pair(barX, barY, 0.27);
    const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(-0.30, -0.20, -0.92), v3(-0.30, -0.20, 0.92));
    const hipAng = jointAngleDeg(torso.neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.012,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips: torso.hips,
        knees: { left: kneeL, right: legR.mid },
        ankles: { left: ankleL, right: legR.end },
        footHeels: { left: heelL, right: v3(legR.end.x - 0.04, 0.01, legR.end.z) },
        footToes: { left: toeL, right: v3(legR.end.x + 0.12, 0.01, legR.end.z) },
        palmDir: v3(-1, 0, 0),
        apparatus: {
          barbell: {
            center: v3(barX, barY, 0),
            halfLength: 0.96,
            plateRadius: 0.21,
            plateThickness: 0.048,
          },
        },
        cameraTarget: v3(-0.08, 0.78, 0),
        cameraDist: 3.05,
      },
      'hip',
      hipAng
    );
  }

  // 26.16 Dumbbell Bench Hip Thrust (Low-to-high glute bridge on stationary hip_thrust bench, heavy dumbbell across hip crease!)
  if (arch === 'ex_hip_thrust_manubrio') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const benchTopY = 0.44;
    const scapPivot = v3(0.28, benchTopY + 0.08, 0);
    const pelvisY = lerp(0.18, benchTopY + 0.06, d);
    const pelvisX = scapPivot.x - Math.sqrt(Math.max(0.05, SEG.torso * SEG.torso - (scapPivot.y - pelvisY) ** 2));
    const pelvis = v3(pelvisX, pelvisY, 0);
    const neckBase = v3(scapPivot.x + 0.06, scapPivot.y + lerp(0.06, 0.01, d), 0);
    const head = v3(neckBase.x + 0.16, neckBase.y + lerp(0.14, 0.06, d), 0);
    const shoulders = pair(scapPivot.x - 0.02, scapPivot.y, SEG.shoulderHalfW);
    const hips = pair(pelvis.x - 0.03, pelvis.y - 0.01, SEG.hipHalfW);

    const fixedFootX = scapPivot.x - SEG.torso - 0.40;
    const anklesBase = pair(fixedFootX, 0.06, 0.17);
    const legL = solveIK3D(hips.left, anklesBase.left, SEG.thigh, SEG.shin, v3(-0.35, 1, -0.22));
    const legR = solveIK3D(hips.right, anklesBase.right, SEG.thigh, SEG.shin, v3(-0.35, 1, 0.22));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x + 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x - 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.12, 0.01, ankles.right.z),
    };

    const dbPos = v3(pelvis.x - 0.02, Math.max(0.26, pelvis.y + 0.14), 0);
    const wristsT = pair(dbPos.x, dbPos.y, 0.14);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(0.3, -0.2, -0.9), v3(0.3, -0.2, 0.9));
    const hipAng = jointAngleDeg(neckBase, pelvis, legR.mid);

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lerp(0.015, 0.0, d),
        thoracicCurveOffsetM: 0.0,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, -1, 0),
        apparatus: {
          bench: { kind: 'hip_thrust', seatPos: v3(0.56, benchTopY, 0), backAngleDeg: 0, seatLength: 0.56 },
          dumbbells: { left: dbPos, right: v3(99, 99, 99), axis: 'z' },
        },
        cameraTarget: v3(-0.08, 0.52, 0),
        cameraDist: 2.85,
      },
      'hip',
      hipAng
    );
  }

  // 26.17 Seated Dumbbell Calf Raise (Seated flush on flat bench, forefeet on raised calfBlock, twin dumbbells held squarely atop distal thighs/knees!)
  if (arch === 'ex_calf_raise_seduto_manubri') {
    stretchFactor = d;
    stretchAtHalf = true;
    const blockH = 0.14;
    const seatY = 0.52;
    const pelvis = v3(-0.14, seatY + 0.08, 0);
    const torso = buildBenchTorso(pelvis, 4);
    const scDz = 0.16 - SEG.hipHalfW;
    const scThighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - scDz * scDz);
    const thighRad = (lerp(10, -10, d) * Math.PI) / 180;
    const knees = pair(
      torso.hips.right.x + Math.cos(thighRad) * scThighPlanar,
      torso.hips.right.y + Math.sin(thighRad) * scThighPlanar,
      0.16
    );
    const shinDy = Math.sqrt(SEG.shin * SEG.shin - 0.02 * 0.02);
    const ankles = pair(knees.right.x - 0.02, knees.right.y - shinDy, 0.16);
    const heels = pair(ankles.right.x - 0.07, ankles.right.y - 0.05, 0.16);
    const toes = pair(ankles.right.x + 0.09, blockH + 0.02, 0.16);

    const wristsT = pair(knees.left.x - 0.02, knees.left.y + 0.11, 0.18);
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
          dumbbells: { left: arms.wrists.left, right: arms.wrists.right, axis: 'x' },
        },
        cameraTarget: v3(0.08, 0.56, 0),
        cameraDist: 2.55,
      },
      'ankle',
      ankleAng
    );
  }

  // 26.18 Standing EZ-Bar Biceps Curl (Standing upright, elbows pinned at ribs, ergonomic semi-supinated EZ-bar curling 162° -> 48°!)
  if (arch === 'ex_curl_bilanciere_ez') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0, 0.86, 0);
    const torso = buildUprightTorso(pelvis, 3);
    const legs = solveSymmetricLegs(torso.hips, pair(0, 0.06, 0.16), v3(1, 0.15, 0), 0);

    const upperAngleDeg = -88;
    const uRad = (upperAngleDeg * Math.PI) / 180;
    const elbowOff = v3(Math.cos(uRad) * SEG.upperArm, Math.sin(uRad) * SEG.upperArm, 0);
    const elbows = {
      left: add(torso.shoulders.left, v3(elbowOff.x, elbowOff.y, -0.015)),
      right: add(torso.shoulders.right, v3(elbowOff.x, elbowOff.y, 0.015)),
    };
    const fRad = (lerp(upperAngleDeg + 14, upperAngleDeg + 130, d) * Math.PI) / 180;
    const foreOff = v3(Math.cos(fRad) * SEG.forearm, Math.sin(fRad) * SEG.forearm, 0);
    const wrists = {
      left: add(elbows.left, foreOff),
      right: add(elbows.right, foreOff),
    };
    const barCenter = v3((wrists.left.x + wrists.right.x) * 0.5, (wrists.left.y + wrists.right.y) * 0.5, 0);
    const elbowAng = jointAngleDeg(torso.shoulders.right, elbows.right, wrists.right);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.006,
        shoulders: torso.shoulders,
        elbows,
        wrists,
        hips: torso.hips,
        ...legs,
        palmDir: norm(v3(0.905, 0, -0.425)),
        apparatus: {
          barbell: {
            center: barCenter,
            halfLength: 0.62,
            plateRadius: 0.145,
            plateThickness: 0.036,
            style: 'ez',
          },
        },
        cameraTarget: v3(0.06, 1.02, 0),
        cameraDist: 2.75,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.19 Single-Arm Overhead Cable Triceps Extension (Staggered stance facing away from mid-height rear pulley, right upper arm fixed overhead extending 54° -> 164°!)
  if (arch === 'ex_estensioni_tricipiti_cavo_sopra_testa_singolo') {
    stretchFactor = 1 - d;
    stretchAtHalf = false;
    const pelvis = v3(0.04, 0.84, 0);
    const torso = buildUprightTorso(pelvis, 14);
    const legL = solveIK3D(torso.hips.left, v3(0.24, 0.06, -0.17), SEG.thigh, SEG.shin, v3(1, 0.14, -0.08));
    const legR = solveIK3D(torso.hips.right, v3(-0.14, 0.06, 0.17), SEG.thigh, SEG.shin, v3(1, 0.14, 0.08));
    const ankles = { left: legL.end, right: legR.end };
    const footHeels = {
      left: v3(ankles.left.x - 0.04, 0.01, ankles.left.z),
      right: v3(ankles.right.x - 0.04, 0.01, ankles.right.z),
    };
    const footToes = {
      left: v3(ankles.left.x + 0.12, 0.01, ankles.left.z),
      right: v3(ankles.right.x + 0.12, 0.01, ankles.right.z),
    };

    const shR = torso.shoulders.right;
    const uDirR = norm(v3(0.56, 0.80, 0.22));
    const elR = add(shR, scale(uDirR, SEG.upperArm));
    // Forearm extends cleanly from stretched behind-ear (+180°) forward-upward to lockout (+48°), staying clear of head on the right side (z = +0.25)!
    const fAngRad = (lerp(178, 52, d) * Math.PI) / 180;
    const fDirR = norm(v3(Math.cos(fAngRad), Math.sin(fAngRad), 0.04));
    const wrR = add(elR, scale(fDirR, SEG.forearm));

    const wrL = v3(torso.hips.left.x + 0.03, torso.hips.left.y + 0.03, -0.25);
    const armL = solveIK3D(torso.shoulders.left, wrL, SEG.upperArm, SEG.forearm, v3(-0.25, -0.35, -0.90));
    const elbowAng = jointAngleDeg(shR, elR, wrR);

    return finalize(
      {
        orientation: 'upright',
        pelvisCenter: pelvis,
        neckBase: torso.neckBase,
        head: torso.head,
        lumbarCurveOffsetM: -0.01,
        thoracicCurveOffsetM: -0.005,
        shoulders: torso.shoulders,
        elbows: { left: armL.mid, right: elR },
        wrists: { left: armL.end, right: wrR },
        hips: torso.hips,
        knees: { left: legL.mid, right: legR.mid },
        ankles,
        footHeels,
        footToes,
        palmDir: v3(0, 0, -1),
        apparatus: {
          machine: {
            kind: 'cable_towers',
            towers: [
              {
                x: -0.92,
                z: 0.26,
                pulleyY: 0.96,
                target: wrR,
                attachment: { kind: 'd_handle', left: wrR, right: wrR },
              },
            ],
            stackTravelM: 0.36,
          },
        },
        cameraTarget: v3(-0.14, 1.06, 0.08),
        cameraDist: 3.15,
      },
      'elbow',
      elbowAng
    );
  }

  // 26.20 Controlled Floor Bicycle Crunch (Supine on mat, HEAD +X, lumbar flat on floor, realistic shallow upper-back C-curl, smooth alternating cycling legs!)
  if (arch === 'ex_bicycle_crunch_corpo') {
    const isSecondHalf = wrapped >= 0.5;
    const subPhase = isSecondHalf ? (wrapped - 0.5) * 2 : wrapped * 2;
    const ext = cycleDepth(subPhase);
    const extR = isSecondHalf ? 0 : ext;
    const extL = isSecondHalf ? ext : 0;
    const peak = Math.max(extR, extL);
    stretchFactor = 1 - peak;
    stretchAtHalf = false;

    const pelvis = v3(0.0, 0.11, 0);
    const hips = pair(pelvis.x - 0.02, pelvis.y, SEG.hipHalfW);

    // Realistic shallow thoracic C-curl (lumbar stays glued to floor, shoulder blades peel gently up 14-16 cm)
    const torsoPitchRad = (lerp(12, 22, peak) * Math.PI) / 180;
    const chordLen = lerp(SEG.torso * 0.92, SEG.torso * 0.86, peak);
    const tDir = v3(Math.cos(torsoPitchRad), Math.sin(torsoPitchRad), 0);
    const tAnt = v3(-Math.sin(torsoPitchRad), Math.cos(torsoPitchRad), 0);
    const neckBase = add(pelvis, scale(tDir, chordLen));
    const lumbarCurv = lerp(0.035, 0.072, peak);
    const thoracicCurv = lerp(0.075, 0.140, peak);
    const spineTopOff = lumbarCurv * 0.76 + thoracicCurv * 0.3;
    const spineTop = sub(add(pelvis, scale(tDir, chordLen * 0.59)), scale(tAnt, spineTopOff));
    const shBase = add(spineTop, scale(sub(neckBase, spineTop), 0.82));
    // Subtle realistic oblique thoracic rotation so opposite shoulder curls toward the raised knee while lumbar stays flat!
    const twist = extR - extL;
    const shoulders = {
      left: v3(shBase.x - twist * 0.035, shBase.y + Math.max(0, -twist) * 0.025, -SEG.shoulderHalfW),
      right: v3(shBase.x + twist * 0.035, shBase.y + Math.max(0, twist) * 0.025, SEG.shoulderHalfW),
    };
    const headPitchRad = (lerp(24, 48, peak) * Math.PI) / 180;
    const head = add(neckBase, v3(Math.cos(headPitchRad) * SEG.head, Math.sin(headPitchRad) * SEG.head, 0));

    // Smooth alternating cycling legs: tucked leg pulls knee cleanly above chest (82°), extended leg stretches out at ~148° (~32° above floor)
    const buildCycleLeg = (hip: Vec3, e: number, tuck: number, z: number) => {
      const thDeg = lerp(94, 152, e) - tuck * 16; // 94° tabletop -> 152° extended, or 78° tucked
      const shDeg = lerp(190, 166, e) - tuck * 12; // always continuous supine shin normal (+Y)!
      const thR = (thDeg * Math.PI) / 180;
      const shR = (shDeg * Math.PI) / 180;
      const knee = v3(hip.x + Math.cos(thR) * SEG.thigh, hip.y + Math.sin(thR) * SEG.thigh, z);
      const sDir = v3(Math.cos(shR), Math.sin(shR), 0);
      const sAnt = v3(Math.sin(shR), -Math.cos(shR), 0);
      const ankle = v3(knee.x + sDir.x * SEG.shin, knee.y + sDir.y * SEG.shin, z);
      const heel = v3(ankle.x - sAnt.x * 0.03, ankle.y - sAnt.y * 0.03, z);
      const toe = v3(ankle.x + sDir.x * 0.04 + sAnt.x * 0.11, ankle.y + sDir.y * 0.04 + sAnt.y * 0.11, z);
      return { knee, ankle, heel, toe };
    };
    const lLeg = buildCycleLeg(hips.left, extL, extR, -0.14);
    const rLeg = buildCycleLeg(hips.right, extR, extL, 0.14);

    // Fingertips resting lightly at temples with open elbows
    const wristsT = pair(head.x - 0.03, head.y + 0.02, 0.14);
    const arms = solveSymmetricArms(shoulders, wristsT, v3(-0.35, 0.35, -0.86), v3(-0.35, 0.35, 0.86));
    const hipAng = Math.round(lerp(94, 152, peak));

    return finalize(
      {
        orientation: 'supine',
        pelvisCenter: pelvis,
        neckBase,
        head,
        lumbarCurveOffsetM: lumbarCurv,
        thoracicCurveOffsetM: thoracicCurv,
        shoulders,
        elbows: arms.elbows,
        wrists: arms.wrists,
        hips,
        knees: { left: lLeg.knee, right: rLeg.knee },
        ankles: { left: lLeg.ankle, right: rLeg.ankle },
        footHeels: { left: lLeg.heel, right: rLeg.heel },
        footToes: { left: lLeg.toe, right: rLeg.toe },
        palmDir: v3(0, 0, -1),
        apparatus: {},
        cameraTarget: v3(0.0, 0.34, 0),
        cameraDist: 2.65,
      },
      'hip',
      hipAng
    );
  }

  // Cable Crunch (Kneeling Seated-on-Heels True Spinal Flexion / C-Curl + High Cable Tower)
  // Sitting glutes firmly back onto the heels locks the pelvis and prevents hip rocking for pure ab C-flexion!
  stretchFactor = 1 - d;
  stretchAtHalf = false;
  const ccStanceZ = 0.14;
  const knees = pair(0.06, 0.075, ccStanceZ);
  const ankles = pair(knees.right.x - SEG.shin, 0.06, ccStanceZ);
  const heels = pair(ankles.right.x - 0.03, 0.095, ccStanceZ);
  const toes = pair(ankles.right.x - 0.08, 0.015, ccStanceZ);
  // Exact FK thigh from knees back-up to hips resting directly over the heels (~38° knee flexion, zero pelvis sway!)
  const ccDz = ccStanceZ - SEG.hipHalfW;
  const ccThighPlanar = Math.sqrt(SEG.thigh * SEG.thigh - ccDz * ccDz);
  const ccThighRad = (144 * Math.PI) / 180;
  const ccHipX = knees.right.x + Math.cos(ccThighRad) * ccThighPlanar;
  const ccHipY = knees.right.y + Math.sin(ccThighRad) * ccThighPlanar;
  const pelvis = v3(ccHipX, ccHipY + 0.03, 0);
  // Anchored pelvis stays 100% still while the LUMBAR + THORACIC spine curls deeply into a C-shape toward knees!
  const leanDeg = lerp(10, 44, d);
  const torso = buildUprightTorso(pelvis, leanDeg, lerp(0, 58, d));
  const wristsT = pair(torso.head.x + 0.01, torso.head.y - 0.05, 0.15);
  const arms = solveSymmetricArms(torso.shoulders, wristsT, v3(0.75, -0.50, -0.42), v3(0.75, -0.50, 0.42));
  const spineAng = Math.round(lerp(172, 98, d));
  const crunchMid = v3((arms.wrists.left.x + arms.wrists.right.x) * 0.5, (arms.wrists.left.y + arms.wrists.right.y) * 0.5, 0);

  return finalize(
    {
      orientation: 'upright',
      pelvisCenter: pelvis,
      neckBase: torso.neckBase,
      head: torso.head,
      lumbarCurveOffsetM: lerp(0.0, 0.125, d),
      thoracicCurveOffsetM: lerp(0.0, 0.165, d),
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
              x: -0.92,
              z: 0,
              pulleyY: 2.02,
              target: add(crunchMid, v3(-0.08, 0.19, 0)),
              attachment: {
                kind: 'rope',
                left: arms.wrists.left,
                right: arms.wrists.right,
                apex: add(crunchMid, v3(-0.08, 0.19, 0)),
              },
            },
          ],
        },
      },
      cameraTarget: v3(-0.14, 0.68, 0),
      cameraDist: 2.75,
    },
    'spine',
    spineAng
  );
}
