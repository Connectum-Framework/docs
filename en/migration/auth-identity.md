---
title: Auth Identity Handling
description: From 1.3.0, the gateway interceptor deletes every x-auth-* header and refuses CIDR trust without an opt-in, verifier results must be complete, oversize identities are refused instead of cut, and non-Latin text is encoded.
docType: migration
---

# Auth Identity Handling

> Applies to `@connectum/auth` 1.3.0. The section [Identity mapping in 1.4](#identity-mapping-in-1-4) applies to 1.4.0.

## Does this apply to you?

You need to act if any of these is true:

- a handler, or a `propagateHeaders` list, relies on `x-auth-*` headers that the **client** sent through `createGatewayAuthInterceptor`;
- `trustSource.expectedValues` of `createGatewayAuthInterceptor` contains an IPv4 CIDR block such as `10.0.0.0/8`;
- `verifyCredentials` (`createAuthInterceptor`) or `mapSession` (`createSessionAuthInterceptor`) can return anything other than a complete `AuthContext`, for example `null` after a failed lookup or an object without `scopes` or `claims`;
- you turn `propagateHeaders` on and an identity has a scope that is empty or contains a space, a subject over 512 characters, a type over 128, a name over 256, or roles, scopes or claims whose serialized value is over 8192 characters;
- a header name option (`headerMapping`, `trustSource.header`, `stripHeaders`, or the `header` of an internal trust source) is not a valid HTTP header name, a gateway `defaultType` is empty, over 128 characters or has a lone surrogate while `propagateHeaders` is on, or the client gateway interceptor gets an empty or whitespace-edged `secret`, an empty `subject` or malformed `roles`;
- a service that does not use `@connectum/auth` reads `x-auth-subject`, `x-auth-name`, `x-auth-type` or `x-auth-scopes` and can now receive users with non-Latin names.

Otherwise nothing changes for you. Identities that fit, and ASCII and Latin-1 text, are written as before, with two exceptions that are now encoded (`utf-8''` plus percent-encoding). A subject, name, type or scope with a space or tab at either end used to be trimmed by the platform, so a subject of U+0020 followed by `alice` and the subject `alice` were one identity; they are now two. A text that itself starts with `utf-8''` is encoded so that readers can tell it from an encoded one.

## Required changes

### The gateway interceptor deletes every standard `x-auth-*` header

After `createGatewayAuthInterceptor` has read its mapped input, it removes `x-auth-subject`, `x-auth-type`, `x-auth-name`, `x-auth-roles`, `x-auth-scopes`, `x-auth-claims` and `x-auth-encoding`, on admitted requests and on `skipMethods`. With `propagateHeaders: true` it then writes the verified identity back. A client-supplied `x-auth-roles` used to survive when the verified identity had no roles, so a service that trusted those headers saw the forged value. The `x-auth-*` names now belong to the verified identity: if you need a client value to reach a handler, have the gateway send it under another name. A gateway that maps `x-auth-*` names in `headerMapping` still reads them.

### CIDR blocks in `trustSource` need an opt-in

A block is matched against the value of the trust header, and a caller that reaches the service directly chooses that value, so `10.0.0.0/8` or `0.0.0.0/0` admitted anyone who sent a matching address. Creating the interceptor with a well-formed block now throws, naming the block and the header. Prefer a shared secret. If a trusted upstream overwrites the header on every request and no client can reach the service without passing through it, set `trustSource.allowCallerControlledCidr: true`. Shared secrets, including ones that contain a `/`, are unchanged.

### Return a complete `AuthContext` from your callbacks

The result needs a string `subject` and `type`, arrays `roles` and `scopes` of at most 8192 strings and without holes (a sparse list, a list with a `null` or a number, and a list that cannot be read item by item are all refused), an object `claims`, and, when present, a string `name` and a `Date` `expiresAt`. Any other result ends the call with `Unauthenticated`, with or without `propagateHeaders`, and is not cached. Before, `null`, `undefined`, `false` or `{}` made the call fail with `internal` when headers were propagated, and let the handler run without an identity when they were not.

A result that passes this check but cannot be used afterwards ends the call with `Unauthenticated` too: when the identity is copied for the `cache` or written into headers and that fails (a property or `claims` key whose getter throws, a proxy whose trap throws, a cyclic or `BigInt` claim, a `toJSON` that throws), the raw error no longer reaches the client as `internal`, and nothing is cached. The internal-auth interceptor treats a custom trust source result that is not an `AuthContext` like `null`.

### Do not grant an empty scope or a scope that contains a space while propagating headers

Scopes travel joined by spaces and are split on spaces, with empty pieces dropped, so `reports read admin` reached the next hop as three scopes and the empty scope in `a`, an empty scope, `b` was lost. Both are now rejected with `Unauthenticated` (text `Authentication failed`) and are not cached. With `propagateHeaders` off the identity is admitted.

### Identities that do not fit their headers are refused

With `propagateHeaders` on, a subject over 512 characters, a type over 128, a name over 256, or roles, scopes or claims whose serialized value is over 8192 characters (after the `propagatedClaims` filter) end the call with `Unauthenticated` and are not cached. Before, the subject was cut, so two subjects that shared their first 512 characters became one identity, and an oversize roles, scopes or claims header was left out, so a deny rule that looks at a role or claim stopped matching. Shorten the identity, filter claims with `propagatedClaims`, or turn propagation off. `parseAuthHeaders` now throws `Unauthenticated` for a header over its limit, the gateway interceptor rejects a claims header over 8192 characters instead of reading `{}` and, for the standard `x-auth-*` names, applies the other limits too even when `propagateHeaders` is off, and `createClientGatewayInterceptor` throws at creation for a subject over 512 characters or roles that do not fit the roles header (a roles list is measured as the writer measures it: every character above U+00FF takes six characters), and `InvalidArgument` per call if the roles array was changed afterwards, instead of cutting.

### Non-Latin text is encoded, not rejected

A subject, name, type or scope with a character above U+00FF (Cyrillic, CJK, an emoji) used to end the call with `Unauthenticated` when headers were propagated. It is now admitted and written as `utf-8''` plus percent-encoded UTF-8, for example `Иван` becomes `utf-8''%D0%98%D0%B2%D0%B0%D0%BD`. `parseAuthHeaders` and `createGatewayAuthInterceptor` (for the standard `x-auth-*` names) decode it, but only when the sender also set `x-auth-encoding: percent-utf8`, which the writer adds whenever it encoded a text; a literal `utf-8''admin` subject from an older service or another gateway, which sends no such header, stays that literal text. A service that reads these headers without `@connectum/auth` sees the encoded form for such users and should decode it with `decodeURIComponent` after removing the `utf-8''` prefix, when `x-auth-encoding` is present. During a rolling upgrade, an older receiver shows the encoded form for users that were rejected before, and for texts with a space or tab at either end.

### String options are checked when the interceptor is created

Options whose value is used as a header name or written into a header used to fail only when a request arrived, as an internal error. Creating the interceptor now throws a `TypeError` (or a `RangeError` for a length) that names the option when a header name is not a valid HTTP header name, when a gateway `defaultType` is empty, longer than 128 characters or holds a lone surrogate while `propagateHeaders` is on (with it off the value is accepted as before), and when the client gateway interceptor gets an empty `secret`, one with a line break, a character above U+00FF or a space or tab at either end, an empty `subject` or one with a line break or a lone surrogate, or `roles` that is not an array of strings without holes. The writer also refuses an empty subject or type, which the reader would not read back.

### Cached identities are copied per request

With `cache`, every request receives its own copy of the cached `AuthContext` (`roles`, `scopes`, `expiresAt`, and `claims` with its nested plain objects, arrays and dates; other values in `claims`, such as a `Map` or a class instance, are shared). Before, the cache returned one mutable object to every request with the same credential, so `getAuthContext().roles.push('admin')` in one handler granted the role to later requests with the same token. Code that changes its context keeps working. Each cache hit costs one pass over the identity.

## Before and after

```typescript
// Before: accepted, the handler ran without an identity (or the call failed with `internal`)
createAuthInterceptor({ verifyCredentials: async (key) => await db.findByApiKey(key) });

// After: return a complete AuthContext, or throw
createAuthInterceptor({
  verifyCredentials: async (key) => {
    const user = await db.findByApiKey(key);
    if (!user) throw new Error('Invalid API key');
    return { subject: user.id, roles: user.roles, scopes: [], claims: {}, type: 'api-key' };
  },
});
```

```typescript
// Before: accepted for any caller that sends a matching address
createGatewayAuthInterceptor({
  headerMapping: { subject: 'x-user-id' },
  trustSource: { header: 'x-forwarded-for', expectedValues: ['10.0.0.0/8'] },
});

// After: a shared secret
createGatewayAuthInterceptor({
  headerMapping: { subject: 'x-user-id' },
  trustSource: { header: 'x-gateway-secret', expectedValues: [process.env.GATEWAY_SECRET!] },
});
```

## Verify the upgrade

Call a gateway-protected method with a valid trust header and forged `x-auth-roles`, `x-auth-scopes`, `x-auth-name` and `x-auth-claims` headers for a user without those fields: the handler, and any service the headers are forwarded to, must see none of them. Create the gateway interceptor with your trust list in a startup test: a CIDR block throws. Return `null` from your verifier in a test and expect `Unauthenticated`. Propagate an identity with a Cyrillic name and read it back with `parseAuthHeaders`.

## Identity mapping in 1.4

> Applies to `@connectum/auth` 1.4.0. The new options are off until you set them; the changed results below apply to configurations that already exist.

Before 1.4.0, only an array of strings became roles. ZITADEL sends roles as an object keyed by role name, Entra ID and RFC 9068 send `scp` or `scope` as one space-delimited string, and Auth0 puts roles under a claim named like a URL, which a dot path can never reach. Each of these gave `roles: []` while the caller stayed authenticated. 1.4.0 reads these shapes through one mapping and refuses a claim it cannot read, so an authenticated caller no longer loses roles without a sign.

### Does this apply to you?

You need to act if any of these is true:

- `claimsMapping.roles` or `claimsMapping.scopes` of `createJwtAuthInterceptor`, or of a `signedTokenTrust` issuer, names a claim that is not an array of strings or a string;
- `claimsMapping.subject` names a claim that some tokens do not carry, and you rely on `sub` as the fallback;
- you map `scopes` to a claim that tokens can omit, and rely on the standard `scope` claim as the fallback;
- the JWT interceptor has no `scopes` mapping and a token can carry a `scope` claim that is neither a string nor an array of strings;
- a gateway sends a roles or scopes header that holds a JSON object, or a scopes header under a custom name that holds a JSON array;
- your code reads its own `claimsMapping` or `headerMapping.roles` back as a string.

Otherwise nothing changes for you.

### Changed results

| Case | Before | Now | What to do |
|---|---|---|---|
| A mapped roles or scopes claim is present but unreadable: an object, a number, a boolean, or an array that holds a non-string | Authenticated. The non-strings of an array were dropped, and any other shape gave an empty list | `Unauthenticated: Invalid identity claim: roles at <path>: expected string list, got <kind>`. In `signedTokenTrust`: `Unauthenticated: Untrusted internal request` | Decode a token and look at the claim. Give the mapping a segment array, `claimKeys`, `claimList` or a function that reads it, or remove the mapping if no rule checks the roles |
| A roles claim that is a single string | No roles | One role | Check any rule that relied on that caller having no roles |
| Absent claim, or JSON `null` | Empty list | Empty list. Also `null` in a gateway `json` or `base64-json` header | None |
| No `scopes` mapping, `scope` claim present | A string was read; any other value gave no scopes | A string or an array of strings is read; any other present value is `Unauthenticated` | Map `scopes` to a function that turns the claim into a list of strings |
| A mapped `scopes` claim that is absent | The standard `scope` claim was read instead | No scopes | Map `scopes` to the claim your tokens carry, or remove the mapping to read `scope` |
| A mapped `subject` that is missing, not a string or an empty string | A missing or non-string value fell back to `sub` | `Unauthenticated: JWT missing subject claim`. `sub` is not used. (`signedTokenTrust` already refused.) Without a `subject` mapping, `sub` is read as before | Make the claim present, or remove the mapping |
| A scopes string in the JWT interceptor, `signedTokenTrust`, or a gateway scopes header under a custom name | Split on the space character only | Split on any whitespace; empty parts are dropped. The standard `x-auth-scopes` header still splits on the space character, because Connectum writes it joined by one space and allows a tab inside a scope | None for ordinary scope strings |
| A mapped `name` that is absent or not a string | The standard `name` claim was read instead | The caller has no name. Without a `name` mapping, `name` is read as before | Map `name` to the claim your tokens carry, or remove the mapping |
| Gateway: a roles or scopes header that holds a JSON object | Read as a comma list: `{"admin":true}` was the single role `{"admin":true}` | `Unauthenticated: Invalid identity header: <header>: ...` | Have the gateway send an array or a delimited list, and declare its `format` |
| Gateway: a scopes header under a custom name that holds a JSON array of strings | One scope of that text | The array, as for roles. The standard `x-auth-scopes` header is not read as JSON under `auto`: a scope that looks like JSON stays one scope, and an object there is not refused | None unless a scope really was JSON text |

The types widen too. The fields of `claimsMapping` change from `string` to `string | readonly string[] | function`, and `headerMapping.roles` and `headerMapping.scopes` from `string` to `string | { header, format }`. Code that reads its own mapping back as a string must narrow the type.

### New options

None of these change a result until you set them:

- `claimsMapping` fields take an array of literal segments or a function, with `claimKeys` and `claimList` for common shapes. See [JWT authentication](/en/guide/auth/jwt#from-1-4-0).
- `headerMapping.roles` and `headerMapping.scopes` take `{ header, format }`. See [Gateway authentication](/en/guide/auth/gateway#declare-the-list-format-1-4-0).
- `createJwtAuthInterceptor` takes `typ` and `acceptToken`, which refuse a validly signed token of the wrong kind. See [Tell an access token from an ID token](/en/guide/auth/jwt#tell-an-access-token-from-an-id-token).
- A mapping that can never work (an empty array, an empty segment, an object that is not a function, or a `claimsMapping` that is not an object: an array, `null`, a string or a number), and a bad `typ`, `acceptToken` or gateway format, throw a `TypeError` that names the factory and the field when the interceptor is created.

### Before and after: ZITADEL

Before, on 1.3.0, the generic ZITADEL claim is an object keyed by role name, so a path mapping returned an empty list:

```typescript
// 1.3.0: the claim is an object, so roles is [] and the caller is still authenticated
createJwtAuthInterceptor({
  jwksUri: 'https://login.example.com/oauth/v2/keys',
  issuer: 'https://login.example.com',
  audience: 'my-project-id',
  claimsMapping: { roles: 'urn:zitadel:iam:org:project:roles' },
});
```

With 1.4.0 the same configuration ends the call with `Unauthenticated` when the claim is an object or an array that holds one, because the roles cannot be read as a list. Read the role names with `claimKeys`, and name the roles claim of the protected project:

```typescript
import { claimKeys, createJwtAuthInterceptor } from '@connectum/auth';

createJwtAuthInterceptor({
  jwksUri: 'https://login.example.com/oauth/v2/keys',
  issuer: 'https://login.example.com',
  audience: 'my-project-id',
  claimsMapping: { roles: claimKeys(['urn:zitadel:iam:org:project:my-project-id:roles']) },
  // an ID token has auth_time, an access token has jti
  acceptToken: (claims) => typeof claims.jti === 'string' && claims.auth_time === undefined,
});
```

See [Read identities from providers and gateways](/en/guide/auth/identity-recipes#zitadel) for the claim shape and its source.

### Before and after: Auth0

Auth0 puts roles under a claim named like a URL. A string path splits that name on its dots, so it never finds the claim:

```typescript
// 1.3.0 and 1.4.0: the path is split on '.', the claim is never found, roles is []
createJwtAuthInterceptor({
  jwksUri: 'https://tenant.eu.auth0.com/.well-known/jwks.json',
  issuer: 'https://tenant.eu.auth0.com/',
  audience: 'https://api.example.com',
  claimsMapping: { roles: 'https://example.com/roles' },
});
```

An absent claim is an empty list and not an error, so 1.4.0 does not warn about this configuration either. Replace the string with a segment array, and the roles are read:

```typescript
createJwtAuthInterceptor({
  jwksUri: 'https://tenant.eu.auth0.com/.well-known/jwks.json',
  issuer: 'https://tenant.eu.auth0.com/',
  audience: 'https://api.example.com',
  claimsMapping: { roles: ['https://example.com/roles'] },
});
```

If the claim then holds a string of roles instead of an array, it is read as one role per whitespace-separated part. If it holds an object, the call is refused.

### Verify the upgrade

Decode a token from each provider you use and check the claim named by every `claimsMapping` field. Send one token per provider through the interceptor in a test and assert the roles and scopes the handler receives. Send a token whose roles claim is an object and expect `Unauthenticated`. For a gateway, send a roles header in the declared format and one in another shape, and expect the roles and `Unauthenticated`.

## Related

- [Gateway authentication](/en/guide/auth/gateway#header-stripping)
- [Auth context](/en/guide/auth/context#propagated-headers)
- [Session authentication](/en/guide/auth/session#errors-from-your-callbacks)
- [Auth option validation](/en/migration/auth-proto-options)
