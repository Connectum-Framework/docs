[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / SharedSecretTrustOptions

# Interface: SharedSecretTrustOptions

Defined in: [packages/auth/src/types.ts:653](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L653)

Options for [sharedSecretTrust](../functions/sharedSecretTrust.md).

DEV-ONLY: a single shared secret is NOT per-service — one compromise forges
all callers. Use [meshIdentityTrust](../functions/meshIdentityTrust.md) or [signedTokenTrust](../functions/signedTokenTrust.md) in
production. See ADR-029.

## Properties

### header?

> `readonly` `optional` **header?**: `string`

Defined in: [packages/auth/src/types.ts:660](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L660)

Header carrying the shared secret.

#### Default

```ts
"x-internal-secret"
```

***

### roles?

> `readonly` `optional` **roles?**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:667](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L667)

Roles granted to a trusted caller.

***

### scopes?

> `readonly` `optional` **scopes?**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:669](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L669)

Scopes granted to a trusted caller.

***

### secret

> `readonly` **secret**: `string`

Defined in: [packages/auth/src/types.ts:655](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L655)

The shared secret, constant-time compared against the header value.

***

### subject?

> `readonly` `optional` **subject?**: `string`

Defined in: [packages/auth/src/types.ts:665](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L665)

Subject identity assigned to a trusted call.

#### Default

```ts
"internal"
```

***

### type?

> `readonly` `optional` **type?**: `string`

Defined in: [packages/auth/src/types.ts:671](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L671)

Credential type set on the resulting AuthContext.

#### Default

```ts
"internal"
```
