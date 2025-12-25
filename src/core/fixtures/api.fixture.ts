import { test as base, expect, request, APIRequestContext } from '@playwright/test';
import { AuthApi } from '../../services/auth.service';
import { CartApi } from '../../services/cart.service';
import { Logger } from '../../utils/logger';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import { getEnv } from '../../utils/envManager';
import path from 'path';
import fs from 'fs';

interface ApiConfig {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
}

type ApiFixtures = {
  authApi: AuthApi;
  cartApi: CartApi;
  apiContext: APIRequestContext;
  apiConfig: ApiConfig;
  sharedCookie: string;
};

// Shared API context factory
async function createApiContext(config: ApiConfig): Promise<APIRequestContext> {
  const defaultConfig: ApiConfig = {
    baseURL: getEnv('API_BASE_URL'),
    timeout: 20000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  };

  const mergedConfig = {
    ...defaultConfig,
    ...config,
    headers: {
      ...defaultConfig.headers,
      ...config.headers
    }
  };

  Logger.info(`Creating API context with baseURL: ${mergedConfig.baseURL}`);

  return await request.newContext({
    baseURL: mergedConfig.baseURL,
    timeout: mergedConfig.timeout,
    extraHTTPHeaders: mergedConfig.headers
  });
}

export const apiTest = base.extend<ApiFixtures>({
  apiConfig: async ({}, use) => {
    const config: ApiConfig = {
      baseURL: process.env.API_BASE_URL,
      timeout: 20000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };
    await use(config);
  },

  apiContext: async ({ apiConfig }, use) => {
    const context = await createApiContext(apiConfig);
    Logger.info('API context created');
    
    await use(context);
    await context.dispose();
    Logger.info('API context disposed');
  },

  sharedCookie: async ({}, use) => {
    let cookie = '';
    await use(cookie);
  },

  authApi: async ({ apiContext }, use) => {
    const authApi = new AuthApi(apiContext);
    Logger.info('AuthApi fixture initialized');
    await use(authApi);
  },

  cartApi: async ({ apiContext, authApi }, use) => {
    const cartApi = new CartApi(apiContext);
    
    // Share cookie from authApi to cartApi
    const cookie = authApi.getCookie();
    if (cookie) {
      cartApi.setCookie(cookie);
      Logger.info('Cookie shared from AuthApi to CartApi');
    }
    
    Logger.info('CartApi fixture initialized');
    await use(cartApi);
    
    // Update cookie after test if authApi has new cookie
    const updatedCookie = authApi.getCookie();
    if (updatedCookie && updatedCookie !== cookie) {
      cartApi.setCookie(updatedCookie);
    }
  }
});

// API test hooks
apiTest.beforeEach(async ({}, testInfo) => {
  Logger.info(`Starting API test: ${testInfo.title}`);
});

apiTest.afterEach(async ({ apiContext }, testInfo) => {
  if (testInfo.status === 'failed') {
    // Save API logs on failure
    const logsDir = path.join(process.cwd(), 'reports', 'logs', 'api');
    FileSystemHelper.ensureDir(logsDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const logFile = path.join(logsDir, `api-failure-${timestamp}.log`);
    
    const logContent = `
Test: ${testInfo.title}
Status: ${testInfo.status}
Duration: ${testInfo.duration}ms
Error: ${testInfo.error?.message || 'Unknown error'}
Stack: ${testInfo.error?.stack || 'No stack trace'}
    `;

    fs.writeFileSync(logFile, logContent);
    Logger.error(`API test failed. Logs saved to: ${logFile}`);
  }

  Logger.info(`API test completed: ${testInfo.title} - ${testInfo.status}`);
});

export { expect };
