// O closet: painel grafite, arara, prateleiras com fita de luz e o gaveteiro que abre.
import * as THREE from 'three';
import { peca } from './geometria';
import type { Materiais } from './materiais';
import { carregarVasos, criarBolsa, criarCaixa, criarSapatos } from './miudezas';
import { criarMalhas, criarRoupas } from './roupas';
import { degrade } from './texturas';

const FUNDO = -0.7;
const QUENTE = new THREE.Color('#ffb673');

export type Fita = { centro: THREE.Vector3; largura: number; acender: (forca: number) => void };
export type Gaveta = {
  nome: string;
  frente: THREE.Object3D;
  curso: number;
  /** `livre`: 0 com as portas na frente, 1 com o vão livre (a sapateira só avança aí) */
  mover: (aberta: number, livre: number) => void;
};
export type Closet = { grupo: THREE.Group; fitas: Fita[]; gavetas: Gaveta[]; pronto: Promise<void> };

function criarFita(grupo: THREE.Group, halo: THREE.Texture, x: number, y: number, z: number, largura: number, pontos: number): Fita {
  const led = new THREE.MeshBasicMaterial({ color: QUENTE, toneMapped: true });
  const linha = new THREE.Mesh(new THREE.BoxGeometry(largura, 0.005, 0.009), led);
  linha.position.set(x, y, z);
  // Halo pintado na parede: dá o banho de luz sem o custo de mais uma luz com sombra.
  const banho = new THREE.MeshBasicMaterial({ color: QUENTE, map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(largura * 1.06, 0.62), banho);
  parede.position.set(x, y - 0.3, FUNDO + 0.012);
  grupo.add(linha, parede);
  // Pontos de luz em fila: uma luz de área por fita custava 16 ms por quadro, estes custam menos de 2.
  const luzes = Array.from({ length: pontos }, (_, i) => {
    const luz = new THREE.PointLight(QUENTE, 0, 1.25, 1.6);
    luz.position.set(x + ((i + 0.5) / pontos - 0.5) * largura, y - 0.07, z + 0.12);
    grupo.add(luz);
    return luz;
  });
  return {
    centro: new THREE.Vector3(x, y - 0.12, z),
    largura,
    acender(forca) {
      led.color.copy(QUENTE).multiplyScalar(0.05 + forca * 3.2);
      banho.color.copy(QUENTE).multiplyScalar(forca * 1.5);
      luzes.forEach((luz) => { luz.intensity = (forca * largura * 0.42) / pontos; });
    },
  };
}

function criarGaveta(m: Materiais, nome: string, [l, a, f]: [number, number, number], [x, y, z]: [number, number, number], curso: number, folga = 0): Gaveta & { grupo: THREE.Group; interior: THREE.Group } {
  const grupo = new THREE.Group();
  const interior = new THREE.Group();
  const frente = peca([l - 0.006, a - 0.006, 0.02], [0, 0, f / 2], m.frente, { deitado: true, desloca: x * 0.7 + y });
  const lateral = a * 0.62;
  const base = -a / 2 + 0.03;
  grupo.add(frente);
  interior.add(
    peca([l - 0.05, 0.01, f - 0.04], [0, base, -0.01], m.interno),
    peca([0.013, lateral, f - 0.04], [-l / 2 + 0.03, base + lateral / 2, -0.01], m.nogueira),
    peca([0.013, lateral, f - 0.04], [l / 2 - 0.03, base + lateral / 2, -0.01], m.nogueira),
    peca([l - 0.05, lateral, 0.013], [0, base + lateral / 2, -f / 2 + 0.02], m.nogueira, { deitado: true }),
  );
  grupo.add(interior);
  grupo.position.set(x, y, z);
  return { nome, grupo, interior, frente, curso, mover: (aberta, livre) => { grupo.position.z = z + curso * Math.max(aberta, folga * livre); } };
}

export function criarCloset(m: Materiais, qualidade: 'alta' | 'leve'): Closet {
  const grupo = new THREE.Group();
  const halo = degrade('halo');
  const alta = qualidade === 'alta';

  // Casca: fundo em quatro painéis, laterais e forro de nogueira.
  for (let i = 0; i < 4; i++) grupo.add(peca([1.022, 2.42, 0.02], [-1.545 + i * 1.03, 1.22, FUNDO], m.fundo, { canto: 0.002, desloca: i * 0.37, sombra: false }));
  grupo.add(peca([4.16, 2.42, 0.02], [0, 1.22, FUNDO - 0.02], m.escuro, { sombra: false }));
  for (const lado of [-1, 1]) grupo.add(peca([0.03, 2.42, 0.68], [lado * 2.075, 1.22, FUNDO / 2 - 0.02], m.nogueira, { sombra: false }));
  grupo.add(peca([4.16, 0.03, 0.7], [0, 2.425, FUNDO / 2], m.nogueira, { deitado: true, sombra: false }));

  // Arara e prateleiras: finas, sem divisão vertical, com braço de aço por baixo.
  const arara = 1.98;
  grupo.add(peca([2.12, 0.026, 0.02], [-0.55, arara, -0.38], m.metal, { deitado: true, canto: 0.004 }));
  for (const x of [-1.5, -0.55, 0.42]) grupo.add(peca([0.012, 0.03, 0.33], [x, arara + 0.004, -0.54], m.metalEscuro));
  const prateleira = (x: number, y: number, largura: number, funda: number) => {
    const z = FUNDO + 0.01 + funda / 2;
    grupo.add(
      peca([largura, 0.016, funda], [x, y, z], m.nogueira, { deitado: true, canto: 0.002 }),
      peca([largura + 0.004, 0.024, 0.012], [x, y - 0.002, z + funda / 2], m.metal, { deitado: true, canto: 0.003 }),
    );
    for (const lado of [-0.42, 0.42]) grupo.add(peca([0.008, 0.026, funda - 0.04], [x + lado * largura, y - 0.02, z], m.metalEscuro));
  };
  prateleira(1.1, 1.7, 1.02, 0.36);
  prateleira(1.1, 1.31, 1.02, 0.36);
  prateleira(0, 0.93, 3.24, 0.42);

  // Gaveteiro.
  const corpoZ = -0.4;
  grupo.add(
    peca([3.24, 0.026, 0.58], [0, 0.707, corpoZ], m.nogueira, { deitado: true }),
    peca([3.24, 0.03, 0.56], [0, 0.03, corpoZ], m.nogueira, { deitado: true }),
    peca([0.022, 0.66, 0.56], [-1.609, 0.365, corpoZ], m.nogueira),
    peca([0.022, 0.66, 0.56], [1.609, 0.365, corpoZ], m.nogueira),
    peca([0.022, 0.66, 0.54], [0.51, 0.365, corpoZ], m.nogueira),
    peca([2.1, 0.022, 0.54], [-0.55, 0.488, corpoZ], m.nogueira, { deitado: true }),
    peca([3.2, 0.66, 0.01], [0, 0.365, FUNDO + 0.03], m.interno, { sombra: false }),
  );
  const g1 = criarGaveta(m, 'gaveta da esquerda', [1.045, 0.195, 0.52], [-1.073, 0.597, corpoZ + 0.012], 0.34);
  const g2 = criarGaveta(m, 'gaveta do meio', [1.045, 0.195, 0.52], [-0.025, 0.597, corpoZ + 0.012], 0.34);
  const direita = [0.597, 0.385, 0.162].map((y, i) => criarGaveta(m, `gaveta ${i + 1} da direita`, [1.075, 0.21, 0.52], [1.06, y, corpoZ + 0.012], 0.32));
  const sapateira = criarGaveta(m, 'sapateira', [2.08, 0.12, 0.52], [-0.55, 0.112, corpoZ + 0.012], 0.36, 0.45);
  sapateira.interior.add(criarSapatos(m));
  sapateira.interior.children.at(-1)!.position.set(0, -0.005, 0.06);
  const guardar = (g: typeof g1, x: number, camadas: number) => {
    const malha = criarMalhas(m, camadas);
    malha.position.set(x, -0.06, 0);
    malha.scale.set(0.88, 0.8, 1.2);
    g.interior.add(malha);
  };
  for (const x of [-0.33, 0, 0.33]) { guardar(g1, x, 2); guardar(g2, x, 2); }
  for (const x of [-0.3, 0.3]) guardar(direita[0], x, 2);
  const gavetas = [g1, g2, ...direita, sapateira];
  gavetas.forEach((g) => grupo.add(g.grupo));

  // Objetos.
  grupo.add(criarRoupas(m, arara, -0.38));
  const por = (o: THREE.Object3D, x: number, y: number, z: number, giro = 0) => { o.position.set(x, y, z); o.rotation.y = giro; grupo.add(o); };
  por(criarBolsa(m), -1.28, 0.94, -0.45, 0.22);
  por(criarMalhas(m, 3), 1.12, 1.32, -0.5, -0.04);
  por(criarCaixa(m, 0.4, 0.2, 0.3), -0.02, 0.72, -0.42, 0.03);
  por(criarCaixa(m, 0.3, 0.145, 0.25), 0.42, 0.72, -0.4, -0.08);

  const fitas = [
    criarFita(grupo, halo, -0.55, arara - 0.018, -0.37, 2.0, alta ? 3 : 2),
    criarFita(grupo, halo, 1.1, 1.686, -0.42, 0.96, 1),
    criarFita(grupo, halo, 1.1, 1.296, -0.42, 0.96, 1),
    criarFita(grupo, halo, -0.82, 0.914, -0.36, 1.56, alta ? 2 : 1),
    criarFita(grupo, halo, 0.82, 0.914, -0.36, 1.56, alta ? 2 : 1),
  ];

  const pronto = carregarVasos(m).then((vasos) => por(vasos, 0.98, 1.71, -0.5));
  return { grupo, fitas, gavetas, pronto };
}
