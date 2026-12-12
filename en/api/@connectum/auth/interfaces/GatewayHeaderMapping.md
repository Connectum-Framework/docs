[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / GatewayHeaderMapping

# Interface: GatewayHeaderMapping

Defined in: [packages/auth/src/types.ts:426](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L426)

Header name mapping for gateway auth context extraction.

Maps AuthContext fields to custom header names used by the API gateway.

## Properties

### claims?

> `readonly` `optional` **claims?**: `string`

Defined in: [packages/auth/src/types.ts:448](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L448)

Header containing JSON-encoded claims

***

### name?

> `readonly` `optional` **name?**: `string`

Defined in: [packages/auth/src/types.ts:430](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L430)

Header containing the display name

***

### roles?

> `readonly` `optional` **roles?**: [`GatewayListHeader`](../type-aliases/GatewayListHeader.md)

Defined in: [packages/auth/src/types.ts:438](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L438)

Header containing the roles, or `{ header, format }` to declare how its value is read (see
[GatewayHeaderFormat](../type-aliases/GatewayHeaderFormat.md)). With the bare name the format is `"auto"`: a JSON array of
strings (`["admin","editor"]`) or a comma-separated list (`admin, editor`). A value that is
not a JSON array, including JSON of another kind such as `123` or `true`, is read as a
comma-separated list, and a JSON object is refused with `Unauthenticated`.

***

### scopes?

> `readonly` `optional` **scopes?**: [`GatewayListHeader`](../type-aliases/GatewayListHeader.md)

Defined in: [packages/auth/src/types.ts:444](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L444)

Header containing the scopes, or `{ header, format }` to declare how its value is read.
With the bare name the format is `"auto"`: a JSON array of strings, else a whitespace-separated list;
a JSON object is refused with `Unauthenticated`.

***

### subject

> `readonly` **subject**: `string`

Defined in: [packages/auth/src/types.ts:428](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L428)

Header containing the authenticated subject

***

### type?

> `readonly` `optional` **type?**: `string`

Defined in: [packages/auth/src/types.ts:446](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L446)

Header containing credential type
