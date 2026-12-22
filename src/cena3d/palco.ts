// O 3D da página em tela larga: a rolagem conta a história, o mouse acende as luzes.
import { CLOSET, estadoEm, pontoDoTrilho, type EstadoCena, type NomeRoteiro } from '../lib/roteiro';
import { aoMudarCor, escolha } from '../ui/cores';
import { criarCena, type Cena } from './cena';

const PARADO: Record<NomeRoteiro, EstadoCena> = {
  historia: { ...CLOSET, camZ: 7, desvio: 0.22 },
  cores: estadoEm('cores', 0.4),
  contato: { ...CLOSET, luz: 1, camZ: 6.6, desvio: 0.2 },
};

export async function iniciarPalco(tela: HTMLCanvasElement) {
  const cena: Cena = await criarCena(tela);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const trilhos = [...document.querySelectorAll<HTMLElement>('[data-roteiro]')];
  const botaoGavetas = document.getElementById('abre-gavetas') as HTMLButtonElement;
  const placar = new URLSearchParams(location.search).has('diagnostico') ? criarPlacar() : null;

  let ativo: NomeRoteiro | null = null;
  let ponto = 0;
  let sujo = true;
  let rodando = 0;
  let antes = 0;
  let janela = innerHeight;

  const naTela = () => trilhos.find((t) => {
    const r = t.getBoundingClientRect();
    return r.bottom > 0 && r.top < janela;
  });

  function quadro(agora: number) {
    rodando = 0;
    const trilho = naTela();
    if (!trilho || document.hidden) {
      antes = 0;
      return;
    }
    const dt = antes ? Math.min((agora - antes) / 1000, 0.1) : 1 / 60;
    antes = agora;
    const nome = trilho.dataset.roteiro as NomeRoteiro;
    const caixa = trilho.getBoundingClientRect();
    const alvo = pontoDoTrilho(caixa.top, caixa.height, janela);
    if (nome !== ativo) {
      ativo = nome;
      ponto = alvo;
      fecharGavetas();
    }
    // Suaviza o ponto da rolagem, e não a cena: assim ela nunca passa por uma pose errada.
    ponto += (alvo - ponto) * (1 - Math.exp(-dt / 0.11));
    const andando = Math.abs(alvo - ponto) > 0.0002;
    if (!andando) ponto = alvo;
    const mexendo = cena.desenhar(calmo.matches ? PARADO[nome] : estadoEm(nome, ponto), dt);
    placar?.(cena.diagnostico());
    if (andando || mexendo || sujo) {
      sujo = false;
      acordar();
    } else antes = 0;
  }
  function acordar() {
    rodando ||= requestAnimationFrame(quadro);
  }
  const mexeu = () => {
    sujo = true;
    acordar();
  };

  const medir = () => {
    janela = innerHeight;
    cena.medir(tela.clientWidth, tela.clientHeight);
    mexeu();
  };
  new ResizeObserver(medir).observe(tela);

  const lugar = (e: PointerEvent | MouseEvent) => [(e.clientX / tela.clientWidth) * 2 - 1, 1 - (e.clientY / tela.clientHeight) * 2] as const;
  /** Só conta quando o ponteiro está no 3D, não num cartão nem numa seção opaca. */
  const noFundo = (alvo: EventTarget | null) => alvo instanceof Element && !!alvo.closest('.trilho') && !alvo.closest('.vidro, a, button, label');
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' && !noFundo(e.target)) return;
    const [x, y] = lugar(e);
    const dentro = e.target instanceof Element && !!e.target.closest('.trilho');
    cena.apontar(x, dentro ? y : null);
    document.documentElement.classList.toggle('na-gaveta', noFundo(e.target) && cena.gavetaEm(x, y) >= 0);
    acordar();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    cena.apontar(0, null);
    acordar();
  });

  let abertas = false;
  const marcarBotao = (sim: boolean) => {
    abertas = sim;
    botaoGavetas.textContent = sim ? 'Fechar as gavetas' : 'Abrir as gavetas';
    botaoGavetas.setAttribute('aria-pressed', String(sim));
  };
  function fecharGavetas() {
    cena.fecharGavetas();
    marcarBotao(false);
  }
  addEventListener('click', (e) => {
    if (!noFundo(e.target)) return;
    const i = cena.gavetaEm(...lugar(e));
    if (i >= 0) marcarBotao(cena.alternarGaveta(i));
    else fecharGavetas();
    acordar();
  });
  botaoGavetas.addEventListener('click', () => {
    marcarBotao(!abertas);
    cena.abrirTodas(abertas);
    acordar();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && abertas) {
      fecharGavetas();
      acordar();
    }
  });

  let rolagem = scrollY;
  addEventListener('scroll', () => {
    // Rolou de verdade: a câmera volta para a história.
    if (abertas && Math.abs(scrollY - rolagem) > 160) fecharGavetas();
    if (!abertas) rolagem = scrollY;
    acordar();
  }, { passive: true });
  addEventListener('visibilitychange', acordar);
  calmo.addEventListener('change', mexeu);
  aoMudarCor(() => {
    cena.pintar(escolha.hex, escolha.acabamento);
    mexeu();
  });
  cena.pintar(escolha.hex, escolha.acabamento);
  medir();
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('cena-pronta')));
}

/** `?diagnostico` mostra resolução, tempo de quadro e peso da cena. */
function criarPlacar() {
  const caixa = document.createElement('pre');
  caixa.style.cssText = 'position:fixed;z-index:80;left:1rem;bottom:1rem;margin:0;padding:.6rem .8rem;background:#000c;color:#9f9;font:12px/1.4 monospace;pointer-events:none';
  document.body.append(caixa);
  return (dados: Record<string, number>) => {
    caixa.textContent = Object.entries(dados).map(([k, v]) => `${k}: ${v}`).join('\n');
  };
}
