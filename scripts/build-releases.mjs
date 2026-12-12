import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { basename, join, resolve } from 'node:path';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { checkPublishedRelease, pinApiSources, planBuild, scopeArchivedMarkdown } from './lib/release-build.mjs';
import { validateSiteMetadata } from './lib/site-metadata.mjs';

const root = resolve(import.meta.dirname, '..');
const framework = process.env.CONNECTUM_FRAMEWORK_ROOT && resolve(process.env.CONNECTUM_FRAMEWORK_ROOT);
const manifest = '.vitepress/data/site.json';
const readSite = (directory) => JSON.parse(readFileSync(join(directory, manifest), 'utf8'));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const args = process.argv.slice(2);
const { releases, output, previewRevision } = planBuild(readSite(root), args, args.length ? git('rev-parse', 'HEAD') : undefined);
const destination = join(root, '.vitepress', output);
const temp = join(root, '.tmp');
mkdirSync(temp, { recursive: true });
const staging = mkdtempSync(join(temp, 'docs-'));
const artifact = join(staging, 'artifact');

function prepareRelease(directory, release, revision) {
    mkdirSync(directory);
    const copy = (path) => cpSync(join(root, path), join(directory, path), {
        recursive: true,
        filter: (file) => !(revision && file === join(root, '.vitepress/theme/assets'))
            && !['node_modules', '.temp', 'cache', 'dist', 'preview-dist'].includes(basename(file)),
    });
    if (revision) {
        assert.equal(git('rev-parse', '--verify', revision + '^{commit}'), revision);
        const paths = ['en', 'public', '.vitepress'];
        assert.doesNotMatch(git('ls-tree', '-r', revision, '--', ...paths), /^120000 /m, 'Unexpected symlink in snapshot');
        const archive = join(staging, 'snapshot.tar');
        git('archive', '--output', archive, revision, '--', ...paths);
        execFileSync('tar', ['-xf', archive, '-C', directory]);
        const snapshot = readSite(directory);
        if (release.docsRevision) {
            assert.equal(snapshot.documentedVersion, release.version, 'Archive version differs from its manifest');
            if (snapshot.releases) assert.equal(snapshot.releases[0].frameworkRevision, release.frameworkRevision);
        }
        // Keep the content, redirects, diagrams and examples frozen. The shell
        // must still know about releases published after the snapshot.
        for (const path of ['.vitepress/config.ts', '.vitepress/config', '.vitepress/plugins', '.vitepress/theme']) {
            copy(path);
        }
    } else {
        for (const path of ['en', 'public', '.vitepress']) copy(path);
    }
    for (const path of ['package.json', 'index.md']) copy(path);
    if (revision) {
        // Earlier home pages used an import relative to en/. Root includes
        // resolve the import from a different directory.
        const home = join(directory, 'en/index.md');
        const page = readFileSync(home, 'utf8');
        writeFileSync(home, page.replace("from '../.vitepress/theme/components/HomePage.vue'", "from '/.vitepress/theme/components/HomePage.vue'"));
        // The archived home page owns its title, description and server example.
        cpSync(home, join(directory, 'index.md'));
    }
    const site = { ...readSite(directory), documentedVersion: release.version, releases };
    writeFileSync(join(directory, manifest), JSON.stringify(site, null, 4) + '\n');
    pinApiSources(join(directory, 'en/api'), release.frameworkRevision, framework);
}

try {
    for (const release of releases) {
        const directory = join(staging, release.version);
        const revision = release.docsRevision ?? previewRevision;
        console.log('Building', release.version, release.base, revision ?? 'working tree');
        if (framework && (!previewRevision || release.docsRevision)) checkPublishedRelease(framework, release);
        prepareRelease(directory, release, revision);
        execFileSync(process.execPath, [join(root, 'node_modules/vitepress/bin/vitepress.js'), 'build'], {
            cwd: directory,
            stdio: 'inherit',
        });
        const built = join(directory, '.vitepress/dist');
        scopeArchivedMarkdown(built, release.base);
        for (const file of ['index.html', 'en/index.html', 'en/api/index.html', 'llms.txt', 'llms-full.txt', 'hashmap.json', 'sitemap.xml']) {
            assert.ok(existsSync(join(built, file)), 'Missing ' + release.version + ' output: ' + file);
        }
        const metadataErrors = validateSiteMetadata(built, { base: release.base, redirects: readSite(directory).redirects });
        assert.equal(metadataErrors.length, 0, metadataErrors.join('\n'));
        for (const entry of ['index.html', 'en/index.html']) {
            const html = readFileSync(join(built, entry), 'utf8');
            assert.match(html, /class="VPHome"/, 'Missing home layout at ' + entry);
            assert.doesNotMatch(html, /http-equiv="refresh"/i, 'Unexpected home redirect at ' + entry);
        }
        const sitemap = readFileSync(join(built, 'sitemap.xml'), 'utf8');
        const locations = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url));
        const home = 'https://connectum.dev' + release.base;
        assert.ok(locations.has(home) && !locations.has(home + 'en/'), 'Expected one canonical homepage at ' + home);
        assert.ok([...locations].every((url) => url.startsWith(home)), 'Sitemap crosses release boundaries');
        const target = join(artifact, release.base);
        mkdirSync(resolve(target, '..'), { recursive: true });
        renameSync(built, target);
    }
    // The preview and published site have different release lists. Browser
    // checks must use the exact list that produced the site they are testing.
    writeFileSync(join(artifact, 'releases.json'), JSON.stringify(releases, null, 2) + '\n', { flag: 'wx' });
    rmSync(destination, { recursive: true, force: true });
    renameSync(artifact, destination);
    console.log('Documentation assembled in ' + destination);
} finally {
    rmSync(staging, { recursive: true, force: true });
}
