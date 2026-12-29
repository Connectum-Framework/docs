[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / resolveMethodAuth

# Function: resolveMethodAuth()

> **resolveMethodAuth**(`method`): [`ResolvedMethodAuth`](../interfaces/ResolvedMethodAuth.md)

Defined in: [packages/auth/src/proto/reader.ts:98](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/reader.ts#L98)

Resolve the effective authorization configuration for an RPC method.

Merges service-level defaults (`service_auth`) with method-level overrides
(`method_auth`). Method-level settings take priority over service-level ones.

Results are cached in a `WeakMap` keyed by `DescMethod` (singleton per method,
so 100% cache hit after the first call for each method).

Priority (method overrides service):
```
method.public       -> service.public           -> false
method.internal     -> service.internal         -> false
method.requires     -> service.default_requires -> undefined
method.policy       -> service.default_policy    -> undefined
```

## Parameters

### method

[`DescMethod`](https://protobufes.com/reference/reflection/descriptors/#types)

The protobuf method descriptor

## Returns

[`ResolvedMethodAuth`](../interfaces/ResolvedMethodAuth.md)

Resolved authorization configuration

## Throws

When the effective `policy` / `default_policy` is neither empty, `"allow"` nor `"deny"`,
  or when the method resolves to both `public` and `internal`. A failed resolution is not cached.

## Throws

When a `resources` rule cannot be used: empty action, a field path that is
  not a singular string field of the request, a missing or conflicting type declaration, a rule on a
  public method, or a rule on a client- or bidirectional-streaming method
