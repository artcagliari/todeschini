// O fole como conta pura: 12 folhas articuladas que servem de acordeão e de porta.
// theta é o ângulo de cada folha em relação à parede: 0 = parede lisa, 90 = toda recolhida.

export const FOLHAS_POR_LADO = 6;
export const LARGURA_FOLHA = 1 / 3;
export const MEIA_ABERTURA = FOLHAS_POR_LADO * LARGURA_FOLHA;

export type Folha = { x: number; z: number; giro: number };
export type Dobra = { x: number; z: number };
export type Lado = { folhas: Folha[]; dobras: Dobra[]; pontaDeFora: number };

const rad = (graus: number) => (graus * Math.PI) / 180;

/**
 * Posição das folhas de um lado (-1 esquerda, 1 direita).
 * ancora 0: o fole fica preso no centro, como um acordeão nas mãos.
 * ancora 1: fica preso no batente e se recolhe para fora, como porta.
 */
export function dobrarLado(thetaGraus: number, ancora: number, lado: -1 | 1): Lado {
  const theta = rad(Math.min(Math.max(thetaGraus, 0), 89));
  const passo = LARGURA_FOLHA * Math.cos(theta);
  const fundura = LARGURA_FOLHA * Math.sin(theta);
  const noCentro = -FOLHAS_POR_LADO * passo;
  const inicio = noCentro + (-MEIA_ABERTURA - noCentro) * ancora;

  const dobras: Dobra[] = [];
  for (let i = 0; i <= FOLHAS_POR_LADO; i++) {
    dobras.push({ x: -lado * (inicio + i * passo), z: i % 2 ? fundura : 0 });
  }
  const folhas: Folha[] = [];
  for (let i = 0; i < FOLHAS_POR_LADO; i++) {
    const a = dobras[i];
    const b = dobras[i + 1];
    folhas.push({
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      giro: (i % 2 ? 1 : -1) * -lado * theta,
    });
  }
  return { folhas, dobras, pontaDeFora: dobras[0].x };
}

/** Vão livre no meio, em metros: o quanto do closet já aparece. */
export function vaoLivre(thetaGraus: number, ancora: number): number {
  const { dobras } = dobrarLado(thetaGraus, ancora, -1);
  return Math.max(0, -2 * dobras[FOLHAS_POR_LADO].x);
}
