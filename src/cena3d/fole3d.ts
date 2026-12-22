// O fole montado: 12 folhas, dobradiças, cantoneiras e as duas caixas do acordeão.
import * as THREE from 'three';
import { FOLHAS_POR_LADO, LARGURA_FOLHA, dobrarLado } from '../lib/fole';
import type { EstadoCena } from '../lib/roteiro';
import { chapa, peca } from './geometria';
import type { Materiais } from './materiais';

export const ALTURA = 2.32;
const ESPESSURA = 0.024;
const LADOS = [-1, 1] as const;
const vetor = new THREE.Vector3();
const eixoZ = new THREE.Vector3(0, 0, 1);

export type Fole = { grupo: THREE.Group; aplicar: (e: EstadoCena) => void; folhas: THREE.Mesh[] };

function teclado(m: Materiais): THREE.Group {
  const g = new THREE.Group();
  const brancas = 17;
  const passo = (ALTURA * 0.86) / brancas;
  const branca = chapa([0.2, passo * 0.92, 0.045], { canto: 0.008 });
  const preta = chapa([0.12, passo * 0.5, 0.05], { canto: 0.008 });
  const fileiraBranca = new THREE.InstancedMesh(branca, m.marfim, brancas);
  const pretas = Array.from({ length: brancas - 1 }, (_, i) => i).filter((i) => ![2, 6].includes(i % 7));
  const fileiraPreta = new THREE.InstancedMesh(preta, m.laca, pretas.length);
  const matriz = new THREE.Matrix4();
  const y = (i: number) => (i - (brancas - 1) / 2) * passo;
  for (let i = 0; i < brancas; i++) fileiraBranca.setMatrixAt(i, matriz.makeTranslation(-0.25, y(i), 0.1));
  pretas.forEach((i, n) => fileiraPreta.setMatrixAt(n, matriz.makeTranslation(-0.21, y(i) + passo / 2, 0.128)));
  fileiraBranca.castShadow = fileiraPreta.castShadow = true;
  fileiraBranca.receiveShadow = true;
  g.add(peca([0.24, ALTURA * 0.92, 0.09], [-0.24, 0, 0.03], m.laca, { canto: 0.02 }), fileiraBranca, fileiraPreta);
  return g;
}

function grade(m: Materiais): THREE.Group {
  const g = new THREE.Group();
  const riscos = 26;
  const barra = chapa([0.15, 0.012, 0.012], { canto: 0.004 });
  const fila = new THREE.InstancedMesh(barra, m.dourado, riscos);
  const matriz = new THREE.Matrix4();
  for (let i = 0; i < riscos; i++) {
    const t = (i / (riscos - 1)) * 2 - 1;
    matriz.makeScale(0.45 + 0.55 * Math.sqrt(1 - t * t * 0.95), 1, 1).setPosition(0, t * ALTURA * 0.38, 0.226);
    fila.setMatrixAt(i, matriz);
  }
  g.add(fila);
  return g;
}

function botoes(m: Materiais): THREE.InstancedMesh {
  const [colunas, linhas] = [4, 18];
  const forma = new THREE.CylinderGeometry(0.0155, 0.0175, 0.026, 18).rotateX(Math.PI / 2);
  const fila = new THREE.InstancedMesh(forma, m.marfim, colunas * linhas);
  const matriz = new THREE.Matrix4();
  for (let c = 0; c < colunas; c++) {
    for (let l = 0; l < linhas; l++) {
      matriz.makeTranslation((c - 1.5) * 0.052, (l - (linhas - 1) / 2) * 0.092 + c * 0.03, 0.232);
      fila.setMatrixAt(c * linhas + l, matriz);
    }
  }
  fila.castShadow = true;
  return fila;
}

export function criarFole(m: Materiais): Fole {
  const grupo = new THREE.Group();
  const corpo = new THREE.Group();
  corpo.position.y = ALTURA / 2 + 0.03;
  grupo.add(corpo);

  const forma = [0, 1, 2].map((i) => chapa([LARGURA_FOLHA - 0.006, ALTURA, ESPESSURA], { canto: 0.004, desloca: i * 0.31 }));
  const folhas: THREE.Mesh[] = [];
  const totalDobras = LADOS.length * (FOLHAS_POR_LADO + 1);
  const pino = new THREE.CylinderGeometry(ESPESSURA / 2.1, ESPESSURA / 2.1, ALTURA, 10);
  const pinos = new THREE.InstancedMesh(pino, m.metalEscuro, totalDobras);
  const dobradicas = new THREE.InstancedMesh(chapa([0.022, 0.08, 0.03], { canto: 0.005 }), m.metal, totalDobras * 3);
  const cantos = new THREE.InstancedMesh(chapa([0.05, 0.07, 0.03], { canto: 0.008 }), m.dourado, totalDobras * 2);
  for (const fila of [pinos, dobradicas, cantos]) {
    fila.frustumCulled = false;
    fila.castShadow = true;
    corpo.add(fila);
  }

  const caixas = LADOS.map((lado) => {
    const caixa = new THREE.Group();
    const madeira = peca([0.3, ALTURA * 1.02, 0.44], [0, 0, 0], m.laca, { canto: 0.035 });
    const enfeites = new THREE.Group();
    if (lado < 0) enfeites.add(teclado(m), grade(m));
    else enfeites.add(botoes(m));
    caixa.add(madeira, enfeites);
    corpo.add(caixa);
    for (let i = 0; i < FOLHAS_POR_LADO; i++) {
      const folha = new THREE.Mesh(forma[(i + (lado > 0 ? 1 : 0)) % 3], m.folha);
      folha.castShadow = folha.receiveShadow = true;
      folhas.push(folha);
      corpo.add(folha);
    }
    return { caixa, madeira, enfeites };
  });

  const matriz = new THREE.Matrix4();
  const giroLeque = new THREE.Quaternion();
  const tamanho = new THREE.Vector3();

  function aplicar(e: EstadoCena) {
    const [sen, meio] = [Math.sin((e.theta * Math.PI) / 180), (LARGURA_FOLHA * Math.sin((e.theta * Math.PI) / 180)) / 2];
    // Como acordeão, o miolo fica centrado; como porta, a folha corre no trilho z = 0.
    const recuo = -meio * (1 - e.ancora) * (1 - e.madeira);
    const meiaLargura = Math.abs(dobrarLado(e.theta, e.ancora, -1).pontaDeFora) || 1;
    m.folha.controles.uMadeira.value = e.madeira;
    m.folha.controles.uAlcance.value = meiaLargura * e.escala;

    // Leque: em cima abre mais que embaixo, girando em torno do centro.
    const emLeque = (x: number) => ((-x / meiaLargura) * e.leque * Math.PI) / 360;
    const queda = (x: number) => -Math.abs(Math.sin(emLeque(x))) * Math.abs(x) * 0.5;

    let d = 0;
    LADOS.forEach((lado, l) => {
      const { folhas: posicoes, dobras, pontaDeFora } = dobrarLado(e.theta, e.ancora, lado);
      posicoes.forEach((f, i) => {
        const folha = folhas[l * FOLHAS_POR_LADO + i];
        folha.position.set(f.x, queda(f.x), f.z + recuo);
        folha.rotation.set(0, f.giro, emLeque(f.x), 'ZYX');
      });
      dobras.forEach((dobra) => {
        giroLeque.setFromAxisAngle(eixoZ, emLeque(dobra.x));
        vetor.set(dobra.x, queda(dobra.x), dobra.z + recuo);
        pinos.setMatrixAt(d, matriz.compose(vetor, giroLeque, tamanho.set(1, 1, 1)));
        [-0.42, 0, 0.42].forEach((h, k) => {
          const v = e.madeira * (sen > 0.05 ? 1 : sen / 0.05);
          vetor.set(0, h * ALTURA, 0).applyQuaternion(giroLeque).add(new THREE.Vector3(dobra.x, queda(dobra.x), dobra.z + recuo));
          dobradicas.setMatrixAt(d * 3 + k, matriz.compose(vetor, giroLeque, tamanho.setScalar(Math.max(v, 0.001))));
        });
        [-0.49, 0.49].forEach((h, k) => {
          vetor.set(0, h * ALTURA, 0).applyQuaternion(giroLeque).add(new THREE.Vector3(dobra.x, queda(dobra.x), dobra.z + recuo));
          cantos.setMatrixAt(d * 2 + k, matriz.compose(vetor, giroLeque, tamanho.setScalar(Math.max(e.enfeites, 0.001))));
        });
        d++;
      });
      const { caixa, madeira, enfeites } = caixas[l];
      const largura = 0.06 + 0.24 * e.enfeites;
      madeira.scale.set(largura / 0.3, 1, 0.5 + 0.5 * e.enfeites);
      caixa.position.set(pontaDeFora + lado * (largura / 2 + 0.004), queda(pontaDeFora), recuo + meio * (1 - e.madeira));
      caixa.rotation.z = emLeque(pontaDeFora);
      enfeites.visible = e.enfeites > 0.02;
      enfeites.scale.set(e.enfeites || 0.001, 0.9 + 0.1 * e.enfeites, e.enfeites || 0.001);
    });
    for (const fila of [pinos, dobradicas, cantos]) fila.instanceMatrix.needsUpdate = true;
    pinos.material = e.madeira > 0.5 ? m.metalEscuro : m.escuro;

    grupo.scale.setScalar(e.escala);
    // Pequeno, o acordeão flutua na altura dos olhos; grande, encosta no piso.
    grupo.position.set(0, (1.22 - (ALTURA / 2 + 0.03) * e.escala) * Math.min(1, (1 - e.escala) / 0.22), e.z);
    grupo.rotation.set(0, e.giro, e.giro * 0.12);
  }

  return { grupo, aplicar, folhas };
}
