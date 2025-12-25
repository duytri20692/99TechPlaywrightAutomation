import { APIRequestContext, APIResponse } from '@playwright/test';
import { Logger } from '../utils/logger';
import { HTTP_STATUS, TIMEOUTS } from '../resources/constants';

/**
 * Authentication API service for user login/logout operations
 * Handles all authentication-related API calls
 */
export class AuthApi {
  private cookie: string = '';

  constructor(private api: APIRequestContext) {}

  /**
   * Get the current authentication cookie
   * @returns Cookie string from last successful login
   */
  getCookie(): string {
    return this.cookie;
  }

  /**
   * Set the authentication cookie
   * @param cookie - Cookie string to set
   */
  setCookie(cookie: string): void {
    this.cookie = cookie;
    Logger.info('Authentication cookie updated');
  }

  /**
   * Login user with credentials
   * @param username - User's username
   * @param password - User's password (can be base64 encoded)
   * @returns API response with authentication token
   * 
   * @example
   * ```typescript
   * const response = await authApi.login('admin', 'YWRtaW4=');
   * const token = await response.text();
   * ```
   */
  async login(username: string, password: string): Promise<APIResponse> {
    Logger.info(`Attempting login for user: ${username}`);
    
    try {
      const response = await this.api.post('/login', {
        data: { username, password },
        timeout: TIMEOUTS.LONG
      });

      if (response.ok()) {
        // Extract cookie from response
        const responseText = await response.text();
        try {
          const responseData = JSON.parse(responseText);
          if (responseData && typeof responseData === 'string') {
            // Response is a string like "Auth_token: cookie_value"
            const cookieMatch = responseData.match(/Auth_token:\s*(.+)/);
            if (cookieMatch && cookieMatch[1]) {
              this.cookie = cookieMatch[1].trim();
              Logger.info(`Login successful for user: ${username}, cookie extracted`);
            }
          }
        } catch (e) {
          // If response is plain text
          const cookieMatch = responseText.match(/Auth_token:\s*(.+)/);
          if (cookieMatch && cookieMatch[1]) {
            this.cookie = cookieMatch[1].trim().replace(/"/g, '');
            Logger.info(`Login successful for user: ${username}, cookie extracted from text`);
          }
        }
        Logger.info(`Login successful for user: ${username}`);
      } else {
        Logger.error(`Login failed for user: ${username} - Status: ${response.status()}`);
      }

      return response;
    } catch (error) {
      Logger.error(`Login request failed for user: ${username} - ${error}`);
      throw error;
    }
  }

  /**
   * Register a new user
   * @param username - Desired username
   * @param password - User's password
   * @returns API response
   */
  async signup(username: string, password: string): Promise<APIResponse> {
    Logger.info(`Attempting signup for user: ${username}`);
    
    try {
      const response = await this.api.post('/signup', {
        data: { username, password },
        timeout: TIMEOUTS.LONG
      });

      if (response.ok()) {
        Logger.info(`Signup successful for user: ${username}`);
      } else {
        Logger.error(`Signup failed for user: ${username} - Status: ${response.status()}`);
      }

      return response;
    } catch (error) {
      Logger.error(`Signup request failed for user: ${username} - ${error}`);
      throw error;
    }
  }

  /**
   * Verify if user is authenticated
   * @returns API response with authentication status
   */
  async checkAuth(): Promise<APIResponse> {
    Logger.info('Checking authentication status');
    
    try {
      const response = await this.api.get('/check', {
        timeout: TIMEOUTS.SHORT
      });

      Logger.info(`Authentication check status: ${response.status()}`);
      return response;
    } catch (error) {
      Logger.error(`Authentication check failed - ${error}`);
      throw error;
    }
  }

  /**
   * Add item to cart (requires authentication)
   * @param productId - Product ID to add
   * @returns API response
   * @deprecated Use CartApi.addItem() instead for cart operations
   */
  async addToCart(productId: number): Promise<APIResponse> {
    Logger.info(`Adding product ${productId} to cart via AuthApi (deprecated)`);
    
    try {
      const response = await this.api.post('/addtocart', {
        data: { id: productId },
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
   * Login and return parsed authentication token
   * @param username - User's username
   * @param password - User's password
   * @returns Parsed authentication token string
   */
  async loginAndGetToken(username: string, password: string): Promise<string> {
    const response = await this.login(username, password);
    
    if (!response.ok()) {
      throw new Error(`Login failed with status: ${response.status()}`);
    }

    const rawResponse = await response.text();
    const normalizedResponse = rawResponse.replace(/"/g, '').trim();
    
    if (!normalizedResponse.includes('Auth_token:')) {
      throw new Error('Invalid authentication response format');
    }

    const token = normalizedResponse.split('Auth_token:')[1]?.trim();
    
    if (!token) {
      throw new Error('Authentication token not found in response');
    }

    Logger.info(`Token retrieved successfully for user: ${username}`);
    return token;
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
   * Parse authentication response and extract token
   * @param response - Raw authentication response text
   * @returns Extracted token string
   */
  parseAuthToken(response: string): string {
    const normalized = response.replace(/"/g, '').trim();
    
    if (!normalized.match(/^Auth_token:\s*.+$/)) {
      throw new Error('Invalid auth token format');
    }

    const token = normalized.split('Auth_token:')[1]?.trim();
    
    if (!token) {
      throw new Error('Token extraction failed');
    }

    return token;
  }
}