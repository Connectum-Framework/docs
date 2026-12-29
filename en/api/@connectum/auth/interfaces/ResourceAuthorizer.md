[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ResourceAuthorizer

# Interface: ResourceAuthorizer

Defined in: [packages/auth/src/types.ts:862](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L862)

Per-object authorization engine behind `resources` rules of a method.

Connectum ships no engine adapters: implement `check` over OpenFGA, SpiceDB, OPA, Cedar,
Cerbos or an own store. A thrown `ConnectError` reaches the client with its own code (an
unreachable engine should throw `Code.Unavailable`); any other thrown value ends the call with
`Internal` and its text stays on the server.

## Methods

### check()

> **check**(`input`): [`ResourceDecision`](../type-aliases/ResourceDecision.md) \| `Promise`\<[`ResourceDecision`](../type-aliases/ResourceDecision.md)\>

Defined in: [packages/auth/src/types.ts:864](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L864)

Answer `"allow"` to allow. Every other result denies.

#### Parameters

##### input

[`ResourceCheck`](ResourceCheck.md)

#### Returns

[`ResourceDecision`](../type-aliases/ResourceDecision.md) \| `Promise`\<[`ResourceDecision`](../type-aliases/ResourceDecision.md)\>
