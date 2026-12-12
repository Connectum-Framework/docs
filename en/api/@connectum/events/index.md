[Connectum API Reference](../../index.md) / @connectum/events

# @connectum/events

## Modules

- [types](types/index.md)

## Classes

- [EventRouterImpl](classes/EventRouterImpl.md)
- [NonRetryableError](classes/NonRetryableError.md)
- [RetryableError](classes/RetryableError.md)

## Interfaces

- [BroadcastReactor](interfaces/BroadcastReactor.md)
- [BroadcastSubscribersOptions](interfaces/BroadcastSubscribersOptions.md)
- [DlqPublishFailure](interfaces/DlqPublishFailure.md)

## Type Aliases

- [SubscriptionPatternRule](type-aliases/SubscriptionPatternRule.md)

## Functions

- [assertPublishTopic](functions/assertPublishTopic.md)
- [assertSubscriptionPatterns](functions/assertSubscriptionPatterns.md)
- [composeMiddleware](functions/composeMiddleware.md)
- [createBroadcastSubscribers](functions/createBroadcastSubscribers.md)
- [createEventBus](functions/createEventBus.md)
- [createEventContext](functions/createEventContext.md)
- [deriveServiceName](functions/deriveServiceName.md)
- [dlqMiddleware](functions/dlqMiddleware.md)
- [matchPattern](functions/matchPattern.md)
- [MemoryAdapter](functions/MemoryAdapter.md)
- [resolveTopicName](functions/resolveTopicName.md)
- [retryMiddleware](functions/retryMiddleware.md)

## References

### AdapterContext

Re-exports [AdapterContext](types/interfaces/AdapterContext.md)

***

### DlqOptions

Re-exports [DlqOptions](types/interfaces/DlqOptions.md)

***

### EventAdapter

Re-exports [EventAdapter](types/interfaces/EventAdapter.md)

***

### EventAdapterFactory

Re-exports [EventAdapterFactory](types/type-aliases/EventAdapterFactory.md)

***

### EventBus

Re-exports [EventBus](types/interfaces/EventBus.md)

***

### EventBusObserver

Re-exports [EventBusObserver](types/type-aliases/EventBusObserver.md)

***

### EventBusObserverEvent

Re-exports [EventBusObserverEvent](types/type-aliases/EventBusObserverEvent.md)

***

### EventBusOptions

Re-exports [EventBusOptions](types/interfaces/EventBusOptions.md)

***

### EventBusStopSummary

Re-exports [EventBusStopSummary](types/interfaces/EventBusStopSummary.md)

***

### EventContext

Re-exports [EventContext](types/interfaces/EventContext.md)

***

### EventContextInit

Re-exports [EventContextInit](types/interfaces/EventContextInit.md)

***

### EventHandlerConfig

Re-exports [EventHandlerConfig](types/interfaces/EventHandlerConfig.md)

***

### EventMiddleware

Re-exports [EventMiddleware](types/type-aliases/EventMiddleware.md)

***

### EventMiddlewareNext

Re-exports [EventMiddlewareNext](types/type-aliases/EventMiddlewareNext.md)

***

### EventRoute

Re-exports [EventRoute](types/type-aliases/EventRoute.md)

***

### EventRouteEntry

Re-exports [EventRouteEntry](types/interfaces/EventRouteEntry.md)

***

### EventRouter

Re-exports [EventRouter](types/interfaces/EventRouter.md)

***

### EventSubscription

Re-exports [EventSubscription](types/interfaces/EventSubscription.md)

***

### MiddlewareConfig

Re-exports [MiddlewareConfig](types/interfaces/MiddlewareConfig.md)

***

### PublishOptions

Re-exports [PublishOptions](types/interfaces/PublishOptions.md)

***

### RawEvent

Re-exports [RawEvent](types/interfaces/RawEvent.md)

***

### RawEventHandler

Re-exports [RawEventHandler](types/type-aliases/RawEventHandler.md)

***

### RawSubscribeOptions

Re-exports [RawSubscribeOptions](types/interfaces/RawSubscribeOptions.md)

***

### RetryOptions

Re-exports [RetryOptions](types/interfaces/RetryOptions.md)

***

### ServiceEventHandlers

Re-exports [ServiceEventHandlers](types/type-aliases/ServiceEventHandlers.md)

***

### TypedEventHandler

Re-exports [TypedEventHandler](types/type-aliases/TypedEventHandler.md)
