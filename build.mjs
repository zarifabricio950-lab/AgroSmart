import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises';

await mkdir('dist/server', { recursive: true });
await cp('web', 'dist/client', { recursive: true });
await copyFile('worker/index.js', 'dist/server/index.js');
await writeFile('dist/server/wrangler.json', JSON.stringify({
  name: 'agrosmart-invernadero',
  main: 'index.js',
  compatibility_date: '2026-11-27',
  assets: { directory: '../client', binding: 'ASSETS' }
}, null, 2) + '\n', 'utf8');
