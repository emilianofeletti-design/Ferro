import * as THREE from 'three';
import type { MachineProp, Vec3 } from './exercisePoseSolver';

export interface GymMachineMaterials {
  steelMat: THREE.Material;
  darkFrameMat: THREE.Material;
  rubberMat: THREE.Material;
  padMat: THREE.Material;
  amberAccentMat: THREE.Material;
  cableMat: THREE.Material;
}

export interface GymMachinesRig {
  group: THREE.Group;
  update: (machine: MachineProp | undefined, stackLift01?: number) => void;
  dispose: () => void;
}

interface WeightStackRig {
  group: THREE.Group;
  movingGroup: THREE.Group;
  maxLift: number;
}

// Pre-allocated scratch objects (zero GC per frame)
const _mA = new THREE.Vector3();
const _mB = new THREE.Vector3();
const _mDir = new THREE.Vector3();
const _mUp = new THREE.Vector3(0, 1, 0);
const _mQuat = new THREE.Quaternion();

function orientCylinderBetween(
  mesh: THREE.Mesh,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  radius: number
) {
  _mA.set(ax, ay, az);
  _mB.set(bx, by, bz);
  const dist = Math.max(0.015, _mA.distanceTo(_mB));
  mesh.position.copy(_mA).lerp(_mB, 0.5);
  _mDir.subVectors(_mB, _mA).divideScalar(dist);
  _mQuat.setFromUnitVectors(_mUp, _mDir);
  mesh.quaternion.copy(_mQuat);
  mesh.scale.set(radius, dist, radius);
}

function orientBoxBetween(
  mesh: THREE.Mesh,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  thicknessX: number,
  thicknessZ: number
) {
  _mA.set(ax, ay, az);
  _mB.set(bx, by, bz);
  const dist = Math.max(0.015, _mA.distanceTo(_mB));
  mesh.position.copy(_mA).lerp(_mB, 0.5);
  _mDir.subVectors(_mB, _mA).divideScalar(dist);
  _mQuat.setFromUnitVectors(_mUp, _mDir);
  mesh.quaternion.copy(_mQuat);
  mesh.scale.set(thicknessX, dist, thicknessZ);
}

function buildWeightStack(
  parent: THREE.Group,
  boxGeo: THREE.BufferGeometry,
  cylGeo: THREE.BufferGeometry,
  darkFrameMat: THREE.Material,
  rubberMat: THREE.Material,
  steelMat: THREE.Material,
  amberAccentMat: THREE.Material,
  x: number,
  z: number,
  height = 1.48,
  plateCount = 10
): WeightStackRig {
  const stack = new THREE.Group();
  stack.position.set(x, 0, z);

  // Side shroud pillars
  for (const dz of [-0.145, 0.145]) {
    const col = new THREE.Mesh(boxGeo, darkFrameMat);
    col.position.set(0, height * 0.5, dz);
    col.scale.set(0.048, height, 0.036);
    col.castShadow = true;
    stack.add(col);
  }
  // Guide rods
  for (const dz of [-0.08, 0.08]) {
    const rod = new THREE.Mesh(cylGeo, steelMat);
    rod.position.set(0, height * 0.5, dz);
    rod.scale.set(0.008, height - 0.06, 0.008);
    stack.add(rod);
  }

  // Stacked rubberized cast-iron plates: bottom unused plates stay seated, upper selected plates + pin lift!
  const plateH = 0.068;
  const gap = 0.016;
  const selectedIdx = Math.max(2, Math.floor(plateCount * 0.42));
  const movingGroup = new THREE.Group();

  for (let i = 0; i < plateCount; i++) {
    const p = new THREE.Mesh(boxGeo, rubberMat);
    p.position.set(0, 0.10 + i * (plateH + gap), 0);
    p.scale.set(0.11, plateH, 0.25);
    p.castShadow = true;
    if (i < selectedIdx) {
      stack.add(p);
    } else {
      movingGroup.add(p);
    }
  }
  // Amber selector pin inserted into bottom selected plate (rides with movingGroup)
  const pin = new THREE.Mesh(cylGeo, amberAccentMat);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0.072, 0.10 + selectedIdx * (plateH + gap), 0);
  pin.scale.set(0.012, 0.06, 0.012);
  movingGroup.add(pin);

  // Top head-plate chrome collar that travels smoothly along the guide rods
  const topPlateY = 0.10 + (plateCount - 1) * (plateH + gap);
  const headPlate = new THREE.Mesh(boxGeo, steelMat);
  headPlate.position.set(0, topPlateY + plateH * 0.62, 0);
  headPlate.scale.set(0.095, 0.024, 0.23);
  movingGroup.add(headPlate);

  stack.add(movingGroup);

  // Base foot & top cap
  const base = new THREE.Mesh(boxGeo, darkFrameMat);
  base.position.set(0, 0.025, 0);
  base.scale.set(0.28, 0.05, 0.36);
  base.receiveShadow = true;
  stack.add(base);

  const cap = new THREE.Mesh(boxGeo, darkFrameMat);
  cap.position.set(0, height + 0.02, 0);
  cap.scale.set(0.18, 0.04, 0.34);
  stack.add(cap);

  const maxLift = Math.max(0.20, Math.min(0.42, height - (topPlateY + plateH * 0.75) - 0.06));
  parent.add(stack);
  return { group: stack, movingGroup, maxLift };
}

function addPlatePair(
  parent: THREE.Group,
  cylGeo: THREE.BufferGeometry,
  rubberMat: THREE.Material,
  amberAccentMat: THREE.Material,
  radius: number,
  thickness: number,
  halfSpanZ: number
): THREE.Group {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(cylGeo, rubberMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.z = side * halfSpanZ;
    plate.scale.set(radius, thickness, radius);
    plate.castShadow = true;
    g.add(plate);

    const ring = new THREE.Mesh(cylGeo, amberAccentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.z = side * (halfSpanZ + thickness * 0.52);
    ring.scale.set(radius * 0.65, 0.008, radius * 0.65);
    g.add(ring);
  }
  parent.add(g);
  return g;
}

export function createGymMachinesRig(
  boxGeo: THREE.BufferGeometry,
  cylGeo: THREE.BufferGeometry,
  mats: GymMachineMaterials
): GymMachinesRig {
  const group = new THREE.Group();
  const { steelMat, darkFrameMat, rubberMat, padMat, amberAccentMat, cableMat } = mats;

  // Extra PBR material for brushed metallic rails / footplates
  const brushedMat = new THREE.MeshStandardMaterial({
    color: '#64748B',
    roughness: 0.32,
    metalness: 0.85,
  });

  // Helper to create a clean dark upright post pair with base feet
  const makeRackGroup = (isSmith: boolean) => {
    const g = new THREE.Group();
    const uprights: THREE.Mesh[] = [];
    const bases: THREE.Mesh[] = [];
    const hooks: THREE.Mesh[] = [];
    const safeties: THREE.Mesh[] = [];
    const rails: THREE.Mesh[] = [];

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const post = new THREE.Mesh(boxGeo, darkFrameMat);
      post.castShadow = true;
      g.add(post);
      uprights.push(post);

      const foot = new THREE.Mesh(boxGeo, darkFrameMat);
      foot.receiveShadow = true;
      g.add(foot);
      bases.push(foot);

      const hook = new THREE.Mesh(boxGeo, amberAccentMat);
      g.add(hook);
      hooks.push(hook);

      const saf = new THREE.Mesh(boxGeo, brushedMat);
      g.add(saf);
      safeties.push(saf);

      if (isSmith) {
        const rail = new THREE.Mesh(cylGeo, steelMat);
        g.add(rail);
        rails.push(rail);
        // Weight storage horn
        const horn = new THREE.Mesh(cylGeo, steelMat);
        horn.rotation.x = Math.PI / 2;
        horn.position.set(-0.08, 0.72, side * 0.76);
        horn.scale.set(0.022, 0.22, 0.022);
        g.add(horn);
      }
    }
    const cross = new THREE.Mesh(boxGeo, darkFrameMat);
    g.add(cross);

    let smithCarriageL: THREE.Mesh | null = null;
    let smithCarriageR: THREE.Mesh | null = null;
    if (isSmith) {
      smithCarriageL = new THREE.Mesh(cylGeo, amberAccentMat);
      smithCarriageR = new THREE.Mesh(cylGeo, amberAccentMat);
      g.add(smithCarriageL, smithCarriageR);
    }

    g.visible = false;
    group.add(g);
    return { g, uprights, bases, hooks, safeties, rails, cross, smithCarriageL, smithCarriageR };
  };

  // 1) Bench / Squat Rack
  const rack = makeRackGroup(false);

  // 2) Smith Machine
  const smith = makeRackGroup(true);

  // 3) Converging Chest Press / Shoulder Press Machine (shared chassis with dynamic arms!)
  const leverPressGroup = new THREE.Group();
  const lpBase = new THREE.Mesh(boxGeo, darkFrameMat);
  lpBase.position.set(-0.36, 0.03, 0);
  lpBase.scale.set(1.22, 0.06, 0.78);
  lpBase.receiveShadow = true;
  leverPressGroup.add(lpBase);

  const lpSpine = new THREE.Mesh(boxGeo, darkFrameMat);
  lpSpine.position.set(-0.78, 1.02, 0);
  lpSpine.scale.set(0.11, 2.02, 0.14);
  lpSpine.castShadow = true;
  leverPressGroup.add(lpSpine);

  const lpTopBoom = new THREE.Mesh(boxGeo, darkFrameMat);
  leverPressGroup.add(lpTopBoom);

  const lpPivotHousing = new THREE.Mesh(cylGeo, brushedMat);
  lpPivotHousing.rotation.x = Math.PI / 2;
  leverPressGroup.add(lpPivotHousing);

  const leverStack = buildWeightStack(leverPressGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, -0.96, 0, 1.54, 10);

  const lpArmL = new THREE.Mesh(boxGeo, brushedMat);
  const lpArmR = new THREE.Mesh(boxGeo, brushedMat);
  const lpHandleL = new THREE.Mesh(cylGeo, amberAccentMat);
  const lpHandleR = new THREE.Mesh(cylGeo, amberAccentMat);
  const lpUpperL = new THREE.Mesh(boxGeo, darkFrameMat);
  const lpUpperR = new THREE.Mesh(boxGeo, darkFrameMat);
  const lpCamL = new THREE.Mesh(cylGeo, amberAccentMat);
  const lpCamR = new THREE.Mesh(cylGeo, amberAccentMat);
  lpCamL.rotation.x = Math.PI / 2;
  lpCamR.rotation.x = Math.PI / 2;
  leverPressGroup.add(lpArmL, lpArmR, lpHandleL, lpHandleR, lpUpperL, lpUpperR, lpCamL, lpCamR);

  // Side weight pegs on arms for realistic look
  const lpPinL = new THREE.Mesh(cylGeo, rubberMat);
  const lpPinR = new THREE.Mesh(cylGeo, rubberMat);
  lpPinL.rotation.x = Math.PI / 2;
  lpPinR.rotation.x = Math.PI / 2;
  leverPressGroup.add(lpPinL, lpPinR);
  leverPressGroup.visible = false;
  group.add(leverPressGroup);

  // 4) Pec Deck / Reverse Pec Deck Rotary Machine
  const pecDeckGroup = new THREE.Group();
  const pdBase = new THREE.Mesh(boxGeo, darkFrameMat);
  pdBase.position.set(-0.22, 0.03, 0);
  pdBase.scale.set(1.12, 0.06, 0.72);
  pdBase.receiveShadow = true;
  pecDeckGroup.add(pdBase);

  const pdTower = new THREE.Mesh(boxGeo, darkFrameMat);
  pdTower.position.set(-0.56, 1.04, 0);
  pdTower.scale.set(0.11, 2.08, 0.14);
  pdTower.castShadow = true;
  pecDeckGroup.add(pdTower);

  const pecStack = buildWeightStack(pecDeckGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, -0.74, 0, 1.62, 11);

  const pdBoom = new THREE.Mesh(boxGeo, darkFrameMat);
  pdBoom.position.set(-0.24, 1.94, 0);
  pdBoom.scale.set(0.72, 0.085, 0.14);
  pecDeckGroup.add(pdBoom);

  const pdTurret = new THREE.Mesh(cylGeo, amberAccentMat);
  pdTurret.position.set(0.02, 1.88, 0);
  pdTurret.scale.set(0.10, 0.12, 0.10);
  pecDeckGroup.add(pdTurret);

  const pdArmL = new THREE.Mesh(boxGeo, brushedMat);
  const pdArmR = new THREE.Mesh(boxGeo, brushedMat);
  const pdDropL = new THREE.Mesh(boxGeo, darkFrameMat);
  const pdDropR = new THREE.Mesh(boxGeo, darkFrameMat);
  const pdGripL = new THREE.Mesh(cylGeo, amberAccentMat);
  const pdGripR = new THREE.Mesh(cylGeo, amberAccentMat);
  const pdPadL = new THREE.Mesh(boxGeo, padMat);
  const pdPadR = new THREE.Mesh(boxGeo, padMat);
  pecDeckGroup.add(pdArmL, pdArmR, pdDropL, pdDropR, pdGripL, pdGripR, pdPadL, pdPadR);
  pecDeckGroup.visible = false;
  group.add(pecDeckGroup);

  // 5) Lat Pulldown Tower Station
  const latGroup = new THREE.Group();
  const latBase = new THREE.Mesh(boxGeo, darkFrameMat);
  latBase.position.set(0.28, 0.03, 0);
  latBase.scale.set(1.24, 0.06, 0.72);
  latBase.receiveShadow = true;
  latGroup.add(latBase);

  const latTower = new THREE.Mesh(boxGeo, darkFrameMat);
  latTower.position.set(0.68, 1.16, 0);
  latTower.scale.set(0.11, 2.32, 0.14);
  latTower.castShadow = true;
  latGroup.add(latTower);

  const latStack = buildWeightStack(latGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, 0.85, 0, 1.72, 12);

  const latBoom = new THREE.Mesh(boxGeo, darkFrameMat);
  latBoom.position.set(0.36, 2.24, 0);
  latBoom.scale.set(0.76, 0.085, 0.11);
  latGroup.add(latBoom);

  const latPulleyTop = new THREE.Mesh(cylGeo, amberAccentMat);
  latPulleyTop.rotation.x = Math.PI / 2;
  latPulleyTop.scale.set(0.062, 0.035, 0.062);
  latGroup.add(latPulleyTop);

  const latPulleyRear = new THREE.Mesh(cylGeo, amberAccentMat);
  latPulleyRear.rotation.x = Math.PI / 2;
  latPulleyRear.position.set(0.68, 2.24, 0);
  latPulleyRear.scale.set(0.055, 0.032, 0.055);
  latGroup.add(latPulleyRear);

  const latTopCable = new THREE.Mesh(cylGeo, cableMat);
  const latPullCable = new THREE.Mesh(cylGeo, cableMat);
  const latBar = new THREE.Mesh(cylGeo, steelMat);
  const latBarGripL = new THREE.Mesh(cylGeo, rubberMat);
  const latBarGripR = new THREE.Mesh(cylGeo, rubberMat);
  // Dedicated parallel neutral-grip V-bar / MAG attachment for ex_lat_machine_neutra
  const latNeuClip = new THREE.Mesh(boxGeo, amberAccentMat);
  latNeuClip.scale.set(0.036, 0.044, 0.036);
  const latNeuYokeL = new THREE.Mesh(cylGeo, steelMat);
  const latNeuYokeR = new THREE.Mesh(cylGeo, steelMat);
  const latNeuCross = new THREE.Mesh(cylGeo, steelMat);
  const latNeuGripL = new THREE.Mesh(cylGeo, amberAccentMat);
  const latNeuGripR = new THREE.Mesh(cylGeo, amberAccentMat);
  latNeuGripL.rotation.z = Math.PI / 2;
  latNeuGripR.rotation.z = Math.PI / 2;
  const latNeuCapFL = new THREE.Mesh(cylGeo, brushedMat);
  const latNeuCapRL = new THREE.Mesh(cylGeo, brushedMat);
  const latNeuCapFR = new THREE.Mesh(cylGeo, brushedMat);
  const latNeuCapRR = new THREE.Mesh(cylGeo, brushedMat);
  latNeuCapFL.rotation.z = Math.PI / 2;
  latNeuCapRL.rotation.z = Math.PI / 2;
  latNeuCapFR.rotation.z = Math.PI / 2;
  latNeuCapRR.rotation.z = Math.PI / 2;
  const latThighPost = new THREE.Mesh(boxGeo, brushedMat);
  const latThighRoll = new THREE.Mesh(cylGeo, padMat);
  latThighRoll.rotation.x = Math.PI / 2;
  latGroup.add(
    latTopCable,
    latPullCable,
    latBar,
    latBarGripL,
    latBarGripR,
    latNeuClip,
    latNeuYokeL,
    latNeuYokeR,
    latNeuCross,
    latNeuGripL,
    latNeuGripR,
    latNeuCapFL,
    latNeuCapRL,
    latNeuCapFR,
    latNeuCapRR,
    latThighPost,
    latThighRoll
  );
  latGroup.visible = false;
  group.add(latGroup);

  // 6) Seated Cable Row Station
  const rowStationGroup = new THREE.Group();
  const rsBase = new THREE.Mesh(boxGeo, darkFrameMat);
  rsBase.position.set(0.34, 0.03, 0);
  rsBase.scale.set(1.56, 0.06, 0.64);
  rsBase.receiveShadow = true;
  rowStationGroup.add(rsBase);

  const rsTower = new THREE.Mesh(boxGeo, darkFrameMat);
  rsTower.position.set(1.06, 1.05, 0);
  rsTower.scale.set(0.11, 2.10, 0.14);
  rowStationGroup.add(rsTower);

  const rowStack = buildWeightStack(rowStationGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, 1.24, 0, 1.62, 11);

  const rsFootplateL = new THREE.Mesh(boxGeo, brushedMat);
  const rsFootplateR = new THREE.Mesh(boxGeo, brushedMat);
  rsFootplateL.rotation.z = -Math.PI / 6;
  rsFootplateR.rotation.z = -Math.PI / 6;
  const rsFootPostL = new THREE.Mesh(boxGeo, darkFrameMat);
  const rsFootPostR = new THREE.Mesh(boxGeo, darkFrameMat);
  rowStationGroup.add(rsFootplateL, rsFootplateR, rsFootPostL, rsFootPostR);

  const rsPulley = new THREE.Mesh(cylGeo, amberAccentMat);
  rsPulley.rotation.x = Math.PI / 2;
  rsPulley.scale.set(0.058, 0.032, 0.058);
  rowStationGroup.add(rsPulley);

  const rsCable = new THREE.Mesh(cylGeo, cableMat);
  const rsClip = new THREE.Mesh(boxGeo, brushedMat);
  rsClip.scale.set(0.028, 0.028, 0.028);
  const rsArmL = new THREE.Mesh(cylGeo, steelMat);
  const rsArmR = new THREE.Mesh(cylGeo, steelMat);
  const rsGripL = new THREE.Mesh(cylGeo, rubberMat);
  const rsGripR = new THREE.Mesh(cylGeo, rubberMat);
  const rsGripCapL = new THREE.Mesh(cylGeo, amberAccentMat);
  const rsGripCapR = new THREE.Mesh(cylGeo, amberAccentMat);
  rowStationGroup.add(rsCable, rsClip, rsArmL, rsArmR, rsGripL, rsGripR, rsGripCapL, rsGripCapR);
  rowStationGroup.visible = false;
  group.add(rowStationGroup);

  // 7) 45° Leg Press Machine
  const legPressGroup = new THREE.Group();
  const lp45Base = new THREE.Mesh(boxGeo, darkFrameMat);
  lp45Base.position.set(0.12, 0.03, 0);
  lp45Base.scale.set(1.62, 0.06, 0.88);
  lp45Base.receiveShadow = true;
  legPressGroup.add(lp45Base);

  const lp45RearTower = new THREE.Mesh(boxGeo, darkFrameMat);
  lp45RearTower.position.set(0.76, 0.82, 0);
  lp45RearTower.scale.set(0.12, 1.62, 0.72);
  legPressGroup.add(lp45RearTower);

  // Twin 45° angled guide rails
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(cylGeo, steelMat);
    orientCylinderBetween(rail, -0.18, 0.56, side * 0.31, 0.78, 1.52, side * 0.31, 0.022);
    legPressGroup.add(rail);

    const railSupport = new THREE.Mesh(boxGeo, darkFrameMat);
    orientBoxBetween(railSupport, -0.18, 0.06, side * 0.31, -0.18, 0.56, side * 0.31, 0.055, 0.055);
    legPressGroup.add(railSupport);

    // Seat side grip handles
    const handle = new THREE.Mesh(cylGeo, amberAccentMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.24, 0.38, side * 0.28);
    handle.scale.set(0.015, 0.32, 0.015);
    legPressGroup.add(handle);
  }

  const lp45Sled = new THREE.Group();
  const sledPlate = new THREE.Mesh(boxGeo, brushedMat);
  sledPlate.scale.set(0.065, 0.58, 0.68);
  sledPlate.rotation.z = Math.PI / 4;
  sledPlate.receiveShadow = true;
  lp45Sled.add(sledPlate);

  const sledFrame = new THREE.Mesh(boxGeo, darkFrameMat);
  sledFrame.position.set(0.07, 0.07, 0);
  sledFrame.scale.set(0.08, 0.52, 0.64);
  sledFrame.rotation.z = Math.PI / 4;
  lp45Sled.add(sledFrame);

  // Weight horns + loaded plates on sled
  const horn = new THREE.Mesh(cylGeo, steelMat);
  horn.rotation.x = Math.PI / 2;
  horn.position.set(0.11, 0.14, 0);
  horn.scale.set(0.022, 1.04, 0.022);
  lp45Sled.add(horn);
  addPlatePair(lp45Sled, cylGeo, rubberMat, amberAccentMat, 0.20, 0.055, 0.44);
  legPressGroup.add(lp45Sled);
  legPressGroup.visible = false;
  group.add(legPressGroup);

  // 8) Hack Squat Machine (rails & backrest sloped -36° from vertical = +0.628 rad in Three.js)
  const hackGroup = new THREE.Group();
  const hsBase = new THREE.Mesh(boxGeo, darkFrameMat);
  hsBase.position.set(-0.10, 0.03, 0);
  hsBase.scale.set(1.48, 0.06, 0.88);
  hackGroup.add(hsBase);

  // Angled footplate facing UP-AND-BACK (+0.593 rad = +34°) directly toward lifter's shins & torso
  const hsFootplate = new THREE.Mesh(boxGeo, brushedMat);
  hsFootplate.position.set(0.32, 0.18, 0);
  hsFootplate.rotation.z = 0.593;
  hsFootplate.scale.set(0.58, 0.045, 0.68);
  hackGroup.add(hsFootplate);
  const hsFootSupport = new THREE.Mesh(boxGeo, darkFrameMat);
  hsFootSupport.position.set(0.42, 0.11, 0);
  hsFootSupport.scale.set(0.18, 0.14, 0.58);
  hackGroup.add(hsFootSupport);

  // Guide rails & vertical rear support towers matched collinearly to railDir = (-sin 36°, cos 36°)
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(cylGeo, steelMat);
    orientCylinderBetween(rail, 0.24, 0.10, side * 0.28, -0.74, 1.45, side * 0.28, 0.022);
    hackGroup.add(rail);

    const upright = new THREE.Mesh(boxGeo, darkFrameMat);
    orientBoxBetween(upright, -0.74, 0.06, side * 0.28, -0.74, 1.45, side * 0.28, 0.06, 0.06);
    hackGroup.add(upright);
  }
  const hsTopCross = new THREE.Mesh(boxGeo, darkFrameMat);
  hsTopCross.position.set(-0.74, 1.45, 0);
  hsTopCross.scale.set(0.065, 0.065, 0.62);
  hackGroup.add(hsTopCross);

  // Carriage oriented directly with backrest slope (+0.628 rad): +Y_local = up-rail, +X_local = toward chest
  const hsCarriage = new THREE.Group();
  hsCarriage.rotation.z = 0.628;
  const hsBackPad = new THREE.Mesh(boxGeo, padMat);
  hsBackPad.scale.set(0.08, 0.58, 0.34);
  hsCarriage.add(hsBackPad);
  const hsSledSpine = new THREE.Mesh(boxGeo, darkFrameMat);
  hsSledSpine.position.set(-0.075, 0, 0);
  hsSledSpine.scale.set(0.055, 0.64, 0.56);
  hsCarriage.add(hsSledSpine);
  for (const side of [-1, 1]) {
    const shArm = new THREE.Mesh(boxGeo, darkFrameMat);
    shArm.position.set(0.02, 0.28, side * 0.175);
    shArm.scale.set(0.24, 0.045, 0.05);
    hsCarriage.add(shArm);
    const shPad = new THREE.Mesh(boxGeo, padMat);
    shPad.position.set(0.11, 0.25, side * 0.175);
    shPad.scale.set(0.20, 0.085, 0.11);
    hsCarriage.add(shPad);
    const shGripStem = new THREE.Mesh(cylGeo, brushedMat);
    shGripStem.position.set(0.19, 0.22, side * 0.22);
    shGripStem.rotation.x = side * 0.45;
    shGripStem.scale.set(0.015, 0.12, 0.015);
    hsCarriage.add(shGripStem);
    const shGrip = new THREE.Mesh(cylGeo, amberAccentMat);
    shGrip.position.set(0.20, 0.14, side * 0.24);
    shGrip.scale.set(0.018, 0.16, 0.018);
    hsCarriage.add(shGrip);
  }
  const hsPlates = addPlatePair(hsCarriage, cylGeo, rubberMat, amberAccentMat, 0.19, 0.052, 0.38);
  hsPlates.position.set(-0.06, -0.06, 0);
  hackGroup.add(hsCarriage);
  hackGroup.visible = false;
  group.add(hackGroup);

  // 9) Rotary Leg Machine (Leg Extension / Seated Leg Curl / Lying Leg Curl)
  const legRotaryGroup = new THREE.Group();
  const lrBase = new THREE.Mesh(boxGeo, darkFrameMat);
  lrBase.position.set(-0.08, 0.03, 0);
  lrBase.scale.set(1.32, 0.06, 0.72);
  lrBase.receiveShadow = true;
  legRotaryGroup.add(lrBase);

  const lrStack = buildWeightStack(legRotaryGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, -0.14, -0.46, 1.32, 9);

  const lrPivotPost = new THREE.Mesh(boxGeo, darkFrameMat);
  const lrCamWheel = new THREE.Mesh(cylGeo, brushedMat);
  lrCamWheel.rotation.x = Math.PI / 2;
  const lrCamHub = new THREE.Mesh(cylGeo, amberAccentMat);
  lrCamHub.rotation.x = Math.PI / 2;
  const lrLeverArm = new THREE.Mesh(boxGeo, brushedMat);
  const lrAnklePad = new THREE.Mesh(cylGeo, padMat);
  lrAnklePad.rotation.x = Math.PI / 2;
  const lrThighPad = new THREE.Mesh(cylGeo, padMat);
  lrThighPad.rotation.x = Math.PI / 2;
  const lrThighArm = new THREE.Mesh(boxGeo, darkFrameMat);
  const lrHandleL = new THREE.Mesh(cylGeo, amberAccentMat);
  const lrHandleR = new THREE.Mesh(cylGeo, amberAccentMat);
  lrHandleL.rotation.z = Math.PI / 2;
  lrHandleR.rotation.z = Math.PI / 2;
  legRotaryGroup.add(
    lrPivotPost,
    lrCamWheel,
    lrCamHub,
    lrLeverArm,
    lrAnklePad,
    lrThighPad,
    lrThighArm,
    lrHandleL,
    lrHandleR
  );
  legRotaryGroup.visible = false;
  group.add(legRotaryGroup);

  // 10) Calf Machines (Standing & Seated)
  const calfStandGroup = new THREE.Group();
  const csBase = new THREE.Mesh(boxGeo, darkFrameMat);
  csBase.position.set(-0.14, 0.03, 0);
  csBase.scale.set(1.06, 0.06, 0.72);
  calfStandGroup.add(csBase);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(boxGeo, darkFrameMat);
    post.position.set(-0.46, 0.96, side * 0.28);
    post.scale.set(0.08, 1.92, 0.08);
    calfStandGroup.add(post);
  }
  const calfStandStack = buildWeightStack(calfStandGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, -0.58, 0, 1.60, 10);
  const csYoke = new THREE.Mesh(boxGeo, brushedMat);
  const csPadL = new THREE.Mesh(boxGeo, padMat);
  const csPadR = new THREE.Mesh(boxGeo, padMat);
  calfStandGroup.add(csYoke, csPadL, csPadR);
  calfStandGroup.visible = false;
  group.add(calfStandGroup);

  const calfSitGroup = new THREE.Group();
  const cseBase = new THREE.Mesh(boxGeo, darkFrameMat);
  cseBase.position.set(0.06, 0.03, 0);
  cseBase.scale.set(1.08, 0.06, 0.56);
  calfSitGroup.add(cseBase);
  const csePivotPost = new THREE.Mesh(boxGeo, darkFrameMat);
  csePivotPost.position.set(0.46, 0.34, 0);
  csePivotPost.scale.set(0.07, 0.62, 0.14);
  calfSitGroup.add(csePivotPost);
  const cseLever = new THREE.Mesh(boxGeo, brushedMat);
  const cseKneePad = new THREE.Mesh(cylGeo, padMat);
  cseKneePad.rotation.x = Math.PI / 2;
  const csePlates = addPlatePair(calfSitGroup, cylGeo, rubberMat, amberAccentMat, 0.15, 0.042, 0.22);
  calfSitGroup.add(cseLever, cseKneePad);
  calfSitGroup.visible = false;
  group.add(calfSitGroup);

  // 11) Hip Abductor Machine
  const abductorGroup = new THREE.Group();
  const abBase = new THREE.Mesh(boxGeo, darkFrameMat);
  abBase.position.set(0.0, 0.03, 0);
  abBase.scale.set(1.12, 0.06, 0.78);
  abductorGroup.add(abBase);
  const abductorStack = buildWeightStack(abductorGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, -0.52, 0, 1.38, 9);
  const abArmL = new THREE.Mesh(boxGeo, brushedMat);
  const abArmR = new THREE.Mesh(boxGeo, brushedMat);
  const abPadL = new THREE.Mesh(boxGeo, padMat);
  const abPadR = new THREE.Mesh(boxGeo, padMat);
  const abFootL = new THREE.Mesh(boxGeo, darkFrameMat);
  const abFootR = new THREE.Mesh(boxGeo, darkFrameMat);
  abductorGroup.add(abArmL, abArmR, abPadL, abPadR, abFootL, abFootR);
  abductorGroup.visible = false;
  group.add(abductorGroup);

  // 12) Lateral Raise Machine
  const lateralMachGroup = new THREE.Group();
  const lmBase = new THREE.Mesh(boxGeo, darkFrameMat);
  lmBase.position.set(-0.18, 0.03, 0);
  lmBase.scale.set(0.96, 0.06, 0.72);
  lateralMachGroup.add(lmBase);
  const lateralStack = buildWeightStack(lateralMachGroup, boxGeo, cylGeo, darkFrameMat, rubberMat, steelMat, amberAccentMat, -0.56, 0, 1.48, 8);
  const lmArmL = new THREE.Mesh(boxGeo, brushedMat);
  const lmArmR = new THREE.Mesh(boxGeo, brushedMat);
  const lmPadL = new THREE.Mesh(boxGeo, padMat);
  const lmPadR = new THREE.Mesh(boxGeo, padMat);
  const lmHubL = new THREE.Mesh(cylGeo, amberAccentMat);
  const lmHubR = new THREE.Mesh(cylGeo, amberAccentMat);
  lmHubL.rotation.z = Math.PI / 2;
  lmHubR.rotation.z = Math.PI / 2;
  lateralMachGroup.add(lmArmL, lmArmR, lmPadL, lmPadR, lmHubL, lmHubR);
  lateralMachGroup.visible = false;
  group.add(lateralMachGroup);

  // 13) Preacher Curl Frame
  const preacherGroup = new THREE.Group();
  const prBase = new THREE.Mesh(boxGeo, darkFrameMat);
  prBase.position.set(0.06, 0.03, 0);
  prBase.scale.set(0.86, 0.06, 0.56);
  preacherGroup.add(prBase);
  const prMast = new THREE.Mesh(boxGeo, darkFrameMat);
  const prCatchL = new THREE.Mesh(boxGeo, amberAccentMat);
  const prCatchR = new THREE.Mesh(boxGeo, amberAccentMat);
  preacherGroup.add(prMast, prCatchL, prCatchR);
  preacherGroup.visible = false;
  group.add(preacherGroup);

  // 14) T-Bar Row Station (Landmine T-Bar w/ front-loaded coaxial plates & V-handle, OR Commercial 45° Chest-Supported T-Bar Machine)
  const tbarGroup = new THREE.Group();
  const tbBase = new THREE.Mesh(boxGeo, darkFrameMat);
  const tbBaseRailL = new THREE.Mesh(boxGeo, darkFrameMat);
  const tbBaseRailR = new THREE.Mesh(boxGeo, darkFrameMat);
  const tbFootBracket = new THREE.Mesh(boxGeo, darkFrameMat);
  const tbFootL = new THREE.Mesh(boxGeo, brushedMat);
  const tbFootR = new THREE.Mesh(boxGeo, brushedMat);
  const tbPadPost = new THREE.Mesh(boxGeo, darkFrameMat);
  const tbChestPad = new THREE.Mesh(boxGeo, padMat);
  const tbPivot = new THREE.Mesh(boxGeo, amberAccentMat);
  const tbShaft = new THREE.Mesh(cylGeo, steelMat);
  const tbHandleCollar = new THREE.Mesh(cylGeo, darkFrameMat);
  const tbYokeArmL = new THREE.Mesh(boxGeo, brushedMat);
  const tbYokeArmR = new THREE.Mesh(boxGeo, brushedMat);
  const tbHandleStemL = new THREE.Mesh(cylGeo, steelMat);
  const tbHandleStemR = new THREE.Mesh(cylGeo, steelMat);
  const tbHandleGripL = new THREE.Mesh(cylGeo, amberAccentMat);
  const tbHandleGripR = new THREE.Mesh(cylGeo, amberAccentMat);
  // Coaxial plate stack loaded cleanly onto the FRONT sleeve (Landmine T-Bar Row)
  const tbPlateGroup = new THREE.Group();
  for (let pi = 0; pi < 2; pi++) {
    const offY = (pi - 0.5) * 0.052;
    const plate = new THREE.Mesh(cylGeo, rubberMat);
    plate.position.set(0, offY, 0);
    plate.scale.set(0.155, 0.042, 0.155);
    plate.castShadow = true;
    tbPlateGroup.add(plate);
    const rim = new THREE.Mesh(cylGeo, amberAccentMat);
    rim.position.set(0, offY, 0);
    rim.scale.set(0.068, 0.045, 0.068);
    tbPlateGroup.add(rim);
  }
  // Chest-supported weight horn & side plates (used only when chestPad is present)
  const tbChestHorn = new THREE.Mesh(cylGeo, brushedMat);
  const tbChestPlates = addPlatePair(tbarGroup, cylGeo, rubberMat, amberAccentMat, 0.17, 0.044, 0.24);
  tbarGroup.add(
    tbBase,
    tbBaseRailL,
    tbBaseRailR,
    tbFootBracket,
    tbFootL,
    tbFootR,
    tbPadPost,
    tbChestPad,
    tbPivot,
    tbShaft,
    tbHandleCollar,
    tbYokeArmL,
    tbYokeArmR,
    tbHandleStemL,
    tbHandleStemR,
    tbHandleGripL,
    tbHandleGripR,
    tbPlateGroup,
    tbChestHorn
  );
  tbarGroup.visible = false;
  group.add(tbarGroup);

  // 15) 45° Roman Chair (Hyperextension) — Commercial split-pad frame completely clear of legs & torso
  const romanGroup = new THREE.Group();
  const rcBaseL = new THREE.Mesh(boxGeo, darkFrameMat);
  rcBaseL.position.set(-0.18, 0.03, -0.27);
  rcBaseL.scale.set(1.06, 0.06, 0.07);
  const rcBaseR = new THREE.Mesh(boxGeo, darkFrameMat);
  rcBaseR.position.set(-0.18, 0.03, 0.27);
  rcBaseR.scale.set(1.06, 0.06, 0.07);
  const rcBaseCrossF = new THREE.Mesh(boxGeo, darkFrameMat);
  rcBaseCrossF.position.set(0.28, 0.03, 0);
  rcBaseCrossF.scale.set(0.07, 0.06, 0.60);
  const rcBaseCrossR = new THREE.Mesh(boxGeo, darkFrameMat);
  rcBaseCrossR.position.set(-0.64, 0.03, 0);
  rcBaseCrossR.scale.set(0.07, 0.06, 0.60);
  const rcBeam = new THREE.Mesh(boxGeo, darkFrameMat);
  const rcFrontLeg = new THREE.Mesh(boxGeo, darkFrameMat);
  const rcPadCarriage = new THREE.Mesh(boxGeo, darkFrameMat);
  const rcHipPadL = new THREE.Mesh(boxGeo, padMat);
  const rcHipPadR = new THREE.Mesh(boxGeo, padMat);
  const rcHandleL = new THREE.Mesh(cylGeo, amberAccentMat);
  const rcHandleR = new THREE.Mesh(cylGeo, amberAccentMat);
  const rcFootplate = new THREE.Mesh(boxGeo, brushedMat);
  const rcFootBracket = new THREE.Mesh(boxGeo, darkFrameMat);
  const rcAnkleArmL = new THREE.Mesh(boxGeo, darkFrameMat);
  const rcAnkleArmR = new THREE.Mesh(boxGeo, darkFrameMat);
  const rcAnklePadL = new THREE.Mesh(cylGeo, padMat);
  rcAnklePadL.rotation.x = Math.PI / 2;
  const rcAnklePadR = new THREE.Mesh(cylGeo, padMat);
  rcAnklePadR.rotation.x = Math.PI / 2;
  romanGroup.add(
    rcBaseL,
    rcBaseR,
    rcBaseCrossF,
    rcBaseCrossR,
    rcBeam,
    rcFrontLeg,
    rcPadCarriage,
    rcHipPadL,
    rcHipPadR,
    rcHandleL,
    rcHandleR,
    rcFootplate,
    rcFootBracket,
    rcAnkleArmL,
    rcAnkleArmR,
    rcAnklePadL,
    rcAnklePadR
  );
  romanGroup.visible = false;
  group.add(romanGroup);

  // 15b) Vertical Wall / Rack Balance Support (for Single-Leg Calf Raise)
  const balanceGroup = new THREE.Group();
  const bsBase = new THREE.Mesh(boxGeo, darkFrameMat);
  bsBase.scale.set(0.36, 0.045, 0.34);
  const bsWallPanel = new THREE.Mesh(boxGeo, brushedMat);
  bsWallPanel.scale.set(0.34, 1.92, 0.035);
  const bsPost = new THREE.Mesh(boxGeo, darkFrameMat);
  bsPost.scale.set(0.08, 1.92, 0.08);
  const bsRail = new THREE.Mesh(cylGeo, steelMat);
  bsRail.scale.set(0.017, 0.84, 0.017);
  const bsBracketTop = new THREE.Mesh(boxGeo, amberAccentMat);
  bsBracketTop.scale.set(0.035, 0.035, 0.09);
  const bsBracketBot = new THREE.Mesh(boxGeo, amberAccentMat);
  bsBracketBot.scale.set(0.035, 0.035, 0.09);
  balanceGroup.add(bsBase, bsWallPanel, bsPost, bsRail, bsBracketTop, bsBracketBot);
  balanceGroup.visible = false;
  group.add(balanceGroup);

  // 16) Dual / Single Tall Cable Crossover Towers (up to 2) with Animated Weight Stack & Attachments
  const towerGroups: {
    root: THREE.Group;
    foot: THREE.Mesh;
    col: THREE.Mesh;
    guideRod: THREE.Mesh;
    plates: THREE.Mesh[];
    pin: THREE.Mesh;
    topCap: THREE.Mesh;
    carriage: THREE.Mesh;
    pulley: THREE.Mesh;
    cable: THREE.Mesh;
    attClip: THREE.Mesh;
    ropeL: THREE.Mesh;
    ropeR: THREE.Mesh;
    ropeStopL: THREE.Mesh;
    ropeStopR: THREE.Mesh;
    barMesh: THREE.Mesh;
    barGripL: THREE.Mesh;
    barGripR: THREE.Mesh;
    dStirrup: THREE.Mesh;
    dGrip: THREE.Mesh;
  }[] = [];
  for (let i = 0; i < 2; i++) {
    const tg = new THREE.Group();
    const foot = new THREE.Mesh(boxGeo, darkFrameMat);
    foot.position.set(0, 0.025, 0);
    foot.scale.set(0.46, 0.05, 0.36);
    foot.receiveShadow = true;
    tg.add(foot);

    const col = new THREE.Mesh(boxGeo, darkFrameMat);
    col.position.set(0, 1.06, 0);
    col.scale.set(0.085, 2.12, 0.10);
    col.castShadow = true;
    tg.add(col);

    const guideRod = new THREE.Mesh(cylGeo, steelMat);
    guideRod.position.set(-0.09, 1.06, 0);
    guideRod.scale.set(0.008, 2.04, 0.008);
    tg.add(guideRod);

    // Compact stack plates inside tower rear (upper plates & amber selector pin rise dynamically with rep!)
    const plates: THREE.Mesh[] = [];
    const plateH = 0.06;
    for (let k = 0; k < 8; k++) {
      const p = new THREE.Mesh(boxGeo, rubberMat);
      p.position.set(-0.09, 0.14 + k * 0.075, 0);
      p.scale.set(0.09, plateH, 0.18);
      tg.add(p);
      plates.push(p);
    }

    const pin = new THREE.Mesh(cylGeo, amberAccentMat);
    pin.rotation.x = Math.PI / 2;
    pin.scale.set(0.011, 0.055, 0.011);
    tg.add(pin);

    const carriage = new THREE.Mesh(boxGeo, brushedMat);
    carriage.scale.set(0.13, 0.11, 0.13);
    tg.add(carriage);

    const pulley = new THREE.Mesh(cylGeo, amberAccentMat);
    pulley.rotation.x = Math.PI / 2;
    pulley.scale.set(0.055, 0.032, 0.055);
    tg.add(pulley);

    const topCap = new THREE.Mesh(boxGeo, darkFrameMat);
    topCap.position.set(-0.03, 2.14, 0);
    topCap.scale.set(0.24, 0.05, 0.18);
    tg.add(topCap);

    const cable = new THREE.Mesh(cylGeo, cableMat);
    const attClip = new THREE.Mesh(boxGeo, brushedMat);
    attClip.scale.set(0.032, 0.032, 0.032);

    // Triceps / Face-pull / Pullover braided V-rope
    const ropeL = new THREE.Mesh(cylGeo, rubberMat);
    const ropeR = new THREE.Mesh(cylGeo, rubberMat);
    const ropeStopL = new THREE.Mesh(cylGeo, amberAccentMat);
    const ropeStopR = new THREE.Mesh(cylGeo, amberAccentMat);

    // Straight cable bar
    const barMesh = new THREE.Mesh(cylGeo, steelMat);
    const barGripL = new THREE.Mesh(cylGeo, rubberMat);
    const barGripR = new THREE.Mesh(cylGeo, rubberMat);

    // Single D-handle stirrup + grip
    const dStirrup = new THREE.Mesh(boxGeo, steelMat);
    const dGrip = new THREE.Mesh(cylGeo, rubberMat);

    tg.add(
      cable,
      attClip,
      ropeL,
      ropeR,
      ropeStopL,
      ropeStopR,
      barMesh,
      barGripL,
      barGripR,
      dStirrup,
      dGrip
    );

    tg.visible = false;
    group.add(tg);
    towerGroups.push({
      root: tg,
      foot,
      col,
      guideRod,
      plates,
      pin,
      topCap,
      carriage,
      pulley,
      cable,
      attClip,
      ropeL,
      ropeR,
      ropeStopL,
      ropeStopR,
      barMesh,
      barGripL,
      barGripR,
      dStirrup,
      dGrip,
    });
  }

  // 17) Ab Wheel Roller
  const abWheelGroup = new THREE.Group();
  const wheelTire = new THREE.Mesh(cylGeo, rubberMat);
  wheelTire.rotation.x = Math.PI / 2;
  wheelTire.scale.set(0.10, 0.055, 0.10);
  const wheelRim = new THREE.Mesh(cylGeo, amberAccentMat);
  wheelRim.rotation.x = Math.PI / 2;
  wheelRim.scale.set(0.062, 0.06, 0.062);
  const wheelAxle = new THREE.Mesh(cylGeo, steelMat);
  wheelAxle.rotation.x = Math.PI / 2;
  wheelAxle.scale.set(0.015, 0.36, 0.015);
  abWheelGroup.add(wheelTire, wheelRim, wheelAxle);
  abWheelGroup.visible = false;
  group.add(abWheelGroup);

  // 18) Nordic Hamstring Bench (floor sled frame + padded knee cushion + rear heel footplate + twin ankle hold-down rollers!)
  const nordicBenchGroup = new THREE.Group();
  const nbRailL = new THREE.Mesh(boxGeo, darkFrameMat);
  const nbRailR = new THREE.Mesh(boxGeo, darkFrameMat);
  const nbCrossF = new THREE.Mesh(boxGeo, darkFrameMat);
  const nbCrossR = new THREE.Mesh(boxGeo, darkFrameMat);
  const nbKneePad = new THREE.Mesh(boxGeo, padMat);
  nbKneePad.castShadow = true;
  nbKneePad.receiveShadow = true;
  const nbKneeRim = new THREE.Mesh(boxGeo, darkFrameMat);
  const nbFootPlate = new THREE.Mesh(boxGeo, brushedMat);
  nbFootPlate.castShadow = true;
  const nbPost = new THREE.Mesh(boxGeo, darkFrameMat);
  nbPost.castShadow = true;
  const nbPin = new THREE.Mesh(cylGeo, amberAccentMat);
  const nbArm = new THREE.Mesh(boxGeo, darkFrameMat);
  const nbAxle = new THREE.Mesh(cylGeo, steelMat);
  nbAxle.rotation.x = Math.PI / 2;
  const nbRollerL = new THREE.Mesh(cylGeo, padMat);
  nbRollerL.rotation.x = Math.PI / 2;
  nbRollerL.castShadow = true;
  const nbRollerR = new THREE.Mesh(cylGeo, padMat);
  nbRollerR.rotation.x = Math.PI / 2;
  nbRollerR.castShadow = true;
  const nbCapL = new THREE.Mesh(cylGeo, amberAccentMat);
  nbCapL.rotation.x = Math.PI / 2;
  const nbCapR = new THREE.Mesh(cylGeo, amberAccentMat);
  nbCapR.rotation.x = Math.PI / 2;
  nordicBenchGroup.add(
    nbRailL,
    nbRailR,
    nbCrossF,
    nbCrossR,
    nbKneePad,
    nbKneeRim,
    nbFootPlate,
    nbPost,
    nbPin,
    nbArm,
    nbAxle,
    nbRollerL,
    nbRollerR,
    nbCapL,
    nbCapR
  );
  nordicBenchGroup.visible = false;
  group.add(nordicBenchGroup);

  // =========================================================================
  // 19. MEADOWS ROW LANDMINE (Perpendicular floor swivel + Olympic shaft + 50mm thick sleeve gripped directly by hand + compact 10kg plates!)
  // =========================================================================
  const meadowsLandmineGroup = new THREE.Group();
  const mlBase = new THREE.Mesh(boxGeo, darkFrameMat);
  mlBase.castShadow = true;
  mlBase.receiveShadow = true;
  const mlPivot = new THREE.Mesh(boxGeo, brushedMat);
  mlPivot.castShadow = true;
  const mlPivotSleeve = new THREE.Mesh(cylGeo, steelMat);
  mlPivotSleeve.castShadow = true;
  const mlShaft = new THREE.Mesh(cylGeo, steelMat);
  mlShaft.castShadow = true;
  const mlStopRing = new THREE.Mesh(cylGeo, steelMat);
  mlStopRing.castShadow = true;
  const mlThickSleeve = new THREE.Mesh(cylGeo, steelMat);
  mlThickSleeve.castShadow = true;
  const mlCollar = new THREE.Mesh(cylGeo, amberAccentMat);
  mlCollar.castShadow = true;
  const mlPlatesGroup = new THREE.Group();
  const mlPlateMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, metalness: 0.45, roughness: 0.55 });
  const mlPlate1 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.036, 28), mlPlateMat);
  mlPlate1.position.y = -0.022;
  mlPlate1.castShadow = true;
  const mlPlate2 = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.032, 28), mlPlateMat);
  mlPlate2.position.y = 0.020;
  mlPlate2.castShadow = true;
  const mlHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.082, 20), steelMat);
  mlPlatesGroup.add(mlPlate1, mlPlate2, mlHub);
  meadowsLandmineGroup.add(
    mlBase,
    mlPivot,
    mlPivotSleeve,
    mlShaft,
    mlStopRing,
    mlThickSleeve,
    mlCollar,
    mlPlatesGroup
  );
  meadowsLandmineGroup.visible = false;
  group.add(meadowsLandmineGroup);

  const hideAll = () => {
    rack.g.visible = false;
    smith.g.visible = false;
    leverPressGroup.visible = false;
    pecDeckGroup.visible = false;
    latGroup.visible = false;
    rowStationGroup.visible = false;
    legPressGroup.visible = false;
    hackGroup.visible = false;
    legRotaryGroup.visible = false;
    calfStandGroup.visible = false;
    calfSitGroup.visible = false;
    abductorGroup.visible = false;
    lateralMachGroup.visible = false;
    preacherGroup.visible = false;
    tbarGroup.visible = false;
    romanGroup.visible = false;
    balanceGroup.visible = false;
    abWheelGroup.visible = false;
    nordicBenchGroup.visible = false;
    meadowsLandmineGroup.visible = false;
    for (const t of towerGroups) t.root.visible = false;
  };

  const setRackGeometry = (
    target: typeof rack,
    rackX: number,
    width: number,
    hookY: number,
    safetyY: number,
    isSmith: boolean,
    smithBarX = 0,
    smithBarY = 1.0
  ) => {
    target.g.visible = true;
    const hw = width * 0.5;
    const postH = isSmith ? 2.15 : Math.max(1.55, hookY + 0.28);
    for (let i = 0; i < 2; i++) {
      const z = (i === 0 ? -1 : 1) * hw;
      target.uprights[i].position.set(rackX, postH * 0.5, z);
      target.uprights[i].scale.set(0.075, postH, 0.075);

      target.bases[i].position.set(rackX - 0.14, 0.03, z);
      target.bases[i].scale.set(0.68, 0.06, 0.09);

      target.hooks[i].position.set(rackX - 0.055, hookY, z);
      target.hooks[i].scale.set(0.09, 0.05, 0.082);

      if (safetyY > 0.1) {
        target.safeties[i].visible = true;
        target.safeties[i].position.set(rackX - 0.30, safetyY, z);
        target.safeties[i].scale.set(0.56, 0.045, 0.055);
      } else {
        target.safeties[i].visible = false;
      }

      if (isSmith && target.rails[i]) {
        orientCylinderBetween(
          target.rails[i],
          smithBarX,
          0.06,
          z,
          smithBarX,
          postH,
          z,
          0.018
        );
      }
    }
    target.cross.position.set(rackX, postH - 0.04, 0);
    target.cross.scale.set(0.065, 0.07, width + 0.08);
    if (isSmith && target.smithCarriageL && target.smithCarriageR) {
      target.smithCarriageL.position.set(smithBarX, smithBarY, -hw);
      target.smithCarriageL.scale.set(0.048, 0.16, 0.048);
      target.smithCarriageR.position.set(smithBarX, smithBarY, hw);
      target.smithCarriageR.scale.set(0.048, 0.16, 0.048);
    }
  };

  const setVec = (mesh: THREE.Mesh, a: Vec3, b: Vec3, tx: number, tz: number) => {
    orientBoxBetween(mesh, a.x, a.y, a.z, b.x, b.y, b.z, tx, tz);
  };

  const update = (machine: MachineProp | undefined, stackLift01 = 0) => {
    hideAll();
    if (!machine) return;
    const lift = THREE.MathUtils.clamp(stackLift01, 0, 1);

    switch (machine.kind) {
      case 'bench_rack':
        setRackGeometry(rack, machine.rackX, machine.rackWidth, machine.hookY, machine.safetyY, false);
        break;

      case 'squat_rack':
        setRackGeometry(rack, machine.rackX, machine.rackWidth, machine.hookY, 0, false);
        break;

      case 'smith_machine':
        setRackGeometry(smith, machine.barX, machine.rackWidth, 0.52, 0, true, machine.barX, machine.barY);
        break;

      case 'chest_press':
      case 'shoulder_press': {
        leverPressGroup.visible = true;
        leverStack.movingGroup.position.y = lift * leverStack.maxLift;
        const isSh = machine.kind === 'shoulder_press';
        const pivotY = isSh ? 1.88 : 1.78;
        const pivotX = -0.34;
        lpTopBoom.position.set(-0.56, pivotY, 0);
        lpTopBoom.scale.set(0.56, 0.085, 0.24);
        lpPivotHousing.position.set(pivotX, pivotY, 0);
        lpPivotHousing.scale.set(0.055, 0.46, 0.055);

        const elbowL = { x: (pivotX + machine.leftHand.x) * 0.5 - 0.18, y: (pivotY + machine.leftHand.y) * 0.5 + 0.12, z: -0.26 };
        const elbowR = { x: (pivotX + machine.rightHand.x) * 0.5 - 0.18, y: (pivotY + machine.rightHand.y) * 0.5 + 0.12, z: 0.26 };
        const pL = { x: pivotX, y: pivotY, z: -0.21 };
        const pR = { x: pivotX, y: pivotY, z: 0.21 };

        setVec(lpUpperL, pL, elbowL, 0.055, 0.045);
        setVec(lpUpperR, pR, elbowR, 0.055, 0.045);
        setVec(lpArmL, elbowL, machine.leftHand, 0.045, 0.04);
        setVec(lpArmR, elbowR, machine.rightHand, 0.045, 0.04);

        lpCamL.position.set(pL.x, pL.y, pL.z);
        lpCamL.scale.set(0.075, 0.04, 0.075);
        lpCamR.position.set(pR.x, pR.y, pR.z);
        lpCamR.scale.set(0.075, 0.04, 0.075);

        lpHandleL.position.set(machine.leftHand.x, machine.leftHand.y, machine.leftHand.z);
        lpHandleL.rotation.set(Math.PI / 2, 0, 0);
        lpHandleL.scale.set(0.018, 0.17, 0.018);

        lpHandleR.position.set(machine.rightHand.x, machine.rightHand.y, machine.rightHand.z);
        lpHandleR.rotation.set(Math.PI / 2, 0, 0);
        lpHandleR.scale.set(0.018, 0.17, 0.018);

        lpPinL.position.set(elbowL.x, elbowL.y, -0.34);
        lpPinL.scale.set(0.11, 0.045, 0.11);
        lpPinR.position.set(elbowR.x, elbowR.y, 0.34);
        lpPinR.scale.set(0.11, 0.045, 0.11);
        break;
      }

      case 'pec_deck': {
        pecDeckGroup.visible = true;
        pecStack.movingGroup.position.y = lift * pecStack.maxLift;
        const turretPos: Vec3 = { x: 0.02, y: 1.88, z: 0 };
        const topL: Vec3 = { x: machine.leftHand.x, y: 1.84, z: machine.leftHand.z };
        const topR: Vec3 = { x: machine.rightHand.x, y: 1.84, z: machine.rightHand.z };
        setVec(pdArmL, turretPos, topL, 0.048, 0.048);
        setVec(pdArmR, turretPos, topR, 0.048, 0.048);

        const botL: Vec3 = { x: machine.leftHand.x, y: machine.leftHand.y - 0.10, z: machine.leftHand.z };
        const botR: Vec3 = { x: machine.rightHand.x, y: machine.rightHand.y - 0.10, z: machine.rightHand.z };
        setVec(pdDropL, topL, botL, 0.04, 0.04);
        setVec(pdDropR, topR, botR, 0.04, 0.04);

        pdGripL.position.set(machine.leftHand.x, machine.leftHand.y, machine.leftHand.z);
        pdGripL.scale.set(0.018, 0.22, 0.018);
        pdGripR.position.set(machine.rightHand.x, machine.rightHand.y, machine.rightHand.z);
        pdGripR.scale.set(0.018, 0.22, 0.018);

        pdPadL.visible = !machine.chestPadFront;
        pdPadR.visible = !machine.chestPadFront;
        pdPadL.position.set(machine.leftHand.x - 0.04, machine.leftHand.y - 0.12, machine.leftHand.z);
        pdPadL.scale.set(0.07, 0.26, 0.09);
        pdPadR.position.set(machine.rightHand.x - 0.04, machine.rightHand.y - 0.12, machine.rightHand.z);
        pdPadR.scale.set(0.07, 0.26, 0.09);
        break;
      }

      case 'lat_pulldown': {
        latGroup.visible = true;
        latStack.movingGroup.position.y = lift * latStack.maxLift;
        const pul = machine.pulleyPos;
        latPulleyTop.position.set(pul.x, pul.y, pul.z);
        orientCylinderBetween(latTopCable, 0.68, 2.24, 0, pul.x, pul.y, pul.z, 0.006);
        const barMidX = (machine.barLeft.x + machine.barRight.x) * 0.5;
        const barMidY = (machine.barLeft.y + machine.barRight.y) * 0.5;
        const isNeutralHandle = machine.handleStyle === 'neutral_parallel';
        const isSingleDHandle = machine.handleStyle === 'single_d_handle';

        if (isSingleDHandle) {
          // Single-arm triangular D-handle stirrup clipped directly to the overhead Lat Pulldown cable
          latBar.visible = false;
          latBarGripL.visible = false;
          latBarGripR.visible = false;
          latNeuCross.visible = false;
          latNeuGripL.visible = false;
          latNeuCapFL.visible = false;
          latNeuCapRL.visible = false;
          latNeuClip.visible = true;
          latNeuYokeL.visible = true;
          latNeuYokeR.visible = true;
          latNeuGripR.visible = true;
          latNeuCapFR.visible = true;
          latNeuCapRR.visible = true;

          const hand = machine.barRight;
          const ddx = pul.x - hand.x;
          const ddy = pul.y - hand.y;
          const ddz = pul.z - hand.z;
          const dLen = Math.max(0.08, Math.hypot(ddx, ddy, ddz));
          const clipX = hand.x + (ddx / dLen) * 0.115;
          const clipY = hand.y + (ddy / dLen) * 0.115;
          const clipZ = hand.z + (ddz / dLen) * 0.115;

          orientCylinderBetween(latPullCable, pul.x, pul.y, pul.z, clipX, clipY, clipZ, 0.006);
          latNeuClip.position.set(clipX, clipY, clipZ);

          // Twin angled D-handle stirrup straps from swivel clip down to front & rear ends of the horizontal grip bar
          orientCylinderBetween(
            latNeuYokeL,
            clipX,
            clipY,
            clipZ,
            hand.x + 0.062,
            hand.y,
            hand.z,
            0.0085
          );
          orientCylinderBetween(
            latNeuYokeR,
            clipX,
            clipY,
            clipZ,
            hand.x - 0.062,
            hand.y,
            hand.z,
            0.0085
          );

          // Horizontal front-to-back (X-axis) neutral grip seated 100% flush inside the closed right palm
          latNeuGripR.position.set(hand.x, hand.y, hand.z);
          latNeuGripR.scale.set(0.018, 0.132, 0.018);
          latNeuCapFR.position.set(hand.x + 0.068, hand.y, hand.z);
          latNeuCapFR.scale.set(0.023, 0.014, 0.023);
          latNeuCapRR.position.set(hand.x - 0.068, hand.y, hand.z);
          latNeuCapRR.scale.set(0.023, 0.014, 0.023);
        } else if (isNeutralHandle) {
          // Parallel neutral-grip V-bar / MAG attachment (two X-aligned parallel handles + top steel V-yoke)
          latBar.visible = false;
          latBarGripL.visible = false;
          latBarGripR.visible = false;
          latNeuClip.visible = true;
          latNeuYokeL.visible = true;
          latNeuYokeR.visible = true;
          latNeuCross.visible = true;
          latNeuGripL.visible = true;
          latNeuGripR.visible = true;
          latNeuCapFL.visible = true;
          latNeuCapRL.visible = true;
          latNeuCapFR.visible = true;
          latNeuCapRR.visible = true;

          const apexY = barMidY + 0.15;
          orientCylinderBetween(latPullCable, pul.x, pul.y, pul.z, barMidX, apexY, 0, 0.006);
          latNeuClip.position.set(barMidX, apexY, 0);

          // Steel V-yoke from top swivel down to each parallel handle
          orientCylinderBetween(
            latNeuYokeL,
            barMidX,
            apexY,
            0,
            machine.barLeft.x,
            machine.barLeft.y + 0.04,
            machine.barLeft.z,
            0.012
          );
          orientCylinderBetween(
            latNeuYokeR,
            barMidX,
            apexY,
            0,
            machine.barRight.x,
            machine.barRight.y + 0.04,
            machine.barRight.z,
            0.012
          );
          orientCylinderBetween(
            latNeuCross,
            machine.barLeft.x,
            machine.barLeft.y + 0.045,
            machine.barLeft.z,
            machine.barRight.x,
            machine.barRight.y + 0.045,
            machine.barRight.z,
            0.011
          );

          // Parallel front-to-back (X-axis) neutral grips sitting inside each closed palm
          latNeuGripL.position.set(machine.barLeft.x, machine.barLeft.y, machine.barLeft.z);
          latNeuGripL.scale.set(0.019, 0.15, 0.019);
          latNeuGripR.position.set(machine.barRight.x, machine.barRight.y, machine.barRight.z);
          latNeuGripR.scale.set(0.019, 0.15, 0.019);

          latNeuCapFL.position.set(machine.barLeft.x + 0.078, machine.barLeft.y, machine.barLeft.z);
          latNeuCapFL.scale.set(0.024, 0.016, 0.024);
          latNeuCapRL.position.set(machine.barLeft.x - 0.078, machine.barLeft.y, machine.barLeft.z);
          latNeuCapRL.scale.set(0.024, 0.016, 0.024);
          latNeuCapFR.position.set(machine.barRight.x + 0.078, machine.barRight.y, machine.barRight.z);
          latNeuCapFR.scale.set(0.024, 0.016, 0.024);
          latNeuCapRR.position.set(machine.barRight.x - 0.078, machine.barRight.y, machine.barRight.z);
          latNeuCapRR.scale.set(0.024, 0.016, 0.024);
        } else {
          // Standard wide pronated lat pulldown bar
          latBar.visible = true;
          latBarGripL.visible = true;
          latBarGripR.visible = true;
          latNeuClip.visible = false;
          latNeuYokeL.visible = false;
          latNeuYokeR.visible = false;
          latNeuCross.visible = false;
          latNeuGripL.visible = false;
          latNeuGripR.visible = false;
          latNeuCapFL.visible = false;
          latNeuCapRL.visible = false;
          latNeuCapFR.visible = false;
          latNeuCapRR.visible = false;

          orientCylinderBetween(latPullCable, pul.x, pul.y, pul.z, barMidX, barMidY, 0, 0.006);
          orientCylinderBetween(
            latBar,
            machine.barLeft.x,
            machine.barLeft.y,
            machine.barLeft.z - 0.09,
            machine.barRight.x,
            machine.barRight.y,
            machine.barRight.z + 0.09,
            0.016
          );
          latBarGripL.position.set(machine.barLeft.x, machine.barLeft.y, machine.barLeft.z);
          latBarGripL.rotation.set(Math.PI / 2, 0, 0);
          latBarGripL.scale.set(0.022, 0.14, 0.022);
          latBarGripR.position.set(machine.barRight.x, machine.barRight.y, machine.barRight.z);
          latBarGripR.rotation.set(Math.PI / 2, 0, 0);
          latBarGripR.scale.set(0.022, 0.14, 0.022);
        }

        // Thigh restraint pad holding legs down
        latThighPost.position.set(machine.kneePos.x + 0.06, machine.kneePos.y * 0.5, 0);
        latThighPost.scale.set(0.06, machine.kneePos.y + 0.12, 0.06);
        latThighRoll.position.set(machine.kneePos.x - 0.06, machine.kneePos.y + 0.11, 0);
        latThighRoll.scale.set(0.072, 0.44, 0.072);
        break;
      }

      case 'seated_row': {
        rowStationGroup.visible = true;
        rowStack.movingGroup.position.y = lift * rowStack.maxLift;
        const p = machine.pulleyPos;
        rsPulley.position.set(p.x, p.y, p.z);
        // Flush 60°-from-horizontal angled footplates positioned strictly behind the sole surface
        // along outward normal (+0.866, -0.50) so heels & toes press flat on the metal plate without sinking!
        const fpX = machine.footPos.x + 0.048 * 0.866;
        const fpY = machine.footPos.y - 0.048 * 0.5;
        rsFootplateL.position.set(fpX, fpY, -0.16);
        rsFootplateL.scale.set(0.042, 0.34, 0.20);
        rsFootplateR.position.set(fpX, fpY, 0.16);
        rsFootplateR.scale.set(0.042, 0.34, 0.20);
        orientBoxBetween(rsFootPostL, fpX + 0.03, 0.04, -0.16, fpX + 0.015, fpY - 0.01, -0.16, 0.05, 0.05);
        orientBoxBetween(rsFootPostR, fpX + 0.03, 0.04, 0.16, fpX + 0.015, fpY - 0.01, 0.16, 0.05, 0.05);
        const midX = (machine.leftHand.x + machine.rightHand.x) * 0.5;
        const midY = (machine.leftHand.y + machine.rightHand.y) * 0.5;
        const midZ = (machine.leftHand.z + machine.rightHand.z) * 0.5;
        const isSingle =
          Math.hypot(
            machine.leftHand.x - machine.rightHand.x,
            machine.leftHand.y - machine.rightHand.y,
            machine.leftHand.z - machine.rightHand.z
          ) < 0.04;
        // Place carabiner/clip slightly ahead of hands toward the pulley for realistic V-handle / D-handle geometry
        const dx = p.x - midX;
        const dy = p.y - midY;
        const dz = p.z - midZ;
        const dLen = Math.max(0.05, Math.hypot(dx, dy, dz));
        const clipX = midX + (dx / dLen) * 0.11;
        const clipY = midY + (dy / dLen) * 0.11;
        const clipZ = midZ + (dz / dLen) * 0.11;
        orientCylinderBetween(rsCable, p.x, p.y, p.z, clipX, clipY, clipZ, 0.006);
        rsClip.position.set(clipX, clipY, clipZ);

        const isWideBar = machine.handleStyle === 'wide_bar';
        if (isWideBar) {
          // Wide horizontal pronated row bar (Pulley Presa Larga)
          orientCylinderBetween(rsCable, p.x, p.y, p.z, clipX, clipY, clipZ, 0.006);
          rsClip.position.set(clipX, clipY, clipZ);
          orientCylinderBetween(
            rsArmL,
            machine.leftHand.x,
            machine.leftHand.y,
            machine.leftHand.z - 0.08,
            machine.rightHand.x,
            machine.rightHand.y,
            machine.rightHand.z + 0.08,
            0.015
          );
          orientCylinderBetween(rsArmR, clipX, clipY, clipZ, midX, midY, midZ, 0.011);
          rsGripL.visible = true;
          rsGripL.position.set(machine.leftHand.x, machine.leftHand.y, machine.leftHand.z);
          rsGripL.rotation.set(Math.PI / 2, 0, 0);
          rsGripL.scale.set(0.021, 0.13, 0.021);
          rsGripR.visible = true;
          rsGripR.position.set(machine.rightHand.x, machine.rightHand.y, machine.rightHand.z);
          rsGripR.rotation.set(Math.PI / 2, 0, 0);
          rsGripR.scale.set(0.021, 0.13, 0.021);
          rsGripCapL.visible = false;
          rsGripCapR.visible = false;
          break;
        }

        // Left grip (always visible, vertical neutral grip inside palm)
        rsGripL.visible = true;
        rsGripL.position.set(machine.leftHand.x, machine.leftHand.y, machine.leftHand.z);
        rsGripL.rotation.set(0, 0, 0);
        rsGripL.scale.set(0.017, 0.13, 0.017);
        rsGripCapL.visible = true;
        rsGripCapL.position.set(machine.leftHand.x, machine.leftHand.y + 0.068, machine.leftHand.z);
        rsGripCapL.scale.set(0.022, 0.014, 0.022);
        orientCylinderBetween(
          rsArmL,
          clipX,
          clipY,
          clipZ,
          machine.leftHand.x,
          machine.leftHand.y + 0.05,
          machine.leftHand.z,
          0.009
        );

        if (isSingle) {
          // Single D-handle: bottom strap closes loop back to clip
          rsGripR.visible = false;
          rsGripCapR.visible = false;
          orientCylinderBetween(
            rsArmR,
            clipX,
            clipY,
            clipZ,
            machine.leftHand.x,
            machine.leftHand.y - 0.05,
            machine.leftHand.z,
            0.009
          );
        } else {
          // Neutral dual-grip V-handle
          rsGripR.visible = true;
          rsGripR.position.set(machine.rightHand.x, machine.rightHand.y, machine.rightHand.z);
          rsGripR.rotation.set(0, 0, 0);
          rsGripR.scale.set(0.017, 0.13, 0.017);
          rsGripCapR.visible = true;
          rsGripCapR.position.set(machine.rightHand.x, machine.rightHand.y + 0.068, machine.rightHand.z);
          rsGripCapR.scale.set(0.022, 0.014, 0.022);
          orientCylinderBetween(
            rsArmR,
            clipX,
            clipY,
            clipZ,
            machine.rightHand.x,
            machine.rightHand.y + 0.05,
            machine.rightHand.z,
            0.009
          );
        }
        break;
      }

      case 'leg_press_45': {
        legPressGroup.visible = true;
        lp45Sled.position.set(machine.footPos.x, machine.footPos.y, 0);
        if (machine.mode === 'calf') {
          // Compact footplate shifted upward along plateUp (-0.707, +0.707) so the metatarsals perch cleanly
          // on the lower edge while the arch & heels hang freely below the lip!
          sledPlate.position.set(-0.092, 0.092, 0);
          sledPlate.scale.set(0.065, 0.38, 0.64);
          sledFrame.position.set(0.07 - 0.092, 0.07 + 0.092, 0);
          sledFrame.scale.set(0.08, 0.34, 0.60);
        } else {
          sledPlate.position.set(0, 0, 0);
          sledPlate.scale.set(0.065, 0.58, 0.68);
          sledFrame.position.set(0.07, 0.07, 0);
          sledFrame.scale.set(0.08, 0.52, 0.64);
        }
        break;
      }

      case 'hack_squat': {
        hackGroup.visible = true;
        hsCarriage.position.set(machine.backPos.x, machine.backPos.y, 0);
        break;
      }

      case 'leg_rotary': {
        legRotaryGroup.visible = true;
        lrStack.movingGroup.position.y = lift * lrStack.maxLift;
        const piv = machine.pivot;
        const ank = machine.anklePad;
        const isProne = machine.mode === 'lying_curl';

        lrPivotPost.position.set(piv.x, piv.y * 0.5, -0.26);
        lrPivotPost.scale.set(0.075, piv.y, 0.065);

        lrCamWheel.position.set(piv.x, piv.y, -0.32);
        lrCamWheel.scale.set(0.14, 0.04, 0.14);
        lrCamHub.position.set(piv.x, piv.y, -0.345);
        lrCamHub.scale.set(0.045, 0.055, 0.045);

        // Articulated rigid steel arm from knee axle directly to padded ankle roller
        orientBoxBetween(lrLeverArm, piv.x, piv.y, -0.28, ank.x, ank.y, -0.28, 0.042, 0.042);
        if (machine.singleLeg === 'left') {
          lrAnklePad.position.set(ank.x, ank.y, -0.13);
          lrAnklePad.scale.set(0.065, 0.30, 0.065);
        } else {
          lrAnklePad.position.set(ank.x, ank.y, 0);
          lrAnklePad.scale.set(0.065, 0.56, 0.065);
        }

        // Lap/thigh hold-down roller on Seated Leg Curl
        if (machine.mode === 'seated_curl') {
          lrThighPad.visible = true;
          lrThighArm.visible = true;
          lrThighPad.position.set(piv.x - 0.12, piv.y + 0.11, 0);
          lrThighPad.scale.set(0.068, 0.46, 0.068);
          orientBoxBetween(lrThighArm, piv.x - 0.24, piv.y + 0.22, -0.24, piv.x - 0.12, piv.y + 0.11, -0.24, 0.04, 0.04);
        } else {
          lrThighPad.visible = false;
          lrThighArm.visible = false;
        }

        // Side handles (seated beside seat; prone forward under torso pad)
        lrHandleL.visible = true;
        lrHandleR.visible = true;
        if (isProne) {
          lrHandleL.position.set(machine.seatPos.x + 0.42, machine.seatPos.y - 0.12, -0.23);
          lrHandleL.scale.set(0.016, 0.22, 0.016);
          lrHandleR.position.set(machine.seatPos.x + 0.42, machine.seatPos.y - 0.12, 0.23);
          lrHandleR.scale.set(0.016, 0.22, 0.016);
        } else {
          lrHandleL.position.set(machine.seatPos.x + 0.08, machine.seatPos.y + 0.02, -0.26);
          lrHandleL.scale.set(0.016, 0.28, 0.016);
          lrHandleR.position.set(machine.seatPos.x + 0.08, machine.seatPos.y + 0.02, 0.26);
          lrHandleR.scale.set(0.016, 0.28, 0.016);
        }
        break;
      }

      case 'calf_standing': {
        calfStandGroup.visible = true;
        calfStandStack.movingGroup.position.y = lift * calfStandStack.maxLift;
        const sy = machine.shoulderPos.y + 0.06;
        csYoke.position.set(machine.shoulderPos.x - 0.22, sy + 0.04, 0);
        csYoke.scale.set(0.52, 0.065, 0.52);
        csPadL.position.set(machine.shoulderPos.x, sy, -0.17);
        csPadL.scale.set(0.24, 0.08, 0.11);
        csPadR.position.set(machine.shoulderPos.x, sy, 0.17);
        csPadR.scale.set(0.24, 0.08, 0.11);
        break;
      }

      case 'calf_seated': {
        calfSitGroup.visible = true;
        const kn = machine.kneePos;
        cseKneePad.position.set(kn.x - 0.02, kn.y + 0.08, 0);
        cseKneePad.scale.set(0.068, 0.44, 0.068);
        orientBoxBetween(cseLever, 0.46, 0.58, 0, kn.x - 0.02, kn.y + 0.09, 0, 0.055, 0.08);
        csePlates.position.set(kn.x + 0.06, kn.y + 0.08, 0);
        break;
      }

      case 'hip_abductor': {
        abductorGroup.visible = true;
        abductorStack.movingGroup.position.y = lift * abductorStack.maxLift;
        const piv: Vec3 = { x: machine.seatPos.x - 0.06, y: machine.seatPos.y - 0.06, z: 0 };
        setVec(abArmL, piv, machine.kneeLeft, 0.048, 0.048);
        setVec(abArmR, piv, machine.kneeRight, 0.048, 0.048);
        abPadL.position.set(machine.kneeLeft.x, machine.kneeLeft.y, machine.kneeLeft.z - 0.055);
        abPadL.scale.set(0.18, 0.22, 0.065);
        abPadR.position.set(machine.kneeRight.x, machine.kneeRight.y, machine.kneeRight.z + 0.055);
        abPadR.scale.set(0.18, 0.22, 0.065);
        abFootL.position.set(machine.kneeLeft.x + 0.04, 0.16, machine.kneeLeft.z);
        abFootL.scale.set(0.14, 0.04, 0.10);
        abFootR.position.set(machine.kneeRight.x + 0.04, 0.16, machine.kneeRight.z);
        abFootR.scale.set(0.14, 0.04, 0.10);
        break;
      }

      case 'lateral_machine': {
        lateralMachGroup.visible = true;
        lateralStack.movingGroup.position.y = lift * lateralStack.maxLift;
        const shL: Vec3 = { x: machine.seatPos.x - 0.02, y: 1.04, z: -0.26 };
        const shR: Vec3 = { x: machine.seatPos.x - 0.02, y: 1.04, z: 0.26 };
        lmHubL.position.set(shL.x, shL.y, shL.z);
        lmHubL.scale.set(0.06, 0.05, 0.06);
        lmHubR.position.set(shR.x, shR.y, shR.z);
        lmHubR.scale.set(0.06, 0.05, 0.06);
        setVec(lmArmL, shL, machine.elbowLeft, 0.04, 0.04);
        setVec(lmArmR, shR, machine.elbowRight, 0.04, 0.04);
        lmPadL.position.set(machine.elbowLeft.x, machine.elbowLeft.y, machine.elbowLeft.z - 0.045);
        lmPadL.scale.set(0.14, 0.10, 0.06);
        lmPadR.position.set(machine.elbowRight.x, machine.elbowRight.y, machine.elbowRight.z + 0.045);
        lmPadR.scale.set(0.14, 0.10, 0.06);
        break;
      }

      case 'preacher_frame': {
        preacherGroup.visible = true;
        orientBoxBetween(
          prMast,
          machine.seatPos.x + 0.34,
          0.06,
          0,
          machine.padCenter.x,
          machine.padCenter.y - 0.02,
          0,
          0.07,
          0.07
        );
        prCatchL.position.set(machine.padCenter.x + 0.18, machine.barY, -0.20);
        prCatchL.scale.set(0.06, 0.04, 0.04);
        prCatchR.position.set(machine.padCenter.x + 0.18, machine.barY, 0.20);
        prCatchR.scale.set(0.06, 0.04, 0.04);
        break;
      }

      case 'tbar_row': {
        tbarGroup.visible = true;
        const cp = machine.chestPad;
        const lHand = machine.leftHand ?? { x: machine.barCenter.x, y: machine.barCenter.y, z: -0.14 };
        const rHand = machine.rightHand ?? { x: machine.barCenter.x, y: machine.barCenter.y, z: 0.14 };

        if (cp) {
          // True Commercial 45° Plate-Loaded Chest-Supported T-Bar Row:
          // H-base runners, twin angled rear footplates, dedicated 45° sternal pad on rear stanchion,
          // front pivot post, front-mounted Olympic weight horn/plates, and wide outer U-yoke arms!
          const pivY = 0.26;
          const ang = cp.padAngleRad;
          const sinA = Math.sin(ang);
          const cosA = Math.cos(ang);

          // Twin floor H-base side rails + front & rear crossbars
          tbBaseRailL.visible = true;
          tbBaseRailR.visible = true;
          tbFootBracket.visible = true;
          tbBaseRailL.position.set(0.18, 0.03, -0.30);
          tbBaseRailL.scale.set(1.74, 0.06, 0.075);
          tbBaseRailR.position.set(0.18, 0.03, 0.30);
          tbBaseRailR.scale.set(1.74, 0.06, 0.075);
          tbBase.position.set(machine.pivotX, 0.03, 0);
          tbBase.scale.set(0.14, 0.06, 0.68);
          tbFootBracket.position.set(cp.footPos.x - 0.04, 0.03, 0);
          tbFootBracket.scale.set(0.12, 0.06, 0.68);

          // Angled rear diamond-plate footplates flush perpendicular under straight-leg soles
          tbFootL.visible = true;
          tbFootR.visible = true;
          tbFootL.position.set(cp.footPos.x, cp.footPos.y, -0.16);
          tbFootL.rotation.set(0, 0, ang - Math.PI / 2);
          tbFootL.scale.set(0.28, 0.036, 0.19);
          tbFootR.position.set(cp.footPos.x, cp.footPos.y, 0.16);
          tbFootR.rotation.set(0, 0, ang - Math.PI / 2);
          tbFootR.scale.set(0.28, 0.036, 0.19);

          // Sternum chest pad + clean structural stanchion underneath (100% clear of thighs & lever boom)
          tbPadPost.visible = true;
          tbChestPad.visible = true;
          tbChestPad.position.set(cp.padCenter.x, cp.padCenter.y, 0);
          tbChestPad.rotation.set(0, 0, ang);
          tbChestPad.scale.set(0.42, 0.082, 0.26);
          const padUnderX = cp.padCenter.x + sinA * 0.048;
          const padUnderY = cp.padCenter.y - cosA * 0.048;
          orientBoxBetween(tbPadPost, 0.34, 0.05, 0, padUnderX, padUnderY, 0, 0.078, 0.095);

          // Front pivot post & main lever boom terminating strictly AHEAD of chest pad at U-yoke apex
          tbPivot.position.set(machine.pivotX, pivY * 0.5, 0);
          tbPivot.scale.set(0.11, pivY, 0.18);

          const yokeX = Math.max(machine.barCenter.x + 0.28, cp.padCenter.x + 0.25);
          const fracToPivot = THREE.MathUtils.clamp(
            (yokeX - machine.barCenter.x) / Math.max(0.15, machine.pivotX - machine.barCenter.x),
            0.18,
            0.72
          );
          const yokeY = THREE.MathUtils.lerp(machine.barCenter.y, pivY, fracToPivot);
          orientCylinderBetween(tbShaft, machine.pivotX, pivY, 0, yokeX, yokeY, 0, 0.026);

          // Wide U-yoke front crossbeam ahead of chest pad + twin outer arms reaching cleanly to handles
          tbHandleCollar.visible = true;
          orientCylinderBetween(
            tbHandleCollar,
            yokeX,
            yokeY,
            lHand.z,
            yokeX,
            yokeY,
            rHand.z,
            0.022
          );
          tbYokeArmL.visible = true;
          tbYokeArmR.visible = true;
          orientBoxBetween(tbYokeArmL, yokeX, yokeY, lHand.z, lHand.x, lHand.y, lHand.z, 0.036, 0.036);
          orientBoxBetween(tbYokeArmR, yokeX, yokeY, rHand.z, rHand.x, rHand.y, rHand.z, 0.036, 0.036);

          tbHandleStemL.visible = false;
          tbHandleStemR.visible = false;
          tbHandleGripL.visible = true;
          tbHandleGripR.visible = true;
          tbHandleGripL.position.set(lHand.x, lHand.y, lHand.z);
          tbHandleGripL.rotation.set(Math.PI / 2, 0, 0);
          tbHandleGripL.scale.set(0.022, 0.14, 0.022);
          tbHandleGripR.position.set(rHand.x, rHand.y, rHand.z);
          tbHandleGripR.rotation.set(Math.PI / 2, 0, 0);
          tbHandleGripR.scale.set(0.022, 0.14, 0.022);

          // Front-mounted Olympic weight horn + plates pivoting cleanly ahead of chest pad & face
          tbPlateGroup.visible = false;
          tbChestHorn.visible = true;
          tbChestPlates.visible = true;
          const hornX = THREE.MathUtils.lerp(machine.pivotX, yokeX, 0.36);
          const hornY = THREE.MathUtils.lerp(pivY, yokeY, 0.36);
          orientCylinderBetween(tbChestHorn, hornX, hornY, -0.32, hornX, hornY, 0.32, 0.020);
          tbChestPlates.position.set(hornX, hornY, 0);
        } else {
          // Real Standing Landmine T-Bar Row:
          // Landmine sleeve anchored BEHIND heels (-X), Olympic barbell shaft passes between feet/shins,
          // V-handle grips below/around shaft at barCenter, and coaxial weight plates load on the FRONT sleeve CLEAR OF BODY!
          tbBaseRailL.visible = false;
          tbBaseRailR.visible = false;
          tbFootBracket.visible = false;
          tbPadPost.visible = false;
          tbChestPad.visible = false;
          tbYokeArmL.visible = false;
          tbYokeArmR.visible = false;

          const pivY = 0.07;
          tbBase.position.set(machine.pivotX + 0.56, 0.022, 0);
          tbBase.scale.set(1.26, 0.044, 0.58);
          tbFootL.visible = false;
          tbFootR.visible = false;
          tbPivot.position.set(machine.pivotX, pivY, 0);
          tbPivot.scale.set(0.14, 0.10, 0.14);

          // Shaft extends from rear landmine pivot THROUGH the collar (+0.49m forward in front of hands for plate sleeve!)
          const collarX = machine.barCenter.x;
          const collarY = Math.max(0.14, machine.barCenter.y - 0.11);
          const sDx = collarX - machine.pivotX;
          const sDy = collarY - pivY;
          const sLen = Math.max(0.2, Math.hypot(sDx, sDy));
          const ux = sDx / sLen;
          const uy = sDy / sLen;
          const tipX = collarX + ux * 0.49;
          const tipY = collarY + uy * 0.49;
          orientCylinderBetween(tbShaft, machine.pivotX, pivY, 0, tipX, tipY, 0, 0.019);

          // Landmine V-handle collar wrapped around shaft + angled V-arms up to neutral parallel grips in hands
          tbHandleCollar.visible = true;
          orientCylinderBetween(
            tbHandleCollar,
            collarX - ux * 0.055,
            collarY - uy * 0.055,
            0,
            collarX + ux * 0.055,
            collarY + uy * 0.055,
            0,
            0.030
          );
          tbHandleStemL.visible = true;
          tbHandleStemR.visible = true;
          orientCylinderBetween(tbHandleStemL, collarX, collarY, 0, lHand.x, lHand.y, lHand.z, 0.011);
          orientCylinderBetween(tbHandleStemR, collarX, collarY, 0, rHand.x, rHand.y, rHand.z, 0.011);

          tbHandleGripL.visible = true;
          tbHandleGripR.visible = true;
          tbHandleGripL.position.set(lHand.x, lHand.y, lHand.z);
          tbHandleGripL.rotation.set(0, 0, Math.PI / 2);
          tbHandleGripL.scale.set(0.019, 0.14, 0.019);
          tbHandleGripR.position.set(rHand.x, rHand.y, rHand.z);
          tbHandleGripR.rotation.set(0, 0, Math.PI / 2);
          tbHandleGripR.scale.set(0.019, 0.14, 0.019);

          // Coaxial plates loaded on the FRONT sleeve (+0.34m forward of collar, perpendicular to shaft — 100% clear of body & head!)
          tbChestHorn.visible = false;
          tbChestPlates.visible = false;
          tbPlateGroup.visible = true;
          const plateX = collarX + ux * 0.34;
          const plateY = collarY + uy * 0.34;
          tbPlateGroup.position.set(plateX, plateY, 0);
          _mDir.set(ux, uy, 0).normalize();
          tbPlateGroup.quaternion.setFromUnitVectors(_mUp, _mDir);
        }
        break;
      }

      case 'roman_chair': {
        romanGroup.visible = true;
        const ang = machine.legAngleRad ?? 0.736; // +42.2° slope parallel to legs
        const sinA = Math.sin(ang);
        const cosA = Math.cos(ang);
        // legDown = (+sinA, -cosA, 0) points strictly anterior-inferior (below the legs & pads)
        const beamTopX = machine.hipPad.x + sinA * 0.10;
        const beamTopY = machine.hipPad.y - cosA * 0.10;
        const beamBotX = machine.footPos.x + sinA * 0.06;
        const beamBotY = Math.max(0.06, machine.footPos.y - cosA * 0.06);

        // Main diagonal spine beam sits completely BELOW the pads & footplate (zero leg contact)
        orientBoxBetween(rcBeam, beamBotX, beamBotY, 0, beamTopX, beamTopY, 0, 0.075, 0.075);
        // Front vertical-angled stanchion anchors hip carriage down to front base crossbar
        orientBoxBetween(rcFrontLeg, 0.26, 0.04, 0, beamTopX, beamTopY, 0, 0.07, 0.07);

        // Crossbar under twin split hip/thigh pads
        rcPadCarriage.position.set(machine.hipPad.x + sinA * 0.045, machine.hipPad.y - cosA * 0.045, 0);
        rcPadCarriage.rotation.set(0, 0, ang);
        rcPadCarriage.scale.set(0.14, 0.04, 0.44);

        // Split contoured thigh/hip pads parallel to anterior upper thighs
        rcHipPadL.position.set(machine.hipPad.x, machine.hipPad.y, -0.125);
        rcHipPadL.rotation.set(0, 0, ang);
        rcHipPadL.scale.set(0.24, 0.088, 0.175);
        rcHipPadR.position.set(machine.hipPad.x, machine.hipPad.y, 0.125);
        rcHipPadR.rotation.set(0, 0, ang);
        rcHipPadR.scale.set(0.24, 0.088, 0.175);

        // Ergonomic side entry/exit handles outside the pads
        rcHandleL.position.set(machine.hipPad.x + 0.04, machine.hipPad.y - 0.02, -0.265);
        rcHandleL.rotation.set(0, 0, ang);
        rcHandleL.scale.set(0.016, 0.24, 0.016);
        rcHandleR.position.set(machine.hipPad.x + 0.04, machine.hipPad.y - 0.02, 0.265);
        rcHandleR.rotation.set(0, 0, ang);
        rcHandleR.scale.set(0.016, 0.24, 0.016);

        // Perpendicular diamond-plate footplate cleanly under the soles
        rcFootplate.position.set(machine.footPos.x, machine.footPos.y, 0);
        rcFootplate.rotation.set(0, 0, ang - Math.PI / 2);
        rcFootplate.scale.set(0.28, 0.036, 0.48);
        orientBoxBetween(rcFootBracket, -0.64, 0.04, 0, machine.footPos.x, machine.footPos.y, 0, 0.06, 0.08);

        // Twin rear calf/Achilles rollers mounted via outer side arms (never crossing through the shins)
        const ank = machine.anklePad ?? { x: machine.footPos.x + 0.04, y: machine.footPos.y + 0.22, z: 0 };
        orientBoxBetween(rcAnkleArmL, machine.footPos.x - 0.02, machine.footPos.y, -0.23, ank.x, ank.y, -0.23, 0.038, 0.038);
        orientBoxBetween(rcAnkleArmR, machine.footPos.x - 0.02, machine.footPos.y, 0.23, ank.x, ank.y, 0.23, 0.038, 0.038);
        rcAnklePadL.position.set(ank.x, ank.y, -0.13);
        rcAnklePadL.scale.set(0.054, 0.18, 0.054);
        rcAnklePadR.position.set(ank.x, ank.y, 0.13);
        rcAnklePadR.scale.set(0.054, 0.18, 0.054);
        break;
      }

      case 'balance_support': {
        balanceGroup.visible = true;
        const px = machine.postPos.x;
        const pz = machine.postPos.z;
        const railZ = pz + 0.035;
        const railMidY = Math.max(0.95, Math.min(1.45, machine.handPos.y));
        bsBase.position.set(px, 0.0225, pz - 0.04);
        bsWallPanel.position.set(px, 0.96, pz - 0.095);
        bsPost.position.set(px, 0.96, pz - 0.045);
        bsRail.position.set(px, railMidY, railZ);
        bsBracketTop.position.set(px, railMidY + 0.36, pz - 0.005);
        bsBracketBot.position.set(px, railMidY - 0.36, pz - 0.005);
        break;
      }

      case 'cable_towers': {
        for (let i = 0; i < towerGroups.length; i++) {
          const tg = towerGroups[i];
          const spec = machine.towers[i];
          if (!spec) {
            tg.root.visible = false;
            continue;
          }
          tg.root.visible = true;
          tg.carriage.position.set(spec.x, spec.pulleyY, spec.z);
          tg.pulley.position.set(spec.x, spec.pulleyY, spec.z);
          tg.foot.position.set(spec.x, 0.025, spec.z);
          tg.col.position.set(spec.x, 1.06, spec.z);
          tg.guideRod.position.set(spec.x - 0.09, 1.06, spec.z);
          const towerLiftY = lift * (machine.stackTravelM ?? 0.36);
          for (let k = 0; k < tg.plates.length; k++) {
            const dy = k >= 3 ? towerLiftY : 0;
            tg.plates[k].position.set(spec.x - 0.09, 0.14 + k * 0.075 + dy, spec.z);
          }
          tg.pin.position.set(spec.x - 0.09, 0.14 + 3 * 0.075 + towerLiftY, spec.z + 0.105);
          tg.topCap.position.set(spec.x - 0.03, 2.14, spec.z);

          // Reset attachment visibility
          tg.attClip.visible = false;
          tg.ropeL.visible = false;
          tg.ropeR.visible = false;
          tg.ropeStopL.visible = false;
          tg.ropeStopR.visible = false;
          tg.barMesh.visible = false;
          tg.barGripL.visible = false;
          tg.barGripR.visible = false;
          tg.dStirrup.visible = false;
          tg.dGrip.visible = false;

          if (spec.target) {
            tg.cable.visible = true;
            const att = spec.attachment;
            const endPt = att?.apex ?? spec.target;
            orientCylinderBetween(
              tg.cable,
              spec.x,
              spec.pulleyY,
              spec.z,
              endPt.x,
              endPt.y,
              endPt.z,
              0.006
            );

            if (att) {
              tg.attClip.visible = true;
              tg.attClip.position.set(endPt.x, endPt.y, endPt.z);

              if (att.kind === 'rope') {
                tg.ropeL.visible = true;
                tg.ropeR.visible = true;
                tg.ropeStopL.visible = true;
                tg.ropeStopR.visible = true;

                if (att.gripAxisL && att.gripAxisR) {
                  // Flexible rope enters pinky/bottom side of each closed neutral fist, runs dead-center
                  // through the cupped palm along gripAxis (90° perpendicular to forearm), and caps cleanly
                  // with the rubber end-stopper flush against the thumb/radial side!
                  const gL = att.gripAxisL;
                  const gR = att.gripAxisR;
                  const botLX = att.left.x - gL.x * 0.044;
                  const botLY = att.left.y - gL.y * 0.044;
                  const botLZ = att.left.z - gL.z * 0.044;
                  const topLX = att.left.x + gL.x * 0.052;
                  const topLY = att.left.y + gL.y * 0.052;
                  const topLZ = att.left.z + gL.z * 0.052;

                  const botRX = att.right.x - gR.x * 0.044;
                  const botRY = att.right.y - gR.y * 0.044;
                  const botRZ = att.right.z - gR.z * 0.044;
                  const topRX = att.right.x + gR.x * 0.052;
                  const topRY = att.right.y + gR.y * 0.052;
                  const topRZ = att.right.z + gR.z * 0.052;

                  // V-strands from carabiner apex to pinky side of each fist
                  orientCylinderBetween(tg.ropeL, endPt.x, endPt.y, endPt.z, botLX, botLY, botLZ, 0.015);
                  orientCylinderBetween(tg.ropeR, endPt.x, endPt.y, endPt.z, botRX, botRY, botRZ, 0.015);
                  // Gripped rope cylinders passing cleanly through the fists (reusing barGripL/R meshes!)
                  tg.barGripL.visible = true;
                  tg.barGripR.visible = true;
                  orientCylinderBetween(tg.barGripL, botLX, botLY, botLZ, topLX, topLY, topLZ, 0.0155);
                  orientCylinderBetween(tg.barGripR, botRX, botRY, botRZ, topRX, topRY, topRZ, 0.0155);
                  // Rubber end-stoppers seated flush on the thumb-side face of each closed fist
                  orientCylinderBetween(
                    tg.ropeStopL,
                    topLX - gL.x * 0.008,
                    topLY - gL.y * 0.008,
                    topLZ - gL.z * 0.008,
                    topLX + gL.x * 0.024,
                    topLY + gL.y * 0.024,
                    topLZ + gL.z * 0.024,
                    0.024
                  );
                  orientCylinderBetween(
                    tg.ropeStopR,
                    topRX - gR.x * 0.008,
                    topRY - gR.y * 0.008,
                    topRZ - gR.z * 0.008,
                    topRX + gR.x * 0.024,
                    topRY + gR.y * 0.024,
                    topRZ + gR.z * 0.024,
                    0.024
                  );
                } else {
                  // Thick braided V-rope splitting from carabiner apex through each closed fist to rubber end-stoppers
                  const dxL = att.left.x - endPt.x;
                  const dyL = att.left.y - endPt.y;
                  const dzL = att.left.z - endPt.z;
                  const lenL = Math.max(0.04, Math.hypot(dxL, dyL, dzL));
                  const endLX = att.left.x + (dxL / lenL) * 0.036;
                  const endLY = att.left.y + (dyL / lenL) * 0.036;
                  const endLZ = att.left.z + (dzL / lenL) * 0.036;

                  const dxR = att.right.x - endPt.x;
                  const dyR = att.right.y - endPt.y;
                  const dzR = att.right.z - endPt.z;
                  const lenR = Math.max(0.04, Math.hypot(dxR, dyR, dzR));
                  const endRX = att.right.x + (dxR / lenR) * 0.036;
                  const endRY = att.right.y + (dyR / lenR) * 0.036;
                  const endRZ = att.right.z + (dzR / lenR) * 0.036;

                  orientCylinderBetween(tg.ropeL, endPt.x, endPt.y, endPt.z, endLX, endLY, endLZ, 0.015);
                  orientCylinderBetween(tg.ropeR, endPt.x, endPt.y, endPt.z, endRX, endRY, endRZ, 0.015);
                  orientCylinderBetween(
                    tg.ropeStopL,
                    endLX - (dxL / lenL) * 0.012,
                    endLY - (dyL / lenL) * 0.012,
                    endLZ - (dzL / lenL) * 0.012,
                    endLX + (dxL / lenL) * 0.022,
                    endLY + (dyL / lenL) * 0.022,
                    endLZ + (dzL / lenL) * 0.022,
                    0.025
                  );
                  orientCylinderBetween(
                    tg.ropeStopR,
                    endRX - (dxR / lenR) * 0.012,
                    endRY - (dyR / lenR) * 0.012,
                    endRZ - (dzR / lenR) * 0.012,
                    endRX + (dxR / lenR) * 0.022,
                    endRY + (dyR / lenR) * 0.022,
                    endRZ + (dzR / lenR) * 0.022,
                    0.025
                  );
                }
              } else if (att.kind === 'bar') {
                tg.barMesh.visible = true;
                tg.barGripL.visible = true;
                tg.barGripR.visible = true;
                orientCylinderBetween(
                  tg.barMesh,
                  att.left.x,
                  att.left.y,
                  att.left.z - 0.06,
                  att.right.x,
                  att.right.y,
                  att.right.z + 0.06,
                  0.014
                );
                tg.barGripL.position.set(att.left.x, att.left.y, att.left.z);
                tg.barGripL.rotation.set(Math.PI / 2, 0, 0);
                tg.barGripL.scale.set(0.020, 0.11, 0.020);
                tg.barGripR.position.set(att.right.x, att.right.y, att.right.z);
                tg.barGripR.rotation.set(Math.PI / 2, 0, 0);
                tg.barGripR.scale.set(0.020, 0.11, 0.020);
              } else if (att.kind === 'd_handle') {
                const hand = att.left;
                const ddx = spec.x - hand.x;
                const ddy = spec.pulleyY - hand.y;
                const ddz = spec.z - hand.z;
                const dl = Math.max(0.05, Math.hypot(ddx, ddy, ddz));
                const stirrupX = hand.x + (ddx / dl) * 0.055;
                const stirrupY = hand.y + (ddy / dl) * 0.055;
                const stirrupZ = hand.z + (ddz / dl) * 0.055;
                tg.attClip.position.set(stirrupX, stirrupY, stirrupZ);
                orientCylinderBetween(tg.cable, spec.x, spec.pulleyY, spec.z, stirrupX, stirrupY, stirrupZ, 0.006);
                tg.dStirrup.visible = true;
                orientBoxBetween(tg.dStirrup, hand.x, hand.y, hand.z, stirrupX, stirrupY, stirrupZ, 0.016, 0.09);
                tg.dGrip.visible = true;
                tg.dGrip.position.set(hand.x, hand.y, hand.z);
                tg.dGrip.scale.set(0.017, 0.12, 0.017);
              }
            }
          } else {
            tg.cable.visible = false;
          }
        }
        break;
      }

      case 'ab_wheel': {
        abWheelGroup.visible = true;
        abWheelGroup.position.set(machine.center.x, 0.10, machine.center.z);
        break;
      }

      case 'nordic_bench': {
        nordicBenchGroup.visible = true;
        const kx = machine.kneePos.x;
        const ax = machine.anklePos.x;
        const ay = machine.anklePos.y;
        const midX = (kx + ax) * 0.5 - 0.04;
        const sledLen = Math.max(0.84, Math.abs(kx - ax) + 0.56);

        // Steel base H-frame sled seated flush on floor (y=0.02)
        nbRailL.position.set(midX, 0.02, -0.23);
        nbRailL.scale.set(sledLen, 0.04, 0.05);
        nbRailR.position.set(midX, 0.02, 0.23);
        nbRailR.scale.set(sledLen, 0.04, 0.05);
        nbCrossF.position.set(midX + sledLen * 0.46, 0.02, 0);
        nbCrossF.scale.set(0.055, 0.04, 0.54);
        nbCrossR.position.set(midX - sledLen * 0.46, 0.02, 0);
        nbCrossR.scale.set(0.055, 0.04, 0.54);

        // Thick kneeling cushion directly beneath athlete's knees
        nbKneeRim.position.set(kx - 0.02, 0.042, 0);
        nbKneeRim.scale.set(0.42, 0.024, 0.44);
        nbKneePad.position.set(kx - 0.02, 0.072, 0);
        nbKneePad.scale.set(0.40, 0.055, 0.42);

        // Brushed steel vertical footplate behind soles/heels
        nbFootPlate.position.set(ax - 0.085, 0.135, 0);
        nbFootPlate.scale.set(0.024, 0.23, 0.44);

        // Rear steel upright stanchion + amber height-lock pin + forward arm
        const postX = ax - 0.155;
        const rollerY = ay + 0.075;
        nbPost.position.set(postX, rollerY * 0.5 + 0.04, 0);
        nbPost.scale.set(0.055, rollerY + 0.08, 0.055);
        nbPin.position.set(postX, rollerY - 0.03, 0.042);
        nbPin.rotation.set(Math.PI / 2, 0, 0);
        nbPin.scale.set(0.014, 0.05, 0.014);

        const rollerX = ax + 0.03;
        nbArm.position.set((postX + rollerX) * 0.5, rollerY, 0);
        nbArm.scale.set(Math.abs(rollerX - postX) + 0.04, 0.042, 0.048);

        // Chrome cross-axle + twin thick cylindrical ankle-anchor foam rollers clamping Achilles!
        nbAxle.position.set(rollerX, rollerY, 0);
        nbAxle.scale.set(0.018, 0.54, 0.018);
        nbRollerL.position.set(rollerX, rollerY, -0.15);
        nbRollerL.scale.set(0.048, 0.19, 0.048);
        nbRollerR.position.set(rollerX, rollerY, 0.15);
        nbRollerR.scale.set(0.048, 0.19, 0.048);
        nbCapL.position.set(rollerX, rollerY, -0.25);
        nbCapL.scale.set(0.050, 0.016, 0.050);
        nbCapR.position.set(rollerX, rollerY, 0.25);
        nbCapR.scale.set(0.050, 0.016, 0.050);
        break;
      }

      case 'meadows_landmine': {
        meadowsLandmineGroup.visible = true;
        const p = machine.pivotPos;
        const g = machine.gripPos;
        // Heavy landmine floor anchor plate + swivel housing seated on floor
        mlBase.position.set(p.x, 0.022, p.z);
        mlBase.scale.set(0.38, 0.044, 0.38);
        mlPivot.position.set(p.x, p.y, p.z);
        mlPivot.scale.set(0.11, 0.09, 0.11);

        const dx = g.x - p.x;
        const dy = g.y - p.y;
        const dz = g.z - p.z;
        const len = Math.max(0.4, Math.hypot(dx, dy, dz));
        const ux = dx / len;
        const uy = dy / len;
        const uz = dz / len;

        // Swivel receiver tube wrapping rear barbell sleeve at pivot
        orientCylinderBetween(
          mlPivotSleeve,
          p.x,
          p.y,
          p.z,
          p.x + ux * 0.22,
          p.y + uy * 0.22,
          p.z + uz * 0.22,
          0.032
        );

        // Main Olympic barbell shaft (r = 0.0155m) from pivot receiver up to loading sleeve flange
        const sleeveStartX = g.x - ux * 0.33;
        const sleeveStartY = g.y - uy * 0.33;
        const sleeveStartZ = g.z - uz * 0.33;
        orientCylinderBetween(
          mlShaft,
          p.x + ux * 0.18,
          p.y + uy * 0.18,
          p.z + uz * 0.18,
          sleeveStartX,
          sleeveStartY,
          sleeveStartZ,
          0.0155
        );

        // Inner sleeve flange ring
        orientCylinderBetween(
          mlStopRing,
          sleeveStartX - ux * 0.015,
          sleeveStartY - uy * 0.015,
          sleeveStartZ - uz * 0.015,
          sleeveStartX + ux * 0.015,
          sleeveStartY + uy * 0.015,
          sleeveStartZ + uz * 0.015,
          0.036
        );

        // Thick 50mm chrome Olympic sleeve extending straight THROUGH the athlete's bare overhand grip!
        const tipX = g.x + ux * 0.085;
        const tipY = g.y + uy * 0.085;
        const tipZ = g.z + uz * 0.085;
        orientCylinderBetween(
          mlThickSleeve,
          sleeveStartX,
          sleeveStartY,
          sleeveStartZ,
          tipX,
          tipY,
          tipZ,
          0.025
        );

        // Compact 10kg plates loaded medial to the grip + amber spring lock collar
        const plateX = g.x - ux * 0.21;
        const plateY = g.y - uy * 0.21;
        const plateZ = g.z - uz * 0.21;
        mlPlatesGroup.position.set(plateX, plateY, plateZ);
        _mDir.set(ux, uy, uz).normalize();
        mlPlatesGroup.quaternion.setFromUnitVectors(_mUp, _mDir);

        const colX = g.x - ux * 0.125;
        const colY = g.y - uy * 0.125;
        const colZ = g.z - uz * 0.125;
        orientCylinderBetween(
          mlCollar,
          colX - ux * 0.016,
          colY - uy * 0.016,
          colZ - uz * 0.016,
          colX + ux * 0.016,
          colY + uy * 0.016,
          colZ + uz * 0.016,
          0.034
        );
        break;
      }
    }
  };

  return {
    group,
    update,
    dispose: () => {
      brushedMat.dispose();
      mlPlateMat.dispose();
    },
  };
}
