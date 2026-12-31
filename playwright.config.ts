import { defineConfig, devices } from '@playwright/test';

/**
 * Testes de ponta a ponta em tela de celular (npm run test:e2e).
 * Roda o build de producao no modo demonstracao (sem Supabase): os dados ficam no
 * IndexedDB do navegador de teste, que comeca vazio a cada teste.
 */
const PORT = 4173;
const PIRIPIRI = { latitude: -4.2735, longitude: -41.7768 };

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    timezoneId: 'America/Fortaleza',
    geolocation: PIRIPIRI,
    permissions: ['geolocation'],
    // Service worker desligado: cada teste ve o build atual, sem cache antigo
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    // Menor tela comum (320x568, iPhone SE de 1a geracao e Androids baratos): pega sobreposicao e rolagem
    { name: 'tela-320', use: { ...devices['iPhone SE'], browserName: 'chromium' } },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Garante o modo demonstracao mesmo se houver .env.local com Supabase
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
});
