// @ts-nocheck
/**
 * FERRO Standalone Biomechanical Animation Player (Zero Dependencies)
 * Usage in any website / React / static HTML:
 *   import { mountFerroAnimation } from './player.js';
 *   const player = await mountFerroAnimation('#container', './json/ex_panca_piana_bil.json');
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec(a, b, t) {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) };
}

function interpolateValue(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b)) {
    const out = [];
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      out.push(interpolateValue(a[i], b[i], t));
    }
    return out;
  }
  if (a && b && typeof a === 'object') {
    const out = {};
    for (const k of Object.keys(a)) {
      out[k] = k in b ? interpolateValue(a[k], b[k], t) : a[k];
    }
    return out;
  }
  return t < 0.5 ? a : b;
}

function sampleKeyframes(anim, phase) {
  const frames = anim.keyframes || [];
  if (!frames.length) return null;
  const p = ((phase % 1) + 1) % 1;
  const count = frames.length - 1;
  if (count <= 0) return frames[0];
  const f = p * count;
  const idx = Math.min(count - 1, Math.floor(f));
  const localT = f - idx;
  const a = frames[idx];
  const b = frames[idx + 1] || frames[0];
  return {
    p,
    orientation: a.orientation,
    pelvisCenter: lerpVec(a.pelvisCenter, b.pelvisCenter, localT),
    neckBase: lerpVec(a.neckBase, b.neckBase, localT),
    head: lerpVec(a.head, b.head, localT),
    shoulders: {
      left: lerpVec(a.shoulders.left, b.shoulders.left, localT),
      right: lerpVec(a.shoulders.right, b.shoulders.right, localT),
    },
    elbows: {
      left: lerpVec(a.elbows.left, b.elbows.left, localT),
      right: lerpVec(a.elbows.right, b.elbows.right, localT),
    },
    wrists: {
      left: lerpVec(a.wrists.left, b.wrists.left, localT),
      right: lerpVec(a.wrists.right, b.wrists.right, localT),
    },
    hips: {
      left: lerpVec(a.hips.left, b.hips.left, localT),
      right: lerpVec(a.hips.right, b.hips.right, localT),
    },
    knees: {
      left: lerpVec(a.knees.left, b.knees.left, localT),
      right: lerpVec(a.knees.right, b.knees.right, localT),
    },
    ankles: {
      left: lerpVec(a.ankles.left, b.ankles.left, localT),
      right: lerpVec(a.ankles.right, b.ankles.right, localT),
    },
    footHeels: {
      left: lerpVec(a.footHeels.left, b.footHeels.left, localT),
      right: lerpVec(a.footHeels.right, b.footHeels.right, localT),
    },
    footToes: {
      left: lerpVec(a.footToes.left, b.footToes.left, localT),
      right: lerpVec(a.footToes.right, b.footToes.right, localT),
    },
    palmDir: lerpVec(a.palmDir, b.palmDir, localT),
    apparatus: interpolateValue(a.apparatus, b.apparatus, localT),
    cameraTarget: lerpVec(a.cameraTarget, b.cameraTarget, localT),
    cameraDist: lerp(a.cameraDist || 2.4, b.cameraDist || 2.4, localT),
    telemetry: {
      phase: a.telemetry.phase,
      stretchFactor: lerp(a.telemetry.stretchFactor, b.telemetry.stretchFactor, localT),
      tensionFactor: lerp(a.telemetry.tensionFactor, b.telemetry.tensionFactor, localT),
      primaryJointKey: a.telemetry.primaryJointKey,
      primaryAngleDeg: Math.round(lerp(a.telemetry.primaryAngleDeg || 0, b.telemetry.primaryAngleDeg || 0, localT)),
    },
  };
}

function getMuscleHeatColor(anim, segmentMuscles, tension) {
  const isPrim = segmentMuscles.includes(anim.primaryMuscle);
  const secList = anim.secondaryMuscles || [];
  const isSec = segmentMuscles.some((m) => secList.includes(m));
  if (isPrim) {
    const r = Math.round(lerp(245, 239, tension));
    const g = Math.round(lerp(158, 68, tension));
    const b = Math.round(lerp(11, 68, tension));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  if (isSec) {
    const r = Math.round(lerp(56, 14, tension));
    const g = Math.round(lerp(189, 165, tension));
    const b = Math.round(lerp(248, 233, tension));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  return '#75706C';
}

function createProjector(width, height, camTarget, camDist, yawRad, pitchRad, zoomMul) {
  const dist = (camDist || 2.4) / Math.max(0.45, Math.min(2.2, zoomMul || 1));
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const eyeX = camTarget.x + dist * cosP * sinY;
  const eyeY = camTarget.y + dist * sinP;
  const eyeZ = camTarget.z + dist * cosP * cosY;

  const fx = camTarget.x - eyeX;
  const fy = camTarget.y - eyeY;
  const fz = camTarget.z - eyeZ;
  const fl = Math.hypot(fx, fy, fz) || 1;
  const fnx = fx / fl, fny = fy / fl, fnz = fz / fl;

  // right = normalize(cross(forward, [0, 1, 0]))
  let rx = fnz * -1;
  let ry = 0;
  let rz = fnx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;

  // camUp = cross(right, forward)
  const ux = ry * fnz - rz * fny;
  const uy = rz * fnx - rx * fnz;
  const uz = rx * fny - ry * fnx;

  const fovScale = (Math.min(width, height) * 1.48);
  const cx = width * 0.5;
  const cy = height * 0.52;

  return function project(pt) {
    const dx = pt.x - eyeX;
    const dy = pt.y - eyeY;
    const dz = pt.z - eyeZ;
    const vz = dx * fnx + dy * fny + dz * fnz;
    const vx = dx * rx + dy * ry + dz * rz;
    const vy = dx * ux + dy * uy + dz * uz;
    const safeZ = Math.max(0.18, vz);
    const px = cx + (vx / safeZ) * fovScale;
    const py = cy - (vy / safeZ) * fovScale;
    return { x: px, y: py, z: vz, s: fovScale / safeZ };
  };
}

function renderFerroFrame(ctx, width, height, anim, phase, camState) {
  const frame = sampleKeyframes(anim, phase);
  if (!frame) return null;

  ctx.clearRect(0, 0, width, height);

  // Studio Backdrop
  const bg = ctx.createRadialGradient(width * 0.5, height * 0.38, 12, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
  bg.addColorStop(0, '#131A26');
  bg.addColorStop(1, '#080B10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const isSupine = frame.orientation === 'supine' || frame.orientation === 'prone';
  const defaultYaw = isSupine ? -0.45 : 0.68;
  const defaultPitch = isSupine ? 0.42 : 0.22;
  const yaw = defaultYaw + (camState ? camState.yawOffset : 0);
  const pitch = Math.max(-0.25, Math.min(1.25, defaultPitch + (camState ? camState.pitchOffset : 0)));
  const project = createProjector(width, height, frame.cameraTarget, frame.cameraDist, yaw, pitch, camState ? camState.zoom : 1);

  // Floor perspective grid
  ctx.lineWidth = 1;
  for (let g = -2.0; g <= 2.01; g += 0.4) {
    const a1 = project({ x: g, y: 0, z: -2.0 });
    const a2 = project({ x: g, y: 0, z: 2.0 });
    ctx.strokeStyle = Math.abs(g) < 0.01 ? 'rgba(245, 158, 11, 0.22)' : 'rgba(148, 163, 184, 0.1)';
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(a2.x, a2.y);
    ctx.stroke();

    const b1 = project({ x: -2.0, y: 0, z: g });
    const b2 = project({ x: 2.0, y: 0, z: g });
    ctx.strokeStyle = Math.abs(g) < 0.01 ? 'rgba(245, 158, 11, 0.22)' : 'rgba(148, 163, 184, 0.1)';
    ctx.beginPath();
    ctx.moveTo(b1.x, b1.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.stroke();
  }

  // Soft contact shadow under pelvis
  const shP = project({ x: frame.pelvisCenter.x, y: 0.005, z: frame.pelvisCenter.z });
  const shR = Math.max(16, 0.48 * shP.s);
  const shGrad = ctx.createRadialGradient(shP.x, shP.y, 2, shP.x, shP.y, shR);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(shP.x, shP.y, shR, shR * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawItems = [];
  const pushCapsule = (a, b, radiusM, color, outline) => {
    const pa = project(a);
    const pb = project(b);
    const avgZ = (pa.z + pb.z) * 0.5;
    const avgS = (pa.s + pb.s) * 0.5;
    drawItems.push({
      z: avgZ,
      draw: () => {
        const w = Math.max(2, radiusM * 2 * avgS);
        ctx.lineCap = 'round';
        if (outline) {
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = w + 2.5;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      },
    });
  };

  const pushSphere = (center, radiusM, color, border) => {
    const p = project(center);
    drawItems.push({
      z: p.z,
      draw: () => {
        const r = Math.max(2.5, radiusM * p.s);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        if (border) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      },
    });
  };

  const tension = frame.telemetry ? frame.telemetry.tensionFactor : 0.5;
  const app = frame.apparatus || {};

  // Equipment Rendering (Barbell, Dumbbells, Bench, Pullup, Dip, Cables, Machines)
  if (app.barbell) {
    const c = app.barbell.center;
    const hl = app.barbell.halfLength || 0.9;
    const pz = Math.max(0.22, hl - 0.13);
    pushCapsule({ x: c.x, y: c.y, z: c.z - hl }, { x: c.x, y: c.y, z: c.z + hl }, 0.016, '#CBD5E1', true);
    const pr = app.barbell.plateRadius || 0.21;
    const pt = app.barbell.plateThickness || 0.045;
    pushCapsule({ x: c.x, y: c.y, z: c.z - pz - pt * 0.5 }, { x: c.x, y: c.y, z: c.z - pz + pt * 0.5 }, pr, '#1F2937', true);
    pushCapsule({ x: c.x, y: c.y, z: c.z + pz - pt * 0.5 }, { x: c.x, y: c.y, z: c.z + pz + pt * 0.5 }, pr, '#1F2937', true);
    pushCapsule({ x: c.x, y: c.y, z: c.z - pz - pt * 0.6 }, { x: c.x, y: c.y, z: c.z - pz - pt * 0.48 }, pr * 0.72, '#F59E0B', false);
    pushCapsule({ x: c.x, y: c.y, z: c.z + pz + pt * 0.48 }, { x: c.x, y: c.y, z: c.z + pz + pt * 0.6 }, pr * 0.72, '#F59E0B', false);
  }

  if (app.dumbbells) {
    const drawDb = (pos) => {
      if (!pos || Math.abs(pos.x) >= 20) return;
      const ax = app.dumbbells.axis === 'x' ? { x: 0.11, y: 0, z: 0 } : app.dumbbells.axis === 'y' ? { x: 0, y: 0.11, z: 0 } : { x: 0, y: 0, z: 0.11 };
      pushCapsule(
        { x: pos.x - ax.x, y: pos.y - ax.y, z: pos.z - ax.z },
        { x: pos.x + ax.x, y: pos.y + ax.y, z: pos.z + ax.z },
        0.014,
        '#CBD5E1',
        true
      );
      pushSphere({ x: pos.x - ax.x * 0.85, y: pos.y - ax.y * 0.85, z: pos.z - ax.z * 0.85 }, 0.068, '#1E293B', '#F59E0B');
      pushSphere({ x: pos.x + ax.x * 0.85, y: pos.y + ax.y * 0.85, z: pos.z + ax.z * 0.85 }, 0.068, '#1E293B', '#F59E0B');
    };
    drawDb(app.dumbbells.left);
    drawDb(app.dumbbells.right);
  }

  if (app.bench) {
    const sp = app.bench.seatPos || { x: 0, y: 0.44, z: 0 };
    const sl = app.bench.seatLength || 0.42;
    pushCapsule({ x: sp.x - sl * 0.42, y: sp.y, z: sp.z }, { x: sp.x + sl * 0.42, y: sp.y, z: sp.z }, 0.11, '#262E3D', true);
    pushCapsule({ x: sp.x - sl * 0.3, y: 0.02, z: sp.z }, { x: sp.x - sl * 0.3, y: sp.y - 0.02, z: sp.z }, 0.028, '#334155', false);
    pushCapsule({ x: sp.x + sl * 0.3, y: 0.02, z: sp.z }, { x: sp.x + sl * 0.3, y: sp.y - 0.02, z: sp.z }, 0.028, '#334155', false);
    const rad = ((app.bench.backAngleDeg || 0) * Math.PI) / 180;
    const bl = app.bench.backLength || 0.78;
    const bStart = { x: sp.x - sl * 0.4, y: sp.y, z: sp.z };
    const bEnd = { x: bStart.x - Math.cos(rad) * bl, y: bStart.y + Math.sin(rad) * bl, z: bStart.z };
    pushCapsule(bStart, bEnd, 0.11, '#262E3D', true);
  }

  if (app.pullupBar) {
    const pb = app.pullupBar;
    const hw = (pb.width || 1.2) * 0.5;
    pushCapsule({ x: pb.x, y: pb.y, z: -hw }, { x: pb.x, y: pb.y, z: hw }, 0.018, '#CBD5E1', true);
    pushCapsule({ x: pb.x, y: 0, z: -hw }, { x: pb.x, y: pb.y, z: -hw }, 0.025, '#334155', false);
    pushCapsule({ x: pb.x, y: 0, z: hw }, { x: pb.x, y: pb.y, z: hw }, 0.025, '#334155', false);
  }

  if (app.dipBars) {
    const dy = app.dipBars.y;
    for (const side of [-0.28, 0.28]) {
      pushCapsule({ x: -0.45, y: dy, z: side }, { x: 0.45, y: dy, z: side }, 0.02, '#CBD5E1', true);
      pushCapsule({ x: -0.32, y: 0, z: side }, { x: -0.32, y: dy, z: side }, 0.024, '#334155', false);
    }
  }

  if (app.calfBlock) {
    pushCapsule(
      { x: app.calfBlock.x, y: app.calfBlock.y * 0.5, z: -0.25 },
      { x: app.calfBlock.x, y: app.calfBlock.y * 0.5, z: 0.25 },
      0.06,
      '#334155',
      true
    );
  }

  if (app.cable && app.cable.anchors && app.cable.targets) {
    for (let i = 0; i < Math.min(app.cable.anchors.length, app.cable.targets.length); i++) {
      const a = app.cable.anchors[i];
      const b = app.cable.targets[i];
      pushSphere(a, 0.045, '#F59E0B', '#090C12');
      pushCapsule(a, b, 0.006, '#94A3B8', false);
    }
  }

  if (app.machine) {
    const m = app.machine;
    if (m.kind === 'cable_towers' && m.towers) {
      m.towers.forEach((tw) => {
        pushCapsule({ x: tw.x, y: 0, z: tw.z }, { x: tw.x, y: 2.08, z: tw.z }, 0.032, '#334155', false);
        const pul = { x: tw.x, y: tw.pulleyY, z: tw.z };
        pushSphere(pul, 0.045, '#F59E0B', '#090C12');
        if (tw.target) pushCapsule(pul, tw.target, 0.006, '#94A3B8', false);
        if (tw.attachment) {
          pushCapsule(tw.attachment.left, tw.attachment.right, 0.015, '#CBD5E1', true);
          if (tw.attachment.apex) pushCapsule(pul, tw.attachment.apex, 0.006, '#94A3B8', false);
        }
      });
    } else if (m.kind === 'lat_pulldown') {
      pushCapsule({ x: m.towerX, y: 0, z: 0 }, { x: m.towerX, y: 2.15, z: 0 }, 0.04, '#334155', false);
      pushCapsule(m.barLeft, m.barRight, 0.016, '#CBD5E1', true);
      const midBar = lerpVec(m.barLeft, m.barRight, 0.5);
      pushCapsule(m.pulleyPos, midBar, 0.007, '#94A3B8', false);
      pushCapsule({ x: m.seatPos.x, y: 0, z: 0 }, { x: m.seatPos.x, y: m.seatPos.y, z: 0 }, 0.09, '#262E3D', true);
    } else if (m.kind === 'seated_row') {
      pushCapsule({ x: m.towerX, y: 0, z: 0 }, { x: m.towerX, y: 1.45, z: 0 }, 0.04, '#334155', false);
      pushCapsule(m.leftHand, m.rightHand, 0.016, '#CBD5E1', true);
      pushCapsule(m.pulleyPos, lerpVec(m.leftHand, m.rightHand, 0.5), 0.007, '#94A3B8', false);
      pushCapsule({ x: m.seatPos.x - 0.14, y: m.seatPos.y, z: 0 }, { x: m.seatPos.x + 0.14, y: m.seatPos.y, z: 0 }, 0.1, '#262E3D', true);
    } else if (m.kind === 'bench_rack' || m.kind === 'squat_rack') {
      const hw = (m.rackWidth || 1.1) * 0.5;
      const topY = m.kind === 'squat_rack' ? 1.95 : 1.42;
      pushCapsule({ x: m.rackX, y: 0, z: -hw }, { x: m.rackX, y: topY, z: -hw }, 0.028, '#334155', false);
      pushCapsule({ x: m.rackX, y: 0, z: hw }, { x: m.rackX, y: topY, z: hw }, 0.028, '#334155', false);
    } else if (m.kind === 'smith_machine') {
      const hw = (m.rackWidth || 1.2) * 0.5;
      pushCapsule({ x: m.barX, y: 0, z: -hw }, { x: m.barX, y: 2.1, z: -hw }, 0.028, '#CBD5E1', false);
      pushCapsule({ x: m.barX, y: 0, z: hw }, { x: m.barX, y: 2.1, z: hw }, 0.028, '#CBD5E1', false);
      pushCapsule({ x: m.barX, y: m.barY, z: -hw - 0.18 }, { x: m.barX, y: m.barY, z: hw + 0.18 }, 0.017, '#CBD5E1', true);
    }
  }

  // Human Body & Highlighted Muscular Segments
  const midSpine = lerpVec(frame.pelvisCenter, frame.neckBase, 0.52);
  const torsoCol = getMuscleHeatColor(anim, ['Petto', 'Dorsali', 'Centro Schiena & Trapezio'], tension);
  const coreCol = getMuscleHeatColor(anim, ['Addome & Core'], tension);
  const deltCol = getMuscleHeatColor(anim, ['Deltoidi Anteriori', 'Deltoidi Laterali', 'Deltoidi Posteriori'], tension);
  const armCol = getMuscleHeatColor(anim, ['Bicipiti', 'Tricipiti'], tension);
  const gluteCol = getMuscleHeatColor(anim, ['Glutei'], tension);
  const thighCol = getMuscleHeatColor(anim, ['Quadricipiti', 'Femorali'], tension);
  const calfCol = getMuscleHeatColor(anim, ['Polpacci'], tension);

  // Pelvis & Core
  pushCapsule(frame.hips.left, frame.hips.right, 0.075, gluteCol, true);
  pushCapsule(frame.pelvisCenter, midSpine, 0.105, coreCol, true);
  // Thorax & Shoulder Girdle
  pushCapsule(midSpine, frame.neckBase, 0.132, torsoCol, true);
  pushCapsule(frame.shoulders.left, frame.shoulders.right, 0.068, torsoCol, true);
  // Neck & Head
  pushCapsule(frame.neckBase, frame.head, 0.044, '#D6CFC7', true);
  pushSphere(frame.head, 0.095, '#E4DDD5', 'rgba(0,0,0,0.45)');

  // Left & Right Arms
  for (const side of ['left', 'right']) {
    const sh = frame.shoulders[side];
    const el = frame.elbows[side];
    const wr = frame.wrists[side];
    pushSphere(sh, 0.058, deltCol, 'rgba(0,0,0,0.35)');
    pushCapsule(sh, el, 0.046, armCol, true);
    pushSphere(el, 0.036, '#CBD5E1', 'rgba(0,0,0,0.35)');
    pushCapsule(el, wr, 0.036, '#8A8480', true);
    pushSphere(wr, 0.032, '#E4DDD5', 'rgba(0,0,0,0.35)');
  }

  // Left & Right Legs
  for (const side of ['left', 'right']) {
    const hp = frame.hips[side];
    const kn = frame.knees[side];
    const ak = frame.ankles[side];
    const hl = frame.footHeels[side];
    const to = frame.footToes[side];
    pushCapsule(hp, kn, 0.072, thighCol, true);
    pushSphere(kn, 0.048, '#CBD5E1', 'rgba(0,0,0,0.35)');
    pushCapsule(kn, ak, 0.048, calfCol, true);
    pushCapsule(hl, to, 0.034, '#334155', true);
  }

  // Sort back-to-front by view depth Z
  drawItems.sort((a, b) => b.z - a.z);
  for (let i = 0; i < drawItems.length; i++) {
    drawItems[i].draw();
  }

  return frame;
}


export class FerroAnimationPlayer {
  constructor(canvas, anim, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.anim = anim;
    this.playing = options.autoPlay !== false;
    this.speed = options.speed || 1;
    this.phase = 0;
    this.cam = { yawOffset: 0, pitchOffset: 0, zoom: 1 };
    this.onFrame = typeof options.onFrame === 'function' ? options.onFrame : null;
    this._raf = 0;
    this._last = performance.now();
    this._dragging = false;
    this._lastPtr = { x: 0, y: 0 };

    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', (e) => {
      this._dragging = true;
      this._lastPtr = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = 'grabbing';
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastPtr.x;
      const dy = e.clientY - this._lastPtr.y;
      this._lastPtr = { x: e.clientX, y: e.clientY };
      this.cam.yawOffset -= dx * 0.01;
      this.cam.pitchOffset += dy * 0.008;
      if (!this.playing) this.render();
    });
    const endDrag = () => {
      this._dragging = false;
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.cam.zoom = Math.max(0.55, Math.min(2.0, this.cam.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
        if (!this.playing) this.render();
      },
      { passive: false }
    );

    this.resize();
    this._tick();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width || this.canvas.width || 640));
    const h = Math.max(200, Math.round(rect.height || this.canvas.height || 420));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._cssW = w;
    this._cssH = h;
  }

  setPlaying(v) {
    this.playing = Boolean(v);
    this._last = performance.now();
  }

  setPhase(p) {
    this.phase = ((p % 1) + 1) % 1;
    this.render();
  }

  setSpeed(s) {
    this.speed = Math.max(0.25, Math.min(2.5, Number(s) || 1));
  }

  resetCamera() {
    this.cam = { yawOffset: 0, pitchOffset: 0, zoom: 1 };
    this.render();
  }

  render() {
    const frame = renderFerroFrame(this.ctx, this._cssW || 640, this._cssH || 420, this.anim, this.phase, this.cam);
    if (this.onFrame && frame) this.onFrame(frame, this.phase);
  }

  _tick = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    if (this.playing) {
      const dur = this.anim.durationSec || 3.2;
      this.phase = (this.phase + (dt * this.speed) / dur) % 1;
    }
    this.render();
    this._raf = requestAnimationFrame(this._tick);
  };

  destroy() {
    cancelAnimationFrame(this._raf);
  }
}

export async function mountFerroAnimation(target, source, options = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) throw new Error('Container not found for FERRO animation');
  const anim = typeof source === 'string' ? await (await fetch(source)).json() : source;
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  el.innerHTML = '';
  el.appendChild(canvas);
  const player = new FerroAnimationPlayer(canvas, anim, options);
  const ro = new ResizeObserver(() => player.resize());
  ro.observe(el);
  return {
    player,
    destroy: () => {
      ro.disconnect();
      player.destroy();
    },
  };
}
