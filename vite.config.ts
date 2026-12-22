import { defineConfig } from 'vite';

export default defineConfig({
  // O 3D entra depois do texto: pré-otimizar evita que o Vite recarregue a página no meio.
  optimizeDeps: {
    include: [
      'three',
      'three/addons/geometries/RoundedBoxGeometry.js',
      'three/addons/loaders/DRACOLoader.js',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/utils/BufferGeometryUtils.js',
    ],
  },
  build: { chunkSizeWarningLimit: 1000, target: 'es2022' },
  test: { environment: 'node' },
} as never);
