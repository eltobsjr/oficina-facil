import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('o gerador do openapi.json importa todos os módulos', () => {
  const gerador = readFileSync('src/scripts/gerar-openapi.ts', 'utf8');
  for (const modulo of readdirSync('src/modules')) {
    expect(gerador).toContain(`'../modules/${modulo}/index.js'`);
  }
});
