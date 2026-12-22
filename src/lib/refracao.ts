// Mapa de deslocamento do vidro líquido (sem DOM, testado no Node).
// Canal R desloca em x e G em y. 128 = parado. Perto da borda o vidro "puxa"
// o fundo para dentro, como a borda grossa de uma lente.

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Quanto a borda curva a luz em uma posição 0..1 do eixo (positivo = puxa para dentro). */
export function curvaDaBorda(p: number, largura = 0.22): number {
  const esquerda = 1 - suave(0, largura, p);
  const direita = 1 - suave(0, largura, 1 - p);
  return esquerda * esquerda - direita * direita;
}

/** Gera os pixels RGBA (lado x lado) do mapa de refração. */
export function mapaDeRefracao(lado = 128, largura = 0.22): Uint8ClampedArray {
  const px = new Uint8ClampedArray(lado * lado * 4);
  for (let y = 0; y < lado; y++) {
    const fy = curvaDaBorda((y + 0.5) / lado, largura);
    for (let x = 0; x < lado; x++) {
      const fx = curvaDaBorda((x + 0.5) / lado, largura);
      const i = (y * lado + x) * 4;
      px[i] = Math.round(128 + fx * 127);
      px[i + 1] = Math.round(128 + fy * 127);
      px[i + 2] = 128;
      px[i + 3] = 255;
    }
  }
  return px;
}
