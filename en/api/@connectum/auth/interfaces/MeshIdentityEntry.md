[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / MeshIdentityEntry

# Interface: MeshIdentityEntry

Defined in: [packages/auth/src/types.ts:556](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L556)

An allow-list entry for [meshIdentityTrust](../functions/meshIdentityTrust.md), mapping a verified mesh
identity (the forwarded peer principal) to its authorization context.

## Properties

### name?

> `readonly` `optional` **name?**: `string`

Defined in: [packages/auth/src/types.ts:567](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L567)

Optional human-readable name for the calling service.

***

### principal

> `readonly` **principal**: `string`

Defined in: [packages/auth/src/types.ts:561](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L561)

The mesh-forwarded peer identity to match, e.g. an Istio short-form
ServiceAccount principal `cluster.local/ns/<ns>/sa/<name>` or a SPIFFE id.

***

### roles?

> `readonly` `optional` **roles?**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:563](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L563)

Roles granted to this caller (compose via `requires {roles}`).

***

### scopes?

> `readonly` `optional` **scopes?**: readonly `string`[]

Defined in: [packages/auth/src/types.ts:565](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L565)

Scopes granted to this caller (compose via `requires {scopes}`).
