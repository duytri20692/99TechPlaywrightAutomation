/**
 * Test tags for categorizing and filtering test execution
 * 
 * @example
 * ```typescript
 * test(TestTags.SMOKE, async ({ page }) => {
 *   // Smoke test implementation
 * });
 * ```
 * 
 * @example Running tests by tag
 * ```bash
 * npx playwright test --grep "@smoke"
 * npx playwright test --grep "@regression.*@ui"
 * ```
 */
export const TestTags = {
  // Test priority levels
  SMOKE: '@smoke',
  REGRESSION: '@regression',
  CRITICAL: '@critical',
  
  // Test types
  UI: '@ui',
  API: '@api',
  VISUAL: '@visual',
  MOBILE: '@mobile',
  LOAD: '@load',
  E2E: '@e2e',
  INTEGRATION: '@integration',
  UNIT: '@unit',
  
  // Platform specific
  ANDROID: '@android',
  IOS: '@ios',
  WEB: '@web',
  DESKTOP: '@desktop',
  
  // Browser specific
  CHROMIUM: '@chromium',
  FIREFOX: '@firefox',
  WEBKIT: '@webkit',
  
  // Environment specific
  DEV: '@dev',
  STAGING: '@staging',
  PROD: '@prod',
  
  // Feature specific
  AUTH: '@auth',
  CART: '@cart',
  CHECKOUT: '@checkout',
  PRODUCT: '@product',
  SEARCH: '@search',
  
  // Status tags
  WIP: '@wip',
  FLAKY: '@flaky',
  SKIP: '@skip',
  SLOW: '@slow'
} as const;

/**
 * Type for test tag values
 */
export type TestTag = typeof TestTags[keyof typeof TestTags];

/**
 * Helper function to combine multiple tags
 * 
 * @example
 * ```typescript
 * test(combineTags(TestTags.SMOKE, TestTags.UI, TestTags.AUTH), async ({ page }) => {
 *   // Test implementation
 * });
 * ```
 */
export function combineTags(...tags: TestTag[]): string {
  return tags.join(' ');
}

/**
 * Helper function to create grep pattern for multiple tags (AND logic)
 * 
 * @example
 * ```typescript
 * // Run only tests that have both @smoke AND @ui tags
 * const pattern = createGrepPattern(TestTags.SMOKE, TestTags.UI);
 * // Returns: "(?=.*@smoke)(?=.*@ui)"
 * ```
 */
export function createGrepPattern(...tags: TestTag[]): string {
  return tags.map(tag => `(?=.*${tag.replace('@', '\\@')})`).join('');
}

/**
 * Helper function to create grep pattern for multiple tags (OR logic)
 * 
 * @example
 * ```typescript
 * // Run tests that have @smoke OR @critical tags
 * const pattern = createOrGrepPattern(TestTags.SMOKE, TestTags.CRITICAL);
 * // Returns: "@smoke|@critical"
 * ```
 */
export function createOrGrepPattern(...tags: TestTag[]): string {
  return tags.map(tag => tag.replace('@', '\\@')).join('|');
}

/**
 * Predefined tag combinations for common test scenarios
 */
export const TagCombinations = {
  SMOKE_UI: combineTags(TestTags.SMOKE, TestTags.UI),
  SMOKE_API: combineTags(TestTags.SMOKE, TestTags.API),
  REGRESSION_UI: combineTags(TestTags.REGRESSION, TestTags.UI),
  REGRESSION_API: combineTags(TestTags.REGRESSION, TestTags.API),
  CRITICAL_UI: combineTags(TestTags.CRITICAL, TestTags.UI),
  CRITICAL_API: combineTags(TestTags.CRITICAL, TestTags.API),
  E2E_UI: combineTags(TestTags.E2E, TestTags.UI),
  MOBILE_ANDROID: combineTags(TestTags.MOBILE, TestTags.ANDROID),
  MOBILE_IOS: combineTags(TestTags.MOBILE, TestTags.IOS),
  VISUAL_WEB: combineTags(TestTags.VISUAL, TestTags.WEB)
} as const;

