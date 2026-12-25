import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import type { Exercise } from '../types/gym';
import {
  createAnatomyAtlasRig,
  loadAnatomyAtlasCache,
  updateAnatomyAtlasRig,
} from './anatomyAtlas3d';
import {
  buildFerroAnimationPackage,
  buildStandaloneAnimationHtml,
  slugifyAnimationId,
} from './animationPackage';
import { solveExercisePose3D } from './exercisePoseSolver';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function exportExerciseJsonBlob(exercise: Exercise): { blob: Blob; filename: string } {
  const pkg = buildFerroAnimationPackage(exercise);
  const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
  return { blob, filename: `${slugifyAnimationId(exercise.id || exercise.name)}.json` };
}

export function exportExerciseHtmlBlob(exercise: Exercise): { blob: Blob; filename: string } {
  const pkg = buildFerroAnimationPackage(exercise);
  const html = buildStandaloneAnimationHtml(pkg);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  return { blob, filename: `${slugifyAnimationId(exercise.id || exercise.name)}.html` };
}

function assignDeterministicNodeNames(root: THREE.Object3D): void {
  const used = new Set<string>();
  let seq = 0;
  root.traverse((obj) => {
    if (!obj.name || used.has(obj.name)) {
      const base = obj.name || `node_${seq}`;
      let candidate = base;
      while (used.has(candidate)) {
        seq += 1;
        candidate = `${base}_${seq}`;
      }
      obj.name = candidate;
    }
    used.add(obj.name);
  });
}

function hasSignificantDelta(values: number[], stride: number, eps = 1e-4): boolean {
  if (values.length <= stride) return false;
  for (let i = stride; i < values.length; i += stride) {
    for (let k = 0; k < stride; k++) {
      if (Math.abs(values[i + k] - values[k]) > eps) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Bakes a 3.2s animated 3D glTF Binary (.glb) containing the full anatomical
 * mannequin (SkinnedMesh + 16-bone Skeleton), visible exercise equipment,
 * primary/auxiliary muscle highlights, and keyframed bone + prop AnimationClip.
 */
export async function exportExerciseGlbBlob(
  exercise: Exercise,
  durationSec = 3.2,
  frameCount = 36
): Promise<{ blob: Blob; filename: string }> {
  const cache = await loadAnatomyAtlasCache();
  const rig = createAnatomyAtlasRig(cache);

  try {
    // Initialize visibility state at phase 0 before naming & collecting props
    const initPose = solveExercisePose3D(exercise, 0);
    updateAnatomyAtlasRig(rig, initPose, exercise, 'ecorche', null);
    assignDeterministicNodeNames(rig.root);

    // Collect bones and all visible prop objects that might move across the exercise ROM
    const propCandidates = new Set<THREE.Object3D>();
    const propRoots: THREE.Object3D[] = [
      rig.barGroup,
      rig.ezBarGroup,
      rig.dbLeft,
      rig.dbRight,
      rig.benchGroup,
      rig.sledMesh,
      ...rig.cableLines,
      ...rig.pulleyKnobs,
      rig.machinesRig.group,
    ];
    for (const pr of propRoots) {
      pr.traverse((child) => {
        if (child.visible) {
          propCandidates.add(child);
        }
      });
    }

    const times: number[] = [];
    const boneSamples = rig.bones.map(() => ({
      pos: [] as number[],
      quat: [] as number[],
      scale: [] as number[],
    }));
    const propSamples = new Map<
      THREE.Object3D,
      { pos: number[]; quat: number[]; scale: number[] }
    >();
    propCandidates.forEach((obj) => {
      propSamples.set(obj, { pos: [], quat: [], scale: [] });
    });

    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3();

    for (let i = 0; i <= frameCount; i++) {
      const p = i / frameCount;
      times.push((i / frameCount) * durationSec);
      const pose = solveExercisePose3D(exercise, p >= 1 ? 0 : p);
      updateAnatomyAtlasRig(rig, pose, exercise, 'ecorche', null);

      rig.bones.forEach((bone, bIdx) => {
        bone.matrix.decompose(tmpPos, tmpQuat, tmpScale);
        boneSamples[bIdx].pos.push(tmpPos.x, tmpPos.y, tmpPos.z);
        boneSamples[bIdx].quat.push(tmpQuat.x, tmpQuat.y, tmpQuat.z, tmpQuat.w);
        boneSamples[bIdx].scale.push(tmpScale.x, tmpScale.y, tmpScale.z);
      });

      propSamples.forEach((buf, obj) => {
        buf.pos.push(obj.position.x, obj.position.y, obj.position.z);
        buf.quat.push(obj.quaternion.x, obj.quaternion.y, obj.quaternion.z, obj.quaternion.w);
        buf.scale.push(obj.scale.x, obj.scale.y, obj.scale.z);
      });
    }

    // Apply frame 0 onto bone TRS and enable matrixAutoUpdate for GLTFExporter consistency
    updateAnatomyAtlasRig(rig, initPose, exercise, 'ecorche', null);
    rig.bones.forEach((bone) => {
      bone.matrix.decompose(bone.position, bone.quaternion, bone.scale);
      bone.matrixAutoUpdate = true;
      bone.updateMatrix();
    });
    rig.root.updateMatrixWorld(true);

    const tracks: THREE.KeyframeTrack[] = [];

    rig.bones.forEach((bone, bIdx) => {
      const s = boneSamples[bIdx];
      tracks.push(new THREE.VectorKeyframeTrack(`${bone.name}.position`, times, s.pos));
      tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, times, s.quat));
      if (hasSignificantDelta(s.scale, 3, 1e-3)) {
        tracks.push(new THREE.VectorKeyframeTrack(`${bone.name}.scale`, times, s.scale));
      }
    });

    propSamples.forEach((s, obj) => {
      if (hasSignificantDelta(s.pos, 3, 1e-4)) {
        tracks.push(new THREE.VectorKeyframeTrack(`${obj.name}.position`, times, s.pos));
      }
      if (hasSignificantDelta(s.quat, 4, 1e-4)) {
        tracks.push(new THREE.QuaternionKeyframeTrack(`${obj.name}.quaternion`, times, s.quat));
      }
      if (hasSignificantDelta(s.scale, 3, 1e-4)) {
        tracks.push(new THREE.VectorKeyframeTrack(`${obj.name}.scale`, times, s.scale));
      }
    });

    const clipName = slugifyAnimationId(exercise.id || exercise.name);
    const clip = new THREE.AnimationClip(clipName, durationSec, tracks);

    const exporter = new GLTFExporter();
    const glbBuffer = (await exporter.parseAsync(rig.root, {
      binary: true,
      trs: true,
      onlyVisible: true,
      animations: [clip],
    })) as ArrayBuffer;

    const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
    return { blob, filename: `${clipName}.glb` };
  } finally {
    rig.dispose();
  }
}

export function getSupportedWebMMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of candidates) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return null;
}
