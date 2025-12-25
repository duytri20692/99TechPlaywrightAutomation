/**
 * Configuration Loader Utility
 * 
 * Provides centralized configuration management with:
 * - Type-safe config loading with interfaces
 * - Caching mechanism to avoid redundant file reads
 * - Environment-specific configuration support
 * - Error handling with descriptive messages
 * - Config validation
 * - Deep merge support for environment overrides
 * 
 * @example
 * ```typescript
 * const browserConfig = getBrowserConfig();
 * const envConfig = loadEnvConfig('prod');
 * ```
 */

import fs from 'fs';
import path from 'path';
import { Logger } from './logger';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Browser configuration interface
 */
export interface BrowserConfig {
  browsers: {
    chromium: BrowserSettings;
    firefox: BrowserSettings;
    webkit: BrowserSettings;
    edge: BrowserSettings & { channel: string };
  };
  mobileWeb: {
    android: MobileDevice;
    ios: MobileDevice;
  };
}

interface BrowserSettings {
  enabled: boolean;
  headless: boolean;
  viewport: { width: number; height: number };
}

interface MobileDevice {
  device: string;
  browser: string;
}

/**
 * Global configuration interface
 */
export interface GlobalConfig {
  framework: {
    name: string;
    language: string;
    testRunner: string;
  };
  timeouts: {
    pageLoad: number;
    api: number;
    assertion: number;
  };
  retryPolicy: {
    maxRetries: number;
    retryOn: string[];
  };
  execution: {
    parallel: boolean;
    failFast: boolean;
    randomizeTests: boolean;
  };
  reporting: {
    html: boolean;
    json: boolean;
    logs: boolean;
    video: boolean;
    trace: boolean;
    screenshots: string;
  };
  healthCheck: {
    enabled: boolean;
    endpoint: string;
    timeout: number;
  };
}

/**
 * Test types configuration interface
 */
export interface TestTypesConfig {
  [key: string]: any;
}

/**
 * Environment configuration interface
 */
export interface EnvConfig {
  BASE_URL: string;
  API_BASE_URL: string;
  [key: string]: string;
}

// ============================================================================
// CONFIGURATION CACHE
// ============================================================================

/**
 * Cache storage for loaded configurations
 */
class ConfigCache {
  private cache: Map<string, any> = new Map();

  get<T>(key: string): T | null {
    return this.cache.get(key) || null;
  }

  set<T>(key: string, value: T): void {
    this.cache.set(key, value);
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  clear(key?: string): void {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }

  getAll(): Map<string, any> {
    return new Map(this.cache);
  }
}

const configCache = new ConfigCache();

// ============================================================================
// CORE LOADER FUNCTIONS
// ============================================================================

/**
 * Load configuration file with error handling and validation
 * @param fileName - Configuration file name
 * @param options - Loading options
 * @returns Parsed configuration object
 * @throws Error if file not found or invalid JSON
 */
export function loadConfig<T = any>(
  fileName: string,
  options: { required?: boolean; defaultValue?: T } = {}
): T {
  const { required = true, defaultValue } = options;
  
  try {
    const configPath = path.resolve(process.cwd(), 'config', fileName);
    
    // Check if file exists
    if (!fs.existsSync(configPath)) {
      if (required) {
        throw new Error(`Configuration file not found: ${configPath}`);
      }
      Logger.info(`Configuration file not found: ${fileName}, using default value`);
      return defaultValue as T;
    }

    // Read and parse JSON
    const fileContent = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(fileContent);
    
    Logger.info(`Configuration loaded successfully: ${fileName}`);
    return config as T;
    
  } catch (error) {
    if (error instanceof SyntaxError) {
      Logger.error(`Invalid JSON in configuration file: ${fileName}`);
      throw new Error(`Invalid JSON in ${fileName}: ${error.message}`);
    }
    
    if (required) {
      Logger.error(`Failed to load configuration: ${fileName}`);
      throw error;
    }
    
    Logger.info(`Failed to load configuration: ${fileName}, using default value`);
    return defaultValue as T;
  }
}

/**
 * Load configuration with caching
 * @param fileName - Configuration file name
 * @param forceReload - Force reload from file, ignoring cache
 * @returns Cached or newly loaded configuration
 */
export function loadConfigCached<T = any>(fileName: string, forceReload = false): T {
  const cacheKey = fileName;
  
  if (!forceReload && configCache.has(cacheKey)) {
    Logger.info(`Using cached configuration: ${fileName}`);
    return configCache.get<T>(cacheKey)!;
  }
  
  const config = loadConfig<T>(fileName);
  configCache.set(cacheKey, config);
  
  return config;
}

/**
 * Load environment-specific configuration
 * @param env - Environment name (dev, staging, prod)
 * @returns Environment configuration
 */
export function loadEnvConfig(env: string): EnvConfig {
  const fileName = `env/${env}.env`;
  const cacheKey = `env-${env}`;
  
  if (configCache.has(cacheKey)) {
    return configCache.get<EnvConfig>(cacheKey)!;
  }
  
  try {
    const envPath = path.resolve(process.cwd(), 'config', fileName);
    
    if (!fs.existsSync(envPath)) {
      throw new Error(`Environment file not found: ${envPath}`);
    }

    // Parse .env file format
    const fileContent = fs.readFileSync(envPath, 'utf-8');
    const config: EnvConfig = {} as EnvConfig;
    
    fileContent.split('\n').forEach(line => {
      line = line.trim();
      
      // Skip empty lines and comments
      if (!line || line.startsWith('#')) return;
      
      const [key, ...valueParts] = line.split('=');
      if (key && valueParts.length > 0) {
        // Join back in case value contains '='
        const value = valueParts.join('=').trim();
        config[key.trim()] = value;
      }
    });
    
    configCache.set(cacheKey, config);
    Logger.info(`Environment configuration loaded: ${env}`);
    
    return config;
    
  } catch (error) {
    Logger.error(`Failed to load environment configuration: ${env}`);
    throw error;
  }
}

// ============================================================================
// TYPED CONFIG GETTERS
// ============================================================================

/**
 * Get browser configuration
 * @param forceReload - Force reload from file
 * @returns Browser configuration object
 */
export function getBrowserConfig(forceReload = false): BrowserConfig {
  return loadConfigCached<BrowserConfig>('browser.config.json', forceReload);
}

/**
 * Get global configuration
 * @param forceReload - Force reload from file
 * @returns Global configuration object
 */
export function getGlobalConfig(forceReload = false): GlobalConfig {
  return loadConfigCached<GlobalConfig>('global.config.json', forceReload);
}

/**
 * Get test types configuration
 * @param forceReload - Force reload from file
 * @returns Test types configuration object
 */
export function getTestTypesConfig(forceReload = false): TestTypesConfig {
  return loadConfigCached<TestTypesConfig>('test-types.config.json', forceReload);
}

/**
 * Get current environment configuration
 * @returns Environment configuration based on ENV variable
 */
export function getCurrentEnvConfig(): EnvConfig {
  const env = process.env.ENV || 'dev';
  return loadEnvConfig(env);
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Clear configuration cache
 * @param configName - Optional specific config to clear, or clear all if not provided
 */
export function clearConfigCache(configName?: string): void {
  if (configName) {
    configCache.clear(configName);
    Logger.info(`Configuration cache cleared: ${configName}`);
  } else {
    configCache.clear();
    Logger.info('All configuration cache cleared');
  }
}

/**
 * Reload all configurations from files
 */
export function reloadAllConfigs(): void {
  clearConfigCache();
  getBrowserConfig();
  getGlobalConfig();
  getTestTypesConfig();
  Logger.info('All configurations reloaded');
}

/**
 * Get all cached configurations
 * @returns Map of all cached configurations
 */
export function getAllCachedConfigs(): Map<string, any> {
  return configCache.getAll();
}

/**
 * Deep merge two objects
 * @param target - Target object
 * @param source - Source object to merge
 * @returns Merged object
 */
export function deepMerge<T extends object>(target: T, source: Partial<T>): T {
  const result = { ...target };
  
  for (const key in source) {
    const sourceValue = source[key];
    const targetValue = result[key];
    
    if (sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue)) {
      result[key] = deepMerge(
        targetValue && typeof targetValue === 'object' ? targetValue : {} as any,
        sourceValue
      );
    } else {
      result[key] = sourceValue as any;
    }
  }
  
  return result;
}

/**
 * Validate configuration against schema
 * @param config - Configuration to validate
 * @param requiredFields - Array of required field paths (e.g., 'browser.chromium.enabled')
 * @returns true if valid, throws error otherwise
 */
export function validateConfig(config: any, requiredFields: string[]): boolean {
  for (const field of requiredFields) {
    const keys = field.split('.');
    let current = config;
    
    for (const key of keys) {
      if (current[key] === undefined) {
        throw new Error(`Missing required configuration field: ${field}`);
      }
      current = current[key];
    }
  }
  
  Logger.info('Configuration validation passed');
  return true;
}

/**
 * Get configuration value by path
 * @param config - Configuration object
 * @param path - Dot-separated path (e.g., 'browsers.chromium.enabled')
 * @param defaultValue - Default value if path not found
 * @returns Configuration value at path
 */
export function getConfigValue<T = any>(
  config: any,
  path: string,
  defaultValue?: T
): T | undefined {
  const keys = path.split('.');
  let current = config;
  
  for (const key of keys) {
    if (current[key] === undefined) {
      return defaultValue;
    }
    current = current[key];
  }
  
  return current as T;
}

