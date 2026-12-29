[Connectum API Reference](../../../../index.md) / [@connectum/events](../../index.md) / [types](../index.md) / EventBusStopSummary

# Interface: EventBusStopSummary

Defined in: [packages/events/src/types.ts:412](https://github.com/Connectum-Framework/connectum/blob/main/packages/events/src/types.ts#L412)

Snapshot for one successful bus shutdown.

## Properties

### abandonedHandlers

> `readonly` **abandonedHandlers**: `number`

Defined in: [packages/events/src/types.ts:416](https://github.com/Connectum-Framework/connectum/blob/main/packages/events/src/types.ts#L416)

Handlers still running at the end of the grace window.

***

### abandonedPublishes

> `readonly` **abandonedPublishes**: `number`

Defined in: [packages/events/src/types.ts:418](https://github.com/Connectum-Framework/connectum/blob/main/packages/events/src/types.ts#L418)

Unsettled relays and tracked publishes at their respective cutoffs. Ordinary publishes require a positive drainPublishTimeout.

***

### durationMs

> `readonly` **durationMs**: `number`

Defined in: [packages/events/src/types.ts:414](https://github.com/Connectum-Framework/connectum/blob/main/packages/events/src/types.ts#L414)

Elapsed milliseconds from entering shutdown through adapter disconnect, excluding any wait for startup.
