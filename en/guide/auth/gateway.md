---
title: Trust Gateway Authentication
description: Map identity headers from a trusted gateway into the request auth context.
docType: how-to
outline: deep
---

# Gateway Authentication

`createGatewayAuthInterceptor` reads identity headers from a gateway that has already authenticated the caller. Before accepting those fields, the interceptor checks a configured trust header. It does not verify the end-user token itself.

The interceptor decides in this order:

```mermaid
flowchart TD
    Req["Request"] --> Skip{"Method in skipMethods?"}
    Skip -->|"yes"| Strip1["Strip gateway headers,<br/>pass through unauthenticated"]
    Skip -->|"no"| Trust{"Trust header present and<br/>matches expectedValues?"}
    Trust -->|"no"| E1["Unauthenticated:<br/>Untrusted request source"]
    Trust -->|"yes"| Subject{"Subject header present?"}
    Subject -->|"no"| E2["Unauthenticated:<br/>Missing subject header"]
    Subject -->|"yes"| Build["Build AuthContext from headerMapping"]
    Build --> Strip2["Strip the mapped, trust and<br/>x-auth-* headers"]
    Strip2 --> Run["Run the handler with<br/>the AuthContext"]

    class E1 critical
    class E2 critical
    class Run positive
```

## Configuration

```typescript
import { createGatewayAuthInterceptor } from '@connectum/auth';

const gatewayAuth = createGatewayAuthInterceptor({
  headerMapping: {
    subject: 'x-user-id',
    name: 'x-user-name',
    roles: 'x-user-roles',
  },
  trustSource: {
    header: 'x-gateway-secret',
    expectedValues: [process.env.GATEWAY_SECRET!],
  },
});
```

`headerMapping` describes how trusted gateway headers become an `AuthContext`.
`trustSource` checks a header value before accepting the identity fields. The
example uses a shared secret. The matcher can also read IPv4 CIDR values, but a block is
matched against a header that a caller reaching the service directly chooses itself, so
`10.0.0.0/8` admits anyone who sends `10.9.9.9`. Creating the interceptor with a CIDR
block therefore throws unless you set `trustSource.allowCallerControlledCidr: true`; set it only
when a trusted upstream overwrites that header on every request and no client can reach
the service without passing through it. Trust based on the address of the connection
belongs in the mTLS and mesh-identity helpers. Shared secrets are compared through
fixed-size digests with `timingSafeEqual`. With the option set, an address in the header is read strictly: exactly four decimal octets from
0 to 255 without leading zeros (`10.0.0.1`), and a CIDR value is such an address, a
`/` and a prefix of 0 to 32 (`10.0.0.0/8`). A header value that is not an address, or an
`expectedValues` entry that is not a well-formed block, matches only if it is
byte-for-byte equal to the other side, so a malformed block never widens trust
(a shared secret may itself contain `/`). IPv6 ranges are not supported. Remove or overwrite client-supplied identity and trust headers at the
gateway, restrict direct access to the service, and protect the hop with TLS. See
[`GatewayAuthInterceptorOptions`](/en/api/@connectum/auth/interfaces/GatewayAuthInterceptorOptions)
for the exact nested fields.

### headerMapping

The `headerMapping` object maps `AuthContext` fields to the header names your gateway uses:

| Field | Expected header value | Example |
|-------|----------------------|---------|
| `subject` | User ID (string) | `x-user-id: user-123` |
| `name` | Display name (string) | `x-user-name: John Doe` |
| `roles` | JSON array of strings or comma-separated roles | `x-user-roles: ["admin","editor"]` or `x-user-roles: admin,editor` |
| `scopes` | Space-separated scopes | `x-user-scopes: read write` |
| `type` | Credential type (string) | `x-user-type: oidc` |

A `roles` value that is a JSON array is used as sent (items that are not strings are dropped). Every other value is read as a comma-separated list, with the items trimmed and empty items dropped. That includes JSON of another kind: `x-user-roles: 123` or `true` is the single role `"123"` or `"true"`, not an empty list. This is the `auto` reading described below.

### Declare the list format (1.4.0)

::: warning Requires @connectum/auth 1.4.0
On 1.3.0 `headerMapping.roles` and `headerMapping.scopes` take only a header name. Read [Identity mapping in 1.4](/en/migration/auth-identity#identity-mapping-in-1-4) before upgrading: a header that holds a JSON object now fails the call.
:::

Gateways send a list in different shapes: a JSON array, a delimited list, or base64 of a JSON array. From 1.4.0, `roles` and `scopes` take either a header name, as before, or `{ header, format }`, so a deployment can say which shape its gateway sends and have every other value refused:

```typescript
const gatewayAuth = createGatewayAuthInterceptor({
  headerMapping: {
    subject: 'x-user-id',
    roles: { header: 'x-jwt-roles', format: 'base64-json' },
    scopes: { header: 'x-jwt-scope', format: 'list' },
  },
  trustSource: {
    header: 'x-gateway-secret',
    expectedValues: [process.env.GATEWAY_SECRET!],
  },
});
```

| `format` | Reads | Anything else |
|---|---|---|
| `auto` (default, and the meaning of a bare header name) | A JSON array, with its string entries as sent: nothing is trimmed or split, and entries that are not strings are dropped. Every other value is a delimited list, split as under `list`, so a JSON scalar such as `123`, `true` or `null` is one item. The exception is the standard `x-auth-scopes` header, which Connectum writes itself: it is split on the single space character and never read as JSON, so a scope such as `["admin"]` or `{"admin":true}` stays one scope | A JSON object ends the call, except in the standard `x-auth-scopes` header |
| `list` | A delimited list: roles split on commas, scopes on any whitespace, except under the standard `x-auth-scopes` name, where scopes split on the single space character. Items are trimmed and empty items dropped. JSON is not looked at | Nothing is refused |
| `json` | A JSON array whose entries are all strings. JSON `null` is an empty list | Refused |
| `base64-json` | Base64 or base64url, padded or not, of such a JSON array. `null` is an empty list | Refused |

A value that does not fit its format ends the call with `Unauthenticated`. The message names the header and the format and never the value:

```text
Invalid identity header: x-jwt-roles: expected base64 of a JSON array of strings (format base64-json)
```

Header stripping and the size limits described under [Header Stripping](#header-stripping) apply as before. `format` changes only how the value is read.

A mapping that can never work throws a `TypeError` that names the option when the interceptor is created: a header name that is not valid, an unknown `format`, an unknown key beside `header` and `format` (a typo such as `formt` would otherwise leave the format off), or a function.

#### Why there is no function form

A function that reads headers would see values that the interceptor neither strips nor size-checks. It could carry a forged list past `stripHeaders`, the header limits and the decoding of the standard `x-auth-*` names. A declared format keeps those checks in one place.

#### A JSON object now fails

Before 1.4.0 a roles or scopes header that held a JSON object was read as a comma list, so `{"admin":true}` became the single role `{"admin":true}`. The call now ends with `Unauthenticated: Invalid identity header: <header>: ...`. A scopes header under a custom name that holds a JSON array of strings was one scope of that text; it is now the array, as for roles.

The standard `x-auth-scopes` header is exempt under `auto`. Connectum writes it with the scopes joined by one space, and a scope may be any text without a space, so `{"admin":true}` or `["admin"]` there is a granted scope and not a JSON value. It stays one scope and the call is not refused. A `json` or `base64-json` format declared for that header still parses JSON.

See [Read identities from providers and gateways](/en/guide/auth/identity-recipes#gateways) for what Envoy, Istio, Ory Oathkeeper, Caddy and Kong send.

### Credential Type and `defaultType`

`AuthContext.type` comes from the header named by `headerMapping.type`. When that mapping is not configured, or the gateway sends no such header, the interceptor uses `defaultType`:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `defaultType` | `string` | `'gateway'` | Credential type used when the gateway sends no type header |

`defaultType` becomes `AuthContext.type` and, with `propagateHeaders`, the `x-auth-type` header, so a value containing NUL, CR or LF throws when the interceptor is created. With `propagateHeaders` on, an empty value, a value longer than 128 characters and a value with a lone surrogate throw too, naming `defaultType`, instead of failing each request that falls back to it; with it off they are accepted. Every header name you configure (`headerMapping` values, `trustSource.header`, `stripHeaders`) must be a valid HTTP header name, or creating the interceptor throws and names the option.

### trustSource Check

The `trustSource` check accepts requests carrying one of the configured values. A caller who knows the shared secret can also satisfy this check, so deployment controls are part of the trust boundary:

```typescript
trustSource: {
  header: 'x-gateway-secret',
  expectedValues: [process.env.GATEWAY_SECRET!],
}
```

If the header is missing or the value does not match any of the `expectedValues`, the interceptor throws `Unauthenticated`.

The factory checks its required options when it is created and throws a `TypeError` that names the option: `headerMapping` and `trustSource` must be objects, `trustSource.header` a valid HTTP header name, and `trustSource.expectedValues` an array whose entries are all non-empty strings. The `!` in `process.env.GATEWAY_SECRET!` only silences the type checker; when the variable is not set the entry is `undefined`, and the error says `trustSource.expectedValues[0] must be a non-empty string`. The message names the kind of the bad value and never its content, because the value may be a secret. An empty list keeps its own error, `requires non-empty trustSource.expectedValues`. See [Auth authorization and JWT validation](/en/migration/auth-authorization-validation) when upgrading.

## Header Stripping

On an admitted request, the interceptor reads the identity from the mapped headers,
then deletes the mapped headers, the trust header, any additional `stripHeaders`,
and every standard `x-auth-*` identity header (`x-auth-subject`, `x-auth-type`,
`x-auth-name`, `x-auth-roles`, `x-auth-scopes`, `x-auth-claims`, `x-auth-encoding`), as the JWT,
generic and session interceptors do. It also deletes them on methods listed in
`skipMethods`, even though authentication is skipped there. Failed trust or
subject checks stop the call before downstream interceptors run.

A client-supplied standard `x-auth-*` identity header therefore does not reach the next hop, whether
or not it is one of the mapped headers. This matters with `propagateHeaders`: it
writes only the identity fields that have a value, so a forged `x-auth-roles`
would otherwise survive for a user without roles. A gateway that maps the
`x-auth-*` names itself (for example a service behind another Connectum service)
still reads them, because the identity is read before the headers are deleted.

With the default `propagateHeaders: false`, the deleted headers remain absent.
Enabling `propagateHeaders` writes the verified identity back using the standard
`x-auth-*` names, including all non-empty claims that fit the header limit. This
option does not restore the gateway trust secret. Choose it only when the next
hop needs those fields; gateway authentication has no `propagatedClaims` filter.
An identity that cannot be written into headers (NUL, CR or LF in the subject, type, name or a scope, an empty scope or a scope with a space, or a value that does not fit its header) is rejected with `Unauthenticated`. When the gateway reads the standard `x-auth-*` names it also decodes text that another service wrote as `utf-8''` plus percent-encoded UTF-8 (only when the sender set `x-auth-encoding: percent-utf8`). For the standard names it also refuses NUL, CR and LF in a text and removes other C0 controls and DEL from the subject, type and name, as `parseAuthHeaders` does; a header you map under a custom name is taken as the gateway sent it. For the standard names it also refuses a subject over 512 characters, a type over 128, a name over 256, and a roles or scopes header over 8192 characters, whether or not `propagateHeaders` is on; a header mapped under a custom name is taken as sent and is refused only when the identity is propagated. The interceptor rejects a claims header over 8192 characters, whatever its name, instead of reading it as empty; see [Auth Context](/en/guide/auth/context#propagated-headers).

`skipMethods` lists methods and `Service/*` patterns; the catch-all `'*'` is refused when the interceptor is created (see [Method Patterns](/en/guide/auth/authorization#method-patterns)).

## Full Example

```typescript
import { createServer } from '@connectum/core';
import { createDefaultInterceptors, createErrorHandlerInterceptor } from '@connectum/interceptors';
import { createGatewayAuthInterceptor, createAuthzInterceptor } from '@connectum/auth';

const gatewayAuth = createGatewayAuthInterceptor({
  headerMapping: {
    subject: 'x-user-id',
    name: 'x-user-name',
    roles: 'x-user-roles',
  },
  trustSource: {
    header: 'x-gateway-secret',
    expectedValues: [process.env.GATEWAY_SECRET!],
  },
});

const authz = createAuthzInterceptor({
  defaultPolicy: 'deny',
  rules: [
    { name: 'admin', methods: ['admin.v1.AdminService/*'], requires: { roles: ['admin'] }, effect: 'allow' },
  ],
});

const server = createServer({
  services: [routes],
  interceptors: [
    createErrorHandlerInterceptor(),
    gatewayAuth,
    authz,
    ...createDefaultInterceptors({ errorHandler: false }),
  ],
});

await server.start();
```

## Verify

Use a local test secret and call the protected method with both that marker and
the mapped subject. Repeat with no marker, a wrong marker, and no subject; each
must return `Code.Unauthenticated`. Supplying identity headers alone must not
authenticate the caller. Inspect the headers seen by the handler to confirm the
mapped and trust headers are absent with default propagation settings. Send the
same request with forged `x-auth-roles`, `x-auth-scopes`, `x-auth-name` and
`x-auth-claims` headers for a user without those fields: the handler, and any
service the headers are forwarded to, must not see them.

If a client gateway interceptor is rejected, compare its fixed `x-auth-subject`
and `x-auth-roles` names with the server's mapping. A trust header match does
not compensate for a mismatched subject header.

## Related

- [Auth Overview](/en/guide/auth) -- all authentication strategies
- [Identity providers and gateways](/en/guide/auth/identity-recipes) -- claim and header recipes
- [JWT Authentication](/en/guide/auth/jwt) -- direct token verification
- [Auth Context](/en/guide/auth/context) -- accessing identity in handlers
- [@connectum/auth](/en/guide/auth) -- Package Guide
- [@connectum/auth API](/en/api/@connectum/auth/) -- Full API Reference
