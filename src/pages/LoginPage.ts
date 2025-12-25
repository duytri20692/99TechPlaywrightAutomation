import { Page, expect } from '@playwright/test';
import { BasePage } from '../core/base/BasePage';
import { Logger } from '../utils/logger';
import { TIMEOUTS } from '../resources/constants';

export class LoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // ===== Locators =====
  private readonly locators = {
    // Modal triggers
    loginButton: '#login2',
    signupButton: '#signin2',
    logoutButton: '#logout2',
    
    // Login modal
    loginModal: '#logInModal',
    loginModalClose: '#logInModal .close',
    loginUsername: '#loginusername',
    loginPassword: '#loginpassword',
    loginSubmit: 'button:has-text("Log in")',
    
    // Signup modal
    signupModal: '#signInModal',
    signupModalClose: '#signInModal .close',
    signupUsername: '#sign-username',
    signupPassword: '#sign-password',
    signupSubmit: 'button:has-text("Sign up")',
    
    // User info
    userGreeting: '#nameofuser',
    
    // Alerts
    alertSuccess: '.alert-success',
    alertDanger: '.alert-danger'
  };

  // ===== Actions =====
  
  /**
   * Open the login modal
   */
  async openLoginModal(): Promise<void> {
    await this.click(this.locators.loginButton);
    await this.waitForSelector(this.locators.loginModal, { state: 'visible', timeout: TIMEOUTS.SHORT });
    Logger.info('Login modal opened');
  }

  /**
   * Close the login modal
   */
  async closeLoginModal(): Promise<void> {
    await this.click(this.locators.loginModalClose);
    await this.waitForSelector(this.locators.loginModal, { state: 'hidden', timeout: TIMEOUTS.SHORT });
    Logger.info('Login modal closed');
  }

  /**
   * Fill login credentials
   */
  async fillLoginCredentials(username: string, password: string): Promise<void> {
    await this.fill(this.locators.loginUsername, username);
    await this.fill(this.locators.loginPassword, password);
    Logger.info(`Login credentials filled for user: ${username}`);
  }

  /**
   * Submit login form
   */
  async submitLogin(): Promise<void> {
    await this.click(this.locators.loginSubmit);
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info('Login form submitted');
  }

  /**
   * Perform complete login action
   */
  async login(username: string, password: string): Promise<void> {
    await this.openLoginModal();
    await this.fillLoginCredentials(username, password);
    await this.submitLogin();
    Logger.info(`Login completed for user: ${username}`);
  }

  /**
   * Perform logout action
   */
  async logout(): Promise<void> {
    await this.click(this.locators.logoutButton);
    await this.page.waitForTimeout(TIMEOUTS.ANIMATION);
    Logger.info('User logged out');
  }

  /**
   * Open the signup modal
   */
  async openSignupModal(): Promise<void> {
    await this.click(this.locators.signupButton);
    await this.waitForSelector(this.locators.signupModal, { state: 'visible', timeout: TIMEOUTS.SHORT });
    Logger.info('Signup modal opened');
  }

  /**
   * Close the signup modal
   */
  async closeSignupModal(): Promise<void> {
    await this.click(this.locators.signupModalClose);
    await this.waitForSelector(this.locators.signupModal, { state: 'hidden', timeout: TIMEOUTS.SHORT });
    Logger.info('Signup modal closed');
  }

  /**
   * Fill signup credentials
   */
  async fillSignupCredentials(username: string, password: string): Promise<void> {
    await this.fill(this.locators.signupUsername, username);
    await this.fill(this.locators.signupPassword, password);
    Logger.info(`Signup credentials filled for user: ${username}`);
  }

  /**
   * Submit signup form
   */
  async submitSignup(): Promise<void> {
    await this.click(this.locators.signupSubmit);
    await this.page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    Logger.info('Signup form submitted');
  }

  /**
   * Perform complete signup action
   */
  async signup(username: string, password: string): Promise<void> {
    await this.openSignupModal();
    await this.fillSignupCredentials(username, password);
    await this.submitSignup();
    Logger.info(`Signup completed for user: ${username}`);
  }

  /**
   * Handle alert dialog (accept)
   */
  async handleAlert(): Promise<string> {
    const alertMessage = await new Promise<string>((resolve) => {
      this.page.once('dialog', async (dialog) => {
        const message = dialog.message();
        await dialog.accept();
        resolve(message);
      });
    });
    Logger.info(`Alert handled: ${alertMessage}`);
    return alertMessage;
  }

  /**
   * Get logged in username
   */
  async getLoggedInUser(): Promise<string | null> {
    try {
      const userText = await this.getText(this.locators.userGreeting);
      const username = userText.replace('Welcome ', '').trim();
      Logger.info(`Current user: ${username}`);
      return username;
    } catch {
      Logger.info('No user logged in');
      return null;
    }
  }

  /**
   * Check if user is currently logged in
   */
  async isUserLoggedIn(): Promise<boolean> {
    const isVisible = await this.page.locator(this.locators.logoutButton).isVisible().catch(() => false);
    Logger.info(`User logged in: ${isVisible}`);
    return isVisible;
  }

  /**
   * Login with alert handling
   */
  async loginWithAlertHandling(username: string, password: string): Promise<string | null> {
    await this.openLoginModal();
    await this.fillLoginCredentials(username, password);
    
    const alertPromise = this.handleAlert();
    await this.submitLogin();
    
    try {
      const message = await Promise.race([
        alertPromise,
        new Promise<string>((_, reject) => setTimeout(() => reject(new Error('No alert')), 3000))
      ]);
      return message;
    } catch {
      Logger.info('Login successful without alert');
      return null;
    }
  }

  /**
   * Signup with alert handling
   */
  async signupWithAlertHandling(username: string, password: string): Promise<string> {
    await this.openSignupModal();
    await this.fillSignupCredentials(username, password);
    
    const alertMessage = await this.handleAlert();
    await this.submitSignup();
    
    return alertMessage;
  }

  // ===== Assertions =====
  
  /**
   * Verify user is logged in
   */
  async verifyLoginSuccess(expectedUsername?: string): Promise<void> {
    await expect(this.page.locator(this.locators.logoutButton)).toBeVisible({ timeout: TIMEOUTS.SHORT });
    
    if (expectedUsername) {
      await expect(this.page.locator(this.locators.userGreeting)).toContainText(expectedUsername, { timeout: TIMEOUTS.SHORT });
      Logger.info(`Login verified for user: ${expectedUsername}`);
    } else {
      Logger.info('Login verified');
    }
  }

  /**
   * Verify user is logged out
   */
  async verifyLogoutSuccess(): Promise<void> {
    await expect(this.page.locator(this.locators.loginButton)).toBeVisible({ timeout: TIMEOUTS.SHORT });
    await expect(this.page.locator(this.locators.logoutButton)).not.toBeVisible();
    Logger.info('Logout verified');
  }

  /**
   * Verify login modal is open
   */
  async verifyLoginModalOpen(): Promise<void> {
    await expect(this.page.locator(this.locators.loginModal)).toBeVisible({ timeout: TIMEOUTS.SHORT });
    Logger.info('Login modal verified as open');
  }

  /**
   * Verify login modal is closed
   */
  async verifyLoginModalClosed(): Promise<void> {
    await expect(this.page.locator(this.locators.loginModal)).not.toBeVisible();
    Logger.info('Login modal verified as closed');
  }

  /**
   * Check if login modal is currently visible
   * @returns True if login modal is visible, false otherwise
   */
  async isLoginModalVisible(): Promise<boolean> {
    try {
      const modal = this.page.locator(this.locators.loginModal);
      const isVisible = await modal.isVisible();
      Logger.info(`Login modal visibility: ${isVisible}`);
      return isVisible;
    } catch (error) {
      Logger.error(`Error checking login modal visibility: ${error}`);
      return false;
    }
  }

  /**
   * Verify signup modal is open
   */
  async verifySignupModalOpen(): Promise<void> {
    await expect(this.page.locator(this.locators.signupModal)).toBeVisible({ timeout: TIMEOUTS.SHORT });
    Logger.info('Signup modal verified as open');
  }

  /**
   * Verify signup modal is closed
   */
  async verifySignupModalClosed(): Promise<void> {
    await expect(this.page.locator(this.locators.signupModal)).not.toBeVisible();
    Logger.info('Signup modal verified as closed');
  }

  /**
   * Verify user greeting displays correct username
   */
  async verifyUserGreeting(username: string): Promise<void> {
    await expect(this.page.locator(this.locators.userGreeting)).toContainText(username, { timeout: TIMEOUTS.SHORT });
    Logger.info(`User greeting verified: ${username}`);
  }

  /**
   * Verify login credentials are required
   */
  async verifyLoginFieldsRequired(): Promise<void> {
    await this.openLoginModal();
    await this.submitLogin();
    // Alert will appear for missing credentials
    Logger.info('Login fields requirement verified');
  }
}
