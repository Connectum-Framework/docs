import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sha = /^[0-9a-f]{40}$/;
const line = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.x$/;
const archiveBase = (version) => '/v/' + version.slice(0, -2) + '/';

export function checkRegistry({ documentedVersion, releases }) {
    assert.ok(Array.isArray(releases) && releases.length, 'Missing release registry');
    assert.equal(releases[0].version, documentedVersion, 'The first release must match documentedVersion');
    const seen = new Set();
    for (const [index, release] of releases.entries()) {
        assert.match(release.version, line, 'Expected a minor release line');
        assert.ok(!seen.has(release.version), 'Duplicate release ' + release.version);
        seen.add(release.version);
        assert.equal(release.base, index === 0 ? '/' : archiveBase(release.version), 'Unexpected release base');
        assert.match(release.frameworkRevision, sha, 'Expected an immutable framework commit');
        if (index) assert.match(release.docsRevision, sha, 'Expected an immutable docs commit');
        else assert.equal(release.docsRevision, undefined, 'The current documentation comes from this checkout');
    }
}

// Preview uses a separate output tree. No draft SHA is part of the production registry.
export function planBuild(site, args, head) {
    checkRegistry(site);
    if (!args.length) return { output: 'dist', releases: site.releases };
    const [option, version, docsRevision, frameworkRevision] = args;
    assert.ok(option === '--preview' && args.length === 4, 'Expected --preview <major.minor.x> <docs SHA> <framework SHA>');
    const [current, ...archives] = site.releases;
    const releases = [
        { version, base: '/', frameworkRevision },
        { ...current, base: archiveBase(current.version), docsRevision: head },
        ...archives,
    ];
    checkRegistry({ documentedVersion: version, releases });
    assert.match(docsRevision, sha, 'Expected a draft docs commit');
    return { output: 'preview-dist', releases, previewRevision: docsRevision };
}

export function checkSourceLines(files, revision, framework) {
    const git = (...args) => execFileSync('git', ['-C', framework, ...args], { encoding: 'utf8' });
    assert.equal(git('rev-parse', '--verify', revision + '^{commit}').trim(), revision);
    for (const [file, references] of files) {
        const lines = git('show', revision + ':' + file).split('\n');
        for (const { number, symbol } of references) {
            const text = lines[number - 1]?.trim();
            const location = revision + ':' + file + ':' + number;
            assert.ok(text, 'Missing source at ' + location);
            if (symbol) assert.ok(text.includes(symbol), 'Expected ' + symbol + ' at ' + location);
        }
    }
}

export function checkPublishedRelease(framework, release) {
    const tags = execFileSync('git', ['-C', framework, 'tag', '--points-at', release.frameworkRevision], { encoding: 'utf8' });
    const prefix = 'v' + release.version.slice(0, -1);
    assert.ok(tags.split('\n').some((tag) => tag.startsWith(prefix) && /^\d+$/.test(tag.slice(prefix.length))),
        'No release tag for ' + release.version + ' at ' + release.frameworkRevision);
}

// vitepress-plugin-llms prefixes the table of contents and frontmatter,
// but preserves root-relative links inside the generated Markdown.
export function scopeArchivedMarkdown(directory, base) {
    if (base === '/') return;
    for (const file of readdirSync(directory, { recursive: true })) {
        if (file !== 'llms-full.txt' && !file.endsWith('.md')) continue;
        const path = join(directory, file);
        const source = readFileSync(path, 'utf8');
        let fence = '';
        const scoped = source.split('\n').map((line) => {
            if (fence) {
                if (line.trim() === fence) fence = '';
                return line;
            }
            fence = line.match(/^\s*(`{3,}|~{3,})/)?.[1] ?? '';
            if (fence) return line;
            return line.replace(/(`+).*?\1|\]\(\/en\//g, (text) => text === '](/en/' ? '](' + base + 'en/' : text);
        }).join('\n');
        if (source !== scoped) writeFileSync(path, scoped);
    }
}

// Only rewrite generated TypeDoc source links in the disposable input tree.
export function pinApiSources(directory, revision, framework) {
    const files = new Map();
    const prefix = 'https://github.com/Connectum-Framework/connectum/blob/';
    const sourceLink = /https:\/\/github\.com\/Connectum-Framework\/connectum\/blob\/([^/]+)\/(packages\/[\w./-]+)#L(\d+)/g;
    let count = 0;
    for (const file of readdirSync(directory, { recursive: true })) {
        if (!file.endsWith('.md')) continue;
        const path = join(directory, file);
        const source = readFileSync(path, 'utf8');
        const symbol = source.match(/^# Function: (\w+)\(\)/m)?.[1];
        const pinned = source.replace(sourceLink, (_, ref, name, number) => {
            assert.ok(ref === 'main' || ref === revision, 'Unexpected source revision in ' + file);
            assert.ok(!name.includes('..'), 'Invalid source path in ' + file);
            if (!files.has(name)) files.set(name, []);
            files.get(name).push({ number: Number(number), symbol });
            count++;
            return prefix + revision + '/' + name + '#L' + number;
        });
        if (source !== pinned) writeFileSync(path, pinned);
        assert.ok(!pinned.includes(prefix + 'main/packages/'), 'Unpinned source in ' + file);
    }
    assert.ok(count > 0, 'No TypeDoc source links found');
    if (framework) checkSourceLines(files, revision, framework);
    console.log(count + ' API links pinned to ' + revision + (framework ? ', source lines checked' : ''));
}
