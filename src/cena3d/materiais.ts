// Materiais da cena. A folha é especial: tecido de fole → nogueira → cor da LifeColors.
import * as THREE from 'three';
import type { Acabamento } from '../lib/acabamentos';
import type { NomeTextura, Trio } from './texturas';

type Texturas = Record<NomeTextura, Trio>;
type OpcoesPbr = { cor?: string; relevo?: number; aspereza?: number; metal?: number; lados?: THREE.Side };

function pbr(trio: Trio, { cor = '#ffffff', relevo = 0.4, aspereza = 1, metal = 0, lados = THREE.FrontSide }: OpcoesPbr = {}) {
  return new THREE.MeshStandardMaterial({
    color: cor, map: trio.cor, normalMap: trio.normal, normalScale: new THREE.Vector2(relevo, relevo),
    roughnessMap: trio.aspereza, roughness: aspereza, metalness: metal, side: lados,
  });
}

/** Tira um pouco do vermelho da textura para chegar na nogueira da referência. */
const MADEIRA = '#dbe6da';

export class MaterialFolha extends THREE.MeshPhysicalMaterial {
  readonly controles = {
    uLinho: { value: null as THREE.Texture | null },
    uPano: { value: new THREE.Color('#5a1418') },
    uMadeira: { value: 0 },
    uAlcance: { value: 1 },
    uLaca: { value: new THREE.Color('#5b6952') },
    uPintura: { value: 0 },
    uAspereza: { value: 0.5 },
    uMetal: { value: 0 },
    uGrao: { value: 0 },
  };

  constructor(texturas: Texturas, madeiraPronta = false) {
    const { cor, normal, aspereza } = texturas.nogueira;
    super({
      color: MADEIRA, map: cor, normalMap: normal, normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: aspereza, roughness: 1, clearcoat: 0.001, clearcoatRoughness: 0.4,
    });
    this.controles.uLinho.value = texturas.linho.cor;
    if (madeiraPronta) {
      this.controles.uMadeira.value = 1;
      this.controles.uAlcance.value = 100;
    }
    this.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.controles);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSala;\nvarying vec2 vFolha;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvSala = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFolha = position.xy;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vSala;
          varying vec2 vFolha;
          uniform sampler2D uLinho;
          uniform vec3 uPano, uLaca;
          uniform float uMadeira, uAlcance, uPintura, uAspereza, uMetal, uGrao;
          float risco(float d, float meia) { float w = fwidth(d); return 1.0 - smoothstep(meia - w, meia + w, abs(d)); }
          float grao(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          // a madeira chega do centro para as pontas
          float vira = smoothstep(0.0, 0.3, uMadeira * 1.3 - abs(vSala.x) / uAlcance);
          vec3 pano = uPano * (0.55 + 0.75 * texture2D(uLinho, vMapUv * 5.0).rgb);
          // fole de acordeão: filete dourado na beirada e uma corrente de losangos no pano
          float beira = min(${(1 / 6).toFixed(4)} - abs(vFolha.x), 1.16 - abs(vFolha.y));
          float filete = risco(beira - 0.026, 0.0016) + 0.55 * risco(beira - 0.034, 0.0008);
          vec2 passo = vec2(vFolha.x / 0.062, abs(fract(vFolha.y / 0.232) - 0.5) * 2.0);
          float losango = abs(passo.x) + passo.y;
          float dentro = step(abs(vFolha.y), 1.1);
          pano *= 1.0 - 0.34 * dentro * (1.0 - smoothstep(0.86, 0.9, losango));
          filete += dentro * (0.8 * risco(losango - 0.9, 0.014) + 0.6 * risco(losango - 0.42, 0.012));
          pano = mix(pano, vec3(0.44, 0.27, 0.1), clamp(filete, 0.0, 1.0) * 0.8);
          float brilhoGrao = 1.0 + uGrao * uPintura * (grao(vMapUv * 900.0) - 0.5) * 0.35;
          diffuseColor.rgb = mix(mix(pano, diffuseColor.rgb, vira), uLaca * brilhoGrao, uPintura);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(mix(0.86, roughnessFactor, vira), uAspereza, uPintura);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          metalnessFactor = uMetal * uPintura;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(mix(normal, nonPerturbedNormal, uPintura));`);
    };
  }

  acabar(acabamento: Acabamento, pintura: number) {
    this.controles.uPintura.value = pintura;
    this.controles.uAspereza.value = acabamento.aspereza;
    this.controles.uMetal.value = acabamento.metal;
    this.controles.uGrao.value = acabamento.grao;
    // Nunca chega a zero: ligar e desligar o verniz obrigaria a recompilar o material.
    this.clearcoat = Math.max(0.001, acabamento.verniz * pintura);
    this.clearcoatRoughness = acabamento.asperezaVerniz;
  }
}

export function criarMateriais(t: Texturas) {
  return {
    folha: new MaterialFolha(t),
    frente: new MaterialFolha(t, true),
    nogueira: pbr(t.nogueira, { cor: MADEIRA, relevo: 0.45 }),
    teto: pbr(t.nogueira, { cor: '#cfc8b8', relevo: 0.3 }),
    interno: pbr(t.linho, { cor: '#5d5a55', relevo: 0.3 }),
    metal: pbr(t.metal, { cor: '#dedad2', metal: 0.9, relevo: 0.25, aspereza: 0.95 }),
    metalEscuro: pbr(t.metal, { cor: '#4a4844', metal: 0.85, relevo: 0.25 }),
    fundo: pbr(t.linho, { cor: '#3d454c', relevo: 0.5, aspereza: 0.9 }),
    parede: pbr(t.reboco, { cor: '#8f8d8a', relevo: 0.7 }),
    piso: pbr(t.piso, { cor: '#e2ddd6', relevo: 0.5, aspereza: 0.72 }),
    linhoCru: pbr(t.linho, { cor: '#f3ebdd', relevo: 0.7, lados: THREE.DoubleSide }),
    linhoAreia: pbr(t.linho, { cor: '#cdbba4', relevo: 0.7, lados: THREE.DoubleSide }),
    linhoCinza: pbr(t.linho, { cor: '#8b8d8f', relevo: 0.7, lados: THREE.DoubleSide }),
    couro: new THREE.MeshPhysicalMaterial({
      color: '#6e3413', normalMap: t.reboco.normal, normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.46, clearcoat: 0.18, clearcoatRoughness: 0.5,
    }),
    couroEscuro: new THREE.MeshPhysicalMaterial({ color: '#2c1a12', roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
    laca: new THREE.MeshPhysicalMaterial({ color: '#0d0b0c', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }),
    marfim: new THREE.MeshPhysicalMaterial({ color: '#efe6d4', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    ceramica: new THREE.MeshStandardMaterial({ color: '#b9a78f', normalMap: t.reboco.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.82 }),
    dourado: new THREE.MeshStandardMaterial({ color: '#b99a63', metalness: 1, roughness: 0.28 }),
    escuro: new THREE.MeshStandardMaterial({ color: '#0a0b0c', roughness: 0.95 }),
  };
}

export type Materiais = ReturnType<typeof criarMateriais>;
