import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('RPC outcome guidance counts confirmed unary successes, not spans without an error', () => {
    const tracing = read('en/guide/observability/tracing.md');
    const migration = read('en/migration/otel-rpc-attributes.md');
    const index = read('en/migration/index.md');

    assert.match(tracing, /a confirmed success is `rpc\.response\.status_code = "OK"`/);
    assert.match(tracing, /the same population:\s+the same side of the call, method and call\s+type/);
    assert.match(tracing, /`status != error` is a non-error\s+rate, not a success rate/);
    assert.match(tracing, /carries no `rpc\.response\.status_code` on the client span; the two\s+outcomes cannot be told apart from the exported span alone/);
    assert.match(tracing, /separate unknown-outcome group, not in confirmed successes or failures/);
    assert.doesNotMatch(tracing, /To count\s+successes, use "status is not error"/);

    assert.match(migration, /Do not use span status to select successes\. Use `rpc\.response\.status_code = "OK"` for confirmed unary successes/);
    assert.match(migration, /`rpc\.response\.status_code = "OK"` divided by the same population/);
    assert.match(migration, /Do not mix client and server spans of the same call, and do not count a stream without a code as a success/);
    assert.match(migration, /`1 - error spans \/ all spans` is a non-error rate, not a success rate/);
    assert.doesNotMatch(migration, /\| `status = ok` \| `status != error` for calls without an error/);

    assert.match(index, /select confirmed unary successes with `rpc\.response\.status_code = "OK"` over the same population, not `status is not error`/);
    assert.doesNotMatch(index, /must select "status is not error"/);
});
