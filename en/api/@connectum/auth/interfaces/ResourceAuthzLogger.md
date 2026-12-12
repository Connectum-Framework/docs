[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ResourceAuthzLogger

# Interface: ResourceAuthzLogger

Defined in: [packages/auth/src/types.ts:882](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L882)

Sink for the messages [createProtoAuthzInterceptor](../functions/createProtoAuthzInterceptor.md) logs about the resource gate.
`console` satisfies it.

## Methods

### error()

> **error**(`message`, ...`details`): `void`

Defined in: [packages/auth/src/types.ts:884](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L884)

#### Parameters

##### message

`string`

##### details

...`unknown`[]

#### Returns

`void`

***

### warn()

> **warn**(`message`, ...`details`): `void`

Defined in: [packages/auth/src/types.ts:883](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L883)

#### Parameters

##### message

`string`

##### details

...`unknown`[]

#### Returns

`void`
