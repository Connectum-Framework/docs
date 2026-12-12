[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / createInternalAuthInterceptor

# Function: createInternalAuthInterceptor()

> **createInternalAuthInterceptor**(`options`): `Interceptor`

Defined in: [packages/auth/src/internal-auth-interceptor.ts:93](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/internal-auth-interceptor.ts#L93)

Create an internal (service-to-service) authentication interceptor.

For methods matched by `internalMethods`, the configured `trustSource`
authorizes the call and sets an `AuthContext`. A trust source returning
`null` (or throwing) is rejected as `Code.Unauthenticated`. Non-internal
methods skip trust verification and continue with declared headers removed.

MUST run BEFORE `createProtoAuthzInterceptor`: the internal interceptor
populates the `AuthContext` that proto-authz's `internal` rule consumes.
An `internal` method without `requires` is open only to an identity established
here: with this interceptor missing from the chain, or not covering the method in
`internalMethods`, an identity from any other interceptor (an end-user JWT) is
rejected as `Unauthenticated`.

The interceptor removes declared trust headers on every route. Built-in sources
declare their configured names. For wrappers and custom sources, set `trustHeaders`.
Use dedicated names distinct from user credentials. Run JWT authentication first,
then this interceptor and proto authorization. Include both `getPublicMethods(services)`
and `getInternalMethods(services)` in JWT `skipMethods`. Pass the internal methods
as `internalMethods` here so calls with only internal credentials reach their verifier.
Ingress must still strip untrusted markers before injecting a verified identity.

## Parameters

### options

[`InternalAuthInterceptorOptions`](../interfaces/InternalAuthInterceptorOptions.md)

Internal auth configuration.

## Returns

`Interceptor`

ConnectRPC interceptor.

## Throws

When `trustSource` is not a function

## Throws

When `internalMethods` is not an array, or holds a pattern other than `"*"`, `"Service/*"` or `"Service/Method"`

## Examples

**Mesh deployment (production default)**

```typescript
import { createInternalAuthInterceptor, meshIdentityTrust, getInternalMethods } from '@connectum/auth';

const internalAuth = createInternalAuthInterceptor({
  internalMethods: getInternalMethods(services),
  trustSource: meshIdentityTrust({
    allowlist: [
      { principal: 'cluster.local/ns/default/sa/trips', roles: ['worker'] },
    ],
  }),
});
```

**Non-mesh, per-service signed tokens**

```typescript
import { createInternalAuthInterceptor, signedTokenTrust, getInternalMethods } from '@connectum/auth';

const internalAuth = createInternalAuthInterceptor({
  internalMethods: getInternalMethods(services),
  trustSource: signedTokenTrust({
    issuers: {
      'trips-service': { jwksUri: 'https://trips/.well-known/jwks.json', claimsMapping: { roles: 'roles' } },
      'billing-service': { jwksUri: 'https://billing/.well-known/jwks.json' },
    },
  }),
});
```
