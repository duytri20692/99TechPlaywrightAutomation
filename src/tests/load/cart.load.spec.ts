import { test, expect } from '@playwright/test';
import { LoadHelper, LoadTestResult } from '../../helpers/loadHelper';
import { readJson } from '../../utils/jsonReader';
import { Logger } from '../../utils/logger';
import { TestTags, combineTags } from '../../resources/testTags';
import { LOAD_TEST } from '../../resources/constants';
import path from 'path';

interface Product {
  id: number;
  name: string;
  price?: number;
}

interface ProductsData {
  products: Product[];
}

const productsData = readJson<ProductsData>(path.join(__dirname, '../../data/products.json'));

test.describe(combineTags(TestTags.LOAD, TestTags.CART) + ' Cart Load Tests', () => {
  
  test('Simulate concurrent add-to-cart requests', async () => {
    const load = new LoadHelper();
    const users = 10;
    
    Logger.info(`Starting load test with ${users} concurrent users`);

    const result = await load.execute(users, async () => {
      // Simulate add-to-cart operation
      Logger.info(`Adding product to cart`);
      
      // Simulate processing time (50-150ms)
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
    });

    // Verify load test results
    expect(result.totalUsers).toBe(users);
    expect(result.successful).toBe(users);
    expect(result.failed).toBe(0);
    expect(result.totalDuration).toBeGreaterThan(0);
    
    Logger.info(`Load test completed - Duration: ${result.totalDuration}ms, Success rate: ${(result.successful / result.totalUsers * 100).toFixed(2)}%`);
  });

  test('Load test with ramp-up period', async () => {
    const load = new LoadHelper();
    const users = 20;
    const rampUpTimeMs = 5000; // 5 seconds
    
    Logger.info(`Starting ramp-up load test: ${users} users over ${rampUpTimeMs}ms`);

    const result = await load.execute(users, async () => {
      Logger.info(`Ramped-up request`);
      await new Promise(resolve => setTimeout(resolve, 100));
    }, { rampUpTime: rampUpTimeMs, logProgress: true });

    // Verify results
    expect(result.totalUsers).toBe(users);
    const successRate = (result.successful / result.totalUsers * 100);
    expect(successRate).toBeGreaterThanOrEqual(95); // Allow 5% failure
    
    Logger.info(`Ramp-up test completed - Success rate: ${successRate.toFixed(2)}%`);
  });

  test('Load test with rate limiting', async () => {
    const load = new LoadHelper();
    const requestsPerSecond = 5;
    const durationSeconds = 3;
    
    Logger.info(`Starting rate-limited load test: ${requestsPerSecond} req/sec for ${durationSeconds}s`);

    const result = await load.executeWithRate(requestsPerSecond, durationSeconds, async () => {
      Logger.info(`Rate-limited request`);
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    // Verify results
    expect(result.totalUsers).toBe(requestsPerSecond * durationSeconds);
    expect(result.successful).toBeGreaterThan(0);
    
    Logger.info(`Rate-limited test completed - Duration: ${result.totalDuration}ms`);
  });

  test('Stress test with high concurrent users', async () => {
    const load = new LoadHelper();
    const users = 50;
    let executionCount = 0;
    
    Logger.info(`Starting stress test with ${users} concurrent users`);

    const result = await load.execute(users, async () => {
      // Simulate add-to-cart with product selection
      const product = productsData.products[executionCount % productsData.products.length];
      executionCount++;
      Logger.info(`Adding product ${product.id} to cart`);
      
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 50));
    });

    // Verify results with reasonable failure tolerance
    expect(result.totalUsers).toBe(users);
    const successRate = (result.successful / result.totalUsers * 100);
    expect(successRate).toBeGreaterThanOrEqual(90); // Allow 10% failure under stress
    expect(result.averageDuration).toBeLessThan(500); // Average should be under 500ms
    
    Logger.info(`Stress test completed - ${result.successful}/${result.totalUsers} successful`);
  });

  test('Sustained load test over time', async () => {
    const load = new LoadHelper();
    const users = 30;
    
    Logger.info(`Starting sustained load test: ${users} users`);

    const startTime = Date.now();
    const results: LoadTestResult[] = [];
    
    // Run multiple iterations
    const iterations = 3;
    for (let i = 0; i < iterations; i++) {
      const result = await load.execute(users, async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      });
      results.push(result);
      
      const successRate = (result.successful / result.totalUsers * 100);
      Logger.info(`Iteration ${i + 1}/${iterations} completed - Success rate: ${successRate.toFixed(2)}%`);
    }

    const totalDuration = Date.now() - startTime;
    const totalRequests = results.reduce((sum, r) => sum + r.totalUsers, 0);
    const successfulRequests = results.reduce((sum, r) => sum + r.successful, 0);
    
    // Verify sustained load handling
    expect(totalRequests).toBe(users * iterations);
    expect(successfulRequests).toBeGreaterThan(0);
    
    Logger.info(`Sustained load test completed - Total: ${successfulRequests}/${totalRequests} over ${totalDuration}ms`);
  });

  test('Load test with error simulation', async () => {
    const load = new LoadHelper();
    const users = 20;
    const errorRate = 0.2; // 20% error rate
    
    Logger.info(`Starting load test with ${errorRate * 100}% simulated errors`);

    const result = await load.execute(users, async () => {
      // Simulate random failures
      const shouldFail = Math.random() < errorRate;
      
      if (shouldFail) {
        throw new Error(`Simulated error`);
      }
      
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Verify error handling
    expect(result.totalUsers).toBe(users);
    expect(result.failed).toBeGreaterThan(0);
    const successRate = (result.successful / result.totalUsers * 100);
    expect(successRate).toBeLessThan(100);
    expect(successRate).toBeGreaterThan(50); // Should still have majority success
    
    Logger.info(`Error simulation completed - Failure rate: ${(100 - successRate).toFixed(2)}%`);
  });

  test('Peak load burst test', async () => {
    const load = new LoadHelper();
    const burstUsers = 100;
    
    Logger.info(`Starting burst test with ${burstUsers} users`);

    const result = await load.execute(burstUsers, async () => {
      // Quick operations
      await new Promise(resolve => setTimeout(resolve, 20));
    });

    // Verify system handles burst
    expect(result.totalUsers).toBe(burstUsers);
    const successRate = (result.successful / result.totalUsers * 100);
    expect(successRate).toBeGreaterThanOrEqual(80); // Allow 20% failure under burst
    
    Logger.info(`Burst test completed - ${result.successful}/${result.totalUsers} handled`);
  });

  test('Load test with different product selections', async () => {
    const load = new LoadHelper();
    const users = 25;
    const productCounts: { [key: number]: number } = {};
    let executionIndex = 0;
    
    Logger.info(`Starting load test with varied product selection`);

    const result = await load.execute(users, async () => {
      // Select products in round-robin fashion
      const product = productsData.products[executionIndex % productsData.products.length];
      productCounts[product.id] = (productCounts[product.id] || 0) + 1;
      executionIndex++;
      
      await new Promise(resolve => setTimeout(resolve, 75));
    });

    // Verify distribution
    expect(result.totalUsers).toBe(users);
    expect(Object.keys(productCounts).length).toBeGreaterThan(0);
    
    Logger.info(`Product distribution test completed - ${Object.keys(productCounts).length} unique products`);
  });

  test('Verify load test result structure', async () => {
    const load = new LoadHelper();
    const users = 5;

    const result = await load.execute(users, async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    // Verify result structure
    expect(result).toHaveProperty('totalUsers');
    expect(result).toHaveProperty('successful');
    expect(result).toHaveProperty('failed');
    expect(result).toHaveProperty('totalDuration');
    expect(result).toHaveProperty('averageDuration');
    expect(result).toHaveProperty('minDuration');
    expect(result).toHaveProperty('maxDuration');
    expect(result).toHaveProperty('results');

    // Verify calculated values
    expect(result.totalUsers).toBe(result.successful + result.failed);
    const successRate = (result.successful / result.totalUsers) * 100;
    expect(successRate).toBeGreaterThanOrEqual(0);
    expect(successRate).toBeLessThanOrEqual(100);
    
    Logger.info('Load test result structure validated');
  });
});

test.describe(combineTags(TestTags.LOAD, TestTags.REGRESSION) + ' Cart Load Tests - Performance Benchmarks', () => {
  
  test('Baseline performance test', async () => {
    const load = new LoadHelper();
    const users = LOAD_TEST.DEFAULT_USERS;
    
    Logger.info(`Running baseline performance test with ${users} users`);

    const result = await load.execute(users, async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Establish baseline metrics
    const successRate = (result.successful / result.totalUsers * 100);
    expect(successRate).toBeGreaterThanOrEqual(95);
    expect(result.averageDuration).toBeLessThan(200);
    
    Logger.info(`Baseline established - Avg response: ${result.averageDuration.toFixed(2)}ms, Success: ${successRate.toFixed(2)}%`);
  });

  test('Compare ramp-up vs instant load', async () => {
    const load = new LoadHelper();
    const users = 30;
    
    // Instant load
    Logger.info('Testing instant load...');
    const instantResult = await load.execute(users, async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    // Ramp-up load
    Logger.info('Testing ramp-up load...');
    const rampUpResult = await load.execute(users, async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    }, { rampUpTime: 5000, logProgress: true });
    
    // Compare results
    const instantSuccessRate = (instantResult.successful / instantResult.totalUsers * 100);
    const rampUpSuccessRate = (rampUpResult.successful / rampUpResult.totalUsers * 100);
    
    Logger.info(`Instant load - Success: ${instantSuccessRate.toFixed(2)}%, Avg: ${instantResult.averageDuration.toFixed(2)}ms`);
    Logger.info(`Ramp-up load - Success: ${rampUpSuccessRate.toFixed(2)}%, Avg: ${rampUpResult.averageDuration.toFixed(2)}ms`);
    
    // Ramp-up should generally have better or similar success rate
    expect(rampUpSuccessRate).toBeGreaterThanOrEqual(instantSuccessRate - 10);
  });
});