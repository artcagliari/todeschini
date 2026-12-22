// Qual seção está sendo lida e para que lado foi o gesto (sem DOM, testado).

export type Faixa = { id: string; topo: number };

/** A seção lida é a última cujo topo já passou da linha de leitura. */
export function secaoLida(faixas: Faixa[], linha: number): string | null {
  let atual: string | null = null;
  for (const { id, topo } of faixas) if (topo <= linha) atual = id;
  return atual;
}

/** Arrasto para o lado: 1 avança, -1 volta, 0 foi rolagem ou toque. */
export function direcaoDoGesto(dx: number, dy: number, minimo = 44): -1 | 0 | 1 {
  if (Math.abs(dx) < minimo || Math.abs(dx) < Math.abs(dy) * 1.3) return 0;
  return dx < 0 ? 1 : -1;
}
