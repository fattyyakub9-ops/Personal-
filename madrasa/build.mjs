// Builds the site into public/: one bundled script, one stylesheet, the page and the app manifest.
import { build } from 'esbuild';
import fs from 'fs';
const v = Date.now().toString(36);
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: 'public/app.js', legalComments: 'none' });
fs.writeFileSync('public/app.css', fs.readFileSync('src/style.css', 'utf8') + fs.readFileSync('src/shell.css', 'utf8') + fs.readFileSync('src/landing.css', 'utf8'));
fs.writeFileSync('public/sw.js', fs.readFileSync('src/sw.js', 'utf8').replaceAll('__V__', v));
fs.writeFileSync('public/index.html', fs.readFileSync('src/index.html', 'utf8').replaceAll('__V__', v));
fs.writeFileSync('public/manifest.webmanifest', JSON.stringify({
  name: 'إدارة المراكز والمدارس · Centres & Schools Manager', short_name: 'المراكز والمدارس', start_url: './', display: 'standalone',
  background_color: '#f4f6f4', theme_color: '#0b3d2e', dir: 'auto',
  icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }, { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }],
}, null, 1));
// Published copy for GitHub Pages (repo root /docs, served from this branch)
fs.rmSync('../docs', { recursive: true, force: true });
fs.cpSync('public', '../docs', { recursive: true });
fs.writeFileSync('../docs/.nojekyll', '');
console.log('built', v, (fs.statSync('public/app.js').size / 1024).toFixed(0) + ' KB');
