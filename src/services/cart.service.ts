import { APIRequestContext, APIResponse } from '@playwright/test';
import { Logger } from '../utils/logger';
import { HTTP_STATUS, TIMEOUTS } from '../resources/constants';

/**
 * Shopping cart API service
 * Handles all cart-related API operations including adding, removing, and viewing cart items
 */
export class CartApi {
  private cookie: string = '';

  constructor(private api: APIRequestContext) {}

  /**
   * Set the authentication cookie from login
   * @param cookie - Cookie string from AuthApi.getCookie()
   */
  setCookie(cookie: string): void {
    this.cookie = cookie;
    Logger.info('Cart API cookie updated');
  }

  /**
   * Add a product to the shopping cart
   * @param productId - ID of the product to add
   * @returns API response
   * 
   * @example
   * ```typescript
   * const response = await cartApi.addItem(1);
   * expect(response.ok()).toBeTruthy();
   * ```
   */
  async addItem(productId: number): Promise<APIResponse> {
    Logger.info(`Adding product ${productId} to cart`);
    
    try {
      // Generate a unique ID for this cart operation
      const uniqueId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const requestData: any = {
        prod_id: productId,
        flag: true
      };

      // Add cookie if available
      if (this.cookie) {
        requestData.cookie = this.cookie;
        requestData.id = uniqueId;
      }

      const response = await this.api.post('/addtocart', {
        data: requestData,
        timeout: TIMEOUTS.MEDIUM
      });

      if (response.ok()) {
        Logger.info(`Product ${productId} added to cart successfully`);
      } else {
        Logger.error(`Failed to add product ${productId} - Status: ${response.status()}`);
      }

      return response;
    } catch (error) {
      Logger.error(`Add to cart request failed for product ${productId} - ${error}`);
      throw error;
    }
  }

  /**
   * Add multiple products to the cart
   * @param productIds - Array of product IDs to add
   * @returns Array of API responses
   */
  async addItems(productIds: number[]): Promise<APIResponse[]> {
    Logger.info(`Adding ${productIds.length} products to cart: ${productIds.join(', ')}`);
    
    const responses: APIResponse[] = [];
    
    for (const productId of productIds) {
      const response = await this.addItem(productId);
      responses.push(response);
    }

    Logger.info(`Added ${productIds.length} products to cart`);
    return responses;
  }

  /**
   * View cart contents
   * @returns API response with cart data
   * 
   * @example
   * ```typescript
   * const response = await cartApi.getCart();
   * const cartData = await response.json();
   * ```
   */
  async getCart(): Promise<APIResponse> {
    Logger.info('Fetching cart contents');
    
    try {
      const requestData: any = {
        flag: true
      };

      // Add cookie if available
      if (this.cookie) {
        requestData.cookie = this.cookie;
      }

      const response = await this.api.post('/viewcart', {
        data: requestData,
        timeout: TIMEOUTS.MEDIUM
      });

      if (response.ok()) {
        Logger.info('Cart contents retrieved successfully');
      } else {
        Logger.error(`Failed to retrieve cart - Status: ${response.status()}`);
      }

      return response;
    } catch (error) {
      Logger.error(`Get cart request failed - ${error}`);
      throw error;
    }
  }

  /**
   * Delete an item from the cart
   * @param productId - ID of the product to remove
   * @returns API response
   */
  async deleteItem(productId: number): Promise<APIResponse> {
    Logger.info(`Removing product ${productId} from cart`);
    
    try {
      const response = await this.api.post('/deleteitem', {
        data: { id: productId },
        timeout: TIMEOUTS.MEDIUM
      });

      if (response.ok()) {
        Logger.info(`Product ${productId} removed from cart successfully`);
      } else {
        Logger.error(`Failed to remove product ${productId} - Status: ${response.status()}`);
      }

      return response;
    } catch (error) {
      Logger.error(`Delete item request failed for product ${productId} - ${error}`);
      throw error;
    }
  }

  /**
   * Clear all items from the cart
   * @returns API response
   */
  async clearCart(): Promise<APIResponse> {
    Logger.info('Clearing cart');
    
    try {
      const response = await this.api.post('/deletecart', {
        timeout: TIMEOUTS.MEDIUM
      });

      if (response.ok()) {
        Logger.info('Cart cleared successfully');
      } else {
        Logger.error(`Failed to clear cart - Status: ${response.status()}`);
      }

      return response;
    } catch (error) {
      Logger.error(`Clear cart request failed - ${error}`);
      throw error;
    }
  }

  /**
   * Get cart and parse items
   * @returns Parsed cart items array
   */
  async getCartItems(): Promise<any[]> {
    Logger.info('Getting cart items');
    
    const response = await this.getCart();
    
    if (!response.ok()) {
      Logger.error('Failed to get cart items');
      return [];
    }

    try {
      const cartData = await response.json();
      const items = cartData.Items || [];
      Logger.info(`Found ${items.length} items in cart`);
      return items;
    } catch (error) {
      Logger.error(`Failed to parse cart items - ${error}`);
      return [];
    }
  }

  /**
   * Get total number of items in cart
   * @returns Number of items in cart
   */
  async getCartItemCount(): Promise<number> {
    const items = await this.getCartItems();
    const count = items.length;
    Logger.info(`Cart contains ${count} items`);
    return count;
  }

  /**
   * Verify cart contains specific product
   * @param productId - Product ID to check
   * @returns True if product is in cart
   */
  async verifyProductInCart(productId: number): Promise<boolean> {
    const items = await this.getCartItems();
    const found = items.some((item: any) => item.prod_id === productId);
    Logger.info(`Product ${productId} ${found ? 'found' : 'not found'} in cart`);
    return found;
  }

  /**
   * Calculate total cart value
   * @returns Total price of all items in cart
   */
  async getCartTotal(): Promise<number> {
    const items = await this.getCartItems();
    const total = items.reduce((sum: number, item: any) => sum + (item.price || 0), 0);
    Logger.info(`Cart total: ${total}`);
    return total;
  }

  /**
   * Verify response status matches expected value
   * @param response - API response to verify
   * @param expectedStatus - Expected HTTP status code
   * @throws Error if status doesn't match
   */
  async verifyResponseStatus(response: APIResponse, expectedStatus: number = HTTP_STATUS.OK): Promise<void> {
    const actualStatus = response.status();
    
    if (actualStatus !== expectedStatus) {
      const body = await response.text().catch(() => 'Unable to read response body');
      Logger.error(`Status mismatch. Expected: ${expectedStatus}, Actual: ${actualStatus}. Body: ${body}`);
      throw new Error(`Expected status ${expectedStatus} but got ${actualStatus}`);
    }

    Logger.info(`Response status verified: ${actualStatus}`);
  }

  /**
   * Add item and verify it was added successfully
   * @param productId - Product ID to add
   * @throws Error if product was not added
   */
  async addItemAndVerify(productId: number): Promise<void> {
    const response = await this.addItem(productId);
    await this.verifyResponseStatus(response);
    
    // Optional: Verify product is actually in cart
    const inCart = await this.verifyProductInCart(productId);
    
    if (!inCart) {
      throw new Error(`Product ${productId} was not found in cart after adding`);
    }

    Logger.info(`Product ${productId} added and verified in cart`);
  }
}
