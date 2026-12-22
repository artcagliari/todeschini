// Liga a página. O texto já está no HTML; o 3D chega depois, sem travar a leitura.
import { ligarAmbientes } from './ui/ambientes';
import { ligarContato } from './ui/contato';
import { montarControles } from './ui/cores';
import { ligarExperiencia } from './ui/experiencia';
import { ligarNavegacao } from './ui/navegacao';
import { ligarVidro } from './ui/vidro';

const raiz = document.documentElement;

document.querySelectorAll<HTMLElement>('[data-controles]').forEach(montarControles);
ligarNavegacao();
ligarAmbientes();
ligarContato();
ligarVidro();

/** O 3D falhou: a página volta para as imagens, com o mesmo conteúdo. */
function semCena(erro: unknown) {
  console.error('3D indisponível, usando as imagens', erro);
  raiz.className = 'sem-3d';
}

if (raiz.classList.contains('com-3d')) {
  const comecar = () => import('./cena3d/palco').then(({ iniciarPalco }) => iniciarPalco(document.getElementById('cena') as HTMLCanvasElement)).catch(semCena);
  // Depois da primeira pintura do texto.
  requestAnimationFrame(() => setTimeout(comecar, 60));
} else if (raiz.classList.contains('pode-3d')) {
  ligarExperiencia();
}
