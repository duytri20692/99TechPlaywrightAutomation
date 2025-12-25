import { Page, expect } from '@playwright/test';
import { BasePage } from '../core/base/BasePage';
import { Logger } from '../utils/logger';
import { TIMEOUTS } from '../resources/constants';

export class CartPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // ===== Locators =====
  private readonly locators = {
    cartMenu: '#cartur',
    cartTable: '#tbodyid',
    cartItem: (productName: string) => `td:has-text("${productName}")`,
    deleteButton: (productName: string) => `tr:has-text("${productName}") a:has-text("Delete")`,
    placeOrderBtn: 'button:has-text("Place Order")',
    purchaseBtn: 'button:has-text("Purchase")',
    totalPrice: '#totalp',
    cartModal: '#orderModal',
    nameInput: '#name',
    countryInput: '#country',
    cityInput: '#city',
    cardInput: '#card',
    monthInput: '#month',
    yearInput: '#year',
    closeModalBtn: '#orderModal .close',
    successMessage: '.sa-success'
  };

  // ===== Actions =====
  
  /**
   * Open the shopping cart
   */
  async openCart(): Promise<void> {
    await this.click(this.locators.cartMenu);
    // Wait for page to load - don't wait for tbody as it's hidden when cart is empty
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info('Cart opened successfully');
  }

  /**
   * Click place order button to open order modal
   */
  async placeOrder(): Promise<void> {
    await this.click(this.locators.placeOrderBtn);
    await this.waitForSelector(this.locators.cartModal, { state: 'visible', timeout: TIMEOUTS.SHORT });
    Logger.info('Place order modal opened');
  }

  /**
   * Fill order form with customer details
   */
  async fillOrderForm(orderDetails: {
    name: string;
    country: string;
    city: string;
    card: string;
    month: string;
    year: string;
  }): Promise<void> {
    await this.fill(this.locators.nameInput, orderDetails.name);
    await this.fill(this.locators.countryInput, orderDetails.country);
    await this.fill(this.locators.cityInput, orderDetails.city);
    await this.fill(this.locators.cardInput, orderDetails.card);
    await this.fill(this.locators.monthInput, orderDetails.month);
    await this.fill(this.locators.yearInput, orderDetails.year);
    Logger.info(`Order form filled for customer: ${orderDetails.name}`);
  }

  /**
   * Complete the purchase
   */
  async purchase(): Promise<void> {
    await this.click(this.locators.purchaseBtn);
    await this.waitForSelector(this.locators.successMessage, { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    Logger.info('Purchase completed successfully');
  }

  /**
   * Complete entire checkout process
   */
  async completeCheckout(orderDetails: {
    name: string;
    country: string;
    city: string;
    card: string;
    month: string;
    year: string;
  }): Promise<void> {
    await this.placeOrder();
    await this.fillOrderForm(orderDetails);
    await this.purchase();
    Logger.info('Checkout process completed');
  }

  /**
   * Get the total price displayed in cart
   */
  async getTotalPrice(): Promise<number> {
    const priceText = await this.getText(this.locators.totalPrice);
    const price = Number(priceText);
    Logger.info(`Cart total price: ${price}`);
    return price;
  }

  /**
   * Get count of items in cart
   */
  async getCartItemCount(): Promise<number> {
    const count = await this.page.locator(`${this.locators.cartTable} tr`).count();
    Logger.info(`Cart items count: ${count}`);
    return count;
  }

  /**
   * Remove a specific item from cart
   */
  async removeItem(productName: string): Promise<void> {
    await this.click(this.locators.deleteButton(productName));
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info(`Removed product from cart: ${productName}`);
  }

  /**
   * Check if cart is empty
   */
  async isCartEmpty(): Promise<boolean> {
    const count = await this.getCartItemCount();
    return count === 0;
  }

  /**
   * Clear all items from cart
   */
  async clearCart(): Promise<void> {
    const items = await this.page.locator(`${this.locators.cartTable} tr`).all();
    
    for (const item of items) {
      const deleteBtn = item.locator('a:has-text("Delete")');
      if (await deleteBtn.isVisible()) {
        await deleteBtn.click();
        await this.page.waitForTimeout(TIMEOUTS.ANIMATION);
      }
    }
    
    Logger.info('Cart cleared');
  }

  /**
   * Get list of all product names in cart
   */
  async getCartProductNames(): Promise<string[]> {
    const rows = await this.page.locator(`${this.locators.cartTable} tr`).all();
    const productNames: string[] = [];
    
    for (const row of rows) {
      const nameCell = row.locator('td').nth(1);
      const name = await nameCell.textContent();
      if (name) {
        productNames.push(name.trim());
      }
    }
    
    Logger.info(`Products in cart: ${productNames.join(', ')}`);
    return productNames;
  }

  // ===== Assertions =====
  
  /**
   * Verify the total price matches expected value
   */
  async verifyTotalPrice(expected: number): Promise<void> {
    await expect(this.page.locator(this.locators.totalPrice)).toHaveText(
      expected.toString(),
      { timeout: TIMEOUTS.SHORT }
    );
    Logger.info(`Total price verified: ${expected}`);
  }

  /**
   * Verify a specific item is visible in cart
   */
  async verifyItemVisible(name: string): Promise<void> {
    await expect(this.page.locator(this.locators.cartItem(name))).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    Logger.info(`Product verified in cart: ${name}`);
  }

  /**
   * Verify a specific item is not in cart
   */
  async verifyItemNotVisible(name: string): Promise<void> {
    await expect(this.page.locator(this.locators.cartItem(name))).not.toBeVisible({ timeout: TIMEOUTS.SHORT });
    Logger.info(`Product verified not in cart: ${name}`);
  }

  /**
   * Verify cart has specific number of items
   */
  async verifyCartItemCount(expectedCount: number): Promise<void> {
    const actualCount = await this.getCartItemCount();
    expect(actualCount).toBe(expectedCount);
    Logger.info(`Cart item count verified: ${expectedCount}`);
  }

  /**
   * Verify cart is empty
   */
  async verifyCartEmpty(): Promise<void> {
    const isEmpty = await this.isCartEmpty();
    expect(isEmpty).toBe(true);
    Logger.info('Cart verified as empty');
  }

  /**
   * Verify purchase success message is displayed
   */
  async verifyPurchaseSuccess(): Promise<void> {
    await expect(this.page.locator(this.locators.successMessage)).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    Logger.info('Purchase success message verified');
  }
}
