import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base so the same build works on a static host and inside a Capacitor shell.
  base: './',
  build: { target: 'es2022', outDir: 'dist' },
});
