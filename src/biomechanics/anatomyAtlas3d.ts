import * as THREE from 'three';
import type { Exercise, MuscleGroup } from '../types/gym';
import type { ExercisePose3D, Vec3 } from './exercisePoseSolver';
import { createGymMachinesRig, type GymMachinesRig } from './gymMachines3d';
import { computeBenchBackBox, computeBenchSeatBox } from './poseCollisionSolver';

export type AnatomyDisplayMode = 'ecorche' | 'xray' | 'skeleton';

export const BONE = {
  PELVIS: 0,
  SPINE_MID: 1,
  THORAX: 2,
  NECK_HEAD: 3,
  THIGH_L: 4,
  THIGH_R: 5,
  SHIN_L: 6,
  SHIN_R: 7,
  FOOT_L: 8,
  FOOT_R: 9,
  UPPER_ARM_L: 10,
  UPPER_ARM_R: 11,
  FOREARM_L: 12,
  FOREARM_R: 13,
  HAND_L: 14,
  HAND_R: 15,
} as const;

const BONE_COUNT = 16;

export const BONE_NAMES: readonly string[] = [
  'pelvis',
  'spine_mid',
  'thorax',
  'neck_head',
  'thigh_l',
  'thigh_r',
  'shin_l',
  'shin_r',
  'foot_l',
  'foot_r',
  'upper_arm_l',
  'upper_arm_r',
  'forearm_l',
  'forearm_r',
  'hand_l',
  'hand_r',
];

interface BoneSegmentDef {
  a: [number, number, number];
  b: [number, number, number];
  ant: [number, number, number];
}

const REST_BONES: BoneSegmentDef[] = [
  { a: [-0.02, 0.77, 0], b: [-0.02, 0.94, 0], ant: [1, 0, 0] },
  { a: [-0.02, 0.93, 0], b: [-0.02, 1.14, 0], ant: [1, 0, 0] },
  { a: [-0.02, 1.13, 0], b: [-0.022, 1.345, 0], ant: [1, 0, 0] },
  { a: [-0.022, 1.345, 0], b: [-0.01, 1.545, 0], ant: [1, 0, 0] },
  { a: [-0.02, 0.825, -0.086], b: [-0.025, 0.415, -0.084], ant: [1, 0, 0] },
  { a: [-0.02, 0.825, 0.086], b: [-0.025, 0.415, 0.084], ant: [1, 0, 0] },
  { a: [-0.025, 0.415, -0.084], b: [-0.035, 0.064, -0.077], ant: [1, 0, 0] },
  { a: [-0.025, 0.415, 0.084], b: [-0.035, 0.064, 0.077], ant: [1, 0, 0] },
  { a: [-0.068, 0.018, -0.078], b: [0.085, 0.018, -0.084], ant: [0, 1, 0] },
  { a: [-0.068, 0.018, 0.078], b: [0.085, 0.018, 0.084], ant: [0, 1, 0] },
  { a: [-0.026, 1.32, -0.174], b: [-0.024, 1.055, -0.222], ant: [1, 0, 0] },
  { a: [-0.026, 1.32, 0.174], b: [-0.024, 1.055, 0.222], ant: [1, 0, 0] },
  { a: [-0.024, 1.055, -0.222], b: [0.018, 0.810, -0.256], ant: [1, 0, 0] },
  { a: [-0.024, 1.055, 0.222], b: [0.018, 0.810, 0.256], ant: [1, 0, 0] },
  { a: [0.018, 0.810, -0.256], b: [0.086, 0.677, -0.276], ant: [1, 0, 0] },
  { a: [0.018, 0.810, 0.256], b: [0.086, 0.677, 0.276], ant: [1, 0, 0] },
];

// Maps FERRO MuscleGroup taxonomy -> BodyParts3D anatomical mesh group IDs
export const FERRO_MUSCLE_TO_ATLAS_GROUPS: Record<MuscleGroup, string[]> = {
  Petto: ['pectorals', 'serratus'],
  Dorsali: ['lats'],
  'Centro Schiena & Trapezio': ['trapezius', 'rhomboids', 'erector'],
  'Deltoidi Anteriori': ['deltoids'],
  'Deltoidi Laterali': ['deltoids'],
  'Deltoidi Posteriori': ['deltoids', 'rotator_cuff'],
  Quadricipiti: ['quadriceps'],
  Femorali: ['hamstrings'],
  Glutei: ['gluteus', 'abductors'],
  Polpacci: ['calves'],
  Bicipiti: ['biceps', 'brachialis'],
  Tricipiti: ['triceps'],
  'Addome & Core': ['core', 'obliques', 'hip_flexors'],
};

// Reverse lookup from clicked 3D atlas group -> FERRO MuscleGroup (for interactive inspection)
export const ATLAS_GROUP_TO_FERRO_MUSCLE: Record<string, MuscleGroup> = {
  pectorals: 'Petto',
  serratus: 'Petto',
  lats: 'Dorsali',
  trapezius: 'Centro Schiena & Trapezio',
  rhomboids: 'Centro Schiena & Trapezio',
  erector: 'Centro Schiena & Trapezio',
  deltoids: 'Deltoidi Laterali',
  rotator_cuff: 'Deltoidi Posteriori',
  quadriceps: 'Quadricipiti',
  adductors: 'Quadricipiti',
  hamstrings: 'Femorali',
  gluteus: 'Glutei',
  abductors: 'Glutei',
  calves: 'Polpacci',
  tibialis: 'Polpacci',
  biceps: 'Bicipiti',
  brachialis: 'Bicipiti',
  forearms: 'Bicipiti',
  triceps: 'Tricipiti',
  core: 'Addome & Core',
  obliques: 'Addome & Core',
  hip_flexors: 'Addome & Core',
  neck: 'Centro Schiena & Trapezio',
};

const REST_MUSCLE_COLOR = new THREE.Color('#7A7370');
const PASSIVE_MUSCLE_COLOR = new THREE.Color('#6D6764');
const DIMMED_MUSCLE_COLOR = new THREE.Color('#474342');
const PRIMARY_LOW_COLOR = new THREE.Color('#F59E0B');
const PRIMARY_PEAK_COLOR = new THREE.Color('#DC2626');
const PRIMARY_EMISSIVE = new THREE.Color('#EA580C');
const AUX_LOW_COLOR = new THREE.Color('#38BDF8');
const AUX_PEAK_COLOR = new THREE.Color('#0284C7');
const AUX_EMISSIVE = new THREE.Color('#0EA5E9');

// Pre-allocated scratch vectors/matrices (zero GC inside animation loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _vAnt = new THREE.Vector3();
const _vLat = new THREE.Vector3();
const _vFwd = new THREE.Vector3();
const _vScale = new THREE.Vector3();
const _vTmp1 = new THREE.Vector3();
const _vTmp2 = new THREE.Vector3();
const _vTmp3 = new THREE.Vector3();
const _torsoUp = new THREE.Vector3();
const _torsoAnt = new THREE.Vector3();
const _torsoRight = new THREE.Vector3();
const _segUp = new THREE.Vector3();
const _pelvisAnt = new THREE.Vector3();
const _spineMidAnt = new THREE.Vector3();
const _thoraxAnt = new THREE.Vector3();
const _headAnt = new THREE.Vector3();
const _femAnt = new THREE.Vector3();
const _tibAnt = new THREE.Vector3();
const _armFlex = new THREE.Vector3();
const _foreAnt = new THREE.Vector3();
const _handAnt = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vZ = new THREE.Vector3(0, 0, 1);
const _dbAxisPoseL = new THREE.Vector3(0, 0, 1);
const _dbAxisPoseR = new THREE.Vector3(0, 0, 1);
const _dbForeMid = new THREE.Vector3(0, 1, 0);
const _matBasis = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _colA = new THREE.Color();

function createStriatedMuscleMaterial(baseColor: THREE.Color): THREE.MeshPhysicalMaterial {
  const uActivation = { value: 0.0 };
  const uWindowMode = { value: 0.0 };
  const uWindowStrength = { value: 0.0 };
  const uDeltMask = { value: new THREE.Vector3(1, 1, 1) };

  const mat = new THREE.MeshPhysicalMaterial({
    color: baseColor.clone(),
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.56,
    sheen: 0.04,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#3A3230'),
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });

  mat.userData.uActivation = uActivation;
  mat.userData.uWindowMode = uWindowMode;
  mat.userData.uWindowStrength = uWindowStrength;
  mat.userData.uDeltMask = uDeltMask;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uActivation = uActivation;
    shader.uniforms.uWindowMode = uWindowMode;
    shader.uniforms.uWindowStrength = uWindowStrength;
    shader.uniforms.uDeltMask = uDeltMask;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRestPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRestPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uActivation;
        uniform float uWindowMode;
        uniform float uWindowStrength;
        uniform vec3 uDeltMask;
        varying vec3 vRestPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float windowEdge = 0.0;
        if (uWindowStrength > 0.5) {
          if (uWindowMode > 3.5) {
            if (vRestPos.x > 0.048 && vRestPos.y > 0.815 && vRestPos.y < 1.205) {
              float lowTaper = smoothstep(0.815, 0.94, vRestPos.y);
              float topFade = 1.0 - smoothstep(1.13, 1.205, vRestPos.y);
              float halfW = mix(0.036, 0.072, lowTaper) * topFade;
              float distToEdge = abs(vRestPos.z) - halfW;
              if (distToEdge < 0.0) discard;
              windowEdge = 1.0 - smoothstep(0.0, 0.007, distToEdge);
            }
          } else if (vRestPos.x < -0.018 && uWindowMode > 1.5 && vRestPos.y > 1.05 && vRestPos.y < 1.35) {
            float topFade = 1.0 - smoothstep(1.24, 1.35, vRestPos.y);
            float botFade = smoothstep(1.05, 1.13, vRestPos.y);
            float halfW = 0.08 * topFade * botFade;
            float distToEdge = abs(vRestPos.z) - halfW;
            if (distToEdge < 0.0) discard;
            windowEdge = 1.0 - smoothstep(0.0, 0.007, distToEdge);
          }
        }
        float deltHeadBlend = 1.0;
        if (uDeltMask.x + uDeltMask.y + uDeltMask.z < 2.95) {
          float wPost = 1.0 - smoothstep(-0.056, -0.034, vRestPos.x);
          float wLat = smoothstep(-0.060, -0.040, vRestPos.x) * (1.0 - smoothstep(-0.020, 0.000, vRestPos.x));
          float wAnt = smoothstep(-0.024, -0.004, vRestPos.x);
          deltHeadBlend = clamp(wAnt * uDeltMask.x + wLat * uDeltMask.y + wPost * uDeltMask.z, 0.0, 1.0);
          diffuseColor.rgb = mix(vec3(0.194, 0.171, 0.162), diffuseColor.rgb, deltHeadBlend);
        }
        float flow = sin(vRestPos.y * 24.0 + vRestPos.x * 16.0) * 0.28 + cos(vRestPos.y * 13.0 - vRestPos.z * 18.0) * 0.22;
        float microA = sin((vRestPos.x * 340.0 + vRestPos.z * 340.0) + flow * 5.0);
        float microB = sin((vRestPos.x * 580.0 - vRestPos.z * 520.0) + vRestPos.y * 42.0);
        float bundle = sin((vRestPos.x * 165.0 + vRestPos.z * 165.0) + flow * 3.2);
        float fiberContrast = 1.0 + uActivation * deltHeadBlend * 0.42;
        float fiberShade = 0.92 + (0.065 * microA + 0.035 * microB + 0.045 * bundle) * fiberContrast;
        float groove = smoothstep(0.68, 0.98, abs(bundle));
        diffuseColor.rgb *= fiberShade * (1.0 - groove * 0.09);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.82, 0.80), windowEdge * 0.4);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float emFiber = 0.85 + 0.18 * (0.5 + 0.5 * sin((vRestPos.x * 340.0 + vRestPos.z * 340.0) + vRestPos.y * 22.0));
        totalEmissiveRadiance *= mix(1.0, emFiber, clamp(uActivation * 1.2, 0.0, 1.0)) * deltHeadBlend;`
      );
  };

  mat.customProgramCacheKey = () => 'ferro-striated-ecorche-v2';
  return mat;
}

function buildBoneTransformMatrix(
  a: Vec3,
  b: Vec3,
  anteriorHint: THREE.Vector3,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  targetMat: THREE.Matrix4
) {
  _vA.set(a.x, a.y, a.z);
  _vB.set(b.x, b.y, b.z);
  _vAxis.subVectors(_vB, _vA);
  const segLen = Math.max(0.02, _vAxis.length());
  _vAxis.divideScalar(segLen);

  _vLat.crossVectors(anteriorHint, _vAxis);
  if (_vLat.lengthSq() < 1e-5) {
    _vLat.set(0, 0, 1);
  } else {
    _vLat.normalize();
  }
  _vFwd.crossVectors(_vAxis, _vLat).normalize();
  _matBasis.makeBasis(_vFwd, _vAxis, _vLat);
  _quat.setFromRotationMatrix(_matBasis);
  _vScale.set(scaleX, scaleY, scaleZ);
  targetMat.compose(_vA, _quat, _vScale);
}

export interface AnatomyAtlasCache {
  muscleGeosByGroup: Record<string, THREE.BufferGeometry>;
  skeletonGeo: THREE.BufferGeometry;
  restMatrices: THREE.Matrix4[];
  bindInverses: THREE.Matrix4[];
  restLengths: number[];
}

function createRestBindInverses() {
  const restMatrices: THREE.Matrix4[] = [];
  const inverses: THREE.Matrix4[] = [];
  const restLengths: number[] = [];

  for (let i = 0; i < BONE_COUNT; i++) {
    const def = REST_BONES[i];
    const a: Vec3 = { x: def.a[0], y: def.a[1], z: def.a[2] };
    const b: Vec3 = { x: def.b[0], y: def.b[1], z: def.b[2] };
    restLengths.push(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
    const restMat = new THREE.Matrix4();
    _vAnt.set(def.ant[0], def.ant[1], def.ant[2]).normalize();
    buildBoneTransformMatrix(a, b, _vAnt, 1, 1, 1, restMat);
    restMatrices.push(restMat);
    inverses.push(restMat.clone().invert());
  }
  return { restMatrices, inverses, restLengths };
}

interface PackedAtlasHeader {
  v: number;
  groups: {
    id: string;
    vc: number;
    ic: number;
    ib: number;
    min: [number, number, number];
    max: [number, number, number];
    sp: [number, number, number, number];
  }[];
}

async function inflateRawDeflate(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  void writer.write(new Uint8Array(buf));
  void writer.close();
  return new Response(ds.readable).arrayBuffer();
}

function unpackFastAtlasBuffer(rawBuf: ArrayBuffer): {
  muscleGeosByGroup: Record<string, THREE.BufferGeometry>;
  skeletonGeo: THREE.BufferGeometry;
} {
  const dv = new DataView(rawBuf);
  const headerLen = dv.getUint32(0, true);
  const headerJson = new TextDecoder().decode(new Uint8Array(rawBuf, 4, headerLen));
  const header = JSON.parse(headerJson) as PackedAtlasHeader;

  const pad4 = (n: number) => (n + 3) & ~3;
  let offset = 4 + pad4(headerLen);

  const muscleGeosByGroup: Record<string, THREE.BufferGeometry> = {};
  let skeletonGeo: THREE.BufferGeometry | null = null;

  for (const g of header.groups) {
    const vc = g.vc;
    const ic = g.ic;

    const qPos = new Uint16Array(rawBuf, offset, vc * 3);
    offset += pad4(qPos.byteLength);

    const qNorm = new Int8Array(rawBuf, offset, vc * 3);
    offset += pad4(qNorm.byteLength);

    const rawSkinIdx = new Uint8Array(rawBuf, offset, vc * 4);
    offset += pad4(rawSkinIdx.byteLength);

    const rawSkinW = new Uint8Array(rawBuf, offset, vc * 4);
    offset += pad4(rawSkinW.byteLength);

    const useU32 = g.ib === 4;
    const dIdx = useU32
      ? new Uint32Array(rawBuf, offset, ic)
      : new Uint16Array(rawBuf, offset, ic);
    offset += pad4(dIdx.byteLength);

    // Reconstruct positions from channel-split delta-encoded Uint16
    const positions = new Float32Array(vc * 3);
    const rx = (g.max[0] - g.min[0]) / 65535;
    const ry = (g.max[1] - g.min[1]) / 65535;
    const rz = (g.max[2] - g.min[2]) / 65535;
    const minX = g.min[0];
    const minY = g.min[1];
    const minZ = g.min[2];
    let qx = 0;
    let qy = 0;
    let qz = 0;
    const vc2 = vc * 2;
    for (let i = 0; i < vc; i++) {
      qx = (qx + qPos[i]) & 0xffff;
      qy = (qy + qPos[vc + i]) & 0xffff;
      qz = (qz + qPos[vc2 + i]) & 0xffff;
      const i3 = i * 3;
      positions[i3] = minX + qx * rx;
      positions[i3 + 1] = minY + qy * ry;
      positions[i3 + 2] = minZ + qz * rz;
    }

    // Reconstruct normals from channel-split Int8
    const normals = new Float32Array(vc * 3);
    const inv127 = 1 / 127;
    for (let i = 0; i < vc; i++) {
      const i3 = i * 3;
      normals[i3] = qNorm[i] * inv127;
      normals[i3 + 1] = qNorm[vc + i] * inv127;
      normals[i3 + 2] = qNorm[vc2 + i] * inv127;
    }

    // Reconstruct skin indices (Uint16) & weights (Float32)
    const skinIndices = new Uint16Array(vc * 4);
    const skinWeights = new Float32Array(vc * 4);
    const inv255 = 1 / 255;
    for (let i = 0; i < vc * 4; i++) {
      skinIndices[i] = rawSkinIdx[i];
      skinWeights[i] = rawSkinW[i] * inv255;
    }

    // Reconstruct delta-encoded triangle indices
    const indices = useU32 ? new Uint32Array(ic) : new Uint16Array(ic);
    let prevI = 0;
    if (useU32) {
      for (let i = 0; i < ic; i++) {
        prevI = (prevI + dIdx[i]) >>> 0;
        indices[i] = prevI;
      }
    } else {
      for (let i = 0; i < ic; i++) {
        prevI = (prevI + dIdx[i]) & 0xffff;
        indices[i] = prevI;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(g.sp[0], g.sp[1], g.sp[2]),
      g.sp[3]
    );

    if (g.id === '__skeleton__') {
      skeletonGeo = geo;
    } else {
      muscleGeosByGroup[g.id] = geo;
    }
  }

  if (!skeletonGeo) {
    throw new Error('Failed to unpack BodyParts3D skeleton geometry');
  }
  return { muscleGeosByGroup, skeletonGeo };
}

let atlasLoadPromise: Promise<AnatomyAtlasCache> | null = null;
let atlasResolvedCache: AnatomyAtlasCache | null = null;

export function isAnatomyAtlasReady(): boolean {
  return atlasResolvedCache !== null;
}

export function preloadAnatomyAtlas(): void {
  if (!atlasLoadPromise) {
    void loadAnatomyAtlasCache().catch(() => {
      // Silent background preload; viewer handles retry/error if opened
    });
  }
}

export function loadAnatomyAtlasCache(): Promise<AnatomyAtlasCache> {
  if (atlasResolvedCache) return Promise.resolve(atlasResolvedCache);
  if (atlasLoadPromise) return atlasLoadPromise;

  atlasLoadPromise = (async () => {
    const baseUrl = import.meta.env.BASE_URL || './';
    const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const res = await fetch(`${prefix}models/atlas-fast.bin`);
    if (!res.ok) {
      throw new Error(`Failed to fetch fast 3D atlas (${res.status})`);
    }
    const compressed = await res.arrayBuffer();
    const rawBuf = await inflateRawDeflate(compressed);
    const { muscleGeosByGroup, skeletonGeo } = unpackFastAtlasBuffer(rawBuf);

    const { restMatrices, inverses, restLengths } = createRestBindInverses();
    const result: AnatomyAtlasCache = {
      muscleGeosByGroup,
      skeletonGeo,
      restMatrices,
      bindInverses: inverses,
      restLengths,
    };
    atlasResolvedCache = result;
    return result;
  })().catch((err) => {
    atlasLoadPromise = null;
    throw err;
  });

  return atlasLoadPromise;
}

export interface AnatomyAtlasRig {
  root: THREE.Group;
  bones: THREE.Bone[];
  skeleton: THREE.Skeleton;
  restLengths: number[];
  skeletonMesh: THREE.SkinnedMesh;
  skeletonMat: THREE.MeshPhysicalMaterial;
  muscleMeshesByGroup: Record<string, THREE.SkinnedMesh>;
  muscleMaterialsByGroup: Record<string, THREE.MeshPhysicalMaterial>;
  interactiveMeshes: THREE.SkinnedMesh[];
  // Synchronized gym props
  barGroup: THREE.Group;
  barShaft: THREE.Mesh;
  ezBarGroup: THREE.Group;
  ezSleeveL: THREE.Mesh;
  ezSleeveR: THREE.Mesh;
  plateL: THREE.Mesh;
  plateR: THREE.Mesh;
  ringL: THREE.Mesh;
  ringR: THREE.Mesh;
  dbLeft: THREE.Group;
  dbRight: THREE.Group;
  benchGroup: THREE.Group;
  benchSeat: THREE.Mesh;
  benchBack: THREE.Mesh;
  benchLegF: THREE.Mesh;
  benchLegR: THREE.Mesh;
  pullupGroup: THREE.Group;
  pullupBarMesh: THREE.Mesh;
  dipGroup: THREE.Group;
  calfBlockMesh: THREE.Mesh;
  sledMesh: THREE.Mesh;
  cableLines: THREE.Mesh[];
  pulleyKnobs: THREE.Mesh[];
  machinesRig: GymMachinesRig;
  dispose: () => void;
}

function makeDumbbellGroup(
  cylGeo: THREE.BufferGeometry,
  steelMat: THREE.Material,
  rubberMat: THREE.Material,
  accentMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(cylGeo, steelMat);
  handle.rotation.x = Math.PI / 2;
  handle.scale.set(0.015, 0.24, 0.015);
  g.add(handle);

  const headL = new THREE.Mesh(cylGeo, rubberMat);
  headL.rotation.x = Math.PI / 2;
  headL.position.z = -0.10;
  headL.scale.set(0.072, 0.068, 0.072);
  g.add(headL);

  const headR = new THREE.Mesh(cylGeo, rubberMat);
  headR.rotation.x = Math.PI / 2;
  headR.position.z = 0.10;
  headR.scale.set(0.072, 0.068, 0.072);
  g.add(headR);

  const trimL = new THREE.Mesh(cylGeo, accentMat);
  trimL.rotation.x = Math.PI / 2;
  trimL.position.z = -0.136;
  trimL.scale.set(0.048, 0.008, 0.048);
  g.add(trimL);

  const trimR = new THREE.Mesh(cylGeo, accentMat);
  trimR.rotation.x = Math.PI / 2;
  trimR.position.z = 0.136;
  trimR.scale.set(0.048, 0.008, 0.048);
  g.add(trimR);

  return g;
}

export function createAnatomyAtlasRig(cache: AnatomyAtlasCache): AnatomyAtlasRig {
  const root = new THREE.Group();
  root.name = 'ferro_mannequin_rig';
  const bones: THREE.Bone[] = [];
  for (let i = 0; i < BONE_COUNT; i++) {
    const b = new THREE.Bone();
    b.name = BONE_NAMES[i] ?? `bone_${i}`;
    b.matrixAutoUpdate = false;
    b.matrix.copy(cache.restMatrices[i]);
    b.matrixWorld.copy(cache.restMatrices[i]);
    root.add(b);
    bones.push(b);
  }
  const bindInverses = cache.bindInverses.map((m) => m.clone());
  const skeleton = new THREE.Skeleton(bones, bindInverses);
  const identityBindMatrix = new THREE.Matrix4();

  const skeletonMat = new THREE.MeshPhysicalMaterial({
    color: '#E7DFD0',
    roughness: 0.54,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.52,
    sheen: 0.18,
    sheenColor: new THREE.Color('#FFFBF2'),
  });
  const skeletonMesh = new THREE.SkinnedMesh(cache.skeletonGeo, skeletonMat);
  skeletonMesh.name = 'skeleton_mesh';
  skeletonMesh.bind(skeleton, identityBindMatrix);
  skeletonMesh.frustumCulled = false;
  skeletonMesh.castShadow = true;
  skeletonMesh.receiveShadow = true;
  root.add(skeletonMesh);

  const muscleMeshesByGroup: Record<string, THREE.SkinnedMesh> = {};
  const muscleMaterialsByGroup: Record<string, THREE.MeshPhysicalMaterial> = {};
  const interactiveMeshes: THREE.SkinnedMesh[] = [];

  for (const [groupId, geo] of Object.entries(cache.muscleGeosByGroup)) {
    const mat =
      groupId === 'tendons'
        ? new THREE.MeshPhysicalMaterial({
            color: '#EAE3D6',
            roughness: 0.42,
            metalness: 0.02,
            clearcoat: 0.18,
          })
        : createStriatedMuscleMaterial(
            groupId === 'passive_anatomy' ? PASSIVE_MUSCLE_COLOR : REST_MUSCLE_COLOR
          );

    const skinned = new THREE.SkinnedMesh(geo, mat);
    skinned.name = `muscle_${groupId}`;
    skinned.bind(skeleton, identityBindMatrix);
    skinned.frustumCulled = false;
    skinned.castShadow = true;
    skinned.receiveShadow = true;
    if (groupId !== 'tendons' && groupId !== 'passive_anatomy') {
      skinned.userData.muscleId = groupId;
      skinned.layers.enable(1);
      interactiveMeshes.push(skinned);
    }
    root.add(skinned);
    muscleMeshesByGroup[groupId] = skinned;
    muscleMaterialsByGroup[groupId] = mat;
  }

  // Shared prop geometries & PBR materials
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 24);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.2,
    metalness: 0.92,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.45,
    metalness: 0.72,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#18202C',
    roughness: 0.72,
    metalness: 0.15,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: '#1E2532',
    roughness: 0.78,
    metalness: 0.06,
  });
  const amberAccentMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    roughness: 0.35,
    metalness: 0.35,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    roughness: 0.35,
    metalness: 0.85,
  });

  // 1) Barbell Assembly (Straight Olympic Bar + Cambered W-Shaped EZ-Curl Bar)
  const barGroup = new THREE.Group();
  barGroup.name = 'prop_barbell';
  const barShaft = new THREE.Mesh(cylGeo, steelMat);
  barShaft.name = 'prop_barbell_shaft';
  barShaft.rotation.x = Math.PI / 2;
  barShaft.castShadow = true;
  barGroup.add(barShaft);

  // Cambered W-shaped EZ-Curl Bar (angled ergonomic grip zones at z = ±0.175m, ~25.2° slope)
  const ezBarGroup = new THREE.Group();
  ezBarGroup.name = 'prop_ez_bar';
  ezBarGroup.visible = false;
  const ezCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.0, 0, -0.36),
      new THREE.Vector3(0.0, 0, -0.315),
      new THREE.Vector3(-0.04, 0, -0.26),
      new THREE.Vector3(-0.02, 0, -0.2175),
      new THREE.Vector3(0.0, 0, -0.175),
      new THREE.Vector3(0.02, 0, -0.1325),
      new THREE.Vector3(0.04, 0, -0.09),
      new THREE.Vector3(-0.026, 0, 0.0),
      new THREE.Vector3(0.04, 0, 0.09),
      new THREE.Vector3(0.02, 0, 0.1325),
      new THREE.Vector3(0.0, 0, 0.175),
      new THREE.Vector3(-0.02, 0, 0.2175),
      new THREE.Vector3(-0.04, 0, 0.26),
      new THREE.Vector3(0.0, 0, 0.315),
      new THREE.Vector3(0.0, 0, 0.36),
    ],
    false,
    'centripetal',
    0.25
  );
  const ezTubeGeo = new THREE.TubeGeometry(ezCurve, 72, 0.015, 14, false);
  const ezShaftMesh = new THREE.Mesh(ezTubeGeo, steelMat);
  ezShaftMesh.castShadow = true;
  ezBarGroup.add(ezShaftMesh);

  // Knurled satin-steel grip sleeves aligned along the two ~25.2° ergonomic grip segments
  const ezUpAxis = new THREE.Vector3(0, 1, 0);
  const ezGripDirL = new THREE.Vector3(0.08, 0, 0.17).normalize();
  const ezGripL = new THREE.Mesh(cylGeo, cableMat);
  ezGripL.position.set(0, 0, -0.175);
  ezGripL.quaternion.setFromUnitVectors(ezUpAxis, ezGripDirL);
  ezGripL.scale.set(0.0163, 0.128, 0.0163);
  ezBarGroup.add(ezGripL);

  const ezGripDirR = new THREE.Vector3(-0.08, 0, 0.17).normalize();
  const ezGripR = new THREE.Mesh(cylGeo, cableMat);
  ezGripR.position.set(0, 0, 0.175);
  ezGripR.quaternion.setFromUnitVectors(ezUpAxis, ezGripDirR);
  ezGripR.scale.set(0.0163, 0.128, 0.0163);
  ezBarGroup.add(ezGripR);

  // Machined Olympic sleeve collars at z = ±0.355m
  for (const side of [-1, 1]) {
    const collar = new THREE.Mesh(cylGeo, darkFrameMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0, side * 0.355);
    collar.scale.set(0.031, 0.022, 0.031);
    ezBarGroup.add(collar);
  }

  // Thick Olympic rotating weight sleeves extending outward from z = ±0.36m
  const ezSleeveL = new THREE.Mesh(cylGeo, steelMat);
  ezSleeveL.rotation.x = Math.PI / 2;
  ezSleeveL.castShadow = true;
  ezBarGroup.add(ezSleeveL);

  const ezSleeveR = new THREE.Mesh(cylGeo, steelMat);
  ezSleeveR.rotation.x = Math.PI / 2;
  ezSleeveR.castShadow = true;
  ezBarGroup.add(ezSleeveR);

  barGroup.add(ezBarGroup);

  const plateL = new THREE.Mesh(cylGeo, rubberMat);
  plateL.rotation.x = Math.PI / 2;
  plateL.castShadow = true;
  barGroup.add(plateL);

  const plateR = new THREE.Mesh(cylGeo, rubberMat);
  plateR.rotation.x = Math.PI / 2;
  plateR.castShadow = true;
  barGroup.add(plateR);

  const ringL = new THREE.Mesh(cylGeo, amberAccentMat);
  ringL.rotation.x = Math.PI / 2;
  barGroup.add(ringL);

  const ringR = new THREE.Mesh(cylGeo, amberAccentMat);
  ringR.rotation.x = Math.PI / 2;
  barGroup.add(ringR);
  root.add(barGroup);

  // 2) Dumbbells
  const dbLeft = makeDumbbellGroup(cylGeo, steelMat, rubberMat, amberAccentMat);
  dbLeft.name = 'prop_dumbbell_left';
  const dbRight = makeDumbbellGroup(cylGeo, steelMat, rubberMat, amberAccentMat);
  dbRight.name = 'prop_dumbbell_right';
  root.add(dbLeft, dbRight);

  // 3) Bench / Machine Seat
  const benchGroup = new THREE.Group();
  benchGroup.name = 'prop_bench';
  const benchSeat = new THREE.Mesh(boxGeo, padMat);
  benchSeat.name = 'prop_bench_seat';
  benchSeat.receiveShadow = true;
  benchGroup.add(benchSeat);

  const benchBack = new THREE.Mesh(boxGeo, padMat);
  benchBack.name = 'prop_bench_back';
  benchBack.receiveShadow = true;
  benchGroup.add(benchBack);

  const benchLegF = new THREE.Mesh(boxGeo, darkFrameMat);
  benchLegF.name = 'prop_bench_leg_f';
  const benchLegR = new THREE.Mesh(boxGeo, darkFrameMat);
  benchLegR.name = 'prop_bench_leg_r';
  benchGroup.add(benchLegF, benchLegR);
  root.add(benchGroup);

  // 4) Pull-up Bar Rig
  const pullupGroup = new THREE.Group();
  pullupGroup.name = 'prop_pullup_rig';
  const pullupBarMesh = new THREE.Mesh(cylGeo, steelMat);
  pullupBarMesh.name = 'prop_pullup_bar';
  pullupBarMesh.rotation.x = Math.PI / 2;
  pullupGroup.add(pullupBarMesh);
  const postL = new THREE.Mesh(boxGeo, darkFrameMat);
  postL.position.set(0, -1.16, -0.62);
  postL.scale.set(0.06, 2.34, 0.06);
  const postR = new THREE.Mesh(boxGeo, darkFrameMat);
  postR.position.set(0, -1.16, 0.62);
  postR.scale.set(0.06, 2.34, 0.06);
  pullupGroup.add(postL, postR);
  root.add(pullupGroup);

  // 5) Parallel Dip Bars
  const dipGroup = new THREE.Group();
  dipGroup.name = 'prop_dip_bars';
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(cylGeo, steelMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0, side * 0.28);
    rail.scale.set(0.02, 0.9, 0.02);
    dipGroup.add(rail);
    const leg = new THREE.Mesh(boxGeo, darkFrameMat);
    leg.position.set(-0.32, -0.62, side * 0.28);
    leg.scale.set(0.05, 1.24, 0.05);
    dipGroup.add(leg);
  }
  root.add(dipGroup);

  // 6) Calf Block & Leg Press Sled
  const calfBlockMesh = new THREE.Mesh(boxGeo, darkFrameMat);
  calfBlockMesh.name = 'prop_calf_block';
  calfBlockMesh.receiveShadow = true;
  root.add(calfBlockMesh);

  const sledMesh = new THREE.Mesh(boxGeo, darkFrameMat);
  sledMesh.name = 'prop_leg_sled';
  root.add(sledMesh);

  // 7) Dynamic Cable Lines + Pulley Wheels (up to 2)
  const cableLines: THREE.Mesh[] = [];
  const pulleyKnobs: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const cMesh = new THREE.Mesh(cylGeo, cableMat);
    cMesh.name = `prop_cable_${i}`;
    cMesh.visible = false;
    root.add(cMesh);
    cableLines.push(cMesh);

    const pMesh = new THREE.Mesh(cylGeo, amberAccentMat);
    pMesh.name = `prop_pulley_${i}`;
    pMesh.rotation.x = Math.PI / 2;
    pMesh.scale.set(0.055, 0.03, 0.055);
    pMesh.visible = false;
    root.add(pMesh);
    pulleyKnobs.push(pMesh);
  }

  // 8) Composite Procedural Gym Machines
  const machinesRig = createGymMachinesRig(boxGeo, cylGeo, {
    steelMat,
    darkFrameMat,
    rubberMat,
    padMat,
    amberAccentMat,
    cableMat,
  });
  machinesRig.group.name = 'prop_machines_rig';
  root.add(machinesRig.group);

  return {
    root,
    bones,
    skeleton,
    restLengths: cache.restLengths,
    skeletonMesh,
    skeletonMat,
    muscleMeshesByGroup,
    muscleMaterialsByGroup,
    interactiveMeshes,
    barGroup,
    barShaft,
    ezBarGroup,
    ezSleeveL,
    ezSleeveR,
    plateL,
    plateR,
    ringL,
    ringR,
    dbLeft,
    dbRight,
    benchGroup,
    benchSeat,
    benchBack,
    benchLegF,
    benchLegR,
    pullupGroup,
    pullupBarMesh,
    dipGroup,
    calfBlockMesh,
    sledMesh,
    cableLines,
    pulleyKnobs,
    machinesRig,
    dispose: () => {
      machinesRig.dispose();
      ezTubeGeo.dispose();
      cylGeo.dispose();
      boxGeo.dispose();
      steelMat.dispose();
      darkFrameMat.dispose();
      rubberMat.dispose();
      padMat.dispose();
      amberAccentMat.dispose();
      cableMat.dispose();
      skeletonMat.dispose();
      Object.values(muscleMaterialsByGroup).forEach((m) => m.dispose());
      skeleton.dispose();
    },
  };
}

/**
 * Updates all 16 GPU-skinned bones, synchronized gym equipment props,
 * and dynamic primary (1.0x amber-red) + auxiliary (0.5x sky) muscle illumination.
 */
export function updateAnatomyAtlasRig(
  rig: AnatomyAtlasRig,
  pose: ExercisePose3D,
  exercise: Exercise,
  displayMode: AnatomyDisplayMode,
  highlightedAtlasGroup: string | null
) {
  const isSupine = pose.orientation === 'supine';
  const isProne = pose.orientation === 'prone';

  // Torso orthogonal basis
  _torsoUp
    .set(
      pose.neckBase.x - pose.pelvisCenter.x,
      pose.neckBase.y - pose.pelvisCenter.y,
      pose.neckBase.z - pose.pelvisCenter.z
    )
    .normalize();

  if (isSupine) {
    _torsoAnt.set(-_torsoUp.y, _torsoUp.x, 0);
  } else if (isProne) {
    _torsoAnt.set(_torsoUp.y, -_torsoUp.x, 0);
  } else {
    _torsoAnt.set(_torsoUp.y, -_torsoUp.x, 0);
  }
  _torsoAnt.addScaledVector(_torsoUp, -_torsoAnt.dot(_torsoUp));
  if (_torsoAnt.lengthSq() < 1e-4) {
    _torsoAnt.set(isSupine ? 0 : isProne ? 0 : 1, isSupine ? 1 : isProne ? -1 : 0, 0);
  } else {
    _torsoAnt.normalize();
  }
  _torsoRight.crossVectors(_torsoAnt, _torsoUp).normalize();

  const lerpPt = (a: Vec3, b: Vec3, t: number): Vec3 => ({
    x: THREE.MathUtils.lerp(a.x, b.x, t),
    y: THREE.MathUtils.lerp(a.y, b.y, t),
    z: THREE.MathUtils.lerp(a.z, b.z, t),
  });

  const setBone = (
    idx: number,
    a: Vec3,
    b: Vec3,
    antHint: THREE.Vector3,
    sx: number,
    sz: number,
    forceLenScale?: number
  ) => {
    const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const sy =
      forceLenScale ??
      THREE.MathUtils.clamp(dist / Math.max(0.05, rig.restLengths[idx]), 0.58, 1.6);
    buildBoneTransformMatrix(a, b, antHint, sx, sy, sz, rig.bones[idx].matrix);
    rig.bones[idx].matrixWorld.copy(rig.bones[idx].matrix);
  };

  // 1) Spine & Head
  const lumbarM = pose.lumbarCurveOffsetM || 0;
  const thoracicM = pose.thoracicCurveOffsetM || 0;
  const pelvisTopRaw = lerpPt(pose.pelvisCenter, pose.neckBase, 0.25);
  const pelvisTop: Vec3 = {
    x: pelvisTopRaw.x - _torsoAnt.x * lumbarM * 0.56,
    y: pelvisTopRaw.y - _torsoAnt.y * lumbarM * 0.56,
    z: pelvisTopRaw.z - _torsoAnt.z * lumbarM * 0.56,
  };
  const spineTopRaw = lerpPt(pose.pelvisCenter, pose.neckBase, 0.59);
  const spineTopOff = lumbarM * 0.76 + thoracicM * 0.3;
  const spineTop: Vec3 = {
    x: spineTopRaw.x - _torsoAnt.x * spineTopOff,
    y: spineTopRaw.y - _torsoAnt.y * spineTopOff,
    z: spineTopRaw.z - _torsoAnt.z * spineTopOff,
  };
  _segUp.set(
    pelvisTop.x - pose.pelvisCenter.x,
    pelvisTop.y - pose.pelvisCenter.y,
    pelvisTop.z - pose.pelvisCenter.z
  );
  if (_segUp.lengthSq() > 1e-6) _segUp.normalize();
  else _segUp.copy(_torsoUp);

  const pelvisBot: Vec3 = {
    x: pose.pelvisCenter.x - _segUp.x * 0.06,
    y: pose.pelvisCenter.y - _segUp.y * 0.06,
    z: pose.pelvisCenter.z - _segUp.z * 0.06,
  };
  const headTop: Vec3 = {
    x: pose.neckBase.x + (pose.head.x - pose.neckBase.x) * 1.15,
    y: pose.neckBase.y + (pose.head.y - pose.neckBase.y) * 1.15,
    z: pose.neckBase.z + (pose.head.z - pose.neckBase.z) * 1.15,
  };

  const computeSegAnt = (a: Vec3, b: Vec3, out: THREE.Vector3) => {
    _segUp.set(b.x - a.x, b.y - a.y, b.z - a.z);
    if (_segUp.lengthSq() < 1e-6) {
      out.copy(_torsoAnt);
      return out;
    }
    _segUp.normalize();
    out.crossVectors(_segUp, _torsoRight);
    if (out.lengthSq() < 1e-4) out.copy(_torsoAnt);
    else out.normalize();
    return out;
  };

  computeSegAnt(pelvisBot, pelvisTop, _pelvisAnt);
  computeSegAnt(pelvisTop, spineTop, _spineMidAnt);
  computeSegAnt(spineTop, pose.neckBase, _thoraxAnt);
  computeSegAnt(pose.neckBase, headTop, _headAnt);

  setBone(BONE.PELVIS, pelvisBot, pelvisTop, _pelvisAnt, 1.0, 1.0);
  setBone(BONE.SPINE_MID, pelvisTop, spineTop, _spineMidAnt, 1.02, 1.0);
  setBone(BONE.THORAX, spineTop, pose.neckBase, _thoraxAnt, 1.04, 1.04);
  setBone(BONE.NECK_HEAD, pose.neckBase, headTop, _headAnt, 1.0, 1.0, 1.0);

  // 2) Legs
  const updateLeg = (
    thighIdx: number,
    shinIdx: number,
    footIdx: number,
    hip: Vec3,
    knee: Vec3,
    ankle: Vec3,
    heel: Vec3,
    toe: Vec3
  ) => {
    _vTmp1.set(knee.x - hip.x, knee.y - hip.y, knee.z - hip.z);
    if (_vTmp1.lengthSq() < 1e-6) _vTmp1.set(0, -1, 0);
    else _vTmp1.normalize();
    _femAnt.set(-_vTmp1.y, _vTmp1.x, 0);
    if (_femAnt.lengthSq() < 1e-4) _femAnt.copy(_torsoAnt);
    else _femAnt.normalize();
    if (isSupine) _femAnt.negate();
    else if (isProne && _torsoUp.x < 0) _femAnt.negate();
    setBone(thighIdx, hip, knee, _femAnt, 1.02, 1.02);

    _vTmp2.set(ankle.x - knee.x, ankle.y - knee.y, ankle.z - knee.z);
    if (_vTmp2.lengthSq() < 1e-6) _vTmp2.set(0, -1, 0);
    else _vTmp2.normalize();
    _tibAnt.set(-_vTmp2.y, _vTmp2.x, 0);
    if (_tibAnt.lengthSq() < 1e-4) _tibAnt.set(isSupine ? -1 : 1, 0, 0);
    else _tibAnt.normalize();
    const footDx = toe.x - heel.x;
    const footDy = toe.y - heel.y;
    const footLen = Math.hypot(footDx, footDy) || 1;
    if ((_tibAnt.x * footDx + _tibAnt.y * footDy) / footLen < -0.1) {
      _tibAnt.negate();
    }
    setBone(shinIdx, knee, ankle, _tibAnt, 1.0, 1.0);

    // Foot dorsal surface always points roughly back up along the shin (-_vTmp2) rather than
    // fixed world +Y, preventing 180° ankle/foot twists on prone leg curls and hack squats.
    const cosColinear = Math.abs((-_vTmp2.x * footDx - _vTmp2.y * footDy) / footLen);
    if (cosColinear > 0.995 || _vTmp2.lengthSq() < 1e-4) _vFwd.copy(_vUp);
    else _vFwd.copy(_vTmp2).negate();
    const yLift = heel.y < 0.08 ? 0.015 : 0;
    const heelLift: Vec3 = { x: heel.x, y: heel.y + yLift, z: heel.z };
    const toeLift: Vec3 = { x: toe.x, y: toe.y + yLift, z: toe.z };
    setBone(footIdx, heelLift, toeLift, _vFwd, 1.0, 1.0);
  };

  const swapLR = isSupine;
  const legL = swapLR
    ? {
        hip: pose.hips.right,
        knee: pose.knees.right,
        ankle: pose.ankles.right,
        heel: pose.footHeels.right,
        toe: pose.footToes.right,
      }
    : {
        hip: pose.hips.left,
        knee: pose.knees.left,
        ankle: pose.ankles.left,
        heel: pose.footHeels.left,
        toe: pose.footToes.left,
      };
  const legR = swapLR
    ? {
        hip: pose.hips.left,
        knee: pose.knees.left,
        ankle: pose.ankles.left,
        heel: pose.footHeels.left,
        toe: pose.footToes.left,
      }
    : {
        hip: pose.hips.right,
        knee: pose.knees.right,
        ankle: pose.ankles.right,
        heel: pose.footHeels.right,
        toe: pose.footToes.right,
      };

  updateLeg(BONE.THIGH_L, BONE.SHIN_L, BONE.FOOT_L, legL.hip, legL.knee, legL.ankle, legL.heel, legL.toe);
  updateLeg(BONE.THIGH_R, BONE.SHIN_R, BONE.FOOT_R, legR.hip, legR.knee, legR.ankle, legR.heel, legR.toe);

  // 3) Arms
  const updateArm = (
    uArmIdx: number,
    fArmIdx: number,
    handIdx: number,
    shoulder: Vec3,
    elbow: Vec3,
    wrist: Vec3,
    outDbAxis: THREE.Vector3,
    handDirOverride?: Vec3,
    palmDirOverride?: Vec3
  ) => {
    _vTmp1.set(elbow.x - shoulder.x, elbow.y - shoulder.y, elbow.z - shoulder.z);
    if (_vTmp1.lengthSq() < 1e-6) _vTmp1.set(0, -1, 0);
    else _vTmp1.normalize();
    _vTmp2.set(wrist.x - elbow.x, wrist.y - elbow.y, wrist.z - elbow.z);
    const fLen = Math.max(0.08, _vTmp2.length());
    _vTmp3.copy(_vTmp2).divideScalar(fLen);

    // Globally continuous, singularity-free upper-arm anterior reference:
    // Combining `cross(_torsoRight, _vTmp1)` with `0.45 * proj(_torsoUp, _vTmp1)` eliminates
    // gimbal-lock flips on lateral raises, face pulls, pullovers, and flyes across all 82 exercises
    // (verified max frame-to-frame jump < 12° with zero discontinuities).
    _armFlex.crossVectors(_torsoRight, _vTmp1);
    const upProj = _torsoUp.dot(_vTmp1);
    _vFwd.copy(_torsoUp).addScaledVector(_vTmp1, -upProj);
    _armFlex.addScaledVector(_vFwd, 0.45);
    if (_armFlex.lengthSq() > 1e-6) _armFlex.normalize();
    else _armFlex.copy(_torsoAnt);

    const proj = _vTmp2.dot(_vTmp1);
    _vTmp2.addScaledVector(_vTmp1, -proj);
    const bendMag = _vTmp2.length();
    if (bendMag > 0.04) {
      _vTmp2.divideScalar(bendMag);
      if (_vTmp2.dot(_armFlex) > 0.2) {
        _armFlex.lerp(_vTmp2, THREE.MathUtils.clamp((bendMag - 0.04) / 0.18, 0, 0.45)).normalize();
      }
    }
    setBone(uArmIdx, shoulder, elbow, _armFlex, 1.02, 1.02);

    // Negative palmDir.z denotes symmetric INWARD palms (Right shoulder.z >= 0 -> -Z, Left shoulder.z < 0 -> +Z)
    const sideMidSign = shoulder.z >= 0 ? 1 : -1;
    const pDir = palmDirOverride ?? pose.palmDir;
    const pAbsX = Math.abs(pDir.x);
    const pAbsZ = Math.abs(pDir.z);
    _vFwd.crossVectors(_torsoRight, _vTmp3);
    const fwdMag = _vFwd.length();
    if (fwdMag < 0.35) {
      _foreAnt.crossVectors(_torsoUp, _vTmp3);
      _vFwd.addScaledVector(_foreAnt, (0.35 - fwdMag) * 1.6);
    }
    if (_vFwd.lengthSq() > 1e-6) _vFwd.normalize();
    else _vFwd.copy(_torsoAnt);

    if (handDirOverride) {
      // Planted extended wrist (e.g., push-up floor hand, bench dip hand, one-arm row support hand):
      // forearm anterior stays aligned with anatomical elbow crease (_vFwd) while palm faces pDir
      // and fingers extend flat along handDirOverride across the support surface!
      _foreAnt.copy(_vFwd);
      _handAnt.set(pDir.x, pDir.y, pDir.z * sideMidSign);
      if (_handAnt.lengthSq() > 1e-6) _handAnt.normalize();
      else _handAnt.set(0, -1, 0);
      outDbAxis.crossVectors(_handAnt, _vTmp3);
      if (outDbAxis.lengthSq() < 1e-6) outDbAxis.set(0, 0, 1);
      else outDbAxis.normalize();

      const safeProx = Math.min(0.032, fLen * 0.20);
      const actualWrist: Vec3 = {
        x: wrist.x - _vTmp3.x * safeProx,
        y: wrist.y - _vTmp3.y * safeProx,
        z: wrist.z - _vTmp3.z * safeProx,
      };
      setBone(fArmIdx, elbow, actualWrist, _foreAnt, 1.0, 1.0);

      // Project handDirOverride orthogonal to palm normal so palm lies truly flat on surface
      const hDirLen = Math.hypot(handDirOverride.x, handDirOverride.y, handDirOverride.z) || 1;
      let hdx = handDirOverride.x / hDirLen;
      let hdy = handDirOverride.y / hDirLen;
      let hdz = handDirOverride.z / hDirLen;
      const hdDot = hdx * _handAnt.x + hdy * _handAnt.y + hdz * _handAnt.z;
      hdx -= _handAnt.x * hdDot;
      hdy -= _handAnt.y * hdDot;
      hdz -= _handAnt.z * hdDot;
      const hdNorm = Math.hypot(hdx, hdy, hdz) || 1;
      hdx /= hdNorm;
      hdy /= hdNorm;
      hdz /= hdNorm;
      const handTip: Vec3 = {
        x: actualWrist.x + hdx * 0.115,
        y: actualWrist.y + hdy * 0.115,
        z: actualWrist.z + hdz * 0.115,
      };
      setBone(handIdx, actualWrist, handTip, _handAnt, 0.94, 0.94, 0.85);
      return;
    }

    if (pAbsZ < 0.01 && pAbsX > 0.7) {
      // Sagittal/pronated/supinated grips rotate continuously with the forearm around
      // the elbow hinge (_torsoRight) so wrists never snap 90°-180° when crossing ±X.
      const palmSign = pDir.x >= 0 ? 1 : -1;
      _handAnt.copy(_vFwd).multiplyScalar(palmSign);
    } else if (Math.abs(pDir.y) < 0.3 && (pAbsX > 0.01 || pAbsZ > 0.01)) {
      // Continuous pronation-neutral-supination twist (e.g. Arnold Press) without mid-rotation branch jump
      _handAnt.set(
        _vFwd.x * pDir.x,
        _vFwd.y * pDir.x + pDir.y,
        _vFwd.z * pDir.x + pDir.z * sideMidSign
      );
      _handAnt.addScaledVector(_vTmp3, -_handAnt.dot(_vTmp3));
    } else {
      _handAnt.set(pDir.x, pDir.y, pDir.z * sideMidSign);
      const hProj = _handAnt.dot(_vTmp3);
      _handAnt.addScaledVector(_vTmp3, -hProj);
      if (_handAnt.lengthSq() < 0.02) {
        _handAnt.copy(_torsoUp).addScaledVector(_vTmp3, -_torsoUp.dot(_vTmp3));
      }
    }
    if (_handAnt.lengthSq() > 1e-6) _handAnt.normalize();
    else _handAnt.set(0, 1, 0);

    // Exact handle axis across palm (thumb <-> pinky) matching `buildBoneTransformMatrix` `_vLat`
    outDbAxis.crossVectors(_handAnt, _vTmp3);
    if (outDbAxis.lengthSq() < 1e-6) outDbAxis.set(0, 0, 1);
    else outDbAxis.normalize();

    // Seat gripped bar/dumbbell directly inside the cupped palm (not behind the knuckles/dorsum):
    // dorsum sits behind the handle (-_handAnt), palm wraps around it, thumb & fingers curl cleanly over the handle!
    const safeProx = Math.min(0.044, fLen * 0.24);
    const gripBackOff = 0.020;
    const actualWrist: Vec3 = {
      x: wrist.x - _vTmp3.x * safeProx - _handAnt.x * gripBackOff,
      y: wrist.y - _vTmp3.y * safeProx - _handAnt.y * gripBackOff,
      z: wrist.z - _vTmp3.z * safeProx - _handAnt.z * gripBackOff,
    };
    _foreAnt.copy(_handAnt);
    setBone(fArmIdx, elbow, actualWrist, _foreAnt, 1.0, 1.0);

    const handTip: Vec3 = {
      x: wrist.x + _vTmp3.x * 0.036 - _handAnt.x * 0.008,
      y: wrist.y + _vTmp3.y * 0.036 - _handAnt.y * 0.008,
      z: wrist.z + _vTmp3.z * 0.036 - _handAnt.z * 0.008,
    };
    setBone(handIdx, actualWrist, handTip, _handAnt, 0.94, 0.94, 0.62);
  };

  const armL = swapLR
    ? { shoulder: pose.shoulders.right, elbow: pose.elbows.right, wrist: pose.wrists.right }
    : { shoulder: pose.shoulders.left, elbow: pose.elbows.left, wrist: pose.wrists.left };
  const armR = swapLR
    ? { shoulder: pose.shoulders.left, elbow: pose.elbows.left, wrist: pose.wrists.left }
    : { shoulder: pose.shoulders.right, elbow: pose.elbows.right, wrist: pose.wrists.right };
  const handDirL = swapLR ? pose.handDir?.right : pose.handDir?.left;
  const handDirR = swapLR ? pose.handDir?.left : pose.handDir?.right;
  const palmOvL = swapLR ? pose.palmDirOverride?.right : pose.palmDirOverride?.left;
  const palmOvR = swapLR ? pose.palmDirOverride?.left : pose.palmDirOverride?.right;

  updateArm(
    BONE.UPPER_ARM_L,
    BONE.FOREARM_L,
    BONE.HAND_L,
    armL.shoulder,
    armL.elbow,
    armL.wrist,
    swapLR ? _dbAxisPoseR : _dbAxisPoseL,
    handDirL,
    palmOvL
  );
  updateArm(
    BONE.UPPER_ARM_R,
    BONE.FOREARM_R,
    BONE.HAND_R,
    armR.shoulder,
    armR.elbow,
    armR.wrist,
    swapLR ? _dbAxisPoseL : _dbAxisPoseR,
    handDirR,
    palmOvR
  );

  rig.skeleton.update();

  // 4) Update Synchronized Gym Apparatus Props
  const app = pose.apparatus;

  // Barbell (Straight Olympic Bar or Cambered W-Shaped EZ-Curl Bar)
  if (app.barbell) {
    rig.barGroup.visible = true;
    rig.barGroup.position.set(app.barbell.center.x, app.barbell.center.y, app.barbell.center.z);
    const hl = app.barbell.halfLength;
    const isEz = app.barbell.style === 'ez';
    rig.barShaft.visible = !isEz;
    rig.ezBarGroup.visible = isEz;
    let pz: number;
    if (isEz) {
      const sleeveStart = 0.36;
      const sleeveLen = Math.max(0.16, hl - sleeveStart);
      const sleeveMid = sleeveStart + sleeveLen * 0.5;
      rig.ezSleeveL.position.set(0, 0, -sleeveMid);
      rig.ezSleeveL.scale.set(0.023, sleeveLen, 0.023);
      rig.ezSleeveR.position.set(0, 0, sleeveMid);
      rig.ezSleeveR.scale.set(0.023, sleeveLen, 0.023);
      // Roll the W-camber continuously with the average forearm anterior plane (_vFwd)
      // so the angled ~25° grips stay locked inside both semi-supinated / semi-pronated palms
      _vTmp1.set(
        (pose.wrists.left.x - pose.elbows.left.x + (pose.wrists.right.x - pose.elbows.right.x)) * 0.5,
        (pose.wrists.left.y - pose.elbows.left.y + (pose.wrists.right.y - pose.elbows.right.y)) * 0.5,
        0
      );
      if (_vTmp1.lengthSq() > 1e-6) {
        _vTmp1.normalize();
        _vFwd.crossVectors(_torsoRight, _vTmp1);
        // Semi-pronated grips (skullcrusher, palmDir.x < 0) have thumbs inside/forward (+_vFwd);
        // semi-supinated grips (curls, palmDir.x > 0) have thumbs outside/upward (-_vFwd inner slope)
        const camberSign = pose.palmDir.x < 0 ? 1 : -1;
        rig.ezBarGroup.rotation.z = Math.atan2(_vFwd.y * camberSign, _vFwd.x * camberSign);
      } else {
        rig.ezBarGroup.rotation.z = 0;
      }
      pz = Math.max(sleeveStart + 0.055, hl - 0.1);
    } else {
      rig.barShaft.scale.set(0.015, hl * 2, 0.015);
      pz = Math.max(0.18, hl - 0.13);
    }
    rig.plateL.position.set(0, 0, -pz);
    rig.plateL.scale.set(app.barbell.plateRadius, app.barbell.plateThickness, app.barbell.plateRadius);
    rig.plateR.position.set(0, 0, pz);
    rig.plateR.scale.set(app.barbell.plateRadius, app.barbell.plateThickness, app.barbell.plateRadius);
    const rr = app.barbell.plateRadius * 0.72;
    rig.ringL.position.set(0, 0, -pz - app.barbell.plateThickness * 0.51);
    rig.ringL.scale.set(rr, 0.008, rr);
    rig.ringR.position.set(0, 0, pz + app.barbell.plateThickness * 0.51);
    rig.ringR.scale.set(rr, 0.008, rr);
  } else {
    rig.barGroup.visible = false;
  }

  // Dumbbells (forearm/palm-locked orientation prevents any forearm skewering across all ROMs)
  if (app.dumbbells) {
    const showL = Math.abs(app.dumbbells.left.x) < 20;
    const showR = Math.abs(app.dumbbells.right.x) < 20;
    rig.dbLeft.visible = showL;
    rig.dbRight.visible = showR;

    const alignZToAxis = (obj: THREE.Object3D, axis: THREE.Vector3) => {
      _vTmp1.copy(axis);
      if (_vTmp1.lengthSq() < 1e-6) _vTmp1.copy(_vZ);
      else _vTmp1.normalize();
      if (_vTmp1.z < -0.999) _vTmp1.negate();
      _quat.setFromUnitVectors(_vZ, _vTmp1);
      obj.quaternion.copy(_quat);
    };

    const isTwoHandCentered = (showL && !showR && Math.abs(app.dumbbells.left.z) < 0.06);
    if (showL) {
      rig.dbLeft.position.set(app.dumbbells.left.x, app.dumbbells.left.y, app.dumbbells.left.z);
      if (app.dumbbells.axis === 'y') {
        rig.dbLeft.rotation.set(Math.PI / 2, 0, 0);
      } else if (app.dumbbells.axis === 'forearm') {
        _dbForeMid.set(
          pose.wrists.left.x - pose.elbows.left.x + pose.wrists.right.x - pose.elbows.right.x,
          pose.wrists.left.y - pose.elbows.left.y + pose.wrists.right.y - pose.elbows.right.y,
          pose.wrists.left.z - pose.elbows.left.z + pose.wrists.right.z - pose.elbows.right.z
        );
        alignZToAxis(rig.dbLeft, _dbForeMid);
      } else if (isTwoHandCentered) {
        rig.dbLeft.rotation.set(0, app.dumbbells.axis === 'x' ? Math.PI / 2 : 0, 0);
      } else {
        alignZToAxis(rig.dbLeft, _dbAxisPoseL);
      }
    }
    if (showR) {
      rig.dbRight.position.set(app.dumbbells.right.x, app.dumbbells.right.y, app.dumbbells.right.z);
      alignZToAxis(rig.dbRight, _dbAxisPoseR);
    }
  } else {
    rig.dbLeft.visible = false;
    rig.dbRight.visible = false;
  }

  // Bench / Machine Seat (single source of truth shared with poseCollisionSolver)
  if (app.bench && app.machine?.kind !== 'hack_squat') {
    rig.benchGroup.visible = true;
    const b = app.bench;
    const seatBox = computeBenchSeatBox(b);
    rig.benchSeat.position.set(seatBox.center.x, seatBox.center.y, seatBox.center.z);
    rig.benchSeat.rotation.set(0, 0, seatBox.rotZ);
    rig.benchSeat.scale.set(seatBox.sx, seatBox.sy, seatBox.sz);

    const backBox = computeBenchBackBox(b);
    if (backBox) {
      rig.benchBack.visible = true;
      rig.benchBack.position.set(backBox.center.x, backBox.center.y, backBox.center.z);
      rig.benchBack.rotation.set(0, 0, backBox.rotZ);
      rig.benchBack.scale.set(backBox.sx, backBox.sy, backBox.sz);
    } else {
      rig.benchBack.visible = false;
    }

    const sLen = seatBox.sx;
    const dxLeg = sLen * 0.35;
    const tanSlope = Math.sin(seatBox.rotZ);
    const legHF = Math.max(0.12, b.seatPos.y + dxLeg * tanSlope - 0.05);
    const legHR = Math.max(0.12, b.seatPos.y - dxLeg * tanSlope - 0.05);
    rig.benchLegF.position.set(b.seatPos.x + dxLeg, legHF * 0.5, 0);
    rig.benchLegF.scale.set(0.06, legHF, 0.22);
    rig.benchLegR.position.set(b.seatPos.x - dxLeg, legHR * 0.5, 0);
    rig.benchLegR.scale.set(0.06, legHR, 0.22);
  } else {
    rig.benchGroup.visible = false;
  }

  // Pull-up bar
  if (app.pullupBar) {
    rig.pullupGroup.visible = true;
    rig.pullupGroup.position.set(app.pullupBar.x, app.pullupBar.y, 0);
    rig.pullupBarMesh.scale.set(0.018, app.pullupBar.width, 0.018);
  } else {
    rig.pullupGroup.visible = false;
  }

  // Dip bars
  if (app.dipBars) {
    rig.dipGroup.visible = true;
    rig.dipGroup.position.set(0, app.dipBars.y, 0);
  } else {
    rig.dipGroup.visible = false;
  }

  // Calf block
  if (app.calfBlock) {
    rig.calfBlockMesh.visible = true;
    rig.calfBlockMesh.position.set(app.calfBlock.x, app.calfBlock.y * 0.5, 0);
    rig.calfBlockMesh.scale.set(0.18, app.calfBlock.y, 0.56);
  } else {
    rig.calfBlockMesh.visible = false;
  }

  // Leg press sled (suppressed when full 3D machine owns the sled)
  if (app.legSled && app.machine?.kind !== 'leg_press_45' && app.machine?.kind !== 'hack_squat') {
    rig.sledMesh.visible = true;
    rig.sledMesh.position.set(app.legSled.footPos.x, app.legSled.footPos.y, 0);
    rig.sledMesh.rotation.set(0, 0, (app.legSled.angleDeg * Math.PI) / 180);
    rig.sledMesh.scale.set(0.06, 0.52, 0.62);
  } else {
    rig.sledMesh.visible = false;
  }

  // Cables (suppressed when cable_towers / lat_pulldown / seated_row owns cables)
  const machineOwnsCables =
    app.machine?.kind === 'cable_towers' ||
    app.machine?.kind === 'lat_pulldown' ||
    app.machine?.kind === 'seated_row';
  for (let i = 0; i < rig.cableLines.length; i++) {
    const line = rig.cableLines[i];
    const knob = rig.pulleyKnobs[i];
    if (!machineOwnsCables && app.cable && i < app.cable.anchors.length && i < app.cable.targets.length) {
      const a = app.cable.anchors[i];
      const b = app.cable.targets[i];
      line.visible = true;
      knob.visible = true;
      knob.position.set(a.x, a.y, a.z);

      _vA.set(a.x, a.y, a.z);
      _vB.set(b.x, b.y, b.z);
      const dist = Math.max(0.04, _vA.distanceTo(_vB));
      line.position.copy(_vA).lerp(_vB, 0.5);
      _vAxis.subVectors(_vB, _vA).divideScalar(dist);
      _quat.setFromUnitVectors(_vUp, _vAxis);
      line.quaternion.copy(_quat);
      line.scale.set(0.006, dist, 0.006);
    } else {
      line.visible = false;
      knob.visible = false;
    }
  }

  // Composite 3D gym machine (with synchronized animated weight-stack lift!)
  const stackLift01 = THREE.MathUtils.clamp(1 - pose.telemetry.stretchFactor, 0, 1);
  rig.machinesRig.update(app.machine, stackLift01);

  // 5) Display Mode & Dynamic Muscle Illumination (Primary 1.0x vs Auxiliary 0.5x)
  // Exclude lumbar erector spinae on chest-supported, seated, pull-up, shrug, and upper-back isolation movements
  // where the torso is braced or not loaded in spinal flexion (keep erectors active on unsupported hip hinges & standing rows).
  const isSpinalErectorExercise =
    exercise.id === 'ex_rematore_bilanciere' ||
    exercise.id === 'ex_tbar_row_bil' ||
    exercise.id === 'ex_stacco_rumeno_bil' ||
    exercise.id === 'ex_stacco_terra_conv' ||
    exercise.id === 'ex_stacco_sumo_bil' ||
    exercise.id === 'ex_rdl_manubri' ||
    exercise.id === 'ex_good_morning_bil' ||
    exercise.id === 'ex_back_extension_45' ||
    exercise.id === 'ex_cable_pull_through' ||
    exercise.movementPattern === 'Accosciata (Knee-Dominant)' ||
    exercise.movementPattern === "Cerniera d'Anca (Hip Hinge)";
  const isChestSupportedTorso =
    app.bench?.kind === 'chest_pad' ||
    (app.machine?.kind === 'tbar_row' && Boolean(app.machine.chestPad));

  const primaryAtlasSet = new Set(FERRO_MUSCLE_TO_ATLAS_GROUPS[exercise.primaryMuscle] ?? []);
  const auxAtlasSet = new Set<string>();
  for (const sec of exercise.secondaryMuscles) {
    for (const g of FERRO_MUSCLE_TO_ATLAS_GROUPS[sec] ?? []) {
      if (!primaryAtlasSet.has(g)) auxAtlasSet.add(g);
    }
  }
  if (!isSpinalErectorExercise || isChestSupportedTorso) {
    primaryAtlasSet.delete('erector');
    auxAtlasSet.delete('erector');
  }

  // Compute regional deltoid head mask (anterior / lateral / posterior) so rear-delt rows never glow on the front delt
  const activeDeltAnt =
    exercise.primaryMuscle === 'Deltoidi Anteriori' ||
    exercise.secondaryMuscles.includes('Deltoidi Anteriori');
  const activeDeltLat =
    exercise.primaryMuscle === 'Deltoidi Laterali' ||
    exercise.secondaryMuscles.includes('Deltoidi Laterali');
  const activeDeltPost =
    exercise.primaryMuscle === 'Deltoidi Posteriori' ||
    exercise.secondaryMuscles.includes('Deltoidi Posteriori');
  const hasAnyActiveDelt = activeDeltAnt || activeDeltLat || activeDeltPost;

  const tension = pose.telemetry.tensionFactor;
  const isXray = displayMode === 'xray';
  const isSkeletonOnly = displayMode === 'skeleton';
  rig.skeletonMesh.visible = true;

  const openRectusWindow =
    !isXray && (primaryAtlasSet.has('core') || highlightedAtlasGroup === 'core');
  const openRhomboidWindow =
    !isXray && (primaryAtlasSet.has('rhomboids') || highlightedAtlasGroup === 'rhomboids');

  for (const [groupId, mesh] of Object.entries(rig.muscleMeshesByGroup)) {
    const mat = rig.muscleMaterialsByGroup[groupId];
    if (!mat) continue;
    mesh.visible = !isSkeletonOnly;
    if (isSkeletonOnly) continue;

    if (groupId === 'tendons' || groupId === 'passive_anatomy') {
      const wantTrans = isXray;
      if (mat.transparent !== wantTrans) {
        mat.transparent = wantTrans;
        mat.depthWrite = !wantTrans;
        mat.needsUpdate = true;
      }
      mat.opacity = isXray ? 0.16 : 1.0;
      continue;
    }

    const uWinMode = mat.userData.uWindowMode as { value: number } | undefined;
    const uWinStr = mat.userData.uWindowStrength as { value: number } | undefined;
    const uDeltMask = mat.userData.uDeltMask as { value: THREE.Vector3 } | undefined;
    if (uWinMode && uWinStr) {
      if (groupId === 'obliques') {
        uWinMode.value = 4.0;
        uWinStr.value = openRectusWindow ? 1.0 : 0.0;
      } else if (groupId === 'trapezius') {
        uWinMode.value = 3.0;
        uWinStr.value = openRhomboidWindow ? 1.0 : 0.0;
      } else {
        uWinStr.value = 0.0;
      }
    }
    if (uDeltMask) {
      if (groupId === 'deltoids' && hasAnyActiveDelt && highlightedAtlasGroup !== 'deltoids') {
        uDeltMask.value.set(activeDeltAnt ? 1 : 0, activeDeltLat ? 1 : 0, activeDeltPost ? 1 : 0);
      } else {
        uDeltMask.value.set(1, 1, 1);
      }
    }

    const isPrimary = primaryAtlasSet.has(groupId);
    const isAux = auxAtlasSet.has(groupId);
    const isHighlighted = highlightedAtlasGroup === groupId;
    const isDimmed = Boolean(highlightedAtlasGroup && !isHighlighted);

    const wantTrans = isXray;
    if (mat.transparent !== wantTrans) {
      mat.transparent = wantTrans;
      mat.depthWrite = !wantTrans;
      mat.needsUpdate = true;
    }
    mat.opacity = isXray ? (isHighlighted ? 0.78 : isPrimary ? 0.55 : isAux ? 0.38 : 0.18) : 1.0;

    const uAct = mat.userData.uActivation as { value: number } | undefined;

    if (isDimmed) {
      mat.color.copy(DIMMED_MUSCLE_COLOR);
      mat.emissive.setRGB(0, 0, 0);
      mat.emissiveIntensity = 0;
      mat.roughness = 0.62;
      if (uAct) uAct.value = 0;
    } else if (isPrimary) {
      _colA.copy(PRIMARY_LOW_COLOR).lerp(PRIMARY_PEAK_COLOR, tension * 0.75);
      mat.color.copy(_colA);
      mat.emissive.copy(PRIMARY_EMISSIVE);
      mat.emissiveIntensity = (isHighlighted ? 0.34 : 0.12) + tension * 0.28;
      mat.roughness = 0.44 - tension * 0.16;
      if (uAct) uAct.value = 0.35 + tension * 0.65;
    } else if (isAux) {
      _colA.copy(AUX_LOW_COLOR).lerp(AUX_PEAK_COLOR, tension * 0.6);
      mat.color.copy(_colA);
      mat.emissive.copy(AUX_EMISSIVE);
      mat.emissiveIntensity = (isHighlighted ? 0.28 : 0.08) + tension * 0.18;
      mat.roughness = 0.46 - tension * 0.12;
      if (uAct) uAct.value = 0.2 + tension * 0.45;
    } else if (isHighlighted) {
      mat.color.set('#CBD5E1');
      mat.emissive.set('#64748B');
      mat.emissiveIntensity = 0.18;
      mat.roughness = 0.4;
      if (uAct) uAct.value = 0.25;
    } else {
      mat.color.copy(REST_MUSCLE_COLOR);
      mat.emissive.setRGB(0, 0, 0);
      mat.emissiveIntensity = 0;
      mat.roughness = 0.56;
      if (uAct) uAct.value = 0;
    }
  }
}
