[Connectum API Reference](../../index.md) / @connectum/auth

# @connectum/auth

## Modules

- [proto](proto/index.md)
- [testing](testing/index.md)

## Classes

- [AuthzDeniedError](classes/AuthzDeniedError.md)
- [IdentityMappingError](classes/IdentityMappingError.md)
- [LruCache](classes/LruCache.md)
- [ResourceRuleError](classes/ResourceRuleError.md)

## Interfaces

- [AuthContext](interfaces/AuthContext.md)
- [AuthInterceptorOptions](interfaces/AuthInterceptorOptions.md)
- [AuthzDeniedDetails](interfaces/AuthzDeniedDetails.md)
- [AuthzInterceptorOptions](interfaces/AuthzInterceptorOptions.md)
- [AuthzRule](interfaces/AuthzRule.md)
- [CacheOptions](interfaces/CacheOptions.md)
- [ClaimsMapping](interfaces/ClaimsMapping.md)
- [ClientBearerInterceptorOptions](interfaces/ClientBearerInterceptorOptions.md)
- [ClientGatewayInterceptorOptions](interfaces/ClientGatewayInterceptorOptions.md)
- [GatewayAuthInterceptorOptions](interfaces/GatewayAuthInterceptorOptions.md)
- [GatewayHeaderMapping](interfaces/GatewayHeaderMapping.md)
- [HideExistence](interfaces/HideExistence.md)
- [InternalAuthInterceptorOptions](interfaces/InternalAuthInterceptorOptions.md)
- [InternalTrustSource](interfaces/InternalTrustSource.md)
- [JwksOptions](interfaces/JwksOptions.md)
- [JwtAuthInterceptorOptions](interfaces/JwtAuthInterceptorOptions.md)
- [MeshIdentityEntry](interfaces/MeshIdentityEntry.md)
- [MeshIdentityTrustOptions](interfaces/MeshIdentityTrustOptions.md)
- [ProtoAuthzInterceptorOptions](interfaces/ProtoAuthzInterceptorOptions.md)
- [ResolvedMethodAuth](interfaces/ResolvedMethodAuth.md)
- [ResolvedResourceRule](interfaces/ResolvedResourceRule.md)
- [ResourceAuthorizer](interfaces/ResourceAuthorizer.md)
- [ResourceAuthzLogger](interfaces/ResourceAuthzLogger.md)
- [ResourceCheck](interfaces/ResourceCheck.md)
- [SessionAuthInterceptorOptions](interfaces/SessionAuthInterceptorOptions.md)
- [SharedSecretTrustOptions](interfaces/SharedSecretTrustOptions.md)
- [SignedTokenIssuer](interfaces/SignedTokenIssuer.md)
- [SignedTokenTrustOptions](interfaces/SignedTokenTrustOptions.md)

## Type Aliases

- [AuthzEffect](type-aliases/AuthzEffect.md)
- [ClaimMapper](type-aliases/ClaimMapper.md)
- [ClaimPath](type-aliases/ClaimPath.md)
- [GatewayHeaderFormat](type-aliases/GatewayHeaderFormat.md)
- [GatewayListHeader](type-aliases/GatewayListHeader.md)
- [InterceptorFactory](type-aliases/InterceptorFactory.md)
- [MappedField](type-aliases/MappedField.md)
- [ResourceDecision](type-aliases/ResourceDecision.md)

## Variables

- [AUTH\_HEADERS](variables/AUTH_HEADERS.md)
- [authContextStorage](variables/authContextStorage.md)
- [AuthzEffect](variables/AuthzEffect.md)

## Functions

- [claimKeys](functions/claimKeys.md)
- [claimList](functions/claimList.md)
- [createAuthInterceptor](functions/createAuthInterceptor.md)
- [createAuthzInterceptor](functions/createAuthzInterceptor.md)
- [createClientBearerInterceptor](functions/createClientBearerInterceptor.md)
- [createClientGatewayInterceptor](functions/createClientGatewayInterceptor.md)
- [createGatewayAuthInterceptor](functions/createGatewayAuthInterceptor.md)
- [createInternalAuthInterceptor](functions/createInternalAuthInterceptor.md)
- [createJwtAuthInterceptor](functions/createJwtAuthInterceptor.md)
- [createProtoAuthzInterceptor](functions/createProtoAuthzInterceptor.md)
- [createSessionAuthInterceptor](functions/createSessionAuthInterceptor.md)
- [getAuthContext](functions/getAuthContext.md)
- [getInternalMethods](functions/getInternalMethods.md)
- [getPublicMethods](functions/getPublicMethods.md)
- [matchesMethodPattern](functions/matchesMethodPattern.md)
- [meshIdentityTrust](functions/meshIdentityTrust.md)
- [normalizeList](functions/normalizeList.md)
- [parseAuthHeaders](functions/parseAuthHeaders.md)
- [requireAuthContext](functions/requireAuthContext.md)
- [resolveMethodAuth](functions/resolveMethodAuth.md)
- [resolvePath](functions/resolvePath.md)
- [setAuthHeaders](functions/setAuthHeaders.md)
- [sharedSecretTrust](functions/sharedSecretTrust.md)
- [signedTokenTrust](functions/signedTokenTrust.md)
