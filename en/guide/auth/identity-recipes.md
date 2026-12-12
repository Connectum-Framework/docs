---
title: Read identities from providers and gateways
description: Mapping recipes for Keycloak, Auth0, ZITADEL, Entra ID, Okta, Cognito, Ory Hydra, Envoy, Istio, Oathkeeper, Caddy and Kong, with the source of each claim or header shape.
docType: how-to
outline: deep
---

# Read identities from providers and gateways

::: warning Requires @connectum/auth 1.4.0
These recipes use `claimsMapping` forms, `typ` and `acceptToken`, and `headerMapping` formats that ship in 1.4.0. Read [Identity mapping in 1.4](/en/migration/auth-identity#identity-mapping-in-1-4) before upgrading.
:::

Identity providers disagree on where a role lives and in what shape it arrives. A gateway that has verified the token passes a claim on as a header, in a shape that depends on the gateway. This page gives, for each system, the shape its own documentation states, the mapping that reads it, and how the system separates an access token from an ID token. For the mapping forms, see [JWT authentication](/en/guide/auth/jwt#from-1-4-0). For header formats, see [Gateway authentication](/en/guide/auth/gateway#declare-the-list-format-1-4-0).

Quotes come from the vendor's documentation, each with its URL. Where the documentation does not state a fact, the recipe says so. Decode a real token from your own tenant before you rely on a recipe, because a tenant can add, rename or drop claims.

## Identity providers

The examples assume this import and a `jwksUri`, `issuer` and `audience` of your own.

```typescript
import { claimKeys, createJwtAuthInterceptor } from '@connectum/auth';
```

### Keycloak

Shape, from the administration guide of the Red Hat build of Keycloak 26.6:

> By default, the Realm roles are added to the access token into the `realm_access` claim. The Client roles are added by default to the `resource_access` claim.

```json
"realm_access": { "roles": [ "role1", "role2" ] }
```

Source: <https://docs.redhat.com/en/documentation/red_hat_build_of_keycloak/26.6/html/server_administration_guide/assembly-managing-clients_server_administration_guide>

```typescript
const keycloak = createJwtAuthInterceptor({
  jwksUri: 'https://keycloak.example.com/realms/main/protocol/openid-connect/certs',
  issuer: 'https://keycloak.example.com/realms/main',
  audience: 'my-api',
  claimsMapping: { roles: 'realm_access.roles' },
});
```

The guide names the `resource_access` claim for client roles but does not show its inner shape, so this page has no client-role mapping.

Access token or ID token: the guide says "the access token can contain the claim `aud`, which represents the audience" and that "The ID Token typically contains only a single audience, the client ID for which the token was issued" (<https://www.keycloak.org/docs/latest/server_admin/index>). Add the API to the access token with the Audience mapper and set `audience`; the ID token of the signing-in client does not carry it. If your API and the signing-in application are the same client, the audience is the same on both tokens and does not separate them. The documentation lists `typ` among the claims that a lightweight access token keeps, but it does not say which `typ` value an access token and an ID token carry. This page therefore gives no `typ` or `acceptToken` rule for Keycloak.

### Auth0

Shape: Auth0 puts a custom claim under a name that is a URL.

> Use any non-Auth0 HTTP or HTTPS URL as a namespace identifier.

> Auth0 recommends using a namespaced format.

Source: <https://auth0.com/docs/secure/tokens/json-web-tokens/create-custom-claims>. The Auth0 sample Action that adds roles sets a claim named by the namespace and `/roles`, from `event.authorization.roles`, on both the ID token and the access token:

```javascript
const namespace = 'https://my-app.example.com';
api.accessToken.setCustomClaim(`${namespace}/roles`, event.authorization.roles);
```

Source: <https://auth0.com/docs/manage-users/access-control/sample-use-cases-actions-with-authorization>. The page does not say that the value is an array of strings, and the claim name is whatever your Action sets. The mapping below assumes an array. A dot path cannot reach a name that contains dots, so use a segment array.

```typescript
const auth0 = createJwtAuthInterceptor({
  jwksUri: 'https://tenant.eu.auth0.com/.well-known/jwks.json',
  issuer: 'https://tenant.eu.auth0.com/',
  audience: 'https://api.example.com',
  claimsMapping: { roles: ['https://my-app.example.com/roles'] },
});
```

The same Action sets the claim on the ID token as well, so an ID token that reaches the API carries the same roles. That makes the token-kind rule below necessary.

Access token or ID token: Auth0 has two access token profiles. Under the default profile the header type is `JWT`; under `rfc9068_profile` it is `at+jwt` (<https://auth0.com/docs/secure/tokens/access-tokens/access-token-profiles>). RFC 9068 requires that header value for access tokens, and says explicit typing prevents OpenID Connect ID tokens from being accepted as access tokens (<https://www.rfc-editor.org/rfc/rfc9068.html>). If your API uses the RFC 9068 profile, set `typ: 'at+jwt'`:

```typescript
const auth0Strict = createJwtAuthInterceptor({
  jwksUri: 'https://tenant.eu.auth0.com/.well-known/jwks.json',
  issuer: 'https://tenant.eu.auth0.com/',
  audience: 'https://api.example.com',
  typ: 'at+jwt',
  claimsMapping: { roles: ['https://my-app.example.com/roles'] },
});
```

Under the default profile the Auth0 pages cited here name no discriminator, so rely on `audience` (the API identifier).

### ZITADEL

Shape, from <https://zitadel.com/docs/apis/openidoauth/claims>. The project roles claim holds the role names, each with the organizations that grant it:

```json
{"urn:zitadel:iam:org:project:id3:roles": [ {"user": {"id1": "acme.zitade.ch", "id2": "caos.ch"} } ] }
```

> When roles are asserted, ZITADEL does this by providing the `id` and `primaryDomain` below the role.

The claim is a map from role name, not a list, and the documentation shows it inside an array. `claimKeys` reads both forms. To read the roles of the protected project use `urn:zitadel:iam:org:project:{projectId}:roles`; the generic `urn:zitadel:iam:org:project:roles` claim is for "the current project (where your application belongs to)". The client must request `urn:zitadel:iam:org:projects:roles` for the claims to appear, and `urn:zitadel:iam:org:project:id:{projectId}:aud` for the project to appear in `aud` ([reserved scopes](https://zitadel.com/docs/apis/openidoauth/scopes#reserved-scopes)).

```typescript
const projectId = 'my-project-id';

const zitadel = createJwtAuthInterceptor({
  jwksUri: 'https://login.example.com/oauth/v2/keys',
  issuer: 'https://login.example.com',
  audience: projectId,
  acceptToken: (claims) => typeof claims.jti === 'string' && claims.auth_time === undefined,
  claimsMapping: { roles: claimKeys([`urn:zitadel:iam:org:project:${projectId}:roles`]) },
});
```

Access token or ID token: the claims table of the same page lists `auth_time` for the ID token and not for the access token, and `jti` for the access token ("When JWT"). Both token kinds can share key, issuer and project audience, so `acceptToken` requires a `jti` and refuses `auth_time`. The page does not state the header type of either token, so no `typ` is set. [JWT authentication](/en/guide/auth/jwt#the-same-zitadel-setup-from-1-4-0) has the version that also filters roles by organization.

### Microsoft Entra ID

Shape, from the access token claims reference (<https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference>):

> `roles` | Array of strings, a list of permissions

> `scp` | String, a space separated list of scopes ... Only included for user tokens.

`roles` is the list of assigned app roles; for an application token (client credentials flow) it holds the application permissions, and `scp` is absent. An absent claim is an empty list.

```typescript
const entra = createJwtAuthInterceptor({
  jwksUri: 'https://login.microsoftonline.com/<tenant-id>/discovery/v2.0/keys',
  issuer: 'https://login.microsoftonline.com/<tenant-id>/v2.0',
  audience: '<api-client-id>',
  claimsMapping: { roles: 'roles', scopes: 'scp' },
});
```

Access token or ID token: the header type is "always `JWT`" in both the access token and the ID token reference, so `typ` cannot separate them (the ID token reference: <https://learn.microsoft.com/en-us/entra/identity-platform/id-token-claims-reference>). The documented separator is the audience: "Web APIs ... must only accept tokens containing one of their AppId URIs as the `aud` claim" (<https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens>), while in an ID token "the audience is your app's Application ID". A v2.0 access token carries the API's client ID in `aud`. That separates the two tokens only when the API is a different app registration from the client that signs users in. The documentation gives no further discriminator, so no `acceptToken` rule is given.

### Okta

Shape, from the Okta OAuth reference (<https://developer.okta.com/docs/api/openapi/okta-oauth/guides/overview/>):

> `scp`: Array of scopes that are granted to this access token.

The same page says that, for the Org Authorization Server, you "can configure a custom `groups` claim". The page has no `groups` claim in its sample access token, so the roles mapping below works only after you add that claim.

```typescript
const okta = createJwtAuthInterceptor({
  jwksUri: 'https://example.okta.com/oauth2/default/v1/keys',
  issuer: 'https://example.okta.com/oauth2/default',
  audience: 'api://default',
  claimsMapping: { roles: 'groups', scopes: 'scp' },
});
```

Access token or ID token: Okta states "Access tokens are intended for authorizing access to a resource" and "ID tokens, on the other hand, are intended for authentication", and that an ID token carries the `client_id` in `aud` (<https://developer.okta.com/docs/guides/validate-access-tokens/nodejs/main/>). The sample access token header on the reference page holds only `alg` and `kid`, so there is no `typ` to check, and no further discriminator is documented. Rely on `audience`.

### Amazon Cognito

Shape, from the user pool access token reference (<https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-the-access-token.html>):

> `cognito:groups` An array of the names of user pool groups that have your user as a member.

> `scope` A list of OAuth 2.0 scopes issued to the signed-in user.

The sample payload shows `scope` as one space-delimited string. A machine-to-machine access token has no `cognito:groups`, so it maps to no roles. The claim name holds a colon but no dot, so a plain string path works.

Access token or ID token: Cognito documents the discriminator. Every access token has `token_use` with the value `access`, and an ID token has `id`. For the audience, "The `aud` claim in an ID token and the `client_id` claim in an access token must match the app client ID" (<https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-tokens-verifying-a-jwt.html>). An access token has no `aud` unless the request used a resource binding, so do not set `audience`; check `client_id` in `acceptToken`:

```typescript
const appClientId = '1example23456789';

const cognito = createJwtAuthInterceptor({
  jwksUri: 'https://cognito-idp.eu-west-1.amazonaws.com/eu-west-1_EXAMPLE/.well-known/jwks.json',
  issuer: 'https://cognito-idp.eu-west-1.amazonaws.com/eu-west-1_EXAMPLE',
  acceptToken: (claims) => claims.token_use === 'access' && claims.client_id === appClientId,
  claimsMapping: { roles: 'cognito:groups', scopes: 'scope' },
});
```

### Ory Hydra

Shape: a JWT access token issued by Hydra lists the granted scopes in `scp`, for example `["read"]` (<https://www.ory.com/docs/hydra/guides/jwt>). Hydra has no role concept of its own. A custom claim that you add through the consent session is mirrored: "By default, all custom claims will be mirrored in the `ext` claim", and a claim is added at the top level only if you promote it (<https://www.ory.com/docs/oauth2-oidc/jwt-access-token>). The mapping below assumes that you add a `roles` claim and reads it from `ext`.

```typescript
const hydra = createJwtAuthInterceptor({
  jwksUri: 'https://hydra.example.com/.well-known/jwks.json',
  issuer: 'https://hydra.example.com/',
  audience: 'my-api',
  claimsMapping: { roles: 'ext.roles', scopes: 'scp' },
});
```

Access token or ID token: neither Ory page states the header type of a Hydra access token or how it differs from an ID token, so there is no `typ` or `acceptToken` rule. Rely on `audience`.

## Gateways

A gateway that has verified the token forwards claims as headers. `createGatewayAuthInterceptor` trusts those headers only after its `trustSource` check, so the gateway must also set the trust header (`x-gateway-secret` in the examples below) on every request it forwards, and the service must not be reachable except through the gateway. A gateway configuration that sets only the claim headers gets `Unauthenticated: Untrusted request source`. See [Gateway authentication](/en/guide/auth/gateway). The recipes use the `{ header, format }` form of `headerMapping`.

### Envoy `jwt_authn`

Shape, from the filter's proto reference (<https://www.envoyproxy.io/docs/envoy/latest/api-v3/extensions/filters/http/jwt_authn/v3/config.proto>):

> Claims of type string, int, double and bool are copied verbatim.

> Claims of type array or object are serialized to JSON and copied base64-encoded.

> The header name is sanitized from the request for every provider configured on the filter

A claim at a nested or dotted name is selected with `claim_name` (split on dots) or `claim_path` (explicit segments).

```yaml
claim_to_headers:
  - header_name: x-jwt-sub
    claim_name: sub
  - header_name: x-jwt-roles
    claim_name: roles
  - header_name: x-jwt-scope
    claim_name: scope
```

`roles` is an array, so the header is base64 of its JSON; `scope` is a string, copied as it is.

```typescript
import { createGatewayAuthInterceptor } from '@connectum/auth';

const envoy = createGatewayAuthInterceptor({
  headerMapping: {
    subject: 'x-jwt-sub',
    roles: { header: 'x-jwt-roles', format: 'base64-json' },
    scopes: { header: 'x-jwt-scope', format: 'list' },
  },
  trustSource: { header: 'x-gateway-secret', expectedValues: [process.env.GATEWAY_SECRET!] },
});
```

### Istio `RequestAuthentication`

Shape, from the `RequestAuthentication` reference (<https://istio.io/latest/docs/reference/config/security/request_authentication/>):

> This field specifies a list of operations to copy the claim to HTTP headers on a successfully verified token.

> Only claim of type string/int/bool is supported.

> The header will be overridden if it already exists in the request.

An array claim is therefore not supported by `outputClaimToHeaders`: the header is absent. The same page offers `outputPayloadToHeader`, which writes the whole payload as base64 JSON; the header is an object, not a list, so a `headerMapping` role or scope entry cannot read it. A list reaches the service this way only if the claim is a string, for example the space-delimited `scope`:

```yaml
outputClaimToHeaders:
  - header: x-jwt-sub
    claim: sub
  - header: x-jwt-scope
    claim: scope
```

```typescript
const istio = createGatewayAuthInterceptor({
  headerMapping: {
    subject: 'x-jwt-sub',
    scopes: { header: 'x-jwt-scope', format: 'list' },
  },
  trustSource: { header: 'x-gateway-secret', expectedValues: [process.env.GATEWAY_SECRET!] },
});
```

A roles array cannot be forwarded this way. Read roles in the service from a token (`createJwtAuthInterceptor`), or change the provider so that roles arrive as a delimited string and read them with `format: 'list'`.

### Ory Oathkeeper

Shape, from the mutator reference (<https://www.ory.com/docs/oathkeeper/pipeline/mutator>): the `header` mutator sets headers from Go templates, with `.Subject` and `.Extra` available.

```yaml
mutators:
  - handler: header
    config:
      headers:
        X-User-Id: "{{ print .Subject }}"
```

The authenticator reference says scope claims are available as `scp` (string array) in `.Extra["scp"]` (<https://www.ory.com/docs/oathkeeper/pipeline/authn>). Neither page says how a list is rendered into a header, and the only function they show is `print`. There is no recipe for a roles or scopes list: a value in a shape that is none of the four formats is refused, not guessed at. The subject recipe works:

```typescript
const oathkeeper = createGatewayAuthInterceptor({
  headerMapping: { subject: 'x-user-id' },
  trustSource: { header: 'x-gateway-secret', expectedValues: [process.env.GATEWAY_SECRET!] },
});
```

### Caddy `forward_auth`

Shape, from the directive reference (<https://caddyserver.com/docs/caddyfile/directives/forward_auth>): `copy_headers` is "a list of HTTP header fields to copy from the response to the original request". The fields are copied when the auth service answers with a `2xx` status, and a field can be renamed with `>`. The format of each header is whatever your auth service writes, so declare it:

```text
forward_auth localhost:9091 {
  copy_headers X-User-Id X-User-Roles
}
```

```typescript
const caddy = createGatewayAuthInterceptor({
  headerMapping: {
    subject: 'x-user-id',
    roles: { header: 'x-user-roles', format: 'json' },
  },
  trustSource: { header: 'x-gateway-secret', expectedValues: [process.env.GATEWAY_SECRET!] },
});
```

The page does not say whether a header of the same name that the client sent is removed before the copied value is applied. If your auth service omits a header for some users, a forged client value could remain. Remove the mapped headers from the client request before `forward_auth` runs; do not rely on the copy to overwrite them.

### Kong

Kong's JWT plugin adds only these headers to the upstream request (<https://developer.konghq.com/plugins/jwt/>): `X-Consumer-ID`, `X-Consumer-Custom-ID`, `X-Consumer-Username`, `X-Credential-Identifier` and `X-Anonymous-Consumer`. The page does not say that claims of the token are forwarded as headers, so with that plugin there is nothing to map: the headers describe the Kong consumer, not the token's subject or roles.

The `openid-connect` plugin has `config.upstream_headers_claims` ("The upstream header claims. Only top level claims are supported.") and `config.upstream_headers_names` ("The upstream header names for the claim values."), and its page is marked `tier: enterprise` (<https://developer.konghq.com/plugins/openid-connect/reference/>). The reference does not say how the two lists pair, or how an array claim is written into a header, so there is no mapping for lists. For a top-level string claim, once you have confirmed the pairing on your Kong version, the interceptor side is a plain header name:

```typescript
const kong = createGatewayAuthInterceptor({
  headerMapping: { subject: 'x-user-id' },
  trustSource: { header: 'x-gateway-secret', expectedValues: [process.env.GATEWAY_SECRET!] },
});
```

## Related

- [JWT authentication](/en/guide/auth/jwt) -- `claimsMapping`, `typ`, `acceptToken`
- [Gateway authentication](/en/guide/auth/gateway) -- `headerMapping` and formats
- [Identity mapping in 1.4](/en/migration/auth-identity#identity-mapping-in-1-4) -- what changes on upgrade
