[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ClaimMapper

# Type Alias: ClaimMapper

> **ClaimMapper** = [`ClaimPath`](ClaimPath.md) \| ((`claims`) => `unknown`)

Defined in: [packages/auth/src/identity-mapping.ts:31](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/identity-mapping.ts#L31)

How one identity field is read from the verified claims: a [ClaimPath](ClaimPath.md), or a synchronous
function that receives the claims and returns the value (see [claimKeys](../functions/claimKeys.md) and
[claimList](../functions/claimList.md) for ready-made ones). A returned promise is not a value and is refused.
