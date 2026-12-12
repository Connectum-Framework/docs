[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ResourceCheck

# Interface: ResourceCheck

Defined in: [packages/auth/src/types.ts:840](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L840)

What a [ResourceAuthorizer](ResourceAuthorizer.md) is asked: may this caller do this action on this resource.

The shape is the common core of OpenFGA (`user` / `relation` / `object`), SpiceDB
(subject / permission / resource), Cedar (principal / action / resource), Cerbos
(principal / actions / resource) and OPA (`input`).

## Properties

### action

> `readonly` **action**: `string`

Defined in: [packages/auth/src/types.ts:844](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L844)

The action of the contract rule, in the vocabulary of the engine (`"read"`, `"update"`, ...).

***

### context

> `readonly` **context**: `object`

Defined in: [packages/auth/src/types.ts:851](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L851)

The call. `message` is the decoded request message the handler will receive, typed read-only so
that an authorizer cannot move the object the contract was checked against.

#### message

> `readonly` **message**: `Readonly`\<`Message`\>

#### method

> `readonly` **method**: `string`

#### service

> `readonly` **service**: `string`

***

### resource

> `readonly` **resource**: `object`

Defined in: [packages/auth/src/types.ts:846](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L846)

The resource the request names. `id` is never empty and `type` is never outside the contract's allow-list.

#### id

> `readonly` **id**: `string`

#### type

> `readonly` **type**: `string`

***

### subject

> `readonly` **subject**: [`AuthContext`](AuthContext.md)

Defined in: [packages/auth/src/types.ts:842](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L842)

The authenticated caller.
