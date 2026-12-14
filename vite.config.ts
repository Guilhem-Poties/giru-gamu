import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps every asset path relative, so the build works from any
// static host or sub-folder (GitHub Pages, Netlify, an S3 bucket…).
export default defineConfig({
  base: './',
  plugins: [react()],
});
