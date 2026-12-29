[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / resolvePath

# Function: resolvePath()

> **resolvePath**(`source`, `path`): `unknown`

Defined in: [packages/auth/src/identity-mapping.ts:118](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L118)

Read the value at `path` in `source`.

A string is split on every `.`; an array holds literal segments and is never split. Only a
claim the object holds itself is read, so a path such as `constructor` does not find an
inherited member. Anything that is not an object on the way gives `undefined`.

## Parameters

### source

`Readonly`\<`Record`\<`string`, `unknown`\>\>

### path

[`ClaimPath`](../type-aliases/ClaimPath.md)

## Returns

`unknown`

## Example

```ts
resolvePath({ a: { b: [1] } }, "a.b") // [1]
resolvePath({ "https://example.com/roles": ["admin"] }, ["https://example.com/roles"]) // ["admin"]
```
