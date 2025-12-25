import { JsonReader, JsonSchema, readJson, writeJson } from '../utils/jsonReader';
import { Logger } from '../utils/logger';
import * as path from 'path';

/**
 * Test Data Manager - Demonstrates usage of optimized JsonReader
 */
export class TestDataManager {
  private static dataDir = path.join(process.cwd(), 'src', 'data');

  /**
   * Load users data with caching
   */
  static loadUsers<T>(): T {
    const usersPath = path.join(this.dataDir, 'users.json');
    return JsonReader.read<T>(usersPath, { cache: true });
  }

  /**
   * Load products data with caching
   */
  static loadProducts<T>(): T {
    const productsPath = path.join(this.dataDir, 'products.json');
    return JsonReader.read<T>(productsPath, { cache: true });
  }

  /**
   * Load test data safely with fallback
   */
  static loadDataSafe<T>(fileName: string, defaultValue: T): T {
    const filePath = path.join(this.dataDir, fileName);
    return JsonReader.readSafe<T>(filePath, defaultValue);
  }

  /**
   * Load all test data files from directory
   */
  static loadAllTestData<T>(): T[] {
    return JsonReader.readFromDirectory<T>(this.dataDir, false, { cache: true });
  }

  /**
   * Save test results
   */
  static saveTestResults(results: any, fileName?: string): void {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFileName = fileName || `test-results-${timestamp}.json`;
    const outputPath = path.join(process.cwd(), 'reports', outputFileName);

    JsonReader.write(outputPath, results, { indent: 2, ensureDir: true });
    Logger.info(`Test results saved: ${outputPath}`);
  }

  /**
   * Append test result to existing file
   */
  static appendTestResult(result: any, fileName: string = 'test-results.json'): void {
    const filePath = path.join(process.cwd(), 'reports', fileName);
    JsonReader.append(filePath, result, { indent: 2, ensureDir: true });
  }

  /**
   * Validate users data structure
   */
  static validateUsersData(): boolean {
    const usersPath = path.join(this.dataDir, 'users.json');
    
    const schema: JsonSchema = {
      type: 'object',
      required: ['users'],
      properties: {
        users: {
          type: 'array',
          items: {
            type: 'object',
            required: ['username', 'password']
          }
        }
      }
    };

    const result = JsonReader.validateFile(usersPath, schema);

    if (!result.valid) {
      Logger.error('Users data validation failed:');
      result.errors.forEach(error => Logger.error(`  - ${error}`));
    } else {
      Logger.info('Users data validation passed');
    }

    return result.valid;
  }

  /**
   * Validate products data structure
   */
  static validateProductsData(): boolean {
    const productsPath = path.join(this.dataDir, 'products.json');
    
    const schema: JsonSchema = {
      type: 'object',
      required: ['products'],
      properties: {
        products: {
          type: 'array',
          items: {
            type: 'object',
            required: ['id', 'name', 'price']
          }
        }
      }
    };

    const result = JsonReader.validateFile(productsPath, schema);

    if (!result.valid) {
      Logger.error('Products data validation failed:');
      result.errors.forEach(error => Logger.error(`  - ${error}`));
    } else {
      Logger.info('Products data validation passed');
    }

    return result.valid;
  }

  /**
   * Get user by username
   */
  static getUserByUsername(username: string): any | undefined {
    const usersData = this.loadUsers<any>();
    return JsonReader.find(usersData.users, (user: any) => user.username === username);
  }

  /**
   * Get product by ID
   */
  static getProductById(productId: string): any | undefined {
    const productsData = this.loadProducts<any>();
    return JsonReader.find(productsData.products, (product: any) => product.id === productId);
  }

  /**
   * Filter products by category
   */
  static filterProductsByCategory(category: string): any[] {
    const productsData = this.loadProducts<any>();
    return JsonReader.filter(productsData.products, (product: any) => 
      product.category === category
    );
  }

  /**
   * Get products within price range
   */
  static getProductsInPriceRange(minPrice: number, maxPrice: number): any[] {
    const productsData = this.loadProducts<any>();
    return JsonReader.filter(productsData.products, (product: any) => 
      product.price >= minPrice && product.price <= maxPrice
    );
  }

  /**
   * Transform products data (e.g., extract names only)
   */
  static getProductNames(): string[] {
    const productsData = this.loadProducts<any>();
    return JsonReader.transform(productsData.products, (product: any) => product.name);
  }

  /**
   * Merge multiple test data files
   */
  static mergeTestData(fileNames: string[], outputFileName: string): void {
    const filePaths = fileNames.map(name => path.join(this.dataDir, name));
    const outputPath = path.join(this.dataDir, outputFileName);

    JsonReader.mergeFiles(filePaths, outputPath, { indent: 2 });
    Logger.info(`Test data merged into: ${outputPath}`);
  }

  /**
   * Create test data backup
   */
  static backupTestData(): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(process.cwd(), 'backups', `data-${timestamp}`);

    const files = ['users.json', 'products.json'];
    
    for (const file of files) {
      const sourcePath = path.join(this.dataDir, file);
      const destPath = path.join(backupDir, file);
      
      try {
        const data = JsonReader.read(sourcePath);
        JsonReader.write(destPath, data, { indent: 2, ensureDir: true });
      } catch (error) {
        Logger.error(`Failed to backup ${file}: ${error}`);
      }
    }

    Logger.info(`Test data backed up to: ${backupDir}`);
    return backupDir;
  }

  /**
   * Update user data
   */
  static updateUser(username: string, updates: any): void {
    const usersPath = path.join(this.dataDir, 'users.json');
    const usersData = JsonReader.read<any>(usersPath);

    const userIndex = usersData.users.findIndex((u: any) => u.username === username);
    
    if (userIndex !== -1) {
      usersData.users[userIndex] = { ...usersData.users[userIndex], ...updates };
      JsonReader.write(usersPath, usersData, { indent: 2 });
      Logger.info(`User ${username} updated`);
    } else {
      Logger.error(`User ${username} not found`);
    }
  }

  /**
   * Add new product
   */
  static addProduct(product: any): void {
    const productsPath = path.join(this.dataDir, 'products.json');
    const productsData = JsonReader.read<any>(productsPath);

    productsData.products.push(product);
    JsonReader.write(productsPath, productsData, { indent: 2 });
    Logger.info(`Product added: ${product.name}`);
  }

  /**
   * Get nested value from test data
   */
  static getNestedValue(fileName: string, jsonPath: string, defaultValue?: any): any {
    const filePath = path.join(this.dataDir, fileName);
    const data = JsonReader.readSafe(filePath, {});
    return JsonReader.getValueByPath(data, jsonPath, defaultValue);
  }

  /**
   * Compare two test data files
   */
  static compareDataFiles(fileName1: string, fileName2: string): boolean {
    const path1 = path.join(this.dataDir, fileName1);
    const path2 = path.join(this.dataDir, fileName2);

    const identical = JsonReader.compareFiles(path1, path2);
    
    if (identical) {
      Logger.info(`Files are identical: ${fileName1} and ${fileName2}`);
    } else {
      Logger.info(`Files differ: ${fileName1} and ${fileName2}`);
    }

    return identical;
  }

  /**
   * Format test data files (pretty print)
   */
  static formatDataFiles(): void {
    const files = ['users.json', 'products.json'];

    for (const file of files) {
      const filePath = path.join(this.dataDir, file);
      try {
        JsonReader.format(filePath);
        Logger.info(`Formatted: ${file}`);
      } catch (error) {
        Logger.error(`Failed to format ${file}: ${error}`);
      }
    }
  }

  /**
   * Get cache statistics
   */
  static getCacheStats(): void {
    const cacheSize = JsonReader.getCacheSize();
    const cachedFiles = JsonReader.getCachedFiles();

    Logger.info('='.repeat(60));
    Logger.info('JSON CACHE STATISTICS');
    Logger.info('='.repeat(60));
    Logger.info(`Cached files: ${cacheSize}`);
    
    if (cachedFiles.length > 0) {
      Logger.info('Cached file paths:');
      cachedFiles.forEach(file => Logger.info(`  - ${file}`));
    }
    
    Logger.info('='.repeat(60));
  }

  /**
   * Clear test data cache
   */
  static clearCache(fileName?: string): void {
    if (fileName) {
      const filePath = path.join(this.dataDir, fileName);
      JsonReader.clearCache(filePath);
    } else {
      JsonReader.clearCache();
    }
  }

  /**
   * Deep clone test data
   */
  static cloneData<T>(data: T): T {
    return JsonReader.deepClone(data);
  }

  /**
   * Export test data to different format
   */
  static exportToCSV(fileName: string, outputFileName: string): void {
    const fs = require('fs');
    
    const filePath = path.join(this.dataDir, fileName);
    const data = JsonReader.read<any>(filePath);

    // Extract array from data (users or products)
    const array = data.users || data.products || data;

    if (!Array.isArray(array)) {
      throw new Error('Data must contain an array');
    }

    // Convert to CSV
    const headers = Object.keys(array[0] || {});
    const csv = [
      headers.join(','),
      ...array.map((item: any) => 
        headers.map(header => JSON.stringify(item[header] || '')).join(',')
      )
    ].join('\n');

    // Write CSV
    const outputPath = path.join(process.cwd(), 'exports', outputFileName);
    
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(outputPath, csv, 'utf-8');
    Logger.info(`Data exported to CSV: ${outputPath}`);
  }

  /**
   * Generate mock test data
   */
  static generateMockData(type: 'users' | 'products', count: number): any[] {
    const mockData: any[] = [];

    for (let i = 1; i <= count; i++) {
      if (type === 'users') {
        mockData.push({
          id: `user${i}`,
          username: `testuser${i}`,
          password: `password${i}`,
          email: `testuser${i}@example.com`,
          createdAt: new Date().toISOString()
        });
      } else if (type === 'products') {
        mockData.push({
          id: `prod${i}`,
          name: `Product ${i}`,
          price: Math.floor(Math.random() * 1000) + 1,
          category: ['Electronics', 'Clothing', 'Books'][i % 3],
          inStock: Math.random() > 0.5,
          createdAt: new Date().toISOString()
        });
      }
    }

    Logger.info(`Generated ${count} mock ${type} records`);
    return mockData;
  }

  /**
   * Save mock data to file
   */
  static saveMockData(type: 'users' | 'products', count: number, fileName?: string): void {
    const mockData = this.generateMockData(type, count);
    const outputFileName = fileName || `mock-${type}.json`;
    const outputPath = path.join(this.dataDir, outputFileName);

    const wrapper = type === 'users' ? { users: mockData } : { products: mockData };
    JsonReader.write(outputPath, wrapper, { indent: 2 });
    Logger.info(`Mock data saved: ${outputPath}`);
  }
}
