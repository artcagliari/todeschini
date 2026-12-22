// Roupas e malhas por código: superfícies com dobra de pano e o linho de verdade por cima.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chapa, sorteio, superficie } from './geometria';
import type { Materiais } from './materiais';

const mistura = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const macio = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Camisa no cabide: largura em X, frente em +Z, gola em y = 0. */
function camisa(semente: number): THREE.BufferGeometry {
  const r = sorteio(semente);
  const [f1, f2, f3] = [r() * 6, r() * 6, r() * 6];
  const comprimento = 0.74 + r() * 0.06;
  const dobra = (ang: number, v: number) =>
    macio((v - 0.06) / 0.6) * (0.014 * Math.sin(ang * 5 + f1 + v * 0.7) + 0.008 * Math.sin(ang * 9 + f2 - v) + 0.004 * Math.sin(ang * 15 + f3));
  const corpo = superficie(72, 40, (u, v) => {
    const ang = u * Math.PI * 2;
    const meia = mistura(0.055, 0.212, macio(v / 0.13)) + 0.018 * v;
    const grossa = mistura(0.036, 0.052, macio(v / 0.2)) + 0.012 * v;
    const barra = v > 0.96 ? 0.02 * Math.cos(ang * 2) * ((v - 0.96) / 0.04) : 0;
    const ombro = 0.075 * macio((Math.abs(Math.cos(ang)) * meia) / 0.21) * (1 - macio((v - 0.05) / 0.3));
    const d = dobra(ang, v);
    return [Math.cos(ang) * (meia + d * 0.5), -v * comprimento - ombro + barra, -Math.sin(ang) * (grossa + d)];
  }, [0.95, comprimento]);

  const manga = (lado: number) => superficie(28, 26, (u, v) => {
    const ang = u * Math.PI * 2;
    const punho = v > 0.9 ? 0.92 : 1 + 0.12 * macio((v - 0.7) / 0.18);
    const raio = mistura(0.066, 0.036, v ** 0.8) * punho + 0.0035 * Math.sin(ang * 4 + f3 + v * 5) + 0.002 * Math.sin(v * 26 + ang * 2 + f1);
    const ombro = Math.sqrt(Math.min(1, (v + 0.002) / 0.075));
    const x = lado * (mistura(0.168, 0.232, macio(v / 0.25)) + 0.012 * Math.sin(v * 3 + f2));
    const y = -0.052 - v * (comprimento * 0.79);
    return [x + Math.cos(ang) * raio * 0.62 * ombro, y, 0.012 + 0.03 * macio(v) - Math.sin(ang) * raio * ombro];
  }, [0.32, 0.58]);

  const gola = superficie(32, 4, (u, v) => {
    const ang = Math.PI / 2 + 0.22 + u * (Math.PI * 2 - 0.44);
    const abre = 0.012 * v;
    return [Math.cos(ang) * (0.062 + abre), 0.034 - v * 0.05 - 0.014 * Math.max(0, Math.sin(ang)), Math.sin(ang) * (0.045 + abre)];
  }, [0.36, 0.05]);

  const vista = superficie(2, 30, (u, v) => {
    const altura = 0.03 + v * 0.95;
    const grossa = mistura(0.036, 0.052, macio(altura / 0.2)) + 0.012 * altura;
    return [(u - 0.5) * 0.03, -altura * comprimento, grossa + 0.004 + dobra(-Math.PI / 2, altura)];
  }, [0.03, 0.7]);
  return mergeGeometries([corpo, manga(-1), manga(1), gola, vista]);
}

function cabide(m: Materiais): THREE.Group {
  const g = new THREE.Group();
  const curva = new THREE.CatmullRomCurve3([[-0.19, -0.07], [-0.09, -0.018], [0, 0.012], [0.09, -0.018], [0.19, -0.07]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const barra = new THREE.Mesh(new THREE.TubeGeometry(curva, 24, 0.009, 8), m.nogueira);
  const gancho = new THREE.CatmullRomCurve3([[0, 0.01], [0, 0.062], [0.018, 0.085], [0.006, 0.112], [-0.017, 0.1]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  g.add(barra, new THREE.Mesh(new THREE.TubeGeometry(gancho, 24, 0.0028, 6), m.metal));
  return g;
}

/** Cinco camisas na arara, cada uma um pouco girada, como numa loja. */
export function criarRoupas(m: Materiais, alturaArara: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const cores = [m.linhoCru, m.linhoAreia, m.linhoCinza, m.linhoCru, m.linhoCinza];
  const giros = [1.2, 1.28, 1.36, 1.14, 1.3];
  cores.forEach((material, i) => {
    const conjunto = new THREE.Group();
    const pano = new THREE.Mesh(camisa(11 + i * 7), material);
    pano.castShadow = pano.receiveShadow = true;
    conjunto.add(pano, cabide(m));
    conjunto.position.set(-0.98 + i * 0.235, alturaArara - 0.098, z);
    conjunto.rotation.y = giros[i];
    g.add(conjunto);
  });
  return g;
}

/** Pilha de malhas dobradas: cada camada tem a dobra redonda na frente. */
export function criarMalhas(m: Materiais, camadas = 3): THREE.Group {
  const g = new THREE.Group();
  const cores = [m.linhoCinza, m.linhoAreia, m.linhoCru];
  for (let i = 0; i < camadas; i++) {
    const altura = 0.046 - i * 0.003;
    const forma = chapa([0.33 - i * 0.012, altura, 0.25 - i * 0.008], { canto: altura / 2.15 });
    const p = forma.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      const z = p.getZ(k);
      p.setY(k, p.getY(k) + 0.004 * Math.sin(x * 21 + i * 2) + 0.003 * Math.sin(z * 30 + i));
    }
    forma.computeVertexNormals();
    const malha = new THREE.Mesh(forma, cores[i % 3]);
    malha.position.y = 0.023 + i * 0.043;
    malha.rotation.y = (i - 1) * 0.05;
    malha.castShadow = malha.receiveShadow = true;
    g.add(malha);
  }
  return g;
}
