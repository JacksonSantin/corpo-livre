// Renderer three.js dos bonecos.
//
// Um único WebGLRenderer é compartilhado por todos os bonecos da página (o navegador limita
// a ~16 contextos WebGL). Cada boneco tem a própria Scene e um <canvas> 2D: o quadro é
// renderizado no canto do renderer compartilhado e copiado com ctx.drawImage. As luzes, o
// chão e a grade também são compartilhados e passam para a cena de quem vai ser desenhado.
// three.js é carregado com import() dinâmico no primeiro uso.
import type * as THREE_NS from 'three';
import {
  poseAt,
  type Figure,
  type Joint,
  type Pose,
  type V3,
} from './body';
import { boneMatrices, createRig, restMatrices, rigScene, type Rig, type RigPoints, type RigScene } from './human-rig';
import { muscleHighlight } from './muscles';

type Three = typeof THREE_NS;

interface Palette {
  active: string;
  iron: string;
  strap: string;
  prop: string;
  grid: string;
}

/** Corpo do .glb: geometria compartilhada e ossos em repouso. */
interface Human {
  geometry: THREE_NS.BufferGeometry;
  rig: Rig;
  /** Osso de cada índice usado pela malha; -1 para os que só guardam pontos de referência. */
  order: number[];
  inverses: THREE_NS.Matrix4[];
  /** Desenho dos músculos: sombra e fibras. */
  shade: THREE_NS.Texture;
  /** Índice do grupo muscular em cada ponto (MUSCLE_GROUPS). */
  groups: THREE_NS.Texture;
}

interface Shared {
  THREE: Three;
  renderer: THREE_NS.WebGLRenderer;
  boneGeo: THREE_NS.CylinderGeometry;
  weightGeo: THREE_NS.SphereGeometry;
  boxGeo: THREE_NS.BoxGeometry;
  mats: {
    iron: THREE_NS.MeshStandardMaterial;
    strap: THREE_NS.MeshStandardMaterial;
    prop: THREE_NS.MeshStandardMaterial;
  };
  human: Human;
  activeColor: THREE_NS.Color;
  rig: THREE_NS.Group;
  sun: THREE_NS.DirectionalLight;
  ground: THREE_NS.Mesh;
  grid: THREE_NS.GridHelper;
}

let threePromise: Promise<Three> | null = null;
let humanPromise: Promise<Human> | null = null;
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
    active: v('--figure-active', '#d8301f'),
    iron: v('--figure-iron', '#2a2f33'),
    strap: v('--figure-strap', '#ffbe4d'),
    prop: v('--figure-prop', '#c9ccc4'),
    grid: v('--figure-grid', '#ffffff'),
  };
}

function applyPalette(s: Shared) {
  const p = readPalette();
  s.activeColor.set(p.active);
  s.mats.iron.color.set(p.iron);
  s.mats.strap.color.set(p.strap);
  s.mats.prop.color.set(p.prop);
  const gridMat = s.grid.material as THREE_NS.LineBasicMaterial;
  gridMat.color.set(p.grid);
}

async function loadHuman(THREE: Three): Promise<Human> {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const textures = new THREE.TextureLoader();
  const [gltf, shade, groups] = await Promise.all([
    new GLTFLoader().loadAsync(new URL('../assets/human.glb', import.meta.url).href),
    textures.loadAsync(new URL('../assets/human-shade.webp', import.meta.url).href),
    textures.loadAsync(new URL('../assets/human-muscles.png', import.meta.url).href),
  ]);
  shade.flipY = groups.flipY = false; // convenção do glTF
  groups.generateMipmaps = false;
  groups.minFilter = groups.magFilter = THREE.NearestFilter;
  gltf.scene.updateMatrixWorld(true);
  let mesh: THREE_NS.SkinnedMesh | undefined;
  gltf.scene.traverse((o) => {
    if ((o as THREE_NS.SkinnedMesh).isSkinnedMesh) mesh = o as THREE_NS.SkinnedMesh;
  });
  if (!mesh) throw new Error('Modelo humano sem esqueleto');
  const rest = {} as Record<string, V3>;
  for (const b of mesh.skeleton.bones) rest[b.name] = b.getWorldPosition(new THREE.Vector3()).toArray();
  const rig = createRig(rest as RigPoints);
  const matrices = restMatrices(rig);
  const order = mesh.skeleton.bones.map((b) => (rig.names as string[]).indexOf(b.name));
  const inverses = order.map((i) => (i < 0 ? new THREE.Matrix4() : new THREE.Matrix4().fromArray(matrices[i]).invert()));
  return { geometry: mesh.geometry, rig, order, inverses, shade, groups };
}

/**
 * Pele do boneco: desenho de músculos em cinza (`shade`), com os grupos trabalhados em vermelho. O alfa da
 * cor do vértice diz o que é pele (1), calção (0,5: recebe o vermelho, não o desenho) ou cabelo e olhos (0).
 */
function humanMaterial(s: Shared, active: Float32Array) {
  const mat = new s.THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, map: s.human.shade });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uActive = { value: active };
    shader.uniforms.uActiveColor = { value: s.activeColor };
    shader.uniforms.uGroups = { value: s.human.groups };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uActiveColor;
        uniform float uActive[${active.length}];
        uniform sampler2D uGroups;
        float activeAt(ivec2 p) { return uActive[int(texelFetch(uGroups, p, 0).r * 255.0 + 0.5)]; }`,
      )
      .replace('#include <map_fragment>', '')
      .replace(
        '#include <color_fragment>',
        `// O índice do grupo não pode ser interpolado: interpola o destaque dos quatro vizinhos.
        vec2 at = vMapUv * vec2(textureSize(uGroups, 0)) - 0.5;
        ivec2 p = ivec2(floor(at));
        vec2 f = fract(at);
        float hot = mix(mix(activeAt(p), activeAt(p + ivec2(1, 0)), f.x), mix(activeAt(p + ivec2(0, 1)), activeAt(p + ivec2(1, 1)), f.x), f.y);
        float skin = step(0.75, vColor.a);
        float ink = mix(1.0, texture2D(map, vMapUv).r, skin);
        vec3 base = mix(vColor.rgb, uActiveColor, hot * mix(0.38, 0.92, skin) * step(0.25, vColor.a));
        diffuseColor.rgb = base * pow(ink, 1.6);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        // Contorno escurecido, como num desenho a lápis.
        diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.5, dot(normal, normalize(vViewPosition))));`,
      );
  };
  return mat;
}

function createShared(THREE: Three, human: Human): Shared {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setScissorTest(true);

  const std = (roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ roughness, metalness });
  const mats = {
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
    weightGeo: new THREE.SphereGeometry(1, 24, 16),
    boxGeo: new THREE.BoxGeometry(1, 1, 1),
    mats,
    human,
    activeColor: new THREE.Color(),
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
  humanPromise ??= loadHuman(THREE);
  const human = await humanPromise.catch((err: unknown) => {
    humanPromise = null; // tenta de novo no próximo boneco
    throw err;
  });
  if (shared) return shared;
  try {
    shared = createShared(THREE, human);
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
  body: THREE_NS.SkinnedMesh;
  rigScene: RigScene;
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
  const { human } = s;
  const body = new THREE.SkinnedMesh(human.geometry, humanMaterial(s, muscleHighlight(figure.muscles ?? [])));
  // Os ossos ficam fora da cena: updateMeshes escreve matrixWorld direto.
  body.bind(new THREE.Skeleton(human.order.map(() => new THREE.Bone()), human.inverses), new THREE.Matrix4());
  body.frustumCulled = false;
  body.castShadow = true;
  body.receiveShadow = true;
  scene.add(body);
  const tmp = new THREE.Vector3();
  for (const box of figure.props) {
    const m = mesh(s.boxGeo, s.mats.prop);
    toThree(box.center, tmp);
    m.position.copy(tmp);
    m.scale.set(box.size[0], box.size[1], box.size[2]);
  }
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  return { scene, body, camera };
}

/** Onde um objeto prende no corpo: na palma (a `out` metros dela) para as mãos; na junta para o resto. */
function gripPoint(s: Shared, matrices: number[][], pose: Pose, joint: Joint, out: number, target: THREE_NS.Vector3) {
  const hand = joint === 'lHand' || joint === 'rHand' ? s.human.rig.names.indexOf(joint) : -1;
  if (hand < 0) return toThree(pose[joint], target);
  return target.set(0, 0.085, out).applyMatrix4(new s.THREE.Matrix4().fromArray(matrices[hand]));
}

function placeCylinder(m: THREE_NS.Mesh, tmpA: THREE_NS.Vector3, tmpB: THREE_NS.Vector3, radius: number, up: THREE_NS.Vector3) {
  const len = tmpA.distanceTo(tmpB);
  m.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
  if (len > 1e-6) m.quaternion.setFromUnitVectors(up, tmpB.sub(tmpA).divideScalar(len));
  m.scale.set(radius, len, radius);
}

function updateMeshes(s: Shared, view: View, pose: Pose, stepIndex: number) {
  const { THREE } = s;
  const step = view.figure.steps[stepIndex];
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const { rig, order } = s.human;
  const matrices = boneMatrices(rig, pose, view.rigScene);
  order.forEach((bone, i) => {
    if (bone >= 0) view.body.skeleton.bones[i].matrixWorld.fromArray(matrices[bone]);
  });

  // Pesos: esfera junto da palma; segurada pelas duas mãos, uma só entre elas.
  const holds = step.holds ?? [];
  const loads = Math.min(1, holds.length);
  while (view.weights.length < loads) {
    const w = new THREE.Mesh(s.weightGeo, s.mats.iron);
    w.castShadow = true;
    view.scene.add(w);
    view.weights.push(w);
  }
  view.weights.forEach((w, i) => {
    w.visible = i < loads;
    if (!w.visible) return;
    gripPoint(s, matrices, pose, holds[0], 0.09, w.position);
    if (holds[1]) w.position.add(gripPoint(s, matrices, pose, holds[1], 0.09, tmpA)).multiplyScalar(0.5);
    w.scale.setScalar(0.1);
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
      gripPoint(s, matrices, pose, strap.from, 0.015, tmpA);
      if (typeof strap.to === 'string') gripPoint(s, matrices, pose, strap.to, 0.015, tmpB);
      else toThree(strap.to, tmpB);
      placeCylinder(st, tmpA, tmpB, 0.012, up);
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
  const { scene, body, camera } = buildScene(s, figure);
  const view: View = {
    canvas,
    ctx,
    figure,
    still: !!opts.still,
    scene,
    camera,
    body,
    rigScene: rigScene(figure.steps.map((st) => st.pose), figure.props, figure.steps.some((st) => st.holds?.length === 2)),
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
      // Geometrias e os outros materiais são compartilhados.
      view.body.skeleton.dispose();
      (view.body.material as THREE_NS.Material).dispose();
      view.scene.clear();
    },
  };
}
