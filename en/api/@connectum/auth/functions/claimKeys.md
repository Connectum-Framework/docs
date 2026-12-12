[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / claimKeys

# Function: claimKeys()

> **claimKeys**(`path`): (`claims`) => `string`[]

Defined in: [packages/auth/src/identity-mapping.ts:254](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L254)

A mapping function that reads the keys of an object, or the union of the keys of an array of
objects, at `path`. Use it for a claim that is a map from role name to details, as ZITADEL sends
project roles (`{ "admin": { "<orgId>": "<domain>" } }`, or an array holding that object).

Keys come in order of first appearance. An absent or `null` claim gives an empty list; a string, number,
boolean or an array holding a non-object fails authentication.

## Parameters

### path

[`ClaimPath`](../type-aliases/ClaimPath.md)

Where the claim lives

## Returns

A mapping function for `roles` or `scopes`

(`claims`) => `string`[]

## Throws

When `path` is not a non-empty string or a non-empty array of non-empty strings

## Example

**ZITADEL**

```typescript
// Read the roles of the protected project, not the generic claim: `urn:zitadel:iam:org:project:roles`
// can carry the roles of the project of the application that requested the token.
claimsMapping: { roles: claimKeys([`urn:zitadel:iam:org:project:${projectId}:roles`]) }
```
