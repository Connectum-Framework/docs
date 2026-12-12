import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fragmentId, releaseTarget, sectionTarget } from '../../.vitepress/theme/releaseTarget.ts';

const origin = 'https://connectum.dev';
const archive = '/v/1.3/';

test('switches preserve nested routes, fragments and repeated query parameters in both directions', () => {
    const current = new URL('/en/api/@connectum/auth/functions/createJwtAuthInterceptor?runtime=bun&pm=npm&tag=a&tag=b#parameters', origin);
    const target = releaseTarget(current, '/', archive);
    assert.equal(target.href, origin + '/v/1.3/en/api/@connectum/auth/functions/createJwtAuthInterceptor?runtime=bun&pm=npm&tag=a&tag=b#parameters');
    assert.equal(releaseTarget(target, archive, '/').href, current.href);
    assert.throws(() => releaseTarget(current, archive, '/'), /outside/);
});

test('the legacy home alias and static filenames switch to the canonical destination', () => {
    for (const home of ['/', '/en/', '/index.html', '/en/index.html']) {
        assert.equal(releaseTarget(new URL(home + '?pm=npm#home-title', origin), '/', archive).href, origin + '/v/1.3/?pm=npm#home-title');
    }
    assert.equal(releaseTarget(new URL('/v/1.3/en/api/index.html', origin), archive, '/').pathname, '/en/api/');
    assert.equal(releaseTarget(new URL('/v/1.3/en/builder.html', origin), archive, '/').pathname, '/en/builder');
});

test('missing pages keep the chosen version and options without forwarding a stale anchor', () => {
    for (const [path, destination] of [
        ['en/api/@connectum/auth/interfaces/ClaimsMapping', 'en/api/'],
        ['en/guide/auth/jwt', 'en/guide/about'],
        ['en/migration/example', 'en/migration/'],
        ['en/contributing/example', 'en/contributing/'],
        ['en/guide/about', ''],
        ['en/builder', ''],
    ]) {
        const page = new URL(archive + path + '?pm=npm#obsolete', origin);
        assert.equal(sectionTarget(page, archive).href, origin + archive + destination + '?pm=npm');
    }
    assert.equal(fragmentId('#%C3%A9tape'), 'étape');
    assert.equal(fragmentId('#%E0'), '%E0');
});
