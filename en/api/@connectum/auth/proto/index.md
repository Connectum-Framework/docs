[Connectum API Reference](../../../index.md) / [@connectum/auth](../index.md) / proto

# proto

Proto-based authorization configuration.

Provides access to protobuf custom options for declarative authorization
defined in .proto files, plus utilities for reading and resolving
service/method-level authorization settings.

## Type Aliases

- [AuthRequirements](type-aliases/AuthRequirements.md)
- [MethodAuth](type-aliases/MethodAuth.md)
- [ResourceRequirement](type-aliases/ResourceRequirement.md)
- [ServiceAuth](type-aliases/ServiceAuth.md)

## Variables

- [AuthRequirementsSchema](variables/AuthRequirementsSchema.md)
- [method\_auth](variables/method_auth.md)
- [MethodAuthSchema](variables/MethodAuthSchema.md)
- [ResourceRequirementSchema](variables/ResourceRequirementSchema.md)
- [service\_auth](variables/service_auth.md)
- [ServiceAuthSchema](variables/ServiceAuthSchema.md)

## References

### createProtoAuthzInterceptor

Re-exports [createProtoAuthzInterceptor](../functions/createProtoAuthzInterceptor.md)

***

### getInternalMethods

Re-exports [getInternalMethods](../functions/getInternalMethods.md)

***

### getPublicMethods

Re-exports [getPublicMethods](../functions/getPublicMethods.md)

***

### ResolvedMethodAuth

Re-exports [ResolvedMethodAuth](../interfaces/ResolvedMethodAuth.md)

***

### ResolvedResourceRule

Re-exports [ResolvedResourceRule](../interfaces/ResolvedResourceRule.md)

***

### resolveMethodAuth

Re-exports [resolveMethodAuth](../functions/resolveMethodAuth.md)

***

### ResourceRuleError

Re-exports [ResourceRuleError](../classes/ResourceRuleError.md)
