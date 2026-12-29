[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / createProtoAuthzInterceptor

# Function: createProtoAuthzInterceptor()

> **createProtoAuthzInterceptor**(`options?`): `Interceptor`

Defined in: [packages/auth/src/proto/proto-authz-interceptor.ts:149](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/proto/proto-authz-interceptor.ts#L149)

Create a proto-based authorization interceptor.

Uses protobuf custom options (connectum.auth.v1) for declarative authorization
rules defined in .proto files. When proto options do not resolve the decision,
falls back to programmatic rules and an authorize callback.

Authorization decision flow:
```
1.  resolveMethodAuth(req.method)  -- read proto options
2.  public = true                  --> skip (allow without authn)
3.  Get auth context               -- lazy: don't throw yet
3b. internal = true:               -- service-to-service (ADR-029)
      no context                   --> throw Unauthenticated
      no requires                  --> allow when the context was established by
                                       createInternalAuthInterceptor, else
                                       throw Unauthenticated (untrusted)
      has requires                 --> fall through to step 4 (inclusive roles)
4.  requires defined, no context   --> throw Unauthenticated
4b. requires defined, has context  --> satisfiesRequirements? allow : deny
5.  policy = "allow"              --> allow
6.  policy = "deny"               --> deny, except when resource rules replace an
                                      inherited service deny. Then continue to step 7.
                                      An explicit method deny remains final.
7.  Evaluate programmatic rules   -- unconditional rules work without context
8.  Fallback: authorize callback  --> requires auth context
9.  Apply defaultPolicy           --> deny without context = Unauthenticated
                                   (a method with resource rules is gated instead of denied)
```

Every allowing outcome above (3b, 4b, 5, 7, 8 and 9) of a method that declares
`resources` rules passes the resource gate before the handler: an authenticated caller
is required, and every rule must be allowed by `resourceAuthorizer`. A denial at steps
4b, 6, 7 or 8 stays a denial and does not reach the gate.

IMPORTANT: This interceptor MUST run AFTER an authentication interceptor
in the chain (except for methods marked as `public` in proto options
or matched by unconditional programmatic rules). For `internal` methods the
upstream interceptor is [createInternalAuthInterceptor](createInternalAuthInterceptor.md); the chain order
is `errorHandler -> (jwtAuth | internalAuth) -> protoAuthz` — the auth
interceptors populate the `AuthContext` that this interceptor consumes.

## Parameters

### options?

[`ProtoAuthzInterceptorOptions`](../interfaces/ProtoAuthzInterceptorOptions.md) = `{}`

Proto authorization interceptor options

## Returns

`Interceptor`

ConnectRPC interceptor

## Throws

When `defaultPolicy` or the `effect` of a rule is not exactly `"allow"` or `"deny"`,
  or when the `methods` of a rule hold a pattern other than `"*"`, `"Service/*"` or `"Service/Method"`

## Examples

**Basic usage with proto options only**

```typescript
import { createProtoAuthzInterceptor } from '@connectum/auth';

const authz = createProtoAuthzInterceptor();
// Proto options in .proto files control authorization
```

**With fallback programmatic rules**

```typescript
import { createProtoAuthzInterceptor } from '@connectum/auth';

const authz = createProtoAuthzInterceptor({
  defaultPolicy: 'deny',
  rules: [
    { name: 'admin-only', methods: ['admin.v1.AdminService/*'], requires: { roles: ['admin'] }, effect: 'allow' },
  ],
  authorize: (ctx, req) => ctx.roles.includes('superadmin'),
});
```
