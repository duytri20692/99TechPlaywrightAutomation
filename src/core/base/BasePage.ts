import { Page, Locator, expect } from '@playwright/test';

interface NavigationOptions {
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' | 'commit';
  timeout?: number;
}

interface ClickOptions {
  button?: 'left' | 'right' | 'middle';
  clickCount?: number;
  delay?: number;
  force?: boolean;
  timeout?: number;
}

interface WaitOptions {
  state?: 'attached' | 'detached' | 'visible' | 'hidden';
  timeout?: number;
}

export abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(url: string, options?: NavigationOptions): Promise<void> {
    await this.page.goto(url, {
      waitUntil: options?.waitUntil || 'networkidle',
      timeout: options?.timeout
    });
  }

  async reload(options?: NavigationOptions): Promise<void> {
    await this.page.reload({
      waitUntil: options?.waitUntil || 'networkidle',
      timeout: options?.timeout
    });
  }

  locator(selector: string): Locator {
    return this.page.locator(selector);
  }

  async click(selector: string, options?: ClickOptions): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.click(options);
  }

  async doubleClick(selector: string, options?: ClickOptions): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.dblclick(options);
  }

  async fill(selector: string, value: string, options?: { timeout?: number; force?: boolean }): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.fill(value, options);
  }

  async type(selector: string, text: string, options?: { delay?: number; timeout?: number }): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.type(text, { delay: options?.delay });
  }

  async selectOption(selector: string, value: string | string[], options?: { timeout?: number }): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.selectOption(value, options);
  }

  async check(selector: string, options?: { timeout?: number; force?: boolean }): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.check(options);
  }

  async uncheck(selector: string, options?: { timeout?: number; force?: boolean }): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.uncheck(options);
  }

  async getText(selector: string, options?: { timeout?: number }): Promise<string> {
    return this.locator(selector).innerText(options);
  }

  async getTextContent(selector: string, options?: { timeout?: number }): Promise<string | null> {
    return this.locator(selector).textContent(options);
  }

  async getAttribute(selector: string, name: string, options?: { timeout?: number }): Promise<string | null> {
    return this.locator(selector).getAttribute(name, options);
  }

  async getValue(selector: string, options?: { timeout?: number }): Promise<string> {
    return this.locator(selector).inputValue(options);
  }

  async isVisible(selector: string, options?: { timeout?: number }): Promise<boolean> {
    try {
      await this.locator(selector).waitFor({ state: 'visible', timeout: options?.timeout || 5000 });
      return true;
    } catch {
      return false;
    }
  }

  async isHidden(selector: string, options?: { timeout?: number }): Promise<boolean> {
    try {
      await this.locator(selector).waitFor({ state: 'hidden', timeout: options?.timeout || 5000 });
      return true;
    } catch {
      return false;
    }
  }

  async isEnabled(selector: string, options?: { timeout?: number }): Promise<boolean> {
    return this.locator(selector).isEnabled(options);
  }

  async isDisabled(selector: string, options?: { timeout?: number }): Promise<boolean> {
    return this.locator(selector).isDisabled(options);
  }

  async isChecked(selector: string, options?: { timeout?: number }): Promise<boolean> {
    return this.locator(selector).isChecked(options);
  }

  async waitForSelector(selector: string, options?: WaitOptions): Promise<void> {
    await this.locator(selector).first().waitFor({
      state: options?.state || 'visible',
      timeout: options?.timeout
    });
  }

  async waitForURL(url: string | RegExp, options?: { timeout?: number }): Promise<void> {
    await this.page.waitForURL(url, options);
  }

  async waitForLoadState(state?: 'load' | 'domcontentloaded' | 'networkidle', options?: { timeout?: number }): Promise<void> {
    await this.page.waitForLoadState(state, options);
  }

  async hover(selector: string, options?: { timeout?: number; force?: boolean }): Promise<void> {
    const element = this.locator(selector);
    await element.waitFor({ state: 'visible', timeout: options?.timeout });
    await element.hover(options);
  }

  async focus(selector: string, options?: { timeout?: number }): Promise<void> {
    await this.locator(selector).focus(options);
  }

  async scrollIntoView(selector: string, options?: { timeout?: number }): Promise<void> {
    await this.locator(selector).scrollIntoViewIfNeeded(options);
  }

  async getCount(selector: string): Promise<number> {
    return this.locator(selector).count();
  }

  async screenshot(options?: { path?: string; fullPage?: boolean }): Promise<Buffer> {
    return this.page.screenshot(options);
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }

  async getURL(): Promise<string> {
    return this.page.url();
  }

  async verifyElementVisible(selector: string, timeout?: number): Promise<void> {
    await expect(this.locator(selector)).toBeVisible({ timeout });
  }

  async verifyElementHidden(selector: string, timeout?: number): Promise<void> {
    await expect(this.locator(selector)).toBeHidden({ timeout });
  }

  async verifyText(selector: string, expectedText: string | RegExp, timeout?: number): Promise<void> {
    await expect(this.locator(selector)).toHaveText(expectedText, { timeout });
  }

  async verifyValue(selector: string, expectedValue: string | RegExp, timeout?: number): Promise<void> {
    await expect(this.locator(selector)).toHaveValue(expectedValue, { timeout });
  }
}

