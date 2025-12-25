import dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import { Logger } from './logger';

/**
 * Environment variable configuration interface
 */
export interface EnvVariables {
  ENV: string;
  BASE_URL: string;
  API_BASE_URL: string;
  BROWSER: string;
  HEADLESS: string;
  WORKERS: string;
  LOG_LEVEL: string;
  CI: string;
  [key: string]: string | undefined;
}

/**
 * Environment manager class for handling environment variables
 */
class EnvironmentManager {
  private static instance: EnvironmentManager;
  private envVars: Map<string, string> = new Map();
  private isLoaded: boolean = false;
  private currentEnv: string = 'dev';

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): EnvironmentManager {
    if (!EnvironmentManager.instance) {
      EnvironmentManager.instance = new EnvironmentManager();
    }
    return EnvironmentManager.instance;
  }

  /**
   * Load environment variables from .env file
   * @param envName - Environment name (dev, staging, prod)
   * @param options - Load options
   */
  loadEnv(envName?: string, options: { override?: boolean; required?: boolean } = {}): void {
    const { override = false, required = false } = options;
    
    try {
      // Determine environment
      const env = envName || process.env.ENV || 'dev';
      this.currentEnv = env;

      // Build path to env file
      const projectRoot = path.resolve(__dirname, '../../');
      const envPath = path.join(projectRoot, 'config', 'env', `${env}.env`);

      // Check if file exists
      if (!fs.existsSync(envPath)) {
        if (required) {
          throw new Error(`Environment file not found: ${envPath}`);
        }
        Logger.info(`Environment file not found: ${envPath}, using process.env`);
        this.loadFromProcessEnv();
        return;
      }

      // Load .env file
      const result = dotenv.config({ path: envPath, override });

      if (result.error) {
        throw result.error;
      }

      // Cache environment variables
      if (result.parsed) {
        Object.entries(result.parsed).forEach(([key, value]) => {
          this.envVars.set(key, value);
        });
      }

      // Also cache process.env
      this.loadFromProcessEnv();

      this.isLoaded = true;
      Logger.info(`Environment loaded successfully: ${env} from ${envPath}`);
    } catch (error) {
      Logger.error(`Failed to load environment: ${error}`);
      throw error;
    }
  }

  /**
   * Load variables from process.env
   */
  private loadFromProcessEnv(): void {
    Object.entries(process.env).forEach(([key, value]) => {
      if (value !== undefined) {
        this.envVars.set(key, value);
      }
    });
  }

  /**
   * Get environment variable
   * @param key - Variable name
   * @param defaultValue - Default value if not found
   */
  get(key: string, defaultValue?: string): string {
    if (!this.isLoaded) {
      Logger.info('Environment not loaded, loading default environment');
      this.loadEnv();
    }

    const value = this.envVars.get(key) || process.env[key];
    
    if (value === undefined) {
      if (defaultValue !== undefined) {
        return defaultValue;
      }
      Logger.info(`Environment variable not found: ${key}`);
      return '';
    }

    return value;
  }

  /**
   * Get required environment variable (throws if not found)
   * @param key - Variable name
   */
  getRequired(key: string): string {
    const value = this.get(key);
    if (!value) {
      throw new Error(`Required environment variable not found: ${key}`);
    }
    return value;
  }

  /**
   * Get environment variable as boolean
   * @param key - Variable name
   * @param defaultValue - Default value if not found
   */
  getBoolean(key: string, defaultValue: boolean = false): boolean {
    const value = this.get(key);
    if (!value) return defaultValue;
    return value.toLowerCase() === 'true' || value === '1';
  }

  /**
   * Get environment variable as number
   * @param key - Variable name
   * @param defaultValue - Default value if not found
   */
  getNumber(key: string, defaultValue: number = 0): number {
    const value = this.get(key);
    if (!value) return defaultValue;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  }

  /**
   * Get environment variable as array (comma-separated)
   * @param key - Variable name
   * @param defaultValue - Default value if not found
   */
  getArray(key: string, defaultValue: string[] = []): string[] {
    const value = this.get(key);
    if (!value) return defaultValue;
    return value.split(',').map(item => item.trim()).filter(item => item);
  }

  /**
   * Set environment variable
   * @param key - Variable name
   * @param value - Variable value
   */
  set(key: string, value: string): void {
    this.envVars.set(key, value);
    process.env[key] = value;
  }

  /**
   * Check if environment variable exists
   * @param key - Variable name
   */
  has(key: string): boolean {
    return this.envVars.has(key) || process.env[key] !== undefined;
  }

  /**
   * Get all environment variables
   */
  getAll(): Map<string, string> {
    if (!this.isLoaded) {
      this.loadEnv();
    }
    return new Map(this.envVars);
  }

  /**
   * Get current environment name
   */
  getCurrentEnv(): string {
    return this.currentEnv;
  }

  /**
   * Check if running in CI environment
   */
  isCI(): boolean {
    return this.getBoolean('CI', false);
  }

  /**
   * Check if running in production
   */
  isProduction(): boolean {
    return this.getCurrentEnv().toLowerCase() === 'prod';
  }

  /**
   * Check if running in development
   */
  isDevelopment(): boolean {
    return this.getCurrentEnv().toLowerCase() === 'dev';
  }

  /**
   * Check if running in staging
   */
  isStaging(): boolean {
    return this.getCurrentEnv().toLowerCase() === 'staging';
  }

  /**
   * Validate required environment variables
   * @param requiredVars - Array of required variable names
   */
  validate(requiredVars: string[]): void {
    const missing: string[] = [];
    
    for (const varName of requiredVars) {
      if (!this.has(varName) || !this.get(varName)) {
        missing.push(varName);
      }
    }

    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    Logger.info(`All required environment variables are present`);
  }

  /**
   * Clear all cached environment variables
   */
  clear(): void {
    this.envVars.clear();
    this.isLoaded = false;
    Logger.info('Environment variables cleared');
  }

  /**
   * Reload environment variables
   * @param envName - Environment name
   */
  reload(envName?: string): void {
    this.clear();
    this.loadEnv(envName);
  }
}

// Export singleton instance
const envManager = EnvironmentManager.getInstance();

/**
 * Load environment variables (backward compatible)
 * @param envName - Environment name
 */
export function loadEnv(envName?: string): void {
  envManager.loadEnv(envName);
}

/**
 * Get environment variable
 */
export function getEnv(key: string, defaultValue?: string): string {
  return envManager.get(key, defaultValue);
}

/**
 * Get required environment variable
 */
export function getRequiredEnv(key: string): string {
  return envManager.getRequired(key);
}

/**
 * Get environment variable as boolean
 */
export function getEnvBoolean(key: string, defaultValue?: boolean): boolean {
  return envManager.getBoolean(key, defaultValue);
}

/**
 * Get environment variable as number
 */
export function getEnvNumber(key: string, defaultValue?: number): number {
  return envManager.getNumber(key, defaultValue);
}

/**
 * Get environment variable as array
 */
export function getEnvArray(key: string, defaultValue?: string[]): string[] {
  return envManager.getArray(key, defaultValue);
}

/**
 * Set environment variable
 */
export function setEnv(key: string, value: string): void {
  envManager.set(key, value);
}

/**
 * Check if environment variable exists
 */
export function hasEnv(key: string): boolean {
  return envManager.has(key);
}

/**
 * Get all environment variables
 */
export function getAllEnv(): Map<string, string> {
  return envManager.getAll();
}

/**
 * Get current environment name
 */
export function getCurrentEnv(): string {
  return envManager.getCurrentEnv();
}

/**
 * Check if running in CI
 */
export function isCI(): boolean {
  return envManager.isCI();
}

/**
 * Check if running in production
 */
export function isProduction(): boolean {
  return envManager.isProduction();
}

/**
 * Check if running in development
 */
export function isDevelopment(): boolean {
  return envManager.isDevelopment();
}

/**
 * Check if running in staging
 */
export function isStaging(): boolean {
  return envManager.isStaging();
}

/**
 * Validate required environment variables
 */
export function validateEnv(requiredVars: string[]): void {
  envManager.validate(requiredVars);
}

/**
 * Clear environment cache
 */
export function clearEnv(): void {
  envManager.clear();
}

/**
 * Reload environment variables
 */
export function reloadEnv(envName?: string): void {
  envManager.reload(envName);
}

// Export the manager instance
export { envManager };
