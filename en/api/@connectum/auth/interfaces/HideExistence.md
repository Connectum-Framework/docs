[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / HideExistence

# Interface: HideExistence

Defined in: [packages/auth/src/types.ts:871](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L871)

Existence hiding: which action to check, after a denial, to learn whether the caller may know the
resource exists.

## Properties

### action

> `readonly` **action**: `string`

Defined in: [packages/auth/src/types.ts:873](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L873)

Visibility action for resource types not named in `byType`.

***

### byType?

> `readonly` `optional` **byType?**: `Readonly`\<`Record`\<`string`, `string`\>\>

Defined in: [packages/auth/src/types.ts:875](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L875)

Visibility action per resource type, for engines that name visibility differently per type.
