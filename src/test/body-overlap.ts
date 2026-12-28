// Mede quanto uma parte do corpo entra em outra, com a pele do próprio .glb.
import { readFileSync } from 'node:fs';
import { cycleMs, dot, poseAt, sub, type Figure, type V3 } from '../lib/body';
import { boneMatrices, createRig, restMatrices, rigScene, type BoneName, type Rig, type RigPoints } from '../lib/human-rig';

interface Glb {
  rig: Rig;
  /** Pele em repouso: posição e até quatro ossos (índice em rig.names) com peso. */
  skin: { at: V3; bones: [number, number][] }[];
}

export function readHuman(path = 'src/assets/human.glb'): Glb {
  const glb = readFileSync(path);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const read = (index: number) => {
    const acc = json.accessors[index];
    const view = json.bufferViews[acc.bufferView];
    const width = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type as 'VEC3'];
    const size = acc.componentType === 5126 ? 4 : acc.componentType === 5123 ? 2 : 1;
    const start = 28 + jsonLength + view.byteOffset + (acc.byteOffset ?? 0);
    return Array.from({ length: acc.count }, (_, i) =>
      Array.from({ length: width }, (_, k) => {
        const at = start + i * (view.byteStride ?? width * size) + k * size;
        return size === 4 ? glb.readFloatLE(at) : size === 2 ? glb.readUInt16LE(at) : glb.readUInt8(at);
      }),
    );
  };
  const skinDef = json.skins[0];
  const names: string[] = skinDef.joints.map((n: number) => json.nodes[n].name);
  const rest: Record<string, V3> = {};
  read(skinDef.inverseBindMatrices).forEach((m, i) => {
    // Origem do osso = -Rᵀ·t da matriz inversa.
    rest[names[i]] = [0, 1, 2].map((c) => -(m[c * 4] * m[12] + m[c * 4 + 1] * m[13] + m[c * 4 + 2] * m[14])) as V3;
  });
  const rig = createRig(rest as RigPoints);
  const { POSITION, JOINTS_0, WEIGHTS_0 } = json.meshes[0].primitives[0].attributes;
  const joints = read(JOINTS_0);
  const weights = read(WEIGHTS_0);
  const skin = read(POSITION).map((at, i) => ({
    at: at as V3,
    bones: joints[i].map((b, k) => [rig.names.indexOf(names[b] as BoneName), weights[i][k]] as [number, number]).filter(([b, w]) => b >= 0 && w > 0),
  }));
  return { rig, skin };
}

const apply = (m: number[], v: V3): V3 => [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]) as V3;
/** Inversa para colunas perpendiculares (as dos ossos). */
const unapply = (m: number[], v: V3): V3 => {
  const d = sub(v, [m[12], m[13], m[14]]);
  return [0, 1, 2].map((c) => {
    const col: V3 = [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]];
    return dot(d, col) / dot(col, col);
  }) as V3;
};

const ROWS = 14;
const TURNS = 24;
/** Forma de uma parte: raio da pele por altura no osso e ângulo em volta dele. */
interface Shape {
  bone: number;
  low: number;
  high: number;
  radius: number[][];
}

const SIDES = ['l', 'r'] as const;

export function overlapMeter({ rig, skin }: Glb) {
  const rest = restMatrices(rig);
  const main = skin.map((v) => v.bones.reduce((a, b) => (b[1] > a[1] ? b : a), [-1, 0]));
  const local = skin.map((v) => v.bones.map(([b, w]) => [b, w, unapply(rest[b], v.at)] as const));
  const of = (...names: string[]) => {
    const ids = names.map((n) => rig.names.indexOf(n as BoneName));
    return skin.map((_, i) => i).filter((i) => ids.includes(main[i][0]));
  };
  /** Amostra da pele: um vértice em cada quatro chega para achar uma sobreposição. */
  const sample = (...names: string[]) => of(...names).filter((_, i) => i % 4 === 0);
  // Perto da virilha, coxa e barriga se tocam sempre: só conta da metade da coxa para baixo.
  const lowerThigh = (s: string) => sample(`${s}Hip`).filter((i) => local[i].some(([b, , at]) => b === rig.names.indexOf(`${s}Hip` as BoneName) && at[1] > 0.2));
  const shape = (name: string): Shape => {
    const bone = rig.names.indexOf(name as BoneName);
    const pts = of(name).map((i) => unapply(rest[bone], skin[i].at));
    const low = Math.min(...pts.map((p) => p[1]));
    const high = Math.max(...pts.map((p) => p[1]));
    const radius = Array.from({ length: ROWS }, () => new Array<number>(TURNS).fill(0));
    for (const p of pts) {
      const row = Math.min(ROWS - 1, Math.floor(((p[1] - low) / (high - low)) * ROWS));
      const turn = Math.floor(((Math.atan2(p[0], p[2]) / (2 * Math.PI) + 1) % 1) * TURNS);
      radius[row][turn] = Math.max(radius[row][turn], Math.hypot(p[0], p[2]));
    }
    // Onde a malha não tem vértice, a média dos vizinhos em volta.
    for (const ring of radius) {
      const src = [...ring];
      ring.forEach((r, i) => {
        if (r) return;
        const near = [1, 2, 3, 4].flatMap((d) => [src[(i + d) % TURNS], src[(i - d + TURNS) % TURNS]]).filter(Boolean);
        ring[i] = near.length ? Math.min(...near) : 0;
      });
    }
    return { bone, low, high, radius };
  };
  const depth = (s: Shape, m: number[], p: V3) => {
    const [x, y, z] = unapply(m, p);
    if (y <= s.low || y >= s.high) return 0;
    const row = Math.min(ROWS - 1, Math.floor(((y - s.low) / (s.high - s.low)) * ROWS));
    const turn = Math.floor(((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * TURNS);
    return Math.min(s.radius[row][turn] - Math.hypot(x, z), y - s.low, s.high - y);
  };

  const pairs: { name: string; skin: number[]; into: Shape[] }[] = [];
  for (const s of SIDES) {
    const o = s === 'l' ? 'r' : 'l';
    const arm = sample(`${s}Elbow`, `${s}Wrist`, `${s}Hand`);
    pairs.push({ name: 'braço no tronco', skin: arm, into: [shape('chest'), shape('pelvis')] });
    pairs.push({ name: 'braço na cabeça', skin: arm, into: [shape('head')] });
    pairs.push({ name: 'braço na perna', skin: arm, into: SIDES.flatMap((k) => [shape(`${k}Hip`), shape(`${k}Knee`)]) });
    pairs.push({ name: 'perna no tronco', skin: sample(`${s}Knee`, `${s}Foot`), into: [shape('chest'), shape('pelvis')] });
    pairs.push({ name: 'coxa no peito', skin: lowerThigh(s), into: [shape('chest')] });
    if (s === 'l') {
      pairs.push({ name: 'braço no braço', skin: arm, into: [shape(`${o}Elbow`), shape(`${o}Wrist`), shape(`${o}Hand`), shape(`${o}Shoulder`)] });
      pairs.push({ name: 'perna na perna', skin: [...sample('lKnee', 'lFoot'), ...lowerThigh('l')], into: [shape('rKnee'), shape('rFoot')] });
    }
  }

  /** Maior sobreposição (m) de cada par ao longo do ciclo. */
  return (fig: Figure, stepMs = 80) => {
    const scene = rigScene(fig.steps.map((s) => s.pose), fig.props, fig.steps.some((s) => s.holds?.length === 2));
    const worst: Record<string, { depth: number; ms: number; step: number }> = {};
    for (let ms = 0; ms < cycleMs(fig.steps); ms += stepMs) {
      const { pose, step } = poseAt(fig.steps, ms);
      const now = boneMatrices(rig, pose, scene);
      for (const pair of pairs) {
        for (const i of pair.skin) {
          const p: V3 = [0, 0, 0];
          for (const [b, w, at] of local[i]) {
            const q = apply(now[b], at);
            for (let k = 0; k < 3; k += 1) p[k] += q[k] * w;
          }
          for (const s of pair.into) {
            const d = depth(s, now[s.bone], p);
            if (d > (worst[pair.name]?.depth ?? 0)) worst[pair.name] = { depth: d, ms, step };
          }
        }
      }
    }
    return worst;
  };
}
