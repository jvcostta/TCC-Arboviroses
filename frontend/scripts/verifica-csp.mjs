// Falha o build se dist/ tiver algo que a CSP da API bloqueia:
// <script> sem src, <style>, atributo style="" ou handlers on*="".
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const raiz = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const regras = [
  [/<script(?![^>]*\bsrc=)[^>]*>/i, '<script> inline'],
  [/<style[\s>]/i, '<style> inline'],
  [/\sstyle\s*=/i, 'atributo style'],
  [/\son[a-z]+\s*=/i, 'handler on* inline'],
];
const problemas = [];
const percorre = (dir) => {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) percorre(caminho);
    else if (nome.endsWith('.html')) {
      const html = readFileSync(caminho, 'utf8');
      for (const [re, rotulo] of regras) {
        const m = html.match(re);
        if (m) problemas.push(`${caminho}: ${rotulo} (${m[0].slice(0, 60)})`);
      }
    }
  }
};
percorre(raiz);
if (problemas.length) {
  console.error('Violações de CSP em dist/:\n' + problemas.join('\n'));
  process.exit(1);
}
console.log('verifica-csp: nenhum inline em dist/.');
