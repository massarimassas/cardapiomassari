import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, '.', '');
  const commitSha =
    environment.CF_PAGES_COMMIT_SHA ??
    environment.GITHUB_SHA ??
    environment.VITE_BUILD_COMMIT ??
    'local';
  const buildTime = environment.VITE_BUILD_TIME ?? new Date().toISOString();

  return {
    define: {
      __MASSARI_BUILD_COMMIT__: JSON.stringify(commitSha),
      __MASSARI_BUILD_TIME__: JSON.stringify(buildTime),
    },
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 3000,
    },
  };
});
