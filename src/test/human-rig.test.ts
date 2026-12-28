import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIGURE_IDS, figureFor } from '../data/figures';
import { STAND } from '../data/figures/kit';
import { cycleMs, dot, poseAt, resolveBody, type V3 } from '../lib/body';
import { boneHighlight, boneMatrices, createRig, handContact, humanPoints, restMatrices, rigScene, supportHeight, type RigPoints } from '../lib/human-rig';

/** Posições de repouso dos ossos, lidas direto do .glb do app. */
function readRest(): RigPoints {
  const glb = readFileSync('src/assets/human.glb');
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const inverses = json.accessors[json.skins[0].inverseBindMatrices];
  const view = json.bufferViews[inverses.bufferView];
  const start = 28 + glb.readUInt32LE(12) + view.byteOffset + (inverses.byteOffset ?? 0);
  const rest: Record<string, V3> = {};
  json.skins[0].joints.forEach((node: number, i: number) => {
    const m = Array.from({ length: 16 }, (_, k) => glb.readFloatLE(start + i * 64 + k * 4));
    // Origem do osso = -Rᵀ·t da matriz inversa.
    rest[json.nodes[node].name] = [0, 1, 2].map((c) => -(m[c * 4] * m[12] + m[c * 4 + 1] * m[13] + m[c * 4 + 2] * m[14])) as V3;
  });
  return rest as RigPoints;
}

const rig = createRig(readRest());
const col = (m: number[], c: number): V3 => [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]];

describe('corpo humano', () => {
  it('o .glb tem todos os ossos, em bases ortonormais e destras', () => {
    for (const m of restMatrices(rig)) {
      const [x, y, z] = [col(m, 0), col(m, 1), col(m, 2)];
      expect(dot(x, y)).toBeCloseTo(0, 5);
      expect(dot(x, x)).toBeCloseTo(1, 5);
      expect(x[1] * y[2] - x[2] * y[1]).toBeCloseTo(z[0], 5);
    }
  });

  it('em pé: pés chatos, apontando para a frente', () => {
    const { points: p } = humanPoints(rig, resolveBody(STAND), rigScene([]));
    for (const s of ['l', 'r'] as const) {
      expect(p[`${s}Ball`][1]).toBeCloseTo(0.02, 2);
      expect(p[`${s}Toe`][0]).toBeGreaterThan(p[`${s}Foot`][0] + 0.1);
    }
  });

  it('acha o apoio de mãos e pés em caixas', () => {
    const box = { center: [0, 0.2, 0] as V3, size: [0.4, 0.4, 0.4] as V3 };
    expect(supportHeight([0, 0.45, 0], [box])).toBeCloseTo(0.4);
    expect(supportHeight([1, 0.45, 0], [box])).toBe(0);
    expect(handContact([0.25, 0.3, 0], [box])).toEqual({ weight: 1, normal: [1, 0, 0] });
    expect(handContact([1, 1, 0], [box]).weight).toBe(0);
  });

  it('destaca só os ossos ativos', () => {
    const active = new Set(['lHip', 'lKnee'] as const);
    expect(boneHighlight('lHip', active)).toBe(1);
    expect(boneHighlight('rHip', active)).toBe(0);
  });

  it.each(FIGURE_IDS)('%s: movimento contínuo e acima do chão', (id) => {
    const fig = figureFor(id);
    const scene = rigScene(fig.steps.map((s) => s.pose), fig.props);
    const dt = 1000 / 60;
    let prev: number[][] | undefined;
    const low = { y: 0, at: '' };
    const jump = { deg: 0, at: '' };
    for (let t = 0; t <= cycleMs(fig.steps); t += dt) {
      const pose = poseAt(fig.steps, t).pose;
      const { points } = humanPoints(rig, pose, scene);
      for (const k of ['lBall', 'rBall', 'lToe', 'rToe', 'lHandTip', 'rHandTip'] as const) {
        if (points[k][1] < low.y) Object.assign(low, { y: points[k][1], at: `${k} em ${Math.round(t)} ms` });
      }
      const now = boneMatrices(rig, pose, scene);
      if (!now.flat().every(Number.isFinite)) throw new Error(`matriz inválida em ${Math.round(t)} ms`);
      if (prev) {
        for (let i = 0; i < now.length; i += 1) {
          for (const c of [0, 2]) {
            const deg = (Math.acos(Math.min(1, dot(col(now[i], c), col(prev[i], c)))) * 180) / Math.PI;
            if (deg > jump.deg) Object.assign(jump, { deg, at: `${rig.names[i]} em ${Math.round(t)} ms` });
          }
        }
      }
      prev = now;
    }
    expect(low.y, `abaixo do chão: ${low.at}`).toBeGreaterThan(-0.02);
    // Braço que estica rápido (burpee) chega a 65° por quadro; osso que vira de lado passa de 90°.
    expect(jump.deg, `giro brusco: ${jump.at}`).toBeLessThan(75);
  });
});
