---
title: Auth Identity Handling
description: From 1.3.0, the gateway interceptor deletes every x-auth-* header and refuses CIDR trust without an opt-in, verifier results must be complete, oversize identities are refused instead of cut, and non-Latin text is encoded.
docType: migration
---

# Auth Identity Handling

This guide covers `@connectum/auth` 1.3.0.

::: warning Requires @connectum/auth 1.4.0
When upgrading from 1.3.0, check both [subject validation](#subjects-in-140) and [identity mapping](#identity-mapping-in-1-4). They can change which credentials your current configuration accepts.
:::

## Does this apply to you?

You need to act if any of these is true:

- a handler, or a `propagateHeaders` list, relies on `x-auth-*` headers that the **client** sent through `createGatewayAuthInterceptor`;
- `trustSource.expectedValues` of `createGatewayAuthInterceptor` contains an IPv4 CIDR block such as `10.0.0.0/8`;
- `verifyCredentials` (`createAuthInterceptor`) or `mapSession` (`createSessionAuthInterceptor`) can return anything other than a complete `AuthContext`, for example `null` after a failed lookup or an object without `scopes` or `claims`;
- you turn `propagateHeaders` on and an identity has a scope that is empty or contains a space, a subject over 512 characters, a type over 128, a name over 256, or roles, scopes or claims whose serialized value is over 8192 characters;
- a header name option (`headerMapping`, `trustSource.header`, `stripHeaders`, or the `header` of an internal trust source) is not a valid HTTP header name, a gateway `defaultType` is empty, over 128 characters or has a lone surrogate while `propagateHeaders` is on, or the client gateway interceptor gets an empty or whitespace-edged `secret`, an empty `subject` or malformed `roles`;
- a service that does not use `@connectum/auth` reads `x-auth-subject`, `x-auth-name`, `x-auth-type` or `x-auth-scopes` and can now receive users with non-Latin names;
- you are upgrading to 1.4.0 and your code supplies or relies on a subject or type that is empty after control characters are removed.

Identities that fit, and ASCII and Latin-1 text, are written as before, with two exceptions that are now encoded (`utf-8''` plus percent-encoding). A subject, name, type or scope with a space or tab at either end used to be trimmed by the platform, so a subject of U+0020 followed by `alice` and the subject `alice` were one identity; they are now two. A text that itself starts with `utf-8''` is encoded so that readers can tell it from an encoded one.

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

### Subjects in 1.4.0 {#subjects-in-140}

If a verifier, mapper, trust source or gateway supplies a subject that is empty after cleaning, give it the caller's actual identifier or reject the credential. Replace any fixed trust option that fails this check. If the gateway has no type to send, omit the type header and configure `defaultType` with the value you want handlers to receive.

The subject check ignores U+0000–U+0008, U+000B–U+000C, U+000E–U+001F and DEL (U+007F). Spaces and tabs count, even when they make up the whole subject. If a verifier returns `a\x01b`, the handler sees the original subject and the standard identity header carries `ab`, as before. Standard identity headers still reject NUL, CR and LF before cleaning.

1.4.0 rejects both `""` and a subject made entirely of removable controls. Each interceptor ends the call with `Unauthenticated` before the handler runs, even when headers are not propagated.

| Interceptor | Source of the subject | Error text |
| --- | --- | --- |
| `createAuthInterceptor` | Result of `verifyCredentials` | `Authentication failed` |
| `createJwtAuthInterceptor` | JWT `sub` or the claim mapped by `claimsMapping.subject` | `JWT missing subject claim` |
| `createSessionAuthInterceptor` | Result of `mapSession` | `Session mapping failed` |
| `createInternalAuthInterceptor` | Identity returned by a built-in or custom trust source for an internal method | `Untrusted internal request` |
| `createGatewayAuthInterceptor` | Subject header named by `headerMapping.subject` | `Missing subject header from gateway` |

In 1.3.0, the generic and session interceptors accepted `""` only with `propagateHeaders` off. The internal interceptor also accepted `""` and has no header propagation. JWT and the gateway already rejected `""`.

A subject made entirely of removable controls could reach the handler through the generic, session, internal or JWT interceptor in 1.3.0. The gateway already rejected it under the standard subject header. 1.4.0 extends that check to custom header names.

With a valid subject, `createGatewayAuthInterceptor` uses `defaultType` (by default, `"gateway"`) when a standard or custom type header is empty after cleaning. In 1.3.0 a present empty header yielded `""`. A type made only of removable controls yielded `""` under the standard name and kept its raw value under a custom name.

`parseAuthHeaders` now returns `undefined` for a subject header that cleans to an empty string. It used to return an identity with subject `""` when the incoming header contained only removable controls. With a valid subject, a type header made of those controls now yields `"unknown"` in place of `""`.

`setAuthHeaders` used to write an empty header for a subject or type made of removable controls. It now leaves all headers untouched and throws `UnsafeHeaderValueError`. The message is `AuthContext.subject must not be empty, when auth headers are propagated (the reader would not read it back)`, with `AuthContext.type` in the same message for a type. The propagation helper `propagateAuthHeaders` wraps that error in a `ConnectError` with code `Unauthenticated` and text `Authentication failed`.

In 1.3.0, these factories accepted `""` and strings made entirely of removable controls for the fixed identity options below. 1.4.0 throws a `TypeError` naming the option at creation. A non-string value passed at runtime also raises a `TypeError`.

- `sharedSecretTrust` checks `subject` and `type`.
- `meshIdentityTrust` checks each `allowlist[i].principal` and the shared `type`.
- `signedTokenTrust` checks `type` and each issuer key used as a subject. If the issuer sets `claimsMapping.subject`, its mapped subject is checked when the request arrives.

For example, an empty principal in the first allowlist entry gives the message `@connectum/auth: meshIdentityTrust allowlist[0].principal must hold a character after the control characters are removed; it is the subject of every identity`. For an empty type the message ends with `it is the type of every identity`.

In 1.3.0, `createClientGatewayInterceptor` already threw a `TypeError` for `subject: ""`, as did `createGatewayAuthInterceptor` for `defaultType: ""` with `propagateHeaders: true`. 1.4.0 extends those checks to strings made entirely of removable controls. Both constructors prefix the writer's message with `@connectum/auth: createClientGatewayInterceptor subject: ` or `@connectum/auth: Gateway auth defaultType: `, respectively.

To verify the upgrade, check your verifier or mapper with a credential that has no usable subject. Expect the error for that interceptor and confirm the handler never runs. If you use a gateway type fallback, check the type your handler receives against your configured `defaultType`.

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
- a mapped JWT roles claim holds a string instead of an array;
- `claimsMapping.subject` or `claimsMapping.name` names a claim that can be absent or have a non-string value, and you rely on the standard claim as a fallback;
- you map `scopes` to a claim that tokens can omit, and rely on the standard `scope` claim as the fallback;
- the JWT interceptor has no `scopes` mapping and a token can carry a `scope` claim that is neither a string nor an array of strings;
- a gateway sends a roles or scopes header that holds a JSON object, or a scopes header under a custom name that holds a JSON array;
- your code reads its own `claimsMapping` or `headerMapping.roles` back as a string.

### Changed results

| Case | Before | Now | What to do |
|---|---|---|---|
| A roles or scopes path selects an object, number, boolean or array with a non-string entry | Non-string entries were dropped. Other unsupported shapes gave an empty list | The JWT interceptor returns `Unauthenticated` with the field and path. In `signedTokenTrust` the error is `Unauthenticated: Untrusted internal request` | Choose a mapper for the claim shape, such as `claimKeys` for role names stored as object keys. Before removing a roles mapping, review the rules that check roles. Before removing a JWT scopes mapping, review scope rules and the standard `scope` claim that would become active |
| A mapped JWT roles claim holds a string | No roles | One role per nonempty whitespace-separated part. For example, `"admin  editor"` gives `["admin", "editor"]` | Check any rule that relied on that caller having no roles |
| Absent claim, or JSON `null` | Empty list | Empty list. Also `null` in a gateway `json` or `base64-json` header | None |
| No `scopes` mapping, `scope` claim present | A string was read; any other value gave no scopes | A string or an array of strings is read; any other present value is `Unauthenticated` | Map `scopes` to a function that turns the claim into a list of strings |
| A mapped `scopes` claim that is absent | The standard `scope` claim was read instead | No scopes | Map `scopes` to the claim your tokens carry, or remove the mapping to read `scope` |
| A mapped JWT subject is missing or is not a string | The interceptor fell back to `sub` | `Unauthenticated: JWT missing subject claim`. The interceptor reads `sub` only if `claimsMapping.subject` is omitted or set to `""` | Supply a [usable subject](#subjects-in-140) or remove the mapping |
| A scopes string in the JWT interceptor, `signedTokenTrust`, or a gateway scopes header under a custom name | Split on the space character only | Split on any whitespace; empty parts are dropped. The standard `x-auth-scopes` header still splits on the space character, because Connectum writes it joined by one space and allows a tab inside a scope | None for ordinary scope strings |
| A mapped `name` that is absent or not a string | The standard `name` claim was read instead | The caller has no name. Without a `name` mapping, `name` is read as before | Map `name` to the claim your tokens carry, or remove the mapping |
| Gateway: a roles or custom scopes header contains a JSON object | Treated as delimited text | `auto` rejects the object with `Unauthenticated`. Standard `x-auth-scopes` in `auto` and every `list` header still read delimited text | Prefer `json` or `base64-json` when the gateway sends encoded arrays. Use `list` only for delimited text |
| Gateway: a custom scopes header contains a JSON array of strings | Split on spaces, keeping the JSON punctuation. A compact array without spaces stayed one literal scope | `auto` reads the array elements. For standard `x-auth-scopes`, `auto` still splits on spaces without parsing JSON | Compare the [two array spellings](/en/guide/auth/gateway#a-json-object-now-fails) with the scopes your rules require |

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

For each provider, test a token intended for your API. Assert the exact roles and scopes the handler receives. Test the mapper you configured. For example, a roles path pointing to `{"admin":true}` fails with `Unauthenticated`, while `claimKeys` at that path yields `["admin"]`. For a custom function, check its documented result.

For each gateway header mapped to roles or scopes, verify a valid list and check the response to an object such as `{"admin":true}`.

- For `json`, send the object directly. For `base64-json`, encode the object first. Expect `Unauthenticated` in both cases.
- For `auto`, expect `Unauthenticated` for roles and custom scopes headers. In standard `x-auth-scopes`, expect the object text as one scope.
- For `list`, expect this text as one literal role or scope. The value contains no comma or whitespace.

## Related

- [Gateway authentication](/en/guide/auth/gateway#header-stripping)
- [Auth context](/en/guide/auth/context#propagated-headers)
- [Session authentication](/en/guide/auth/session#errors-from-your-callbacks)
- [Auth option validation](/en/migration/auth-proto-options)
