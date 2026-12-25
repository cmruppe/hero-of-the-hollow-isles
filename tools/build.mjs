// Inlines src/*.js into src/index.html and writes docs/index.html (single file).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const outDir = path.join(root, 'docs');

export function sourceFiles() {
  return fs.readdirSync(srcDir).filter(f => /^\d\d_.*\.js$/.test(f)).sort();
}

export function build() {
  const tpl = fs.readFileSync(path.join(srcDir, 'index.html'), 'utf8');
  const js = sourceFiles().map(f => `// ---- ${f} ----\n` + fs.readFileSync(path.join(srcDir, f), 'utf8')).join('\n');
  if (js.includes('</script')) throw new Error('source contains </script');
  const html = tpl.replace('/*__SCRIPTS__*/', () => js);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  const sw = path.join(srcDir, 'sw.js');
  if (fs.existsSync(sw)) fs.copyFileSync(sw, path.join(outDir, 'sw.js'));
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  return { bytes: Buffer.byteLength(html), lines: js.split('\n').length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = build();
  console.log(`built docs/index.html: ${(r.bytes / 1024).toFixed(1)} KB, ${r.lines} JS lines`);
}
