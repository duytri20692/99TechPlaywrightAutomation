import { test as base, Page, expect } from '@playwright/test';
import { Logger } from '../../utils/logger';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import path from 'path';
import fs from 'fs';

interface TestInfo {
  title: string;
  status?: 'passed' | 'failed' | 'timedOut' | 'skipped';
  duration?: number;
  error?: Error;
}

export class BaseTest {
  protected page: Page;
  protected testInfo: TestInfo;

  constructor(page: Page, testInfo: any) {
    this.page = page;
    this.testInfo = {
      title: testInfo.title,
      status: testInfo.status,
      duration: testInfo.duration,
      error: testInfo.error
    };
  }

  async setup(): Promise<void> {
    // Override in subclasses for test-specific setup
    Logger.info(`Setting up test: ${this.testInfo.title}`);
  }

  async teardown(): Promise<void> {
    // Override in subclasses for test-specific teardown
    Logger.info(`Tearing down test: ${this.testInfo.title}`);
  }

  async captureScreenshot(name?: string): Promise<string> {
    const screenshotDir = path.join(process.cwd(), 'reports', 'screenshots');
    FileSystemHelper.ensureDir(screenshotDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = name ? `${name}-${timestamp}.png` : `screenshot-${timestamp}.png`;
    const screenshotPath = path.join(screenshotDir, fileName);

    await this.page.screenshot({ path: screenshotPath, fullPage: true });
    Logger.info(`Screenshot captured: ${screenshotPath}`);
    
    return screenshotPath;
  }

  async captureVideo(): Promise<string | null> {
    const video = this.page.video();
    if (!video) {
      console.warn('Video recording is not enabled');
      return null;
    }

    const videoPath = await video.path();
    Logger.info(`Video captured: ${videoPath}`);
    return videoPath;
  }

  async waitForTimeout(milliseconds: number): Promise<void> {
    await this.page.waitForTimeout(milliseconds);
  }

  async goto(url: string, options?: { waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' }): Promise<void> {
    await this.page.goto(url, options);
    Logger.info(`Navigated to: ${url}`);
  }

  async getCurrentURL(): Promise<string> {
    return this.page.url();
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    Logger.info('Page reloaded');
  }

  async goBack(): Promise<void> {
    await this.page.goBack();
    Logger.info('Navigated back');
  }

  async goForward(): Promise<void> {
    await this.page.goForward();
    Logger.info('Navigated forward');
  }

  async setCookie(name: string, value: string, options?: { domain?: string; path?: string }): Promise<void> {
    await this.page.context().addCookies([{
      name,
      value,
      domain: options?.domain || new URL(this.page.url()).hostname,
      path: options?.path || '/'
    }]);
    Logger.info(`Cookie set: ${name}=${value}`);
  }

  async getCookie(name: string): Promise<string | undefined> {
    const cookies = await this.page.context().cookies();
    const cookie = cookies.find(c => c.name === name);
    return cookie?.value;
  }

  async clearCookies(): Promise<void> {
    await this.page.context().clearCookies();
    Logger.info('Cookies cleared');
  }

  async setViewportSize(width: number, height: number): Promise<void> {
    await this.page.setViewportSize({ width, height });
    Logger.info(`Viewport set to: ${width}x${height}`);
  }

  async executeScript<T>(script: string | Function, ...args: any[]): Promise<T> {
    return this.page.evaluate(script as any, ...args);
  }

  async waitForNetworkIdle(options?: { timeout?: number }): Promise<void> {
    await this.page.waitForLoadState('networkidle', options);
    Logger.info('Network idle');
  }

  logTestInfo(): void {
    Logger.info(`Test: ${this.testInfo.title}`);
    if (this.testInfo.status) {
      Logger.info(`Status: ${this.testInfo.status}`);
    }
    if (this.testInfo.duration) {
      Logger.info(`Duration: ${this.testInfo.duration}ms`);
    }
  }

  async attachFile(filePath: string, fileName?: string): Promise<void> {
    const displayName = fileName || path.basename(filePath);
    Logger.info(`File attached: ${displayName}`);
    // Attachment logic can be extended based on reporting needs
  }

  expectEqual<T>(actual: T, expected: T, message?: string): void {
    expect(actual).toBe(expected);
    Logger.info(message || `Assertion passed: ${actual} equals ${expected}`);
  }

  expectTruthy(value: any, message?: string): void {
    expect(value).toBeTruthy();
    Logger.info(message || `Assertion passed: value is truthy`);
  }

  expectFalsy(value: any, message?: string): void {
    expect(value).toBeFalsy();
    Logger.info(message || `Assertion passed: value is falsy`);
  }
}

// Global test hooks
base.beforeEach(async ({ page }, testInfo) => {
  Logger.info(`Starting test: ${testInfo.title}`);
  Logger.info(`Project: ${testInfo.project.name}`);
  Logger.info(`File: ${testInfo.file}`);
});

base.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === 'failed') {
    const screenshotDir = path.join(process.cwd(), 'reports', 'screenshots');
    FileSystemHelper.ensureDir(screenshotDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshotPath = path.join(screenshotDir, `failure-${testInfo.title.replace(/[^a-z0-9]/gi, '_')}-${timestamp}.png`);
    
    await page.screenshot({ path: screenshotPath, fullPage: true });
    Logger.error(`Test failed: ${testInfo.title}`);
    Logger.info(`Screenshot saved: ${screenshotPath}`);
  } else {
    Logger.info(`Test completed: ${testInfo.title} - ${testInfo.status}`);
  }
  
  Logger.info(`Duration: ${testInfo.duration}ms`);
});

export { base as test };

