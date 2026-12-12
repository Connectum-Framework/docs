[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / signedTokenTrust

# Function: signedTokenTrust()

> **signedTokenTrust**(`options`): [`InternalTrustSource`](../interfaces/InternalTrustSource.md)

Defined in: [packages/auth/src/internal-auth-interceptor.ts:258](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/internal-auth-interceptor.ts#L258)

Trust source that verifies a per-service signed JWT via issuer-bound JWKS
(ADR-029 option (b) — non-mesh per-service containment, NOT a shared secret).

Each caller signs a short-lived JWT with its OWN private key; this trust
source verifies it against that service's published public key (JWKS).
Compromising service A's key forges only A.

**Hard security requirement — issuer-bound key selection (verified
empirically with `jose`).** The keyset is selected by the token's claimed
`iss` (`issuers[iss].jwksUri`), and `jwtVerify` is pinned to that same
`issuer`. Each issuer gets its OWN `createRemoteJWKSet` — no `jwtVerify` call
ever receives a keyset containing more than one issuer's keys. A single shared
JWKS holding multiple services' keys does NOT contain compromise: `jose`
resolves the signing key by `kid` independently of the `iss` claim, so a token
claiming `iss: "B"` signed with A's key (header `kid: kid_A`) would be accepted
against a shared keyset. This per-issuer binding prevents that forge.

**Identity.** The resulting `subject` is the verified `iss`. `sub` and `scope` are read
only through an explicit `claimsMapping` (`subject`, `scopes`); a mapped subject that is
absent or not a string rejects the call. Roles come from `claimsMapping.roles` only. A mapped
roles or scopes claim that is present in a shape the mapping cannot read (an object, a number, an
array holding a non-string) also rejects the call; an absent one gives an empty list.

The framework ships only the verification primitive; key issuance/rotation/
JWKS publication belong to the deployment (SPIRE / the IdP / the mesh).

## Parameters

### options

[`SignedTokenTrustOptions`](../interfaces/SignedTokenTrustOptions.md)

Per-issuer JWKS configuration and the token header name.

## Returns

[`InternalTrustSource`](../interfaces/InternalTrustSource.md)

An [InternalTrustSource](../interfaces/InternalTrustSource.md).
