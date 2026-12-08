// Builds one self-contained, offline index.html (no server, no network).
import {build} from 'esbuild';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
const here = path.dirname(new URL(import.meta.url).pathname);
const r = (...p) => path.join(here, ...p);
const result = await build({entryPoints: [r('src/main.js')], bundle: true, write: false, minify: true, format: 'iife', target: 'es2020', loader: {'.json': 'json'}});
const css = await readFile(r('src/style.css'), 'utf8');
const template = await readFile(r('src/template.html'), 'utf8');
const script = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = template.replace('/* STYLE */', () => css).replace('/* SCRIPT */', () => script);
await writeFile(r('index.html'), html);
console.log(`index.html built — ${Math.round(html.length / 1024)} KB`);
