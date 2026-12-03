import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const projects = JSON.parse(readFileSync(new URL('../../src/data/projects.json', import.meta.url)));
const highlights = projects.filter(({ grupo }) => grupo === 'destaque');
assert.deepEqual(highlights.map(({ nome }) => nome), ['N1 GuidePro', 'CVCerto', 'Livro de Receitas 3.0']);
assert.equal(highlights[1].repo, 'https://github.com/SirReinato/CVCerto');
assert.ok(!highlights[1].url);
for (const { nome, repo } of projects.filter(({ id }) => [1, 2].includes(id))) {
  assert.ok(!repo, nome);
}
assert.deepEqual(projects.filter(({ grupo }) => grupo === 'estudo-de-caso').map(({ id }) => id), [2, 1]);
assert.equal(new Set(projects.map(({ id }) => id)).size, projects.length);
