[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / ProtoAuthzInterceptorOptions

# Interface: ProtoAuthzInterceptorOptions

Defined in: [packages/auth/src/types.ts:784](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L784)

Proto-based authorization interceptor options.

Uses proto custom options (connectum.auth.v1) for declarative authorization
rules defined in .proto files. Falls back to programmatic rules and callbacks.

## Properties

### authorize?

> `optional` **authorize?**: (`context`, `req`) => `boolean` \| `Promise`\<`boolean`\>

Defined in: [packages/auth/src/types.ts:804](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L804)

Programmatic authorization callback.
Called when neither proto options nor programmatic rules match.

#### Parameters

##### context

[`AuthContext`](AuthContext.md)

Authenticated user context

##### req

Request info (service and method names)

###### method

`string`

###### service

`string`

#### Returns

`boolean` \| `Promise`\<`boolean`\>

`true` if authorized. Any other result, including a truthy non-boolean such as the string `"false"`, denies the call.

***

### defaultPolicy?

> `optional` **defaultPolicy?**: [`AuthzEffect`](../type-aliases/AuthzEffect.md)

Defined in: [packages/auth/src/types.ts:790](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L790)

Default policy when no proto option and no rule match. Exactly `"allow"` or `"deny"`;
any other value (`"Deny"`, `""`, `null`) makes the factory throw instead of being read as allow.

#### Default

```ts
"deny"
```

***

### hideExistence?

> `optional` **hideExistence?**: [`HideExistence`](HideExistence.md)

Defined in: [packages/auth/src/types.ts:814](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L814)

After a resource denial, check this visibility action; a caller who may not see the resource
gets `NotFound` instead of `PermissionDenied`. Without it a denial is always `PermissionDenied`.

***

### logger?

> `optional` **logger?**: [`ResourceAuthzLogger`](ResourceAuthzLogger.md)

Defined in: [packages/auth/src/types.ts:825](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L825)

Where the resource gate logs. Defaults to `console`.

#### Default

```ts
console
```

***

### resourceAuthorizer?

> `optional` **resourceAuthorizer?**: [`ResourceAuthorizer`](ResourceAuthorizer.md)

Defined in: [packages/auth/src/types.ts:809](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L809)

Engine behind the `resources` rules of the contract. A method that declares resource rules is
denied with `PermissionDenied` when this is missing (and a warning is logged once per method).

***

### rules?

> `optional` **rules?**: [`AuthzRule`](AuthzRule.md)[]

Defined in: [packages/auth/src/types.ts:795](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L795)

Additional programmatic rules, evaluated after proto options.
Rules are evaluated in order; first matching rule wins.

***

### services?

> `optional` **services?**: readonly [`DescService`](https://protobufes.com/reference/reflection/descriptors/#types)[]

Defined in: [packages/auth/src/types.ts:820](https://github.com/Connectum-Framework/connectum/blob/main/packages/auth/src/types.ts#L820)

Services whose methods are resolved when the interceptor is created, so a contract error
(a mistyped field path in a resource rule, an invalid policy) fails at startup. Without it, a
resource rule that cannot be resolved ends the call with `Internal`.
