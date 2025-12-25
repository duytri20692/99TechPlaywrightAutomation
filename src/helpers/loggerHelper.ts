/**
 * Logger Helper - Demonstrates advanced usage of the Logger utility
 * 
 * This helper provides examples and best practices for using the Logger
 * throughout the test framework.
 */

import { Logger, LogLevel, CategoryLogger } from '../utils/logger';
import * as path from 'path';

/**
 * Test Logger Helper
 */
export class LoggerHelper {
  private static testLogger: CategoryLogger;
  private static apiLogger: CategoryLogger;
  private static uiLogger: CategoryLogger;

  /**
   * Initialize loggers for different categories
   */
  static initialize(): void {
    // Configure main logger
    Logger.initialize({
      level: LogLevel.DEBUG,
      enableConsole: true,
      enableFile: true,
      logFilePath: path.join(process.cwd(), 'reports', 'logs', 'test-execution.log'),
      enableColors: true,
      enableTimestamp: true,
      enableStackTrace: true,
      maxLogFileSize: 10 * 1024 * 1024, // 10MB
      maxLogFiles: 5
    });

    // Create category-specific loggers
    this.testLogger = Logger.createLogger('TEST');
    this.apiLogger = Logger.createLogger('API');
    this.uiLogger = Logger.createLogger('UI');

    Logger.info('Logger system initialized');
  }

  /**
   * Get test logger
   */
  static getTestLogger(): CategoryLogger {
    if (!this.testLogger) {
      this.testLogger = Logger.createLogger('TEST');
    }
    return this.testLogger;
  }

  /**
   * Get API logger
   */
  static getApiLogger(): CategoryLogger {
    if (!this.apiLogger) {
      this.apiLogger = Logger.createLogger('API');
    }
    return this.apiLogger;
  }

  /**
   * Get UI logger
   */
  static getUiLogger(): CategoryLogger {
    if (!this.uiLogger) {
      this.uiLogger = Logger.createLogger('UI');
    }
    return this.uiLogger;
  }

  /**
   * Log test start
   */
  static logTestStart(testName: string, metadata?: any): void {
    this.testLogger.info(`Starting test: ${testName}`, metadata);
  }

  /**
   * Log test end
   */
  static logTestEnd(testName: string, result: 'PASSED' | 'FAILED' | 'SKIPPED', duration?: number): void {
    const metadata = duration ? { durationMs: duration } : undefined;
    
    if (result === 'PASSED') {
      this.testLogger.info(`Test PASSED: ${testName}`, metadata);
    } else if (result === 'FAILED') {
      this.testLogger.error(`Test FAILED: ${testName}`, undefined, metadata);
    } else {
      this.testLogger.warn(`Test SKIPPED: ${testName}`, metadata);
    }
  }

  /**
   * Log API request
   */
  static logApiRequest(method: string, url: string, data?: any): void {
    this.apiLogger.info(`${method} ${url}`, { requestData: data });
  }

  /**
   * Log API response
   */
  static logApiResponse(url: string, status: number, data?: any): void {
    const metadata = { status, responseData: data };
    
    if (status >= 200 && status < 300) {
      this.apiLogger.info(`Response from ${url}`, metadata);
    } else if (status >= 400) {
      this.apiLogger.error(`Error response from ${url}`, undefined, metadata);
    } else {
      this.apiLogger.warn(`Unexpected response from ${url}`, metadata);
    }
  }

  /**
   * Log page navigation
   */
  static logPageNavigation(url: string): void {
    this.uiLogger.info(`Navigating to: ${url}`);
  }

  /**
   * Log element interaction
   */
  static logElementInteraction(action: string, selector: string): void {
    this.uiLogger.debug(`${action} element: ${selector}`);
  }

  /**
   * Log assertion
   */
  static logAssertion(description: string, passed: boolean, expected?: any, actual?: any): void {
    const metadata = { expected, actual };
    
    if (passed) {
      this.testLogger.debug(`Assertion PASSED: ${description}`, metadata);
    } else {
      this.testLogger.error(`Assertion FAILED: ${description}`, undefined, metadata);
    }
  }

  /**
   * Log performance metric
   */
  static logPerformanceMetric(metric: string, value: number, unit: string = 'ms'): void {
    Logger.info(`Performance: ${metric} = ${value}${unit}`, { metric, value, unit });
  }

  /**
   * Log screenshot capture
   */
  static logScreenshot(screenshotPath: string, reason?: string): void {
    this.uiLogger.info(`Screenshot captured: ${screenshotPath}`, { reason });
  }

  /**
   * Log test data
   */
  static logTestData(dataName: string, data: any): void {
    Logger.debug(`Test data loaded: ${dataName}`, { data });
  }

  /**
   * Log configuration
   */
  static logConfiguration(config: any): void {
    Logger.info('Test configuration loaded');
    Logger.table(config);
  }

  /**
   * Log error with stack trace
   */
  static logError(context: string, error: Error): void {
    Logger.error(`Error in ${context}`, error);
  }

  /**
   * Log warning
   */
  static logWarning(message: string, metadata?: any): void {
    Logger.warn(message, metadata);
  }

  /**
   * Log debug info
   */
  static logDebug(message: string, metadata?: any): void {
    Logger.debug(message, metadata);
  }

  /**
   * Start performance timer
   */
  static startTimer(label: string): void {
    Logger.time(label);
  }

  /**
   * End performance timer
   */
  static endTimer(label: string): void {
    Logger.timeEnd(label);
  }

  /**
   * Log group start
   */
  static startGroup(label: string): void {
    Logger.group(label);
  }

  /**
   * Log group end
   */
  static endGroup(): void {
    Logger.groupEnd();
  }

  /**
   * Get log statistics
   */
  static getStatistics(): { bufferSize: number; fileSize: number } {
    return Logger.getStatistics();
  }

  /**
   * Cleanup logger (call on test completion)
   */
  static cleanup(): void {
    Logger.cleanup();
  }

  /**
   * Clear log file
   */
  static clearLogFile(): void {
    Logger.clearLogFile();
  }

  /**
   * Get last N lines from log file
   */
  static getRecentLogs(lines: number = 50): string | null {
    return Logger.getLogFileContents(lines);
  }
}

/**
 * Example usage in tests
 */
export class LoggerExamples {
  /**
   * Example 1: Basic logging in test
   */
  static example1_BasicLogging(): void {
    console.log('\n=== Example 1: Basic Logging ===');
    
    Logger.debug('This is a debug message');
    Logger.info('This is an info message');
    Logger.warn('This is a warning message');
    Logger.error('This is an error message');
  }

  /**
   * Example 2: Logging with metadata
   */
  static example2_LoggingWithMetadata(): void {
    console.log('\n=== Example 2: Logging with Metadata ===');
    
    Logger.info('User logged in', {
      userId: '12345',
      username: 'testuser',
      timestamp: new Date().toISOString()
    });

    Logger.error('API request failed', new Error('Connection timeout'), {
      url: 'https://api.example.com/users',
      method: 'GET',
      timeout: 5000
    });
  }

  /**
   * Example 3: Category loggers
   */
  static example3_CategoryLoggers(): void {
    console.log('\n=== Example 3: Category Loggers ===');
    
    const apiLogger = Logger.createLogger('API');
    const dbLogger = Logger.createLogger('DATABASE');
    
    apiLogger.info('Making API request to /users');
    dbLogger.info('Querying users table');
    apiLogger.info('API response received');
    dbLogger.info('Query completed successfully');
  }

  /**
   * Example 4: Performance logging
   */
  static example4_PerformanceLogging(): void {
    console.log('\n=== Example 4: Performance Logging ===');
    
    Logger.time('Data Processing');
    
    // Simulate work
    let sum = 0;
    for (let i = 0; i < 1000000; i++) {
      sum += i;
    }
    
    Logger.timeEnd('Data Processing');
    Logger.info(`Processed result: ${sum}`);
  }

  /**
   * Example 5: Grouped logging
   */
  static example5_GroupedLogging(): void {
    console.log('\n=== Example 5: Grouped Logging ===');
    
    Logger.group('Test Suite: User Management');
    Logger.info('Test 1: Create user');
    Logger.info('Test 2: Update user');
    Logger.info('Test 3: Delete user');
    Logger.groupEnd();
  }

  /**
   * Example 6: Table logging
   */
  static example6_TableLogging(): void {
    console.log('\n=== Example 6: Table Logging ===');
    
    const users = [
      { id: 1, name: 'John Doe', email: 'john@example.com' },
      { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
      { id: 3, name: 'Bob Johnson', email: 'bob@example.com' }
    ];
    
    Logger.info('User data:');
    Logger.table(users);
  }

  /**
   * Example 7: File logging
   */
  static example7_FileLogging(): void {
    console.log('\n=== Example 7: File Logging ===');
    
    // Enable file logging
    const logPath = path.join(process.cwd(), 'reports', 'logs', 'example.log');
    Logger.enableFileLogging(logPath);
    
    Logger.info('This message will be written to file');
    Logger.warn('This warning will be written to file');
    
    // Flush logs immediately
    Logger.flush();
    
    Logger.info(`Logs written to: ${logPath}`);
  }

  /**
   * Example 8: Log level configuration
   */
  static example8_LogLevelConfiguration(): void {
    console.log('\n=== Example 8: Log Level Configuration ===');
    
    Logger.setLevel(LogLevel.WARN);
    Logger.debug('This will NOT be shown');
    Logger.info('This will NOT be shown');
    Logger.warn('This WILL be shown');
    Logger.error('This WILL be shown');
    
    // Reset to INFO
    Logger.setLevel(LogLevel.INFO);
  }

  /**
   * Example 9: Helper methods
   */
  static example9_HelperMethods(): void {
    console.log('\n=== Example 9: Helper Methods ===');
    
    LoggerHelper.initialize();
    
    LoggerHelper.logTestStart('Login Test', { browser: 'chromium' });
    LoggerHelper.logPageNavigation('https://example.com/login');
    LoggerHelper.logElementInteraction('click', '#login-button');
    LoggerHelper.logAssertion('User is logged in', true);
    LoggerHelper.logTestEnd('Login Test', 'PASSED', 1250);
    
    const stats = LoggerHelper.getStatistics();
    Logger.info('Logger statistics', stats);
  }

  /**
   * Example 10: Error handling
   */
  static example10_ErrorHandling(): void {
    console.log('\n=== Example 10: Error Handling ===');
    
    try {
      throw new Error('Something went wrong!');
    } catch (error) {
      LoggerHelper.logError('Example10', error as Error);
    }
  }

  /**
   * Run all examples
   */
  static runAllExamples(): void {
    console.log('\n========================================');
    console.log('  LOGGER EXAMPLES - COMPREHENSIVE DEMO');
    console.log('========================================');

    this.example1_BasicLogging();
    this.example2_LoggingWithMetadata();
    this.example3_CategoryLoggers();
    this.example4_PerformanceLogging();
    this.example5_GroupedLogging();
    this.example6_TableLogging();
    this.example7_FileLogging();
    this.example8_LogLevelConfiguration();
    this.example9_HelperMethods();
    this.example10_ErrorHandling();

    console.log('\n========================================');
    console.log('  ALL EXAMPLES COMPLETED');
    console.log('========================================\n');
  }
}

// Run examples if this file is executed directly
if (require.main === module) {
  LoggerExamples.runAllExamples();
  Logger.cleanup();
}