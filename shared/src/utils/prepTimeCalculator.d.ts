export interface PrepTimeCalculationInput {
    itemPrepTimes: number[];
    activeOrdersCount: number;
    kitchenConcurrencySlots?: number;
    defaultBufferMinutes?: number;
}
export interface PrepTimeCalculationResult {
    estimatedMinutes: number;
    minEstimatedMinutes: number;
    maxEstimatedMinutes: number;
    estimatedReadyAt: Date;
    breakdown: {
        maxItemPrepTime: number;
        concurrencyLoadTime: number;
        backlogQueueDelay: number;
        bufferMinutes: number;
    };
}
/**
 * Calculates estimated preparation time using kitchen concurrency and queue depth.
 * Kitchen staff prepare multiple items simultaneously, so times are not simply summed.
 */
export declare function calculateEstimatedPrepTime(input: PrepTimeCalculationInput): PrepTimeCalculationResult;
/**
 * Formats a remaining minutes countdown into human readable text
 */
export declare function formatRemainingTime(targetDate?: string | Date): string;
//# sourceMappingURL=prepTimeCalculator.d.ts.map