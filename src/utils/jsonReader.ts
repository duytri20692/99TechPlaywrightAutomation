import fs from 'fs';
import * as path from 'path';
import { Logger } from './logger';

/**
 * JSON read options
 */
export interface JsonReadOptions {
  encoding?: BufferEncoding;
  reviver?: (key: string, value: any) => any;
  cache?: boolean;
}

/**
 * JSON write options
 */
export interface JsonWriteOptions {
  encoding?: BufferEncoding;
  indent?: number | string;
  replacer?: (key: string, value: any) => any;
  ensureDir?: boolean;
}

/**
 * JSON validation result
 */
export interface JsonValidationResult {
  valid: boolean;
  errors: string[];
  data?: any;
}

/**
 * JSON schema validation (basic)
 */
export interface JsonSchema {
  type?: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  required?: string[];
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
}

/**
 * JSON Reader class with advanced features
 */
export class JsonReader {
  private static cache: Map<string, any> = new Map();

  /**
   * Read JSON file with options
   * @param filePath - Path to JSON file
   * @param options - Read options
   * @returns Parsed JSON data
   */
  static read<T>(filePath: string, options: JsonReadOptions = {}): T {
    try {
      const { encoding = 'utf-8', reviver, cache = false } = options;

      // Check cache
      if (cache && this.cache.has(filePath)) {
        Logger.info(`Reading JSON from cache: ${filePath}`);
        return this.cache.get(filePath) as T;
      }

      // Validate file exists
      if (!fs.existsSync(filePath)) {
        throw new Error(`JSON file not found: ${filePath}`);
      }

      // Read and parse
      const content = fs.readFileSync(filePath, encoding);
      const data = JSON.parse(content, reviver) as T;

      // Cache if requested
      if (cache) {
        this.cache.set(filePath, data);
      }

      Logger.info(`JSON file read successfully: ${filePath}`);
      return data;
    } catch (error) {
      Logger.error(`Failed to read JSON file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Read JSON file safely with default value
   * @param filePath - Path to JSON file
   * @param defaultValue - Default value if file doesn't exist or is invalid
   * @param options - Read options
   * @returns Parsed JSON data or default value
   */
  static readSafe<T>(
    filePath: string,
    defaultValue: T,
    options: JsonReadOptions = {}
  ): T {
    try {
      return this.read<T>(filePath, options);
    } catch (error) {
      Logger.info(`Using default value for ${filePath}`);
      return defaultValue;
    }
  }

  /**
   * Read multiple JSON files
   * @param filePaths - Array of file paths
   * @param options - Read options
   * @returns Array of parsed JSON data
   */
  static readMultiple<T>(
    filePaths: string[],
    options: JsonReadOptions = {}
  ): T[] {
    const results: T[] = [];

    for (const filePath of filePaths) {
      try {
        results.push(this.read<T>(filePath, options));
      } catch (error) {
        Logger.error(`Failed to read ${filePath}: ${error}`);
      }
    }

    return results;
  }

  /**
   * Read all JSON files from directory
   * @param dirPath - Directory path
   * @param recursive - Read recursively
   * @param options - Read options
   * @returns Array of parsed JSON data
   */
  static readFromDirectory<T>(
    dirPath: string,
    recursive: boolean = false,
    options: JsonReadOptions = {}
  ): T[] {
    const results: T[] = [];

    if (!fs.existsSync(dirPath)) {
      Logger.error(`Directory not found: ${dirPath}`);
      return results;
    }

    const files = this.listJsonFiles(dirPath, recursive);

    for (const file of files) {
      try {
        results.push(this.read<T>(file, options));
      } catch (error) {
        Logger.error(`Failed to read ${file}: ${error}`);
      }
    }

    Logger.info(`Read ${results.length} JSON files from ${dirPath}`);
    return results;
  }

  /**
   * Write JSON to file
   * @param filePath - Path to JSON file
   * @param data - Data to write
   * @param options - Write options
   */
  static write(
    filePath: string,
    data: any,
    options: JsonWriteOptions = {}
  ): void {
    try {
      const {
        encoding = 'utf-8',
        indent = 2,
        replacer,
        ensureDir = true
      } = options;

      // Ensure directory exists
      if (ensureDir) {
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
      }

      // Stringify and write
      const content = JSON.stringify(data, replacer as any, indent);
      fs.writeFileSync(filePath, content, encoding);

      // Update cache
      this.cache.set(filePath, data);

      Logger.info(`JSON file written: ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to write JSON file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Update JSON file (merge with existing)
   * @param filePath - Path to JSON file
   * @param updates - Updates to apply
   * @param options - Write options
   */
  static update(
    filePath: string,
    updates: any,
    options: JsonWriteOptions = {}
  ): void {
    try {
      const existing = this.readSafe(filePath, {});
      const merged = { ...existing, ...updates };
      this.write(filePath, merged, options);
      Logger.info(`JSON file updated: ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to update JSON file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Append to JSON array file
   * @param filePath - Path to JSON file
   * @param item - Item to append
   * @param options - Write options
   */
  static append(
    filePath: string,
    item: any,
    options: JsonWriteOptions = {}
  ): void {
    try {
      const existing = this.readSafe<any[]>(filePath, []);

      if (!Array.isArray(existing)) {
        throw new Error('Cannot append to non-array JSON');
      }

      existing.push(item);
      this.write(filePath, existing, options);
      Logger.info(`Item appended to JSON file: ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to append to JSON file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Validate JSON structure against schema (basic validation)
   * @param data - Data to validate
   * @param schema - JSON schema
   * @returns Validation result
   */
  static validate(data: any, schema: JsonSchema): JsonValidationResult {
    const errors: string[] = [];

    // Type validation
    if (schema.type) {
      const actualType = Array.isArray(data) ? 'array' : typeof data;
      if (actualType !== schema.type) {
        errors.push(`Expected type ${schema.type}, got ${actualType}`);
      }
    }

    // Required properties validation (for objects)
    if (schema.required && typeof data === 'object' && !Array.isArray(data)) {
      for (const prop of schema.required) {
        if (!(prop in data)) {
          errors.push(`Required property missing: ${prop}`);
        }
      }
    }

    // Properties validation (for objects)
    if (schema.properties && typeof data === 'object' && !Array.isArray(data)) {
      for (const [prop, propSchema] of Object.entries(schema.properties)) {
        if (prop in data) {
          const propResult = this.validate(data[prop], propSchema);
          errors.push(...propResult.errors.map(e => `${prop}.${e}`));
        }
      }
    }

    // Array items validation
    if (schema.items && Array.isArray(data)) {
      data.forEach((item, index) => {
        const itemResult = this.validate(item, schema.items!);
        errors.push(...itemResult.errors.map(e => `[${index}].${e}`));
      });
    }

    return {
      valid: errors.length === 0,
      errors,
      data: errors.length === 0 ? data : undefined
    };
  }

  /**
   * Validate JSON file
   * @param filePath - Path to JSON file
   * @param schema - JSON schema
   * @returns Validation result
   */
  static validateFile(filePath: string, schema: JsonSchema): JsonValidationResult {
    try {
      const data = this.read(filePath);
      return this.validate(data, schema);
    } catch (error) {
      return {
        valid: false,
        errors: [`Failed to read file: ${error}`]
      };
    }
  }

  /**
   * Parse JSON string safely
   * @param jsonString - JSON string
   * @param defaultValue - Default value if parsing fails
   * @returns Parsed data or default value
   */
  static parseSafe<T>(jsonString: string, defaultValue?: T): T | undefined {
    try {
      return JSON.parse(jsonString) as T;
    } catch (error) {
      Logger.error(`Failed to parse JSON: ${error}`);
      return defaultValue;
    }
  }

  /**
   * Stringify data safely
   * @param data - Data to stringify
   * @param indent - Indentation
   * @returns JSON string or null on error
   */
  static stringifySafe(data: any, indent?: number | string): string | null {
    try {
      return JSON.stringify(data, null, indent);
    } catch (error) {
      Logger.error(`Failed to stringify data: ${error}`);
      return null;
    }
  }

  /**
   * Deep clone object using JSON
   * @param data - Data to clone
   * @returns Cloned data
   */
  static deepClone<T>(data: T): T {
    try {
      return JSON.parse(JSON.stringify(data));
    } catch (error) {
      Logger.error(`Failed to deep clone: ${error}`);
      throw error;
    }
  }

  /**
   * Merge JSON files
   * @param filePaths - Array of file paths
   * @param outputPath - Output file path
   * @param options - Write options
   */
  static mergeFiles(
    filePaths: string[],
    outputPath: string,
    options: JsonWriteOptions = {}
  ): void {
    try {
      const merged: any[] = [];

      for (const filePath of filePaths) {
        try {
          const data = this.read(filePath);
          if (Array.isArray(data)) {
            merged.push(...data);
          } else {
            merged.push(data);
          }
        } catch (error) {
          Logger.error(`Failed to read ${filePath}: ${error}`);
        }
      }

      this.write(outputPath, merged, options);
      Logger.info(`Merged ${filePaths.length} files into ${outputPath}`);
    } catch (error) {
      Logger.error(`Failed to merge JSON files: ${error}`);
      throw error;
    }
  }

  /**
   * Compare two JSON files
   * @param filePath1 - First file path
   * @param filePath2 - Second file path
   * @returns True if files have identical content
   */
  static compareFiles(filePath1: string, filePath2: string): boolean {
    try {
      const data1 = this.read(filePath1);
      const data2 = this.read(filePath2);

      const str1 = JSON.stringify(data1);
      const str2 = JSON.stringify(data2);

      return str1 === str2;
    } catch (error) {
      Logger.error(`Failed to compare files: ${error}`);
      return false;
    }
  }

  /**
   * Get value from nested JSON path
   * @param data - JSON data
   * @param path - Dot-separated path (e.g., 'user.address.city')
   * @param defaultValue - Default value if path not found
   * @returns Value at path or default value
   */
  static getValueByPath(data: any, jsonPath: string, defaultValue?: any): any {
    try {
      const keys = jsonPath.split('.');
      let current = data;

      for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
          current = current[key];
        } else {
          return defaultValue;
        }
      }

      return current;
    } catch (error) {
      return defaultValue;
    }
  }

  /**
   * Set value at nested JSON path
   * @param data - JSON data
   * @param path - Dot-separated path
   * @param value - Value to set
   * @returns Modified data
   */
  static setValueByPath(data: any, jsonPath: string, value: any): any {
    const keys = jsonPath.split('.');
    const lastKey = keys.pop()!;
    let current = data;

    for (const key of keys) {
      if (!(key in current)) {
        current[key] = {};
      }
      current = current[key];
    }

    current[lastKey] = value;
    return data;
  }

  /**
   * Filter JSON array
   * @param data - JSON array data
   * @param predicate - Filter function
   * @returns Filtered array
   */
  static filter<T>(data: T[], predicate: (item: T) => boolean): T[] {
    if (!Array.isArray(data)) {
      throw new Error('Data must be an array');
    }
    return data.filter(predicate);
  }

  /**
   * Find item in JSON array
   * @param data - JSON array data
   * @param predicate - Find function
   * @returns Found item or undefined
   */
  static find<T>(data: T[], predicate: (item: T) => boolean): T | undefined {
    if (!Array.isArray(data)) {
      throw new Error('Data must be an array');
    }
    return data.find(predicate);
  }

  /**
   * Transform JSON data
   * @param data - JSON data
   * @param transformer - Transform function
   * @returns Transformed data
   */
  static transform<T, U>(data: T[], transformer: (item: T) => U): U[] {
    if (!Array.isArray(data)) {
      throw new Error('Data must be an array');
    }
    return data.map(transformer);
  }

  /**
   * Clear cache
   * @param filePath - Optional specific file to clear, or all if not provided
   */
  static clearCache(filePath?: string): void {
    if (filePath) {
      this.cache.delete(filePath);
      Logger.info(`Cache cleared for: ${filePath}`);
    } else {
      this.cache.clear();
      Logger.info('All JSON cache cleared');
    }
  }

  /**
   * Get cache size
   * @returns Number of cached files
   */
  static getCacheSize(): number {
    return this.cache.size;
  }

  /**
   * Get all cached file paths
   * @returns Array of cached file paths
   */
  static getCachedFiles(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Pretty print JSON
   * @param data - Data to print
   * @param indent - Indentation
   */
  static prettyPrint(data: any, indent: number = 2): void {
    console.log(JSON.stringify(data, null, indent));
  }

  /**
   * Minify JSON file
   * @param filePath - Path to JSON file
   * @param outputPath - Output path (optional, overwrites if not provided)
   */
  static minify(filePath: string, outputPath?: string): void {
    const data = this.read(filePath);
    const output = outputPath || filePath;
    this.write(output, data, { indent: 0 });
    Logger.info(`JSON minified: ${output}`);
  }

  /**
   * Format JSON file (pretty print)
   * @param filePath - Path to JSON file
   * @param outputPath - Output path (optional, overwrites if not provided)
   * @param indent - Indentation
   */
  static format(filePath: string, outputPath?: string, indent: number = 2): void {
    const data = this.read(filePath);
    const output = outputPath || filePath;
    this.write(output, data, { indent });
    Logger.info(`JSON formatted: ${output}`);
  }

  // Private helper methods

  /**
   * List all JSON files in directory
   * @param dirPath - Directory path
   * @param recursive - Search recursively
   * @returns Array of JSON file paths
   */
  private static listJsonFiles(dirPath: string, recursive: boolean): string[] {
    const jsonFiles: string[] = [];

    const items = fs.readdirSync(dirPath);

    for (const item of items) {
      const itemPath = path.join(dirPath, item);
      const stats = fs.statSync(itemPath);

      if (stats.isFile() && path.extname(itemPath) === '.json') {
        jsonFiles.push(itemPath);
      } else if (stats.isDirectory() && recursive) {
        jsonFiles.push(...this.listJsonFiles(itemPath, true));
      }
    }

    return jsonFiles;
  }
}

/**
 * Backward compatible function for simple JSON reading
 * @param filePath - Path to JSON file
 * @returns Parsed JSON data
 */
export function readJson<T>(filePath: string): T {
  return JsonReader.read<T>(filePath);
}

/**
 * Read JSON with default value
 * @param filePath - Path to JSON file
 * @param defaultValue - Default value if file doesn't exist
 * @returns Parsed JSON data or default value
 */
export function readJsonSafe<T>(filePath: string, defaultValue: T): T {
  return JsonReader.readSafe<T>(filePath, defaultValue);
}

/**
 * Write JSON to file
 * @param filePath - Path to JSON file
 * @param data - Data to write
 * @param indent - Indentation (default 2)
 */
export function writeJson(filePath: string, data: any, indent: number = 2): void {
  JsonReader.write(filePath, data, { indent });
}
