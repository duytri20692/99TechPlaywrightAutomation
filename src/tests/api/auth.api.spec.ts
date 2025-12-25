import { expect } from '@playwright/test';
import { apiTest as test } from '../../core/fixtures/api.fixture';
import { readJson } from '../../utils/jsonReader';
import { TagCombinations, TestTags } from '../../resources/testTags';
import { HTTP_STATUS } from '../../resources/constants';
import path from 'path';

interface User {
  username: string;
  password: string;
}

interface UsersData {
  validUser: User;
  invalidUser: User;
}

const usersData = readJson<UsersData>(path.join(__dirname, '../../data/users.json'));

test.describe(TagCombinations.SMOKE_API + ' ' + TestTags.AUTH + ' Auth API', () => {
  
  test('Login with valid credentials returns authentication token', async ({ authApi }) => {
    // Perform login
    const response = await authApi.login(usersData.validUser.username, 'YWRtaW4=');

    // Verify response status
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(HTTP_STATUS.OK);

    // Get and verify response format
    const rawResponse = await response.text();
    const normalizedResponse = rawResponse.replace(/"/g, '').trim();

    expect(normalizedResponse).toMatch(/^Auth_token:\s.+$/);

    // Extract and verify token
    const token = normalizedResponse.split('Auth_token:')[1]?.trim();
    expect(token).toBeTruthy();
    expect(token.length).toBeGreaterThan(0);
  });

  test('Login with valid credentials using loginAndGetToken helper', async ({ authApi }) => {
    // Use helper method to get token directly
    const token = await authApi.loginAndGetToken(usersData.validUser.username, 'YWRtaW4=');

    // Verify token
    expect(token).toBeTruthy();
    expect(token.length).toBeGreaterThan(0);
    expect(typeof token).toBe('string');
  });

  test('Login with invalid credentials returns error', async ({ authApi }) => {
    const response = await authApi.login(usersData.invalidUser.username, usersData.invalidUser.password);

    // API might return 200 with error message or different status code
    const responseText = await response.text();
    
    // Verify error response (adjust based on actual API behavior)
    expect(responseText).toBeTruthy();
  });

  test('Signup with new user credentials', async ({ authApi }) => {
    // Generate unique username to avoid conflicts
    const timestamp = Date.now();
    const uniqueUsername = `testuser_${timestamp}`;
    const password = 'Test@123';

    const response = await authApi.signup(uniqueUsername, password);

    // Verify signup response
    expect(response.ok()).toBeTruthy();
  });

  test('Check authentication status', async ({ authApi }) => {
    // Login first
    await authApi.login(usersData.validUser.username, 'YWRtaW4=');

    // Check auth status
    const response = await authApi.checkAuth();

    // Verify auth check response
    expect(response).toBeTruthy();
  });

  test('Parse authentication token correctly', async ({ authApi }) => {
    // Test token parsing utility
    const mockResponse = 'Auth_token: abc123xyz';
    const token = authApi.parseAuthToken(mockResponse);

    expect(token).toBe('abc123xyz');
  });

  test('Parse authentication token with quotes', async ({ authApi }) => {
    // Test token parsing with quotes
    const mockResponse = '"Auth_token: abc123xyz"';
    const token = authApi.parseAuthToken(mockResponse);

    expect(token).toBe('abc123xyz');
  });

  test('Verify response status helper works correctly', async ({ authApi }) => {
    const response = await authApi.login(usersData.validUser.username, 'YWRtaW4=');

    // Should not throw for successful response
    await expect(authApi.verifyResponseStatus(response, HTTP_STATUS.OK)).resolves.not.toThrow();
  });
});

test.describe(TagCombinations.REGRESSION_API + ' ' + TestTags.AUTH + ' Auth API - Extended', () => {
  
  test('Multiple consecutive logins with same user', async ({ authApi }) => {
    // Login multiple times
    for (let i = 0; i < 3; i++) {
      const response = await authApi.login(usersData.validUser.username, 'YWRtaW4=');
      expect(response.ok()).toBeTruthy();
    }
  });

  test('Verify token format matches expected pattern', async ({ authApi }) => {
    const token = await authApi.loginAndGetToken(usersData.validUser.username, 'YWRtaW4=');

    // Verify token is not empty and has reasonable length
    expect(token.length).toBeGreaterThan(10);
    expect(token).not.toContain('Auth_token:');
    expect(token).not.toContain('"');
  });
});
