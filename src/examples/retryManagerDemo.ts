/**
 * Demo script to showcase RetryManager capabilities
 * Run: npx ts-node src/examples/retryManagerDemo.ts
 */

import {
  RetryManager,
  RetryStrategy,
  RetryConfigs,
  RetryableErrors
} from '../utils/retryManager';

async function main() {
  console.log('\n' + '='.repeat(70));
  console.log(' '.repeat(20) + '🔄 RETRY MANAGER DEMO');
  console.log('='.repeat(70) + '\n');

  // Demo 1: Basic retry with exponential backoff
  console.log('📍 Demo 1: Basic Retry with Exponential Backoff');
  console.log('─'.repeat(70));
  let attempts = 0;
  try {
    const result = await RetryManager.retry(
      async () => {
        attempts++;
        console.log(`  Attempt ${attempts}`);
        if (attempts < 3) {
          throw new Error('Simulated failure');
        }
        return 'Success!';
      },
      {
        maxAttempts: 5,
        delay: 500,
        strategy: RetryStrategy.EXPONENTIAL
      }
    );
    console.log(`  ✅ Result: ${result} (took ${attempts} attempts)\n`);
  } catch (error) {
    console.log(`  ❌ Failed: ${(error as Error).message}\n`);
  }

  // Demo 2: Retry until condition
  console.log('📍 Demo 2: Retry Until Condition is Met');
  console.log('─'.repeat(70));
  let counter = 0;
  const result = await RetryManager.retryUntil(
    async () => {
      counter++;
      console.log(`  Checking condition... counter = ${counter}`);
      return counter;
    },
    (value) => value >= 3,
    { maxAttempts: 5, delay: 300 }
  );
  console.log(`  ✅ Condition met: value = ${result}\n`);

  // Demo 3: Retry with custom error handling
  console.log('📍 Demo 3: Selective Error Retry');
  console.log('─'.repeat(70));
  let errorAttempt = 0;
  try {
    await RetryManager.retry(
      async () => {
        errorAttempt++;
        if (errorAttempt === 1) {
          throw new Error('Network timeout');
        }
        if (errorAttempt === 2) {
          throw new Error('Validation failed');
        }
        return 'Done';
      },
      {
        maxAttempts: 3,
        delay: 300,
        shouldRetry: (error) => {
          const shouldRetry = RetryableErrors.isNetworkError(error) ||
                             RetryableErrors.isTimeoutError(error);
          console.log(`  Error: "${error.message}" - Retry: ${shouldRetry}`);
          return shouldRetry;
        }
      }
    );
  } catch (error) {
    console.log(`  ❌ Stopped retrying: ${(error as Error).message}\n`);
  }

  // Demo 4: Batch operations
  console.log('📍 Demo 4: Batch Operations with Retry');
  console.log('─'.repeat(70));
  const items = ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'];
  const batchResults = await RetryManager.retryBatch(
    items,
    async (item) => {
      if (item === 'Item 3') {
        throw new Error(`${item} failed`);
      }
      return `${item} processed`;
    },
    { maxAttempts: 2, delay: 200 }
  );

  batchResults.forEach(result => {
    if (result.success) {
      console.log(`  ✅ ${result.item}: ${result.result}`);
    } else {
      console.log(`  ❌ ${result.item}: ${result.error?.message}`);
    }
  });
  console.log('');

  // Demo 5: Retry with detailed result
  console.log('📍 Demo 5: Retry with Detailed Result');
  console.log('─'.repeat(70));
  let detailAttempt = 0;
  const detailedResult = await RetryManager.retryWithResult(
    async () => {
      detailAttempt++;
      if (detailAttempt < 3) {
        throw new Error('Temporary failure');
      }
      return { data: 'Success data' };
    },
    { maxAttempts: 5, delay: 300 }
  );

  console.log(`  Success: ${detailedResult.success}`);
  console.log(`  Attempts: ${detailedResult.attempts}`);
  console.log(`  Total Duration: ${detailedResult.totalDuration}ms`);
  console.log(`  Attempt Durations: ${detailedResult.attemptDurations.join('ms, ')}ms`);
  if (detailedResult.result) {
    console.log(`  Result: ${JSON.stringify(detailedResult.result)}`);
  }
  console.log('');

  // Demo 6: Different retry strategies comparison
  console.log('📍 Demo 6: Retry Strategies Comparison');
  console.log('─'.repeat(70));
  
  const strategies = [
    { name: 'Fixed', strategy: RetryStrategy.FIXED },
    { name: 'Linear', strategy: RetryStrategy.LINEAR },
    { name: 'Exponential', strategy: RetryStrategy.EXPONENTIAL },
    { name: 'Fibonacci', strategy: RetryStrategy.FIBONACCI }
  ];

  for (const { name, strategy } of strategies) {
    console.log(`\n  ${name} Strategy:`);
    const startTime = Date.now();
    let strategyAttempt = 0;

    try {
      await RetryManager.retry(
        async () => {
          strategyAttempt++;
          console.log(`    Attempt ${strategyAttempt} at ${Date.now() - startTime}ms`);
          if (strategyAttempt < 4) {
            throw new Error('Fail');
          }
          return 'Success';
        },
        {
          maxAttempts: 4,
          delay: 500,
          strategy,
          jitter: false
        }
      );
    } catch (error) {
      // Expected to succeed
    }
  }
  console.log('');

  // Demo 7: Predefined configurations
  console.log('📍 Demo 7: Predefined Configurations');
  console.log('─'.repeat(70));
  
  const configs = [
    { name: 'Quick', config: RetryConfigs.quick },
    { name: 'Standard', config: RetryConfigs.standard },
    { name: 'Aggressive', config: RetryConfigs.aggressive },
    { name: 'Network', config: RetryConfigs.network }
  ];

  for (const { name, config } of configs) {
    console.log(`  ${name}: ${config.maxAttempts} attempts, ${config.delay}ms delay, ${config.strategy} strategy`);
  }
  console.log('');

  console.log('='.repeat(70));
  console.log(' '.repeat(25) + '✅ DEMO COMPLETED');
  console.log('='.repeat(70) + '\n');
}

main().catch(console.error);
