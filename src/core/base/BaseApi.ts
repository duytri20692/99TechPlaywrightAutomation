import { APIRequestContext, APIResponse, request } from '@playwright/test';

interface RequestOptions {
  data?: any;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  timeout?: number;
}

export abstract class BaseApi {
  protected api!: APIRequestContext;
  private baseURL: string = '';

  async init(baseURL: string, headers?: Record<string, string>): Promise<void> {
    this.baseURL = baseURL;
    this.api = await request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        ...headers
      },
      timeout: 20000
    });
  }

  protected async get(url: string, options?: Omit<RequestOptions, 'data'>): Promise<APIResponse> {
    return this.api.get(url, {
      headers: options?.headers,
      params: options?.params,
      timeout: options?.timeout
    });
  }

  protected async post(url: string, options?: RequestOptions): Promise<APIResponse> {
    return this.api.post(url, {
      data: options?.data,
      headers: options?.headers,
      params: options?.params,
      timeout: options?.timeout
    });
  }

  protected async put(url: string, options?: RequestOptions): Promise<APIResponse> {
    return this.api.put(url, {
      data: options?.data,
      headers: options?.headers,
      params: options?.params,
      timeout: options?.timeout
    });
  }

  protected async patch(url: string, options?: RequestOptions): Promise<APIResponse> {
    return this.api.patch(url, {
      data: options?.data,
      headers: options?.headers,
      params: options?.params,
      timeout: options?.timeout
    });
  }

  protected async delete(url: string, options?: Omit<RequestOptions, 'data'>): Promise<APIResponse> {
    return this.api.delete(url, {
      headers: options?.headers,
      params: options?.params,
      timeout: options?.timeout
    });
  }

  async dispose(): Promise<void> {
    await this.api?.dispose();
  }

  protected getBaseURL(): string {
    return this.baseURL;
  }
}

