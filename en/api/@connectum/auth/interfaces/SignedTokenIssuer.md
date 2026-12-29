[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / SignedTokenIssuer

# Interface: SignedTokenIssuer

Defined in: [packages/auth/src/types.ts:597](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L597)

Per-issuer JWKS configuration for [signedTokenTrust](../functions/signedTokenTrust.md).

The JWKS lookup is issuer-bound: the keyset is selected by the token's `iss`
claim and verification is pinned to that same issuer. This is a hard security
requirement — a single shared JWKS holding multiple services' keys does NOT
contain compromise (jose resolves the key by `kid` independently of `iss`).

## Properties

### algorithms?

> `readonly` `optional` **algorithms?**: `string`[]

Defined in: [packages/auth/src/types.ts:603](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L603)

Allowed signing algorithms.

#### Default

```ts
["RS256"]
```

***

### audience?

> `readonly` `optional` **audience?**: `string` \| `string`[]

Defined in: [packages/auth/src/types.ts:601](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L601)

Expected audience(s) for tokens from this issuer.

***

### claimsMapping?

> `readonly` `optional` **claimsMapping?**: [`ClaimsMapping`](ClaimsMapping.md)

Defined in: [packages/auth/src/types.ts:623](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L623)

Mapping from token claims to AuthContext fields, with the same forms and the same shape rules
as `claimsMapping` of `createJwtAuthInterceptor`: a dot path, an array of literal segments, or a
function of the verified claims.

Only a claim named here is read. `subject` is the verified `iss` unless
`claimsMapping.subject` names another claim (then a missing or non-string value
rejects the call); `roles` and `scopes` are empty unless mapped, and the standard
`scope` claim grants nothing until `claimsMapping.scopes` points at it. A mapped roles or
scopes claim that is present in an unreadable shape rejects the call.

***

### jwksUri

> `readonly` **jwksUri**: `string`

Defined in: [packages/auth/src/types.ts:599](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L599)

The issuer's JWKS endpoint URL (its own keyset only).

***

### maxTokenAge?

> `readonly` `optional` **maxTokenAge?**: `string` \| `number`

Defined in: [packages/auth/src/types.ts:605](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L605)

Maximum token age (seconds or string like "2h").

***

### requireExpiration?

> `readonly` `optional` **requireExpiration?**: `boolean`

Defined in: [packages/auth/src/types.ts:611](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L611)

Reject a token from this issuer that has no `exp` claim: a signed token
without `exp` never expires. Set `false` only for an issuer that cannot add it.

#### Default

```ts
true
```
