import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const candidates = [
  'typescript',
  '/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js',
  '/usr/local/lib/node_modules/typescript/lib/typescript.js'
];
let ts;
for (const candidate of candidates) {
  try {
    ts = require(candidate);
    break;
  } catch {
    // try next candidate
  }
}

if (!ts) {
  console.log('TypeScript package not found; skipping dependency-free static transpile smoke check.');
  process.exit(0);
}

const roots = ['apps/api/src', 'apps/web', 'packages/shared/src', 'prisma'];
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.next', 'dist', 'coverage'].includes(entry.name)) continue;
      walk(path);
    } else if (['.ts', '.tsx'].includes(extname(entry.name)) && !entry.name.endsWith('.d.ts')) {
      files.push(path);
    }
  }
}
for (const root of roots) if (existsSync(root)) walk(root);

const failures = [];
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const result = ts.transpileModule(source, {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
      isolatedModules: true
    }
  });
  const diagnostics = (result.diagnostics ?? []).filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error);
  for (const diagnostic of diagnostics) {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
    const pos = diagnostic.file && typeof diagnostic.start === 'number' ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start) : null;
    const location = pos ? `${file}:${pos.line + 1}:${pos.character + 1}` : file;
    failures.push(`${location} ${message}`);
  }
}

if (failures.length > 0) {
  console.error('Static transpile smoke check failed:');
  for (const failure of failures.slice(0, 50)) console.error(`- ${failure}`);
  if (failures.length > 50) console.error(`...and ${failures.length - 50} more`);
  process.exit(1);
}

console.log(`Static transpile smoke check passed for ${files.length} TypeScript/TSX files.`);
