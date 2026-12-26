import { BUILT_IN_EXERCISES } from '../src/data/exercises';
import { solveExercisePose3D, type Vec3 } from '../src/biomechanics/exercisePoseSolver';
import { auditPoseCollisions, buildBodyCapsules } from '../src/biomechanics/poseCollisionSolver';

function segSegDist(a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3): number {
  const u = { x: a1.x - a0.x, y: a1.y - a0.y, z: a1.z - a0.z };
  const v = { x: b1.x - b0.x, y: b1.y - b0.y, z: b1.z - b0.z };
  const w = { x: a0.x - b0.x, y: a0.y - b0.y, z: a0.z - b0.z };
  const dot = (p: Vec3, q: Vec3) => p.x * q.x + p.y * q.y + p.z * q.z;
  const a = dot(u, u);
  const b = dot(u, v);
  const c = dot(v, v);
  const d = dot(u, w);
  const e = dot(v, w);
  const D = a * c - b * b;
  let sN = 0;
  let sD = D;
  let tN = 0;
  let tD = D;
  if (D < 1e-8) {
    sN = 0;
    sD = 1;
    tN = e;
    tD = c;
  } else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) {
      sN = 0;
      tN = e;
      tD = c;
    } else if (sN > sD) {
      sN = sD;
      tN = e + b;
      tD = c;
    }
  }
  if (tN < 0) {
    tN = 0;
    if (-d < 0) sN = 0;
    else if (-d > a) sN = sD;
    else {
      sN = -d;
      sD = a;
    }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) sN = 0;
    else if (-d + b > a) sN = sD;
    else {
      sN = -d + b;
      sD = a;
    }
  }
  const sc = Math.abs(sN) < 1e-8 ? 0 : sN / sD;
  const tc = Math.abs(tN) < 1e-8 ? 0 : tN / tD;
  return Math.hypot(
    w.x + sc * u.x - tc * v.x,
    w.y + sc * u.y - tc * v.y,
    w.z + sc * u.z - tc * v.z
  );
}

const dist3 = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const filterIds = process.argv.slice(2);
const targets = filterIds.length
  ? BUILT_IN_EXERCISES.filter((e) => filterIds.includes(e.id))
  : BUILT_IN_EXERCISES;

let totalErrors = 0;
let totalWarnings = 0;

for (const ex of targets) {
  const errors: string[] = [];
  const warnings: string[] = [];

  let minFootEdgeClear = 999;
  let cableLenAtLowLift: number | null = null;
  let cableLenAtHighLift: number | null = null;
  let minLift = 999;
  let maxLift = -999;
  let benchRef: { x: number; y: number; len: number } | null = null;
  let maxBenchDrift = 0;
  let maxSeatedGap = 0;
  let minSeatedGap = 999;
  let minPelvisY = 999;
  let maxPelvisY = -999;
  let minProneHeadY = 999;
  let minBarClear = 999;
  let prevFemR: Vec3 | null = null;
  let prevTibR: Vec3 | null = null;
  let maxLegFlipDeg = 0;
  let hipThrustStartY: number | null = null;
  let hipThrustMidY: number | null = null;
  let orientationIssue: string | null = null;
  let legAnatomyIssue: string | null = null;
  let minElbowDeg = 180;

  // Check 9: Multipower / Smith equipment categorization consistency
  if ((ex.id.includes('_smith') || /multipower|smith/i.test(ex.name)) && ex.equipment !== 'Multipower (Smith)') {
    errors.push(`Smith exercise has wrong equipment '${ex.equipment}' (expected 'Multipower (Smith)')`);
  }

  for (let i = 0; i < 25; i++) {
    const p = i / 24;
    const pose = solveExercisePose3D(ex, p);

    // 1. Body/bench/barbell/floor collisions
    const cols = auditPoseCollisions(pose);
    if (cols.length > 0 && errors.length < 3) {
      errors.push(`p=${p.toFixed(2)} collision ${JSON.stringify(cols[0])}`);
    }

    // 2. Limb segment lengths sanity (exact SEG: thigh=0.42, shin=0.37, upperArm=0.30, forearm=0.27)
    const segs: [string, number, number][] = [
      ['thighL', dist3(pose.hips.left, pose.knees.left), 0.42],
      ['thighR', dist3(pose.hips.right, pose.knees.right), 0.42],
      ['shinL', dist3(pose.knees.left, pose.ankles.left), 0.37],
      ['shinR', dist3(pose.knees.right, pose.ankles.right), 0.37],
      ['uArmL', dist3(pose.shoulders.left, pose.elbows.left), 0.30],
      ['uArmR', dist3(pose.shoulders.right, pose.elbows.right), 0.30],
      ['fArmL', dist3(pose.elbows.left, pose.wrists.left), 0.27],
      ['fArmR', dist3(pose.elbows.right, pose.wrists.right), 0.27],
    ];
    for (const [name, actual, expected] of segs) {
      if (Math.abs(actual - expected) > 0.015 && errors.length < 3) {
        errors.push(`p=${p.toFixed(2)} ${name} len=${actual.toFixed(3)} (expected ${expected})`);
      }
    }

    // 3. Supine bench feet direction rule: planted feet on floor must point away from bench (-X)
    if (pose.orientation === 'supine' && pose.apparatus.bench && pose.ankles.right.y < 0.12) {
      if (pose.footToes.right.x > pose.footHeels.right.x) {
        errors.push(`p=${p.toFixed(2)} supine bench foot points +X (backwards!)`);
      }
    }

    // 4. Calf block forefoot clearance rule (for standing/hinged calf raises, not heel-elevated squat wedges)
    if (
      pose.apparatus.calfBlock &&
      pose.pelvisCenter.y > 0.72 &&
      ex.id !== 'ex_squat_talloni_rialzati'
    ) {
      const b = pose.apparatus.calfBlock;
      const rearEdgeX = b.x - 0.09;
      const h = pose.footHeels.right;
      const t = pose.footToes.right;
      if (t.x > h.x + 0.05) {
        const frac = Math.max(0, Math.min(1, (rearEdgeX - h.x) / (t.x - h.x)));
        const yAtEdge = h.y + frac * (t.y - h.y);
        const clear = yAtEdge - b.y;
        if (clear < minFootEdgeClear) minFootEdgeClear = clear;
      }
    }

    // 5. Cable length vs stackLift01 direction & cable-vs-body clearance
    const m = pose.apparatus.machine;
    if (m?.kind === 'cable_towers' && m.towers.length > 0) {
      const lift = 1 - pose.telemetry.stretchFactor;
      const tw0 = m.towers[0];
      const endPt0 = tw0.attachment?.apex ?? tw0.target;
      if (endPt0) {
        const len = dist3({ x: tw0.x, y: tw0.pulleyY, z: tw0.z }, endPt0);
        if (lift < minLift) {
          minLift = lift;
          cableLenAtLowLift = len;
        }
        if (lift > maxLift) {
          maxLift = lift;
          cableLenAtHighLift = len;
        }
      }

      // Check every tower cable against torso/pelvis/head/non-attached legs
      const caps = buildBodyCapsules(pose);
      for (const tw of m.towers) {
        const endPt = tw.attachment?.apex ?? tw.target;
        if (!endPt) continue;
        const pul = { x: tw.x, y: tw.pulleyY, z: tw.z };
        for (const c of caps) {
          // Only flag core/leg piercing (exclude attached hands/forearms or attached ankle)
          if (c.name === 'fArmL' || c.name === 'fArmR' || c.name === 'uArmL' || c.name === 'uArmR') continue;
          if ((ex.id.includes('kickback') || ex.id.includes('abduzione')) && (c.name === 'shinR' || c.name === 'footR')) continue;
          const air = segSegDist(pul, endPt, c.a, c.b) - c.r - 0.006;
          if (air < -0.025 && warnings.length < 2) {
            warnings.push(`p=${p.toFixed(2)} cable clips ${c.name} (${air.toFixed(3)}m)`);
          }
        }
      }
    }

    // 6. Static bench invariance: fixed benches must NEVER stretch, shrink, or slide across frames
    if (pose.apparatus.bench) {
      const b = pose.apparatus.bench;
      const len = b.seatLength ?? 0.44;
      if (!benchRef) {
        benchRef = { x: b.seatPos.x, y: b.seatPos.y, len };
      } else {
        const drift = Math.max(
          Math.abs(b.seatPos.x - benchRef.x),
          Math.abs(b.seatPos.y - benchRef.y),
          Math.abs(len - benchRef.len)
        );
        if (drift > maxBenchDrift) maxBenchDrift = drift;
      }

      // 7. Seated flush contact: upright seated athlete must sit ON the bench, never floating > 13.8cm above cushion
      if (pose.pelvisCenter.y < minPelvisY) minPelvisY = pose.pelvisCenter.y;
      if (pose.pelvisCenter.y > maxPelvisY) maxPelvisY = pose.pelvisCenter.y;
      const overSeatX = Math.abs(pose.pelvisCenter.x - b.seatPos.x) < len * 0.5 + 0.08;
      if (
        pose.orientation === 'upright' &&
        b.kind !== 'chest_pad' &&
        b.kind !== 'hip_thrust' &&
        overSeatX &&
        pose.pelvisCenter.y > b.seatPos.y &&
        pose.pelvisCenter.y < b.seatPos.y + 0.28
      ) {
        const gap = pose.pelvisCenter.y - b.seatPos.y;
        if (gap > maxSeatedGap) maxSeatedGap = gap;
        if (gap < minSeatedGap) minSeatedGap = gap;
      }

      // 8. Incline bench barbell press / EZ French press palmDir check (must be pronated/semi-pronated palmDir.x < 0)
      if (
        i === 0 &&
        b.kind === 'incline' &&
        pose.apparatus.barbell &&
        pose.palmDir.x > 0.5
      ) {
        errors.push(`incline barbell/EZ press has inverted palmDir.x=${pose.palmDir.x.toFixed(2)} (expected < 0)`);
      }

      // 10. Hip thrust direction check: pelvis must start LOW (below benchTopY) at p=0 and drive HIGH at p=0.5
      if (b.kind === 'hip_thrust') {
        if (i === 0) hipThrustStartY = pose.pelvisCenter.y;
        if (i === 12) hipThrustMidY = pose.pelvisCenter.y;
      }
    }

    // 11. Prone face/head clearance above floor (prevents face-planting in decline push-ups!)
    if (pose.orientation === 'prone' && pose.head.y < minProneHeadY) {
      minProneHeadY = pose.head.y;
    }

    // 12. PullupBar clearance against thorax, head & pelvis (prevents bar piercing chest/throat in Australian rows!)
    if (pose.apparatus.pullupBar) {
      const pb = pose.apparatus.pullupBar;
      const barA: Vec3 = { x: pb.x, y: pb.y, z: -pb.width * 0.5 };
      const barB: Vec3 = { x: pb.x, y: pb.y, z: pb.width * 0.5 };
      const caps = buildBodyCapsules(pose);
      for (const c of caps) {
        if (c.name !== 'thorax' && c.name !== 'head' && c.name !== 'pelvis') continue;
        const clear = segSegDist(barA, barB, c.a, c.b) - c.r - 0.02;
        if (clear < minBarClear) minBarClear = clear;
      }
    }

    // 13. Continuous thigh (_femAnt) & shin (_tibAnt) anterior vector check (catches 180° calf/glute flips!)
    const isSupine = pose.orientation === 'supine';
    const isProne = pose.orientation === 'prone';
    const tDx = pose.neckBase.x - pose.pelvisCenter.x;
    const fVx = pose.knees.right.x - pose.hips.right.x;
    const fVy = pose.knees.right.y - pose.hips.right.y;
    const fLen = Math.hypot(fVx, fVy) || 1;
    let femX = -fVy / fLen;
    let femY = fVx / fLen;
    if (isSupine || (isProne && tDx < 0)) {
      femX = -femX;
      femY = -femY;
    }
    const sVx = pose.ankles.right.x - pose.knees.right.x;
    const sVy = pose.ankles.right.y - pose.knees.right.y;
    const sLen = Math.hypot(sVx, sVy) || 1;
    let tibX = -sVy / sLen;
    let tibY = sVx / sLen;
    const ftDx = pose.footToes.right.x - pose.footHeels.right.x;
    const ftDy = pose.footToes.right.y - pose.footHeels.right.y;
    const ftLen = Math.hypot(ftDx, ftDy) || 1;
    if ((tibX * ftDx + tibY * ftDy) / ftLen < -0.1) {
      tibX = -tibX;
      tibY = -tibY;
    }
    if (prevFemR && prevTibR) {
      const fDot = Math.max(-1, Math.min(1, prevFemR.x * femX + prevFemR.y * femY));
      const tDot = Math.max(-1, Math.min(1, prevTibR.x * tibX + prevTibR.y * tibY));
      const fAng = (Math.acos(fDot) * 180) / Math.PI;
      const tAng = (Math.acos(tDot) * 180) / Math.PI;
      if (fAng > maxLegFlipDeg) maxLegFlipDeg = fAng;
      if (tAng > maxLegFlipDeg) maxLegFlipDeg = tAng;
    }
    prevFemR = { x: femX, y: femY, z: 0 };
    prevTibR = { x: tibX, y: tibY, z: 0 };

    // 14. Static torso anatomical orientation (catches upside-down supine or face-up prone mannequins!)
    const tDy = pose.neckBase.y - pose.pelvisCenter.y;
    const tLen = Math.hypot(tDx, tDy) || 1;
    const tUx = tDx / tLen;
    const tUy = tDy / tLen;
    const tAntX = isSupine ? -tUy : tUy;
    const tAntY = isSupine ? tUx : -tUx;
    if (!orientationIssue) {
      if (isSupine && tAntY < 0.22) {
        orientationIssue = `supine mannequin is upside-down/backwards (torsoAnt.y=${tAntY.toFixed(2)}, head must be +X!)`;
      } else if (isProne && tAntY > -0.15) {
        orientationIssue = `prone mannequin faces UP instead of DOWN (torsoAnt.y=${tAntY.toFixed(2)}, head must be +X!)`;
      }
    }

    // 15. Both-leg anatomical knee bend & shin/foot vs thigh alignment (catches backwards knees & 180° inverted calves!)
    if (!legAnatomyIssue) {
      for (const side of ['left', 'right'] as const) {
        const hip = pose.hips[side];
        const knee = pose.knees[side];
        const ankle = pose.ankles[side];
        const heel = pose.footHeels[side];
        const toe = pose.footToes[side];
        const lFx = knee.x - hip.x;
        const lFy = knee.y - hip.y;
        const lFLen = Math.hypot(lFx, lFy) || 1;
        let lFemX = -lFy / lFLen;
        let lFemY = lFx / lFLen;
        if (isSupine || (isProne && tUx < 0)) {
          lFemX = -lFemX;
          lFemY = -lFemY;
        }
        const lSx = ankle.x - knee.x;
        const lSy = ankle.y - knee.y;
        const lSLen = Math.hypot(lSx, lSy) || 1;
        let lTibX = -lSy / lSLen;
        let lTibY = lSx / lSLen;
        const lFtX = toe.x - heel.x;
        const lFtY = toe.y - heel.y;
        const lFtLen = Math.hypot(lFtX, lFtY) || 1;
        if ((lTibX * lFtX + lTibY * lFtY) / lFtLen < -0.1) {
          lTibX = -lTibX;
          lTibY = -lTibY;
        }
        const kneeBendDot = (lSx / lSLen) * lFemX + (lSy / lSLen) * lFemY;
        if (kneeBendDot > 0.22) {
          legAnatomyIssue = `p=${p.toFixed(2)} ${side} knee bends backwards/hyperextends (dot=${kneeBendDot.toFixed(2)})`;
          break;
        }
        const thighShinDot = (lFx / lFLen) * (lSx / lSLen) + (lFy / lFLen) * (lSy / lSLen);
        const femTibDot = lFemX * lTibX + lFemY * lTibY;
        if (thighShinDot > 0.45 && femTibDot < 0.0) {
          legAnatomyIssue = `p=${p.toFixed(2)} ${side} shin/foot inverted 180° vs thigh (femTibDot=${femTibDot.toFixed(2)})`;
          break;
        }
      }
    }

    // 16. Both-arm minimum elbow flexion angle (catches unrealistic <32° forearm-into-bicep over-folding!)
    for (const side of ['left', 'right'] as const) {
      const sh = pose.shoulders[side];
      const el = pose.elbows[side];
      const wr = pose.wrists[side];
      const uL = dist3(sh, el) || 1;
      const fL = dist3(wr, el) || 1;
      const dotE = ((sh.x - el.x) * (wr.x - el.x) + (sh.y - el.y) * (wr.y - el.y) + (sh.z - el.z) * (wr.z - el.z)) / (uL * fL);
      const eDeg = (Math.acos(Math.max(-1, Math.min(1, dotE))) * 180) / Math.PI;
      if (eDeg < minElbowDeg) minElbowDeg = eDeg;
    }
  }

  if (orientationIssue) errors.push(orientationIssue);
  if (legAnatomyIssue) errors.push(legAnatomyIssue);
  if (minElbowDeg < 32) {
    errors.push(`elbow over-folds unrealistically (${minElbowDeg.toFixed(0)}° < 32°)`);
  }

  if (maxBenchDrift > 0.02) {
    errors.push(`static bench drifts/resizes across frames (${(maxBenchDrift * 100).toFixed(1)}cm)`);
  }
  const isDynamicSquatToBox = maxPelvisY - minPelvisY >= 0.16;
  if (!isDynamicSquatToBox && maxSeatedGap > 0.138) {
    errors.push(`seated athlete floats above bench (pelvis-seat gap ${(maxSeatedGap * 100).toFixed(1)}cm)`);
  } else if (isDynamicSquatToBox && minSeatedGap < 900 && minSeatedGap > 0.138) {
    errors.push(`box squat athlete never touches box (min pelvis-seat gap ${(minSeatedGap * 100).toFixed(1)}cm)`);
  }
  if (minProneHeadY < 0.13) {
    errors.push(`prone head sinks into floor (min head.y=${minProneHeadY.toFixed(3)}m)`);
  }
  if (minBarClear < -0.005) {
    errors.push(`pullupBar clips body (${(minBarClear * 100).toFixed(1)}cm)`);
  }
  if (maxLegFlipDeg > 85) {
    errors.push(`leg/calf/glute anterior normal flips mid-rep (${maxLegFlipDeg.toFixed(0)}° jump!)`);
  }
  if (hipThrustStartY !== null && hipThrustMidY !== null && hipThrustMidY < hipThrustStartY + 0.12) {
    errors.push(`hip thrust pelvis does not drive upward (startY=${hipThrustStartY.toFixed(2)} -> midY=${hipThrustMidY.toFixed(2)})`);
  }
  if (minFootEdgeClear < 0.01) {
    errors.push(`calfBlock foot sinks at step edge (${minFootEdgeClear.toFixed(3)}m)`);
  }
  if (
    cableLenAtLowLift !== null &&
    cableLenAtHighLift !== null &&
    maxLift - minLift > 0.5 &&
    cableLenAtHighLift < cableLenAtLowLift - 0.02
  ) {
    warnings.push(
      `cable shortens as stack rises (lowLiftLen=${cableLenAtLowLift.toFixed(2)}m -> highLiftLen=${cableLenAtHighLift.toFixed(2)}m)`
    );
  }

  if (errors.length > 0 || warnings.length > 0) {
    console.log(`${errors.length ? 'FAIL' : 'WARN'} ${ex.id}:`, [...errors, ...warnings].join(' | '));
    totalErrors += errors.length;
    totalWarnings += warnings.length;
  }
}

console.log(
  `\nAudited ${targets.length} exercises: ${totalErrors} errors, ${totalWarnings} warnings.`
);
if (totalErrors > 0) process.exit(1);
