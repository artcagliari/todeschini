import { describe, expect, it } from 'vitest';
import { ACABAMENTOS, CORES, ehHex, nomeDaCor } from './acabamentos';
import { ASSUNTOS, linkEmail, linkWhatsApp, type Assunto } from './contato';
import { FOLHAS_POR_LADO, LARGURA_FOLHA, MEIA_ABERTURA, dobrarLado, vaoLivre } from './fole';
import { direcaoDoGesto, secaoLida } from './navegacao';
import { ROTEIROS, afastamento, estadoEm, legendaEm, pontoDoTrilho, type NomeRoteiro } from './roteiro';

describe('fole', () => {
  it('liso, fecha a abertura inteira sem fresta no meio', () => {
    const esquerda = dobrarLado(0, 1, -1);
    const direita = dobrarLado(0, 1, 1);
    expect(esquerda.pontaDeFora).toBeCloseTo(-MEIA_ABERTURA);
    expect(direita.pontaDeFora).toBeCloseTo(MEIA_ABERTURA);
    expect(esquerda.dobras[FOLHAS_POR_LADO].x).toBeCloseTo(0);
    expect(vaoLivre(0, 1)).toBeCloseTo(0);
  });

  it('trocar o apoio com as folhas lisas não move nada', () => {
    dobrarLado(0, 0, -1).folhas.forEach((f, i) => expect(f.x).toBeCloseTo(dobrarLado(0, 1, -1).folhas[i].x));
  });

  it('as folhas nunca esticam: a distância entre dobras é sempre a largura', () => {
    for (const theta of [0, 15, 48, 79]) {
      const { dobras } = dobrarLado(theta, 0.4, 1);
      for (let i = 1; i < dobras.length; i++) {
        expect(Math.hypot(dobras[i].x - dobras[i - 1].x, dobras[i].z - dobras[i - 1].z)).toBeCloseTo(LARGURA_FOLHA);
      }
    }
  });

  it('o giro de cada folha aponta de uma dobra para a outra, nos dois lados', () => {
    for (const lado of [-1, 1] as const) {
      const { folhas, dobras } = dobrarLado(50, 1, lado);
      folhas.forEach((f, i) => {
        const pontaX = f.x + (Math.cos(f.giro) * LARGURA_FOLHA) / 2;
        const pontaZ = f.z - (Math.sin(f.giro) * LARGURA_FOLHA) / 2;
        const perto = [dobras[i], dobras[i + 1]].some((d) => Math.hypot(d.x - pontaX, d.z - pontaZ) < 1e-6);
        expect(perto).toBe(true);
      });
    }
  });

  it('recolhido, libera mais de 3 metros de closet', () => {
    expect(vaoLivre(79, 1)).toBeGreaterThan(3);
  });
});

describe('roteiro', () => {
  it('começa acordeão e termina closet aceso', () => {
    const inicio = estadoEm('historia', 0);
    const fim = estadoEm('historia', 1);
    expect([inicio.enfeites, inicio.madeira, inicio.luz]).toEqual([1, 0, 0]);
    expect([fim.enfeites, fim.madeira, fim.ancora]).toEqual([0, 1, 1]);
    expect(fim.luz).toBeGreaterThan(0.3);
  });

  it('só troca o apoio quando a parede está lisa', () => {
    expect(estadoEm('historia', 0.65).ancora).toBe(0);
    expect(estadoEm('historia', 0.6505).theta).toBeLessThan(1.5);
    expect(estadoEm('historia', 0.66).ancora).toBe(1);
  });

  it('nenhum estado tem número quebrado e nada salta de um passo para o outro', () => {
    for (const nome of Object.keys(ROTEIROS) as NomeRoteiro[]) {
      let antes = estadoEm(nome, 0);
      for (let i = 1; i <= 400; i++) {
        const agora = estadoEm(nome, i / 400);
        Object.values(agora).forEach((v) => expect(Number.isFinite(v)).toBe(true));
        expect(Math.abs(agora.theta - antes.theta)).toBeLessThan(2);
        expect(Math.abs(agora.camZ - antes.camZ)).toBeLessThan(0.1);
        antes = agora;
      }
    }
  });

  it('as quatro legendas aparecem em ordem', () => {
    const vistas = Array.from({ length: 101 }, (_, i) => legendaEm(i / 100));
    expect([...new Set(vistas)]).toEqual([0, 1, 2, 3]);
    expect([...vistas].sort()).toEqual(vistas);
  });

  it('mede o trilho e segura as pontas', () => {
    expect(pontoDoTrilho(100, 3000, 900)).toBe(0);
    expect(pontoDoTrilho(-1050, 3000, 900)).toBeCloseTo(0.5);
    expect(pontoDoTrilho(-9000, 3000, 900)).toBe(1);
    expect(pontoDoTrilho(0, 500, 900)).toBe(0);
  });

  it('afasta a câmera só em tela estreita', () => {
    expect(afastamento(1.78)).toBe(1);
    expect(afastamento(0.9)).toBeGreaterThan(1.4);
    expect(afastamento(0.1)).toBeLessThanOrEqual(1.75);
  });
});

describe('contato', () => {
  it('o WhatsApp leva a mensagem e a cor escolhida', () => {
    const link = new URL(linkWhatsApp('projeto', 'Hera, acetinado'));
    expect(link.pathname).toBe('/555421028321');
    expect(link.searchParams.get('text')).toContain('Cor que gostei no site: Hera, acetinado');
  });

  it('quem já é cliente não recebe a cor na mensagem', () => {
    expect(decodeURIComponent(linkWhatsApp('cliente', 'Hera'))).not.toContain('Hera');
  });

  it('todo assunto tem e-mail com título e corpo', () => {
    for (const assunto of Object.keys(ASSUNTOS) as Assunto[]) {
      expect(linkEmail(assunto)).toMatch(/^mailto:sac@todeschinisa\.com\.br\?subject=.+&body=.+/);
    }
  });
});

describe('navegação', () => {
  it('marca a última seção que passou da linha', () => {
    const faixas = [{ id: 'a', topo: -900 }, { id: 'b', topo: 80 }, { id: 'c', topo: 700 }];
    expect(secaoLida(faixas, 200)).toBe('b');
    expect(secaoLida(faixas, -1000)).toBeNull();
  });

  it('separa arrasto para o lado de rolagem', () => {
    expect(direcaoDoGesto(-80, 10)).toBe(1);
    expect(direcaoDoGesto(80, 10)).toBe(-1);
    expect(direcaoDoGesto(-60, 90)).toBe(0);
    expect(direcaoDoGesto(-20, 0)).toBe(0);
  });
});

describe('LifeColors', () => {
  it('cada acabamento reflete de um jeito: do fosco ao brilho, a aspereza só cai', () => {
    const { fosco, acetinado, brilho, metalizado } = ACABAMENTOS;
    expect(fosco.aspereza).toBeGreaterThan(acetinado.aspereza);
    expect(acetinado.asperezaVerniz).toBeGreaterThan(brilho.asperezaVerniz);
    expect(metalizado.metal).toBeGreaterThan(0.5);
    expect(brilho.verniz).toBe(1);
  });

  it('cores válidas e sem código NCS inventado', () => {
    CORES.forEach((c) => expect(ehHex(c.hex)).toBe(true));
    expect(nomeDaCor('#2F3B49')).toBe('Petróleo');
    expect(nomeDaCor('#123456')).toBe('cor livre #123456');
  });
});
