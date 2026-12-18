/**
 * Refresh src/api/schema.graphql from the live API via introspection.
 *
 * The server currently advertises __SearchResult and __SchemaDefinition.
 * Names starting with "__" are reserved, so those types are removed before
 * the schema is printed. Re-run with `npm run schema:fetch`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildClientSchema, buildSchema, getIntrospectionQuery, printSchema } from 'graphql';

const ENDPOINT = 'https://production-api.waremu.com/graphql/';
const RESERVED_TYPES = ['__SearchResult', '__SchemaDefinition'];
const outFile = join(dirname(fileURLToPath(import.meta.url)), '..', 'src/api/schema.graphql');

const query = getIntrospectionQuery({
  descriptions: true,
  specifiedByUrl: true,
  directiveIsRepeatable: true,
  schemaDescription: true,
  inputValueDeprecation: true,
});

const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json',
    // The production endpoint expects a User-Agent on introspection requests.
    'user-agent': 'rorleaderboard-schema-fetch/1.0',
  },
  body: JSON.stringify({ query }),
});
if (!response.ok) {
  throw new Error(`Introspection failed: HTTP ${response.status}`);
}
const payload = await response.json();
if (payload.errors?.length) {
  throw new Error(payload.errors.map((error) => error.message).join('\n'));
}

const types = payload.data?.__schema?.types;
if (!Array.isArray(types)) {
  throw new Error('Introspection response did not include __schema.types');
}
const present = new Set(types.map((type) => type.name));
const missing = RESERVED_TYPES.filter((name) => !present.has(name));
if (missing.length) {
  console.warn(`Reserved types not in this introspection result: ${missing.join(', ')}`);
}
payload.data.__schema.types = types.filter((type) => !RESERVED_TYPES.includes(type.name));

const sdl = `${printSchema(buildClientSchema(payload.data)).trim()}\n`;
for (const name of RESERVED_TYPES) {
  if (sdl.includes(name)) {
    throw new Error(`Printed schema still contains reserved type ${name}`);
  }
}
buildSchema(sdl);
writeFileSync(outFile, sdl);
console.log(`Wrote ${outFile} (${sdl.length} bytes)`);
