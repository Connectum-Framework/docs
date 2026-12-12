[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / JwtAuthInterceptorOptions

# Interface: JwtAuthInterceptorOptions

Defined in: [packages/auth/src/types.ts:228](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L228)

JWT auth interceptor options

## Properties

### acceptToken?

> `optional` **acceptToken?**: (`claims`, `header`) => `boolean`

Defined in: [packages/auth/src/types.ts:323](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L323)

Last check on a verified token, run after the signature, issuer, audience and expiry and before
the claims are mapped. Use it to refuse a token of the wrong kind that shares key, issuer and
audience with the right one, for example an ID token presented as an access token. Only the
literal result `true` accepts the token: any other result, including a truthy one and a promise,
and any thrown error end the call with `Unauthenticated: Authentication failed`; a thrown
message is never sent to the caller. The function is synchronous and must not do I/O.

#### Parameters

##### claims

`Readonly`\<`Record`\<`string`, `unknown`\>\>

The verified claims

##### header

`Readonly`\<`Record`\<`string`, `unknown`\>\>

The verified JOSE protected header

#### Returns

`boolean`

`true` to accept the token

***

### algorithms?

> `optional` **algorithms?**: `string`[]

Defined in: [packages/auth/src/types.ts:289](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L289)

Allowed algorithms

***

### audience?

> `optional` **audience?**: `string` \| `string`[]

Defined in: [packages/auth/src/types.ts:287](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L287)

Expected audience(s). Omit the option to skip the check. A present value must be a non-empty
string or an array of non-empty strings; an empty string throws when the interceptor is created.

***

### claimsMapping?

> `optional` **claimsMapping?**: [`ClaimsMapping`](ClaimsMapping.md)

Defined in: [packages/auth/src/types.ts:303](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L303)

Mapping from JWT claims to AuthContext fields. Each field takes a dot-notation path
(`"realm_access.roles"`), an array of literal path segments for a claim whose own name contains
dots (`["https://example.com/roles"]`), or a synchronous function of the verified claims such as
[claimKeys](../functions/claimKeys.md) (ZITADEL role maps) or [claimList](../functions/claimList.md) (another delimiter).

`roles` and `scopes` read an array of strings or a string split on whitespace; an absent claim
gives an empty list, and a claim that is present in any other shape ends the call with
`Unauthenticated` (the message names the field and the claim, never the value). A mapped
`subject` is the only source of the subject: when it is missing, empty or not a string the call
ends with `Unauthenticated` and `sub` is not used. Without a `scopes` mapping the standard
`scope` claim is read with the same shape rule.

***

### issuer?

> `optional` **issuer?**: `string` \| `string`[]

Defined in: [packages/auth/src/types.ts:282](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L282)

Expected issuer(s). Omit the option to skip the check. A present value must be a non-empty
string or an array of non-empty strings; an empty string throws when the interceptor is created.

***

### jwks?

> `optional` **jwks?**: [`JwksOptions`](JwksOptions.md)

Defined in: [packages/auth/src/types.ts:239](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L239)

Refresh and timeout settings of the remote key set. Only valid together with `jwksUri`
(setting it without one throws when the interceptor is created); an unknown name or a value
out of range throws too. Omit it to keep jose's defaults: 30 s cooldown, 10 min cache age,
5 s request timeout.

***

### jwksUri?

> `optional` **jwksUri?**: `string`

Defined in: [packages/auth/src/types.ts:232](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L232)

JWKS endpoint URL for remote key set

***

### maxTokenAge?

> `optional` **maxTokenAge?**: `string` \| `number`

Defined in: [packages/auth/src/types.ts:331](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L331)

Maximum token age.
Passed to jose jwtVerify options.
Number (seconds) or string (e.g., "2h", "7d"). Omit the option to skip the check; `0`, a
negative or non-finite number, a blank string, a text jose cannot read ("1month") and a text
jose reads as zero or negative ("0s", "-1h", "1h ago") throw when the interceptor is created.

***

### propagatedClaims?

> `optional` **propagatedClaims?**: `string`[]

Defined in: [packages/auth/src/types.ts:362](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L362)

Filter which claims are propagated in headers, as for `createAuthInterceptor`.
When set, only the listed claim names are written to `x-auth-claims` (no header when none of
them is in the token); when not set, every claim of the token is. Applies only with
`propagateHeaders`. A value that is not an array of non-empty strings throws when the
interceptor is created.

***

### propagateHeaders?

> `optional` **propagateHeaders?**: `boolean`

Defined in: [packages/auth/src/types.ts:354](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L354)

Propagate auth context as headers for downstream services.
A subject, type, name or scope containing NUL, CR or LF is rejected with
`Unauthenticated` (and never cached) while this is on.
Text above U+00FF is written as `utf-8''` plus percent-encoded UTF-8 (with `x-auth-encoding: percent-utf8`) and read back by the receiver.
An identity that does not fit its header (subject over 512 characters, type over 128, name over
256, serialized roles, scopes or claims over 8192) is rejected too, instead of being cut or left out.

#### Default

```ts
false
```

***

### publicKey?

> `optional` **publicKey?**: `CryptoKey`

Defined in: [packages/auth/src/types.ts:277](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L277)

Asymmetric public key for JWT signature verification.

Supported algorithms:
- **RSA**: RS256, RS384, RS512
- **RSA-PSS**: PS256, PS384, PS512
- **EC (ECDSA)**: ES256, ES384, ES512
- **EdDSA**: Ed25519, Ed448

Import a PEM-encoded key via Web Crypto API:

#### Examples

**RSA public key**

```typescript
const rsaKey = await crypto.subtle.importKey(
  "spki",
  pemToArrayBuffer(rsaPem),
  { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
  true,
  ["verify"],
);
```

**EC public key**

```typescript
const ecKey = await crypto.subtle.importKey(
  "spki",
  pemToArrayBuffer(ecPem),
  { name: "ECDSA", namedCurve: "P-256" },
  true,
  ["verify"],
);
```

#### See

[jose CryptoKey documentation](https://github.com/panva/jose/blob/main/docs/types/types.CryptoKey.md)

***

### requireExpiration?

> `optional` **requireExpiration?**: `boolean`

Defined in: [packages/auth/src/types.ts:339](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L339)

Reject a token that has no `exp` (expiration time) claim. A signed token
without `exp` never expires, so a leaked one stays valid until the signing
key is rotated; RFC 9068 requires `exp` in JWT access tokens. Set `false`
only for a trusted issuer that cannot add `exp`.

#### Default

```ts
true
```

***

### requireIssuerAndAudience?

> `optional` **requireIssuerAndAudience?**: `boolean`

Defined in: [packages/auth/src/types.ts:230](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L230)

Require both expected claims at creation and snapshot their non-empty lists. Defaults to false.

***

### secret?

> `optional` **secret?**: `string`

Defined in: [packages/auth/src/types.ts:241](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L241)

HMAC symmetric secret (for HS256/HS384/HS512)

***

### skipMethods?

> `optional` **skipMethods?**: `string`[]

Defined in: [packages/auth/src/types.ts:344](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L344)

Methods to skip authentication for. The catch-all `"*"` is refused (creation throws).

#### Default

```ts
[]
```

***

### typ?

> `optional` **typ?**: `string`

Defined in: [packages/auth/src/types.ts:310](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L310)

Expected JOSE header `typ`, checked by jose after the signature. Use `"at+jwt"` where the
provider marks access tokens as RFC 9068 requires. A token without that header type, or with
another one, ends with `Unauthenticated`. Omit the option to skip the check; an empty string
throws when the interceptor is created.
