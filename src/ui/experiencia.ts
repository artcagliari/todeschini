// O 3D do celular: só carrega no toque, abre em tela cheia e sai com X, Esc ou voltar.
import type { Cena } from '../cena3d/cena';
import { estadoEm } from '../lib/roteiro';
import { aoMudarCor, escolha } from './cores';

type Modo = 'historia' | 'cores';

export function ligarExperiencia() {
  const janela = document.getElementById('experiencia') as HTMLDialogElement;
  const tela = janela.querySelector('canvas')!;
  const aviso = janela.querySelector<HTMLElement>('.experiencia__estado')!;
  const regua = janela.querySelector<HTMLInputElement>('#ponto-fole')!;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let cena: Cena | null = null;
  let montando: Promise<void> | null = null;
  let modo: Modo = 'historia';
  let ponto = 0;
  let alvo = 0;
  let sozinho = false;
  let rodando = 0;
  let antes = 0;

  function quadro(agora: number) {
    rodando = 0;
    if (!janela.open || !cena || document.hidden) {
      antes = 0;
      return;
    }
    const dt = antes ? Math.min((agora - antes) / 1000, 0.1) : 1 / 60;
    antes = agora;
    if (sozinho) {
      alvo = Math.min(1, alvo + dt / 7);
      if (alvo === 1) sozinho = false;
    }
    ponto += (alvo - ponto) * (1 - Math.exp(-dt / 0.1));
    const andando = Math.abs(alvo - ponto) > 0.0004;
    if (!andando) ponto = alvo;
    if (modo === 'historia' && document.activeElement !== regua) regua.value = String(Math.round(ponto * 100));
    const mexendo = cena.desenhar(modo === 'cores' ? estadoEm('cores', 0.5) : estadoEm('historia', ponto), dt);
    if (sozinho || andando || mexendo) acordar();
    else antes = 0;
  }
  function acordar() {
    rodando ||= requestAnimationFrame(quadro);
  }

  async function montar() {
    const { criarCena } = await import('../cena3d/cena');
    cena = await criarCena(tela, { leve: true });
    cena.pintar(escolha.hex, escolha.acabamento);
    new ResizeObserver(() => {
      if (!tela.clientWidth) return;
      cena!.medir(tela.clientWidth, tela.clientHeight);
      // Dois quadros: o primeiro ajusta o tamanho, o segundo assenta as luzes.
      acordar();
    }).observe(tela);
    cena.medir(tela.clientWidth, tela.clientHeight);
    aoMudarCor(() => {
      cena!.pintar(escolha.hex, escolha.acabamento);
      acordar();
    });
  }

  function trocar(novo: Modo) {
    modo = novo;
    janela.querySelectorAll<HTMLButtonElement>('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === novo)));
    janela.querySelectorAll<HTMLElement>('[data-painel]').forEach((p) => { p.hidden = p.dataset.painel !== novo; });
    cena?.fecharGavetas();
    acordar();
  }

  async function abrir(novo: Modo) {
    janela.showModal();
    history.pushState({ experiencia: true }, '');
    trocar(novo);
    aviso.textContent = 'Montando o closet…';
    aviso.style.opacity = '1';
    try {
      montando ??= montar();
      await montando;
    } catch (erro) {
      montando = null;
      console.error(erro);
      aviso.textContent = 'O 3D não abriu neste aparelho. As imagens da página mostram o mesmo closet.';
      return;
    }
    aviso.style.opacity = '0';
    ponto = alvo = calmo.matches ? 1 : 0;
    sozinho = novo === 'historia' && !calmo.matches;
    acordar();
  }

  document.querySelectorAll<HTMLElement>('[data-experiencia]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.experiencia as Modo)));
  janela.querySelectorAll<HTMLElement>('[data-modo]').forEach((b) => b.addEventListener('click', () => trocar(b.dataset.modo as Modo)));
  janela.querySelector('[data-fecha]')!.addEventListener('click', () => janela.close());
  janela.addEventListener('close', () => {
    sozinho = false;
    if (history.state?.experiencia) history.back();
  });
  addEventListener('popstate', () => { if (janela.open) janela.close(); });

  regua.addEventListener('input', () => {
    sozinho = false;
    alvo = Number(regua.value) / 100;
    cena?.fecharGavetas();
    acordar();
  });

  // Arrastar na cena abre o fole; toque curto abre a gaveta; as luzes seguem o dedo.
  let toque: { x: number; y: number; ponto: number; andou: boolean } | null = null;
  const lugar = (e: PointerEvent) => {
    const r = tela.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2] as const;
  };
  tela.addEventListener('pointerdown', (e) => {
    tela.setPointerCapture(e.pointerId);
    toque = { x: e.clientX, y: e.clientY, ponto: alvo, andou: false };
    cena?.apontar(...lugar(e));
    acordar();
  });
  tela.addEventListener('pointermove', (e) => {
    cena?.apontar(...lugar(e));
    if (toque) {
      const dx = e.clientX - toque.x;
      if (Math.hypot(dx, e.clientY - toque.y) > 10) toque.andou = true;
      if (toque.andou && modo === 'historia' && toque.ponto < 0.97) {
        sozinho = false;
        alvo = Math.min(1, Math.max(0, toque.ponto + dx / tela.clientWidth));
      }
    }
    acordar();
  });
  const soltar = (e: PointerEvent) => {
    if (toque && !toque.andou && e.type === 'pointerup' && cena) {
      const i = cena.gavetaEm(...lugar(e));
      if (i >= 0) cena.alternarGaveta(i);
      else cena.fecharGavetas();
    }
    toque = null;
    if (e.pointerType !== 'mouse') cena?.apontar(0, null);
    acordar();
  };
  tela.addEventListener('pointerup', soltar);
  tela.addEventListener('pointercancel', soltar);
}
