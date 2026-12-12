[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / GatewayListHeader

# Type Alias: GatewayListHeader

> **GatewayListHeader** = `string` \| \{ `format?`: [`GatewayHeaderFormat`](GatewayHeaderFormat.md); `header`: `string`; \}

Defined in: [packages/auth/src/types.ts:419](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L419)

A gateway roles or scopes header: its name, or the name with a declared format. A function is not
accepted: it would read headers that the interceptor neither strips nor size-checks.
