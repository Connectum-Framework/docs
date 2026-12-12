---
title: Configure Outgoing Client Interceptors
description: Add tracing, resilience, and custom behavior to outgoing RPC calls.
docType: how-to
outline: deep
---

# Client Interceptors

Interceptors for outgoing gRPC client calls -- observability, resilience, and custom logic.

Mount application-wide client interceptors once in `createServer({ outgoingInterceptors })` (or `createCatalogClient({ outgoingInterceptors })` outside a server): the chain then runs on every catalog route -- `ctx.call`, `ctx.stream`, and `server.client()` -- see [Outgoing interceptors](./service-catalog#outgoing-interceptors). The per-transport examples below are for transport-specific middleware, or for clients built without the catalog.

## OTel Client Interceptor

`createOtelClientInterceptor()` instruments outgoing RPC calls with OpenTelemetry tracing and metrics:

```typescript
import { createGrpcTransport } from '@connectrpc/connect-node';
import { createOtelClientInterceptor } from '@connectum/otel';

const transport = createGrpcTransport({
  baseUrl: 'http://user-service:5001',
  interceptors: [
    createOtelClientInterceptor({
      serverAddress: 'user-service',   // Required
      serverPort: 5001,
    }),
  ],
});
```

The interceptor:
- Injects trace context into outgoing requests via `propagation.inject()` -- downstream services receive the parent span
- Creates `SpanKind.CLIENT` spans with [OTel semantic conventions](https://opentelemetry.io/docs/specs/semconv/rpc/connect-rpc/)
- Records `rpc.client.*` metrics (duration, request/response size)

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `serverAddress` | `string` | **(required)** | Target server address (`server.address` attribute) |
| `serverPort` | `number` | -- | Target server port (`server.port` attribute) |
| `withoutTracing` | `boolean` | `false` | Disable span creation (metrics only) |
| `withoutMetrics` | `boolean` | `false` | Disable metric recording (tracing only) |
| `filter` | `OtelFilter` | -- | Skip specific RPCs from instrumentation |
| `attributeFilter` | `OtelAttributeFilter` | -- | Exclude specific span attributes |
| `recordMessages` | `boolean` | `false` | Record message direction, sequence number, and estimated size in span events |

### Trace Context Propagation

When both server and client interceptors are configured, trace context flows automatically across service boundaries:

```mermaid
flowchart LR
    AServer["Service A · server span"] --> AClient["Service A · client span"]
    AClient -->|Injected trace context| BServer["Service B · server span"]
```

```typescript
// Service A: server OTel interceptor + client OTel interceptor
const server = createServer({
  services: [routes],
  interceptors: [
    createOtelInterceptor({ serverPort: 5000 }),  // Server spans
  ],
});

const userTransport = createGrpcTransport({
  baseUrl: 'http://user-service:5001',
  interceptors: [
    createOtelClientInterceptor({                  // Client spans
      serverAddress: 'user-service',
      serverPort: 5001,
    }),
  ],
});
```

In a trace viewer (Jaeger, Grafana Tempo), you'll see a single trace spanning both services with linked spans.

## Auth Client Interceptors

`@connectum/auth` ships two client-side factories for outbound service-to-service authentication. Use them on any `createGrpcTransport` / `createConnectTransport` instead of hand-rolling header wiring.

```typescript
import { createGrpcTransport } from '@connectrpc/connect-node';
import {
  createClientBearerInterceptor,
  createClientGatewayInterceptor,
} from '@connectum/auth';

// Forward a user's Bearer token (or a refreshable service token) to the upstream
const upstream = createGrpcTransport({
  baseUrl: 'http://upstream-service:5000',
  interceptors: [
    createClientBearerInterceptor({
      token: async () => (await getAccessToken()).accessToken,
    }),
  ],
});

// Trusted service-to-service call behind a shared-secret gateway
const internal = createGrpcTransport({
  baseUrl: 'http://internal-service:5000',
  interceptors: [
    createClientGatewayInterceptor({
      secret: process.env.GATEWAY_SECRET!,
      subject: 'order-service',
      roles: ['service', 'order-writer'],
    }),
  ],
});
```

- `createClientBearerInterceptor` sets `Authorization: Bearer <token>`; the token may be a static string or an async factory invoked before each request (useful for refresh flows).
- `createClientGatewayInterceptor` sets `x-gateway-secret`, `x-auth-subject`, and optionally `x-auth-roles` so the receiving service can reconstruct the `AuthContext` via [`createGatewayAuthInterceptor`](/en/guide/auth/gateway) without re-authenticating.

Full guidance: [Client-Side Auth Interceptors](/en/guide/auth/client-interceptors).

## Resilience for Clients

Use `createDefaultInterceptors()` on client transports for circuit breaker, timeout, and retry. Disable server-only interceptors:

```typescript
import { createDefaultInterceptors } from '@connectum/interceptors';

const transport = createGrpcTransport({
  baseUrl: 'http://inventory-service:5000',
  interceptors: [
    createOtelClientInterceptor({
      serverAddress: 'inventory-service',
      serverPort: 5000,
    }),
    ...createDefaultInterceptors({
      circuitBreaker: { threshold: 5 },
      timeout: { duration: 5_000 },
      retry: { maxRetries: 2 },
      // Disable server-only interceptors
      bulkhead: false,
      errorHandler: false,
      serializer: false,
      validation: false,
    }),
  ],
});
```

For timeout and retry cancellation behavior, including streaming boundaries and
signal-unaware handlers, see [Cancellation and Streaming Scope](/en/guide/interceptors/built-in#cancellation-and-streaming-scope).

### Circuit Breaker Behavior

::: info Requires @connectum/interceptors 1.4.0
Use [method isolation](../interceptors/circuit-breaker) for independent
operations on one endpoint. A service key groups all of its methods.
:::

Each circuit breaker instance tracks consecutive failures classified by its
failure predicate. Use a separate instance for each downstream transport:

| State | Behavior |
|-------|----------|
| **Closed** | Requests pass through normally |
| **Open** | Requests fail immediately with `Unavailable` (no downstream call) |
| **Half-Open** | A single probe request is allowed; success closes, failure re-opens |

The default `threshold` is 5 consecutive classified failures. Infrastructure
codes (`Unknown`, `DeadlineExceeded`, `Internal`, `Unavailable`, `DataLoss`, and
`ResourceExhausted`) count by default; business responses such as `NotFound` and
`InvalidArgument` do not. Non-`ConnectError` failures count too. After the circuit
opens, the next call after the cooldown can probe it. Streaming calls bypass the
breaker by default (`skipStreaming: true`). Exact options are in
[`CircuitBreakerOptions`](/en/api/@connectum/interceptors/interfaces/CircuitBreakerOptions).

### Per-Service Configuration

Create separate transports with different resilience settings for each downstream service:

```typescript
// Critical service: aggressive retry, short timeout
const paymentTransport = createGrpcTransport({
  baseUrl: 'http://payment-service:5000',
  interceptors: [
    createOtelClientInterceptor({ serverAddress: 'payment-service', serverPort: 5000 }),
    ...createDefaultInterceptors({
      timeout: { duration: 3_000 },
      retry: { maxRetries: 3 },
      circuitBreaker: { threshold: 3 },
      bulkhead: false, errorHandler: false, serializer: false, validation: false,
    }),
  ],
});

// Non-critical service: lenient timeout, fewer retries
const recommendationTransport = createGrpcTransport({
  baseUrl: 'http://recommendation-service:5000',
  interceptors: [
    createOtelClientInterceptor({ serverAddress: 'recommendation-service', serverPort: 5000 }),
    ...createDefaultInterceptors({
      timeout: { duration: 10_000 },
      retry: { maxRetries: 1 },
      circuitBreaker: { threshold: 10 },
      bulkhead: false, errorHandler: false, serializer: false, validation: false,
    }),
  ],
});
```

## Client Metrics

`createRpcClientMetrics()` provides standalone client metrics following OTel semantic conventions:

```typescript
import { createRpcClientMetrics, getMeter } from '@connectum/otel';

const meter = getMeter();
const clientMetrics = createRpcClientMetrics(meter);
```

| Metric | Name | Unit | Description |
|--------|------|------|-------------|
| `callDuration` | `rpc.client.call.duration` | seconds | Histogram of call durations |
| `requestSize` | `rpc.client.request.size` | bytes | Histogram of request sizes |
| `responseSize` | `rpc.client.response.size` | bytes | Histogram of response sizes |

These metrics are recorded automatically when using `createOtelClientInterceptor()` (unless `withoutMetrics: true`).

## Streaming Instrumentation

Both server and client interceptors automatically instrument streaming RPCs (client streaming, server streaming, and bidirectional).

**Span lifecycle** for streaming calls:

1. Span starts when the RPC begins
2. Individual `rpc.message` events are recorded for each sent/received message (when `recordMessages` is enabled)
3. Span ends when the stream is fully consumed, errors, or is broken

This ensures accurate duration measurement for long-lived streams. The duration
metric follows the span: streaming `rpc.client.call.duration` is recorded once,
when the response stream ends (after the last message, on a failure, or when the
consumer stops reading), and a stream that fails after it started carries
`error.type` and `rpc.response.status_code` on its span and its metric point.
Streaming request and response size metrics are recorded as `0`.
`rpc.message.uncompressed_size` is the serialized size of each message in bytes.

### Streaming Attributes

| Attribute | Value | Description |
|-----------|-------|-------------|
| `rpc.message.id` | sequential number | Message sequence number within the stream |
| `rpc.message.type` | `"SENT"` / `"RECEIVED"` | Message direction |
| `rpc.message.uncompressed_size` | bytes | Serialized size of the message |
| `network.transport` | `"tcp"` | Network transport protocol |

## Related

- [Service Communication](/en/guide/service-communication) -- overview, transport configuration, service discovery
- [Communication Patterns](./patterns) -- request-response, fan-out, streaming
- [Distributed Tracing](/en/guide/observability/tracing) -- server/client interceptors, deep tracing
- [Interceptors](/en/guide/interceptors) -- server-side interceptor chain
- [Gateway Authentication](/en/guide/auth/gateway) -- server side of `createClientGatewayInterceptor`
- [Client-Side Auth Interceptors](/en/guide/auth/client-interceptors) -- bearer and gateway credentials
- [@connectum/otel](/en/guide/observability) -- Package Guide
- [@connectum/otel API](/en/api/@connectum/otel/) -- Full API Reference
