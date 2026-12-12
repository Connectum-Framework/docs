[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ClaimPath

# Type Alias: ClaimPath

> **ClaimPath** = `string` \| readonly `string`[]

Defined in: [packages/auth/src/identity-mapping.ts:24](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L24)

Where a claim lives: a string, read as a path split on `.`, or a list of literal path segments
for a claim whose own name contains dots, colons or slashes (an Auth0 `https://example.com/roles`).
