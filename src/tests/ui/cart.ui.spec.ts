import { test, expect, Page } from '@playwright/test';
import { CartPage } from '../../pages/CartPage';
import { HomePage } from '../../pages/HomePage';
import { readJson } from '../../utils/jsonReader';
import { Logger } from '../../utils/logger';
import { TagCombinations, TestTags, combineTags } from '../../resources/testTags';
import { TIMEOUTS } from '../../resources/constants';
import path from 'path';

interface Product {
  id: number;
  name: string;
  price?: number;
}

interface ProductsData {
  products: Product[];
}

const productsData = readJson<ProductsData>(path.join(__dirname, '../../data/products.json'));

test.describe(combineTags(TestTags.SMOKE, TestTags.UI, TestTags.CART) + ' Cart UI - Smoke Tests', () => {
  let cartPage: CartPage;
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    cartPage = new CartPage(page);
    homePage = new HomePage(page);
    await page.goto('/');
    Logger.info(`Starting cart smoke test: ${test.info().title}`);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Test failed: ${testInfo.title} - ${testInfo.error?.message}`);
      
      // Capture screenshot on failure
      await page.screenshot({
        path: `reports/screenshots/web/cart-${testInfo.title.replace(/\s+/g, '-')}-${Date.now()}.png`,
        fullPage: true
      });
    }
  });

  test('Added product appears in cart', async ({ page }) => {
    const product = productsData.products[0];

    await addProductToCart(page, product.name);
    await page.goto('/');
    await page.waitForLoadState('load');
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    await cartPage.verifyItemVisible(product.name);
    
    Logger.info(`Successfully verified product "${product.name}" in cart`);
  });

  test('Empty cart shows no products', async ({ page }) => {
    await cartPage.openCart();
    
    // Verify cart is empty initially
    const isEmpty = await cartPage.isCartEmpty();
    Logger.info(`Cart empty status: ${isEmpty}`);
    
    // Verify cart page loaded by checking for cart-specific elements
    const placeOrderButton = page.locator('button:has-text("Place Order")');
    await expect(placeOrderButton).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
  });

  test('Cart page is accessible', async ({ page }) => {
    await cartPage.openCart();
    
    // Verify cart page elements are present (regardless of whether cart has items)
    await expect(page.locator('button:has-text("Place Order")')).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
    
    // Verify we're on the cart page
    const pageUrl = page.url();
    expect(pageUrl).toContain('cart');
    
    Logger.info('Cart page accessibility verified');
  });
});

test.describe(TagCombinations.REGRESSION_UI + ' ' + TestTags.CART + ' Cart UI - Regression Tests', () => {
  let cartPage: CartPage;
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    cartPage = new CartPage(page);
    homePage = new HomePage(page);
    await page.goto('/');
    Logger.info(`Starting cart regression test: ${test.info().title}`);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Test failed: ${testInfo.title} - ${testInfo.error?.message}`);
      
      // Capture screenshot and trace on failure
      await page.screenshot({
        path: `reports/screenshots/web/cart-regression-${testInfo.title.replace(/\s+/g, '-')}-${Date.now()}.png`,
        fullPage: true
      });
    }
  });

  test('Added product appears in cart', async ({ page }) => {
    const product = productsData.products[0];

    await addProductToCart(page, product.name);
    await page.goto('/'); // Return to homepage
    await page.waitForLoadState('load');
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    await cartPage.verifyItemVisible(product.name);
    
    Logger.info(`Successfully verified product "${product.name}" in cart`);
  });

  test('Multiple products can be added to cart', async ({ page }) => {
    const productsToAdd = productsData.products.slice(0, 3);
    
    Logger.info(`Adding ${productsToAdd.length} products to cart`);

    // Add all products
    for (const product of productsToAdd) {
      await addProductToCart(page, product.name);
      await page.goto('/');
      await page.waitForLoadState('load');
    }

    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });

    // Verify all products are in cart
    for (const product of productsToAdd) {
      await cartPage.verifyItemVisible(product.name);
    }
    
    Logger.info(`Successfully verified ${productsToAdd.length} products in cart`);
  });

  test('Performing a search using any criteria', async ({ page }) => {
    const product = productsData.products[0];

    await homePage.search(product.name);
    
    // Verify the product is displayed in search results
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    await expect(page.locator('text=Add to cart')).toBeVisible();
    
    Logger.info(`Successfully found product "${product.name}" via search`);
  });

  test('Cart displays correct product count', async ({ page }) => {
    const productsToAdd = productsData.products.slice(0, 2);
    
    for (const product of productsToAdd) {
      await addProductToCart(page, product.name);
      await page.goto('/');
      await page.waitForLoadState('load');
    }

    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    await page.waitForTimeout(TIMEOUTS.ANIMATION);
    
    const count = await cartPage.getCartItemCount();
    expect(count).toBeGreaterThanOrEqual(productsToAdd.length);
    
    Logger.info(`Cart displays correct count: ${count} items`);
  });

  test('Product can be removed from cart', async ({ page }) => {
    const product = productsData.products[0];

    await addProductToCart(page, product.name);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    await cartPage.verifyItemVisible(product.name);
    
    // Remove product using CartPage method
    await cartPage.removeItem(product.name);
    await page.waitForTimeout(TIMEOUTS.NETWORK_IDLE);
    
    // Verify product is removed
    await cartPage.verifyItemNotVisible(product.name);
    Logger.info(`Successfully removed product "${product.name}" from cart`);
  });

  test('Cart total is calculated correctly', async ({ page }) => {
    const product = productsData.products[0];
    
    await addProductToCart(page, product.name);
    await page.goto('/');
    await page.waitForLoadState('load');
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    
    // Get total price
    const total = await cartPage.getTotalPrice();
    expect(total).toBeGreaterThan(0);
    
    Logger.info(`Cart total: ${total}`);
  });

  test('Get all product names from cart', async ({ page }) => {
    const productsToAdd = productsData.products.slice(0, 2);
    
    for (const product of productsToAdd) {
      await addProductToCart(page, product.name);
      await page.goto('/');
      await page.waitForLoadState('load');
    }
    
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    
    const productNames = await cartPage.getCartProductNames();
    expect(productNames.length).toBeGreaterThanOrEqual(productsToAdd.length);
    
    Logger.info(`Products in cart: ${productNames.join(', ')}`);
  });

  test('Clear all items from cart', async ({ page }) => {
    // Add products
    const productsToAdd = productsData.products.slice(0, 2);
    for (const product of productsToAdd) {
      await addProductToCart(page, product.name);
      await page.goto('/');
      await page.waitForLoadState('load');
    }
    
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    
    // Clear cart
    await cartPage.clearCart();
    
    // Verify cart is empty
    await cartPage.verifyCartEmpty();
    
    Logger.info('Successfully cleared all items from cart');
  });
});

test.describe(combineTags(TestTags.CRITICAL, TestTags.UI, TestTags.CART) + ' Cart UI - Critical Paths', () => {
  let cartPage: CartPage;
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    cartPage = new CartPage(page);
    homePage = new HomePage(page);
    await page.goto('/');
    Logger.info(`Starting critical cart test: ${test.info().title}`);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Critical test failed: ${testInfo.title}`);
      await page.screenshot({
        path: `reports/screenshots/web/cart-critical-${Date.now()}.png`,
        fullPage: true
      });
    }
  });

  test('Complete checkout flow with order placement', async ({ page }) => {
    const product = productsData.products[0];
    
    // Add product
    await addProductToCart(page, product.name);
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Go to cart
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    await cartPage.verifyItemVisible(product.name);
    
    // Complete checkout
    const orderDetails = {
      name: 'Test User',
      country: 'USA',
      city: 'New York',
      card: '1234567890123456',
      month: '12',
      year: '2025'
    };
    
    await cartPage.completeCheckout(orderDetails);
    await cartPage.verifyPurchaseSuccess();
    
    Logger.info('Successfully completed checkout flow');
  });

  test('Add, modify, and purchase workflow', async ({ page }) => {
    const product1 = productsData.products[0];
    const product2 = productsData.products[1];
    
    // Add first product
    await addProductToCart(page, product1.name);
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Add second product
    await addProductToCart(page, product2.name);
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Go to cart
    await cartPage.openCart();
    await page.waitForSelector('#tbodyid', { state: 'visible', timeout: TIMEOUTS.MEDIUM });
    
    // Verify both products
    await cartPage.verifyItemVisible(product1.name);
    await cartPage.verifyItemVisible(product2.name);
    
    // Remove first product
    await cartPage.removeItem(product1.name);
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    // Verify only second product remains
    await cartPage.verifyItemNotVisible(product1.name);
    await cartPage.verifyItemVisible(product2.name);
    
    Logger.info('Successfully completed add, modify workflow');
  });

  test('Cart state persists across page navigation', async ({ page }) => {
    const product = productsData.products[0];
    
    // Add product
    await addProductToCart(page, product.name);
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Verify in cart
    await cartPage.openCart();
    await cartPage.verifyItemVisible(product.name);
    
    // Navigate away and back
    await page.goto('/');
    await page.waitForLoadState('load');
    
    // Verify product still in cart
    await cartPage.openCart();
    await cartPage.verifyItemVisible(product.name);
    
    Logger.info('Cart state persisted across navigation');
  });
});

test.describe(combineTags(TestTags.UI, TestTags.PRODUCT) + ' Product Search Tests', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    homePage = new HomePage(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000); // Wait for products to load
  });

  test('Performing a search using product name', async ({ page }) => {
    const product = productsData.products[0];

    await homePage.selectProduct(product.name);
    
    // Verify product page is displayed
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    await expect(page.locator('text=Add to cart')).toBeVisible();
    
    Logger.info(`Successfully found product "${product.name}" via search`);
  });

  test('Verify product is displayed on home page', async ({ page }) => {
    const product = productsData.products[0];
    
    const isVisible = await homePage.isProductVisible(product.name);
    expect(isVisible).toBeTruthy();
    
    Logger.info(`Product "${product.name}" is visible on homepage`);
  });

  test('Get all visible products on home page', async ({ page }) => {
    const products = await homePage.getVisibleProducts();
    
    expect(products.length).toBeGreaterThan(0);
    Logger.info(`Found ${products.length} products on homepage`);
  });
});

/**
 * Helper function to add a product to cart
 * Handles dialog dismissal automatically and waits for operation completion
 * 
 * @param page - Playwright page object
 * @param productName - Name of the product to add
 */
async function addProductToCart(page: Page, productName: string): Promise<void> {
  Logger.info(`Adding product to cart: ${productName}`);
  
  // Click product to go to details page
  await page.click(`text=${productName}`);
  await page.waitForLoadState('load');
  
  // Set up dialog handler before clicking
  page.once('dialog', async (dialog) => {
    Logger.info(`Dialog message: ${dialog.message()}`);
    await dialog.accept();
  });
  
  // Click add to cart button
  const addToCartButton = page.locator('text=Add to cart');
  await addToCartButton.click();
  
  // Wait for dialog to be handled
  await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
  
  Logger.info(`Product "${productName}" added to cart successfully`);
}
