import { Logger } from './logger';

/**
 * Retry strategy types
 */
export enum RetryStrategy {
  FIXED = 'fixed',
  LINEAR = 'linear',
  EXPONENTIAL = 'exponential',
  FIBONACCI = 'fibonacci'
}

/**
 * Retry configuration options
 */
export interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  maxDelay?: number;
  strategy?: RetryStrategy;
  backoffMultiplier?: number;
  timeout?: number;
  onRetry?: (attempt: number, error: Error) => void | Promise<void>;
  shouldRetry?: (error: Error) => boolean;
  exponentialBase?: number;
  jitter?: boolean;
  abortSignal?: AbortSignal;
}

/**
 * Retry result
 */
export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: Error;
  attempts: number;
  totalDuration: number;
  attemptDurations: number[];
}

/**
 * Retry statistics
 */
export interface RetryStatistics {
  totalAttempts: number;
  successfulRetries: number;
  failedRetries: number;
  averageAttempts: number;
  averageDuration: number;
}

/**
 * Advanced Retry Manager with multiple strategies
 */
export class RetryManager {
  private static defaultOptions: RetryOptions = {
    maxAttempts: 3,
    delay: 1000,
    maxDelay: 30000,
    strategy: RetryStrategy.EXPONENTIAL,
    backoffMultiplier: 2,
    exponentialBase: 2,
    jitter: true
  };

  private static statistics: Map<string, RetryStatistics> = new Map();

  /**
   * Configure default retry options
   */
  static configure(options: Partial<RetryOptions>): void {
    this.defaultOptions = { ...this.defaultOptions, ...options };
    Logger.debug('RetryManager configured', this.defaultOptions);
  }

  /**
   * Get current configuration
   */
  static getConfig(): RetryOptions {
    return { ...this.defaultOptions };
  }

  /**
   * Retry a function with configurable options
   */
  static async retry<T>(
    fn: () => Promise<T>,
    options?: Partial<RetryOptions>
  ): Promise<T> {
    const config = { ...this.defaultOptions, ...options };
    const attemptDurations: number[] = [];
    const startTime = Date.now();

    for (let attempt = 1; attempt <= (config.maxAttempts || 3); attempt++) {
      const attemptStart = Date.now();

      try {
        // Check for abort signal
        if (config.abortSignal?.aborted) {
          throw new Error('Operation aborted');
        }

        // Execute with optional timeout
        const result = config.timeout
          ? await this.withTimeout(fn(), config.timeout)
          : await fn();

        const duration = Date.now() - attemptStart;
        attemptDurations.push(duration);

        if (attempt > 1) {
          Logger.info(`Retry successful on attempt ${attempt}`);
        }

        return result;
      } catch (error) {
        const duration = Date.now() - attemptStart;
        attemptDurations.push(duration);

        const err = error as Error;

        // Check if we should retry this error
        if (config.shouldRetry && !config.shouldRetry(err)) {
          Logger.warn(`Error not retryable: ${err.message}`);
          throw err;
        }

        const isLastAttempt = attempt === config.maxAttempts;

        if (isLastAttempt) {
          Logger.error(`All ${attempt} retry attempts failed`, err);
          throw err;
        }

        Logger.warn(`Attempt ${attempt} failed: ${err.message}, retrying...`);

        // Call onRetry callback if provided
        if (config.onRetry) {
          await config.onRetry(attempt, err);
        }

        // Calculate delay for next attempt
        const delay = this.calculateDelay(attempt, config);
        Logger.debug(`Waiting ${delay}ms before retry attempt ${attempt + 1}`);

        await this.sleep(delay);
      }
    }

    throw new Error('Retry failed: maximum attempts reached');
  }

  /**
   * Retry with result information
   */
  static async retryWithResult<T>(
    fn: () => Promise<T>,
    options?: Partial<RetryOptions>
  ): Promise<RetryResult<T>> {
    const config = { ...this.defaultOptions, ...options };
    const attemptDurations: number[] = [];
    const startTime = Date.now();
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= (config.maxAttempts || 3); attempt++) {
      const attemptStart = Date.now();

      try {
        if (config.abortSignal?.aborted) {
          throw new Error('Operation aborted');
        }

        const result = config.timeout
          ? await this.withTimeout(fn(), config.timeout)
          : await fn();

        const duration = Date.now() - attemptStart;
        attemptDurations.push(duration);

        return {
          success: true,
          result,
          attempts: attempt,
          totalDuration: Date.now() - startTime,
          attemptDurations
        };
      } catch (error) {
        const duration = Date.now() - attemptStart;
        attemptDurations.push(duration);
        lastError = error as Error;

        if (config.shouldRetry && !config.shouldRetry(lastError)) {
          break;
        }

        const isLastAttempt = attempt === config.maxAttempts;
        if (isLastAttempt) break;

        if (config.onRetry) {
          await config.onRetry(attempt, lastError);
        }

        const delay = this.calculateDelay(attempt, config);
        await this.sleep(delay);
      }
    }

    return {
      success: false,
      error: lastError,
      attempts: config.maxAttempts || 3,
      totalDuration: Date.now() - startTime,
      attemptDurations
    };
  }

  /**
   * Retry with exponential backoff
   */
  static async retryWithExponentialBackoff<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    initialDelay: number = 1000,
    maxDelay: number = 30000
  ): Promise<T> {
    return this.retry(fn, {
      maxAttempts,
      delay: initialDelay,
      maxDelay,
      strategy: RetryStrategy.EXPONENTIAL
    });
  }

  /**
   * Retry with linear backoff
   */
  static async retryWithLinearBackoff<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    delay: number = 1000
  ): Promise<T> {
    return this.retry(fn, {
      maxAttempts,
      delay,
      strategy: RetryStrategy.LINEAR
    });
  }

  /**
   * Retry with fixed delay
   */
  static async retryWithFixedDelay<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    delay: number = 1000
  ): Promise<T> {
    return this.retry(fn, {
      maxAttempts,
      delay,
      strategy: RetryStrategy.FIXED
    });
  }

  /**
   * Retry until condition is met
   */
  static async retryUntil<T>(
    fn: () => Promise<T>,
    condition: (result: T) => boolean,
    options?: Partial<RetryOptions>
  ): Promise<T> {
    const config = { ...this.defaultOptions, ...options };

    for (let attempt = 1; attempt <= (config.maxAttempts || 10); attempt++) {
      try {
        const result = await fn();

        if (condition(result)) {
          if (attempt > 1) {
            Logger.info(`Condition met on attempt ${attempt}`);
          }
          return result;
        }

        const isLastAttempt = attempt === config.maxAttempts;
        if (isLastAttempt) {
          throw new Error('Condition not met within maximum attempts');
        }

        Logger.debug(`Condition not met on attempt ${attempt}, retrying...`);

        const delay = this.calculateDelay(attempt, config);
        await this.sleep(delay);
      } catch (error) {
        const isLastAttempt = attempt === config.maxAttempts;
        if (isLastAttempt) throw error;

        const delay = this.calculateDelay(attempt, config);
        await this.sleep(delay);
      }
    }

    throw new Error('Retry until failed: maximum attempts reached');
  }

  /**
   * Retry with timeout
   */
  static async retryWithTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number,
    maxAttempts: number = 3
  ): Promise<T> {
    return this.retry(fn, {
      maxAttempts,
      timeout: timeoutMs
    });
  }

  /**
   * Retry multiple functions in parallel
   */
  static async retryAll<T>(
    functions: Array<() => Promise<T>>,
    options?: Partial<RetryOptions>
  ): Promise<T[]> {
    const retryPromises = functions.map(fn => this.retry(fn, options));
    return Promise.all(retryPromises);
  }

  /**
   * Retry multiple functions, return first success
   */
  static async retryRace<T>(
    functions: Array<() => Promise<T>>,
    options?: Partial<RetryOptions>
  ): Promise<T> {
    const retryPromises = functions.map(fn => this.retry(fn, options));
    return Promise.race(retryPromises);
  }

  /**
   * Retry with custom error handler
   */
  static async retryWithErrorHandler<T>(
    fn: () => Promise<T>,
    errorHandler: (error: Error, attempt: number) => boolean | Promise<boolean>,
    maxAttempts: number = 3
  ): Promise<T> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        const err = error as Error;
        const shouldContinue = await errorHandler(err, attempt);

        if (!shouldContinue || attempt === maxAttempts) {
          throw err;
        }

        const delay = this.calculateDelay(attempt, this.defaultOptions);
        await this.sleep(delay);
      }
    }

    throw new Error('Retry with error handler failed');
  }

  /**
   * Retry specific error types
   */
  static async retryOnError<T>(
    fn: () => Promise<T>,
    errorTypes: Array<new (...args: any[]) => Error>,
    maxAttempts: number = 3
  ): Promise<T> {
    return this.retry(fn, {
      maxAttempts,
      shouldRetry: (error: Error) => {
        return errorTypes.some(ErrorType => error instanceof ErrorType);
      }
    });
  }

  /**
   * Retry with circuit breaker pattern
   */
  static async retryWithCircuitBreaker<T>(
    fn: () => Promise<T>,
    options?: Partial<RetryOptions> & {
      failureThreshold?: number;
      resetTimeout?: number;
    }
  ): Promise<T> {
    const failureThreshold = options?.failureThreshold || 5;
    const resetTimeout = options?.resetTimeout || 60000;

    // Simple circuit breaker implementation
    // In production, use a proper circuit breaker library
    const key = fn.toString();
    const stats = this.getOrCreateStatistics(key);

    if (stats.failedRetries >= failureThreshold) {
      throw new Error('Circuit breaker open: too many failures');
    }

    try {
      const result = await this.retry(fn, options);
      stats.successfulRetries++;
      return result;
    } catch (error) {
      stats.failedRetries++;
      throw error;
    }
  }

  /**
   * Batch retry operations
   */
  static async retryBatch<T>(
    items: T[],
    fn: (item: T) => Promise<any>,
    options?: Partial<RetryOptions>
  ): Promise<Array<{ item: T; success: boolean; result?: any; error?: Error }>> {
    const results = [];

    for (const item of items) {
      try {
        const result = await this.retry(() => fn(item), options);
        results.push({ item, success: true, result });
      } catch (error) {
        results.push({ item, success: false, error: error as Error });
      }
    }

    return results;
  }

  /**
   * Get retry statistics
   */
  static getStatistics(key: string): RetryStatistics | undefined {
    return this.statistics.get(key);
  }

  /**
   * Clear retry statistics
   */
  static clearStatistics(): void {
    this.statistics.clear();
  }

  /**
   * Reset configuration to defaults
   */
  static resetConfig(): void {
    this.defaultOptions = {
      maxAttempts: 3,
      delay: 1000,
      maxDelay: 30000,
      strategy: RetryStrategy.EXPONENTIAL,
      backoffMultiplier: 2,
      exponentialBase: 2,
      jitter: true
    };
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Calculate delay based on retry strategy
   */
  private static calculateDelay(attempt: number, config: RetryOptions): number {
    const baseDelay = config.delay || 1000;
    const maxDelay = config.maxDelay || 30000;
    let delay: number;

    switch (config.strategy) {
      case RetryStrategy.FIXED:
        delay = baseDelay;
        break;

      case RetryStrategy.LINEAR:
        delay = baseDelay * attempt;
        break;

      case RetryStrategy.EXPONENTIAL:
        const base = config.exponentialBase || 2;
        delay = baseDelay * Math.pow(base, attempt - 1);
        break;

      case RetryStrategy.FIBONACCI:
        delay = baseDelay * this.fibonacci(attempt);
        break;

      default:
        delay = baseDelay;
    }

    // Apply max delay cap
    delay = Math.min(delay, maxDelay);

    // Apply jitter if enabled
    if (config.jitter) {
      delay = this.addJitter(delay);
    }

    return delay;
  }

  /**
   * Add jitter to delay (randomize ±25%)
   */
  private static addJitter(delay: number): number {
    const jitterRange = delay * 0.25;
    const jitter = Math.random() * jitterRange * 2 - jitterRange;
    return Math.max(0, delay + jitter);
  }

  /**
   * Calculate fibonacci number
   */
  private static fibonacci(n: number): number {
    if (n <= 1) return 1;
    if (n === 2) return 2;

    let prev = 1;
    let curr = 2;

    for (let i = 3; i <= n; i++) {
      const next = prev + curr;
      prev = curr;
      curr = next;
    }

    return curr;
  }

  /**
   * Sleep for specified milliseconds
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Execute function with timeout
   */
  private static async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs)
      )
    ]);
  }

  /**
   * Get or create statistics for a key
   */
  private static getOrCreateStatistics(key: string): RetryStatistics {
    if (!this.statistics.has(key)) {
      this.statistics.set(key, {
        totalAttempts: 0,
        successfulRetries: 0,
        failedRetries: 0,
        averageAttempts: 0,
        averageDuration: 0
      });
    }
    return this.statistics.get(key)!;
  }
}

/**
 * Backward compatible retry function
 */
export async function retry(
  fn: () => Promise<void>,
  retries = 3
): Promise<void> {
  return RetryManager.retryWithFixedDelay(fn, retries, 0);
}

/**
 * Common retry configurations
 */
export const RetryConfigs = {
  /**
   * Quick retry for fast operations (3 attempts, 500ms fixed delay)
   */
  quick: {
    maxAttempts: 3,
    delay: 500,
    strategy: RetryStrategy.FIXED
  },

  /**
   * Standard retry for normal operations (3 attempts, exponential backoff)
   */
  standard: {
    maxAttempts: 3,
    delay: 1000,
    strategy: RetryStrategy.EXPONENTIAL
  },

  /**
   * Aggressive retry for critical operations (5 attempts, exponential backoff)
   */
  aggressive: {
    maxAttempts: 5,
    delay: 1000,
    maxDelay: 30000,
    strategy: RetryStrategy.EXPONENTIAL
  },

  /**
   * Patient retry for slow operations (10 attempts, linear backoff)
   */
  patient: {
    maxAttempts: 10,
    delay: 2000,
    strategy: RetryStrategy.LINEAR
  },

  /**
   * Network retry for API calls (5 attempts, exponential with jitter)
   */
  network: {
    maxAttempts: 5,
    delay: 1000,
    maxDelay: 10000,
    strategy: RetryStrategy.EXPONENTIAL,
    jitter: true
  }
};

/**
 * Common error types that should be retried
 */
export const RetryableErrors = {
  isNetworkError: (error: Error): boolean => {
    return error.message.includes('ECONNREFUSED') ||
           error.message.includes('ETIMEDOUT') ||
           error.message.includes('ENOTFOUND') ||
           error.message.includes('Network') ||
           error.message.includes('timeout');
  },

  isTimeoutError: (error: Error): boolean => {
    return error.message.includes('timeout') ||
           error.message.includes('timed out');
  },

  isRateLimitError: (error: Error): boolean => {
    return error.message.includes('rate limit') ||
           error.message.includes('429') ||
           error.message.includes('Too Many Requests');
  },

  isServerError: (error: Error): boolean => {
    return error.message.includes('500') ||
           error.message.includes('502') ||
           error.message.includes('503') ||
           error.message.includes('504');
  }
};

// Export singleton instance
export const retryManager = RetryManager;
