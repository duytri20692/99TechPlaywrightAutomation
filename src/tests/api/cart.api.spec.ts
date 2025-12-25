import { expect } from '@playwright/test';
import { apiTest } from '../../core/fixtures/api.fixture';
import { readJson } from '../../utils/jsonReader';
import { TagCombinations, TestTags } from '../../resources/testTags';
import { HTTP_STATUS } from '../../resources/constants';
import path from 'path';

interface Product {
  id: number;
  name: string;
  price?: number;
}

interface ProductsData {
  products: Product[];
}

interface User {
  username: string;
  password: string;
}

interface UsersData {
  validUser: User;
  invalidUser: User;
}

const productsData = readJson<ProductsData>(path.join(__dirname, '../../data/products.json'));
const usersData = readJson<UsersData>(path.join(__dirname, '../../data/users.json'));

apiTest.describe(TagCombinations.SMOKE_API + ' ' + TestTags.CART + ' Cart API - Smoke', () => {
  
  apiTest('Add single product to cart', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    
    // Add product to cart
    const response = await cartApi.addItem(product.id);
    
    // Verify response
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(HTTP_STATUS.OK);
  });

  apiTest('View cart contents', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Add a product first
    const product = productsData.products[0];
    await cartApi.addItem(product.id);
    
    // Get cart contents
    const response = await cartApi.getCart();
    
    // Verify response
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(HTTP_STATUS.OK);
  });

  apiTest('Add product and verify it exists in cart', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    
    // Add product
    await cartApi.addItem(product.id);
    
    // Verify product is in cart
    const inCart = await cartApi.verifyProductInCart(product.id);
    expect(inCart).toBeTruthy();
  });
});

apiTest.describe(TagCombinations.REGRESSION_API + ' ' + TestTags.CART + ' Cart API - Regression', () => {
  
  apiTest.beforeEach(async ({ authApi, cartApi }) => {
    // Login and try to clear cart before each test to ensure test isolation
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    try {
      // Get cart items and delete all (with 50 item safety limit to prevent timeout)
      const items = await cartApi.getCartItems();
      const maxItemsToDelete = Math.min(items.length, 50);
      for (let i = 0; i < maxItemsToDelete; i++) {
        await cartApi.deleteItem(items[i].id);
      }
    } catch (e) {
      // Cart might already be empty, continue
    }
  });
  
  apiTest('Add multiple products to cart using addItems helper', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    const productIds = productsData.products.map(p => p.id);
    
    // Add all products at once
    const responses = await cartApi.addItems(productIds);
    
    // Verify all responses are successful
    responses.forEach(response => {
      expect(response.ok()).toBeTruthy();
    });
  });

  apiTest('Add multiple products to cart individually', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Add all products from data file
    for (const product of productsData.products) {
      const response = await cartApi.addItem(product.id);
      expect(response.ok()).toBeTruthy();
      expect(response.status()).toBe(HTTP_STATUS.OK);
    }
  });

  apiTest('Get cart item count after adding products', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const productsToAdd = productsData.products.slice(0, 3);
    
    // Add products
    for (const product of productsToAdd) {
      await cartApi.addItem(product.id);
    }
    
    // Get cart count
    const count = await cartApi.getCartItemCount();
    
    // Verify count matches products added
    expect(count).toBeGreaterThanOrEqual(productsToAdd.length);
  });

  apiTest('Add product and verify with helper method', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    
    // Use helper method that adds and verifies
    await cartApi.addItemAndVerify(product.id);
    
    // Additional verification
    const inCart = await cartApi.verifyProductInCart(product.id);
    expect(inCart).toBeTruthy();
  });

  apiTest('Delete item from cart', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    
    // Add product first
    await cartApi.addItem(product.id);
    
    // Get cart items to find the item ID
    const items = await cartApi.getCartItems();
    const addedItem = items.find(item => item.prod_id === product.id);
    expect(addedItem).toBeDefined();
    
    // Delete product using cart item ID
    const deleteResponse = await cartApi.deleteItem(addedItem.id);
    expect(deleteResponse.ok()).toBeTruthy();
  });

  apiTest('Clear entire cart', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Add multiple products
    const productsToAdd = productsData.products.slice(0, 2);
    for (const product of productsToAdd) {
      await cartApi.addItem(product.id);
    }
    
    // Clear cart by deleting all items individually
    const items = await cartApi.getCartItems();
    for (const item of items) {
      const response = await cartApi.deleteItem(item.id);
      expect(response.ok()).toBeTruthy();
    }
    
    // Verify cart is empty
    const count = await cartApi.getCartItemCount();
    expect(count).toBe(0);
  });

  apiTest('Get cart items returns valid data structure', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Add a product
    const product = productsData.products[0];
    await cartApi.addItem(product.id);
    
    // Get cart items
    const items = await cartApi.getCartItems();
    
    // Verify items array
    expect(Array.isArray(items)).toBeTruthy();
    expect(items.length).toBeGreaterThan(0);
  });

  apiTest('Calculate cart total after adding products', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Add products with known prices
    const productsToAdd = productsData.products.slice(0, 2);
    
    for (const product of productsToAdd) {
      await cartApi.addItem(product.id);
    }
    
    // Get cart total
    const total = await cartApi.getCartTotal();
    
    // Verify total is a valid number
    expect(typeof total).toBe('number');
    expect(total).toBeGreaterThanOrEqual(0);
  });

  apiTest('Verify response status helper method', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    const response = await cartApi.addItem(product.id);
    
    // Should not throw for successful response
    await expect(cartApi.verifyResponseStatus(response, HTTP_STATUS.OK)).resolves.not.toThrow();
  });

  apiTest('Add same product multiple times', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    
    // Add same product 3 times
    for (let i = 0; i < 3; i++) {
      const response = await cartApi.addItem(product.id);
      expect(response.ok()).toBeTruthy();
    }
    
    // Verify product is in cart
    const inCart = await cartApi.verifyProductInCart(product.id);
    expect(inCart).toBeTruthy();
  });

  apiTest('Add and remove product cycle', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    const product = productsData.products[0];
    
    // Add product
    await cartApi.addItem(product.id);
    let inCart = await cartApi.verifyProductInCart(product.id);
    expect(inCart).toBeTruthy();
    
    // Remove product - get cart item ID first
    let items = await cartApi.getCartItems();
    let itemToRemove = items.find(item => item.prod_id === product.id);
    if (itemToRemove) {
      await cartApi.deleteItem(itemToRemove.id);
    }
    
    // Add product again
    await cartApi.addItem(product.id);
    inCart = await cartApi.verifyProductInCart(product.id);
    expect(inCart).toBeTruthy();
  });

  apiTest.describe.serial('Empty cart tests', () => {
    apiTest('Handle empty cart gracefully', async ({ authApi, cartApi }) => {
      // Login first to get cookie
      await authApi.login(usersData.validUser.username, 'YWRtaW4=');
      const cookie = authApi.getCookie();
      cartApi.setCookie(cookie);
      
      // Wait a bit for any pending operations to complete
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Clear cart completely - keep trying until empty
      let attempts = 0;
      const maxAttempts = 5;
      let existingItems = await cartApi.getCartItems();
      
      while (existingItems.length > 0 && attempts < maxAttempts) {
        for (const item of existingItems) {
          await cartApi.deleteItem(item.id);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        // Wait for deletions to propagate
        await new Promise(resolve => setTimeout(resolve, 3000));
        existingItems = await cartApi.getCartItems();
        attempts++;
      }
      
      // Get cart when empty
      const items = await cartApi.getCartItems();
      expect(Array.isArray(items)).toBeTruthy();
      expect(items.length).toBe(0);
      
      // Get count when empty
      const count = await cartApi.getCartItemCount();
      expect(count).toBe(0);
      
      // Get total when empty
      const total = await cartApi.getCartTotal();
      expect(total).toBe(0);
    });
  });
});

apiTest.describe.serial(TagCombinations.CRITICAL_API + ' ' + TestTags.CART + ' Cart API - Critical Paths', () => {
  
  apiTest.beforeEach(async ({ authApi, cartApi }) => {
    // Login and clear cart before each test to ensure test isolation
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    // Delete all cart items individually (with 50 item safety limit)
    const items = await cartApi.getCartItems();
    const maxItemsToDelete = Math.min(items.length, 50);
    for (let i = 0; i < maxItemsToDelete; i++) {
      await cartApi.deleteItem(items[i].id);
    }
  });
  
  apiTest('Complete cart workflow: add, verify, clear', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Clear cart first to ensure clean state
    let existingItems = await cartApi.getCartItems();
    for (const item of existingItems) {
      await cartApi.deleteItem(item.id);
    }
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Verify cart is empty
    existingItems = await cartApi.getCartItems();
    expect(existingItems.length).toBe(0);
    
    // Add first product
    const product1 = productsData.products[0];
    await cartApi.addItem(product1.id);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Verify first product added
    let items = await cartApi.getCartItems();
    expect(items.length).toBeGreaterThanOrEqual(1);
    
    // Add second product
    const product2 = productsData.products[1];
    await cartApi.addItem(product2.id);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Verify both products in cart
    items = await cartApi.getCartItems();
    const count = items.length;
    expect(count).toBeGreaterThanOrEqual(2);
    
    // Clear cart by deleting all items
    for (const item of items) {
      await cartApi.deleteItem(item.id);
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    // Wait for deletions
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Verify empty
    const finalItems = await cartApi.getCartItems();
    expect(finalItems.length).toBe(0);
  });

  apiTest('Cart operations maintain data integrity', async ({ authApi, cartApi }) => {
    // Login first to get cookie
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');
    const cookie = authApi.getCookie();
    cartApi.setCookie(cookie);
    
    // Clear cart to start fresh by deleting all items
    const existingItems = await cartApi.getCartItems();
    for (const item of existingItems) {
      await cartApi.deleteItem(item.id);
    }
    
    const product1 = productsData.products[0];
    const product2 = productsData.products[1];
    
    // Add first product
    await cartApi.addItem(product1.id);
    let count = await cartApi.getCartItemCount();
    expect(count).toBe(1);
    
    // Add second product
    await cartApi.addItem(product2.id);
    count = await cartApi.getCartItemCount();
    expect(count).toBe(2);
    
    // Remove first product - get cart item ID first
    let items = await cartApi.getCartItems();
    const itemToRemove = items.find(item => item.prod_id === product1.id);
    expect(itemToRemove).toBeDefined();
    await cartApi.deleteItem(itemToRemove.id);
    count = await cartApi.getCartItemCount();
    expect(count).toBe(1);
    
    // Verify second product still in cart
    const inCart = await cartApi.verifyProductInCart(product2.id);
    expect(inCart).toBeTruthy();
  });
});
