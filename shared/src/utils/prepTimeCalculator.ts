// ==============================================================================
// ESTIMATED PREPARATION TIME SYSTEM
// Realistic kitchen concurrency and queue workload algorithm
// ==============================================================================

export interface PrepTimeCalculationInput {
  itemPrepTimes: number[]; // e.g. [20, 15, 6] in minutes
  activeOrdersCount: number; // number of pending/preparing orders currently in kitchen
  kitchenConcurrencySlots?: number; // how many items can be prepared simultaneously (default 4)
  defaultBufferMinutes?: number; // staging, plating, and delivery buffer (default 5)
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
export function calculateEstimatedPrepTime(input: PrepTimeCalculationInput): PrepTimeCalculationResult {
  const {
    itemPrepTimes,
    activeOrdersCount,
    kitchenConcurrencySlots = 4,
    defaultBufferMinutes = 5
  } = input;

  if (!itemPrepTimes || itemPrepTimes.length === 0) {
    const defaultMins = 15;
    const readyAt = new Date(Date.now() + defaultMins * 60 * 1000);
    return {
      estimatedMinutes: defaultMins,
      minEstimatedMinutes: 10,
      maxEstimatedMinutes: 20,
      estimatedReadyAt: readyAt,
      breakdown: {
        maxItemPrepTime: 15,
        concurrencyLoadTime: 15,
        backlogQueueDelay: 0,
        bufferMinutes: defaultBufferMinutes
      }
    };
  }

  // 1. Longest single item cook time
  const maxItemPrepTime = Math.max(...itemPrepTimes);

  // 2. Total cook time across all items
  const totalItemTime = itemPrepTimes.reduce((acc, t) => acc + t, 0);

  // 3. Concurrency model:
  // With N slots, multiple items are cooked in parallel.
  // Effective cook time is bounded below by the longest dish,
  // and above by the parallel distributed load.
  const slots = Math.max(1, kitchenConcurrencySlots);
  const concurrencyLoadTime = Math.ceil(totalItemTime / slots);
  const basePrepTime = Math.max(maxItemPrepTime, concurrencyLoadTime);

  // 4. Backlog workload queue delay:
  // Each order ahead of this one adds ~2.5 - 3.5 minutes on average
  const backlogQueueDelay = Math.round(activeOrdersCount * 3);

  // 5. Total approximate minutes
  let calculatedMinutes = basePrepTime + backlogQueueDelay + defaultBufferMinutes;

  // Realistic bounds: at least 10 minutes, at most 90 minutes
  calculatedMinutes = Math.max(10, Math.min(90, calculatedMinutes));

  // Range for customer friendliness (+/- 3 to 5 minutes)
  const minEstimatedMinutes = Math.max(5, calculatedMinutes - 4);
  const maxEstimatedMinutes = calculatedMinutes + 5;

  const estimatedReadyAt = new Date(Date.now() + calculatedMinutes * 60 * 1000);

  return {
    estimatedMinutes: calculatedMinutes,
    minEstimatedMinutes,
    maxEstimatedMinutes,
    estimatedReadyAt,
    breakdown: {
      maxItemPrepTime,
      concurrencyLoadTime,
      backlogQueueDelay,
      bufferMinutes: defaultBufferMinutes
    }
  };
}

/**
 * Formats a remaining minutes countdown into human readable text
 */
export function formatRemainingTime(targetDate?: string | Date): string {
  if (!targetDate) return 'Estimating...';

  const target = typeof targetDate === 'string' ? new Date(targetDate) : targetDate;
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();

  if (diffMs <= 0) {
    return 'Any moment now';
  }

  const diffMins = Math.ceil(diffMs / (60 * 1000));
  if (diffMins === 1) return 'About 1 minute';
  return `Approx. ${diffMins} mins`;
}

