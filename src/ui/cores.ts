// LifeColors: um estado só para o painel da página, o do celular e o link do WhatsApp.
import { ACABAMENTOS, CORES, ehHex, nomeDaCor, type NomeAcabamento } from '../lib/acabamentos';

export const escolha = { hex: '#5b6952', acabamento: 'acetinado' as NomeAcabamento, tocou: false };
const ouvintes = new Set<() => void>();

export function aoMudarCor(ouvinte: () => void) {
  ouvintes.add(ouvinte);
}

export const textoDaEscolha = () => `${nomeDaCor(escolha.hex)}, ${ACABAMENTOS[escolha.acabamento].nome.toLowerCase()}`;

function mudar(novo: Partial<typeof escolha>) {
  Object.assign(escolha, novo, { tocou: true });
  ouvintes.forEach((avisar) => avisar());
}

/** Monta os controles dentro de cada [data-controles]. Tudo é radio: funciona no teclado. */
export function montarControles(alvo: HTMLElement) {
  const nome = alvo.dataset.controles;
  alvo.innerHTML = `
    <form class="controles">
      <fieldset>
        <legend>Cor da laca</legend>
        <div class="amostras">${CORES.map((c) => `<label title="${c.nome}"><input type="radio" name="cor-${nome}" value="${c.hex}"><i style="--cor:${c.hex}"></i><span class="so-leitor">${c.nome}</span></label>`).join('')}</div>
        <div class="livre">
          <output aria-live="polite"></output>
          <label>Outra cor <input type="color" aria-label="Escolher outra cor"></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Acabamento</legend>
        <div class="acabamentos">${Object.entries(ACABAMENTOS).map(([id, a]) => `<label><input type="radio" name="acabamento-${nome}" value="${id}"><i data-a="${id}"></i>${a.nome}</label>`).join('')}</div>
      </fieldset>
      <p class="controles__luz" aria-live="polite"></p>
    </form>`;
  const form = alvo.querySelector('form')!;
  const livre = form.querySelector<HTMLInputElement>('input[type="color"]')!;
  const saida = form.querySelector('output')!;
  const luz = form.querySelector('.controles__luz')!;

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    const campo = e.target as HTMLInputElement;
    if (campo.name.startsWith('acabamento')) mudar({ acabamento: campo.value as NomeAcabamento });
    else if (ehHex(campo.value)) mudar({ hex: campo.value });
  });

  const refletir = () => {
    form.style.setProperty('--cor', escolha.hex);
    form.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((r) => {
      r.checked = r.value === (r.name.startsWith('cor') ? escolha.hex : escolha.acabamento);
    });
    livre.value = escolha.hex;
    saida.textContent = nomeDaCor(escolha.hex).replace(/^cor livre/, 'Cor livre');
    luz.textContent = ACABAMENTOS[escolha.acabamento].descricao;
  };
  // O nome dentro de .acabamentos usa a cor do formulário; nas amostras cada uma tem a sua.
  aoMudarCor(refletir);
  refletir();
}
