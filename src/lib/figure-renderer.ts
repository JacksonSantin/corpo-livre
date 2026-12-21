// Renderer three.js dos bonecos.
//
// Um único WebGLRenderer é compartilhado por todos os bonecos da página (o navegador limita
// a ~16 contextos WebGL). Cada boneco tem a própria Scene e um <canvas> 2D: o quadro é
// renderizado no canto do renderer compartilhado e copiado com ctx.drawImage. As luzes, o
// chão e a grade também são compartilhados e passam para a cena de quem vai ser desenhado.
// three.js é carregado com import() dinâmico no primeiro uso.
import type * as THREE_NS from 'three';
import {
  BONES,
  HEAD_RADIUS,
  JOINTS,
  jointRadius,
  poseAt,
  type Figure,
  type Joint,
  type Pose,
  type V3,
} from './body';

type Three = typeof THREE_NS;

interface Palette {
  body: string;
  active: string;
  iron: string;
  strap: string;
  prop: string;
  grid: string;
}

interface Shared {
  THREE: Three;
  renderer: THREE_NS.WebGLRenderer;
  boneGeo: THREE_NS.CylinderGeometry;
  /** Cilindros cônicos por razão de raios (topo/base), compartilhados entre figuras. */
  taperGeos: Map<number, THREE_NS.CylinderGeometry>;
  jointGeo: THREE_NS.SphereGeometry;
  boxGeo: THREE_NS.BoxGeometry;
  mats: {
    body: THREE_NS.MeshStandardMaterial;
    active: THREE_NS.MeshStandardMaterial;
    iron: THREE_NS.MeshStandardMaterial;
    strap: THREE_NS.MeshStandardMaterial;
    prop: THREE_NS.MeshStandardMaterial;
  };
  rig: THREE_NS.Group;
  sun: THREE_NS.DirectionalLight;
  ground: THREE_NS.Mesh;
  grid: THREE_NS.GridHelper;
}

let threePromise: Promise<Three> | null = null;
let shared: Shared | null = null;
let failed = false;

export function loadThree(): Promise<Three> {
  threePromise ??= import('three');
  return threePromise;
}

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    body: v('--figure-body', '#eceaf6'),
    active: v('--figure-active', '#ff6b3d'),
    iron: v('--figure-iron', '#2a2f33'),
    strap: v('--figure-strap', '#ffbe4d'),
    prop: v('--figure-prop', '#c9ccc4'),
    grid: v('--figure-grid', '#ffffff'),
  };
}

function applyPalette(s: Shared) {
  const p = readPalette();
  s.mats.body.color.set(p.body);
  s.mats.active.color.set(p.active);
  s.mats.iron.color.set(p.iron);
  s.mats.strap.color.set(p.strap);
  s.mats.prop.color.set(p.prop);
  const gridMat = s.grid.material as THREE_NS.LineBasicMaterial;
  gridMat.color.set(p.grid);
}

function createShared(THREE: Three): Shared {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setScissorTest(true);

  const std = (roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ roughness, metalness });
  const mats = {
    body: std(0.62),
    active: std(0.5),
    iron: std(0.45, 0.6),
    strap: std(0.7),
    prop: std(0.9),
  };

  const rig = new THREE.Group();
  rig.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 12;
  sun.shadow.camera.left = -2.4;
  sun.shadow.camera.right = 2.4;
  sun.shadow.camera.top = 2.4;
  sun.shadow.camera.bottom = -2.4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  rig.add(sun, sun.target);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.18 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  rig.add(ground);

  const grid = new THREE.GridHelper(6, 24);
  const gridMat = grid.material as THREE_NS.LineBasicMaterial;
  gridMat.transparent = true;
  gridMat.opacity = 0.07;
  gridMat.depthWrite = false;
  grid.position.y = 0.001;
  rig.add(grid);

  const s: Shared = {
    THREE,
    renderer,
    boneGeo: new THREE.CylinderGeometry(1, 1, 1, 20),
    taperGeos: new Map(),
    jointGeo: new THREE.SphereGeometry(1, 24, 16),
    boxGeo: new THREE.BoxGeometry(1, 1, 1),
    mats,
    rig,
    sun,
    ground,
    grid,
  };
  applyPalette(s);
  // Tema claro/escuro: relê as cores quando o <html> muda.
  new MutationObserver(() => {
    applyPalette(s);
    for (const view of views) view.dirty = true;
    kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return s;
}

async function getShared(): Promise<Shared> {
  if (failed) throw new Error('WebGL indisponível');
  if (shared) return shared;
  const THREE = await loadThree();
  if (shared) return shared;
  try {
    shared = createShared(THREE);
    return shared;
  } catch (err) {
    failed = true;
    throw err;
  }
}

// ───────────────────────── views ─────────────────────────
const toThree = (p: V3, out: THREE_NS.Vector3) => out.set(p[0], p[1], -p[2]);

interface View {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  figure: Figure;
  still: boolean;
  scene: THREE_NS.Scene;
  camera: THREE_NS.PerspectiveCamera;
  bones: THREE_NS.Mesh[];
  joints: Record<Joint, THREE_NS.Mesh>;
  weights: THREE_NS.Mesh[];
  straps: THREE_NS.Mesh[];
  visible: boolean;
  dirty: boolean;
  clock: number;
  dragYaw: number;
  step: number;
  onStep: (step: number) => void;
  onError: () => void;
}

const views = new Set<View>();
let raf = 0;
let last = 0;

export interface FigureViewOptions {
  /** Mostra só o passo principal, parado. */
  still?: boolean;
  onStep?: (step: number) => void;
  /** Chamado se o WebGL falhar depois de criado (perda de contexto etc.). */
  onError?: () => void;
}

export interface FigureView {
  setVisible(visible: boolean): void;
  /** Yaw extra em radianos (arraste com o ponteiro). */
  setDragYaw(yaw: number): void;
  setStill(still: boolean): void;
  invalidate(): void;
  dispose(): void;
}

function buildScene(s: Shared, figure: Figure) {
  const { THREE } = s;
  const scene = new THREE.Scene();
  const mesh = (geo: THREE_NS.BufferGeometry, mat: THREE_NS.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const bones = BONES.map((b) => {
    const ratio = (b.radiusTo ?? b.radius) / b.radius;
    if (Math.abs(ratio - 1) < 1e-3) return mesh(s.boneGeo, s.mats.body);
    const key = Math.round(ratio * 1000);
    let geo = s.taperGeos.get(key);
    if (!geo) {
      // topo = ponta `to` (o eixo +y aponta de `from` para `to`), base = `from`.
      geo = new THREE.CylinderGeometry(ratio, 1, 1, 20);
      s.taperGeos.set(key, geo);
    }
    return mesh(geo, s.mats.body);
  });
  const joints = {} as Record<Joint, THREE_NS.Mesh>;
  for (const j of JOINTS) {
    joints[j] = mesh(s.jointGeo, s.mats.body);
    const r = jointRadius(j);
    joints[j].scale.setScalar(r);
  }
  const tmp = new THREE.Vector3();
  for (const box of figure.props) {
    const m = mesh(s.boxGeo, s.mats.prop);
    toThree(box.center, tmp);
    m.position.copy(tmp);
    m.scale.set(box.size[0], box.size[1], box.size[2]);
  }
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  return { scene, bones, joints, camera };
}

function placeCylinder(m: THREE_NS.Mesh, a: V3, b: V3, radius: number, tmpA: THREE_NS.Vector3, tmpB: THREE_NS.Vector3, up: THREE_NS.Vector3) {
  toThree(a, tmpA);
  toThree(b, tmpB);
  const len = tmpA.distanceTo(tmpB);
  m.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
  if (len > 1e-6) m.quaternion.setFromUnitVectors(up, tmpB.sub(tmpA).divideScalar(len));
  m.scale.set(radius, len, radius);
}

function updateMeshes(s: Shared, view: View, pose: Pose, stepIndex: number) {
  const { THREE } = s;
  const step = view.figure.steps[stepIndex];
  const active = new Set<Joint>(step.active ?? []);
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  BONES.forEach((bone, i) => {
    const m = view.bones[i];
    placeCylinder(m, pose[bone.from], pose[bone.to], bone.radius, tmpA, tmpB, up);
    m.material = active.has(bone.from) && active.has(bone.to) ? s.mats.active : s.mats.body;
  });
  for (const j of JOINTS) {
    const m = view.joints[j];
    toThree(pose[j], m.position);
    m.material = active.has(j) ? s.mats.active : s.mats.body;
    if (j === 'head') m.scale.setScalar(HEAD_RADIUS);
  }

  // Pesos: esferas de ferro logo abaixo das juntas em `holds`.
  const holds = step.holds ?? [];
  while (view.weights.length < holds.length) {
    const w = new THREE.Mesh(s.jointGeo, s.mats.iron);
    w.castShadow = true;
    w.scale.setScalar(0.075);
    view.scene.add(w);
    view.weights.push(w);
  }
  view.weights.forEach((w, i) => {
    w.visible = i < holds.length;
    if (w.visible) {
      const p = pose[holds[i]];
      toThree([p[0], p[1] - 0.06, p[2]], w.position);
    }
  });

  // Elásticos: cilindros finos coloridos.
  const straps = step.straps ?? [];
  while (view.straps.length < straps.length) {
    const st = new THREE.Mesh(s.boneGeo, s.mats.strap);
    st.castShadow = true;
    view.scene.add(st);
    view.straps.push(st);
  }
  view.straps.forEach((st, i) => {
    st.visible = i < straps.length;
    if (st.visible) {
      const strap = straps[i];
      const to = typeof strap.to === 'string' ? pose[strap.to] : strap.to;
      placeCylinder(st, pose[strap.from], to, 0.012, tmpA, tmpB, up);
    }
  });
}

function renderView(s: Shared, view: View, now: number) {
  const { THREE, renderer } = s;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(view.canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(view.canvas.clientHeight * dpr));
  if (view.canvas.width !== w || view.canvas.height !== h) {
    view.canvas.width = w;
    view.canvas.height = h;
  }
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x < w || size.y < h) renderer.setSize(Math.max(size.x, w), Math.max(size.y, h), false);
  const fullH = renderer.domElement.height;

  const fig = view.figure;
  let pose: Pose;
  let stepIndex: number;
  if (view.still) {
    pose = fig.steps[fig.main].pose;
    stepIndex = fig.main;
  } else {
    const r = poseAt(fig.steps, view.clock);
    pose = r.pose;
    stepIndex = r.step;
  }
  if (stepIndex !== view.step) {
    view.step = stepIndex;
    view.onStep(stepIndex);
  }
  updateMeshes(s, view, pose, stepIndex);

  // Câmera orbitando o target (yaw/pitch em graus, no sistema do mundo).
  // Oscilação lenta do yaw; menor quando há objetos de cena (parede, sofá), para não taparem o boneco.
  const swayAmp = fig.props.length ? 0.22 : 0.4;
  const sway = view.still ? 0 : Math.sin(now / 4000) * swayAmp;
  const yaw = (fig.yaw * Math.PI) / 180 + sway + view.dragYaw;
  const pitch = (fig.pitch * Math.PI) / 180;
  const target = toThree(fig.target, new THREE.Vector3());
  const offset: V3 = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)];
  const camPos = toThree(offset, new THREE.Vector3()).multiplyScalar(fig.distance).add(target);
  view.camera.position.copy(camPos);
  view.camera.aspect = w / h;
  view.camera.updateProjectionMatrix();
  view.camera.lookAt(target);

  // Luzes, chão e grade compartilhados entram na cena deste boneco.
  view.scene.add(s.rig);
  s.sun.position.set(target.x + 1.6, 4.5, target.z + 2.2);
  s.sun.target.position.set(target.x, 0, target.z);
  s.sun.target.updateMatrixWorld();
  s.ground.position.set(target.x, 0, target.z);
  s.grid.position.set(target.x, 0.001, target.z);

  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h);
  renderer.render(view.scene, view.camera);
  view.ctx.clearRect(0, 0, w, h);
  view.ctx.drawImage(renderer.domElement, 0, fullH - h, w, h, 0, 0, w, h);
  view.dirty = false;
}

function frame(now: number) {
  raf = 0;
  const dt = Math.min(50, Math.max(0, now - (last || now)));
  last = now;
  const s = shared;
  if (!s) return;
  let keep = false;
  for (const view of views) {
    if (!view.visible) continue;
    const animated = !view.still;
    if (animated) view.clock += dt;
    if (!animated && !view.dirty) continue;
    try {
      renderView(s, view, now);
    } catch {
      failed = true;
      view.onError();
      continue;
    }
    if (animated) keep = true;
  }
  if (keep) raf = requestAnimationFrame(frame);
  else last = 0;
}

function kick() {
  if (raf || typeof requestAnimationFrame === 'undefined') return;
  const needed = [...views].some((v) => v.visible && (!v.still || v.dirty));
  if (needed) raf = requestAnimationFrame(frame);
}

/** Cria a view de um boneco num <canvas> 2D. Rejeita se o WebGL não estiver disponível. */
export async function createFigureView(canvas: HTMLCanvasElement, figure: Figure, opts: FigureViewOptions = {}): Promise<FigureView> {
  const s = await getShared();
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');
  const { scene, bones, joints, camera } = buildScene(s, figure);
  const view: View = {
    canvas,
    ctx,
    figure,
    still: !!opts.still,
    scene,
    camera,
    bones,
    joints,
    weights: [],
    straps: [],
    visible: false,
    dirty: true,
    clock: 0,
    dragYaw: 0,
    step: -1,
    onStep: opts.onStep ?? (() => {}),
    onError: opts.onError ?? (() => {}),
  };
  views.add(view);
  return {
    setVisible(visible) {
      view.visible = visible;
      if (visible) view.dirty = true;
      kick();
    },
    setDragYaw(yaw) {
      view.dragYaw = yaw;
      view.dirty = true;
      kick();
    },
    setStill(still) {
      view.still = still;
      view.dirty = true;
      kick();
    },
    invalidate() {
      view.dirty = true;
      kick();
    },
    dispose() {
      views.delete(view);
      if (s.rig.parent === view.scene) view.scene.remove(s.rig);
      // Geometrias e materiais são compartilhados: só a cena sai de cena.
      view.scene.clear();
    },
  };
}
