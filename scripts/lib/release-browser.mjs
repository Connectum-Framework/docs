import assert from 'node:assert/strict';
import { checkRegistry } from './release-build.mjs';

export function browserPlan(releases, preview) {
    checkRegistry({ documentedVersion: releases?.[0]?.version, releases });
    const [current, ...archives] = releases;
    if (preview) assert.ok(archives.length, 'Expected a preview with an archived release');

    // This symbol first appeared in 1.4. Keep that historical comparison
    // independent of which release currently occupies the site root.
    const before = releases.find(({ version }) => version === '1.3.x');
    const after = releases.find(({ version }) => version === '1.4.x');
    return { current, archives, before, after };
}
