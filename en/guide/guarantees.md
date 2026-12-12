---
title: Guarantees and limits
description: Owners, prerequisites, observable failures and limits of contract typing, validation, in-process middleware and cancellation.
docType: reference
outline: deep
---

# Guarantees and limits

A protobuf contract describes messages and operations. Generated types constrain
checked TypeScript; runtime validation requires rules and an active interceptor.
Application code remains responsible for business decisions and side effects.
For a first working RPC, follow the [Quickstart](/en/guide/quickstart).

## Contract and runtime matrix

This matrix covers [Connectum 1.3.0](https://github.com/Connectum-Framework/connectum/releases/tag/v1.3.0).
The linked source and test files at [revision e5ead83][revision] match that release.
The typing evidence uses generated catalogs and strict TypeScript compilation;
the other rows use executed RPC or interceptor tests.

| Claim | Enforcing layer and owner | Required setup | What the caller observes | Explicit limit | Source and test evidence |
|---|---|---|---|---|---|
| Typed catalog calls | protobuf-es types, Connectum catalog maps, TypeScript checker | Generate and import the catalog; run strict type checking. | Invalid keys, RPC kinds and request shapes produce type errors. | No checking of arbitrary runtime input. | [Generator][catalog-source]; [compile test][catalog-test]; [negative cases][catalog-cases]. |
| When Protovalidate reports a rule violation, the unary handler does not run. | Protovalidate via ConnectRPC's validation adapter and the Connectum chain | Rules, generated descriptors and validation in the effective service chain | `InvalidArgument` with violation details | Only detected violations block the call at this step. Check business conditions such as stock availability separately. | [Chain][validation-source], [handler exclusion][validation-test], [RPC tests][validation-parity]. |
| Local calls retain server middleware. | ConnectRPC router transport; Connectum chain wiring | Register the service; configure server and local client chains separately. | Ordered server wrappers and propagated client headers; configured validation still rejects. | No TCP, TLS, proxy or wire checks. | [Local][local-source]; [HTTP][http-source]; [order tests][middleware-test]; [error tests][validation-parity]. |
| Stream abort signals the handler and releases a generator parked at `yield`. | ConnectRPC cancellation; Connectum stream cleanup | Pass an abort signal; put cooperative cleanup in `finally`. | Caller sees `Canceled`; tested server-stream and bidi handlers run `finally` once. | Pending iterator work must settle; no forced stop or rollback. | [Cleanup][cancel-source]; [local][local-source]; [HTTP][http-source]; [abort tests][cancel-test]. |

## Configuration boundaries

Catalog typing covers the [tested nested fields, map values and oneof cases][catalog-cases].
Regenerate catalogs after changing contracts. The TypeScript checks do not
establish business correctness.

`createServer()` defaults to an empty list of application interceptors. Install
`createDefaultInterceptors()` to get error handling and validation; timeout,
bulkhead, circuit breaker, retry, fallback and serializer behavior are opt-in.
See [chain composition](/en/guide/interceptors/built-in) and the
[default-chain tests][validation-test]. Configure authentication to verify
identity and authorization to decide which methods that identity may call.
The default chain does neither. See [Auth](/en/guide/auth).

`createDefaultInterceptors({ validation: false })` omits the validation
interceptor from that chain. With validation installed,
constraint errors carry `buf.validate.Violations` details, as checked by the
[RPC tests][validation-parity]. A service-level `interceptors` array replaces
the server-level chain; include every required policy in that array.

With ConnectRPC ≥2.3.0, leaving a server-streaming or bidi response loop with
`break` also aborts the handler's signal and runs its cleanup. The client-side
interceptor sees normal completion after `break`; an explicit caller abort
surfaces `Canceled`. The [loop-exit tests][break-test] exercise both transports.
See [in-process boundaries and cancellation](/en/guide/production/in-process-transport-details#behavioural-parity-guarantees)
for the complete scope.

For setup, use [Validation](/en/guide/validation),
[service-scoped middleware](/en/guide/interceptors/method-filtering#approach-1-connectrpc-native-per-service-per-method)
and [client interceptors](/en/guide/service-communication/client-interceptors).

## Not guaranteed

- Business correctness, compatibility with every deployed contract version or
  validity of unchecked runtime input.
- Rollback of committed side effects when a call is cancelled.
- Automatic distributed transactions or exactly-once execution. Application
  transaction and idempotency rules still have to account for partial failure
  and repeated work.
- Equivalence of in-process tests to network tests for TLS, sockets and wire
  serialization. Test the deployed boundary separately.

[revision]: https://github.com/Connectum-Framework/connectum/tree/e5ead83c2129a74745cfb989c39ad58fbb2c34fa
[catalog-source]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/protoc-gen-catalog/src/plugin.ts#L115-L154
[catalog-test]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/protoc-gen-catalog/tests/integration/request-initializers.test.ts#L118-L146
[catalog-cases]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/protoc-gen-catalog/tests/fixtures/request-initializers/consumer.ts.fixture#L54-L109
[validation-source]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/interceptors/src/defaults.ts#L208-L274
[validation-test]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/interceptors/tests/unit/defaults.test.ts#L21-L70
[validation-parity]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/testing/tests/parity/validation.parity.test.ts#L73-L142
[local-source]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/core/src/localTransport.ts#L190-L234
[http-source]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/core/src/buildRoutes.ts#L203-L210
[middleware-test]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/testing/tests/parity/interceptors.parity.test.ts#L83-L141
[cancel-source]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/core/src/finishStreamOnAbort.ts#L90-L175
[cancel-test]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/core/tests/integration/localTransport-stream-cancel.test.ts#L173-L197
[break-test]: https://github.com/Connectum-Framework/connectum/blob/e5ead83c2129a74745cfb989c39ad58fbb2c34fa/packages/core/tests/integration/localTransport-stream-cancel.test.ts#L246-L317
