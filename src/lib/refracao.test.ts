import { describe, expect, it } from 'vitest';
import { curvaDaBorda, mapaDeRefracao } from './refracao';

describe('refração do vidro líquido', () => {
  it('não mexe no meio e puxa para dentro nas bordas', () => {
    expect(curvaDaBorda(0.5)).toBe(0);
    expect(curvaDaBorda(0.01)).toBeGreaterThan(0.9);
    expect(curvaDaBorda(0.99)).toBeLessThan(-0.9);
  });

  it('gera mapa RGBA com 128 no centro e bordas opostas', () => {
    const lado = 64;
    const px = mapaDeRefracao(lado);
    expect(px.length).toBe(lado * lado * 4);
    const meio = ((lado / 2) * lado + lado / 2) * 4;
    expect(px[meio]).toBe(128);
    expect(px[meio + 1]).toBe(128);
    const esquerda = ((lado / 2) * lado) * 4;
    const direita = ((lado / 2) * lado + lado - 1) * 4;
    expect(px[esquerda]).toBeGreaterThan(220);
    expect(px[direita]).toBeLessThan(36);
  });
});
