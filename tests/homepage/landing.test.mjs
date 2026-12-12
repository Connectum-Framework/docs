import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { publicModules } from '../../.vitepress/data/modules.ts';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const home = read('.vitepress/theme/components/HomePage.vue');

test('both home routes render one source without changing the address', () => {
    const home = read('en/index.md');
    const metadata = home.match(/^---\n[\s\S]*?\n---\n/)[0];
    assert.equal(read('index.md'), metadata + '\n<!--@include: ./en/index.md-->\n');
    assert.doesNotMatch(home, /http-equiv:\s*refresh|location\.replace/);
});

test('the static Greeter example accepts plaintext grpcurl calls and limits request size', () => {
    const example = read('en/index.md');
    assert.match(example, /^\s*allowHTTP1: false,/m);
    assert.match(example, /^\s*readMaxBytes: 1024 \* 1024,/m);
});

test('the landing introduces the stack, code and deployment before goals, lifecycle and the unchanged module grid', () => {
    const template = home.slice(home.indexOf('<template>'));
    const markers = ['home-hero', 'home-ecosystem', 'home-example', '<HomeDeployments', 'home-intents', 'home-lifecycle', 'home-modules', 'home-resources'];
    let previous = -1;
    for (const marker of markers) {
        const index = template.indexOf(marker);
        assert.ok(index > previous, `${marker} is missing or out of order`);
        previous = index;
    }
    for (const component of ['EcosystemRail', 'HomeCodeWalkthrough', 'HomeDeployments', 'ModuleGrid']) {
        assert.equal((template.match(new RegExp(`<${component}(?:\\s|>)`, 'g')) ?? []).length, 1, component);
    }
    assert.match(template, /<slot name="server-example"\s*\/>/);
});

test('landing copy names the RPC foundation, runtime and shared wiring before optional policies', () => {
    assert.match(home, />Microservices framework</);
    assert.match(home, />Proto is the single source of truth</);
    assert.match(home, /TypeScript microservices framework built on gRPC and ConnectRPC for Node.js and Bun/);
    assert.match(home, /Define your API in Protobuf and reuse server startup, shutdown and middleware wiring across services/);
    assert.match(home, /ConnectRPC supplies the RPC layer/);
    assert.match(home, /shared server lifecycle and optional modules/);
    assert.match(home, /handlers as ordinary functions/);
    assert.match(home, /Configured validation, auth and resilience/);
    assert.match(home, /ConnectRPC alone may be enough/);
    assert.match(home, /Your application keeps its database, business logic and\s+dependency wiring/);
    const deployment = read('.vitepress/homepage/deployment-markup.mjs');
    assert.match(deployment, /generated catalog supplies the types/);
    assert.match(deployment, /Local registration and configured remote resolvers/);
    assert.match(deployment, /illustrate routing; endpoints, credentials and process deployment remain your configuration/);
});

test('landing transitions match the task promised by their labels', () => {
    const goals = [...home.matchAll(/title: '([^']+)',\s+description: '[^']+',\s+link: '([^']+)'/g)].map((match) => match.slice(1));
    assert.deepEqual(goals, [
        ['Run your first RPC', '/en/guide/quickstart'],
        ['Choose how services communicate', '/en/guide/communication'],
        ['Choose a deployment setup', '/en/guide/deploy'],
        ['Find an exact option', '/en/api/'],
    ]);
    assert.ok(home.includes(`:href="withBase('/en/guide/quickstart-manual')">Build a service step by step`));
    assert.ok(home.includes(`:href="withBase('/en/guide/runtime-compatibility-details#compatibility-matrix')">Runtime matrix`));
    assert.ok(home.includes(`:href="withBase('/en/guide/production/architecture#extension-seams')">Understand module boundaries`));
    assert.match(read('.vitepress/homepage/deployment-markup.mjs'), /href="\/en\/guide\/service-communication\/resolver-configuration">Configure remote routes/);
});

test('module metadata uses precise adapter sections, the published catalog binary and current example paths', () => {
    for (const [slug, fragment] of [
        ['events-nats', 'nats-jetstream-adapter'],
        ['events-kafka', 'kafka-adapter'],
        ['events-redis', 'redis-streams-adapter'],
        ['events-amqp', 'amqp--rabbitmq-adapter'],
    ])
        assert.equal(publicModules.find((module) => module.slug === slug).guide, `/en/guide/events/adapters#${fragment}`);
    assert.deepEqual(publicModules.find((module) => module.slug === 'protoc-gen-catalog').entryPoints, ['protoc-gen-connectum-catalog']);
    assert.equal(publicModules.find((module) => module.slug === 'reflection').summary, 'gRPC Server Reflection for schema inspection and client tooling.');
    for (const [slug, example] of [
        ['auth', 'car-sharing'],
        ['events-nats', 'with-events-dlq'],
    ]) {
        assert.equal(publicModules.find((module) => module.slug === slug).example, `https://github.com/Connectum-Framework/examples/tree/main/${example}`);
    }
    assert.equal(
        Object.hasOwn(
            publicModules.find((module) => module.slug === 'testing'),
            'example',
        ),
        false,
    );
});

test('documentation validation accepts real module fragments and rejects missing pages and fragments', () => {
    for (const [guide, expected] of [
        ['/en/guide/events/adapters#nats-jetstream-adapter', null],
        ['/en/guide/events/adapters#missing-adapter-section', 'missing guide fragment'],
        ['/en/guide/missing-adapter-page#nats-jetstream-adapter', 'missing guide destination'],
    ]) {
        const result = spawnSync(
            process.execPath,
            [
                '--input-type=module',
                '-e',
                `
            import { publicModules } from './.vitepress/data/modules.ts';
            publicModules.find((module) => module.slug === 'events-nats').guide = ${JSON.stringify(guide)};
            await import('./scripts/docs-validate.mjs');
        `,
            ],
            { cwd: root, encoding: 'utf8' },
        );
        assert.equal(result.status, expected ? 1 : 0, result.stderr);
        if (expected) assert.ok(result.stderr.includes(`@connectum/events-nats: ${expected} ${guide}`), result.stderr);
    }
});

test('documentation validation compares the module registry with the public packages of a framework checkout', () => {
    // The validator reads only packages/<name>/package.json, so a directory of
    // manifests stands in for the framework. Without this comparison a package
    // added to the framework ships with no page in the portal and nothing fails.
    const framework = mkdtempSync(join(tmpdir(), 'connectum-framework-'));
    const addPackage = (directory, manifest) => {
        mkdirSync(join(framework, 'packages', directory), { recursive: true });
        writeFileSync(join(framework, 'packages', directory, 'package.json'), JSON.stringify(manifest));
    };
    const validate = (frameworkRoot) =>
        spawnSync(process.execPath, ['scripts/docs-validate.mjs'], {
            cwd: root,
            encoding: 'utf8',
            env: { ...process.env, CONNECTUM_FRAMEWORK_ROOT: frameworkRoot },
        });

    try {
        const missingPackages = validate(framework);
        assert.equal(missingPackages.status, 1, missingPackages.stdout);
        assert.ok(missingPackages.stderr.includes('CONNECTUM_FRAMEWORK_ROOT does not contain packages/'), missingPackages.stderr);

        for (const module of publicModules) addPackage(module.slug, { name: module.name });
        addPackage('internal-tooling', { name: '@connectum/internal-tooling', private: true });
        const matching = validate(framework);
        assert.equal(matching.status, 0, matching.stderr);
        assert.ok(matching.stdout.includes('framework sources checked'), matching.stdout);

        addPackage('unregistered', { name: '@connectum/unregistered' });
        const unregistered = validate(framework);
        assert.equal(unregistered.status, 1, unregistered.stdout);
        assert.ok(unregistered.stderr.includes('module registry mismatch'), unregistered.stderr);
        const [, packagesLine, registryLine] = unregistered.stderr.match(/packages: (.*)\n\s*registry: (.*)/) ?? [];
        assert.ok(packagesLine?.includes('@connectum/unregistered'), unregistered.stderr);
        assert.ok(!registryLine?.includes('@connectum/unregistered'), unregistered.stderr);
        assert.ok(!packagesLine?.includes('@connectum/internal-tooling'), unregistered.stderr);
    } finally {
        rmSync(framework, { recursive: true, force: true });
    }
});
