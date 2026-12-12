/**
 * Copy this file and en/guide/production/hardening.ts together to a directory
 * under car-sharing after buf generation. Run node --test outbound.test.ts
 * there with the matching Connectum packages installed.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Code, ConnectError, createClient, createRouterTransport } from '@connectrpc/connect';
import { BillingService } from '#gen/billing/v1/billing_pb.ts';
import { outbound } from './hardening.ts';

test('a failed write gets one attempt and compensation remains available', async () => {
    let writes = 0;
    const transport = createRouterTransport((router) => {
        router.service(BillingService, {
            addCharge() {
                writes++;
                throw new ConnectError('temporary failure', Code.Unavailable);
            },
            refundCharge() {
                return { refunded: true };
            },
        });
    }, { transport: { interceptors: outbound(30_000, 1) } });
    const client = createClient(BillingService, transport);
    for (let attempt = 1; attempt <= 5; attempt++) {
        await assert.rejects(client.addCharge({ tripId: 'trip' }), { code: Code.Unavailable, rawMessage: 'temporary failure' });
        assert.equal(writes, attempt);
    }
    await assert.rejects(client.addCharge({ tripId: 'trip' }), { code: Code.Unavailable, rawMessage: 'Circuit breaker is open (5 consecutive failures)' });
    assert.equal(writes, 5);
    assert.equal((await client.refundCharge({ tripId: 'trip', chargeId: 'charge' })).refunded, true);
});
