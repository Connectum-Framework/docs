[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / claimList

# Function: claimList()

> **claimList**(`path`, `options`): (`claims`) => `string`[]

Defined in: [packages/auth/src/identity-mapping.ts:292](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L292)

A mapping function that reads a claim holding a delimited string or an array of strings, split on
`separator`. The default reading already splits on whitespace; use this for another delimiter,
such as a comma-separated `groups` claim. Parts are trimmed and empty parts are dropped.

## Parameters

### path

[`ClaimPath`](../type-aliases/ClaimPath.md)

Where the claim lives

### options

`separator`: a non-empty string or a regular expression

#### separator

`string` \| `RegExp`

## Returns

A mapping function for `roles` or `scopes`

(`claims`) => `string`[]

## Throws

When `path` is not usable, or `separator` is not a non-empty string or a regular expression

## Example

```typescript
claimsMapping: { roles: claimList("groups", { separator: "," }) }
```
