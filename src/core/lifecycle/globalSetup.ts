import { FullConfig, chromium } from '@playwright/test';
import { Logger } from '../../utils/logger';
import { ErrorManager } from '../error/ErrorManager';
import { getGlobalConfig } from '../../utils/configLoader';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import { getEnv, getEnvBoolean, validateEnv, getCurrentEnv } from '../../utils/envManager';
import path from 'path';
import fs from 'fs';

async function globalSetup(config: FullConfig) {
  Logger.info('='.repeat(80));
  Logger.info('GLOBAL SETUP STARTED');
  Logger.info('='.repeat(80));

  try {
    // 1. Validate environment variables
    await validateEnvironment();

    // 2. Create required directories
    await createDirectories();

    // 3. Clear previous test artifacts (optional)
    if (getEnvBoolean('CLEAN_REPORTS')) {
      await cleanReports();
    }

    // 4. Initialize error logging
    ErrorManager.initialize();

    // 5. Health check (if enabled)
    const globalConfig = getGlobalConfig();
    
    if (globalConfig.healthCheck?.enabled) {
      await performHealthCheck();
    }

    // 6. Setup authentication (if needed)
    if (getEnvBoolean('SETUP_AUTH')) {
      await setupAuthState();
    }

    // 7. Log configuration summary
    logConfigSummary(config);

    Logger.info('='.repeat(80));
    Logger.info('GLOBAL SETUP COMPLETED SUCCESSFULLY');
    Logger.info('='.repeat(80));
    Logger.info('');

  } catch (error) {
    Logger.error(`Global setup failed: ${(error as Error).message}`);
    ErrorManager.log(error as Error, {
      testName: 'Global Setup',
      severity: 'CRITICAL' as any,
      category: 'UNKNOWN' as any
    });
    throw error;
  }
}

// Validate required environment variables
async function validateEnvironment(): Promise<void> {
  Logger.info('Validating environment variables...');

  try {
    validateEnv(['BASE_URL', 'API_BASE_URL', 'ENV']);
    Logger.info('✓ All required environment variables are present');
  } catch (error) {
    throw error;
  }
}

// Create required directories for reports and logs
async function createDirectories(): Promise<void> {
  Logger.info('Creating required directories...');

  const directories = [
    'reports/html',
    'reports/logs',
    'reports/logs/api',
    'reports/logs/web',
    'reports/logs/context',
    'reports/screenshots',
    'reports/screenshots/mobile',
    'reports/screenshots/web',
    'reports/traces',
    'reports/videos',
    'reports/visual-diffs',
    'test-results/.auth'
  ];

  const fullPaths = directories.map(dir => path.join(process.cwd(), dir));
  FileSystemHelper.ensureDirs(fullPaths);

  for (const dir of directories) {
    Logger.info(`✓ Created directory: ${dir}`);
  }

  Logger.info('✓ All required directories are ready');
}

// Clean up previous test reports and artifacts
async function cleanReports(): Promise<void> {
  Logger.info('Cleaning previous test reports...');

  const directories = [
    'test-results',
    'reports/screenshots',
    'reports/videos',
    'reports/traces',
    'reports/visual-diffs'
  ];

  for (const dir of directories) {
    const dirPath = path.join(process.cwd(), dir);
    try {
      FileSystemHelper.cleanDir(dirPath);
      Logger.info(`✓ Cleaned directory: ${dir}`);
    } catch (error) {
      Logger.error(`Failed to clean ${dir}: ${(error as Error).message}`);
    }
  }

  Logger.info('✓ Previous test reports cleaned');
}

// Perform health check on the application
async function performHealthCheck(): Promise<void> {
  Logger.info('Performing application health check...');

  try {
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();

    const baseUrl = getEnv('BASE_URL');
    const response = await page.goto(baseUrl, { 
      timeout: 30000,
      waitUntil: 'domcontentloaded' 
    });

    if (!response || response.status() !== 200) {
      throw new Error(`Health check failed: ${baseUrl} returned status ${response?.status()}`);
    }

    Logger.info(`✓ Health check passed: ${baseUrl} is accessible`);

    await context.close();
    await browser.close();

  } catch (error) {
    Logger.error(`Health check failed: ${(error as Error).message}`);
    throw new Error(`Application at ${getEnv('BASE_URL')} is not accessible. Please check if the application is running.`);
  }
}

// Setup authentication state for tests
async function setupAuthState(): Promise<void> {
  Logger.info('Setting up authentication state...');

  try {
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();

    // Navigate to application
    await page.goto(getEnv('BASE_URL'));

    // Perform login (customize based on your application)
    const username = getEnv('TEST_USERNAME', 'admin');
    const password = getEnv('TEST_PASSWORD', 'admin');

    // Add your login logic here
    // Example: await page.fill('#username', username);
    // await page.fill('#password', password);
    // await page.click('button[type="submit"]');

    Logger.info('✓ Login credentials ready (customize setupAuthState for actual login)');

    // Save authentication state
    const authPath = path.join(process.cwd(), 'test-results', '.auth', 'user.json');
    await context.storageState({ path: authPath });

    await context.close();
    await browser.close();

    Logger.info('✓ Authentication state saved');

  } catch (error) {
    Logger.error(`Authentication setup failed: ${(error as Error).message}`);
    // Don't throw - allow tests to run even if auth setup fails
  }
}

// Log configuration summary
function logConfigSummary(config: FullConfig): void {
  Logger.info('Configuration Summary:');
  Logger.info(`  Environment: ${getCurrentEnv()}`);
  Logger.info(`  Base URL: ${getEnv('BASE_URL')}`);
  Logger.info(`  API Base URL: ${getEnv('API_BASE_URL')}`);
  Logger.info(`  Browser: ${getEnv('BROWSER', 'chromium')}`);
  Logger.info(`  Workers: ${config.workers}`);
  Logger.info(`  Test Directory: ${config.projects[0]?.testDir || './src/tests'}`);
  Logger.info(`  Headless: ${getEnvBoolean('HEADLESS', false)}`);
  Logger.info(`  CI Mode: ${getEnvBoolean('CI', false)}`);
}

export default globalSetup;

