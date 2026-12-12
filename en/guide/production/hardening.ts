import { createDefaultInterceptors } from '@connectum/interceptors';

export function outbound(timeoutMs: number, capacity: number) {
    return createDefaultInterceptors({
        errorHandler: false,
        validation: false,
        timeout: { duration: timeoutMs },
        bulkhead: { capacity, queueSize: 0 },
        circuitBreaker: { keyBy: 'method' },
        retry: false,
    });
}
