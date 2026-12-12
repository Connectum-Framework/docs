---
title: "ADR-031: Pluggable Server Transports"
description: How per-server transport selection would coexist with Healthcheck and Reflection, and what native Cap’n Proto RPC support would require.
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

In a local experiment, HAProxy routed connections on one port to a Greeter running Connectum 1.3.0 and the official C++ calculator. Connect and gRPC calls succeeded, as did promise pipelining and callbacks. A TLS wrapper advertised the experimental ALPN identifier `lab-capnp` for the calculator. This demonstrated routing between processes. Direct interoperability between the standard client and a Node.js adapter remains untested.

## Decision

We propose **one transport per server instance**, selected through `transport`. The core coordinates startup and shutdown. The adapter owns the listener, connections, and session state. For HTTP, `rpc` selects the RPC protocols available over the network. The existing `protocols` option continues to register router extensions.

Each example represents a separate service. The factory names and schema binding are provisional.

```ts
const inventory = createServer({
    port: 5001,
    transport: http({ rpc: ["grpc"] }),
    allowHTTP1: false,
    services: [inventoryService],
    protocols: [Healthcheck(), Reflection()],
})

const storefront = createServer({
    port: 5002,
    transport: http({ rpc: ["connect", "grpc-web"] }),
    allowHTTP1: true,
    services: [storefrontService],
})

const calculator = createServer({
    port: 7000,
    transport: capnp({
        interface: Calculator,
        bootstrap: ({ signal }) => makeCalculator(signal),
    }),
})
```

### HTTP compatibility

Omitting `transport` preserves the current defaults, the `Server` return type, and the meaning of `server.transport`. An explicit `rpc` list applies to every network RPC on the instance, including Health and Reflection. Service and method options cannot widen that list. Local calls and HTTP endpoints such as `/healthz` remain independent.

Reject empty lists, duplicates, unknown names, and incompatible settings such as gRPC on an HTTP/1.1-only server before binding a port. For disabled RPC protocols, we propose returning HTTP 415 without invoking a handler. Apply this rule to unknown procedures too, so the fallback cannot respond over a disabled protocol. Verify client behavior before settling on the status code.

### Adapter responsibilities

The factory creates a fresh adapter per server without opening sockets. The core calls `listen({ host, port, signal })` and emits `ready` after receiving the bound address. This lets callers request an available port with `port: 0`.

On shutdown, the core aborts the signal. `close()` stops accepting connections and waits for active sessions to finish. `destroy()` forces connections closed during forced shutdown or rollback after a partial start. Cleanup must tolerate repeated calls and preserve the original startup error.

A separate Cap’n Proto package would bind the application schema and call `bootstrap` to create a root object for each connection. When the connection closes or the server stops, the adapter aborts the session signal and releases remote references.

The native `createServer` overload exposes the shared lifecycle and bound address. Both TypeScript and runtime checks must reject HTTP and protobuf options such as `services`, `protocols`, HTTP TLS settings, and Connect interceptors. Silently ignoring those options could lead operators to assume that authorization or encryption is active.

## Consequences

### Benefits

Services can use different wire protocols while sharing startup and shutdown semantics. HTTP applications retain their existing API without taking a dependency on Cap’n Proto. A proxy remains optional.

### Limitations

Native services need their own clients. The [protobuf service catalog](./028-service-catalog.md), `ctx.call`, Reflection, and ConnectRPC authorization policies do not automatically apply. Bind the native prototype to loopback until the design covers authentication, TLS, and message size limits.

Each instance binds its own address. Sharing a public port requires a separate routing layer. Four leading zero bytes in a Cap’n Proto stream indicate a single segment, but other protocols can share that prefix. The core would therefore avoid inferring the transport from those bytes.

## Alternatives

| Alternative | Benefit | Trade-off |
|---|---|---|
| Extend `protocols` | A single configuration list | The API would need to distinguish router extensions from listeners, resolve conflicting owners of a port, and change `addProtocol` |
| Add only an RPC allowlist | Separates gRPC and web clients | The server would still depend on HTTP and could not manage native sessions |
| Introduce `createCapnpServer` | Isolates schema and client types | Every new transport would need its own entry point. Reconsider this option if the shared contract depends on HTTP |
| Keep the calculator behind HAProxy | Already tested with the standard C++ client | Operators still manage a separate process outside the Connectum lifecycle |

## Acceptance criteria

- Connect the official C++ client directly to the Node.js adapter. Run all five calculator scenarios, including pipelining and callbacks. Check isolation between concurrent clients and release of references when a connection drops mid-message.
- Run two HTTP servers with different protocol lists. Exercise allowed and denied calls, Connect GET, unknown procedures, service and method options, Health, and Reflection. Compare local calls and the default configuration against the released version.
- Exercise port conflicts, shutdown during startup, a throwing `ready` listener, repeated `stop()` calls, and rebinding the port after shutdown.
- Check existing TypeScript consumers, including `Parameters<typeof createServer>` and `ReturnType<typeof createServer>`. Select the library and schema types after the direct interoperability test.

## References

- [Server startup and rollback](https://github.com/Connectum-Framework/connectum/blob/a38a003b1301864b4cce7bac02403f3373fdb7fe/packages/core/src/Server.ts#L226-L306)
- [Extension registration and unknown procedures](https://github.com/Connectum-Framework/connectum/blob/a38a003b1301864b4cce7bac02403f3373fdb7fe/packages/core/src/buildRoutes.ts#L161-L229)
- [Cap’n Proto RPC and promise pipelining](https://capnproto.org/rpc.html)
- [Cap’n Proto stream framing](https://capnproto.org/encoding.html#serialization-over-a-stream)
- [Official calculator sample](https://github.com/capnproto/capnproto/tree/v1.1.0/c%2B%2B/samples)
