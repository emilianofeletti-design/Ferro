import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Box,
  ChevronDown,
  Download,
  FileCode2,
  FileJson,
  Film,
  Loader2,
} from 'lucide-react';
import {
  createAnatomyAtlasRig,
  isAnatomyAtlasReady,
  loadAnatomyAtlasCache,
  updateAnatomyAtlasRig,
  type AnatomyAtlasRig,
} from '../biomechanics/anatomyAtlas3d';
import { slugifyAnimationId } from '../biomechanics/animationPackage';
import {
  exportExerciseGlbBlob,
  exportExerciseHtmlBlob,
  exportExerciseJsonBlob,
  getSupportedWebMMimeType,
  triggerBlobDownload,
} from '../biomechanics/animationWebglExporter';
import { solveExercisePose3D, type ExercisePose3D } from '../biomechanics/exercisePoseSolver';
import { useI18n } from '../i18n/I18nContext';
import type { Exercise } from '../types/gym';

interface Exercise3DViewerProps {
  exercise: Exercise;
  compact?: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createDarkMetricFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0D121A';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    const step = size / 4;
    for (let i = 0; i <= 4; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getHeroCameraTarget(pose: ExercisePose3D): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const t = new THREE.Vector3(pose.cameraTarget.x, pose.cameraTarget.y, pose.cameraTarget.z);
  const d = pose.cameraDist;
  const isSupine = pose.orientation === 'supine' || pose.orientation === 'prone';
  return {
    pos: new THREE.Vector3(
      t.x + d * (isSupine ? -0.42 : 0.62),
      t.y + (isSupine ? 0.72 : 0.32),
      d * (isSupine ? 0.84 : 0.74)
    ),
    target: t,
  };
}

export const Exercise3DViewer: React.FC<Exercise3DViewerProps> = ({
  exercise,
  compact = false,
}) => {
  const { t } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  const [loading, setLoading] = useState(() => !isAnatomyAtlasReady());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState<'glb' | 'webm' | null>(null);

  const tRef = useRef(t);
  const exerciseRef = useRef(exercise);
  const phaseRef = useRef(0);
  const camTransitionRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
    active: false,
  });

  tRef.current = t;
  exerciseRef.current = exercise;

  useEffect(() => {
    phaseRef.current = 0;
    const initialPose = solveExercisePose3D(exercise, 0);
    const cam = getHeroCameraTarget(initialPose);
    camTransitionRef.current = { pos: cam.pos, target: cam.target, active: true };
  }, [exercise.id]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    const isSoftwareGl = detectSoftwareGl();

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(220, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090C12');
    scene.fog = new THREE.Fog('#090C12', 5.2, 12.5);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    const initPose = solveExercisePose3D(exerciseRef.current, 0);
    const initCam = getHeroCameraTarget(initPose);
    camera.position.copy(initCam.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    canvasElRef.current = renderer.domElement;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) setContextLost(true);
    };
    const onContextRestored = () => {
      if (!disposed) setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight('#CBD5E1', '#1E293B', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E6', 1.65);
    keyLight.position.set(2.8, 4.2, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -1.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60A5FA', 0.72);
    rimLight.position.set(-2.6, 2.4, -2.8);
    scene.add(rimLight);

    const floorTex = createDarkMetricFloorTexture(
      isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy())
    );
    const floorGeo = new THREE.PlaneGeometry(14, 14);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.7, 1.7);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.004;
    scene.add(contactShadow);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initCam.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.25;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    const onControlStart = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    let rig: AnatomyAtlasRig | null = null;

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(200, Math.round(entry.contentRect.width));
      const h = Math.max(200, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let loopStarted = false;
    const startLoop = () => {
      if (disposed || loopStarted) return;
      loopStarted = true;
      lastTime = performance.now();
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 16);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isAnatomyAtlasReady()) setLoading(true);
    setLoadError(null);
    loadAnatomyAtlasCache()
      .then(async (cache) => {
        if (disposed) return;
        rig = createAnatomyAtlasRig(cache);
        scene.add(rig.root);
        const firstPose = solveExercisePose3D(exerciseRef.current, phaseRef.current);
        updateAnatomyAtlasRig(rig, firstPose, exerciseRef.current, 'ecorche', null);
        if (!isSoftwareGl && typeof renderer.compileAsync === 'function') {
          await renderer.compileAsync(scene, camera);
        }
        if (disposed) return;
        setLoading(false);
        // Yield once before kicking off rAF so initial pipeline compilation never blocks a rAF frame
        frameId = window.setTimeout(startLoop, 0);
      })
      .catch((err) => {
        if (disposed) return;
        console.error('3D Atlas load error:', err);
        setLoadError(tRef.current('v3d_load_err'));
        setLoading(false);
      });

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastTime = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      phaseRef.current = (phaseRef.current + dt / 3.2) % 1;

      const pose = solveExercisePose3D(exerciseRef.current, phaseRef.current);
      if (rig) {
        updateAnatomyAtlasRig(rig, pose, exerciseRef.current, 'ecorche', null);
        contactShadow.position.x = pose.pelvisCenter.x;
        contactShadow.position.z = pose.pelvisCenter.z;
      }

      if (camTransitionRef.current.active) {
        const lambda = 7.5;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          camTransitionRef.current.pos.x,
          lambda,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          camTransitionRef.current.pos.y,
          lambda,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          camTransitionRef.current.pos.z,
          lambda,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          camTransitionRef.current.target.x,
          lambda,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          camTransitionRef.current.target.y,
          lambda,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          camTransitionRef.current.target.z,
          lambda,
          dt
        );
        if (
          camera.position.distanceTo(camTransitionRef.current.pos) < 0.015 &&
          controls.target.distanceTo(camTransitionRef.current.target) < 0.015
        ) {
          camTransitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (rig) {
        scene.remove(rig.root);
        rig.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (canvasElRef.current === renderer.domElement) {
        canvasElRef.current = null;
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleExportGlb = async () => {
    if (exportBusy) return;
    setExportBusy('glb');
    try {
      const { blob, filename } = await exportExerciseGlbBlob(exercise);
      triggerBlobDownload(blob, filename);
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportHtml = () => {
    const { blob, filename } = exportExerciseHtmlBlob(exercise);
    triggerBlobDownload(blob, filename);
  };

  const handleExportJson = () => {
    const { blob, filename } = exportExerciseJsonBlob(exercise);
    triggerBlobDownload(blob, filename);
  };

  const webmMime = getSupportedWebMMimeType();
  const canRecordWebm =
    Boolean(webmMime) &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';

  const handleExportWebm = () => {
    const canvas = canvasElRef.current;
    if (!canvas || !webmMime || !canRecordWebm || exportBusy) return;
    setExportBusy('webm');
    try {
      phaseRef.current = 0;
      const stream = canvas.captureStream(30);
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: webmMime,
        videoBitsPerSecond: 3_500_000,
      });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: webmMime });
        const slug = slugifyAnimationId(exerciseRef.current.id || exerciseRef.current.name);
        triggerBlobDownload(blob, `${slug}.webm`);
        stream.getTracks().forEach((tr) => tr.stop());
        setExportBusy(null);
      };
      recorder.onerror = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setExportBusy(null);
      };
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
      }, 3250);
    } catch {
      setExportBusy(null);
    }
  };

  return (
    <div className="bg-[#090C12] border border-white/[0.1] rounded-xl overflow-hidden select-none">
      <div
        className={`relative w-full ${
          compact ? 'h-[280px] sm:h-[320px]' : 'h-[320px] sm:h-[380px]'
        }`}
      >
        <div
          ref={mountRef}
          className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        />

        {loading && (
          <div className="absolute inset-0 bg-[#090C12]/90 flex flex-col items-center justify-center gap-2.5 z-20">
            <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
            <div className="text-xs font-medium text-slate-300">{t('v3d_loading')}</div>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 bg-[#090C12]/95 flex flex-col items-center justify-center gap-2 p-4 text-center z-20">
            <div className="text-sm text-rose-400 font-medium">{loadError}</div>
          </div>
        )}

        {contextLost && !loadError && (
          <div className="absolute inset-0 bg-[#090C12]/92 flex flex-col items-center justify-center gap-2 p-4 text-center z-20">
            <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
            <div className="text-xs text-slate-300 font-medium">{t('v3d_context_lost')}</div>
          </div>
        )}
      </div>

      {/* Compact non-occluding Export Dock */}
      <div className="border-t border-white/[0.08] bg-[#0D1119] px-3 py-2 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={loading || Boolean(loadError)}
            onClick={() => setExportOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-200 hover:text-amber-400 disabled:opacity-45 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {exportBusy === 'webm'
                ? t('v3d_export_recording')
                : exportBusy === 'glb'
                  ? t('v3d_export_busy')
                  : t('v3d_export_btn')}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                exportOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          <span className="font-mono-tabular text-[10px] text-zinc-400">
            3.2s · {exercise.id}
          </span>
        </div>

        {exportOpen && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
            <button
              type="button"
              disabled={loading || Boolean(exportBusy)}
              onClick={handleExportGlb}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161D2B] hover:bg-[#1E2738] border border-white/[0.08] text-[11px] font-medium text-zinc-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap truncate"
            >
              {exportBusy === 'glb' ? (
                <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
              ) : (
                <Box className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
              <span className="truncate">{t('v3d_export_glb')}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportBusy)}
              onClick={handleExportHtml}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161D2B] hover:bg-[#1E2738] border border-white/[0.08] text-[11px] font-medium text-zinc-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap truncate"
            >
              <FileCode2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{t('v3d_export_html')}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportBusy)}
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161D2B] hover:bg-[#1E2738] border border-white/[0.08] text-[11px] font-medium text-zinc-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap truncate"
            >
              <FileJson className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">{t('v3d_export_json')}</span>
            </button>

            {canRecordWebm && (
              <button
                type="button"
                disabled={loading || Boolean(exportBusy)}
                onClick={handleExportWebm}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161D2B] hover:bg-[#1E2738] border border-white/[0.08] text-[11px] font-medium text-zinc-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap truncate"
              >
                {exportBusy === 'webm' ? (
                  <Loader2 className="w-3.5 h-3.5 text-rose-400 animate-spin shrink-0" />
                ) : (
                  <Film className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                )}
                <span className="truncate">{t('v3d_export_webm')}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
