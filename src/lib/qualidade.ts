// Qualidade adaptativa: sobe a resolução quando sobra fôlego e desce quando os quadros pesam.

export const NIVEIS = [1, 1.25, 1.5, 1.75, 2];

export type Qualidade = { nivel: number; media: number; lentos: number; folgados: number };

export const qualidadeInicial = (nivel: number): Qualidade => ({ nivel, media: 16.7, lentos: 0, folgados: 0 });

/**
 * Recebe o tempo do quadro e devolve o novo estado. Desce um nível depois de ~0,7 s
 * pesado (média > 24 ms) e sobe depois de ~4 s folgado (média < 13 ms), até `maximo`.
 */
export function ajustarQualidade(q: Qualidade, dtMs: number, maximo: number): Qualidade {
  const media = q.media + (Math.min(dtMs, 100) - q.media) * 0.1;
  let { nivel, lentos, folgados } = q;
  lentos = media > 24 ? lentos + 1 : 0;
  folgados = media < 13 ? folgados + 1 : 0;
  if (lentos > 40 && nivel > 0) return { nivel: nivel - 1, media: 16.7, lentos: 0, folgados: 0 };
  if (folgados > 240 && nivel < maximo) return { nivel: nivel + 1, media, lentos: 0, folgados: 0 };
  if (nivel > maximo) nivel = maximo;
  return { nivel, media, lentos, folgados };
}

/** O maior nível que a tela aproveita (não adianta passar do devicePixelRatio). */
export function nivelMaximo(devicePixelRatio: number, teto: number): number {
  const limite = Math.min(devicePixelRatio, teto);
  let m = 0;
  NIVEIS.forEach((v, i) => {
    if (v <= limite + 1e-6) m = i;
  });
  return m;
}
