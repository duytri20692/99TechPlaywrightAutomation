import { Logger } from '../utils/logger';

/**
 * Load testing helper for simulating concurrent user load
 */
export class LoadHelper {
  /**
   * Execute a task concurrently with multiple users
   * @param users - Number of concurrent users to simulate
   * @param task - Async task to execute for each user
   * @param options - Optional configuration
   * @returns Summary of execution results
   */
  async execute(
    users: number,
    task: () => Promise<void>,
    options?: {
      rampUpTime?: number; // Time in ms to gradually ramp up users
      delayBetweenUsers?: number; // Delay in ms between starting each user
      logProgress?: boolean; // Log progress during execution
    }
  ): Promise<LoadTestResult> {
    const startTime = Date.now();
    const results: UserResult[] = [];
    
    if (options?.logProgress) {
      Logger.info(`Starting load test with ${users} concurrent users`);
    }

    try {
      if (options?.rampUpTime || options?.delayBetweenUsers) {
        // Execute with ramp-up (staggered start)
        await this.executeWithRampUp(users, task, options, results);
      } else {
        // Execute all at once (immediate concurrent load)
        await this.executeImmediate(users, task, results);
      }

      const endTime = Date.now();
      const duration = endTime - startTime;
      
      const result: LoadTestResult = {
        totalUsers: users,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        totalDuration: duration,
        averageDuration: results.reduce((sum, r) => sum + r.duration, 0) / results.length,
        minDuration: Math.min(...results.map(r => r.duration)),
        maxDuration: Math.max(...results.map(r => r.duration)),
        results
      };

      if (options?.logProgress) {
        this.logResults(result);
      }

      return result;
    } catch (error) {
      Logger.error(`Load test failed: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * Execute all tasks immediately (concurrent)
   */
  private async executeImmediate(
    users: number,
    task: () => Promise<void>,
    results: UserResult[]
  ): Promise<void> {
    const promises = Array.from({ length: users }, (_, index) => 
      this.executeUser(index + 1, task, results)
    );
    await Promise.all(promises);
  }

  /**
   * Execute tasks with ramp-up (staggered start)
   */
  private async executeWithRampUp(
    users: number,
    task: () => Promise<void>,
    options: { rampUpTime?: number; delayBetweenUsers?: number; logProgress?: boolean },
    results: UserResult[]
  ): Promise<void> {
    const delay = options.delayBetweenUsers || 
                  (options.rampUpTime ? options.rampUpTime / users : 0);
    
    const promises: Promise<void>[] = [];
    
    for (let i = 0; i < users; i++) {
      promises.push(this.executeUser(i + 1, task, results));
      
      if (i < users - 1 && delay > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    await Promise.all(promises);
  }

  /**
   * Execute task for a single user
   */
  private async executeUser(
    userId: number,
    task: () => Promise<void>,
    results: UserResult[]
  ): Promise<void> {
    const startTime = Date.now();
    
    try {
      await task();
      const duration = Date.now() - startTime;
      results.push({ userId, success: true, duration });
    } catch (error) {
      const duration = Date.now() - startTime;
      results.push({ 
        userId, 
        success: false, 
        duration,
        error: (error as Error).message 
      });
    }
  }

  /**
   * Log load test results
   */
  private logResults(result: LoadTestResult): void {
    Logger.info('='.repeat(60));
    Logger.info('LOAD TEST RESULTS');
    Logger.info('='.repeat(60));
    Logger.info(`Total Users: ${result.totalUsers}`);
    Logger.info(`Successful: ${result.successful} (${(result.successful / result.totalUsers * 100).toFixed(2)}%)`);
    Logger.info(`Failed: ${result.failed} (${(result.failed / result.totalUsers * 100).toFixed(2)}%)`);
    Logger.info(`Total Duration: ${result.totalDuration}ms`);
    Logger.info(`Average Duration: ${result.averageDuration.toFixed(2)}ms`);
    Logger.info(`Min Duration: ${result.minDuration}ms`);
    Logger.info(`Max Duration: ${result.maxDuration}ms`);
    Logger.info('='.repeat(60));
  }

  /**
   * Execute load test with custom request rate
   * @param requestsPerSecond - Target requests per second
   * @param duration - Test duration in seconds
   * @param task - Task to execute
   */
  async executeWithRate(
    requestsPerSecond: number,
    duration: number,
    task: () => Promise<void>
  ): Promise<LoadTestResult> {
    const totalRequests = requestsPerSecond * duration;
    const interval = 1000 / requestsPerSecond;

    Logger.info(`Load test: ${requestsPerSecond} req/s for ${duration}s (${totalRequests} total)`);

    return this.execute(totalRequests, task, {
      delayBetweenUsers: interval,
      logProgress: true
    });
  }
}

/**
 * Result for individual user execution
 */
export interface UserResult {
  userId: number;
  success: boolean;
  duration: number;
  error?: string;
}

/**
 * Load test execution results
 */
export interface LoadTestResult {
  totalUsers: number;
  successful: number;
  failed: number;
  totalDuration: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
  results: UserResult[];
}
