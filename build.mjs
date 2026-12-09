// Makes the small files the site serves: src/app.js -> public/app.js, src/style.css -> public/style.css.
// Edit the files in src/, then run: npm i --no-save esbuild  and  node build.mjs  (Node 18+), then deploy.
import { build } from 'esbuild';
await build({ entryPoints: ['src/app.js'], outfile: 'public/app.js', minify: true, target: 'es2019', legalComments: 'none', allowOverwrite: true });
await build({ entryPoints: ['src/style.css'], outfile: 'public/style.css', minify: true, target: 'chrome80', legalComments: 'none', allowOverwrite: true });
