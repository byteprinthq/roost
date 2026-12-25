// node tests/words.mjs: no word of another chat service stands in what the search of the designs looks through.
import assert from 'node:assert';
import fs from 'node:fs';

const text = fs.readFileSync(new URL('../src/designer/designs.ts', import.meta.url), 'utf8');
const words = [...text.matchAll(/\bwords: '([^']*)'/g)].map((found) => found[1]);
assert.ok(words.length > 0, 'no search words found');
assert.deepStrictEqual(words.filter((one) => /discord/i.test(one)), []);
console.log(`words: ${words.length} designs, fine`);
