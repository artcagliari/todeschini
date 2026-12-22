// Mensagens prontas do contato (sem DOM, testado).

export const WHATSAPP = '555421028321';
export const EMAIL_SAC = 'sac@todeschinisa.com.br';

export type Assunto = 'projeto' | 'arquiteto' | 'cliente';

type Texto = { titulo: string; mensagem: string; destino: string };

export const ASSUNTOS: Record<Assunto, Texto> = {
  projeto: {
    titulo: 'Quero um projeto',
    mensagem: 'Olá! Quero um projeto da Todeschini.\nAmbiente: \nCidade: \nTenho a planta do imóvel: ',
    destino: 'Vai para o WhatsApp da Todeschini. Complete o ambiente e a cidade antes de enviar.',
  },
  arquiteto: {
    titulo: 'Projeto para um cliente',
    mensagem: 'Olá! Sou profissional de arquitetura ou interiores e quero especificar Todeschini.\nCidade: \nProjeto: ',
    destino: 'Vai para o WhatsApp da Todeschini. Conte a cidade e o projeto.',
  },
  cliente: {
    titulo: 'Já sou cliente',
    mensagem: 'Olá! Já sou cliente Todeschini e preciso de ajuda.\nLoja onde comprei: \nCódigo do contrato: ',
    destino: 'Vai para o atendimento da Todeschini. Tenha o contrato por perto.',
  },
};

/** Endereço que abre o WhatsApp com a mensagem escrita. */
export function linkWhatsApp(assunto: Assunto, cor?: string): string {
  const extra = cor ? `\nCor que gostei no site: ${cor}` : '';
  const texto = ASSUNTOS[assunto].mensagem + (assunto === 'cliente' ? '' : extra);
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

/** Endereço que abre o e-mail com assunto e corpo escritos. */
export function linkEmail(assunto: Assunto): string {
  const { titulo, mensagem } = ASSUNTOS[assunto];
  return `mailto:${EMAIL_SAC}?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(mensagem)}`;
}
