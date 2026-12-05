/**
 * Validate every GraphQL operation in src/ and scripts/ against src/api/schema.graphql.
 * Run with `npm run graphql:validate`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { buildSchema, parse, validate } from 'graphql';

const root = join(import.meta.dirname, '..');
const schema = buildSchema(readFileSync(join(root, 'src/api/schema.graphql'), 'utf8'));
const roots = [join(root, 'src'), join(root, 'scripts')];
const exts = new Set(['.ts', '.tsx', '.js', '.cjs', '.mjs']);

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist') continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path, out);
    else if (exts.has(extname(name)) && name !== 'validate-graphql.mjs') out.push(path);
  }
  return out;
}

function extractLiterals(source) {
  const literals = [];
  const n = source.length;
  let i = 0;
  while (i < n) {
    const c = source[i];
    if (c === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (c === '"' || c === "'") {
      const quote = c;
      let j = i + 1;
      let body = '';
      while (j < n && source[j] !== quote) {
        if (source[j] === '\\') {
          body += source[j + 1] ?? '';
          j += 2;
          continue;
        }
        body += source[j++];
      }
      literals.push(body);
      i = j + 1;
      continue;
    }
    if (c === '`') {
      let j = i + 1;
      let body = '';
      while (j < n && source[j] !== '`') {
        if (source[j] === '\\') {
          body += source[j + 1] ?? '';
          j += 2;
          continue;
        }
        if (source[j] === '$' && source[j + 1] === '{') {
          let k = j + 2;
          let depth = 1;
          let expr = '';
          while (k < n && depth > 0) {
            const ch = source[k];
            if (ch === '{') depth++;
            else if (ch === '}') depth--;
            if (depth > 0) expr += ch;
            k++;
          }
          body += '${' + expr + '}';
          j = k;
          continue;
        }
        body += source[j++];
      }
      literals.push(body);
      i = j + 1;
      continue;
    }
    i++;
  }
  return literals;
}

function materialize(raw, literals) {
  const simple = literals.map((text) => text.replace(/\$\{i\}/g, '0'));
  const varDefs = simple.find((text) => /^\$v0:\s*ID!\s*$/.test(text.trim()));
  const body = simple.find((text) => /^\s*a0:\s*scenario\(/.test(text.trim()));
  return raw.replace(/\$\{([^}]+)\}/g, (_, expr) => {
    const name = expr.trim();
    if (name === 'i') return '0';
    if (name === 'varDefs' && varDefs) return varDefs.trim();
    if (name === 'body' && body) return body.trim();
    return '';
  });
}

const files = roots.flatMap((dir) => walk(dir, []));
const failures = [];
let count = 0;

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const literals = extractLiterals(source);
  for (const literal of literals) {
    const doc = materialize(literal, literals).trim();
    if (!/^(query|mutation|subscription)\b/.test(doc)) continue;
    count++;
    const rel = file.slice(root.length + 1);
    try {
      const ast = parse(doc);
      const errors = validate(schema, ast);
      if (errors.length) {
        failures.push(`${rel}: ${errors.map((error) => error.message).join('; ')}`);
      }
    } catch (error) {
      failures.push(`${rel}: ${error.message}`);
    }
  }
}

if (!count) {
  console.error('No GraphQL operations found.');
  process.exit(1);
}

if (failures.length) {
  console.error(`Validated ${count} operations; ${failures.length} failed:`);
  for (const failure of failures) console.error(' - ' + failure);
  process.exit(1);
}

console.log(`Validated ${count} GraphQL operations in ${files.length} files.`);
