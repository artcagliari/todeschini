// Ambientes: a foto do centro acende; abas, setas, teclado e arrasto levam às outras.
export function ligarAmbientes() {
  const fila = document.querySelector<HTMLElement>('.ambientes__fila')!;
  const fotos = [...fila.querySelectorAll<HTMLElement>('.ambiente')];
  const abas = [...document.querySelectorAll<HTMLButtonElement>('[data-ambiente]')];
  const setas = [...document.querySelectorAll<HTMLButtonElement>('.ambientes__setas button')];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let atual = -1;

  const irPara = (i: number) => {
    const foto = fotos[Math.min(Math.max(i, 0), fotos.length - 1)];
    fila.scrollTo({ left: foto.offsetLeft - (fila.clientWidth - foto.offsetWidth) / 2, behavior: calmo.matches ? 'auto' : 'smooth' });
  };
  const centrar = () => {
    const meio = fila.scrollLeft + fila.clientWidth / 2;
    const distancias = fotos.map((f) => Math.abs(f.offsetLeft + f.offsetWidth / 2 - meio));
    const novo = distancias.indexOf(Math.min(...distancias));
    if (novo === atual) return;
    atual = novo;
    fotos.forEach((f, i) => f.classList.toggle('no-centro', i === novo));
    abas.forEach((a, i) => (i === novo ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    const aba = abas[novo].parentElement!;
    const faixa = aba.parentElement!;
    faixa.scrollTo({ left: aba.offsetLeft - faixa.offsetLeft - 24, behavior: calmo.matches ? 'auto' : 'smooth' });
    setas[0].disabled = novo === 0;
    setas[1].disabled = novo === fotos.length - 1;
  };
  let pedido = 0;
  fila.addEventListener('scroll', () => { pedido ||= requestAnimationFrame(() => { pedido = 0; centrar(); }); }, { passive: true });
  addEventListener('resize', centrar);
  abas.forEach((a, i) => a.addEventListener('click', () => irPara(i)));
  setas.forEach((s) => s.addEventListener('click', () => irPara(atual + Number(s.dataset.passo))));
  fotos.forEach((f, i) => f.addEventListener('click', (e) => {
    if (i !== atual && !(e.target as HTMLElement).closest('a')) irPara(i);
  }));
  fila.addEventListener('keydown', (e) => {
    const lado = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!lado) return;
    e.preventDefault();
    irPara(atual + lado);
  });
  // Em tela larga começa na segunda foto, com vizinhas dos dois lados.
  if (innerWidth > 860) fila.scrollLeft = fotos[1].offsetLeft - (fila.clientWidth - fotos[1].offsetWidth) / 2;
  centrar();
}
