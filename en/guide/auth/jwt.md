---
title: Authenticate JWTs
description: Verify bearer tokens with JWKS, an HMAC secret, or a public key.
docType: how-to
outline: deep
---

# JWT Authentication

`createJwtAuthInterceptor` verifies JSON Web Tokens from the `Authorization: Bearer <token>` header. It supports three key resolution strategies: JWKS, HMAC secret, and public key.

## JWKS (Recommended for Production)

JWKS (JSON Web Key Set) is the recommended approach. The interceptor fetches and caches signing keys from the identity provider automatically:

```typescript
import { createJwtAuthInterceptor } from '@connectum/auth';

const jwtAuth = createJwtAuthInterceptor({
  jwksUri: 'https://auth.example.com/.well-known/jwks.json',
  issuer: 'https://auth.example.com/',
  audience: 'my-api',
  maxTokenAge: '1h',
  claimsMapping: {
    roles: 'realm_access.roles',
    scopes: 'scope',
  },
});
```

Prefer one key source (`jwksUri`, `publicKey`, or `secret`), then constrain the
expected issuer, audience, age, and algorithms for your identity provider. Use
`claimsMapping` only for the claims that become application identity. See
[`JwtAuthInterceptorOptions`](/en/api/@connectum/auth/interfaces/JwtAuthInterceptorOptions)
for the complete field contract and defaults.

Omit `issuer`, `audience` or `maxTokenAge` to skip that check. A value that is
present must be usable, and the factory throws when it is created otherwise:
`issuer` and `audience` take a non-empty string or an array of non-empty strings,
and `maxTokenAge` a number of seconds above 0 or a duration string such as `'1h'`, `'30 minutes'` or `'7d'` (units: seconds, minutes, hours, days, weeks, years; a text such as `'1month'` is refused, and so is one that reads as zero or negative: `'0s'`, `'-1h'`, `'1h ago'`).
An empty string is therefore an error and not a way to switch a check off, which
matters for `issuer: process.env.JWT_ISSUER ?? ''`; read the variable, fail when it
is missing, and pass only a real value. An empty array matches no token.
See [Auth authorization and JWT validation](/en/migration/auth-authorization-validation)
when upgrading.

A token must carry an `exp` (expiration time) claim: a signed token without one
never expires, so one that leaks stays valid until the signing key is rotated. A
token without `exp`, or with an `exp` in the past, is rejected as `Unauthenticated`.
Set `requireExpiration: false` only for an issuer that cannot add `exp`; an expired
token is still rejected. See [Signed tokens must carry `exp`](/en/migration/token-expiration)
when upgrading.

### Key Rotation and an Unreachable Key Set

With `jwksUri`, the interceptor keeps the fetched key set in memory and refetches it by these rules (the defaults are those of the `jose` library):

- A token signed with a key that is **not** in the cached key set triggers a refetch only when the cooldown has passed since the last successful fetch (30 seconds by default). Inside the cooldown that token is rejected as `Unauthenticated`.
- The cached key set also expires after 10 minutes by default (`cacheMaxAge`), whatever the cooldown says: the next call after that fetches it again. Until a refetch happens, by expiry or by an unknown key, a key that the identity provider has already retired keeps verifying.
- A request for the key set is aborted after 5 seconds by default.

After a rotation, tokens signed with the **new** key are rejected for up to 30 seconds, while tokens signed with the **retired** key are still accepted from the cache. Neither window is fixed: the first token with the new key after the cooldown, or the first call after the cache expired, refetches the key set, and from then on the retired key is rejected. The 30 seconds and the 10 minutes are upper bounds, not guarantees.

A key set that cannot be fetched (the identity provider is down, answers with an error status, with a body that is not JSON, or does not answer within the timeout) ends the call with `Unauthenticated` and the text `Authentication failed`, exactly like a bad token. The interceptor does not tell the two apart for the client and writes no log line for it. A failed fetch is not cached: the next request that needs the key set tries again. An empty key set (`{"keys":[]}`) is different: it is a successful fetch, so it is cached, and a key published afterwards is accepted only after the cooldown has passed.

To shorten the window, or to bound the wait, set the `jwks` option. All values are in milliseconds, and an omitted value keeps its default, so nothing changes until you set one:

```typescript
const jwtAuth = createJwtAuthInterceptor({
  jwksUri: 'https://auth.example.com/.well-known/jwks.json',
  jwks: {
    cooldownDuration: 5_000, // refetch for an unknown key at most every 5 s (default 30000)
    cacheMaxAge: 120_000,    // fetch the key set again after 2 min (default 600000)
    timeoutDuration: 2_000,  // give up on one request after 2 s (default 5000)
  },
});
```

| Option | Default | Effect | Range |
|---|---|---|---|
| `cooldownDuration` | `30000` | Length of the window after a rotation in which a token with an unknown key is rejected without a refetch. `0` refetches for every unknown key. | finite number, 0 or more |
| `cacheMaxAge` | `600000` | Upper bound on how long a retired key keeps verifying (an earlier refetch ends it). `0` fetches the key set on every call; `Infinity` never expires the cache. | number, 0 or more |
| `timeoutDuration` | `5000` | How long one request waits for the key set before it ends as `Unauthenticated`. | whole number, 1 to 2147483647 |

::: warning
A short window has a cost. `cooldownDuration: 0` makes every token with an unknown key (for example, one signed with a forged `kid`) cause a request to the identity provider, and `cacheMaxAge: 0` makes every call fetch the key set. Pick the shortest window you can afford, not `0`, unless the identity provider is yours and can take the load.
:::

`jwks` is checked when the interceptor is created: it needs `jwksUri`, a misspelled name is refused, and a value out of its range throws a `TypeError` or `RangeError` that names the option.

### Errors and Skipped Methods

A token that fails verification (bad signature, wrong issuer or audience, expired, no `exp`) ends the call with `Unauthenticated` and the fixed text `Authentication failed`. The client never sees the verification error.

In 1.3.0, the interceptor reads the string claim named by `claimsMapping.subject`. If the mapping is absent or the claim is missing or not a string, it reads `sub`. A missing, non-string or empty subject fails with `Unauthenticated: JWT missing subject claim`.

::: warning Requires @connectum/auth 1.4.0
The interceptor no longer falls back to `sub` when a [subject mapping](#subject-and-name) fails to supply a string. It also rejects a subject that is empty after [control characters are removed](/en/migration/auth-identity#subjects-in-140), whether it came from the mapping or from `sub`.
:::

For the generic `createAuthInterceptor`, a `ConnectError` thrown by `verifyCredentials` is the exception: it reaches the client unchanged, so write its text for the client. `verifyCredentials` must also return a complete `AuthContext` (string `subject` and `type`, arrays `roles` and `scopes` of at most 8192 strings and without holes, an object `claims`); `null`, `undefined`, `false`, `{}` or a result with a missing or mistyped field ends the call with `Unauthenticated` and the text `Authentication failed`, with or without `propagateHeaders`, and is never cached.

`skipMethods` takes exact methods and `Service/*` patterns. The catch-all `'*'` is refused when the interceptor is created, because it would switch authentication off for every method; to disable the interceptor, do not register it. Any other pattern, such as `Service/Read*`, is refused too: it matches nothing.

## Map roles and scopes with `claimsMapping`

`claimsMapping` names the claims that become the caller's subject, name, roles and scopes.

### Before 1.4.0

Each field is a dot path. `claimsMapping.roles` reads an array and keeps only its string elements. A missing claim, a string, or any other non-array value gives the caller an empty role list without an error. `claimsMapping.scopes` accepts a space-separated string or an array. For an array, it keeps only the strings.

Each dot in a mapping path starts a new key. For example, `realm_access.roles` reads the `roles` field inside `realm_access`. A literal dot in a claim name cannot be escaped, so a path cannot address an Auth0 claim named `https://example.com/roles`.

### From 1.4.0

::: warning Requires @connectum/auth 1.4.0
The mapping forms, `claimKeys`, `claimList`, the claim-shape errors, `typ` and `acceptToken` below ship in 1.4.0. A 1.3.0 server accepts only a dot path in each field. Upgrading changes some results, so read [Identity mapping in 1.4](/en/migration/auth-identity#identity-mapping-in-1-4) first.
:::

An empty string leaves a field unmapped. For example, `claimsMapping.roles: ""` reads no roles. To map `subject`, `name`, `roles` or `scopes`, choose one of these three forms.

| Form | Example | Use it for |
|---|---|---|
| Dot path | `'realm_access.roles'` | A claim at a fixed place, whose names contain no dots |
| Array of segments | `['https://example.com/roles']` | A claim whose own name contains dots, colons or slashes. Each entry is one literal key and is never split |
| Function of the claims | `claimKeys('roles')`, or your own `(claims) => string[]` | A claim that is not a list of strings |

A function must be synchronous and free of side effects: it receives the verified claims and returns the value the field reads. A returned promise is not a value, and the call is refused with `Unauthenticated`; a rejected promise is handled, so it does not surface as an unhandled rejection. A function that throws ends the call with `Unauthenticated: Invalid identity claim: roles: mapping function failed`; the thrown error stays in the cause and is not sent.

Two readers cover the claim shapes that a path cannot:

```typescript
import { claimKeys, claimList, createJwtAuthInterceptor } from '@connectum/auth';

const jwtAuth = createJwtAuthInterceptor({
  jwksUri: 'https://auth.example.com/.well-known/jwks.json',
  issuer: 'https://auth.example.com/',
  audience: 'my-api',
  claimsMapping: {
    // { "admin": {...}, "editor": {...} } becomes ['admin', 'editor']
    roles: claimKeys(['https://example.com/role-map']),
    // "read,write" becomes ['read', 'write']
    scopes: claimList('permissions', { separator: ',' }),
  },
});
```

`claimKeys(path)` reads the keys of an object, or the union of the keys of an array of objects, in order of first appearance. `claimList(path, { separator })` splits a string on a string or regular expression and trims the parts. A regular expression may hold capture groups; the text is split at the matches, and what a group matched is not a part. `normalizeList`, `resolvePath`, `IdentityMappingError` and the types `ClaimPath`, `ClaimMapper`, `ClaimsMapping` and `MappedField` are exported, so a function can be composed from them.

#### Accepted shapes

A `roles` or `scopes` claim is read as a list of strings when it is one of these:

- an array whose entries are all strings;
- a string, split on any whitespace, with empty parts dropped. For example, `"admin  editor"` gives `["admin", "editor"]`;
- absent, or JSON `null`: an empty list.

Any other value is refused. That covers an object, a number, a boolean, and an array that holds a non-string. The call ends with `Unauthenticated`, and the handler does not run:

```text
Invalid identity claim: roles at ["https://example.com/roles"]: expected string list, got an object
```

The message names the field and the claim path and says what kind of value it found. It never contains the value, because claims can be personal data. A mapping function reports no path. A claim that gives an empty list is not an error, so an absent roles claim still authenticates the caller with no roles.

Without a `scopes` mapping, the interceptor reads the standard `scope` claim by the same rule. With a `scopes` mapping, only the mapped claim is read: if it is absent, the caller has no scopes, and `scope` is not consulted. A scopes string is split on any whitespace, not only on the space character.

#### Subject and name

When `claimsMapping.subject` is omitted or set to `""`, the interceptor reads `sub`. Otherwise it uses only the mapped value. Either source must supply a string with at least one character left after [control characters are removed](/en/migration/auth-identity#subjects-in-140). A missing or invalid subject ends the call with `Unauthenticated: JWT missing subject claim`.

A mapped `name` is the only source of the name too. When the mapped claim is absent or not a string, the caller has no name and the standard `name` claim is not read. A wrong display name does not fail the call. Without a `name` mapping, the standard `name` claim is read.

#### Creation-time checks

A mapping that can never work throws a `TypeError` that names the factory and the field when the interceptor is created: an empty array, an empty segment, or a value that is neither a string, an array of strings, nor a function. A `claimsMapping` that is not an object (an array, `null`, a string or a number) throws the same way; leave it out, or pass `undefined`, for no mapping. An empty string still means "not mapped".

#### Find the claim shape

Decode a real token and look at the claim before you write the mapping. A mapping that names a claim of another shape now fails the call. When the roles are not used by any authorization rule, remove the `roles` mapping.

## Tell an access token from an ID token

::: warning Requires @connectum/auth 1.4.0
`typ` and `acceptToken` are new in 1.4.0. Both are off by default, so nothing changes until you set one.
:::

Signature, issuer, audience and expiry show that a token is genuine, not that it is the kind of token your API expects. A ZITADEL ID token passed `createJwtAuthInterceptor` as an access token on 1.3.0 in a test run: both tokens share the signing key and the issuer, and with the project audience scope both carry the project in `aud`. [ZITADEL claims](https://zitadel.com/docs/apis/openidoauth/claims)

Two options close that gap:

- `typ` is the expected JOSE header type, checked by `jose` after the signature. Use `'at+jwt'` for a provider that issues RFC 9068 access tokens.
- `acceptToken(claims, header)` runs after signature, issuer, audience and expiry have passed, and before the claims are mapped. Only the literal `true` accepts the token. A truthy value, a returned promise, or a throw ends the call with `Unauthenticated: Authentication failed`, and the message of the thrown error is not sent. A returned promise is not awaited and cannot accept a token; if it rejects, the rejection is handled and does not surface as an unhandled rejection.

For a provider that issues RFC 9068 access tokens, set `typ`:

```typescript
const jwtAuth = createJwtAuthInterceptor({
  jwksUri: 'https://auth.example.com/.well-known/jwks.json',
  issuer: 'https://auth.example.com/',
  audience: 'my-api',
  typ: 'at+jwt',
});
```

For a provider that issues tokens with an audience and a token kind, check both. The interceptor verifies that the audience includes `my-api` before calling `acceptToken`. The function then checks the verified `token_use` claim.

```typescript
const jwtAuth = createJwtAuthInterceptor({
  jwksUri: 'https://auth.example.com/.well-known/jwks.json',
  issuer: 'https://auth.example.com/',
  audience: 'my-api',
  acceptToken: (claims) => claims.token_use === 'access',
});
```

A `typ` that is not a non-empty string, or an `acceptToken` that is not a function, throws a `TypeError` when the interceptor is created. The function is synchronous. Providers differ in what separates the two kinds. Each recipe in [Read identities from providers and gateways](/en/guide/auth/identity-recipes) gives the rule its provider documents, and says so when a provider documents none.

## Custom verification before 1.4.0

On 1.3.0, claims of other shapes need `createAuthInterceptor` with a custom `verifyCredentials`. ZITADEL's generic roles claim describes the client application's project. This example reads the claim for the protected project and keeps each role granted in the configured organization. [ZITADEL reserved claims](https://zitadel.com/docs/apis/openidoauth/claims#reserved-claims)

Set the issuer, protected project ID (`audience`) and organization ID for your deployment. Request `urn:zitadel:iam:org:project:id:{projectId}:aud` to include the protected project in the token audience. The client must also request `urn:zitadel:iam:org:projects:roles` to include the project roles claim, without which the example maps no roles. [ZITADEL reserved scopes](https://zitadel.com/docs/apis/openidoauth/scopes#reserved-scopes)

ZITADEL ID tokens and JWT access tokens can share a signing key, issuer and project audience. To distinguish them, require a string `jti` and reject tokens that contain `auth_time`, which ZITADEL reserves for ID tokens. [ZITADEL claims](https://zitadel.com/docs/apis/openidoauth/claims)

```typescript
import { Code, ConnectError } from '@connectrpc/connect';
import { createAuthInterceptor } from '@connectum/auth';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const issuer = 'https://login.example.com';
const audience = 'my-project-id';
const organizationId = 'my-org-id';
const keys = createRemoteJWKSet(new URL('/oauth/v2/keys', issuer));

const auth = createAuthInterceptor({
  async verifyCredentials(token) {
    const { payload } = await jwtVerify(token, keys, { issuer, audience, requiredClaims: ['exp'] });
    if (
      typeof payload.jti !== 'string' || payload.auth_time !== undefined ||
      typeof payload.sub !== 'string' || !payload.sub
    ) {
      throw new ConnectError('Authentication failed', Code.Unauthenticated);
    }

    const claim = payload[`urn:zitadel:iam:org:project:${audience}:roles`];
    const roles = new Set<string>();
    for (const roleMap of Array.isArray(claim) ? claim : [claim]) {
      if (!roleMap || typeof roleMap !== 'object' || Array.isArray(roleMap)) continue;
      for (const [role, grants] of Object.entries(roleMap)) {
        if (grants && typeof grants === 'object' && !Array.isArray(grants) && Object.hasOwn(grants, organizationId)) {
          roles.add(role);
        }
      }
    }
    const scopes = typeof payload.scope === 'string' ? payload.scope.split(' ').filter(Boolean) : [];
    return { subject: payload.sub, roles: [...roles], scopes, claims: payload, type: 'jwt' };
  },
});
```

If a ZITADEL JWT access token omits `scope`, the empty scope list fails any check for a required scope, so use token introspection to read the granted scopes. [ZITADEL #12180](https://github.com/zitadel/zitadel/pull/12180) · [Introspection response](https://zitadel.com/docs/apis/openidoauth/endpoints#successful-introspection-response)

### The same ZITADEL setup from 1.4.0

With 1.4.0 the same rules fit `createJwtAuthInterceptor`. The issuer, audience, scopes and organization are those of the example above. The roles mapping is a function, because ZITADEL sends roles as an object keyed by role name, or as an array that holds that object, and the organization filter needs the grants below each role. `acceptToken` repeats the `jti` and `auth_time` rule. The interceptor reads `scope` by itself, so no `scopes` mapping is needed.

```typescript
import { createJwtAuthInterceptor } from '@connectum/auth';

const issuer = 'https://login.example.com';
const projectId = 'my-project-id';
const organizationId = 'my-org-id';

const auth = createJwtAuthInterceptor({
  jwksUri: new URL('/oauth/v2/keys', issuer).href,
  issuer,
  audience: projectId,
  acceptToken: (claims) => typeof claims.jti === 'string' && claims.auth_time === undefined,
  claimsMapping: {
    roles: (claims) => {
      const claim = claims[`urn:zitadel:iam:org:project:${projectId}:roles`];
      const roles = new Set<string>();
      for (const roleMap of Array.isArray(claim) ? claim : [claim]) {
        if (!roleMap || typeof roleMap !== 'object' || Array.isArray(roleMap)) continue;
        for (const [role, grants] of Object.entries(roleMap)) {
          if (grants && typeof grants === 'object' && !Array.isArray(grants) && Object.hasOwn(grants, organizationId)) {
            roles.add(role);
          }
        }
      }
      return [...roles];
    },
  },
});
```

When you do not filter by organization, ``roles: claimKeys([`urn:zitadel:iam:org:project:${projectId}:roles`])`` returns every role name. With `claimKeys`, a ZITADEL token without the roles claim gives no roles and still authenticates, and a token whose roles claim holds a string or a number is refused with `Unauthenticated`. The function above skips such a value instead, so the caller gets no roles.

## HMAC Secret

For simple setups and testing environments where tokens are signed with a shared secret:

```typescript
const jwtAuth = createJwtAuthInterceptor({
  secret: process.env.JWT_SECRET,
  algorithms: ['HS256'],
  issuer: 'my-service',
});
```

::: warning
HMAC secrets require both the issuer and the verifier to know the secret. For
HS256, the factory requires at least 32 UTF-8 bytes; HS384 requires 48 and HS512
64 when those algorithms are configured. Generate a random secret, keep it out
of source control, and check that the environment value is present. Use JWKS to
avoid giving verifiers a signing secret.
:::

## Public Key

For asymmetric verification with a pre-loaded public key:

```typescript
const publicKey = await crypto.subtle.importKey(
  'spki', keyData, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['verify'],
);

const jwtAuth = createJwtAuthInterceptor({ publicKey });
```

## Key Resolution Priority

If more than one key source is set, the interceptor selects the first available
source in this order:

```mermaid
flowchart LR
    Jwks[jwksUri] -->|preferred over| PublicKey[publicKey]
    PublicKey -->|preferred over| Secret[secret]
```

At least one must be provided. If `jwksUri` is set, `publicKey` and `secret` are ignored.

## Full Example

```typescript
import { createServer } from '@connectum/core';
import { createDefaultInterceptors, createErrorHandlerInterceptor } from '@connectum/interceptors';
import { createJwtAuthInterceptor } from '@connectum/auth';

const jwtAuth = createJwtAuthInterceptor({
  jwksUri: 'https://auth.example.com/.well-known/jwks.json',
  issuer: 'https://auth.example.com/',
  audience: 'my-api',
  maxTokenAge: '1h',
  claimsMapping: {
    roles: 'realm_access.roles',
    scopes: 'scope',
  },
});

const server = createServer({
  services: [routes],
  interceptors: [
    createErrorHandlerInterceptor(),
    jwtAuth,
    ...createDefaultInterceptors({ errorHandler: false }),
  ],
});

await server.start();
```

## Verify

Call a protected method with a token from the configured issuer and audience,
then repeat without the bearer header, with an expired token, and with a token
from the wrong issuer or audience. The valid token should reach the handler;
the other calls should return `Code.Unauthenticated`. Add explicit
`claimsMapping.roles` before checking a roles-based authorization rule: a JWT's
`roles` claim is not mapped automatically.

If factory creation fails, check the key source and HMAC secret length first.
If an intentionally public RPC still needs a token, check authentication
`skipMethods`; a proto public marker alone does not configure JWT authentication.

## Related

- [Auth Overview](/en/guide/auth) -- all authentication strategies
- [Identity providers and gateways](/en/guide/auth/identity-recipes) -- claim and header recipes
- [Authorization](/en/guide/auth/authorization) -- RBAC rules and programmatic authorization
- [Auth Context](/en/guide/auth/context) -- accessing identity in handlers
- [@connectum/auth](/en/guide/auth) -- Package Guide
- [@connectum/auth API](/en/api/@connectum/auth/) -- Full API Reference
