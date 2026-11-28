/**
 * "Build" do site estático: apenas copia os arquivos publicáveis para _site/.
 * Não há transpilação nem bundling; o navegador carrega os módulos ES direto.
 *
 * Uso: node scripts/build.js
 */
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');

/** Arquivos e pastas que vão para o GitHub Pages. */
const PUBLIC = ['index.html', 'css', 'js'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const entry of PUBLIC) cpSync(join(root, entry), join(out, entry), { recursive: true });
// Desativa o processamento Jekyll do GitHub Pages (servimos arquivos como estão).
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Site gerado em ${out}`);
