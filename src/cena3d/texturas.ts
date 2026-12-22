// Texturas da skill texturas-chatgpt e o estúdio que ilumina a cena.
import * as THREE from 'three';

export type NomeTextura = 'nogueira' | 'linho' | 'metal' | 'piso' | 'reboco';
export type Trio = { cor: THREE.Texture; normal: THREE.Texture; aspereza: THREE.Texture };

/** Tamanho real que cada imagem cobre, em metros. As geometrias têm UV em metros. */
const METROS: Record<NomeTextura, number> = { nogueira: 0.88, linho: 0.11, metal: 0.18, piso: 1.4, reboco: 1.8 };

const carregador = new THREE.TextureLoader();

async function carregar(nome: NomeTextura, tipo: keyof Trio, nitidez: number): Promise<THREE.Texture> {
  const t = await carregador.loadAsync(`/3d/texturas/${nome}-${tipo}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(1 / METROS[nome]);
  t.anisotropy = nitidez;
  if (tipo === 'cor') t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function carregarTexturas(nitidez: number): Promise<Record<NomeTextura, Trio>> {
  const nomes = Object.keys(METROS) as NomeTextura[];
  const trios = await Promise.all(
    nomes.map(async (nome): Promise<[NomeTextura, Trio]> => {
      const [cor, normal, aspereza] = await Promise.all([
        carregar(nome, 'cor', nitidez),
        carregar(nome, 'normal', nitidez),
        carregar(nome, 'aspereza', 2),
      ]);
      return [nome, { cor, normal, aspereza }];
    }),
  );
  return Object.fromEntries(trios) as Record<NomeTextura, Trio>;
}

/** Posição e meia largura de cada faixa no panorama, de 0 a 1. */
const FAIXAS = [[0.045, 0.0048], [0.572, 0.0048]] as const;

/**
 * Panorama de estúdio vira luz ambiente. O .jpg para no branco 255, então as partes
 * claras são esticadas: é o que faz o alto brilho parecer verniz e não plástico.
 */
export async function carregarEstudio(renderer: THREE.WebGLRenderer): Promise<THREE.Texture> {
  const imagem = await new THREE.ImageLoader().loadAsync('/3d/estudio.jpg');
  const largura = 1024;
  const altura = 512;
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  const ctx = tela.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imagem, 0, 0, largura, altura);
  // Duas luzes verticais de estúdio bem onde as portas dobradas olham: é o risco de luz do alto brilho.
  for (const [u, largo] of FAIXAS) {
    const faixa = ctx.createLinearGradient((u - largo) * largura, 0, (u + largo) * largura, 0);
    [[0, 0], [0.35, 0.74], [0.65, 0.74], [1, 0]].forEach(([p, a]) => faixa.addColorStop(p, `rgb(255 246 234 / ${a})`));
    ctx.fillStyle = faixa;
    ctx.fillRect((u - largo) * largura, altura * 0.2, largo * 2 * largura, altura * 0.4);
  }
  const px = ctx.getImageData(0, 0, largura, altura).data;
  const luz = new Float32Array(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const de = (y * largura + x) * 4;
      const para = ((altura - 1 - y) * largura + x) * 4;
      const [r, g, b] = [0, 1, 2].map((c) => (px[de + c] / 255) ** 2.2);
      const forca = 1 + 9 * Math.max(r, g, b) ** 3;
      luz[para] = r * forca;
      luz[para + 1] = g * forca;
      luz[para + 2] = b * forca;
      luz[para + 3] = 1;
    }
  }
  const mapa = new THREE.DataTexture(luz, largura, altura, THREE.RGBAFormat, THREE.FloatType);
  mapa.mapping = THREE.EquirectangularReflectionMapping;
  mapa.magFilter = mapa.minFilter = THREE.LinearFilter;
  mapa.needsUpdate = true;
  const gerador = new THREE.PMREMGenerator(renderer);
  const ambiente = gerador.fromEquirectangular(mapa).texture;
  gerador.dispose();
  mapa.dispose();
  return ambiente;
}

/** Degradê branco → nada, usado no halo das fitas de luz e nas sombras de contato. */
export function degrade(tipo: 'halo' | 'contato'): THREE.Texture {
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = 128;
  const ctx = tela.getContext('2d')!;
  const dados = ctx.createImageData(256, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 256; x++) {
      const u = x / 255;
      const v = y / 127;
      const pontas = Math.min(1, Math.min(u, 1 - u) / (tipo === 'halo' ? 0.16 : 0.1));
      const lado = pontas * pontas * (3 - 2 * pontas);
      const queda = tipo === 'halo' ? Math.exp(-v * 5.5) * (1 - v) ** 1.5 : Math.sin(Math.PI * v) ** 1.4;
      dados.data.set([255, 255, 255, Math.round(255 * lado * queda)], (y * 256 + x) * 4);
    }
  }
  ctx.putImageData(dados, 0, 0);
  const t = new THREE.CanvasTexture(tela);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
