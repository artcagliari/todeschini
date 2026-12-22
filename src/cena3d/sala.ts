// A sala em volta: piso de pedra em placas, paredes de reboco e forro de madeira.
import * as THREE from 'three';
import { peca, uvEmMetros } from './geometria';
import type { Materiais } from './materiais';
import { degrade } from './texturas';

export function criarSala(m: Materiais): THREE.Group {
  const g = new THREE.Group();
  const placa = 1.2;
  for (let i = -2; i <= 1; i++) {
    for (let j = 0; j < 8; j++) {
      const forma = uvEmMetros(new THREE.PlaneGeometry(placa - 0.004, placa - 0.004).rotateX(-Math.PI / 2), false, i * 0.53 + j * 0.29);
      const chao = new THREE.Mesh(forma, m.piso);
      chao.position.set((i + 0.5) * placa, 0, -0.75 + (j + 0.5) * placa);
      chao.receiveShadow = true;
      g.add(chao);
    }
  }
  const junta = new THREE.Mesh(new THREE.PlaneGeometry(6, 11).rotateX(-Math.PI / 2), m.escuro);
  junta.position.set(0, -0.003, 4.4);
  g.add(junta);

  for (const lado of [-1, 1]) {
    g.add(peca([0.12, 2.7, 6.4], [lado * 2.33, 1.35, 2.5], m.parede, { sombra: false }));
    g.add(peca([0.2, 2.7, 0.1], [lado * 2.2, 1.35, -0.06], m.parede, { sombra: false }));
  }
  const forro = peca([4.66, 0.05, 6.4], [0, 2.55, 2.5], m.teto, { deitado: true, sombra: false });
  const verga = peca([4.3, 0.12, 0.05], [0, 2.47, 0.0], m.metalEscuro, { sombra: false, deitado: true });
  g.add(forro, verga);

  // Sombra de contato no encontro do closet com o piso.
  const contato = new THREE.Mesh(
    new THREE.PlaneGeometry(4.3, 0.5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#000000', map: degrade('contato'), transparent: true, opacity: 0.6, depthWrite: false }),
  );
  contato.position.set(0, 0.002, -0.08);
  g.add(contato);
  return g;
}
