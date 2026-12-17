import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { movedTestingSections } from '../../.vitepress/guide/testing-sections.ts';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('the former testing details retain focused destinations and a shared no-JS fallback', () => {
    assert.deepEqual(
        movedTestingSections.map(({ id }) => id),
        ['test-server', 'mock-context', 'parity-scenarios'],
    );
    for (const { id, to } of movedTestingSections) {
        assert.equal(to, `/en/guide/testing/integration#${id}`);
        assert.ok(read('en/guide/testing/integration.md').includes(`{#${id}}`));
    }
    assert.match(read('en/guide/testing.md'), /<MovedGuideSections :entries="movedTestingSections"/);
});
