---
title: Production hardening
description: Configure failure isolation, identity checks and graceful shutdown for a service in production.
docType: concept
outline: deep
---

<script setup>
import GuideOverview from '../../../.vitepress/theme/components/GuideOverview.vue';
import overview from '../../../.vitepress/theme/assets/diagrams/guide/hardening.svg?raw';
</script>

# Production hardening

Start with the failure you need to contain. If a billing call fails after a
trip ends, the worker still needs to release the vehicle and refund any prior
charge. A retry can repeat a write, and a shared circuit breaker can block
the compensation.

<figure class="technical-diagram" aria-label="Isolate billing failures by method">
<GuideOverview :source="overview" />
<figcaption>With method isolation, a failed charge can open its own circuit while refunds continue to reach billing.</figcaption>
</figure>

## Keep compensation available

::: info Requires @connectum/interceptors 1.4.0
Use this client configuration on a transport dedicated to one endpoint. Set
the timeout and concurrency from the caller's budget and measured capacity.
Pass the returned interceptors to the client once. A fresh stack on each
request would lose the failure history.
:::

<<< ./hardening.ts

The [circuit breaker](/en/guide/interceptors/circuit-breaker) keeps independent state
for each protobuf service and method pair. A probe for a failed charge does
not occupy the refund probe. Both methods still share the connection and the
bulkhead. Reserve separate capacity when compensation needs that guarantee.
Use separate stacks for independent addresses of the same service.

::: warning Requires @connectum/interceptors 1.4.0
Keep retries disabled for writes unless the operation tolerates repetition.
The planned `retry: { idempotentOnly: true }` policy limits retries to RPCs
marked `IDEMPOTENT` or `NO_SIDE_EFFECTS` in the protobuf contract. An undeclared
method gets one attempt. Check that the installed version supports the option
before enabling retries. If Temporal retries the activity, keep RPC retries off
to avoid multiplying attempts.
:::

## Separate user and service identity

::: info Requires @connectum/auth 1.4.0
Enable [strict JWT expectations](../auth/jwt) with `requireIssuerAndAudience: true`,
both expected claims and an explicit list of allowed algorithms. Check startup
with a missing issuer and with an empty audience. Both must fail before serving.
:::

Strip untrusted identity headers at ingress. Authenticate the peer before
injecting an identity. Keep user credentials separate from service tokens.
Run JWT authentication, internal authentication and then [proto authorization](../auth/proto-authz).
Test a public call, a user call with a forged service marker and a service
call with an invalid token. The invalid token must never reach an internal handler.

::: info Requires @connectum/auth 1.4.0
The internal interceptor now strips declared headers on all routes. Move
unrelated metadata to distinct names. A function wrapping a built-in trust
source must preserve its declarations or set `trustHeaders` on the interceptor.
:::

## Measure shutdown under load

Send a termination signal during a slow request, an event delivery and a
publish. Record when intake stops, when each handler finishes and when
the broker connection closes. Compare the entire sequence, including
preStop and other hooks, with the [pod grace period](./kubernetes).

The [server timeout](../server/graceful-shutdown) covers transport shutdown.
The [event bus](../events/concepts#shutdown-drain) begins unsubscribing when
the server signal fires. A finite `drainAbortGrace` limits the handler wait
after drain cancellation. Without it, a handler ignoring cancellation can
hold shutdown indefinitely. Native disconnect can still wait for broker work.

::: info Requires @connectum/events 1.4.0
Use `onStopped` to record elapsed time and abandoned work after disconnect.
Existing observer switches need no changes. Track rejected stops separately.
A successful stop cannot tell you whether the broker redelivered a message.
:::

Process a delivery twice in a test. Use a durable event ID and commit the
deduplication record with the business effect before acknowledging. A
process-local set loses its history at restart. Check the resulting business
state, including any external payment, after redelivery.
