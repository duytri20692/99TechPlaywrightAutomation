/**
 * Retry Manager Helper - Demonstrates advanced usage of RetryManager
 * 
 * This helper provides examples and utilities for implementing retry logic
 * in tests and operations.
 */

import {
  RetryManager,
  RetryStrategy,
  RetryOptions,
  RetryConfigs,
  RetryableErrors
} from '../utils/retryManager';
import { Logger } from '../utils/logger';

/**
 * Retry Manager Helper
 */
export class RetryManagerHelper {
  /**
   * Retry API request with network error handling
   */
  static async retryApiRequest<T>(
    requestFn: () => Promise<T>,
    maxAttempts: number = 5
  ): Promise<T> {
    return RetryManager.retry(requestFn, {
      ...RetryConfigs.network,
      maxAttempts,
      shouldRetry: (error: Error) => {
        return RetryableErrors.isNetworkError(error) ||
               RetryableErrors.isServerError(error) ||
               RetryableErrors.isTimeoutError(error);
      },
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`API request failed on attempt ${attempt}: ${error.message}`);
      }
    });
  }

  /**
   * Retry element interaction in UI tests
   */
  static async retryElementInteraction<T>(
    interactionFn: () => Promise<T>,
    elementDescription: string
  ): Promise<T> {
    return RetryManager.retry(interactionFn, {
      maxAttempts: 3,
      delay: 500,
      strategy: RetryStrategy.LINEAR,
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`Element interaction failed for ${elementDescription} on attempt ${attempt}`);
      }
    });
  }

  /**
   * Retry page navigation with timeout
   */
  static async retryNavigation(
    navigationFn: () => Promise<void>,
    url: string,
    timeout: number = 30000
  ): Promise<void> {
    return RetryManager.retry(navigationFn, {
      maxAttempts: 3,
      delay: 2000,
      timeout,
      strategy: RetryStrategy.EXPONENTIAL,
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`Navigation to ${url} failed on attempt ${attempt}: ${error.message}`);
      }
    });
  }

  /**
   * Retry until element is visible
   */
  static async retryUntilVisible<T>(
    checkFn: () => Promise<T>,
    isVisibleFn: (result: T) => boolean,
    maxAttempts: number = 10
  ): Promise<T> {
    return RetryManager.retryUntil(checkFn, isVisibleFn, {
      maxAttempts,
      delay: 500,
      strategy: RetryStrategy.FIXED
    });
  }

  /**
   * Retry database operation
   */
  static async retryDatabaseOperation<T>(
    operationFn: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    return RetryManager.retry(operationFn, {
      maxAttempts: 3,
      delay: 1000,
      strategy: RetryStrategy.EXPONENTIAL,
      shouldRetry: (error: Error) => {
        // Retry on connection errors, timeouts, deadlocks
        return error.message.includes('connection') ||
               error.message.includes('timeout') ||
               error.message.includes('deadlock') ||
               error.message.includes('lock');
      },
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`Database operation '${operationName}' failed on attempt ${attempt}: ${error.message}`);
      }
    });
  }

  /**
   * Retry file operation
   */
  static async retryFileOperation<T>(
    operationFn: () => Promise<T>,
    filePath: string
  ): Promise<T> {
    return RetryManager.retry(operationFn, {
      maxAttempts: 3,
      delay: 500,
      strategy: RetryStrategy.LINEAR,
      shouldRetry: (error: Error) => {
        return error.message.includes('EBUSY') ||
               error.message.includes('EACCES') ||
               error.message.includes('EPERM');
      },
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`File operation on ${filePath} failed on attempt ${attempt}: ${error.message}`);
      }
    });
  }

  /**
   * Retry with health check
   */
  static async retryWithHealthCheck<T>(
    operationFn: () => Promise<T>,
    healthCheckFn: () => Promise<boolean>,
    maxAttempts: number = 5
  ): Promise<T> {
    return RetryManager.retry(operationFn, {
      maxAttempts,
      delay: 2000,
      strategy: RetryStrategy.EXPONENTIAL,
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`Operation failed on attempt ${attempt}, checking health...`);
        const isHealthy = await healthCheckFn();
        if (!isHealthy) {
          throw new Error('Health check failed, aborting retry');
        }
      }
    });
  }

  /**
   * Retry batch operations
   */
  static async retryBatchOperations<T>(
    items: T[],
    operationFn: (item: T) => Promise<any>,
    options?: Partial<RetryOptions>
  ): Promise<{ successful: T[]; failed: Array<{ item: T; error: Error }> }> {
    const results = await RetryManager.retryBatch(items, operationFn, options);
    
    const successful = results.filter(r => r.success).map(r => r.item);
    const failed = results
      .filter(r => !r.success)
      .map(r => ({ item: r.item, error: r.error! }));

    Logger.info(`Batch operation completed: ${successful.length} succeeded, ${failed.length} failed`);

    return { successful, failed };
  }

  /**
   * Retry with exponential backoff and jitter
   */
  static async retryWithBackoff<T>(
    operationFn: () => Promise<T>,
    maxAttempts: number = 5,
    initialDelay: number = 1000
  ): Promise<T> {
    return RetryManager.retryWithExponentialBackoff(
      operationFn,
      maxAttempts,
      initialDelay,
      30000
    );
  }

  /**
   * Retry critical operation with detailed logging
   */
  static async retryCriticalOperation<T>(
    operationFn: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    const startTime = Date.now();

    try {
      const result = await RetryManager.retry(operationFn, {
        ...RetryConfigs.aggressive,
        onRetry: async (attempt: number, error: Error) => {
          const elapsed = Date.now() - startTime;
          Logger.warn(`Critical operation '${operationName}' failed`, {
            attempt,
            error: error.message,
            elapsedMs: elapsed
          });
        }
      });

      const totalDuration = Date.now() - startTime;
      Logger.info(`Critical operation '${operationName}' succeeded`, {
        durationMs: totalDuration
      });

      return result;
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      Logger.error(`Critical operation '${operationName}' failed after all retries`, error as Error, {
        durationMs: totalDuration
      });
      throw error;
    }
  }

  /**
   * Retry with custom timeout per attempt
   */
  static async retryWithTimeout<T>(
    operationFn: () => Promise<T>,
    timeoutMs: number,
    maxAttempts: number = 3
  ): Promise<T> {
    return RetryManager.retryWithTimeout(operationFn, timeoutMs, maxAttempts);
  }

  /**
   * Smart retry - adjusts strategy based on error type
   */
  static async smartRetry<T>(
    operationFn: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    let strategy = RetryStrategy.EXPONENTIAL;
    let maxAttempts = 3;
    let delay = 1000;

    return RetryManager.retry(operationFn, {
      maxAttempts,
      delay,
      strategy,
      shouldRetry: (error: Error) => {
        if (RetryableErrors.isRateLimitError(error)) {
          // For rate limits, use longer delays
          delay = 5000;
          maxAttempts = 3;
          return true;
        }
        if (RetryableErrors.isNetworkError(error)) {
          // For network errors, use aggressive retry
          maxAttempts = 5;
          return true;
        }
        if (RetryableErrors.isTimeoutError(error)) {
          // For timeouts, use linear backoff
          strategy = RetryStrategy.LINEAR;
          return true;
        }
        // Don't retry other errors
        return false;
      },
      onRetry: async (attempt: number, error: Error) => {
        Logger.warn(`Smart retry for ${operationName} - attempt ${attempt}: ${error.message}`);
      }
    });
  }
}

/**
 * Retry Manager Examples
 */
export class RetryManagerExamples {
  /**
   * Example 1: Basic retry
   */
  static async example1_BasicRetry(): Promise<void> {
    console.log('\n=== Example 1: Basic Retry ===\n');

    let attempts = 0;
    const unstableOperation = async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('Operation failed');
      }
      return 'Success!';
    };

    try {
      const result = await RetryManager.retry(unstableOperation, {
        maxAttempts: 5,
        delay: 500
      });
      console.log(`✅ Result: ${result} (took ${attempts} attempts)`);
    } catch (error) {
      console.log(`❌ Failed: ${(error as Error).message}`);
    }
  }

  /**
   * Example 2: Retry with exponential backoff
   */
  static async example2_ExponentialBackoff(): Promise<void> {
    console.log('\n=== Example 2: Exponential Backoff ===\n');

    const operation = async () => {
      console.log(`  Executing at ${new Date().toISOString()}`);
      throw new Error('Temporary failure');
    };

    try {
      await RetryManager.retry(operation, {
        maxAttempts: 4,
        delay: 500,
        strategy: RetryStrategy.EXPONENTIAL,
        onRetry: (attempt) => {
          console.log(`  Retry attempt ${attempt}`);
        }
      });
    } catch (error) {
      console.log(`  Final failure after all retries`);
    }
  }

  /**
   * Example 3: Retry until condition
   */
  static async example3_RetryUntil(): Promise<void> {
    console.log('\n=== Example 3: Retry Until Condition ===\n');

    let value = 0;
    const incrementOperation = async () => {
      value++;
      console.log(`  Current value: ${value}`);
      return value;
    };

    const result = await RetryManager.retryUntil(
      incrementOperation,
      (val) => val >= 3,
      { maxAttempts: 5, delay: 200 }
    );

    console.log(`✅ Condition met: value = ${result}`);
  }

  /**
   * Example 4: Retry with timeout
   */
  static async example4_RetryWithTimeout(): Promise<void> {
    console.log('\n=== Example 4: Retry with Timeout ===\n');

    const slowOperation = async () => {
      await new Promise(resolve => setTimeout(resolve, 2000));
      return 'Done';
    };

    try {
      await RetryManager.retryWithTimeout(slowOperation, 1000, 3);
    } catch (error) {
      console.log(`❌ ${(error as Error).message}`);
    }
  }

  /**
   * Example 5: Retry with custom error handling
   */
  static async example5_CustomErrorHandling(): Promise<void> {
    console.log('\n=== Example 5: Custom Error Handling ===\n');

    let attempt = 0;
    const operation = async () => {
      attempt++;
      if (attempt === 1) throw new Error('Network error');
      if (attempt === 2) throw new Error('Validation error');
      return 'Success';
    };

    try {
      const result = await RetryManager.retry(operation, {
        maxAttempts: 3,
        delay: 300,
        shouldRetry: (error) => {
          console.log(`  Checking if should retry: ${error.message}`);
          return error.message.includes('Network');
        }
      });
      console.log(`✅ ${result}`);
    } catch (error) {
      console.log(`❌ Stopped: ${(error as Error).message}`);
    }
  }

  /**
   * Example 6: Batch retry
   */
  static async example6_BatchRetry(): Promise<void> {
    console.log('\n=== Example 6: Batch Retry ===\n');

    const items = [1, 2, 3, 4, 5];
    const processItem = async (item: number) => {
      if (item === 3) throw new Error(`Item ${item} failed`);
      return item * 2;
    };

    const results = await RetryManager.retryBatch(items, processItem, {
      maxAttempts: 2,
      delay: 100
    });

    results.forEach(result => {
      if (result.success) {
        console.log(`  ✅ Item ${result.item}: ${result.result}`);
      } else {
        console.log(`  ❌ Item ${result.item}: ${result.error?.message}`);
      }
    });
  }

  /**
   * Example 7: Helper methods
   */
  static async example7_HelperMethods(): Promise<void> {
    console.log('\n=== Example 7: Helper Methods ===\n');

    // Simulate API request
    const apiRequest = async () => {
      console.log('  Making API request...');
      return { data: 'Success' };
    };

    const result = await RetryManagerHelper.retryApiRequest(apiRequest, 3);
    console.log(`✅ API response: ${result.data}`);

    // Simulate database operation
    const dbOperation = async () => {
      console.log('  Executing database query...');
      return { rows: 10 };
    };

    const dbResult = await RetryManagerHelper.retryDatabaseOperation(
      dbOperation,
      'SELECT * FROM users'
    );
    console.log(`✅ Database result: ${dbResult.rows} rows`);
  }

  /**
   * Example 8: Different retry strategies
   */
  static async example8_RetryStrategies(): Promise<void> {
    console.log('\n=== Example 8: Retry Strategies ===\n');

    const strategies = [
      RetryStrategy.FIXED,
      RetryStrategy.LINEAR,
      RetryStrategy.EXPONENTIAL,
      RetryStrategy.FIBONACCI
    ];

    for (const strategy of strategies) {
      console.log(`\n  Testing ${strategy} strategy:`);
      let attempt = 0;

      try {
        await RetryManager.retry(
          async () => {
            attempt++;
            console.log(`    Attempt ${attempt}`);
            if (attempt < 4) throw new Error('Fail');
            return 'Success';
          },
          {
            maxAttempts: 4,
            delay: 200,
            strategy,
            jitter: false
          }
        );
      } catch (error) {
        // Expected to fail
      }
    }
  }

  /**
   * Run all examples
   */
  static async runAllExamples(): Promise<void> {
    console.log('\n' + '='.repeat(70));
    console.log(' '.repeat(20) + 'RETRY MANAGER EXAMPLES');
    console.log('='.repeat(70));

    await this.example1_BasicRetry();
    await this.example2_ExponentialBackoff();
    await this.example3_RetryUntil();
    await this.example4_RetryWithTimeout();
    await this.example5_CustomErrorHandling();
    await this.example6_BatchRetry();
    await this.example7_HelperMethods();
    await this.example8_RetryStrategies();

    console.log('\n' + '='.repeat(70));
    console.log(' '.repeat(20) + 'ALL EXAMPLES COMPLETED');
    console.log('='.repeat(70) + '\n');
  }
}

// Run examples if executed directly
if (require.main === module) {
  RetryManagerExamples.runAllExamples().catch(console.error);
}
