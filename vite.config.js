import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    target: 'esnext',
  },
  plugins: [
    {
      name: 'copy-static-pages',
      closeBundle() {
        const root = process.cwd();
        copyDirRecursive(path.join(root, 'pages'), path.join(root, 'dist', 'pages'));
      },
    },
  ],
});
