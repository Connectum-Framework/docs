---
title: "ADR-031: Pluggable Server Transports"
description: How a server can coordinate TCP and QUIC endpoints, compose HTTP and Cap’n Proto adapters, and preserve existing Connectum applications.
docType: adr
---

# ADR-031: Pluggable Server Transports

## Status

Proposed -- 2026-12-12

This proposal describes an API under discussion. Connectum 1.3.0 does not include these options. No release date has been set.

## Context

Consider three independently deployed services. Inventory accepts only gRPC. A storefront serves web clients over Connect and gRPC-Web. A calculator serves standard Cap’n Proto RPC clients. Each service starts and stops independently, even when a proxy exposes them on a single port.

The existing `protocols` option lets Healthcheck and Reflection add routes to a server, as described in [ADR-022](./022-protocol-extraction.md). Each extension implements [register](https://github.com/Connectum-Framework/connectum/blob/a38a003b1301864b4cce7bac02403f3373fdb7fe/packages/core/src/types.ts#L139-L181) against a `ConnectRouter`. An [in-process client](https://github.com/Connectum-Framework/connectum/blob/a38a003b1301864b4cce7bac02403f3373fdb7fe/packages/core/src/localTransport.ts#L185-L201) can also register routes before the server starts. Opening a socket in `register` would let a local client bind a port and a subsequent registration try to bind it again.

Cap’n Proto clients can invoke methods on a remote object before the call that returns it completes. Servers can also call objects on the client over the same connection. Both features require a bidirectional byte stream and session state that lasts for the lifetime of the connection.

### Experimental evidence

The [original HAProxy example](https://github.com/Connectum-Framework/examples/tree/390f020365e99efa73a8c4e49d535adc9462fdaa/with-haproxy-capnp) routed traffic to separate processes. The [in-process experiment](https://github.com/Connectum-Framework/connectum/pull/737) then served Connect over HTTP/1.1 and h2c, gRPC, gRPC-Web and native Cap’n Proto RPC through one loopback TCP port. Both Node.js 26.14.0 and Bun 1.4.5 passed the five [lab tests](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/tests/protocols/lab.test.ts). The unmodified C++ 1.1.0 client passed literal evaluation, arithmetic, pipelining, function definitions and callbacks. The [standalone example](https://github.com/Connectum-Framework/examples/pull/101) now uses the same approach on published Connectum 1.3.0.

Two findings shape this proposal.

- **A connection can carry several RPC protocols.** On one h2c session the server rejected gRPC and gRPC-Web with HTTP 415, then served a Connect request. The [prototype](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/tests/protocols/server.ts) forwards HTTP to internal loopback listeners and wraps their request handlers. A production adapter needs a request dispatch hook and must avoid those extra ports.
- **A callback can outlive the call that supplied it.** The [native adapter](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/tests/protocols/capnp.ts) writes the bootstrap capability pointer explicitly and sets `releaseParamCaps = false` with `capnp-es@0.0.17`. Retaining references until disconnect made deferred evaluation work. Long-lived connections still need bounded reference management.

## Decision

We propose **one lifecycle per server and one owner per network binding**. A server can run a single endpoint or coordinate several. A multiplexer chooses a handler only where several handlers share a binding. The existing `protocols` option continues to register router extensions.

### Package boundaries

[ADR-032](./032-transport-packages.md) describes the dependency direction, ownership during handoff and migration checks.

Today [TransportManager](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/packages/core/src/TransportManager.ts#L87-L145) creates the Node HTTP server. [buildRoutes](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/packages/core/src/buildRoutes.ts#L203-L232) calls `connectNodeAdapter` from `@connectrpc/connect-node` to build its request handler. These responsibilities can evolve independently.

| Proposed package | Responsibility |
|---|---|
| `@connectum/core` | Coordinate validation, readiness, shutdown and rollback. Preserve the existing HTTP entry point. |
| `@connectum/transport-tcp` | Bind TCP, negotiate or select one stream handler per connection, and enforce selection deadlines. |
| `@connectum/transport-http` | Serve HTTP/1.1 and HTTP/2 streams. Dispatch individual requests and upgrades to registered handlers. |
| `@connectum/transport-capnproto` | Export `capnp`, bind the application schema and manage framing, bootstrap, callbacks and capability lifetime. Keep the Cap’n Proto runtime here. |

These are proposed boundaries and package names. Start with the native adapter and the smallest shared contract. Keep existing HTTP consumers working during extraction. The current [core manifest](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/packages/core/package.json) still requires Connect peers. Removing those requirements needs a separate compatibility decision. Adapters may import core contracts as types. Core must never import optional adapters to discover them.

### Composition

The following sketches use provisional names. Each service can select just the handlers it needs. An endpoint owns its address. A handler receives an accepted stream or a request and cannot bind another port.

```ts
import { createServer } from "@connectum/core"
import { tcp } from "@connectum/transport-tcp"
import { http } from "@connectum/transport-http"
import { capnp } from "@connectum/transport-capnproto"

const inventory = createServer({
    endpoints: [
        tcp({ port: 5001, handler: http({
            versions: ["h2c"],
            rpc: ["grpc"],
            services: [inventoryService],
            protocols: [Healthcheck(), Reflection()],
        }) }),
    ],
})

const calculator = createServer({
    endpoints: [
        tcp({ port: 7000, handler: capnp({
            interface: Calculator,
            bootstrap: ({ signal }) => makeCalculator(signal),
        }) }),
    ],
})
```

For a shared TCP port, a TCP multiplexer could select a handler using negotiated TLS ALPN. Both peers must agree on any private identifier. The standard plaintext Calculator client uses a dedicated stream or the explicit lab classifier. Never assume that a client advertises `lab-capnp`.

```ts
import { alpn } from "@connectum/transport-tcp"

const shared = createServer({
    endpoints: [
        tcp({
            port: 7443,
            tls,
            handler: alpn({
                h2: http({ versions: ["h2"], rpc: ["grpc"], services: [inventoryService] }),
                "lab-capnp": capnp({ interface: Calculator, bootstrap: makeSession }),
            }),
        }),
    ],
})
```

In this example, reject a missing or unknown ALPN identifier before dispatch. The TCP endpoint terminates TLS once. Its selected handler receives the decrypted stream.

### Where multiplexing happens

| Scope | Selection | Lifetime |
|---|---|---|
| Network binding | TCP and UDP can use the same numeric port through separate sockets | Endpoint |
| TCP connection | A dedicated handler, negotiated ALPN, or an explicitly configured bounded classifier | Connection |
| HTTP | Method, route, upgrade and media type | Request or stream |
| Cap’n Proto | Capability and question identifiers | RPC session |

An ambiguous or truncated prefix must fail closed. A classifier must preserve all inspected bytes for the selected handler. Four zero bytes alone do not identify Cap’n Proto. A dedicated handler needs no classification.

[HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html#section-3) runs over [QUIC](https://www.rfc-editor.org/rfc/rfc9000.html), which uses UDP. A future HTTP/3 endpoint would own QUIC negotiation, connections and streams. It could share an application route definition with HTTPS over TCP. It would never pass UDP datagrams through a TCP classifier. The example below illustrates the required separation. No HTTP/3 implementation was tested.

```ts
const storefront = createServer({
    endpoints: [
        tcp({ port: 443, tls, handler: http({ versions: ["h2", "http/1.1"], routes }) }),
        http3({ port: 443, tls, routes }),
    ],
})
```

Only advertise HTTP/3 after its endpoint is ready. Register routes only on adapters that support their semantics. A [server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html) handler returns a streaming HTTP response. WebSocket requires an [HTTP/1.1 upgrade](https://www.rfc-editor.org/rfc/rfc6455.html#section-4) or negotiated extended CONNECT for [HTTP/2](https://www.rfc-editor.org/rfc/rfc8441.html) or [HTTP/3](https://www.rfc-editor.org/rfc/rfc9220.html). None of these routes requires a dedicated TCP classifier.

### HTTP compatibility

Omitting `endpoints` preserves the current defaults, the `Server` return type, and the meaning of `server.transport`. Reject configurations that mix explicit endpoints with legacy top-level listener or router options. Within an HTTP handler, an explicit `rpc` list applies to every network RPC, including Health and Reflection. Service and method options cannot widen that list. Local calls and HTTP endpoints such as `/healthz` remain independent.

Reject empty lists, duplicates, unknown names, and incompatible settings such as gRPC on an HTTP/1.1-only server before binding a port. For disabled RPC protocols, we propose returning HTTP 415 without invoking a handler. Apply this rule to unknown procedures too, so the fallback cannot respond over a disabled protocol. Verify client behavior before settling on the status code.

### Adapter responsibilities

Factories create fresh instances without opening sockets. Validate all endpoint configurations before binding. Reject empty lists and conflicting bindings on the same network transport. The core calls each endpoint’s `listen({ signal })` and emits `ready` only after all endpoints report their bound addresses. Return addresses in configuration order with the network transport and actual port, including when `port: 0` was requested. If one bind fails, close every endpoint already started.

On shutdown, the core aborts the signal. `close()` stops accepting connections and waits for active sessions to finish. `destroy()` forces connections closed during forced shutdown or rollback after a partial start. Cleanup must tolerate repeated calls and preserve the original startup error.

A separate Cap’n Proto package would bind the application schema and call `bootstrap` to create a root object for each connection. When the connection closes or the server stops, the adapter aborts the session signal and releases remote references.

The endpoint overload exposes the shared lifecycle and bound addresses. Both TypeScript and runtime checks must reject HTTP and protobuf options on a native handler. Silently ignoring those options could lead operators to assume that authorization or encryption is active.

## Consequences

### Benefits

Services can use different wire protocols while sharing startup and shutdown semantics. HTTP applications retain their existing API without taking a dependency on Cap’n Proto. A proxy remains optional.

### Limitations

Native services need their own clients. The [protobuf service catalog](./028-service-catalog.md), `ctx.call`, Reflection, and ConnectRPC authorization policies do not automatically apply. Bind the native prototype to loopback until the design covers authentication, TLS, and message size limits.

Even with a shared port number, TCP and UDP have distinct failure modes. A failed UDP bind must roll back a successful TCP bind when the application requires both. Independent deployment and failure isolation remain reasons to run separate server instances.

## Alternatives

| Alternative | Benefit | Trade-off |
|---|---|---|
| One transport per server | Simple single-listener lifecycle | Applications must coordinate readiness and rollback across TCP and QUIC themselves |
| One universal socket handler | Simple for TCP-only protocols | Forces QUIC streams, HTTP requests and TCP sockets into the same contract |
| Extend `protocols` | A single configuration list | The API would need to distinguish router extensions from listeners, resolve conflicting owners of a port, and change `addProtocol` |
| Add only an RPC allowlist | Separates gRPC and web clients | The server would still depend on HTTP and could not manage native sessions |
| Introduce `createCapnpServer` | Isolates schema and client types | Every new transport would need its own entry point. Reconsider this option if the shared contract depends on HTTP |
| Keep the calculator behind HAProxy | Already tested with the standard C++ client | Operators still manage a separate process outside the Connectum lifecycle |

## Acceptance criteria

- Repeat all five C++ scenarios on the packaged adapter on Node.js and Bun. Check concurrent native clients, cancellation, reference release on long-lived sessions and disconnects mid-message.
- Verify that the HTTP adapter accepts a handed-off connection without an internal port. Exercise fragmented and ambiguous prefixes, selection timeouts and unknown ALPN identifiers.
- Test TCP and UDP endpoints on the same numeric port, failure of the second bind, partial startup rollback and independent draining. Require a real HTTP/3 client before claiming HTTP/3 support.
- Run two HTTP servers with different protocol lists. Exercise allowed and denied calls, Connect GET, unknown procedures, service and method options, Health, and Reflection. Compare local calls and the default configuration against the released version.
- Exercise port conflicts, shutdown during startup, a throwing `ready` listener, repeated `stop()` calls, and rebinding the port after shutdown.
- Check existing TypeScript consumers, including `Parameters<typeof createServer>` and `ReturnType<typeof createServer>`. Verify installed package dependencies and ensure HTTP-only applications never load the Cap’n Proto runtime.

## References

- [Server startup and rollback](https://github.com/Connectum-Framework/connectum/blob/a38a003b1301864b4cce7bac02403f3373fdb7fe/packages/core/src/Server.ts#L226-L306)
- [Extension registration and unknown procedures](https://github.com/Connectum-Framework/connectum/blob/a38a003b1301864b4cce7bac02403f3373fdb7fe/packages/core/src/buildRoutes.ts#L161-L229)
- [Cap’n Proto RPC and promise pipelining](https://capnproto.org/rpc.html)
- [Cap’n Proto stream framing](https://capnproto.org/encoding.html#serialization-over-a-stream)
- [Official calculator sample](https://github.com/capnproto/capnproto/tree/v1.1.0/c%2B%2B/samples)
