[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ResolvedMethodAuth

# Interface: ResolvedMethodAuth

Defined in: [packages/auth/src/proto/reader.ts:22](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L22)

Resolved authorization configuration for a single RPC method.

Result of merging service-level defaults with method-level overrides.

## Properties

### internal

> `readonly` **internal**: `boolean`

Defined in: [packages/auth/src/proto/reader.ts:30](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L30)

Whether the method is internal (service-to-service): skip end-user (JWT)
authentication, but require an internal trust marker established by
[createInternalAuthInterceptor](../functions/createInternalAuthInterceptor.md). Distinct from `public`. See ADR-029.

***

### policy

> `readonly` **policy**: `"allow"` \| `"deny"` \| `undefined`

Defined in: [packages/auth/src/proto/reader.ts:32](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L32)

Authorization policy: "allow", "deny", or undefined (use interceptor default).

***

### policyInherited?

> `readonly` `optional` **policyInherited?**: `boolean`

Defined in: [packages/auth/src/proto/reader.ts:39](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L39)

True when `policy` was not set on the method but taken from the service `default_policy`.
A denial inherited that way is a default, which a declared resource rule replaces; a
`policy: "deny"` of the method itself is not. Absent otherwise, so that test doubles of this
type written before the field existed keep compiling.

***

### public

> `readonly` **public**: `boolean`

Defined in: [packages/auth/src/proto/reader.ts:24](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L24)

Whether the method is public (skip authn + authz).

***

### requires

> `readonly` **requires**: \{ `roles`: readonly `string`[]; `scopes`: readonly `string`[]; \} \| `undefined`

Defined in: [packages/auth/src/proto/reader.ts:46](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L46)

Required roles and scopes, or undefined if none specified.

An empty `roles` or `scopes` list places no restriction on that dimension;
`requires {}` (both empty) admits any authenticated caller.

***

### resources?

> `readonly` `optional` **resources?**: readonly [`ResolvedResourceRule`](ResolvedResourceRule.md)[]

Defined in: [packages/auth/src/proto/reader.ts:57](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L57)

Per-object requirements declared on the method, in declaration order. Absent when the method
declares none. Optional so that test doubles of this type written before the field existed
keep compiling.
