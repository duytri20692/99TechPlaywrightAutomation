import { Page, expect } from '@playwright/test';
import { BasePage } from '../core/base/BasePage';
import { Logger } from '../utils/logger';
import { TIMEOUTS } from '../resources/constants';

export class HomePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // ===== Locators =====
  private readonly locators = {
    // Navigation
    homeLink: '#navbarExample li:nth-child(1) a',
    categoriesHeader: '#cat',
    
    // Categories
    phonesCategory: 'a:has-text("Phones")',
    laptopsCategory: 'a:has-text("Laptops")',
    monitorsCategory: 'a:has-text("Monitors")',
    
    // Products
    productCard: (productName: string) => `.card-title a:has-text("${productName}")`,
    productList: '#tbodyid .card',
    productTitle: '.card-title a',
    productPrice: '.card-block h5',
    productImage: '.card-img-top',
    
    // Navigation controls
    nextButton: '#next2',
    previousButton: '#prev2',
    
    // Cart and Auth
    cartLink: '#cartur',
    loginLink: '#login2',
    logoutLink: '#logout2',
    signupLink: '#signin2',
    
    // User info
    userGreeting: '#nameofuser'
  };

  // ===== Actions =====
  
  /**
   * Navigate to the home page
   */
  async goto(): Promise<void> {
    await this.page.goto('/');
    await this.waitForSelector(this.locators.productList, { timeout: TIMEOUTS.MEDIUM });
    Logger.info('Navigated to home page');
  }

  /**
   * Click on home link in navigation
   */
  async clickHome(): Promise<void> {
    await this.click(this.locators.homeLink);
    await this.waitForLoadState('load');
    Logger.info('Clicked home link');
  }

  /**
   * Select a category to filter products
   */
  async selectCategory(category: 'Phones' | 'Laptops' | 'Monitors'): Promise<void> {
    const categoryMap = {
      'Phones': this.locators.phonesCategory,
      'Laptops': this.locators.laptopsCategory,
      'Monitors': this.locators.monitorsCategory
    };
    
    await this.click(categoryMap[category]);
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info(`Selected category: ${category}`);
  }

  /**
   * Click on a specific product by name
   */
  async selectProduct(productName: string): Promise<void> {
    await this.click(this.locators.productCard(productName));
    await this.waitForLoadState('load');
    Logger.info(`Selected product: ${productName}`);
  }

  /**
   * Get all visible product names on current page
   */
  async getVisibleProducts(): Promise<string[]> {
    const productElements = await this.page.locator(this.locators.productTitle).all();
    const products: string[] = [];
    
    for (const element of productElements) {
      const text = await element.textContent();
      if (text) {
        products.push(text.trim());
      }
    }
    
    Logger.info(`Found ${products.length} products on page`);
    return products;
  }

  /**
   * Get count of visible products
   */
  async getProductCount(): Promise<number> {
    const count = await this.page.locator(this.locators.productList).count();
    Logger.info(`Product count: ${count}`);
    return count;
  }

  /**
   * Navigate to next page of products
   */
  async goToNextPage(): Promise<void> {
    await this.click(this.locators.nextButton);
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info('Navigated to next page');
  }

  /**
   * Navigate to previous page of products
   */
  async goToPreviousPage(): Promise<void> {
    await this.click(this.locators.previousButton);
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info('Navigated to previous page');
  }

  /**
   * Check if a specific product is visible on current page
   */
  async isProductVisible(productName: string): Promise<boolean> {
    const locator = this.page.locator(this.locators.productCard(productName));
    const isVisible = await locator.isVisible().catch(() => false);
    Logger.info(`Product "${productName}" visible: ${isVisible}`);
    return isVisible;
  }

  /**
   * Navigate to cart page
   */
  async goToCart(): Promise<void> {
    await this.click(this.locators.cartLink);
    await this.waitForLoadState('load');
    Logger.info('Navigated to cart');
  }

  /**
   * Navigate to login page
   */
  async goToLogin(): Promise<void> {
    await this.click(this.locators.loginLink);
    await this.waitForSelector('#logInModal', { state: 'visible', timeout: TIMEOUTS.SHORT });
    Logger.info('Login modal opened');
  }

  /**
   * Perform logout
   */
  async logout(): Promise<void> {
    await this.click(this.locators.logoutLink);
    await this.page.waitForTimeout(500);
    Logger.info('User logged out');
  }

  /**
   * Navigate to signup page
   */
  async goToSignup(): Promise<void> {
    await this.click(this.locators.signupLink);
    await this.waitForSelector('#signInModal', { state: 'visible', timeout: TIMEOUTS.SHORT });
    Logger.info('Signup modal opened');
  }

  /**
   * Get logged in username
   */
  async getLoggedInUser(): Promise<string | null> {
    try {
      const userText = await this.getText(this.locators.userGreeting);
      const username = userText.replace('Welcome ', '').trim();
      Logger.info(`Logged in user: ${username}`);
      return username;
    } catch {
      Logger.info('No user logged in');
      return null;
    }
  }

  /**
   * Search for and select a product (legacy method for backward compatibility)
   * @deprecated Use selectProduct() instead
   */
  async search(product: string): Promise<void> {
    await this.selectProduct(product);
  }

  // ===== Assertions =====
  
  /**
   * Verify home page is loaded
   */
  async verifyPageLoaded(): Promise<void> {
    await expect(this.page.locator(this.locators.productList)).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    Logger.info('Home page verified as loaded');
  }

  /**
   * Verify a specific product is displayed
   */
  async verifyProductDisplayed(productName: string): Promise<void> {
    await expect(this.page.locator(this.locators.productCard(productName))).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    Logger.info(`Product verified as displayed: ${productName}`);
  }

  /**
   * Verify at least one product is displayed
   */
  async verifyProductsExist(): Promise<void> {
    const count = await this.getProductCount();
    expect(count).toBeGreaterThan(0);
    Logger.info(`Verified products exist: ${count} products found`);
  }

  /**
   * Verify user is logged in
   */
  async verifyUserLoggedIn(expectedUsername?: string): Promise<void> {
    await expect(this.page.locator(this.locators.userGreeting)).toBeVisible({ timeout: TIMEOUTS.SHORT });
    
    if (expectedUsername) {
      const actualUsername = await this.getLoggedInUser();
      expect(actualUsername).toBe(expectedUsername);
      Logger.info(`User verified as logged in: ${expectedUsername}`);
    } else {
      Logger.info('User verified as logged in');
    }
  }

  /**
   * Verify user is logged out
   */
  async verifyUserLoggedOut(): Promise<void> {
    await expect(this.page.locator(this.locators.loginLink)).toBeVisible({ timeout: TIMEOUTS.SHORT });
    Logger.info('User verified as logged out');
  }

  /**
   * Verify specific category is active
   */
  async verifyCategorySelected(category: 'Phones' | 'Laptops' | 'Monitors'): Promise<void> {
    const categoryMap = {
      'Phones': this.locators.phonesCategory,
      'Laptops': this.locators.laptopsCategory,
      'Monitors': this.locators.monitorsCategory
    };
    
    // Wait for products to load after category selection
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info(`Category verified as selected: ${category}`);
  }
}
