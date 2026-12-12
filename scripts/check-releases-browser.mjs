import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { browserPlan } from './lib/release-browser.mjs';

const { values } = parseArgs({ options: { url: { type: 'string', default: 'http://127.0.0.1:4185' }, preview: { type: 'boolean' } } });
assert.ok(process.env.PLAYWRIGHT_MODULE, 'Set PLAYWRIGHT_MODULE to the installed Playwright index.mjs.');
const { chromium } = await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const origin = new URL(values.url).origin;
const registry = await fetch(new URL('/releases.json', origin), { signal: AbortSignal.timeout(10000) });
assert.equal(registry.status, 200, registry.url);
const releases = await registry.json();
const { current, archives, before, after } = browserPlan(releases, values.preview);
console.log('Served releases', releases);
const shared = 'en/api/@connectum/auth/functions/createJwtAuthInterceptor';
const added = 'en/api/@connectum/auth/classes/IdentityMappingError';
const query = '?runtime=bun&pm=npm';
const errors = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function visit(page, path, js = true) {
    const url = origin + path;
    const previous = page.url();
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    if (response) assert.equal(response.status(), 200, url);
    else assert.equal(previous.split('#')[0], url.split('#')[0], 'Only a fragment change can skip the document request');
    if (js) await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__);
    assert.equal(page.url(), url);
}

async function home(page, { version, base }, js) {
    for (const route of ['', 'en/']) {
        await visit(page, base + route + query + '#home-title', js);
        assert.equal(await page.locator('meta[http-equiv="refresh"]').count(), 0);
        assert.equal(await page.locator('.home-page .VPHome .connectum-home').count(), 1);
        assert.equal(await page.locator('.VPDoc').count(), 0);
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://connectum.dev' + base);
        assert.equal(await page.locator('.VPNavBarTitle a').getAttribute('href'), base);
        assert.equal(await page.locator('.release-label').textContent(), version);
        assert.equal(await page.locator('#home-title').innerText(), 'Proto is the single source of truth');
        assert.equal(await page.locator('.home-button--primary').getAttribute('href'), base + 'en/guide/quickstart');
        if (js) await page.locator('.home-deployments[data-phase="ready"]').waitFor();
        const links = await page.locator('.connectum-home a[href^="/"], .VPFooter a[href^="/"]').evaluateAll((nodes) => nodes.map((node) => node.pathname));
        assert.ok(links.length);
        for (const path of links) assert.ok(path.startsWith(base), `${path} escapes ${base}`);
        if (js) {
            assert.equal(await page.locator('html').getAttribute('data-runtime'), 'bun');
            assert.equal(await page.locator('html').getAttribute('data-pm'), 'npm');
        }
    }
}

async function search(page, release) {
    const { version, base, frameworkRevision } = release;
    await visit(page, base);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.locator('#localsearch-input').fill('createJwtAuthInterceptor');
    await page.locator(`#localsearch-list a[href^="${base + shared}"]`).first().click();
    await page.waitForURL((url) => url.pathname === base + shared);
    await page.locator('main h1').filter({ hasText: 'createJwtAuthInterceptor' }).waitFor();
    assert.match(await page.locator('main h1').innerText(), /Function: createJwtAuthInterceptor/);
    const source = await page.locator('main a[href*="/blob/"][href*="/packages/auth/src/jwt-auth-interceptor.ts#L"]').first().getAttribute('href');
    assert.match(source, /^https:\/\/github\.com\/Connectum-Framework\/connectum\/blob\/[0-9a-f]{40}\/packages\/auth\/src\/jwt-auth-interceptor\.ts#L\d+$/);
    assert.ok(source.includes('/blob/' + frameworkRevision + '/'), source);
    if (frameworkRevision === '8a6af2cb8c9aa7390aa95ee9e524e3e23593d756') assert.ok(source.endsWith('#L194'), source);
    assert.equal(await page.locator('.page-context a').first().getAttribute('href'), base + 'en/api/');
    assert.equal(await page.locator('.page-context__version').textContent(), 'Docs ' + version);
    if (base !== '/') assert.equal(await page.locator('a[href*="/edit/main/"]').count(), 0);
    console.log('Search and API context', version, base);
    if (release !== before && release !== after) return;
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.locator('#localsearch-input').fill('IdentityMappingError');
    if (release === before) {
        await page.locator('.VPLocalSearchBox .no-results strong').filter({ hasText: 'IdentityMappingError' }).waitFor();
        assert.equal(await page.locator('#localsearch-list a').count(), 0);
        await page.keyboard.press('Escape');
    } else {
        await page.locator(`#localsearch-list a[href^="${base + added}"]`).first().click();
        await page.waitForURL((url) => url.pathname === base + added);
        await page.locator('main h1').filter({ hasText: 'IdentityMappingError' }).waitFor();
        assert.match(await page.locator('main h1').innerText(), /Class: IdentityMappingError/);
    }
    console.log('IdentityMappingError search', version, release === after ? 'found' : 'absent');
}

async function demos(page, { version, base }) {
    for (const [route, selector, target] of [
        ['', '.home-deployments', 'en/guide/service-communication/resolver-configuration'],
        ['en/guide/quickstart', '.quickstart-showcase', 'en/guide/openapi'],
        ['en/guide/openapi', '.openapi-showcase', 'en/guide/openapi-generation'],
        ['en/builder', '.service-builder', ''],
    ]) {
        await visit(page, base + route);
        const links = await page.locator(selector + ' a[href^="/"]').evaluateAll((nodes) => nodes.map((node) => node.pathname));
        assert.ok(links.includes(base + target), JSON.stringify({ route, links, target }));
        for (const path of links) assert.ok(path.startsWith(base), `${path} escapes ${base}`);
    }
    console.log('Home deployment, quickstart, OpenAPI and builder destinations', version);
}

async function choose(page, version) {
    const menu = page.locator('.release-switcher');
    const summary = menu.locator('summary');
    await summary.press('Enter');
    const link = menu.getByRole('link', { name: version, exact: true });
    await link.waitFor();
    await link.press('Enter');
}

async function switches(page, archive) {
    const menu = page.locator('.release-switcher');
    const summary = menu.locator('summary');
    await visit(page, current.base + shared + query + '#parameters');
    for (const width of [1440, 1024, 960, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await summary.press('Enter');
        const panel = await menu.locator('.release-panel').boundingBox();
        assert.ok(panel && panel.x >= 0 && panel.x + panel.width <= width, JSON.stringify({ width, panel }));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Header overflow at ' + width);
        await page.keyboard.press('Tab');
        assert.equal(await menu.locator('a:focus').textContent(), archives[0].version);
        await page.keyboard.press('Escape');
        assert.equal(await menu.locator('summary:focus').count(), 1);
        assert.equal(await menu.getAttribute('open'), null);
    }
    for (const { version, base } of [archive, current]) {
        await choose(page, version);
        await page.waitForURL(origin + base + shared + query + '#parameters');
        await page.waitForFunction(() => document.querySelector('#app')?.__vue_app__);
        assert.equal(await summary.textContent(), version);
        assert.equal(await page.locator('#parameters').count(), 1);
    }
    console.log('Keyboard, layout and round trip preserving query and fragment passed.');
    await visit(page, current.base + shared + query + '#missing-section');
    await choose(page, archive.version);
    await menu.getByText(`This section is unavailable in ${archive.version}.`).waitFor();
    await menu.getByRole('link', { name: 'Open the page from the top' }).click();
    await page.waitForURL(origin + archive.base + shared + query);
    console.log('Missing section offers the page in the selected release.');
}

async function missingSymbol(page) {
    const menu = page.locator('.release-switcher');
    await visit(page, after.base + added + query);
    await choose(page, before.version);
    await menu.getByText(`This page is unavailable in ${before.version}.`).waitFor();
    await menu.getByRole('link', { name: 'Open the section overview' }).click();
    await page.waitForURL(origin + before.base + 'en/api/' + query);
    assert.equal(await menu.locator('summary').textContent(), before.version);
    console.log('Missing page offers the overview in the selected release.');
}

async function missingOverview(page, archive) {
    const menu = page.locator('.release-switcher');
    const path = 'en/contributing/documentation-style';
    const article = origin + archive.base + path + query;
    const home = origin + archive.base + query;
    const overview = origin + archive.base + 'en/contributing/' + query;
    const response = await page.request.get(home);
    assert.equal(response.status(), 200);
    const html = await response.text();
    assert.match(html, /class="VPHome"/);
    for (const status of [404, 200]) {
        await visit(page, current.base + path + query);
        const missing = (route) => route.fulfill({ status, contentType: 'text/html', body: status === 200 ? html : '' });
        await page.route(article, missing, { times: 1 });
        await page.route(overview, missing, { times: 1 });
        const [articleResponse, overviewResponse] = await Promise.all([
            page.waitForResponse(article, { timeout: 30000 }),
            page.waitForResponse(overview, { timeout: 30000 }),
            choose(page, archive.version),
        ]);
        assert.equal(articleResponse.status(), status);
        assert.equal(overviewResponse.status(), status);
        await menu.getByText(`This page is unavailable in ${archive.version}.`).waitFor();
        await menu.getByRole('link', { name: 'Open the home page' }).click();
        await page.waitForURL(home);
        assert.equal(await menu.locator('summary').textContent(), archive.version);
        assert.equal(await page.locator('.VPHome').count(), 1);
        console.log('Missing page and overview offer the release home.', archive.version, status);
    }
}

async function linkAndDismissal(page, from, to) {
    const source = origin + from.base + shared + query + '#parameters';
    const target = origin + to.base + shared + query + '#parameters';
    await visit(page, from.base + shared + query + '#parameters');
    const summary = page.locator('.release-switcher summary');
    await summary.click();
    const link = page.locator('.release-switcher').getByRole('link', { name: to.version, exact: true });
    await page.waitForFunction((href) => Array.from(document.querySelectorAll('.release-switcher a')).some((node) => node.href === href), target);
    const [tab] = await Promise.all([page.context().waitForEvent('page', { timeout: 30000 }), link.click({ modifiers: ['ControlOrMeta'] })]);
    try {
        await tab.waitForURL(target);
        assert.equal(await tab.locator('.release-label').textContent(), to.version);
        assert.equal(page.url(), source);
    } finally {
        await tab.close();
    }

    // Hold the real request until the reader has dismissed the menu.
    const release = Promise.withResolvers();
    const destination = target.split('#')[0];
    await page.route(destination, async (route) => {
        await release.promise;
        await route.continue();
    }, { times: 1 });
    const aborted = page.waitForEvent('requestfailed', { predicate: (request) => request.url() === destination, timeout: 30000 });
    try {
        await Promise.all([page.waitForRequest(destination), link.press('Enter')]);
        await page.keyboard.press('Escape');
    } finally {
        release.resolve();
    }
    await aborted;
    assert.equal(page.url(), source);
    assert.equal(await page.locator('.release-switcher[open]').count(), 0);
    console.log('New tabs preserve the complete route and dismissal aborts pending navigation.', from.version, to.version);
}

try {
    for (const js of [false, true]) {
        const page = await browser.newPage({ javaScriptEnabled: js });
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            if (/hydration/i.test(message.text())) errors.push(message.text());
        });
        if (js) {
            for (const release of releases) await search(page, release);
            for (const archive of archives) {
                await linkAndDismissal(page, archive, current);
                await switches(page, archive);
                await linkAndDismissal(page, current, archive);
                await missingOverview(page, archive);
            }
            if (before && after) await missingSymbol(page);
        }
        for (const release of releases) {
            await home(page, release, js);
            console.log('Home and legacy alias', release.version, 'JavaScript', js);
            if (js) await demos(page, release);
        }
        await page.close();
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
