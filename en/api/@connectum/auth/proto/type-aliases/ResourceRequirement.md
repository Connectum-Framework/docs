[Connectum API Reference](../../../../index.md) / [@connectum/auth](../../index.md) / [proto](../index.md) / ResourceRequirement

# Type Alias: ResourceRequirement

> **ResourceRequirement** = `Message`\<`"connectum.auth.v1.ResourceRequirement"`\> & `object`

Defined in: packages/auth/gen/connectum/auth/v1/options\_pb.d.ts:98

One per-object requirement of a method: which action the caller needs, and
where in the request message the resource is named.

## Type Declaration

### action

> **action**: `string`

The action (verb or relation) in the vocabulary of the authorization
engine, for example "read", "update" or "share". Required, non-empty.

#### Generated

from field: optional string action = 1;

### idField

> **idField**: `string`

Dot-separated path to the string field of the request that holds the
resource id, using proto field names (for example "task_id" or
"parent.id"). The path may enter a oneof member and may not cross a
repeated or map field. Required.

#### Generated

from field: optional string id_field = 2;

### type

> **type**: `string`

Fixed resource type. Set exactly one of `type` and `type_field`.

#### Generated

from field: optional string type = 3;

### typeField

> **typeField**: `string`

Dot-separated path to the string field of the request that holds the
resource type. Requires a non-empty `types`.

#### Generated

from field: optional string type_field = 4;

### types

> **types**: `string`[]

The values `type_field` may hold. A request that names another type is
rejected as invalid input before any authorization check runs.

#### Generated

from field: repeated string types = 5;

## Generated

from message connectum.auth.v1.ResourceRequirement
