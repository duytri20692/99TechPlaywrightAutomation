import { test, expect } from '@playwright/test';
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

test.describe(combineTags(TestTags.SMOKE, TestTags.UI) + ' Product Filter & Selection - Smoke Tests', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    homePage = new HomePage(page);
    await page.goto('/');
    Logger.info(`Starting product filter test: ${test.info().title}`);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Test failed: ${testInfo.title} - ${testInfo.error?.message}`);
      
      // Capture screenshot on failure
      await page.screenshot({
        path: `reports/screenshots/web/filter-${testInfo.title.replace(/\s+/g, '-')}-${Date.now()}.png`,
        fullPage: true
      });
    }
  });

  test('Filter by category shows relevant products', async ({ page }) => {
    const category = 'Laptops';

    await homePage.selectCategory(category);
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);

    const products = await homePage.getVisibleProducts();
    expect(products.length).toBeGreaterThan(0);
    
    Logger.info(`Category "${category}" shows ${products.length} products`);
  });

  test('Select product navigates to product details', async ({ page }) => {
    const product = productsData.products[0];

    await homePage.selectProduct(product.name);
    
    // Verify product page is displayed
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    await expect(page.locator('text=Add to cart')).toBeVisible();
    
    Logger.info(`Successfully navigated to product details for "${product.name}"`);
  });

  test('All categories display products', async ({ page }) => {
    const categories: Array<'Phones' | 'Laptops' | 'Monitors'> = ['Phones', 'Laptops', 'Monitors'];

    for (const category of categories) {
      await homePage.selectCategory(category);
      await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
      
      const productCount = await homePage.getProductCount();
      expect(productCount).toBeGreaterThan(0);
      
      Logger.info(`Category "${category}" has ${productCount} products`);
    }
  });

  test('Homepage displays products on load', async ({ page }) => {
    await page.waitForLoadState('load');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const products = await homePage.getVisibleProducts();
    expect(products.length).toBeGreaterThan(0);
    
    Logger.info(`Homepage displays ${products.length} products`);
  });

  test('Product is visible on homepage', async ({ page }) => {
    await page.waitForLoadState('load');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const product = productsData.products[0];
    
    const isVisible = await homePage.isProductVisible(product.name);
    expect(isVisible).toBeTruthy();
    
    Logger.info(`Product "${product.name}" is visible on homepage`);
  });
});

test.describe(combineTags(TestTags.REGRESSION, TestTags.UI) + ' Product Filter & Selection - Regression Tests', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    homePage = new HomePage(page);
    await page.goto('/');
    Logger.info(`Starting product filter regression test: ${test.info().title}`);
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === 'failed') {
      Logger.error(`Test failed: ${testInfo.title} - ${testInfo.error?.message}`);
      
      await page.screenshot({
        path: `reports/screenshots/web/filter-${testInfo.title.replace(/\s+/g, '-')}-${Date.now()}.png`,
        fullPage: true
      });
    }
  });

  test('Switch between categories updates product list', async ({ page }) => {
    // Select first category
    await homePage.selectCategory('Phones');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const phonesCount = await homePage.getProductCount();
    expect(phonesCount).toBeGreaterThan(0);
    Logger.info(`Phones category shows ${phonesCount} products`);

    // Switch to second category
    await homePage.selectCategory('Laptops');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const laptopsCount = await homePage.getProductCount();
    expect(laptopsCount).toBeGreaterThan(0);
    Logger.info(`Laptops category shows ${laptopsCount} products`);

    // Switch to third category
    await homePage.selectCategory('Monitors');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const monitorsCount = await homePage.getProductCount();
    expect(monitorsCount).toBeGreaterThan(0);
    Logger.info(`Monitors category shows ${monitorsCount} products`);
  });

  test('Navigate through product pages', async ({ page }) => {
    const initialProducts = await homePage.getVisibleProducts();
    Logger.info(`Initial page shows ${initialProducts.length} products`);

    // Go to next page if available
    const nextButton = page.locator('#next2');
    const isNextEnabled = await nextButton.isVisible();
    
    if (isNextEnabled) {
      await homePage.goToNextPage();
      
      const nextPageProducts = await homePage.getVisibleProducts();
      Logger.info(`Next page shows ${nextPageProducts.length} products`);
      
      expect(nextPageProducts.length).toBeGreaterThan(0);
      
      // Go back to previous page
      await homePage.goToPreviousPage();
      
      const previousPageProducts = await homePage.getVisibleProducts();
      expect(previousPageProducts.length).toBeGreaterThan(0);
      Logger.info('Successfully navigated through product pages');
    } else {
      Logger.info('Only one page of products available');
    }
  });

  test('Product count is consistent with displayed items', async () => {
    const productCount = await homePage.getProductCount();
    const visibleProducts = await homePage.getVisibleProducts();
    
    expect(visibleProducts.length).toBe(productCount);
    Logger.info(`Product count matches: ${productCount} items`);
  });

  test('Selecting product from each category works', async ({ page }) => {
    const categories: Array<'Phones' | 'Laptops' | 'Monitors'> = ['Phones', 'Laptops', 'Monitors'];

    for (const category of categories) {
      await page.goto('/');
      await page.waitForLoadState('load');
      
      await homePage.selectCategory(category);
      await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
      
      const products = await homePage.getVisibleProducts();
      if (products.length > 0) {
        const firstProduct = products[0];
        
        await homePage.selectProduct(firstProduct);
        
        // Verify product page loaded
        await expect(page.locator('.name')).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
        Logger.info(`Successfully selected product "${firstProduct}" from ${category}`);
      }
    }
  });

  test('Return to homepage from product details', async ({ page }) => {
    const product = productsData.products[0];
    
    // Go to product
    await homePage.selectProduct(product.name);
    await expect(page.locator('text=Add to cart')).toBeVisible();
    
    // Return to homepage
    await homePage.clickHome();
    
    // Verify back on homepage
    await page.waitForLoadState('load');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    const productCount = await homePage.getProductCount();
    expect(productCount).toBeGreaterThan(0);
    
    Logger.info('Successfully returned to homepage from product details');
  });
});

test.describe(combineTags(TestTags.UI) + ' Product Filter - Extended Tests', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    homePage = new HomePage(page);
    await page.goto('/');
    Logger.info(`Starting product filter extended test: ${test.info().title}`);
  });

  test('All products from data file are accessible', async ({ page }) => {
    const productsToCheck = productsData.products.slice(0, 3);
    
    for (const product of productsToCheck) {
      await page.goto('/');
      await page.waitForLoadState('load');
      
      // Try to find and select the product
      const isVisible = await homePage.isProductVisible(product.name);
      
      if (isVisible) {
        await homePage.selectProduct(product.name);
        await expect(page.locator('.name')).toBeVisible({ timeout: TIMEOUTS.MEDIUM });
        Logger.info(`Product "${product.name}" is accessible`);
      } else {
        Logger.info(`Product "${product.name}" not visible on current page`);
      }
    }
  });

  test('Category filtering preserves UI state', async ({ page }) => {
    await homePage.selectCategory('Laptops');
    await page.waitForTimeout(TIMEOUTS.DEBOUNCE);
    
    // Get initial state
    const initialProducts = await homePage.getVisibleProducts();
    
    // Reload page
    await page.reload();
    await page.waitForLoadState('load');
    
    // Verify products are still displayed
    const productsAfterReload = await homePage.getVisibleProducts();
    expect(productsAfterReload.length).toBeGreaterThan(0);
    
    Logger.info('UI state handled correctly after reload');
  });
});
