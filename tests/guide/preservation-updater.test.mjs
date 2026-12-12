import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

test('the guide updater preserves reviewed fixtures and refuses unrelated prose changes', (t) => {
    const root = new URL('../../', import.meta.url);
    const cwd = mkdtempSync(join(tmpdir(), 'guide-preservation-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const script = 'scripts/update-guide-preservation.mjs';
    const fixtures = ['tests/guide/preserved-sections.json', 'tests/guide/release-target-edits.json'];
    const pages = JSON.parse(readFileSync(new URL(fixtures[0], root), 'utf8'));
    const files = [script, ...fixtures, 'tests/guide/navigation-preservation.mjs', '.vitepress/data/redirects.ts', '.vitepress/data/site.json'];
    for (const path of [...files, ...pages.map(({ detail }) => detail.slice(1) + '.md')]) {
        mkdirSync(dirname(join(cwd, path)), { recursive: true });
        copyFileSync(new URL(path, root), join(cwd, path));
    }

    // Read the original Git history while keeping all fixture writes in the test directory.
    const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: root, encoding: 'utf8' }).trim();
    const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env: { ...process.env, GIT_DIR: gitDir } });
    const unchanged = () => {
        for (const path of fixtures) assert.deepEqual(readFileSync(join(cwd, path)), readFileSync(new URL(path, root)), path);
    };
    for (const args of [[], [], ['--release-baseline', 'af3181be542acd123e84d3a6ac8fac82d71df2f3']]) {
        const result = run(...args);
        assert.equal(result.status, 0, result.stderr);
        unchanged();
    }
    appendFileSync(join(cwd, 'en/guide/events/concepts.md'), '\nUnreviewed change to event delivery.\n');
    const rejected = run();
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /events\/concepts: changes exceed/);
    unchanged();
});
