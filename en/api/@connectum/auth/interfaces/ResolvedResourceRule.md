[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ResolvedResourceRule

# Interface: ResolvedResourceRule

Defined in: [packages/auth/src/proto/resource-rules.ts:22](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/resource-rules.ts#L22)

One validated per-object requirement of a method.

Exactly one of `type` and `typeField` is set. `types` is the allow-list for `typeField` and is
empty for a fixed `type`.

## Properties

### action

> `readonly` **action**: `string`

Defined in: [packages/auth/src/proto/resource-rules.ts:24](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/resource-rules.ts#L24)

The action (verb or relation) in the vocabulary of the authorization engine.

***

### idField

> `readonly` **idField**: `string`

Defined in: [packages/auth/src/proto/resource-rules.ts:26](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/resource-rules.ts#L26)

Dot path, in proto field names, to the string field that holds the resource id.

***

### type

> `readonly` **type**: `string` \| `undefined`

Defined in: [packages/auth/src/proto/resource-rules.ts:28](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/resource-rules.ts#L28)

Fixed resource type, or undefined when the type is read from the request.

***

### typeField

> `readonly` **typeField**: `string` \| `undefined`

Defined in: [packages/auth/src/proto/resource-rules.ts:30](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/resource-rules.ts#L30)

Dot path to the string field that holds the resource type, or undefined for a fixed type.

***

### types

> `readonly` **types**: readonly `string`[]

Defined in: [packages/auth/src/proto/resource-rules.ts:32](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/resource-rules.ts#L32)

Values `typeField` may hold.
