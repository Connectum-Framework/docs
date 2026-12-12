import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import site from '../../.vitepress/data/site.json' with { type: 'json' };
import { checkRegistry, checkSourceLines, pinApiSources, planBuild, scopeArchivedMarkdown } from '../../scripts/lib/release-build.mjs';

const revision = 'a'.repeat(40);
const current = { version: '2.1.x', base: '/', frameworkRevision: revision };
const archive = { version: '2.0.x', base: '/v/2.0/', frameworkRevision: 'b'.repeat(40), docsRevision: 'c'.repeat(40) };
const source = { documentedVersion: current.version, releases: [current, archive] };

test('the published site accepts only registered releases with immutable archive sources', () => {
    checkRegistry(site);
    assert.deepEqual(planBuild(source, []), { output: 'dist', releases: [current, archive] });
    for (const change of [
        { base: '/v/../' }, { base: '/' }, { docsRevision: undefined }, { docsRevision: 'main' },
        { frameworkRevision: 'v2.0.0' }, { version: current.version }, { version: '2.0.0' },
    ]) {
        assert.throws(() => checkRegistry({ ...source, releases: [current, { ...archive, ...change }] }));
    }
    assert.throws(() => checkRegistry({ ...source, documentedVersion: '1.0.x' }));
});

test('preview stages a new root and the former root as an archive without changing production inputs', () => {
    const draft = 'd'.repeat(40);
    const head = 'f'.repeat(40);
    const args = ['--preview', '2.2.x', draft, revision];
    assert.deepEqual(planBuild(source, args, head), {
        output: 'preview-dist',
        previewRevision: draft,
        releases: [
            { version: '2.2.x', base: '/', frameworkRevision: revision },
            { ...current, base: '/v/2.1/', docsRevision: head },
            archive,
        ],
    });
    assert.equal(source.releases[0].base, '/');
    assert.throws(() => planBuild(source, ['--preview'], head));
    assert.throws(() => planBuild(source, ['--preview', '2.2.x', 'main', revision], head));
    assert.throws(() => planBuild(source, args, 'HEAD'));
});

test('only TypeDoc source links are pinned, and incompatible source revisions are rejected', (t) => {
    const root = mkdtempSync(join(tmpdir(), 'docs-source-links-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const file = join(root, 'function.md');
    const prefix = 'https://github.com/Connectum-Framework/connectum/blob/';
    const source = 'Defined in: [a.ts:4](' + prefix + 'main/packages/a/src/a.ts#L4)\n[readme](' + prefix + 'main/README.md)';
    writeFileSync(file, source);
    pinApiSources(root, revision);
    assert.equal(readFileSync(file, 'utf8'), source.replace('main/packages', revision + '/packages'));
    assert.throws(() => pinApiSources(root, archive.frameworkRevision), /Unexpected source revision/);
    writeFileSync(file, source.replace('#L4', '#bad'));
    assert.throws(() => pinApiSources(root, revision), /Unpinned source/);
});

test('a nonempty but unrelated line cannot stand in for the documented function', () => {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const files = new Map([['package.json', [{ number: 1, symbol: 'createJwtAuthInterceptor' }]]]);
    assert.throws(() => checkSourceLines(files, head, '.'), /Expected createJwtAuthInterceptor/);
});

test('a missing snapshot fails before any output is assembled', () => {
    assert.throws(() => execFileSync(process.execPath, [
        'scripts/build-releases.mjs', '--preview', '9999.0.x', '0'.repeat(40), revision,
    ], { stdio: 'pipe' }), /rev-parse --verify/);
});

test('links in exported Markdown stay inside an archive without changing code samples', (t) => {
    const root = mkdtempSync(join(tmpdir(), 'docs-markdown-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const source = '[Guide](/en/guide/about#start)\n`[raw](/en/api/)`\n```md\n[raw](/en/api/)\n```\n';
    const files = ['llms-full.txt', 'page.md'];
    for (const file of files) writeFileSync(join(root, file), source);
    scopeArchivedMarkdown(root, '/');
    assert.equal(readFileSync(join(root, files[0]), 'utf8'), source);
    scopeArchivedMarkdown(root, archive.base);
    scopeArchivedMarkdown(root, archive.base);
    for (const file of files) assert.equal(readFileSync(join(root, file), 'utf8'), source.replace('](/en/guide', '](/v/2.0/en/guide'));
});
