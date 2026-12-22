// Vidro líquido: gera o mapa de refração e liga o filtro SVG só no Chromium.
import { mapaDeRefracao } from '../lib/refracao';

function aceitaRefracao(): boolean {
  const marcas = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  return !!marcas?.some((m) => /Chromium|Google Chrome|Microsoft Edge/.test(m.brand));
}

export function ligarVidro() {
  const lado = 128;
  const tela = document.createElement('canvas');
  tela.width = tela.height = lado;
  const ctx = tela.getContext('2d');
  const imagem = document.getElementById('mapa-vidro');
  if (!ctx || !imagem) return;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(mapaDeRefracao(lado)), lado, lado), 0, 0);
  imagem.setAttribute('href', tela.toDataURL('image/png'));
  if (aceitaRefracao() && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
    document.documentElement.classList.add('refracao');
  }
}
