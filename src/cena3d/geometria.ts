// Peças com UV em metros: a textura tem o mesmo tamanho em qualquer móvel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Projeta a textura pelo lado para onde cada ponto olha. `deitado` põe o veio na horizontal. */
export function uvEmMetros(g: THREE.BufferGeometry, deitado = false, desloca = 0): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    let u = p.getX(i);
    let v = p.getY(i);
    if (ax > ay && ax > az) u = p.getZ(i);
    else if (ay > az) v = p.getZ(i);
    uv[i * 2] = (deitado ? v : u) + desloca;
    uv[i * 2 + 1] = (deitado ? u : v) + desloca * 1.7;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

type Medidas = [largura: number, altura: number, fundura: number];

export function chapa([l, a, f]: Medidas, { canto = 0.003, deitado = false, desloca = 0 } = {}): THREE.BufferGeometry {
  const raio = Math.min(canto, l / 2.1, a / 2.1, f / 2.1);
  return uvEmMetros(new RoundedBoxGeometry(l, a, f, 2, raio), deitado, desloca);
}

export function peca(
  medidas: Medidas,
  posicao: [number, number, number],
  material: THREE.Material,
  opcoes: { canto?: number; deitado?: boolean; desloca?: number; sombra?: boolean } = {},
): THREE.Mesh {
  const m = new THREE.Mesh(chapa(medidas, opcoes), material);
  m.position.set(...posicao);
  m.castShadow = opcoes.sombra ?? true;
  m.receiveShadow = true;
  return m;
}

/** Superfície a partir de uma função (u, v) → ponto, com UV em metros aproximados. */
export function superficie(
  partesU: number,
  partesV: number,
  ponto: (u: number, v: number) => [number, number, number],
  escalaUV: [number, number],
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= partesV; j++) {
    for (let i = 0; i <= partesU; i++) {
      pos.push(...ponto(i / partesU, j / partesV));
      uv.push((i / partesU) * escalaUV[0], (j / partesV) * escalaUV[1]);
      if (i < partesU && j < partesV) {
        const a = j * (partesU + 1) + i;
        const b = a + partesU + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** Sorteio repetível: a cena sai igual em toda visita. */
export function sorteio(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
