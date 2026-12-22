// Topo, gaveta do celular e a marca da seção que está sendo lida.
import { secaoLida } from '../lib/navegacao';

export function ligarNavegacao() {
  const topo = document.querySelector<HTMLElement>('.topo')!;
  const gaveta = document.getElementById('gaveta') as HTMLDialogElement;
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-secao]')];
  const secoes = [...new Set(links.map((l) => l.hash.slice(1)))].map((id) => document.getElementById(id)!);
  // Sustentabilidade não está no topo: ali nenhuma seção fica marcada.
  const extras = [document.getElementById('sustentabilidade')!];
  const inicio = document.getElementById('inicio')!;

  let marcada: string | null | undefined;
  let pedido = 0;
  const marcar = () => {
    pedido = 0;
    const linha = innerHeight * 0.42;
    const faixas = [...secoes, ...extras].map((s) => ({ id: s.id, topo: s.getBoundingClientRect().top })).sort((a, b) => a.topo - b.topo);
    const lida = secaoLida(faixas, linha);
    // Em cima do 3D o topo fica transparente; sobre as seções lisas vira vidro.
    topo.classList.toggle('rolou', inicio.getBoundingClientRect().bottom < topo.offsetHeight + 40 || (!document.documentElement.classList.contains('com-3d') && scrollY > 24));
    if (lida === marcada) return;
    marcada = lida;
    links.forEach((l) => (l.hash.slice(1) === lida ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
  };
  const agendar = () => { pedido ||= requestAnimationFrame(marcar); };
  addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar);
  marcar();

  topo.querySelector('.topo__menu')!.addEventListener('click', () => gaveta.showModal());
  gaveta.querySelector('[data-fecha]')!.addEventListener('click', () => gaveta.close());
  gaveta.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) gaveta.close();
  });
}
