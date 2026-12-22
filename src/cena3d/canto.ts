// Sombra de canto (AO) própria: o three 0.188 só traz AO para WebGPU.
// Desenha a cena num alvo com profundidade, calcula o AO em meia resolução e junta tudo.
import * as THREE from 'three';

const VERTICE = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const CALCULO = /* glsl */ `
  varying vec2 vUv;
  uniform highp sampler2D uFundo;
  uniform mat4 uProj, uInversa;
  uniform vec2 uPasso;
  uniform float uRaio;
  const int AMOSTRAS = 14;
  vec3 lugar(vec2 uv) {
    vec4 p = uInversa * vec4(vec3(uv, texture2D(uFundo, uv).r) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  void main() {
    vec3 p = lugar(vUv);
    // Normal pelos vizinhos mais próximos: não borra na beirada das peças.
    vec3 dir = lugar(vUv + vec2(uPasso.x, 0.0)) - p, esq = p - lugar(vUv - vec2(uPasso.x, 0.0));
    vec3 cima = lugar(vUv + vec2(0.0, uPasso.y)) - p, baixo = p - lugar(vUv - vec2(0.0, uPasso.y));
    vec3 n = normalize(cross(abs(dir.z) < abs(esq.z) ? dir : esq, abs(cima.z) < abs(baixo.z) ? cima : baixo));
    float giro = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float tela = uRaio * uProj[1][1] * 0.5 / -p.z;
    float proporcao = uPasso.x / uPasso.y;
    float r2 = uRaio * uRaio, soma = 0.0;
    for (int i = 0; i < AMOSTRAS; i++) {
      float a = (float(i) + 0.5) / float(AMOSTRAS);
      float ang = giro + a * 6.2831 * 5.0;
      vec3 v = lugar(vUv + vec2(cos(ang) * proporcao, sin(ang)) * tela * a) - p;
      float vv = dot(v, v);
      float queda = max(r2 - vv, 0.0) / r2;
      soma += queda * queda * max(dot(v, n) - 0.004 + 0.005 * p.z, 0.0) / (sqrt(vv) + 0.012);
    }
    float ao = clamp(1.0 - 2.6 * soma / float(AMOSTRAS), 0.0, 1.0);
    gl_FragColor = vec4(ao, -p.z / 30.0, 0.0, 1.0);
  }`;

const JUNCAO = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uCor, uCanto;
  uniform vec2 uPasso;
  uniform float uForca;
  void main() {
    vec4 cor = texture2D(uCor, vUv);
    if (uForca > 0.0) {
    vec2 meio = texture2D(uCanto, vUv).rg;
    float soma = 0.0, peso = 0.0;
    for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
      vec2 a = texture2D(uCanto, vUv + vec2(x, y) * uPasso).rg;
      float p = exp(-abs(a.g - meio.g) * 900.0);
      soma += a.r * p; peso += p;
    }
    float claro = smoothstep(0.7, 1.6, max(cor.r, max(cor.g, cor.b)));
    cor.rgb *= mix(soma / peso, 1.0, claro);
    }
    vec2 borda = vUv - 0.5;
    cor.rgb *= 1.0 - 0.7 * dot(borda, borda);
    gl_FragColor = vec4(cor.rgb, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Revelação: contraste só na claridade (a cor não satura), com grão fino contra faixas no escuro.
    vec3 tom = gl_FragColor.rgb;
    float l = max(dot(tom, vec3(0.2126, 0.7152, 0.0722)), 0.001);
    tom *= mix(1.0, l * (3.0 - 2.0 * l), 0.62);
    tom = mix(vec3(dot(tom, vec3(0.2126, 0.7152, 0.0722))), tom, 1.06);
    gl_FragColor.rgb = tom + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0;
  }`;

export type Canto = { medir: (l: number, a: number) => void; desenhar: (cena: THREE.Scene, camera: THREE.PerspectiveCamera, comSombra: boolean) => void; destruir: () => void };

export function criarCanto(renderer: THREE.WebGLRenderer, amostras: number): Canto {
  const quadro = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: amostras });
  quadro.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const meio = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const base = { vertexShader: VERTICE, depthTest: false, depthWrite: false };
  const calculo = new THREE.ShaderMaterial({
    ...base, fragmentShader: CALCULO, toneMapped: false,
    uniforms: { uFundo: { value: quadro.depthTexture }, uProj: { value: new THREE.Matrix4() }, uInversa: { value: new THREE.Matrix4() }, uPasso: { value: new THREE.Vector2() }, uRaio: { value: 0.26 } },
  });
  const juncao = new THREE.ShaderMaterial({
    ...base, fragmentShader: JUNCAO,
    uniforms: { uCor: { value: quadro.texture }, uCanto: { value: meio.texture }, uPasso: { value: new THREE.Vector2() }, uForca: { value: 1 } },
  });
  // Um triângulo só, maior que a tela.
  const forma = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const folha = new THREE.Mesh(forma, calculo);
  folha.frustumCulled = false;
  const palco = new THREE.Scene().add(folha);
  const lente = new THREE.Camera();
  const passar = (material: THREE.Material, alvo: THREE.WebGLRenderTarget | null) => {
    folha.material = material as THREE.ShaderMaterial;
    renderer.setRenderTarget(alvo);
    renderer.render(palco, lente);
  };
  return {
    medir(l, a) {
      const [ml, ma] = [Math.ceil(l / 2), Math.ceil(a / 2)];
      quadro.setSize(l, a);
      meio.setSize(ml, ma);
      calculo.uniforms.uPasso.value.set(1 / l, 1 / a);
      juncao.uniforms.uPasso.value.set(1 / ml, 1 / ma);
    },
    desenhar(cena, camera, comSombra) {
      renderer.setRenderTarget(quadro);
      renderer.render(cena, camera);
      juncao.uniforms.uForca.value = comSombra ? 1 : 0;
      if (comSombra) {
        calculo.uniforms.uProj.value.copy(camera.projectionMatrix);
        calculo.uniforms.uInversa.value.copy(camera.projectionMatrixInverse);
        passar(calculo, meio);
      }
      passar(juncao, null);
    },
    destruir() {
      for (const x of [quadro, meio, calculo, juncao, forma]) x.dispose();
    },
  };
}
