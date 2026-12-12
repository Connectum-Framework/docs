[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / GatewayHeaderFormat

# Type Alias: GatewayHeaderFormat

> **GatewayHeaderFormat** = `"auto"` \| `"list"` \| `"json"` \| `"base64-json"`

Defined in: [packages/auth/src/types.ts:413](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L413)

How a gateway roles or scopes header is read:
- `"auto"`: a JSON array of strings, else a delimited list (commas for roles, whitespace for scopes);
  a JSON object is refused;
- `"list"`: only the delimited list, nothing is parsed as JSON;
- `"json"`: only a JSON array of strings;
- `"base64-json"`: base64 (or base64url) of a JSON array of strings, the form Envoy
  `claim_to_headers` uses for a list claim.

A value that does not fit its format ends the call with `Unauthenticated`, naming the header and
never the value. The strict formats let a deployment refuse anything else a gateway might forward.
