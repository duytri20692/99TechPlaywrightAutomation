/**
 * Playwright Test Configuration
 * 
 * Enterprise-grade configuration with:
 * - Multi-environment support (dev, staging, prod)
 * - Dynamic browser selection
 * - Flexible reporting (HTML, JSON, JUnit, GitHub Actions)
 * - Smart retry policies
 * - Performance optimization
 * - CI/CD integration
 * 
 * @see https://playwright.dev/docs/test-configuration
 */

import { defineConfig, devices, PlaywrightTestConfig } from '@playwright/test';
import path from 'path';
import { getBrowserConfig, getGlobalConfig } from './src/utils/configLoader';
import { loadEnv, getEnv, getEnvNumber, isCI, isDevelopment, getCurrentEnv } from './src/utils/envManager';

// ==========================================
// Load Environment & Configuration
// ==========================================
loadEnv(process.env.ENV);

const browserConfig = getBrowserConfig();
const globalConfig = getGlobalConfig();

// ==========================================
// Environment Logging
// ==========================================
// const logConfig = (): void => {
//   const separator = '='.repeat(70);
//   console.log(`\n${separator}`);
//   console.log(`  🚀 PLAYWRIGHT TEST CONFIGURATION`);
//   console.log(separator);
//   console.log(`  🔧 Environment:     ${getCurrentEnv().toUpperCase()}`);
//   console.log(`  🌍 BASE_URL:        ${getEnv('BASE_URL')}`);
//   console.log(`  🔌 API_BASE_URL:    ${getEnv('API_BASE_URL')}`);
//   console.log(`  🖥️  Browser:         ${getEnv('BROWSER', 'chromium')}`);
//   console.log(`  ⚡ Workers:         ${getEnvNumber('WORKERS', 4)}`);
//   console.log(`  🔁 Max Retries:     ${globalConfig.retryPolicy.maxRetries}`);
//   console.log(`  ⏱️  Page Timeout:    ${globalConfig.timeouts.pageLoad}ms`);
//   console.log(`  🧪 Test Directory:  ./src/tests`);
//   console.log(`  📊 CI Mode:         ${isCI() ? 'Yes' : 'No'}`);
//   console.log(`  🔧 Dev Mode:        ${isDevelopment() ? 'Yes' : 'No'}`);
//   console.log(`${separator}\n`);
// };

// if (!process.env.SUPPRESS_CONFIG_LOG) {
//   logConfig();
// }

// ==========================================
// Browser Configuration
// ==========================================
type SupportedBrowser = 'chromium' | 'firefox' | 'webkit' | 'edge';

const selectedBrowser = getEnv('BROWSER', 'chromium') as SupportedBrowser;
const browserSettings = browserConfig.browsers[selectedBrowser];

if (!browserSettings) {
  console.warn(`⚠️  Browser '${selectedBrowser}' not found in config. Using defaults.`);
}

// ==========================================
// Reporter Configuration
// ==========================================
const getReporters = (): PlaywrightTestConfig['reporter'] => {
  const reporters: PlaywrightTestConfig['reporter'] = [
    // List reporter with detailed output
    ['list', { printSteps: true }],
    
    // HTML report with conditional opening
    ['html', { 
      outputFolder: 'reports/html',
      open: isDevelopment() ? 'on-failure' : 'never'
    }]
  ];

  // JSON reporter for programmatic analysis
  if (globalConfig.reporting.json) {
    reporters.push(['json', { 
      outputFile: 'reports/test-results.json' 
    }]);
  }

  // CI-specific reporters
  if (isCI()) {
    reporters.push(['junit', { 
      outputFile: 'reports/junit.xml',
      embedAnnotationsAsProperties: true
    }]);
    reporters.push(['github']); // GitHub Actions integration
    reporters.push(['blob']); // For Playwright test results
  }

  return reporters;
};

// ==========================================
// Media Options (Screenshots, Videos, Traces)
// ==========================================
type ScreenshotOption = 'on' | 'off' | 'only-on-failure';
type VideoOption = 'on' | 'off' | 'retain-on-failure' | 'on-first-retry';
type TraceOption = 'on' | 'off' | 'retain-on-failure' | 'on-first-retry';

const getMediaOptions = () => {
  // Screenshot strategy
  let screenshot: ScreenshotOption = 'off';
  if (globalConfig.reporting.screenshots === 'on-failure') {
    screenshot = isDevelopment() ? 'only-on-failure' : 'on';
  } else if (globalConfig.reporting.screenshots === 'always') {
    screenshot = 'on';
  }

  // Video strategy
  let video: VideoOption = 'off';
  if (globalConfig.reporting.video) {
    video = isDevelopment() ? 'retain-on-failure' : 'on-first-retry';
  }

  // Trace strategy
  let trace: TraceOption = 'off';
  if (globalConfig.reporting.trace) {
    trace = isCI() ? 'on-first-retry' : 'retain-on-failure';
  }

  return { screenshot, video, trace };
};

// ==========================================
// Playwright Test Configuration
// ==========================================
export default defineConfig({
  // ========== Test Directory ==========
  testDir: './src/tests',
  testMatch: '**/*.spec.ts',
  testIgnore: '**/node_modules/**',
  
  // ========== Timeouts ==========
  timeout: globalConfig.timeouts.pageLoad,
  expect: {
    timeout: globalConfig.timeouts.assertion,
    toHaveScreenshot: {
      maxDiffPixels: 100,
      threshold: 0.2
    },
    toMatchSnapshot: {
      maxDiffPixels: 100,
      threshold: 0.2
    }
  },

  // ========== Test Execution ==========
  retries: isCI() ? globalConfig.retryPolicy.maxRetries : 0,
  workers: globalConfig.execution.parallel ? getEnvNumber('WORKERS', 4) : 1,
  fullyParallel: globalConfig.execution.parallel,
  
  // CI/CD specific settings
  forbidOnly: isCI(),
  
  // Fail fast in CI (stop after N failures)
  maxFailures: isCI() ? 10 : undefined,
  
  // Preserve output on failures
  preserveOutput: 'failures-only',
  
  // ========== Reporting ==========
  reporter: getReporters(),

  // ========== Global Use Options ==========
  use: {
    // Base URL configuration
    baseURL: getEnv('BASE_URL'),
    
    // Browser settings
    headless: browserSettings?.headless ?? getEnv('HEADLESS', 'true') === 'true',
    viewport: browserSettings?.viewport || { width: 1920, height: 1080 },
    
    // Launch options
    launchOptions: {
      slowMo: isDevelopment() ? 500 : 0,
      args: isCI() ? ['--disable-dev-shm-usage'] : [],
      firefoxUserPrefs: selectedBrowser === 'firefox' ? {
        'media.navigator.streams.fake': true,
        'media.navigator.permission.disabled': true
      } : undefined
    },

    // Media capture options
    ...getMediaOptions(),

    // Action and navigation timeouts
    actionTimeout: globalConfig.timeouts.assertion,
    navigationTimeout: globalConfig.timeouts.pageLoad,
    
    // Context options
    ignoreHTTPSErrors: true,
    bypassCSP: false,
    javaScriptEnabled: true,
    
    // Locale and timezone
    locale: getEnv('LOCALE', 'en-US'),
    timezoneId: getEnv('TIMEZONE', 'America/New_York'),
    
    // Color scheme preference
    colorScheme: 'light' as 'light' | 'dark' | 'no-preference',
    
    // Extra HTTP headers
    extraHTTPHeaders: {
      'Accept-Language': 'en-US,en;q=0.9'
    }
  },

  // ========== Projects Configuration ==========
  projects: [
    // Primary browser project
    {
      name: selectedBrowser,
      use: {
        ...devices['Desktop Chrome'],
        browserName: selectedBrowser === 'edge' ? 'chromium' : selectedBrowser,
        channel: selectedBrowser === 'edge' ? 'msedge' : undefined,
        viewport: browserSettings?.viewport || { width: 1920, height: 1080 }
      },
      testMatch: '**/*.spec.ts',
      testIgnore: ['**/*mobile*.spec.ts', '**/*tablet*.spec.ts']
    },

    // Mobile Chrome (Android) - Uncomment to enable
    // {
    //   name: 'Mobile Chrome',
    //   use: {
    //     ...devices['Pixel 5'],
    //   },
    //   testMatch: '**/*mobile*.spec.ts'
    // },

    // Mobile Safari (iOS) - Uncomment to enable
    // {
    //   name: 'Mobile Safari',
    //   use: {
    //     ...devices['iPhone 13'],
    //   },
    //   testMatch: '**/*mobile*.spec.ts'
    // },

    // Tablet - Uncomment to enable
    // {
    //   name: 'Tablet',
    //   use: {
    //     ...devices['iPad Pro'],
    //   },
    //   testMatch: '**/*tablet*.spec.ts'
    // }
  ],

  // ========== Output Directory ==========
  outputDir: 'test-results',

  // ========== Metadata ==========
  metadata: {
    environment: getCurrentEnv(),
    browser: selectedBrowser,
    baseURL: getEnv('BASE_URL'),
    timestamp: new Date().toISOString()
  },

  // ========== Global Setup/Teardown (Optional) ==========
  // globalSetup: require.resolve('./src/core/global-setup.ts'),
  // globalTeardown: require.resolve('./src/core/global-teardown.ts'),

  // ========== Web Server (Optional) ==========
  // Automatically start local server for development testing
  ...(isDevelopment() && getEnv('START_LOCAL_SERVER') === 'true' && {
    webServer: {
      command: 'npm run start:server',
      url: 'http://localhost:3000',
      port: 3000,
      timeout: 120000,
      reuseExistingServer: !isCI(),
      stdout: 'pipe',
      stderr: 'pipe'
    }
  })
});

// ==========================================
// Configuration Validation
// ==========================================
if (!getEnv('BASE_URL')) {
  console.error('❌ ERROR: BASE_URL is not defined in environment variables!');
  process.exit(1);
}

if (!['chromium', 'firefox', 'webkit', 'edge'].includes(selectedBrowser)) {
  console.error(`❌ ERROR: Invalid browser '${selectedBrowser}'. Use: chromium, firefox, webkit, or edge`);
  process.exit(1);
}