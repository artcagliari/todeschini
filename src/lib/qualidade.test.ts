import { describe, expect, it } from 'vitest';
import { ajustarQualidade, nivelMaximo, NIVEIS, qualidadeInicial } from './qualidade';

const rodar = (nivel: number, dt: number, quadros: number, maximo = 4) => {
  let q = qualidadeInicial(nivel);
  for (let i = 0; i < quadros; i++) q = ajustarQualidade(q, dt, maximo);
  return q;
};

describe('qualidade adaptativa', () => {
  it('desce quando os quadros pesam', () => {
    expect(rodar(3, 40, 80).nivel).toBeLessThan(3);
  });
  it('sobe devagar quando sobra fôlego, sem passar do máximo', () => {
    expect(rodar(1, 8, 300).nivel).toBe(2);
    expect(rodar(2, 8, 3000, 2).nivel).toBe(2);
  });
  it('fica parado no meio-termo', () => {
    expect(rodar(2, 17, 500).nivel).toBe(2);
  });
  it('máximo segue a tela', () => {
    expect(NIVEIS[nivelMaximo(2, 2)]).toBe(2);
    expect(NIVEIS[nivelMaximo(3, 1.75)]).toBe(1.75);
    expect(NIVEIS[nivelMaximo(1, 2)]).toBe(1);
  });
});
