// A cena inteira: sala, fole/portas e closet. Só desenha quando alguém pede.
import * as THREE from 'three';
import { ACABAMENTOS, type NomeAcabamento } from '../lib/acabamentos';
import { ajustarQualidade, NIVEIS, nivelMaximo, qualidadeInicial } from '../lib/qualidade';
import { afastamento, estadoEm, type EstadoCena } from '../lib/roteiro';
import { criarCanto } from './canto';
import { criarCloset, type Closet, type Gaveta } from './closet';
import { criarFole, type Fole } from './fole3d';
import { peca } from './geometria';
import { criarMateriais, type Materiais } from './materiais';
import { criarSala } from './sala';
import { carregarEstudio, carregarTexturas } from './texturas';

export type Cena = {
  medir: (largura: number, altura: number) => void;
  /** Desenha um quadro. Devolve true enquanto algo ainda se mexe sozinho. */
  desenhar: (estado: EstadoCena, dt: number) => boolean;
  pintar: (hex: string, acabamento: NomeAcabamento) => void;
  /** Posição do mouse ou dedo em -1..1, ou null quando sai. */
  apontar: (x: number, y: number | null) => void;
  gavetaEm: (x: number, y: number) => number;
  alternarGaveta: (indice: number) => boolean;
  abrirTodas: (abrir: boolean) => void;
  fecharGavetas: () => void;
  nomeGaveta: (indice: number) => string;
  diagnostico: () => Record<string, number>;
  destruir: () => void;
};

/** Põe a softbox do panorama à frente e à esquerda, do mesmo lado da luz principal. */
const ROTACAO_ESTUDIO = Math.PI * 1.15;

const chegar = (de: number, ate: number, dt: number, tempo: number) => ate + (de - ate) * Math.exp(-dt / tempo);

export async function criarCena(tela: HTMLCanvasElement, { leve = false } = {}): Promise<Cena> {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  renderer.setClearColor('#0d1012');

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);

  const [texturas, ambiente] = await Promise.all([carregarTexturas(leve ? 4 : 8), carregarEstudio(renderer)]);
  cena.environment = ambiente;
  cena.environmentRotation.y = ROTACAO_ESTUDIO;

  const m: Materiais = criarMateriais(texturas);
  const fole: Fole = criarFole(m);
  const closet: Closet = criarCloset(m, leve ? 'leve' : 'alta');
  const cortina = peca([4.5, 2.6, 0.04], [0, 1.28, -0.12], m.parede, { sombra: false });
  cena.add(criarSala(m), fole.grupo, closet.grupo, cortina);

  const chave = new THREE.SpotLight('#fff0dd', 0, 0, 0.4, 1, 0);
  chave.position.set(-2.4, 4.1, 5.6);
  chave.target.position.set(0.2, 0.9, 0);
  chave.castShadow = true;
  chave.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  chave.shadow.camera.near = 2;
  chave.shadow.camera.far = 13;
  chave.shadow.radius = 5;
  chave.shadow.bias = -0.0004;
  chave.shadow.normalBias = 0.02;
  const contraluz = new THREE.DirectionalLight('#a9c1d8', 0);
  contraluz.position.set(3.6, 2.4, 2.2);
  const ceu = new THREE.HemisphereLight('#dfe4ea', '#6b5444', 0);
  cena.add(chave, chave.target, contraluz, ceu);

  // Sombra de canto (AO): é o que assenta roupa, prateleira e gaveta umas nas outras.
  const canto = criarCanto(renderer, leve ? 2 : 4);

  let [largura, altura] = [1, 1];
  const maximo = nivelMaximo(window.devicePixelRatio, 1.5);
  let qualidade = qualidadeInicial(maximo);
  let nivelNaTela = -1;
  function aplicarNivel() {
    if (nivelNaTela === qualidade.nivel) return;
    nivelNaTela = qualidade.nivel;
    renderer.setPixelRatio(NIVEIS[nivelNaTela]);
    renderer.setSize(largura, altura, false);
    canto.medir(tela.width, tela.height);
  }

  // Mouse ou dedo: a fita mais próxima acende mais.
  const mouse = { x: 0, y: 0, dentro: false };
  const paralaxe = { x: 0, y: 0 };
  const raio = new THREE.Raycaster();
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.4);
  const alvoNoCloset = new THREE.Vector3();
  const acesas = closet.fitas.map(() => 0);

  const abertas = closet.gavetas.map(() => 0);
  const querem = closet.gavetas.map(() => 0);
  let livre = 0;
  let perto = 0;
  let querPerto = 0;
  let foco: Gaveta = closet.gavetas[0];
  const focoEm = new THREE.Vector3();
  const olhar = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  let sombraDe = '';
  let desvioNaTela = 0;

  // O desvio da lente desloca a imagem: o raio do mouse precisa do mesmo desvio.
  const mirar = (x: number, y: number) => {
    raio.setFromCamera(ndc.set(x, y), camera);
    return raio;
  };

  function desenhar(e: EstadoCena, dt: number): boolean {
    aplicarNivel();
    let mexendo = false;
    const vai = (de: number, ate: number, tempo: number) => {
      const v = chegar(de, ate, dt, tempo);
      if (Math.abs(v - ate) < 0.0008) return ate;
      mexendo = true;
      return v;
    };

    const dentro = e.ancora > 0.5;
    closet.grupo.visible = dentro;
    cortina.visible = !dentro;
    fole.aplicar(e);
    // Foco fechado no acordeão, aberto no móvel inteiro.
    chave.angle = THREE.MathUtils.lerp(0.3, 0.5, e.madeira);
    chave.intensity = THREE.MathUtils.lerp(6.5, 4.6, e.madeira) * e.chave;
    contraluz.intensity = 0.9 * e.chave;
    ceu.intensity = 0.1 + 0.22 * e.chave;
    cena.environmentIntensity = e.estudio;

    paralaxe.x = vai(paralaxe.x, mouse.dentro ? mouse.x : 0, 0.35);
    paralaxe.y = vai(paralaxe.y, mouse.dentro ? mouse.y : 0, 0.35);
    perto = vai(perto, querPerto, 0.42);
    const longe = afastamento(largura / altura);
    foco.frente.getWorldPosition(focoEm);
    camera.position.set(
      THREE.MathUtils.lerp(e.camX + paralaxe.x * 0.14, focoEm.x * 0.72, perto),
      THREE.MathUtils.lerp(e.camY + paralaxe.y * 0.07, 1.62, perto),
      THREE.MathUtils.lerp(e.camZ * longe, 2.5 * Math.min(longe, 1.3), perto),
    );
    olhar.set(e.alvoX, e.alvoY, 0).lerp(focoEm.setY(focoEm.y + 0.02), perto);
    camera.lookAt(olhar);
    const desvio = e.desvio * (1 - perto * 0.4) * (longe > 1.2 ? 0 : 1);
    if (desvio !== desvioNaTela) {
      desvioNaTela = desvio;
      camera.setViewOffset(largura, altura, -desvio * largura, 0, largura, altura);
    }

    const alcanca = mouse.dentro && dentro && mirar(mouse.x, mouse.y).ray.intersectPlane(plano, alvoNoCloset);
    closet.fitas.forEach((fita, i) => {
      let brilho = e.luz * 0.62;
      if (alcanca) {
        const dx = Math.max(0, Math.abs(alvoNoCloset.x - fita.centro.x) - fita.largura * 0.35);
        const dy = alvoNoCloset.y - fita.centro.y;
        brilho += Math.exp(-(dx * dx) / 0.12 - (dy * dy) / 0.1) * 0.75 * Math.min(1, e.luz * 2.2);
      }
      acesas[i] = vai(acesas[i], brilho, 0.16);
      fita.acender(acesas[i]);
    });

    livre = THREE.MathUtils.smoothstep(e.theta, 64, 77);
    closet.gavetas.forEach((g, i) => {
      abertas[i] = vai(abertas[i], querem[i], 0.22);
      g.mover(abertas[i], livre);
    });

    // A sombra só é refeita quando uma peça anda.
    const forma = `${e.theta.toFixed(2)}|${e.leque.toFixed(2)}|${e.escala.toFixed(3)}|${e.z.toFixed(2)}|${e.giro.toFixed(3)}|${e.enfeites.toFixed(2)}|${dentro}|${abertas.map((a) => a.toFixed(2)).join()}`;
    if (forma !== sombraDe) {
      sombraDe = forma;
      renderer.shadowMap.needsUpdate = true;
    }
    // Em máquina fraca, a sombra de canto é a primeira a sair.
    renderer.info.reset();
    canto.desenhar(cena, camera, !leve && qualidade.nivel > 0);
    if (dt < 0.1) qualidade = ajustarQualidade(qualidade, dt * 1000, maximo);
    return mexendo;
  }

  const acabarFolhas = { hex: '#5b6952', acabamento: 'acetinado' as NomeAcabamento };
  let pinturaAtual = -1;
  let acabamentoNaTela = '';
  function atualizarLaca(pintura: number) {
    const chaveAtual = `${acabarFolhas.hex}${acabarFolhas.acabamento}`;
    if (pintura === pinturaAtual && chaveAtual === acabamentoNaTela) return;
    pinturaAtual = pintura;
    acabamentoNaTela = chaveAtual;
    for (const material of [m.folha, m.frente]) {
      material.controles.uLaca.value.set(acabarFolhas.hex);
      material.acabar(ACABAMENTOS[acabarFolhas.acabamento], pintura);
    }
  }

  await closet.pronto;
  // Aquecimento: com e sem o closet a cena tem luzes diferentes, e cada caso compila
  // outra versão dos materiais. Sem isto, a primeira rolagem trava por mais de um segundo.
  for (const dentro of [false, true]) {
    closet.grupo.visible = dentro;
    cortina.visible = !dentro;
    await renderer.compileAsync(cena, camera);
  }
  [largura, altura] = [64, 40];
  for (const [nome, ponto] of [['historia', 0], ['historia', 0.5], ['historia', 0.7], ['cores', 0.5], ['historia', 1]] as const) {
    const estado = estadoEm(nome, ponto);
    atualizarLaca(estado.pintura);
    desenhar(estado, 1);
    await new Promise((segue) => setTimeout(segue));
  }

  return {
    medir(l, a) {
      [largura, altura] = [Math.max(1, l), Math.max(1, a)];
      camera.aspect = largura / altura;
      camera.updateProjectionMatrix();
      desvioNaTela = NaN;
      nivelNaTela = -1;
    },
    desenhar(estado, dt) {
      atualizarLaca(estado.pintura);
      return desenhar(estado, dt);
    },
    pintar(hex, acabamento) {
      Object.assign(acabarFolhas, { hex, acabamento });
    },
    apontar(x, y) {
      mouse.dentro = y !== null;
      if (y !== null) Object.assign(mouse, { x, y });
    },
    gavetaEm(x, y) {
      if (!closet.grupo.visible || livre < 0.9) return -1;
      const alvos = [...fole.folhas, ...closet.gavetas.map((g) => g.frente)];
      const primeiro = mirar(x, y).intersectObjects(alvos, false)[0];
      return primeiro ? closet.gavetas.findIndex((g) => g.frente === primeiro.object) : -1;
    },
    alternarGaveta(i) {
      const abrir = querem[i] < 0.5;
      querem.fill(0);
      querem[i] = abrir ? 1 : 0;
      if (abrir) foco = closet.gavetas[i];
      querPerto = abrir ? 1 : 0;
      return abrir;
    },
    abrirTodas(abrir) {
      // Em escada: a de baixo abre mais, como mostruário.
      const passo = [1, 0.7, 0.3, 0.62, 0.95, 0.85];
      querem.forEach((_, i) => { querem[i] = abrir ? passo[i] : 0; });
      querPerto = 0;
    },
    fecharGavetas() {
      querem.fill(0);
      querPerto = 0;
    },
    nomeGaveta: (i) => closet.gavetas[i].nome,
    diagnostico: () => ({
      nivel: NIVEIS[qualidade.nivel],
      ms: Number(qualidade.media.toFixed(1)),
      chamadas: renderer.info.render.calls,
      triangulos: renderer.info.render.triangles,
      texturas: renderer.info.memory.textures,
    }),
    destruir() {
      canto.destruir();
      cena.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
