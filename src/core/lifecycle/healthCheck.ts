import { request, APIRequestContext, expect } from '@playwright/test';
import { Logger } from '../../utils/logger';
import { getGlobalConfig } from '../../utils/configLoader';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import { getEnv } from '../../utils/envManager';
import path from 'path';
import fs from 'fs';

interface HealthCheckConfig {
  enabled: boolean;
  endpoint: string;
  timeout: number;
}

interface HealthCheckResult {
  endpoint: string;
  status: number;
  responseTime: number;
  success: boolean;
  timestamp: string;
  error?: string;
}

interface ServiceHealth {
  baseURL: string;
  apiBaseURL: string;
  webStatus: HealthCheckResult;
  apiStatus: HealthCheckResult;
  overallHealth: 'healthy' | 'degraded' | 'unhealthy';
}

export class HealthCheck {
  private api!: APIRequestContext;
  private config: HealthCheckConfig;

  constructor() {
    // Load health check configuration
    const globalConfig = getGlobalConfig();
    
    this.config = {
      enabled: globalConfig.healthCheck?.enabled ?? true,
      endpoint: globalConfig.healthCheck?.endpoint || '/health',
      timeout: globalConfig.healthCheck?.timeout || 5000
    };
  }

  /**
   * Initialize a lightweight API context for health checking
   */
  async init(baseURL: string, timeout?: number): Promise<void> {
    Logger.info(`Initializing health check for: ${baseURL}`);
    
    this.api = await request.newContext({
      baseURL,
      timeout: timeout || this.config.timeout,
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        'User-Agent': 'Playwright-HealthCheck'
      }
    });
  }

  /**
   * Generic health check endpoint
   * Adjust endpoint if your system uses /health, /status, /ping, etc.
   */
  async check(endpoint: string = this.config.endpoint): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      Logger.info(`Health check: ${endpoint}`);
      
      const response = await this.api.get(endpoint);
      const responseTime = Date.now() - startTime;
      
      const result: HealthCheckResult = {
        endpoint,
        status: response.status(),
        responseTime,
        success: response.ok(),
        timestamp: new Date().toISOString()
      };

      if (response.ok()) {
        Logger.info(`✓ Health check passed: ${endpoint} (${responseTime}ms)`);
      } else {
        Logger.error(`✗ Health check failed: ${endpoint} - Status: ${response.status()}`);
        result.error = `HTTP ${response.status()}`;
      }

      return result;

    } catch (error) {
      const responseTime = Date.now() - startTime;
      Logger.error(`✗ Health check error: ${endpoint} - ${(error as Error).message}`);
      
      return {
        endpoint,
        status: 0,
        responseTime,
        success: false,
        timestamp: new Date().toISOString(),
        error: (error as Error).message
      };
    }
  }

  /**
   * Check if health check is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Perform comprehensive health check on web and API
   */
  async checkAllServices(): Promise<ServiceHealth> {
    Logger.info('='.repeat(60));
    Logger.info('PERFORMING COMPREHENSIVE HEALTH CHECK');
    Logger.info('='.repeat(60));

    const baseURL = getEnv('BASE_URL');
    const apiBaseURL = getEnv('API_BASE_URL');

    // Check web application
    await this.init(baseURL);
    const webStatus = await this.checkUrl(baseURL);
    await this.dispose();

    // Check API
    await this.init(apiBaseURL);
    const apiStatus = await this.checkUrl(apiBaseURL + this.config.endpoint);
    await this.dispose();

    // Determine overall health
    const overallHealth = this.determineOverallHealth(webStatus, apiStatus);

    const serviceHealth: ServiceHealth = {
      baseURL,
      apiBaseURL,
      webStatus,
      apiStatus,
      overallHealth
    };

    // Save health check report
    await this.saveHealthReport(serviceHealth);

    // Log summary
    this.logHealthSummary(serviceHealth);

    return serviceHealth;
  }

  /**
   * Check if a URL is accessible
   */
  private async checkUrl(url: string): Promise<HealthCheckResult> {
    const startTime = Date.now();
    
    try {
      const response = await this.api.get('/', { timeout: this.config.timeout });
      const responseTime = Date.now() - startTime;

      return {
        endpoint: url,
        status: response.status(),
        responseTime,
        success: response.ok(),
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        endpoint: url,
        status: 0,
        responseTime,
        success: false,
        timestamp: new Date().toISOString(),
        error: (error as Error).message
      };
    }
  }

  /**
   * Determine overall system health
   */
  private determineOverallHealth(
    webStatus: HealthCheckResult,
    apiStatus: HealthCheckResult
  ): 'healthy' | 'degraded' | 'unhealthy' {
    if (webStatus.success && apiStatus.success) {
      return 'healthy';
    } else if (webStatus.success || apiStatus.success) {
      return 'degraded';
    } else {
      return 'unhealthy';
    }
  }

  /**
   * Save health check report to file
   */
  private async saveHealthReport(serviceHealth: ServiceHealth): Promise<void> {
    try {
      const reportsDir = path.join(process.cwd(), 'reports', 'health');
      FileSystemHelper.ensureDir(reportsDir);

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const reportPath = path.join(reportsDir, `health-check-${timestamp}.json`);

      fs.writeFileSync(reportPath, JSON.stringify(serviceHealth, null, 2));
      Logger.info(`Health report saved: ${reportPath}`);

    } catch (error) {
      Logger.error(`Failed to save health report: ${(error as Error).message}`);
    }
  }

  /**
   * Log health check summary
   */
  private logHealthSummary(serviceHealth: ServiceHealth): void {
    Logger.info('');
    Logger.info('Health Check Summary:');
    Logger.info(`  Overall Status: ${serviceHealth.overallHealth.toUpperCase()}`);
    Logger.info('');
    Logger.info(`  Web Application (${serviceHealth.baseURL})`);
    Logger.info(`    Status: ${serviceHealth.webStatus.success ? '✓ Healthy' : '✗ Unhealthy'}`);
    Logger.info(`    HTTP Code: ${serviceHealth.webStatus.status}`);
    Logger.info(`    Response Time: ${serviceHealth.webStatus.responseTime}ms`);
    if (serviceHealth.webStatus.error) {
      Logger.error(`    Error: ${serviceHealth.webStatus.error}`);
    }
    Logger.info('');
    Logger.info(`  API Service (${serviceHealth.apiBaseURL})`);
    Logger.info(`    Status: ${serviceHealth.apiStatus.success ? '✓ Healthy' : '✗ Unhealthy'}`);
    Logger.info(`    HTTP Code: ${serviceHealth.apiStatus.status}`);
    Logger.info(`    Response Time: ${serviceHealth.apiStatus.responseTime}ms`);
    if (serviceHealth.apiStatus.error) {
      Logger.error(`    Error: ${serviceHealth.apiStatus.error}`);
    }
    Logger.info('='.repeat(60));
    Logger.info('');
  }

  /**
   * Assert that health check passed
   */
  async assertHealthy(endpoint: string = this.config.endpoint): Promise<void> {
    const result = await this.check(endpoint);
    
    expect(
      result.success,
      `Health check failed for endpoint: ${endpoint}. Status: ${result.status}, Error: ${result.error || 'None'}`
    ).toBeTruthy();
  }

  /**
   * Check with retry logic
   */
  async checkWithRetry(
    endpoint: string = this.config.endpoint,
    maxRetries: number = 3,
    retryDelay: number = 2000
  ): Promise<HealthCheckResult> {
    let lastResult: HealthCheckResult | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      Logger.info(`Health check attempt ${attempt}/${maxRetries}`);
      
      lastResult = await this.check(endpoint);

      if (lastResult.success) {
        return lastResult;
      }

      if (attempt < maxRetries) {
        Logger.info(`Retrying in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }

    return lastResult!;
  }

  /**
   * Dispose API context (important for CI stability)
   */
  async dispose(): Promise<void> {
    if (this.api) {
      await this.api.dispose();
      Logger.info('Health check API context disposed');
    }
  }
}

/**
 * Quick helper function for simple health checks
 */
export async function quickHealthCheck(url: string, endpoint: string = '/health'): Promise<boolean> {
  const healthCheck = new HealthCheck();
  
  try {
    await healthCheck.init(url);
    const result = await healthCheck.check(endpoint);
    await healthCheck.dispose();
    
    return result.success;
  } catch (error) {
    Logger.error(`Quick health check failed: ${(error as Error).message}`);
    return false;
  }
}

