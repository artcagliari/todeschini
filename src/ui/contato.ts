// Contato em pílulas: o assunto troca a mensagem pronta do WhatsApp e do e-mail.
import { ASSUNTOS, linkEmail, linkWhatsApp, type Assunto } from '../lib/contato';
import { aoMudarCor, escolha, textoDaEscolha } from './cores';

export function ligarContato() {
  const secao = document.getElementById('contato')!;
  const zap = document.getElementById('abre-whatsapp') as HTMLAnchorElement;
  const email = document.getElementById('abre-email') as HTMLAnchorElement;
  const destino = secao.querySelector('.contato__destino')!;

  const atualizar = () => {
    const assunto = secao.querySelector<HTMLInputElement>('input[name="assunto"]:checked')!.value as Assunto;
    const cor = escolha.tocou ? textoDaEscolha() : undefined;
    zap.href = linkWhatsApp(assunto, cor);
    email.href = linkEmail(assunto);
    destino.textContent = ASSUNTOS[assunto].destino + (cor && assunto !== 'cliente' ? ` A cor vai junto: ${cor}.` : '');
  };
  secao.addEventListener('change', atualizar);
  aoMudarCor(atualizar);
  document.querySelector('[data-leva-cor]')?.addEventListener('click', () => {
    escolha.tocou = true;
    atualizar();
  });
  atualizar();
}
