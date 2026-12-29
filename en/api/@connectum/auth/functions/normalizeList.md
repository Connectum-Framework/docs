[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / normalizeList

# Function: normalizeList()

> **normalizeList**(`value`, `separator?`): `string`[]

Defined in: [packages/auth/src/identity-mapping.ts:175](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L175)

Turn a claim value into a list of strings.

An array whose entries are all strings is returned as it is (copied). A string is split on
`separator` (whitespace by default); each part is trimmed and empty parts are dropped, so
`"read  write"` and `"a, b"` with a comma separator give clean lists. `undefined` (an absent
claim) and `null` give an empty list.

## Parameters

### value

`unknown`

The claim value

### separator?

`string` \| `RegExp` = `WHITESPACE`

Where a string is split

## Returns

`string`[]

The list

## Throws

When the value is anything else: an object, a number, a boolean, or an array holding a non-string
