import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { canonicalDocumentationLink } from '../../.vitepress/data/redirects.ts';
import { guideSections } from '../../.vitepress/guide/navigation.ts';
import { diagrams } from '../../scripts/guide-diagrams/models.mjs';
import { syncOverview } from '../../scripts/guide-diagrams/pages.mjs';
import { escapeHtml } from '../../scripts/guide-diagrams/primitives.mjs';
import { renderHtml } from '../../scripts/guide-diagrams/render.mjs';
import { checkGeometry, geometry } from './diagram-geometry.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const descendants = (item) => (item.items ?? []).flatMap((child) => [child.link, ...descendants(child)]).filter(Boolean);
const flatten = (items) => items.flatMap((item) => [item, ...flatten(item.items ?? [])]);
const destinations = flatten(guideSections);

test('accepted topic diagrams keep visible routes to the material they explain after regrouping', () => {
    assert.equal(diagrams.length, 25);
    assert.equal(new Set(diagrams.map((diagram) => diagram.key)).size, diagrams.length);
    for (const diagram of diagrams) {
        const owner = destinations.find((item) => item.link === diagram.route);
        assert.ok(owner, `${diagram.key}: topic is no longer reachable`);
        const expected = new Set(descendants(owner));
        if (diagram.key === 'scaffolding') expected.add('/en/guide/scaffolding-commands');
        if (diagram.key === 'architecture') expected.add(diagram.route);
        const { nodes } = geometry(diagram.body);
        const covered = [...new Set(nodes.flatMap((node) => node.topics))].sort();
        for (const route of covered) assert.ok(expected.has(canonicalDocumentationLink(route)), `${diagram.key}: diagram points outside its canonical topic: ${route}`);
        for (const node of nodes.filter((node) => node.topics.length)) {
            assert.match(node.markup, /<text[^>]*>[^<]+<\/text>/, `${diagram.key}/${node.id}: metadata without a visible topic`);
            for (const route of node.topics) assert.ok(read(`${route.slice(1)}.md`).length > 100, route);
        }
    }
});

test('self-contained accessible HTML and SSR embeds are reproducible', () => {
    for (const diagram of diagrams) {
        const html = read(`.vitepress/theme/assets/diagrams/guide/${diagram.key}.html`);
        assert.equal(html, renderHtml(diagram), `${diagram.key}: stale artwork`);
        assert.ok(html.includes(`<h1>${escapeHtml(diagram.title)}</h1>`), `${diagram.key}: standalone heading differs from the title`);
        const page = read(`${diagram.route.slice(1)}.md`);
        if (diagram.key === 'scaffolding') {
            assert.match(page, /npx @connectum\/cli init my-service --yes/);
            assert.ok(page.includes('/en/guide/scaffolding-commands'));
        } else {
            assert.equal(page, syncOverview(page, diagram), `${diagram.key}: stale embed or caption`);
            assert.match(page, /<GuideOverview :source="overview" \/>/);
        }
        assert.doesNotMatch(page, /```mermaid|guide-map|GuideFlow/);
        assert.match(html, /<svg[^>]*role="img"[^>]*aria-labelledby="([a-z-]+)-title \1-desc"[^>]*>\s*<title/);
        assert.match(html, /<desc[^>]*>[^<]+<\/desc>/);
        assert.doesNotMatch(html, /<(?:script|link|img|iframe)\b|@import|href="https?:\/\/|box-shadow|GUIDE_SLUG/);
        assert.match(html, new RegExp(`min-width: ${diagram.width}px`));
        assert.match(html, /@media print/);
        assert.ok(diagram.title.length <= 60, diagram.key);
        const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
        assert.equal(new Set(ids).size, ids.length, `${diagram.key}: duplicate accessible IDs`);
    }
    const component = read('.vitepress/theme/components/GuideOverview.vue');
    assert.match(component, /props\.source/);
    assert.match(component, /v-html="artwork\.svg"/);
    assert.doesNotMatch(component, /onMounted|ClientOnly|fetch\(/);
});

test('auth diagram connects credentials, verifiers, policies and context testing', () => {
    const auth = diagrams.find((diagram) => diagram.key === 'auth');
    const { edges } = geometry(auth.body);
    for (const strategy of ['jwt', 'gateway', 'session']) {
        assert.ok(edges.some((edge) => edge.from === 'client' && edge.to === strategy));
        assert.ok(edges.some((edge) => edge.from === strategy && edge.to === 'context'));
    }
    for (const policy of ['code', 'proto']) assert.ok(edges.some((edge) => edge.from === 'context' && edge.to === policy));
});

test('every composition stays within the editorial geometry budget', () => {
    for (const diagram of diagrams) checkGeometry(diagram);
    assert.ok(new Set(diagrams.map((diagram) => diagram.type)).size >= 5, 'Subject-specific visual types must not collapse into one template');
});
