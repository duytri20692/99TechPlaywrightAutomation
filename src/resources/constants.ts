import path from 'path';

/**
 * Timeout constants for various test operations (in milliseconds)
 * 
 * @example
 * ```typescript
 * await page.waitForSelector(selector, { timeout: TIMEOUTS.SHORT });
 * ```
 */
export const TIMEOUTS = {
  /** 5 seconds - Quick operations like button clicks, simple waits */
  SHORT: 5_000,
  /** 10 seconds - Standard operations, form submissions */
  MEDIUM: 10_000,
  /** 15 seconds - Network requests, API calls */
  LONG: 15_000,
  /** 30 seconds - Page loads, complex operations */
  EXTRA_LONG: 30_000,
  /** 60 seconds - Heavy operations, file uploads */
  MAX: 60_000,
  /** 500ms - Minimal wait for animations */
  ANIMATION: 500,
  /** 1 second - Debounce wait */
  DEBOUNCE: 1_000,
  /** 2 seconds - Network idle wait */
  NETWORK_IDLE: 2_000
} as const;

/**
 * Retry configuration for different test types
 */
export const RETRY = {
  /** No retries for local development */
  NONE: 0,
  /** Single retry for UI tests */
  UI: 1,
  /** Two retries for API tests */
  API: 2,
  /** Three retries for flaky tests */
  FLAKY: 3
} as const;

/**
 * Environment names for test execution
 */
export const ENV = {
  LOCAL: 'local',
  DEV: 'dev',
  QA: 'qa',
  STAGING: 'staging',
  PROD: 'prod'
} as const;

/**
 * Browser types supported by the framework
 */
export const BROWSERS = {
  CHROMIUM: 'chromium',
  FIREFOX: 'firefox',
  WEBKIT: 'webkit',
  CHROME: 'chrome',
  EDGE: 'edge'
} as const;

/**
 * Common viewport sizes for testing
 */
export const VIEWPORTS = {
  MOBILE: { width: 375, height: 667 },        // iPhone SE
  MOBILE_LARGE: { width: 414, height: 896 },  // iPhone XR
  TABLET: { width: 768, height: 1024 },       // iPad
  DESKTOP: { width: 1280, height: 720 },      // HD Desktop
  DESKTOP_LARGE: { width: 1920, height: 1080 }, // Full HD
  DESKTOP_4K: { width: 3840, height: 2160 }   // 4K
} as const;

/**
 * HTTP status codes for API testing
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
} as const;

/**
 * Common user agents for different devices
 */
export const USER_AGENTS = {
  CHROME_DESKTOP: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  FIREFOX_DESKTOP: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
  SAFARI_DESKTOP: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  CHROME_MOBILE: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.0.0 Mobile/15E148 Safari/604.1',
  SAFARI_MOBILE: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
} as const;

/**
 * Test data defaults
 */
export const TEST_DATA = {
  DEFAULT_USERNAME: 'testuser',
  DEFAULT_PASSWORD: 'Test@123',
  DEFAULT_EMAIL: 'test@example.com',
  TIMEOUT_MESSAGE: 'Operation timed out',
  NETWORK_ERROR: 'Network error occurred'
} as const;

/**
 * Load testing configuration
 */
export const LOAD_TEST = {
  /** Default number of virtual users */
  DEFAULT_USERS: 10,
  /** Default test duration in seconds */
  DEFAULT_DURATION: 60,
  /** Ramp-up time in seconds */
  RAMP_UP_TIME: 10,
  /** Think time between requests in ms */
  THINK_TIME: 1000,
  /** Maximum concurrent requests */
  MAX_CONCURRENT: 50
} as const;

/**
 * Visual regression testing thresholds
 */
export const VISUAL = {
  /** Maximum allowed pixel difference (0-1) */
  MAX_DIFF_PIXELS: 0.01,
  /** Threshold for pixel comparison (0-1) */
  THRESHOLD: 0.2,
  /** Maximum allowed difference percentage */
  MAX_DIFF_PERCENT: 1
} as const;

/**
 * Centralized directory paths
 * All paths are absolute from project root
 */
export const PATHS = {
  ROOT: process.cwd(),
  SRC: path.join(process.cwd(), 'src'),
  CONFIG: path.join(process.cwd(), 'config'),
  DATA: path.join(process.cwd(), 'src', 'data'),
  RESOURCES: path.join(process.cwd(), 'src', 'resources'),
  
  // Report directories
  REPORTS: {
    BASE: path.join(process.cwd(), 'reports'),
    HTML: path.join(process.cwd(), 'reports', 'html'),
    LOGS: path.join(process.cwd(), 'reports', 'logs'),
    LOGS_API: path.join(process.cwd(), 'reports', 'logs', 'api'),
    LOGS_WEB: path.join(process.cwd(), 'reports', 'logs', 'web'),
    LOGS_MOBILE: path.join(process.cwd(), 'reports', 'logs', 'mobile'),
    LOGS_CONTEXT: path.join(process.cwd(), 'reports', 'logs', 'context'),
    SCREENSHOTS: path.join(process.cwd(), 'reports', 'screenshots'),
    SCREENSHOTS_MOBILE: path.join(process.cwd(), 'reports', 'screenshots', 'mobile'),
    SCREENSHOTS_WEB: path.join(process.cwd(), 'reports', 'screenshots', 'web'),
    SCREENSHOTS_FAILED: path.join(process.cwd(), 'reports', 'screenshots', 'failed'),
    TRACES: path.join(process.cwd(), 'reports', 'traces'),
    VIDEOS: path.join(process.cwd(), 'reports', 'videos'),
    VISUAL_DIFFS: path.join(process.cwd(), 'reports', 'visual-diffs'),
    HEALTH: path.join(process.cwd(), 'reports', 'health'),
    PERFORMANCE: path.join(process.cwd(), 'reports', 'performance')
  },
  
  // Test results directories
  TEST_RESULTS: {
    BASE: path.join(process.cwd(), 'test-results'),
    AUTH: path.join(process.cwd(), 'test-results', '.auth'),
    AUTH_STATE: path.join(process.cwd(), 'test-results', '.auth', 'user.json'),
    SNAPSHOTS: path.join(process.cwd(), 'test-results', 'snapshots')
  },
  
  // Archive directory
  ARCHIVES: path.join(process.cwd(), 'archives')
} as const;

/**
 * Helper function to get environment-specific path
 */
export function getEnvPath(env: string, filename: string): string {
  return path.join(PATHS.CONFIG, 'env', `${env}.env`);
}

/**
 * Helper function to get data file path
 */
export function getDataPath(filename: string): string {
  return path.join(PATHS.DATA, filename);
}

/**
 * Helper function to get screenshot path with timestamp
 */
export function getScreenshotPath(testName: string, platform: 'web' | 'mobile' = 'web'): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = platform === 'mobile' ? PATHS.REPORTS.SCREENSHOTS_MOBILE : PATHS.REPORTS.SCREENSHOTS_WEB;
  return path.join(dir, `${testName}-${timestamp}.png`);
}

/**
 * Helper function to get video path
 */
export function getVideoPath(testName: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return path.join(PATHS.REPORTS.VIDEOS, `${testName}-${timestamp}.webm`);
}

/**
 * Helper function to get trace path
 */
export function getTracePath(testName: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return path.join(PATHS.REPORTS.TRACES, `${testName}-${timestamp}.zip`);
}

/**
 * Type exports for better TypeScript support
 */
export type Environment = typeof ENV[keyof typeof ENV];
export type Browser = typeof BROWSERS[keyof typeof BROWSERS];
export type Viewport = typeof VIEWPORTS[keyof typeof VIEWPORTS];
export type HttpStatus = typeof HTTP_STATUS[keyof typeof HTTP_STATUS];

