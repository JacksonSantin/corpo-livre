// Renderizador 3D do manequim articulado.
//
// Um único WebGLRenderer (contexto compartilhado) desenha cada pose em um canvas
// interno e copia o quadro para o canvas 2D de cada instância de <Humanoid/>.
// Assim dezenas de bonecos na Biblioteca não estouram o limite de contextos WebGL.
import * as THREE from 'three';
import { ANIMATIONS, type AnimationId, type Pose3D } from '../data/animations';
import { resolvePose, resolvedPoseAt, animationDuration } from '../data/animation-kit';
import { BODY, solvePose, type Skeleton } from './mannequin';
import type { V3 } from '../data/animation-kit';

const VIEW_W = 480;
const VIEW_H = 400; // proporção 1,2 (mesma do antigo SVG 240×200)

interface CamSpec {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

interface Bounds {
  min: [number, number, number];
  max: [number, number, number];
}

const boundsCache = new Map<string, Bounds>();
const camCache = new Map<string, CamSpec>();

function expand(b: Bounds, p: V3, pad = 0) {
  b.min[0] = Math.min(b.min[0], p[0] - pad);
  b.min[1] = Math.min(b.min[1], p[1] - pad);
  b.min[2] = Math.min(b.min[2], p[2] - pad);
  b.max[0] = Math.max(b.max[0], p[0] + pad);
  b.max[1] = Math.max(b.max[1], p[1] + pad);
  b.max[2] = Math.max(b.max[2], p[2] + pad);
}

function collectSkeleton(b: Bounds, sk: Skeleton) {
  const pts: V3[] = [
    sk.hip, sk.chest, sk.head, sk.shoulderL, sk.shoulderR, sk.elbowL, sk.elbowR,
    sk.handL, sk.handR, sk.kneeL, sk.kneeR, sk.ankleL, sk.ankleR, sk.toeL, sk.toeR,
  ];
  for (const p of pts) expand(b, p, 0.1);
}

export function animationBounds(id: AnimationId): Bounds {
  const cached = boundsCache.get(id);
  if (cached) return cached;
  const def = ANIMATIONS[id];
  const b: Bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const dur = animationDuration(def);
  const samples = 30;
  for (let i = 0; i < samples; i += 1) {
    const pose = resolvedPoseAt(def, (i / samples) * dur);
    collectSkeleton(b, solvePose(pose));
  }
  for (const p of def.poses) collectSkeleton(b, solvePose(resolvePose(def, p as Pose3D)));
  // chão
  b.min[1] = Math.min(b.min[1], 0);
  if (def.wallX !== undefined) {
    expand(b, [def.wallX - 0.08, 0, 0]);
    expand(b, [def.wallX + 0.08, 2.1, 0.7]);
    expand(b, [def.wallX - 0.08, 2.1, -0.7]);
  }
  for (const box of def.boxes ?? []) {
    const hz = box.halfZ ?? 0.3;
    expand(b, [box.x1, box.bottom ?? 0, -hz]);
    expand(b, [box.x2, box.top, hz]);
  }
  // não deixa a caixa degenerar (ex.: pose "de pé" estreita)
  for (let i = 0; i < 3; i += 1) {
    if (b.max[i] - b.min[i] < 0.3) {
      const mid = (b.max[i] + b.min[i]) / 2;
      b.min[i] = mid - 0.15;
      b.max[i] = mid + 0.15;
    }
  }
  boundsCache.set(id, b);
  return b;
}

function cameraFor(id: AnimationId): CamSpec {
  const cached = camCache.get(id);
  if (cached) return cached;
  const def = ANIMATIONS[id];
  const b = animationBounds(id);
  const target = new THREE.Vector3(
    (b.min[0] + b.max[0]) / 2,
    (b.min[1] + b.max[1]) / 2,
    (b.min[2] + b.max[2]) / 2,
  );
  const yaw = THREE.MathUtils.degToRad(def.camYaw ?? 0);
  const pitch = THREE.MathUtils.degToRad(def.camPitch ?? 7);
  const dir = new THREE.Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  ).normalize();
  const fov = 26;
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const tanH = tanV * (VIEW_W / VIEW_H);
  // Base da câmera olhando para -dir.
  const forward = dir.clone().multiplyScalar(-1);
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  let dist = 0.8;
  const o = new THREE.Vector3();
  for (let i = 0; i < 8; i += 1) {
    o.set(i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]).sub(target);
    const toward = o.dot(dir);
    const h = Math.abs(o.dot(right)) / tanH;
    const v = Math.abs(o.dot(up)) / tanV;
    dist = Math.max(dist, toward + Math.max(h, v));
  }
  dist *= 1.1 / (def.zoom ?? 1);
  const spec = { position: target.clone().add(dir.multiplyScalar(dist)), target };
  camCache.set(id, spec);
  return spec;
}

// ───────────────────────── cena compartilhada ─────────────────────────
interface Farm {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  mannequin: THREE.Group;
  parts: Record<string, THREE.Mesh>;
  props: THREE.Group;
  glow: THREE.Mesh;
  width: number;
  height: number;
  broken: boolean;
}

let farm: Farm | null = null;
let unavailable = false;

const matBody = new THREE.MeshStandardMaterial({ color: 0xc8f53c, roughness: 0.52, metalness: 0.04 });
const matLimb = new THREE.MeshStandardMaterial({ color: 0xb2df30, roughness: 0.58, metalness: 0.03 });
const matJoint = new THREE.MeshStandardMaterial({ color: 0xedff9a, roughness: 0.45, metalness: 0.05 });
const matDark = new THREE.MeshStandardMaterial({ color: 0x141a0e, roughness: 0.6, metalness: 0.1 });
const matProp = new THREE.MeshStandardMaterial({ color: 0x1f2a17, roughness: 0.92, metalness: 0.02 });
const matShadow = new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.34 });

function makeGlowTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(200, 245, 60, 0.30)');
  g.addColorStop(0.55, 'rgba(200, 245, 60, 0.12)');
  g.addColorStop(1, 'rgba(200, 245, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const UP = new THREE.Vector3(0, 1, 0);

function makeScene(): Farm | null {
  if (unavailable) return null;
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, VIEW_W / VIEW_H, 0.05, 40);

    const hemi = new THREE.HemisphereLight(0xf4ffd6, 0x1a2412, 1.25);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(-2.2, 4.2, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.camera.left = -2.2;
    key.shadow.camera.right = 2.2;
    key.shadow.camera.top = 2.6;
    key.shadow.camera.bottom = -1.6;
    key.shadow.bias = -0.0008;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9bd1ff, 1.1);
    rim.position.set(2.6, 1.8, -2.4);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xfff3d0, 0.55);
    fill.position.set(1.5, 1.2, 3.0);
    scene.add(fill);

    const partGeoCache = new Map<string, THREE.BufferGeometry>();
    const geo = (key: string, make: () => THREE.BufferGeometry) => {
      let g = partGeoCache.get(key);
      if (!g) {
        g = make();
        partGeoCache.set(key, g);
      }
      return g;
    };
    const capsuleGeo = geo('capsule', () => new THREE.CapsuleGeometry(1, 1, 5, 14));
    const sphereGeo = geo('sphere', () => new THREE.SphereGeometry(1, 22, 16));

    const mannequin = new THREE.Group();
    const parts: Record<string, THREE.Mesh> = {};
    const addSphere = (name: string, mat: THREE.Material, shadow = true) => {
      const m = new THREE.Mesh(sphereGeo, mat);
      m.castShadow = shadow;
      m.receiveShadow = true;
      mannequin.add(m);
      parts[name] = m;
    };
    const addCapsule = (name: string, mat: THREE.Material, shadow = true) => {
      const m = new THREE.Mesh(capsuleGeo, mat);
      m.castShadow = shadow;
      m.receiveShadow = true;
      mannequin.add(m);
      parts[name] = m;
    };
    addCapsule('torso', matBody);
    addSphere('pelvis', matBody);
    addCapsule('shoulders', matBody);
    addCapsule('neck', matLimb);
    addSphere('head', matBody);
    addSphere('visor', matDark, false);
    for (const s of ['L', 'R']) {
      addSphere(`shoulder${s}`, matJoint);
      addCapsule(`upper${s}`, matLimb);
      addSphere(`elbow${s}`, matJoint);
      addCapsule(`fore${s}`, matLimb);
      addSphere(`hand${s}`, matBody);
      addSphere(`hipJoint${s}`, matJoint);
      addCapsule(`thigh${s}`, matBody);
      addSphere(`knee${s}`, matJoint);
      addCapsule(`shin${s}`, matLimb);
      addSphere(`ankle${s}`, matJoint);
      addCapsule(`foot${s}`, matBody);
    }
    scene.add(mannequin);

    const props = new THREE.Group();
    scene.add(props);
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), matShadow);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
    const glowTex = makeGlowTexture();
    const matGlow = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: glowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matGlow);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.002;
    glow.renderOrder = -1;
    scene.add(glow);

    farm = {
      renderer, scene, camera, mannequin, parts, props, glow,
      width: VIEW_W, height: VIEW_H, broken: false,
    };
    return farm;
  } catch {
    unavailable = true;
    return null;
  }
}

function placeCapsule(mesh: THREE.Mesh, a: V3, b: V3, radius: number) {
  const ax = a[0], ay = a[1], az = a[2];
  const dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az;
  const dist = Math.hypot(dx, dy, dz);
  mesh.position.set((ax + b[0]) / 2, (ay + b[1]) / 2, (az + b[2]) / 2);
  if (dist > 1e-5) {
    const dir = new THREE.Vector3(dx / dist, dy / dist, dz / dist);
    mesh.quaternion.setFromUnitVectors(UP, dir);
  } else {
    mesh.quaternion.identity();
  }
  // Geometria base: raio 1, altura total 3 (segmento 1 + duas calotas de raio 1).
  mesh.scale.set(radius, (dist + 2 * radius) / 3, radius);
}

function placeSphere(mesh: THREE.Mesh, c: V3, radius: number, sx = 1, sy = 1, sz = 1) {
  mesh.position.set(c[0], c[1], c[2]);
  mesh.scale.set(radius * sx, radius * sy, radius * sz);
}

const tmpM = new THREE.Matrix4();
const tmpX = new THREE.Vector3();
const tmpY = new THREE.Vector3();
const tmpZ = new THREE.Vector3();

function poseMannequin(parts: Record<string, THREE.Mesh>, sk: Skeleton) {
  const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
  const head = v(sk.head);
  const up = v(sk.up), fwd = v(sk.fwd), lat = v(sk.lat);

  placeCapsule(parts.torso, sk.hip, sk.chest, 0.112);
  placeSphere(parts.pelvis, sk.hip, 0.128, 1.05, 0.95, 1.12);
  placeCapsule(parts.shoulders, sk.shoulderL, sk.shoulderR, 0.068);
  placeCapsule(parts.neck, sk.chest, sk.neck, 0.05);
  placeSphere(parts.head, sk.head, BODY.headRadius, 0.94, 1.08, 0.98);

  // Base ortonormal do tronco/cabeça para orientar o visor e os pés.
  tmpX.set(lat.x, lat.y, lat.z);
  tmpY.set(up.x, up.y, up.z);
  tmpZ.set(fwd.x, fwd.y, fwd.z);
  tmpM.makeBasis(tmpX, tmpY, tmpZ);

  // Visor: barra escura na frente do rosto (indica para onde o boneco olha).
  const visor = parts.visor;
  visor.position.copy(head).addScaledVector(fwd, 0.088).addScaledVector(up, 0.012);
  visor.quaternion.setFromRotationMatrix(tmpM);
  visor.scale.set(0.082, 0.026, 0.042);

  for (const s of ['L', 'R'] as const) {
    const sh = s === 'L' ? sk.shoulderL : sk.shoulderR;
    const el = s === 'L' ? sk.elbowL : sk.elbowR;
    const wr = s === 'L' ? sk.wristL : sk.wristR;
    const hd = s === 'L' ? sk.handL : sk.handR;
    const hp = s === 'L' ? sk.hipL : sk.hipR;
    const kn = s === 'L' ? sk.kneeL : sk.kneeR;
    const an = s === 'L' ? sk.ankleL : sk.ankleR;
    const to = s === 'L' ? sk.toeL : sk.toeR;

    placeSphere(parts[`shoulder${s}`], sh, 0.066);
    placeCapsule(parts[`upper${s}`], sh, el, 0.05);
    placeSphere(parts[`elbow${s}`], el, 0.054);
    placeCapsule(parts[`fore${s}`], el, wr, 0.044);
    placeSphere(parts[`hand${s}`], hd, 0.05, 0.85, 1.0, 1.15);
    placeSphere(parts[`hipJoint${s}`], hp, 0.082);
    placeCapsule(parts[`thigh${s}`], hp, kn, 0.074);
    placeSphere(parts[`knee${s}`], kn, 0.068);
    placeCapsule(parts[`shin${s}`], kn, an, 0.055);
    placeSphere(parts[`ankle${s}`], an, 0.05);
    placeCapsule(parts[`foot${s}`], an, to, 0.042);
  }
}

function rebuildProps(f: Farm, id: AnimationId) {
  const def = ANIMATIONS[id];
  for (const child of [...f.props.children]) {
    f.props.remove(child);
    const mesh = child as THREE.Mesh;
    mesh.geometry?.dispose?.();
  }
  if (def.wallX !== undefined) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 1.3), matProp);
    wall.position.set(def.wallX, 1.1, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    f.props.add(wall);
    // faixa clara no topo para dar leitura de "parede"
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, 1.32),
      new THREE.MeshStandardMaterial({ color: 0x4d6a32, roughness: 0.7 }),
    );
    edge.position.set(def.wallX, 2.2, 0);
    f.props.add(edge);
  }
  for (const box of def.boxes ?? []) {
    const hz = box.halfZ ?? 0.3;
    const bottom = box.bottom ?? 0;
    const w = box.x2 - box.x1;
    const h = box.top - bottom;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, hz * 2), matProp);
    mesh.position.set((box.x1 + box.x2) / 2, bottom + h / 2, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    f.props.add(mesh);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.96, 0.025, hz * 2 + 0.02),
      new THREE.MeshStandardMaterial({ color: 0x86b134, roughness: 0.6 }),
    );
    strip.position.set((box.x1 + box.x2) / 2, box.top + 0.008, 0);
    f.props.add(strip);
  }
}

function renderToFarm(f: Farm, id: AnimationId, elapsed: number, w: number, h: number): boolean {
  if (f.broken) return false;
  const def = ANIMATIONS[id];
  if (f.renderer.domElement.width !== w || f.renderer.domElement.height !== h) {
    f.renderer.setSize(w, h, false);
    f.width = w;
    f.height = h;
  }
  f.camera.aspect = w / h;
  f.camera.updateProjectionMatrix();
  const cam = cameraFor(id);
  f.camera.position.copy(cam.position);
  f.camera.lookAt(cam.target);

  if ((f.props as unknown as { animId?: string }).animId !== id) {
    rebuildProps(f, id);
    (f.props as unknown as { animId?: string }).animId = id;
  }

  const pose = resolvedPoseAt(def, elapsed);
  const sk = solvePose(pose);
  poseMannequin(f.parts, sk);

  // Sombra/brilho no chão acompanham o centro do corpo.
  const b = animationBounds(id);
  const cx = (b.min[0] + b.max[0]) / 2;
  const cz = (b.min[2] + b.max[2]) / 2;
  const span = Math.max(0.45, Math.min(1.25, Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) * 0.52));
  f.glow.position.set(cx, 0.002, cz);
  f.glow.scale.set(span * 2.1, span * 1.6, 1);

  // A luz-chave acompanha a câmera (sempre vindo de cima/esquerda do observador).
  const dirYaw = THREE.MathUtils.degToRad(def.camYaw ?? 0);
  const key = f.scene.children.find((c) => (c as THREE.DirectionalLight).isDirectionalLight && (c as THREE.DirectionalLight).castShadow) as THREE.DirectionalLight;
  if (key) {
    const rx = Math.cos(dirYaw), rz = -Math.sin(dirYaw);
    key.position.set(cam.target.x - rx * 2.4 + rz * 1.8, cam.target.y + 4.0, cam.target.z + 3.4);
    key.target.position.copy(cam.target);
    key.target.updateMatrixWorld();
  }

  f.renderer.render(f.scene, f.camera);
  return true;
}

/**
 * Desenha o manequim 3D no canvas de destino. Retorna false se o WebGL não estiver
 * disponível (o chamador usa então o desenho vetorial de reserva).
 */
export function drawHumanoid3D(
  canvas: HTMLCanvasElement,
  id: AnimationId,
  elapsed: number,
): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const f = farm ?? makeScene();
  if (!f) return false;
  const w = canvas.width;
  const h = canvas.height;
  try {
    if (!renderToFarm(f, id, elapsed, w, h)) return false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(f.renderer.domElement, 0, 0, f.renderer.domElement.width, f.renderer.domElement.height, 0, 0, w, h);
    return true;
  } catch {
    f.broken = true;
    unavailable = true;
    farm = null;
    return false;
  }
}

export function detectWebGL(): boolean {
  if (unavailable) return false;
  return true;
}

// ───────────────────────── reserva vetorial 2D ─────────────────────────
/** Projeta o esqueleto resolvido (vista lateral) em 2D, usada só se o WebGL falhar. */
export function drawHumanoidFallback(
  canvas: HTMLCanvasElement,
  id: AnimationId,
  elapsed: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const def = ANIMATIONS[id];
  const sk = solvePose(resolvedPoseAt(def, elapsed));
  const b = animationBounds(id);
  const w = canvas.width, h = canvas.height;
  const pad = 0.08;
  const spanX = b.max[0] - b.min[0] + pad * 2;
  const spanY = b.max[1] - b.min[1] + pad * 2;
  const scale = Math.min(w / spanX, h / spanY);
  const ox = w / 2 - ((b.min[0] + b.max[0]) / 2) * scale;
  const oy = h - (b.min[1] - pad) * scale;
  const X = (p: V3) => ox + p[0] * scale;
  const Y = (p: V3) => oy - p[1] * scale;

  ctx.clearRect(0, 0, w, h);
  const line = (a: V3, c: V3, width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(a), Y(a));
    ctx.lineTo(X(c), Y(c));
    ctx.stroke();
  };
  const dot = (p: V3, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(X(p), Y(p), r, 0, Math.PI * 2);
    ctx.fill();
  };
  const lw = Math.max(4, scale * 0.06);
  // chão
  line([b.min[0] - 0.1, 0, 0], [b.max[0] + 0.1, 0, 0], Math.max(2, lw * 0.2), 'rgba(255,255,255,0.16)');
  // membros do lado mais distante
  line(sk.shoulderR, sk.elbowR, lw * 0.7, '#5f7c3b');
  line(sk.elbowR, sk.handR, lw * 0.65, '#5f7c3b');
  line(sk.hipR, sk.kneeR, lw * 0.95, '#5f7c3b');
  line(sk.kneeR, sk.ankleR, lw * 0.85, '#5f7c3b');
  line(sk.ankleR, sk.toeR, lw * 0.6, '#5f7c3b');
  // tronco/cabeça
  line(sk.hip, sk.chest, lw * 1.9, '#c8f53c');
  dot(sk.head, lw * 1.3, '#c8f53c');
  dot([sk.head[0] + sk.fwd[0] * 0.075, sk.head[1] + sk.fwd[1] * 0.075, 0], lw * 0.42, '#10150d');
  // membros próximos
  line(sk.shoulderL, sk.elbowL, lw * 0.72, '#c8f53c');
  line(sk.elbowL, sk.handL, lw * 0.66, '#c8f53c');
  line(sk.hipL, sk.kneeL, lw * 0.98, '#c8f53c');
  line(sk.kneeL, sk.ankleL, lw * 0.88, '#c8f53c');
  line(sk.ankleL, sk.toeL, lw * 0.62, '#c8f53c');
  // juntas em destaque
  for (const j of [sk.elbowL, sk.kneeL, sk.shoulderL, sk.hipL, sk.ankleL]) {
    dot(j, lw * 0.42, '#edff9a');
  }
  dot(sk.handL, lw * 0.5, '#c8f53c');
}
