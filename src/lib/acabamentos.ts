// LifeColors: cor e acabamento viram parâmetros de material (sem DOM, testado).

export type NomeAcabamento = 'fosco' | 'acetinado' | 'metalizado' | 'brilho';

export type Acabamento = {
  nome: string;
  descricao: string;
  aspereza: number;
  metal: number;
  verniz: number;
  asperezaVerniz: number;
  /** força do grão metálico, 0 = nenhum */
  grao: number;
};

export const ACABAMENTOS: Record<NomeAcabamento, Acabamento> = {
  fosco: { nome: 'Fosco', descricao: 'A luz se espalha e a cor fica igual de qualquer lado.', aspereza: 0.92, metal: 0, verniz: 0.001, asperezaVerniz: 1, grao: 0 },
  acetinado: { nome: 'Acetinado', descricao: 'Um brilho macio, que acompanha a luz sem espelhar.', aspereza: 0.44, metal: 0, verniz: 0.25, asperezaVerniz: 0.42, grao: 0 },
  metalizado: { nome: 'Metalizado', descricao: 'A cor clareia e escurece conforme você anda.', aspereza: 0.4, metal: 0.62, verniz: 0.35, asperezaVerniz: 0.25, grao: 1 },
  brilho: { nome: 'Alto brilho', descricao: 'A porta vira espelho e devolve o ambiente.', aspereza: 0.2, metal: 0, verniz: 1, asperezaVerniz: 0.025, grao: 0 },
};

export type Cor = { nome: string; hex: string };

/** Lacas de linha. O tom foi amostrado do portfólio oficial 2026 (p. 12): aproximação de tela. */
export const CORES: Cor[] = [
  { nome: 'Petróleo', hex: '#2f3b49' },
  { nome: 'Hera', hex: '#5b6952' },
  { nome: 'Oliva', hex: '#b9c2af' },
  { nome: 'Ocean', hex: '#9cb4be' },
  { nome: 'Areia', hex: '#d5d2cd' },
  { nome: 'Vita', hex: '#b27350' },
  { nome: 'Cerâmica', hex: '#8f593f' },
  { nome: 'Cacau', hex: '#2d1f14' },
];

export const ehHex = (texto: string) => /^#[0-9a-f]{6}$/i.test(texto);

/** Nome para mostrar e mandar no WhatsApp. Nunca inventa código NCS. */
export function nomeDaCor(hex: string): string {
  return CORES.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.nome ?? `cor livre ${hex.toUpperCase()}`;
}
