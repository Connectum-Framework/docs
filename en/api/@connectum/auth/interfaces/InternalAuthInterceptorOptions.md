[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / InternalAuthInterceptorOptions

# Interface: InternalAuthInterceptorOptions

Defined in: [packages/auth/src/types.ts:528](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L528)

Options for [createInternalAuthInterceptor](../functions/createInternalAuthInterceptor.md).

## Properties

### internalMethods

> `readonly` **internalMethods**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:549](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L549)

Method patterns that are internal (service-to-service). Typically the
output of `getInternalMethods(services)`. The interceptor enforces the
trust marker only on these methods. Other methods skip trust verification.
Declared trust headers are removed on every route.

Patterns: `"Service/Method"`, `"Service/*"`, or `"*"`. Any other pattern, a partial
wildcard included, throws when the interceptor is created.

***

### trustHeaders?

> `readonly` `optional` **trustHeaders?**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:539](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L539)

Additional dedicated headers to strip, including names used by wrapped trust sources.

***

### trustSource

> `readonly` **trustSource**: [`InternalTrustSource`](InternalTrustSource.md)

Defined in: [packages/auth/src/types.ts:537](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L537)

The trust source that authorizes an internal call.

Use one of the provided factories — [meshIdentityTrust](../functions/meshIdentityTrust.md) (production
default, per-service via the mesh), [signedTokenTrust](../functions/signedTokenTrust.md) (non-mesh,
per-service JWT/JWKS with mandatory issuer-bound key selection), or
[sharedSecretTrust](../functions/sharedSecretTrust.md) (dev-only fallback) — or supply a custom one.
