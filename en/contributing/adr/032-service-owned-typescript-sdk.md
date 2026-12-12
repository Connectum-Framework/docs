---
title: "ADR-032: Service-owned TypeScript SDKs"
description: Evaluate a service-owned TypeScript package against generating a client directly from a pinned protobuf descriptor.
docType: adr
---

# ADR-032: Service-owned TypeScript SDKs

## Status

Proposed -- 2026-12-12

This proposal covers a local packaging experiment. No npm package or framework release is scheduled.

## Context

A payroll application needs to call `TimeOffService.RequestLeave`. The client needs the request and response types, a way to distinguish a field violation from an unknown employee, and control over where the request goes. The service team already owns the protobuf contract. Should it also maintain a ready-to-install package?

[ADR-020](./020-reflection-proto-sync.md) describes generating types from a running server. For a reproducible release, the producer can instead keep a complete descriptor set as a versioned build artifact. [ADR-028](./028-service-catalog.md) describes a generated catalog for typed calls across services. Neither choice requires a new transport.

## Decision

Compare two clean TypeScript consumers against the same HRIS contract and server. One generates code from the pinned descriptor set. The other installs a local tarball built from that set. Keep both consumers outside the service workspace so a missing export or undeclared dependency fails the experiment.

The service team owns the proposed package. It selects the message schemas and service descriptors that consumers can import. A single-service consumer can use Connect's client directly. An application routing several services can use `createCatalogClient` with its own resolver. The application supplies the transport, credentials, deadlines and retry policy. A package must never embed deployment credentials or choose a caller identity from a server authorization annotation.

### Acceptance criteria

| Observation | Evidence required from each consumer |
|---|---|
| Installation | A clean typecheck and a real call without access to the producer's source tree |
| Approved leave | The expected response fields and an approved request for a known employee |
| Invalid duration | `InvalidArgument` and a decoded `buf.validate.Violations` detail for `days` |
| Unknown employee | The documented `NotFound` result without treating it as a field violation |
| Unexpected error | Original code, metadata and unknown details remain available |
| Dependency boundary | Inspect package contents and record which tools the consumer must install and run |

Keep application errors explicit. An SDK can decode details with a known schema. It cannot infer an exhaustive list of business failures from the response type. An unknown detail must survive a client upgrade or rollback.

## Consequences

The package can remove consumer-side code generation. Its owner also inherits compatibility testing, release coordination and support for old consumers. Before adopting it, compare the setup steps, artifact contents and maintenance cost against direct generation. If packaging only moves a set of imports, keep direct generation as the documented option.

Client validation, if offered, must be opt-in. Authorization and validation remain the server's responsibility. The baseline experiment does not add automatic retries, change the server API or introduce an error registry.

## Alternatives

- **Generate from a pinned descriptor in each application.** Consumers retain control over plugin versions and output options. Each application maintains its generator configuration.
- **Load descriptors through reflection at build time.** Convenient for discovery, but a build now depends on a reachable endpoint and the version deployed there.
- **Add a new framework generator.** Revisit only if the experiment identifies a gap in protobuf-es, Connect clients or the existing catalog.

## References

- [Contract-first service scenarios and SDK evaluation](https://github.com/Connectum-Framework/connectum/issues/736)
- [HRIS service contract](https://github.com/Connectum-Framework/examples/blob/17637124682ab50ee61bcd2e6257df8a177bb184/hris/proto/timeoff/v1/timeoff.proto)
- [Input validation](./005-input-validation-strategy.md)
- [Internal service authentication](./029-internal-service-to-service-auth.md)
