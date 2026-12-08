import { defineConfig } from 'vitest/config'

// Pruebas de integración frontend-backend (FIN-31).
// Requieren el backend en marcha y el servidor de Vite (npm run dev), porque las
// peticiones pasan por el mismo proxy /api que usa la aplicación.
export default defineConfig({
  test: {
    include: ['tests/integracion/**/*.test.ts'],
    setupFiles: ['tests/integracion/setup.ts'],
    environment: 'node',
    testTimeout: 15000,
    fileParallelism: false,
  },
})
