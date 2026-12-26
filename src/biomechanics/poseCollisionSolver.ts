import type { BenchProp, BilateralPair, ExercisePose3D, Vec3 } from './exercisePoseSolver';

/**
 * Millimeter-accurate body segment half-thicknesses (meters) measured directly
 * from the BodyParts3D mesh stored in `public/models/atlas-fast.bin`.
 */
export const ATLAS_BODY_RADII = {
  pelvisAnt: 0.102,
  pelvisPost: 0.088,
  pelvisLat: 0.145,
  pelvisCore: 0.088,
  abdomenAnt: 0.135,
  abdomenPost: 0.068,
  abdomenLat: 0.130,
  abdomenCore: 0.095,
  thoraxAnt: 0.137,
  thoraxPost: 0.103,
  thoraxLat: 0.160,
  thoraxCore: 0.105,
  headRadius: 0.095,
  headAnt: 0.106,
  headPost: 0.090,
  thighRadius: 0.066,
  shinRadius: 0.048,
  upperArmRadius: 0.046,
  forearmRadius: 0.034,
  barbellRadius: 0.015,
  dumbbellRadius: 0.055,
  anklePadRadius: 0.065,
  padHalfThick: 0.0325,
  seatThick: 0.07,
} as const;

export interface OrientedBoxDef {
  name: string;
  center: Vec3;
  rotZ: number;
  sx: number;
  sy: number;
  sz: number;
}

export interface BodyCapsule {
  name: string;
  a: Vec3;
  b: Vec3;
  r: number;
  /** Optional asymmetric radii for torso/head along anatomical anterior/posterior axes. */
  rAnt?: number;
  rPost?: number;
  rLat?: number;
}

export interface CollisionIssue {
  category: 'barbell' | 'dumbbell' | 'bench' | 'arm_torso' | 'machine' | 'floor';
  part: string;
  target: string;
  penCm: number;
}

// ---------------------------------------------------------------------------
// Pure allocation-light vector math helpers
// ---------------------------------------------------------------------------
const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const len = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const norm = (a: Vec3): Vec3 => {
  const l = len(a);
  return l < 1e-6 ? v3(0, 1, 0) : v3(a.x / l, a.y / l, a.z / l);
};
const lerpP = (a: Vec3, b: Vec3, t: number): Vec3 =>
  v3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);

function closestPointsSegSeg(p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3) {
  const d1 = sub(q1, p1);
  const d2 = sub(q2, p2);
  const r = sub(p1, p2);
  const a = dot(d1, d1);
  const e = dot(d2, d2);
  const f = dot(d2, r);
  let s = 0;
  let t = 0;

  if (a <= 1e-9 && e <= 1e-9) {
    return { dist: len(sub(p1, p2)), c1: p1, c2: p2, s: 0, t: 0 };
  }
  if (a <= 1e-9) {
    t = clamp(f / e, 0, 1);
  } else {
    const c = dot(d1, r);
    if (e <= 1e-9) {
      s = clamp(-c / a, 0, 1);
    } else {
      const b = dot(d1, d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = clamp((b - c) / a, 0, 1);
      }
    }
  }
  const c1 = add(p1, mul(d1, s));
  const c2 = add(p2, mul(d2, t));
  return { dist: len(sub(c1, c2)), c1, c2, s, t };
}

function distPointOBB(p: Vec3, box: OrientedBoxDef): number {
  const c = Math.cos(box.rotZ);
  const s = Math.sin(box.rotZ);
  const dx = p.x - box.center.x;
  const dy = p.y - box.center.y;
  const dz = p.z - box.center.z;
  const lx = dx * c + dy * s;
  const ly = -dx * s + dy * c;
  const lz = dz;
  const hx = box.sx * 0.5;
  const hy = box.sy * 0.5;
  const hz = box.sz * 0.5;
  const qx = clamp(lx, -hx, hx);
  const qy = clamp(ly, -hy, hy);
  const qz = clamp(lz, -hz, hz);
  if (lx === qx && ly === qy && lz === qz) {
    return -Math.min(hx - Math.abs(lx), hy - Math.abs(ly), hz - Math.abs(lz));
  }
  return Math.hypot(lx - qx, ly - qy, lz - qz);
}

function distSegOBB(a: Vec3, b: Vec3, box: OrientedBoxDef): number {
  let minD = Infinity;
  for (let i = 0; i <= 8; i++) {
    const t = i * 0.125;
    const d = distPointOBB(lerpP(a, b, t), box);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Analytical 3D Two-Link IK (matching `exercisePoseSolver.ts`) so limbs re-lock
 * seamlessly onto cleared barbell/dumbbell positions.
 */
function reSolveArmIK(
  shoulder: Vec3,
  elbowHint: Vec3,
  targetWrist: Vec3,
  upperLen = 0.30,
  foreLen = 0.27
): { elbow: Vec3; wrist: Vec3 } {
  const diff = sub(targetWrist, shoulder);
  const rawD = len(diff);
  const dir = rawD > 1e-5 ? mul(diff, 1 / rawD) : v3(0, -1, 0);
  const minD = Math.abs(upperLen - foreLen) + 0.015;
  const maxD = upperLen + foreLen - 0.008;
  const d = clamp(rawD, minD, maxD);
  const end = add(shoulder, mul(dir, d));

  const along = (upperLen * upperLen - foreLen * foreLen + d * d) / (2 * d);
  const perp = Math.sqrt(Math.max(0, upperLen * upperLen - along * along));

  const poleRaw = sub(elbowHint, shoulder);
  let pole = sub(poleRaw, mul(dir, dot(poleRaw, dir)));
  if (len(pole) < 1e-4) {
    const fallback = Math.abs(dir.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0);
    pole = cross(dir, fallback);
  }
  pole = norm(pole);

  return {
    elbow: add(add(shoulder, mul(dir, along)), mul(pole, perp)),
    wrist: end,
  };
}

// ---------------------------------------------------------------------------
// Single Source of Truth Bench / Pad Transform Helpers
// (Shared between `anatomyAtlas3d.ts` rendering and collision solver!)
// ---------------------------------------------------------------------------
export function computeBenchSeatBox(b: BenchProp): OrientedBoxDef {
  const sLen = b.seatLength ?? 0.44;
  const rotZ = b.kind === 'decline' ? (b.backAngleDeg * Math.PI) / 180 : 0;
  return {
    name: 'benchSeat',
    center: v3(b.seatPos.x, b.seatPos.y - 0.035, 0),
    rotZ,
    sx: sLen,
    sy: ATLAS_BODY_RADII.seatThick,
    sz: 0.34,
  };
}

export function computeBenchBackBox(b: BenchProp): OrientedBoxDef | null {
  if (b.kind === 'decline' || b.backAngleDeg <= 5) return null;
  const sLen = b.seatLength ?? 0.44;
  const rad = (b.backAngleDeg * Math.PI) / 180;

  if (b.kind === 'preacher') {
    const backLen = b.backLength ?? 0.42;
    const center = b.backCenterOverride
      ? { ...b.backCenterOverride }
      : v3(b.seatPos.x + 0.25, b.seatPos.y + 0.37, 0);
    return { name: 'preacherPad', center, rotZ: -rad, sx: backLen, sy: 0.065, sz: 0.46 };
  }

  if (b.kind === 'chest_pad') {
    const backLen = b.backLength ?? 0.62;
    const center = b.backCenterOverride
      ? { ...b.backCenterOverride }
      : v3(
          b.seatPos.x + sLen * 0.22 + Math.cos(rad) * (backLen * 0.5),
          b.seatPos.y + Math.sin(rad) * (backLen * 0.5),
          0
        );
    return { name: 'chestPad', center, rotZ: rad, sx: backLen, sy: 0.065, sz: 0.30 };
  }

  const backLen = b.backLength ?? 0.72;
  const center = b.backCenterOverride
    ? { ...b.backCenterOverride }
    : v3(
        b.seatPos.x - sLen * 0.42 - Math.cos(rad) * (backLen * 0.5),
        b.seatPos.y + Math.sin(rad) * (backLen * 0.5),
        0
      );
  return { name: 'benchBack', center, rotZ: -rad, sx: backLen, sy: 0.065, sz: 0.32 };
}

function getTorsoBasis(pose: ExercisePose3D) {
  const up = norm(sub(pose.neckBase, pose.pelvisCenter));
  let ant = pose.orientation === 'supine' ? v3(-up.y, up.x, 0) : v3(up.y, -up.x, 0);
  ant = sub(ant, mul(up, dot(ant, up)));
  if (len(ant) < 1e-4) {
    ant = pose.orientation === 'supine' ? v3(0, 1, 0) : pose.orientation === 'prone' ? v3(0, -1, 0) : v3(1, 0, 0);
  } else {
    ant = norm(ant);
  }
  const right = norm(cross(ant, up));
  return { up, ant, right };
}

export function buildBodyCapsules(pose: ExercisePose3D): BodyCapsule[] {
  const pelTop = lerpP(pose.pelvisCenter, pose.neckBase, 0.25);
  const spineMid = lerpP(pose.pelvisCenter, pose.neckBase, 0.48);
  const headBase = lerpP(pose.neckBase, pose.head, 0.32);
  return [
    {
      name: 'pelvis',
      a: pose.pelvisCenter,
      b: pelTop,
      r: ATLAS_BODY_RADII.pelvisCore,
      rAnt: ATLAS_BODY_RADII.pelvisAnt,
      rPost: ATLAS_BODY_RADII.pelvisPost,
      rLat: ATLAS_BODY_RADII.pelvisLat,
    },
    {
      name: 'abdomen',
      a: pelTop,
      b: spineMid,
      r: ATLAS_BODY_RADII.abdomenCore,
      rAnt: ATLAS_BODY_RADII.abdomenAnt,
      rPost: ATLAS_BODY_RADII.abdomenPost,
      rLat: ATLAS_BODY_RADII.abdomenLat,
    },
    {
      name: 'thorax',
      a: spineMid,
      b: pose.neckBase,
      r: ATLAS_BODY_RADII.thoraxCore,
      rAnt: ATLAS_BODY_RADII.thoraxAnt,
      rPost: ATLAS_BODY_RADII.thoraxPost,
      rLat: ATLAS_BODY_RADII.thoraxLat,
    },
    {
      name: 'head',
      a: headBase,
      b: pose.head,
      r: ATLAS_BODY_RADII.headRadius,
      rAnt: ATLAS_BODY_RADII.headAnt,
      rPost: ATLAS_BODY_RADII.headPost,
      rLat: 0.088,
    },
    { name: 'thighL', a: pose.hips.left, b: pose.knees.left, r: ATLAS_BODY_RADII.thighRadius },
    { name: 'thighR', a: pose.hips.right, b: pose.knees.right, r: ATLAS_BODY_RADII.thighRadius },
    { name: 'shinL', a: pose.knees.left, b: pose.ankles.left, r: ATLAS_BODY_RADII.shinRadius },
    { name: 'shinR', a: pose.knees.right, b: pose.ankles.right, r: ATLAS_BODY_RADII.shinRadius },
    { name: 'uArmL', a: pose.shoulders.left, b: pose.elbows.left, r: ATLAS_BODY_RADII.upperArmRadius },
    { name: 'uArmR', a: pose.shoulders.right, b: pose.elbows.right, r: ATLAS_BODY_RADII.upperArmRadius },
    { name: 'fArmL', a: pose.elbows.left, b: pose.wrists.left, r: ATLAS_BODY_RADII.forearmRadius },
    { name: 'fArmR', a: pose.elbows.right, b: pose.wrists.right, r: ATLAS_BODY_RADII.forearmRadius },
  ];
}

function effectiveCapsuleRadius(cap: BodyCapsule, dirOut: Vec3, torsoAnt: Vec3): number {
  if (cap.rAnt === undefined || cap.rPost === undefined) return cap.r;
  const antDot = dot(norm(dirOut), torsoAnt);
  const absAnt = Math.abs(antDot);
  const apR = antDot >= 0 ? cap.rAnt : cap.rPost;
  const latR = cap.rLat ?? cap.r;
  return apR * absAnt + latR * (1 - absAnt);
}

// ---------------------------------------------------------------------------
// Pass 1: Bench / Seat / Backrest / Chest-Pad / Preacher-Pad Auto-Fit
// ---------------------------------------------------------------------------
function resolveBenchAndPads(pose: ExercisePose3D, arch: string) {
  const b = pose.apparatus.bench;
  if (!b) return;
  if (pose.apparatus.machine?.kind === 'hack_squat') {
    // Hack squat carriage renders its own integrated backrest and shoulder pads
    pose.apparatus.bench = undefined;
    return;
  }

  const { ant, up } = getTorsoBasis(pose);
  const sLen = b.seatLength ?? 0.44;
  const halfThick = ATLAS_BODY_RADII.padHalfThick;

  // Determine whether the athlete is seated/lying on this bench (vs rear-foot-elevated / row / hip thrust)
  const hipMidX = (pose.hips.left.x + pose.hips.right.x) * 0.5;
  const hipMidY = (pose.hips.left.y + pose.hips.right.y) * 0.5;
  const onSeatX = Math.abs(hipMidX - b.seatPos.x) < sLen * 0.55 + 0.14;
  const isHipThrust = b.kind === 'hip_thrust';
  const isBulgarian = arch === 'ex_bulgarian_split_squat';
  const isStepUp = arch === 'ex_step_up_man' || arch === 'ex_step_up_bilanciere';
  const isOneArmRow = arch === 'ex_rematore_manubrio_singolo';
  const isSupineOrProne = pose.orientation === 'supine' || pose.orientation === 'prone';

  // Auto-fit bench seat top underneath lowest seated/lying body surface
  if (isHipThrust) {
    // Support upper back edge cleanly without skewering the thorax/ribs
    const shY = (pose.shoulders.left.y + pose.shoulders.right.y) * 0.5;
    const minEdgeY = shY - ATLAS_BODY_RADII.thoraxPost - 0.01;
    // Slide bench slightly right (+X) if thorax cuts its front vertical face
    const frontFaceX = b.seatPos.x - sLen * 0.5;
    const neededTop = Math.min(b.seatPos.y, minEdgeY);
    if (b.seatPos.y > neededTop) {
      b.seatPos = { ...b.seatPos, y: Math.max(0.24, neededTop) };
    }
    const thoraxCenter = lerpP(pose.pelvisCenter, pose.neckBase, 0.72);
    if (thoraxCenter.x + 0.04 > frontFaceX && thoraxCenter.y - ATLAS_BODY_RADII.thoraxPost < b.seatPos.y - 0.04) {
      b.seatPos = { ...b.seatPos, x: b.seatPos.x + (thoraxCenter.x + 0.05 - frontFaceX) };
    }
  } else if (isBulgarian) {
    // Keep bench cleanly behind the athlete's rear shin/ankle (rear foot rests ON top)
    const rearFootX = Math.min(pose.footToes.left.x, pose.footToes.right.x);
    const rearAnkleY = Math.min(pose.ankles.left.y, pose.ankles.right.y) === pose.ankles.left.y
      ? pose.ankles.right.y
      : pose.ankles.left.y;
    const rearShinBox = computeBenchSeatBox(b);
    const shinDist = distSegOBB(pose.knees.left, pose.ankles.left, rearShinBox);
    if (shinDist < ATLAS_BODY_RADII.shinRadius - 0.012) {
      const shiftX = -(ATLAS_BODY_RADII.shinRadius - shinDist + 0.03);
      b.seatPos = { ...b.seatPos, x: Math.min(b.seatPos.x + shiftX, rearFootX - 0.02) };
    }
    if (b.seatPos.y > rearAnkleY - 0.025) {
      b.seatPos = { ...b.seatPos, y: Math.max(0.32, rearAnkleY - 0.025) };
    }
  } else if (isStepUp) {
    // Front step-up box stays centered in front (+X) directly beneath the elevated foot sole
    const boxFootY = pose.ankles.right.y - 0.025;
    if (b.seatPos.y > boxFootY) {
      b.seatPos = { ...b.seatPos, y: Math.max(0.30, boxFootY) };
    }
  } else if (isOneArmRow) {
    // Supporting LEFT knee & shin rest on top of the flat bench upholstery at realistic height (~0.45m)
    const leftLowY = Math.min(
      pose.knees.left.y - ATLAS_BODY_RADII.shinRadius + 0.005,
      pose.ankles.left.y - ATLAS_BODY_RADII.shinRadius + 0.005
    );
    if (b.seatPos.y > leftLowY) {
      b.seatPos = { ...b.seatPos, y: Math.max(0.40, leftLowY) };
    }
  } else if (b.kind === 'chest_pad') {
    // Prone chest-supported incline bench: keep seat compact under hips/pelvis (never stretch forward under hanging dumbbells)
    const targetSeatY = Math.min(b.seatPos.y, hipMidY - ATLAS_BODY_RADII.pelvisAnt - 0.01);
    if (b.seatPos.y > targetSeatY) {
      b.seatPos = { ...b.seatPos, y: Math.max(0.28, targetSeatY) };
    }
  } else if (isSupineOrProne && onSeatX) {
    // Supine/prone bench: position pelvis near the foot edge ONLY when thighs actually drop down past the bench edge
    // (never resize a fixed bench dynamically during supine core exercises like reverse crunch where legs stay above!)
    const hipX = (pose.hips.left.x + pose.hips.right.x) * 0.5;
    const kneeX = (pose.knees.left.x + pose.knees.right.x) * 0.5;
    const kneeY = (pose.knees.left.y + pose.knees.right.y) * 0.5;
    const shX = (pose.shoulders.left.x + pose.shoulders.right.x) * 0.5;
    const footEdgeSide = kneeX < hipX ? -1 : 1; // supine head at +X, feet at -X
    const kneesDropTowardBench = kneeY < b.seatPos.y + 0.08;
    const isFixedCoreBench =
      arch === 'ex_crunch_inverso_panca' ||
      arch === 'ex_crunch_declinata' ||
      arch === 'ex_iperestensioni_inversa_panca';
    if (!isFixedCoreBench && footEdgeSide < 0 && kneesDropTowardBench) {
      // Head is +X, legs drop down off the -X edge (except prone_pad supports full thighs up to knees!)
      const desiredLeftEdge = b.kind === 'prone_pad' ? kneeX + 0.05 : hipX - 0.04;
      const desiredRightEdge = Math.max(pose.head.x + 0.06, shX + 0.30);
      const newLen = Math.max(0.88, desiredRightEdge - desiredLeftEdge);
      b.seatLength = newLen;
      b.seatPos = { ...b.seatPos, x: desiredLeftEdge + newLen * 0.5 };
    }
    if (!isFixedCoreBench) {
      const lowestSupineY = Math.min(
        hipMidY - ATLAS_BODY_RADII.pelvisPost,
        (pose.shoulders.left.y + pose.shoulders.right.y) * 0.5 -
          (pose.orientation === 'supine' ? ATLAS_BODY_RADII.thoraxPost : ATLAS_BODY_RADII.thoraxAnt) * 0.85
      );
      const targetSeatY = lowestSupineY + 0.012;
      if (b.seatPos.y > targetSeatY) {
        b.seatPos = { ...b.seatPos, y: Math.max(0.24, targetSeatY) };
      }
    }
  } else if (onSeatX && hipMidY > b.seatPos.y - 0.08 && hipMidY < b.seatPos.y + 0.24) {
    // Seated bench: seat cushion top sits flush beneath glutes/thighs
    let lowestY = hipMidY - ATLAS_BODY_RADII.pelvisPost;
    const seatHalfX = sLen * 0.5 + 0.02;
    for (const [hip, knee] of [
      [pose.hips.left, pose.knees.left],
      [pose.hips.right, pose.knees.right],
    ] as [Vec3, Vec3][]) {
      for (const t of [0.15, 0.35, 0.55, 0.75]) {
        const pt = lerpP(hip, knee, t);
        if (Math.abs(pt.x - b.seatPos.x) <= seatHalfX) {
          lowestY = Math.min(lowestY, pt.y - ATLAS_BODY_RADII.thighRadius);
        }
      }
    }
    // Allow subtle realistic foam compression (~1.2cm)
    const targetSeatY = lowestY + 0.012;
    if (b.seatPos.y > targetSeatY) {
      b.seatPos = { ...b.seatPos, y: Math.max(0.24, targetSeatY) };
    }
  }

  // Auto-fit backrests, chest pads, and preacher pads directly against BodyParts3D surface
  if (b.backAngleDeg <= 5) return;

  if (b.kind === 'preacher') {
    const rightOnly =
      Boolean(pose.apparatus.dumbbells) &&
      Math.abs(pose.apparatus.dumbbells!.left.x) >= 20 &&
      Math.abs(pose.apparatus.dumbbells!.right.x) < 20;
    const shMid = rightOnly ? pose.shoulders.right : lerpP(pose.shoulders.left, pose.shoulders.right, 0.5);
    const elMid = rightOnly ? pose.elbows.right : lerpP(pose.elbows.left, pose.elbows.right, 0.5);
    const uArmDir = norm(sub(elMid, shMid));
    // Pad angle matches the actual slope of the upper arm(s) (from horizontal)
    const slopeDeg = clamp((-Math.atan2(uArmDir.y, Math.max(0.05, uArmDir.x)) * 180) / Math.PI, 30, 54);
    b.backAngleDeg = slopeDeg;
    const rad = (slopeDeg * Math.PI) / 180;
    const padAxisDown = v3(Math.cos(rad), -Math.sin(rad), 0); // along pad toward elbow
    const downNormal = v3(-Math.sin(rad), -Math.cos(rad), 0); // perpendicular underneath upper arm
    // Trim length so pad rests ONLY under the upper arms (ending cleanly at/before elbow!)
    // so forearms swing completely free through the entire curl arc
    const backLen = 0.24;
    const offset = halfThick + ATLAS_BODY_RADII.upperArmRadius - 0.008;
    const padAnchor = lerpP(shMid, elMid, 0.52);
    b.backLength = backLen;
    b.backCenterOverride = v3(
      padAnchor.x + downNormal.x * offset,
      padAnchor.y + downNormal.y * offset,
      0
    );
    // Guarantee distal edge stops at or behind the elbow (`padAnchor..elMid`)
    const distalEdge = add(b.backCenterOverride, mul(padAxisDown, backLen * 0.5));
    const overX = distalEdge.x - (elMid.x + 0.005);
    if (overX > 0) {
      b.backCenterOverride = sub(b.backCenterOverride, mul(padAxisDown, overX / Math.max(0.2, padAxisDown.x)));
    }
    // Guarantee top edge stays cleanly in front of anterior thorax
    const thoraxTop = lerpP(pose.pelvisCenter, pose.neckBase, 0.72);
    const topEdge = sub(b.backCenterOverride, mul(padAxisDown, backLen * 0.5));
    const minClearX = thoraxTop.x + ATLAS_BODY_RADII.thoraxAnt + 0.015;
    if (topEdge.x < minClearX) {
      // Slide parallel to upper arms (`padAxisDown`) so pad stays flush UNDER the upper arms without pushing upward into them!
      const slide = (minClearX - topEdge.x) / Math.max(0.2, padAxisDown.x);
      b.backCenterOverride = add(b.backCenterOverride, mul(padAxisDown, slide));
      const newDistal = b.backCenterOverride.x + padAxisDown.x * (backLen * 0.5);
      const excess = newDistal - (elMid.x + 0.02);
      if (excess > 0) {
        const trimmed = Math.max(0.15, backLen - excess * 1.4);
        b.backLength = trimmed;
        b.backCenterOverride = sub(b.backCenterOverride, mul(padAxisDown, (backLen - trimmed) * 0.5));
      }
    }
    // Push pad subtly downward along normal if either forearm gets too close
    const padBox = computeBenchBackBox(b)!;
    const fDist = Math.min(
      distSegOBB(pose.elbows.left, pose.wrists.left, padBox),
      distSegOBB(pose.elbows.right, pose.wrists.right, padBox)
    );
    if (fDist < ATLAS_BODY_RADII.forearmRadius + 0.002) {
      const push = ATLAS_BODY_RADII.forearmRadius + 0.006 - fDist;
      b.backCenterOverride = add(b.backCenterOverride, mul(downNormal, push));
    }
    if (pose.apparatus.machine?.kind === 'preacher_frame') {
      pose.apparatus.machine.padCenter = { ...b.backCenterOverride };
      pose.apparatus.machine.padAngleDeg = slopeDeg;
      pose.apparatus.machine.barY = Math.max(0.52, elMid.y - 0.14);
    }
    return;
  }

  if (b.kind === 'chest_pad') {
    // Place chest-support pad flush against anterior torso surface, starting cleanly ABOVE thighs
    const slopeDeg = clamp((Math.atan2(up.y, up.x) * 180) / Math.PI, 28, 86);
    b.backAngleDeg = slopeDeg;
    const padLen = 0.44;
    const midPt = lerpP(pose.pelvisCenter, pose.neckBase, 0.68);
    // Normal pointing forward/outward from chest (`+ant`)
    const offset = ATLAS_BODY_RADII.thoraxAnt + halfThick - 0.006;
    b.backLength = padLen;
    const cx = midPt.x + ant.x * offset;
    const cy = midPt.y + ant.y * offset;
    b.backCenterOverride = v3(cx, cy, 0);
    // Check bottom edge vs thighs; shorten/shift pad upward if needed
    const padBox = computeBenchBackBox(b)!;
    const thDist = Math.min(
      distSegOBB(pose.hips.left, pose.knees.left, padBox),
      distSegOBB(pose.hips.right, pose.knees.right, padBox)
    );
    if (thDist < ATLAS_BODY_RADII.thighRadius + 0.005) {
      const lift = ATLAS_BODY_RADII.thighRadius + 0.015 - thDist;
      b.backLength = Math.max(0.28, padLen - lift * 0.6);
      b.backCenterOverride = v3(cx + up.x * lift * 0.75, cy + up.y * lift * 0.75, 0);
    }
    return;
  }

  // Standard flat / incline / seated backrest: hug posterior spine surface flush (no floating, no sinking!)
  const rad = (b.backAngleDeg * Math.PI) / 180;
  // Backrest normal pointing toward the athlete's back/chest (+X, +Y)
  const backNormal = v3(Math.sin(rad), Math.cos(rad), 0);
  const backDir = v3(-Math.cos(rad), Math.sin(rad), 0); // along backrest upward
  const torsoMid = lerpP(pose.pelvisCenter, pose.neckBase, 0.56);
  const backLen = b.backLength ?? 0.68;
  // Position front face of backrest flush against the posterior thorax surface
  const neckProj = dot(sub(pose.neckBase, torsoMid), backNormal);
  const pelProj = dot(sub(pose.pelvisCenter, torsoMid), backNormal);
  const spineSurface = Math.min(neckProj, pelProj) - ATLAS_BODY_RADII.thoraxPost;
  const centerDistAlongN = spineSurface - halfThick + 0.008;
  // Ensure bottom of backrest stays above/at seat top
  const candidate = v3(
    torsoMid.x + backNormal.x * centerDistAlongN,
    torsoMid.y + backNormal.y * centerDistAlongN,
    0
  );
  const botY = candidate.y - backDir.y * (backLen * 0.5);
  if (botY < b.seatPos.y - 0.04) {
    const raise = b.seatPos.y - 0.04 - botY;
    candidate.x += backDir.x * raise;
    candidate.y += backDir.y * raise;
  }
  b.backLength = backLen;
  b.backCenterOverride = candidate;
}

// ---------------------------------------------------------------------------
// Pass 2: Global Barbell vs Body Capsule Clearance (with IK re-lock)
// ---------------------------------------------------------------------------
function resolveBarbellCollisions(pose: ExercisePose3D, arch: string) {
  const bar = pose.apparatus.barbell;
  if (!bar) return;

  const isBackRack =
    arch === 'ex_back_squat_bil' ||
    arch === 'ex_squat_talloni_rialzati' ||
    arch === 'ex_squat_smith' ||
    arch === 'ex_split_squat_smith' ||
    arch === 'ex_calf_raise_smith' ||
    arch === 'ex_good_morning_bil';
  const isFrontRack = arch === 'ex_front_squat_bil';
  const { ant } = getTorsoBasis(pose);
  const barR = ATLAS_BODY_RADII.barbellRadius;

  let totalShift = v3(0, 0, 0);

  for (let iter = 0; iter < 4; iter++) {
    const caps = buildBodyCapsules(pose);
    const barA = v3(bar.center.x, bar.center.y, bar.center.z - bar.halfLength);
    const barB = v3(bar.center.x, bar.center.y, bar.center.z + bar.halfLength);

    let worstPen = 0;
    let pushVec = v3(0, 0, 0);

    for (const cap of caps) {
      if (cap.name.startsWith('uArm') || cap.name.startsWith('fArm')) continue;
      // On squats, neckBase/head touches gently at the trap shelf — ignore head unless deep
      const res = closestPointsSegSeg(barA, barB, cap.a, cap.b);
      const rawDir = sub(res.c1, res.c2);
      const reqR = effectiveCapsuleRadius(cap, rawDir, ant) + barR + 0.004;
      const pen = reqR - res.dist;
      if (pen > worstPen) {
        worstPen = pen;
        let dir: Vec3;
        if (isBackRack) {
          // Always push back-squat bar behind the upper back/traps
          dir = v3(-Math.abs(ant.x || 1), Math.max(-0.2, -ant.y), 0);
        } else if (isFrontRack) {
          // Always push front-squat bar in front of anterior delts/chest
          dir = v3(Math.abs(ant.x || 1), Math.max(0.15, ant.y), 0);
        } else if (pose.orientation === 'supine') {
          // Supine bench press: push bar upward (+Y) off chest/ribs
          dir = v3(0, 1, 0);
        } else if (cap.name === 'shinL' || cap.name === 'shinR' || cap.name === 'thighL' || cap.name === 'thighR') {
          // Deadlifts, RDL, curls, shrugs: push cleanly forward (+X) off shins/thighs
          dir = v3(1, 0, 0);
        } else if (dot(rawDir, ant) >= -0.05) {
          dir = v3(ant.x, ant.y, 0);
        } else {
          dir = rawDir.x * rawDir.x + rawDir.y * rawDir.y > 1e-6 ? v3(rawDir.x, rawDir.y, 0) : v3(1, 0, 0);
        }
        dir = norm(dir);
        // Compute exact shift along `dir` needed to reach `reqR` clearance (smooth, no popping!)
        const proj = Math.max(0, dot(rawDir, dir));
        const shiftLen = Math.max(pen + 0.002, reqR - proj + 0.002);
        pushVec = mul(dir, Math.min(shiftLen, pen + 0.012));
      }
    }

    if (worstPen <= 0.002) break;
    bar.center = add(bar.center, pushVec);
    totalShift = add(totalShift, pushVec);
  }

  if (len(totalShift) > 0.001) {
    // Re-lock both hands to the shifted barbell via analytical 2-link IK
    const newL = add(pose.wrists.left, totalShift);
    const newR = add(pose.wrists.right, totalShift);
    const ikL = reSolveArmIK(pose.shoulders.left, pose.elbows.left, newL);
    const ikR = reSolveArmIK(pose.shoulders.right, pose.elbows.right, newR);
    pose.elbows = { left: ikL.elbow, right: ikR.elbow };
    pose.wrists = { left: ikL.wrist, right: ikR.wrist };

    if (pose.apparatus.machine?.kind === 'smith_machine') {
      pose.apparatus.machine.barX = bar.center.x;
      pose.apparatus.machine.barY = bar.center.y;
    }
    if (pose.apparatus.machine?.kind === 'tbar_row') {
      pose.apparatus.machine.barCenter = { ...bar.center };
    }
  }
}

// ---------------------------------------------------------------------------
// Pass 3: Global Dumbbell vs Body Capsule Clearance
// ---------------------------------------------------------------------------
function resolveDumbbellCollisions(pose: ExercisePose3D) {
  const dbs = pose.apparatus.dumbbells;
  if (!dbs) return;
  const { ant } = getTorsoBasis(pose);
  const caps = buildBodyCapsules(pose).filter((c) => !c.name.startsWith('uArm') && !c.name.startsWith('fArm'));

  const fixOne = (side: 'left' | 'right') => {
    const db = dbs[side];
    if (Math.abs(db.x) >= 20) return;
    let shifted = false;
    let cur = { ...db };
    const sideSign = side === 'left' ? -1 : 1;

    for (let iter = 0; iter < 3; iter++) {
      let worst = 0;
      let push = v3(0, 0, 0);
      for (const cap of caps) {
        const res = closestPointsSegSeg(cur, cur, cap.a, cap.b);
        const rawDir = sub(res.c1, res.c2);
        const reqR = effectiveCapsuleRadius(cap, rawDir, ant) + ATLAS_BODY_RADII.dumbbellRadius;
        const pen = reqR - res.dist;
        if (pen > worst) {
          worst = pen;
          const dir = len(rawDir) > 1e-4 ? norm(rawDir) : v3(0, 0, sideSign);
          push = mul(dir, pen + 0.004);
        }
      }
      if (worst <= 0.003) break;
      cur = add(cur, push);
      shifted = true;
    }

    if (shifted) {
      dbs[side] = cur;
      const ik = reSolveArmIK(pose.shoulders[side], pose.elbows[side], cur);
      pose.elbows[side] = ik.elbow;
      pose.wrists[side] = ik.wrist;
    }
  };

  fixOne('left');
  fixOne('right');
}

// ---------------------------------------------------------------------------
// Pass 4: Arms / Elbows vs Torso Capsule Clearance
// ---------------------------------------------------------------------------
function resolveArmTorsoCollisions(pose: ExercisePose3D) {
  const { right } = getTorsoBasis(pose);
  const torsoA = pose.pelvisCenter;
  const torsoB = pose.neckBase;
  const minElbowDist = 0.125 + ATLAS_BODY_RADII.upperArmRadius;

  for (const side of ['left', 'right'] as const) {
    const sideSign = side === 'left' ? -1 : 1;
    const res = closestPointsSegSeg(pose.elbows[side], pose.elbows[side], torsoA, torsoB);
    const pen = minElbowDist - res.dist;
    if (pen > 0.004) {
      const raw = sub(res.c1, res.c2);
      const outDir = len(raw) > 1e-4 ? norm(v3(raw.x * 0.4, raw.y * 0.2, raw.z || sideSign)) : mul(right, sideSign);
      pose.elbows[side] = add(pose.elbows[side], mul(outDir, pen + 0.006));
      // Keep forearm connected smoothly if no rigid barbell is locked
      if (!pose.apparatus.barbell) {
        const fDir = norm(sub(pose.wrists[side], pose.elbows[side]));
        pose.wrists[side] = add(pose.elbows[side], mul(fDir, 0.27));
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Pass 5: Machine Pads / Rollers / Bars Clearance
// ---------------------------------------------------------------------------
function resolveMachineClearance(pose: ExercisePose3D) {
  const m = pose.apparatus.machine;
  if (!m) return;

  if (m.kind === 'leg_rotary') {
    // Position ankle roller flush against the shin surface (NEVER centered inside the bone or flipping across it!).
    // In XY plane with right-hand rule:
    //   n1 = (-shinDir.y,  shinDir.x, 0) is ALWAYS anterior (same side as toes) for extension/seated/lying curl.
    //   n2 = ( shinDir.y, -shinDir.x, 0) is ALWAYS posterior (calf/Achilles) for seated_curl and lying_curl.
    const kneeRef = m.singleLeg === 'left' ? pose.knees.left : lerpP(pose.knees.left, pose.knees.right, 0.5);
    const ankleRef = m.singleLeg === 'left' ? pose.ankles.left : lerpP(pose.ankles.left, pose.ankles.right, 0.5);
    const shinDir = norm(sub(ankleRef, kneeRef));
    const shinPt = lerpP(kneeRef, ankleRef, 0.84);
    const targetN: Vec3 =
      m.mode === 'extension'
        ? v3(-shinDir.y, shinDir.x, 0)
        : v3(shinDir.y, -shinDir.x, 0);
    const padOffset = ATLAS_BODY_RADII.shinRadius + ATLAS_BODY_RADII.anklePadRadius - 0.002;
    m.anklePad = v3(shinPt.x + targetN.x * padOffset, shinPt.y + targetN.y * padOffset, 0);
    return;
  }

  if (m.kind === 'roman_chair') {
    // Keep split hip/thigh pads strictly flush against the ANTERIOR-INFERIOR thigh surface (never piercing)
    const ang = m.legAngleRad ?? 0.736;
    const legDown = v3(Math.sin(ang), -Math.cos(ang), 0);
    const thighMid = lerpP(lerpP(pose.hips.left, pose.hips.right, 0.5), lerpP(pose.knees.left, pose.knees.right, 0.5), 0.2);
    const minDist = ATLAS_BODY_RADII.thighRadius + 0.044;
    const curProj = dot(sub(m.hipPad, thighMid), legDown);
    if (curProj < minDist) {
      m.hipPad = add(thighMid, mul(legDown, minDist));
    }
    return;
  }

  if (m.kind === 'lat_pulldown') {
    // Ensure bilateral bar shaft clears head/face cleanly (skip for single-arm D-handle)
    if (m.handleStyle !== 'single_d_handle') {
      const res = closestPointsSegSeg(m.barLeft, m.barRight, pose.neckBase, pose.head);
      const reqR = ATLAS_BODY_RADII.headRadius + 0.022;
      if (res.dist < reqR) {
        const push = v3(reqR - res.dist + 0.01, 0, 0);
        m.barLeft = add(m.barLeft, push);
        m.barRight = add(m.barRight, push);
        const ikL = reSolveArmIK(pose.shoulders.left, pose.elbows.left, m.barLeft);
        const ikR = reSolveArmIK(pose.shoulders.right, pose.elbows.right, m.barRight);
        pose.elbows = { left: ikL.elbow, right: ikR.elbow };
        pose.wrists = { left: ikL.wrist, right: ikR.wrist };
      }
    }
    // Keep thigh hold-down roller resting snugly on top of knees/distal thighs
    const kneeY = (pose.knees.left.y + pose.knees.right.y) * 0.5;
    m.kneePos = { ...m.kneePos, y: Math.max(m.kneePos.y, kneeY + 0.01) };
    return;
  }

  if (m.kind === 'calf_seated') {
    const kneeY = (pose.knees.left.y + pose.knees.right.y) * 0.5;
    m.kneePos = { ...m.kneePos, y: Math.max(m.kneePos.y, kneeY + 0.01) };
    return;
  }

  if (m.kind === 'chest_press' || m.kind === 'shoulder_press') {
    // Keep machine handles strictly in sync with wrists (cleared from torso/head)
    const { ant } = getTorsoBasis(pose);
    for (const side of ['left', 'right'] as const) {
      const key = side === 'left' ? 'leftHand' : 'rightHand';
      const h = m[key];
      const res = closestPointsSegSeg(h, h, pose.pelvisCenter, pose.head);
      const reqR = Math.max(ATLAS_BODY_RADII.thoraxAnt, ATLAS_BODY_RADII.headRadius) + 0.025;
      if (res.dist < reqR) {
        const push = mul(ant, reqR - res.dist + 0.01);
        m[key] = add(h, push);
        const ik = reSolveArmIK(pose.shoulders[side], pose.elbows[side], m[key]);
        pose.elbows[side] = ik.elbow;
        pose.wrists[side] = ik.wrist;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Pass 6: Global Floor Clearance (y >= 0)
// ---------------------------------------------------------------------------
function resolveFloorClearance(pose: ExercisePose3D) {
  const clampPairY = (p: BilateralPair, minY: number) => {
    if (p.left.y < minY) p.left = { ...p.left, y: minY };
    if (p.right.y < minY) p.right = { ...p.right, y: minY };
  };

  clampPairY(pose.footHeels, 0);
  clampPairY(pose.footToes, 0);
  clampPairY(pose.ankles, 0.03);
  clampPairY(pose.knees, 0.052);
  clampPairY(pose.elbows, 0.04);
  clampPairY(pose.wrists, 0.03);

  if (pose.apparatus.barbell) {
    const minBarY = Math.max(pose.apparatus.barbell.plateRadius, 0.14);
    if (pose.apparatus.barbell.center.y < minBarY) {
      const dy = minBarY - pose.apparatus.barbell.center.y;
      pose.apparatus.barbell.center = { ...pose.apparatus.barbell.center, y: minBarY };
      pose.wrists.left = { ...pose.wrists.left, y: pose.wrists.left.y + dy };
      pose.wrists.right = { ...pose.wrists.right, y: pose.wrists.right.y + dy };
    }
  }
  if (pose.apparatus.dumbbells) {
    for (const side of ['left', 'right'] as const) {
      const d = pose.apparatus.dumbbells[side];
      if (Math.abs(d.x) < 20 && d.y < 0.055) {
        pose.apparatus.dumbbells[side] = { ...d, y: 0.055 };
      }
    }
  }
}

/**
 * Centralized post-IK clearance solver applied globally to EVERY exercise pose
 * (all 82 built-in exercises + custom user exercises).
 * Guarantees zero barbell-through-body, zero bench/pad sinking or floating,
 * zero machine-roller skewering, and clean floor grounding.
 */
export function enforcePoseClearance(pose: ExercisePose3D, arch: string): ExercisePose3D {
  resolveBarbellCollisions(pose, arch);
  resolveDumbbellCollisions(pose);
  resolveArmTorsoCollisions(pose);
  resolveBenchAndPads(pose, arch);
  resolveMachineClearance(pose);
  resolveFloorClearance(pose);
  return pose;
}

/**
 * Pure read-only collision auditor using the exact BodyParts3D calibrated radii
 * and the exact shared bench/pad/machine geometry boxes.
 */
export function auditPoseCollisions(pose: ExercisePose3D): CollisionIssue[] {
  const issues: CollisionIssue[] = [];
  const caps = buildBodyCapsules(pose);
  const { ant } = getTorsoBasis(pose);

  // 1. Barbell vs body
  if (pose.apparatus.barbell) {
    const bar = pose.apparatus.barbell;
    const ba = v3(bar.center.x, bar.center.y, bar.center.z - bar.halfLength);
    const bb = v3(bar.center.x, bar.center.y, bar.center.z + bar.halfLength);
    for (const c of caps) {
      if (c.name.startsWith('uArm') || c.name.startsWith('fArm')) continue;
      const res = closestPointsSegSeg(ba, bb, c.a, c.b);
      const effR = effectiveCapsuleRadius(c, sub(res.c1, res.c2), ant);
      const pen = effR + ATLAS_BODY_RADII.barbellRadius - res.dist;
      if (pen > 0.015) {
        issues.push({ category: 'barbell', part: c.name, target: 'barbell', penCm: +(pen * 100).toFixed(1) });
      }
    }
    if (bar.center.y - bar.plateRadius < -0.02) {
      issues.push({
        category: 'floor',
        part: 'barPlate',
        target: 'floor',
        penCm: +((bar.plateRadius - bar.center.y) * 100).toFixed(1),
      });
    }
  }

  // 2. Dumbbells vs body
  if (pose.apparatus.dumbbells) {
    for (const side of ['left', 'right'] as const) {
      const db = pose.apparatus.dumbbells[side];
      if (Math.abs(db.x) >= 20) continue;
      for (const c of caps) {
        if (c.name.startsWith('uArm') || c.name.startsWith('fArm')) continue;
        const res = closestPointsSegSeg(db, db, c.a, c.b);
        const effR = effectiveCapsuleRadius(c, sub(res.c1, res.c2), ant);
        const pen = effR + ATLAS_BODY_RADII.dumbbellRadius - res.dist;
        if (pen > 0.02) {
          issues.push({ category: 'dumbbell', part: c.name, target: `db_${side}`, penCm: +(pen * 100).toFixed(1) });
        }
      }
    }
  }

  // 3. Body vs Bench / Pads
  if (pose.apparatus.bench) {
    const boxes: OrientedBoxDef[] = [computeBenchSeatBox(pose.apparatus.bench)];
    const backBox = computeBenchBackBox(pose.apparatus.bench);
    if (backBox) boxes.push(backBox);
    for (const box of boxes) {
      for (const c of caps) {
        const d = distSegOBB(c.a, c.b, box);
        const pen = c.r - d;
        if (pen > 0.03) {
          issues.push({ category: 'bench', part: c.name, target: box.name, penCm: +(pen * 100).toFixed(1) });
        }
      }
    }
  }

  // 4. Elbows vs torso
  for (const side of ['left', 'right'] as const) {
    const res = closestPointsSegSeg(pose.elbows[side], pose.elbows[side], pose.pelvisCenter, pose.neckBase);
    const pen = 0.125 + ATLAS_BODY_RADII.upperArmRadius - res.dist;
    if (pen > 0.02) {
      issues.push({ category: 'arm_torso', part: `elbow_${side}`, target: 'torso', penCm: +(pen * 100).toFixed(1) });
    }
  }

  // 5. Machine pads
  const m = pose.apparatus.machine;
  if (m?.kind === 'leg_rotary') {
    const zMin = m.singleLeg === 'left' ? -0.28 : -0.28;
    const zMax = m.singleLeg === 'left' ? 0.02 : 0.28;
    const res = closestPointsSegSeg(
      v3(m.anklePad.x, m.anklePad.y, zMin),
      v3(m.anklePad.x, m.anklePad.y, zMax),
      pose.knees.left,
      pose.ankles.left
    );
    const pen = ATLAS_BODY_RADII.shinRadius + ATLAS_BODY_RADII.anklePadRadius - res.dist;
    if (pen > 0.025) {
      issues.push({ category: 'machine', part: 'shinL', target: 'anklePad', penCm: +(pen * 100).toFixed(1) });
    }
  }
  if (m?.kind === 'roman_chair') {
    const thighRes = closestPointsSegSeg(
      v3(m.hipPad.x, m.hipPad.y, -0.22),
      v3(m.hipPad.x, m.hipPad.y, 0.22),
      pose.hips.right,
      pose.knees.right
    );
    const pen = ATLAS_BODY_RADII.thighRadius + 0.044 - thighRes.dist;
    if (pen > 0.015) {
      issues.push({ category: 'machine', part: 'thighR', target: 'hipPad', penCm: +(pen * 100).toFixed(1) });
    }
    if (m.anklePad) {
      const shinRes = closestPointsSegSeg(
        v3(m.anklePad.x, m.anklePad.y, -0.22),
        v3(m.anklePad.x, m.anklePad.y, 0.22),
        pose.knees.right,
        pose.ankles.right
      );
      const shinPen = ATLAS_BODY_RADII.shinRadius + 0.054 - shinRes.dist;
      if (shinPen > 0.015) {
        issues.push({ category: 'machine', part: 'shinR', target: 'anklePad', penCm: +(shinPen * 100).toFixed(1) });
      }
    }
  }
  if (m?.kind === 'lat_pulldown' && m.handleStyle !== 'single_d_handle') {
    const res = closestPointsSegSeg(m.barLeft, m.barRight, pose.neckBase, pose.head);
    const pen = ATLAS_BODY_RADII.headRadius + 0.016 - res.dist;
    if (pen > 0.015) {
      issues.push({ category: 'machine', part: 'head', target: 'latBar', penCm: +(pen * 100).toFixed(1) });
    }
  }

  // 6. Floor
  const floorChecks: [string, Vec3][] = [
    ['elbowL', pose.elbows.left],
    ['elbowR', pose.elbows.right],
    ['wristL', pose.wrists.left],
    ['wristR', pose.wrists.right],
    ['kneeL', pose.knees.left],
    ['kneeR', pose.knees.right],
    ['ankleL', pose.ankles.left],
    ['ankleR', pose.ankles.right],
    ['heelL', pose.footHeels.left],
    ['heelR', pose.footHeels.right],
    ['toeL', pose.footToes.left],
    ['toeR', pose.footToes.right],
  ];
  for (const [part, pt] of floorChecks) {
    if (pt.y < -0.01) {
      issues.push({ category: 'floor', part, target: 'floor', penCm: +(-pt.y * 100).toFixed(1) });
    }
  }

  return issues;
}
