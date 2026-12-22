// O roteiro do 3D: cada ponto da rolagem vira um estado da cena (sem DOM, testado).

export type EstadoCena = {
  /** ângulo das folhas, em graus */
  theta: number;
  /** abertura em leque do acordeão, em graus */
  leque: number;
  escala: number;
  z: number;
  giro: number;
  /** 0 tecido do fole, 1 nogueira */
  madeira: number;
  /** teclas, botões e cantoneiras do acordeão */
  enfeites: number;
  ancora: number;
  luz: number;
  /** 0 madeira, 1 cor da LifeColors */
  pintura: number;
  /** força dos reflexos do estúdio */
  estudio: number;
  /** luz principal da sala */
  chave: number;
  camX: number;
  camY: number;
  camZ: number;
  alvoX: number;
  alvoY: number;
  /** empurra a cena para a direita (+) ou esquerda (-), em fração da largura */
  desvio: number;
};

export type Quadro = [ponto: number, estado: Partial<EstadoCena>];

const FOLE: EstadoCena = {
  theta: 58, leque: 7, escala: 0.62, z: 1.7, giro: -0.24, madeira: 0, enfeites: 1, ancora: 0,
  luz: 0, pintura: 0, estudio: 0.75, chave: 1,
  camX: 0, camY: 1.28, camZ: 5.5, alvoX: 0, alvoY: 1.2, desvio: 0.2,
};

/** Closet pronto, com as portas recolhidas. É também o quadro parado de quem reduz movimento. */
export const CLOSET: EstadoCena = {
  ...FOLE, theta: 79, leque: 0, escala: 1, z: 0, giro: 0, madeira: 1, enfeites: 0, ancora: 1,
  luz: 0.45, estudio: 0.5, chave: 0.55, camZ: 5, alvoY: 1.16, desvio: 0,
};

const HISTORIA: Quadro[] = [
  [0, FOLE],
  [0.19, { theta: 37, leque: 13, giro: -0.08, desvio: 0.13 }],
  [0.35, { theta: 63, leque: -7, giro: 0.16, desvio: 0.15 }],
  [0.46, { theta: 40, leque: 0, giro: 0.04, escala: 0.78, z: 0.9, madeira: 0.25, enfeites: 0, desvio: 0.08 }],
  [0.57, { theta: 15, giro: 0, escala: 1, z: 0, madeira: 1, desvio: 0 }],
  [0.65, { theta: 1.2, camZ: 5.2 }],
  // Com as folhas lisas, trocar o ponto de apoio não move nada na tela.
  [0.651, { ancora: 1 }],
  [0.88, { theta: 79, luz: 0.6, estudio: 0.5, chave: 0.55, camZ: 5, desvio: 0.06 }],
  [1, { camZ: 5.35, alvoY: 1.14, desvio: 0.13 }],
];

const CORES: Quadro[] = [
  [0, { ...CLOSET, theta: 56, luz: 0.8, pintura: 1, estudio: 1.1, chave: 0.5, camX: -1.15, camZ: 5, desvio: -0.15 }],
  [1, { camX: 0.55, theta: 48 }],
];

const CONTATO: Quadro[] = [
  [0, { ...CLOSET, theta: 60, luz: 0.7, camZ: 5.9, desvio: 0.15 }],
  [1, { theta: 79, luz: 1, camZ: 5.5 }],
];

export const ROTEIROS = { historia: HISTORIA, cores: CORES, contato: CONTATO } as const;
export type NomeRoteiro = keyof typeof ROTEIROS;

export const prender = (v: number, min = 0, max = 1) => Math.min(Math.max(v, min), max);
export const suave = (t: number) => t * t * (3 - 2 * t);

/** Estado da cena em um ponto 0..1 do roteiro. */
export function estadoEm(nome: NomeRoteiro, ponto: number): EstadoCena {
  const quadros = ROTEIROS[nome];
  const p = prender(ponto);
  let antes = { ...(quadros[0][1] as EstadoCena) };
  for (let i = 1; i < quadros.length; i++) {
    const depois = { ...antes, ...quadros[i][1] };
    const [inicio] = quadros[i - 1];
    const [fim] = quadros[i];
    if (p <= fim) {
      const t = suave((p - inicio) / (fim - inicio));
      const saida = { ...antes };
      for (const chave of Object.keys(antes) as (keyof EstadoCena)[]) {
        saida[chave] = antes[chave] + (depois[chave] - antes[chave]) * t;
      }
      return saida;
    }
    antes = depois;
  }
  return antes;
}

/** Legenda da história em cada ponto da rolagem (índice em data-legenda). */
export function legendaEm(ponto: number): number {
  if (ponto < 0.24) return 0;
  if (ponto < 0.48) return 1;
  if (ponto < 0.76) return 2;
  return 3;
}

/** Quanto um trilho alto já rolou, de 0 a 1. */
export function pontoDoTrilho(topo: number, altura: number, janela: number): number {
  const curso = altura - janela;
  return curso <= 0 ? 0 : prender(-topo / curso);
}

/**
 * Distância extra da câmera em tela estreita. O closet tem 4,4 m de frente:
 * em tela em pé não cabe inteiro sem afastar.
 */
export function afastamento(aspecto: number): number {
  return prender(1.5 / Math.max(aspecto, 0.3), 1, 1.75);
}
