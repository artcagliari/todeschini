// Bolsa, sapatos, caixas e vasos: o que dá vida ao closet.
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { chapa, peca, superficie } from './geometria';
import type { Materiais } from './materiais';

const ponto = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function criarBolsa(m: Materiais): THREE.Group {
  const g = new THREE.Group();
  const forma = chapa([0.4, 0.25, 0.17], { canto: 0.045 });
  const p = forma.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 0.125) / 0.25;
    p.setX(i, p.getX(i) * (1 - 0.13 * t));
    p.setZ(i, p.getZ(i) * (1.08 - 0.5 * t * t) + 0.004 * Math.sin(p.getX(i) * 18));
  }
  forma.computeVertexNormals();
  const corpo = new THREE.Mesh(forma, m.couro);
  corpo.position.y = 0.125;
  g.add(corpo, peca([0.33, 0.012, 0.02], [0, 0.247, 0], m.dourado, { canto: 0.005 }));
  for (const z of [0.052, -0.052]) {
    const alca = new THREE.CatmullRomCurve3([ponto(-0.09, 0.19, z), ponto(-0.085, 0.29, z * 0.9), ponto(-0.045, 0.355, z * 0.75), ponto(0.045, 0.355, z * 0.75), ponto(0.085, 0.29, z * 0.9), ponto(0.09, 0.19, z)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(alca, 40, 0.0085, 10), m.couro));
    for (const x of [-0.09, 0.09]) g.add(peca([0.026, 0.045, 0.008], [x, 0.185, z * 1.33], m.couro, { canto: 0.003 }), peca([0.014, 0.014, 0.012], [x, 0.182, z * 1.38], m.dourado, { canto: 0.004 }));
  }
  g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  return g;
}

/** Sapato em lofts: sola, cabedal e a boca escura. Bico em +Z. */
function sapato(m: Materiais, couro: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const meia = (t: number) => 0.031 + 0.017 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.08)) ** 1.2 * (0.55 + 0.75 * t) - 0.03 * Math.max(0, t - 0.78);
  const altura = (t: number) => 0.066 + 0.008 * Math.cos(t * 5) - 0.036 * Math.min(1, Math.max(0, (t - 0.42) / 0.45)) ** 1.1 - 0.008 * Math.max(0, (t - 0.86) / 0.14);
  const cabedal = superficie(24, 26, (u, v) => {
    const ponta = Math.sin(Math.min(1, v / 0.05) * Math.PI / 2) * Math.sin(Math.min(1, (1 - v) / 0.09) * Math.PI / 2);
    const ang = u * Math.PI;
    return [Math.cos(ang) * meia(v) * ponta, 0.012 + Math.sin(ang) ** 0.75 * altura(v) * (0.35 + 0.65 * ponta), (v - 0.5) * 0.27];
  }, [0.12, 0.27]);
  const sola = superficie(24, 26, (u, v) => {
    const ponta = Math.sin(Math.min(1, v / 0.05) * Math.PI / 2) * Math.sin(Math.min(1, (1 - v) / 0.07) * Math.PI / 2);
    const ang = u * Math.PI * 2;
    return [Math.cos(ang) * (meia(v) + 0.003) * ponta, 0.007 + Math.sin(ang) * 0.007, (v - 0.5) * 0.276];
  }, [0.12, 0.27]);
  const boca = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), m.escuro);
  boca.scale.set(0.0235, 0.012, 0.052);
  boca.position.set(0, 0.076, -0.062);
  boca.rotation.x = 0.1;
  const pele = (couro as THREE.MeshPhysicalMaterial).clone();
  pele.side = THREE.DoubleSide;
  const tira = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.007, 8, 24, Math.PI).scale(1, 1.28, 1.7), couro);
  tira.position.set(0, 0.014, 0.018);
  g.add(tira, new THREE.Mesh(cabedal, pele), new THREE.Mesh(sola, m.escuro), boca);
  g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  return g;
}

export function criarSapatos(m: Materiais): THREE.Group {
  const g = new THREE.Group();
  ([[-0.62, m.couro], [-0.18, m.couroEscuro], [0.26, m.couro]] as const).forEach(([x, couro]) => {
    for (const lado of [-1, 1]) {
      const pe = sapato(m, couro);
      pe.position.set(x + lado * 0.068, 0, lado * 0.012);
      pe.rotation.y = -0.42 + lado * 0.05;
      g.add(pe);
    }
  });
  return g;
}

export function criarCaixa(m: Materiais, l: number, a: number, f: number): THREE.Group {
  const g = new THREE.Group();
  g.add(
    peca([l, a, f], [0, a / 2, 0], m.linhoCru, { canto: 0.006 }),
    peca([l + 0.012, a * 0.3, f + 0.012], [0, a * 0.87, 0], m.linhoAreia, { canto: 0.006 }),
    peca([0.05, 0.018, 0.006], [0, a * 0.4, f / 2 + 0.002], m.dourado, { canto: 0.002 }),
  );
  return g;
}

/** Vasos da Poly Haven (CC0). Se um arquivo falhar, a cena segue sem ele. */
export async function carregarVasos(m: Materiais): Promise<THREE.Group> {
  const draco = new DRACOLoader().setDecoderPath('/3d/draco/');
  const leitor = new GLTFLoader().setDRACOLoader(draco);
  const pedidos = [
    { arquivo: 'ceramic_vase_01', x: 0, altura: 0.27 },
    { arquivo: 'ceramic_vase_04', x: 0.23, altura: 0.13 },
  ];
  const g = new THREE.Group();
  await Promise.all(pedidos.map(async ({ arquivo, x, altura }) => {
    try {
      const { scene } = await leitor.loadAsync(`/3d/objetos/${arquivo}.glb`);
      const caixa = new THREE.Box3().setFromObject(scene);
      const escala = altura / (caixa.max.y - caixa.min.y);
      scene.scale.setScalar(escala);
      scene.position.set(x, -caixa.min.y * escala, 0);
      scene.traverse((o) => {
        o.castShadow = o.receiveShadow = true;
        if (o instanceof THREE.Mesh) o.material = m.ceramica;
      });
      g.add(scene);
    } catch (erro) {
      console.warn('vaso não carregou', arquivo, erro);
    }
  }));
  draco.dispose();
  return g;
}
