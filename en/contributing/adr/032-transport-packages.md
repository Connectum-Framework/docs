---
title: "ADR-032: Transport Packages"
description: Separate TCP binding, HTTP dispatch and native Cap’n Proto RPC while preserving the existing Connectum server API.
docType: adr
---

# ADR-032: Transport Packages

## Status

Proposed -- 2026-12-12

This proposal extends [ADR-031](./031-pluggable-server-transports.md). It covers package ownership and migration. The package names below describe a design under review. Connectum 1.3.0 does not publish these packages.

## Context

The [single-process example](https://github.com/Connectum-Framework/examples/tree/130ce7d561e457ca9e872af4105c55235da66df6/with-capnp) uses published Connectum packages. A TCP listener serves a native Calculator directly and forwards HTTP to two local listeners. The example wraps a request listener to enforce protocol selection. Copying that arrangement into each service would tie applications to the internals of the HTTP server.

The framework already separates the [HTTP listener](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/packages/core/src/TransportManager.ts) from the [Connect request handler](https://github.com/Connectum-Framework/connectum/blob/08d10eea2ebb0afa51341eb9e4337e7a13ce9bdc/packages/core/src/buildRoutes.ts). Both currently live in core. Moving the listener alone would leave the HTTP types and Connect dependencies visible to every consumer.

## Decision

Applications import adapters explicitly and pass configured instances to the server. Core coordinates the lifecycle. It never searches installed packages, imports optional adapters or selects a protocol by name. A single-handler endpoint bypasses multiplexing.

| Owner | Owns | Excludes |
|---|---|---|
| `@connectum/core` | Endpoint contract, configuration checks, readiness, shutdown deadlines and rollback | Adapter discovery and wire parsing |
| `@connectum/transport-tcp` | TCP bind, optional TLS termination, ALPN or explicit bounded selection, socket handoff | HTTP routes and RPC schemas |
| `@connectum/transport-http` | HTTP/1.1 and HTTP/2 sessions, request and upgrade dispatch, Connect-ES integration | Additional listener ports and native capability state |
| `@connectum/transport-capnproto` | Unpacked framing, generated interface binding, per-connection bootstrap, questions and capability lifetime | TCP bind, HTTP handlers and protobuf conversion |

### Dependency direction

Keep core at layer zero as required by [ADR-003](./003-package-decomposition.md). Define the endpoint contract in core. Expose a narrow, type-only stream contract for compatible adapters. The TCP implementation and stream handlers depend on those contracts. Neither handler imports the TCP implementation. An application can compose a TCP endpoint with a native handler without loading the HTTP adapter.

Packages that expose core contracts declare core as a peer. The HTTP adapter keeps protobuf and Connect as peers and checks the installed Connect pair using the existing compatibility policy. The native adapter must share the runtime used by generated schema code. Test `capnp-es` as a peer with a matching development dependency before selecting its supported range. The experiment used 0.0.17 with local workarounds. It establishes no compatibility range.

The existing core entry point still requires Connect peers. During migration, installing a native adapter alone cannot remove those requirements. A dependency-light native installation needs a separate decision on the compatibility entry point and peer policy. Keep Cap’n Proto dependencies out of HTTP-only installations throughout.

### Ownership during handoff

1. Core validates the complete configuration before binding. An endpoint owns cleanup as soon as its startup begins, including failure before it returns an address.
2. TCP owns each socket until exactly one handler accepts it. Selection has byte and time limits. On ambiguity, rejection or timeout, close the connection without trying a second handler. Preserve inspected bytes on success.
3. After handoff, the handler owns session state. TCP tracks the connection for forced shutdown. A disconnect cancels pending work and releases references once. A failure in one session must leave other sessions running.
4. The HTTP adapter applies the RPC allowlist on each request, including unknown methods. The native adapter binds one bootstrap object per connection. A remote function can outlive the call that supplied it. Release references when their last use ends and test that repeated callbacks on an open connection do not accumulate references.
5. On stop, cease admission on every endpoint before waiting for sessions. Apply one server deadline. Force-close remaining sessions at expiry. Preserve the first startup failure when rolling back partially opened endpoints.

### Migration and release gates

| Step | Evidence required before progressing |
|---|---|
| Preserve the legacy path | Compare existing `createServer` consumers, inferred types, `server.transport`, local calls, Health and Reflection with the released baseline. Reject mixed legacy and endpoint options. |
| Extract TCP and native RPC | Run the official C++ Calculator client against installed packages on Node.js and Bun. Cover fragmented frames, concurrent clients, callback release, disconnects and partial startup. |
| Extract HTTP | Prove dispatch without internal loopback ports or replacing request listeners. Run allowed and denied calls on one HTTP/2 session, including per-method overrides, and run the transport parity suite. |
| Verify distribution | Install packed candidates outside the workspace with npm, pnpm and Bun. Verify package identity, peer resolution, generated declarations and runtime imports. Run the standalone example against the candidates before switching its published dependencies. |

Each step can ship behind explicit imports only after its checks pass. Keep the existing HTTP path available for rollback. Do not silently downgrade an explicitly requested transport to another protocol. Removing the legacy implementation or changing required peers requires its own compatibility review.

## Consequences

Applications choose transport packages independently. Maintainers gain additional build, publication and compatibility checks. During extraction the legacy HTTP entry point and the new adapter may coexist. Both must use the same route behavior and parity tests.

A future HTTP/3 package can implement the endpoint contract over QUIC and UDP without depending on the TCP package. HTTP routes such as SSE and WebSocket can use an HTTP adapter that supports their request or upgrade semantics. This decision adds no HTTP/3, SSE or WebSocket implementation.

## Alternatives

| Alternative | Reason to decline |
|---|---|
| Bundle every adapter in core | Every application would inherit unrelated dependencies and release constraints. |
| Give each protocol a server factory that binds a socket | Sharing one TCP port would require another owner and duplicate shutdown coordination. |
| Require every adapter to implement a TCP socket interface | QUIC has its own connection and stream lifecycle over UDP. |
| Extract the legacy HTTP path in the first change | Existing applications would take migration risk before the endpoint contract has independent consumers. |

## References

- [Server composition and protocol selection](./031-pluggable-server-transports.md)
- [Protocol extraction](./022-protocol-extraction.md)
- [Interoperability experiment](https://github.com/Connectum-Framework/connectum/pull/737)
- [Cap’n Proto two-party RPC](https://github.com/capnproto/capnproto/blob/v1.1.0/c%2B%2B/src/capnp/rpc-twoparty.capnp)
