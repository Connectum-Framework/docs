[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / InternalTrustSource

# Interface: InternalTrustSource()

Defined in: [packages/auth/src/types.ts:519](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L519)

A pluggable internal trust source (ADR-029).

Given the incoming request, returns an [AuthContext](AuthContext.md) for the calling
service when the internal trust marker is present and valid, or `null` when
it is missing/invalid. [createInternalAuthInterceptor](../functions/createInternalAuthInterceptor.md) converts `null`
(and any thrown error from the trust source) into `Code.Unauthenticated`.

The returned `AuthContext.subject` is the service identity; `roles`/`scopes`
come from the trust source (allow-list entry or verified token claims) so the
call composes with the existing `requires {roles,scopes}` authz model.

> **InternalTrustSource**(`req`): [`AuthContext`](AuthContext.md) \| `Promise`\<[`AuthContext`](AuthContext.md) \| `null`\> \| `null`

Defined in: [packages/auth/src/types.ts:520](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L520)

## Parameters

### req

The request (read-only access to headers).

#### header

`Headers`

## Returns

[`AuthContext`](AuthContext.md) \| `Promise`\<[`AuthContext`](AuthContext.md) \| `null`\> \| `null`

AuthContext for a trusted internal caller, or null to reject. A result that is not an
  `AuthContext` (a truthy `true`, `{}`, a sparse `roles` list) is rejected like `null`.

## Properties

### trustHeaders?

> `readonly` `optional` **trustHeaders?**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:522](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L522)

Dedicated credentials the interceptor removes on every route.
