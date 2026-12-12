[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ClaimsMapping

# Interface: ClaimsMapping

Defined in: [packages/auth/src/identity-mapping.ts:37](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L37)

Mapping from verified claims to the fields of an identity. A field left out, or set to the empty
string, is not mapped.

## Properties

### name?

> `readonly` `optional` **name?**: [`ClaimMapper`](../type-aliases/ClaimMapper.md)

Defined in: [packages/auth/src/identity-mapping.ts:41](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L41)

Claim that holds the display name. When set it is the only source of the name: an absent or non-string value gives no name, and the standard `name` claim is not read.

***

### roles?

> `readonly` `optional` **roles?**: [`ClaimMapper`](../type-aliases/ClaimMapper.md)

Defined in: [packages/auth/src/identity-mapping.ts:43](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L43)

Claim that holds the roles: an array of strings, or a string split on whitespace.

***

### scopes?

> `readonly` `optional` **scopes?**: [`ClaimMapper`](../type-aliases/ClaimMapper.md)

Defined in: [packages/auth/src/identity-mapping.ts:45](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L45)

Claim that holds the scopes: an array of strings, or a string split on whitespace.

***

### subject?

> `readonly` `optional` **subject?**: [`ClaimMapper`](../type-aliases/ClaimMapper.md)

Defined in: [packages/auth/src/identity-mapping.ts:39](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L39)

Claim that holds the subject. When set it is the only source of the subject: there is no fallback to `sub`.
