import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findRedirect, redirectTarget } from '../../.vitepress/data/redirects.ts';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const source = read('en/guide/production/architecture.md');

test('all three architecture diagrams stay embedded and their implementations remain byte-identical', () => {
    const hashes = JSON.parse(read('tests/guide/architecture-diagrams.json'));
    assert.equal(Object.keys(hashes).length, 6);
    for (const [path, expected] of Object.entries(hashes)) assert.equal(createHash('sha256').update(read(path)).digest('hex'), expected, path);
    assert.equal((source.match(/<GuideOverview :source="overview" \/>/g) ?? []).length, 1);
    assert.equal((source.match(/<RuntimeCompositionDiagram \/>/g) ?? []).length, 1);
    assert.equal((source.match(/<CatalogRoutingDiagram \/>/g) ?? []).length, 1);
    assert.match(source, /assets\/diagrams\/guide\/architecture\.html\?raw/);
});

test('the former detail page redirects every existing section to its canonical heading', () => {
    const entry = findRedirect('/en/guide/production/architecture-details');
    assert.equal(entry.to, '/en/guide/production/architecture');
    assert.equal(Object.keys(entry.fragments).length, 9);
    for (const [id, destination] of Object.entries(entry.fragments)) {
        assert.equal(destination, `${entry.to}#${id}`);
        assert.equal(redirectTarget(entry, `#${id}`), destination);
    }
    assert.match(read('en/guide/production/architecture-details.md'), /docType: compatibility/);
    assert.ok(!JSON.parse(read('.vitepress/guide/sections.json')).some((section) => section.route === entry.to));
    assert.ok(!JSON.parse(read('tests/guide/preserved-sections.json')).some((section) => section.route === entry.to));
});
