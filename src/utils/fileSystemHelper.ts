import * as fs from 'fs';
import * as path from 'path';
import { Logger } from './logger';

/**
 * File system operation options
 */
export interface FileSystemOptions {
  encoding?: BufferEncoding;
  overwrite?: boolean;
  createDirs?: boolean;
}

/**
 * File filter options
 */
export interface FileFilterOptions {
  extensions?: string[];
  pattern?: RegExp;
  excludePattern?: RegExp;
  minSize?: number;
  maxSize?: number;
  modifiedAfter?: Date;
  modifiedBefore?: Date;
}

/**
 * File information
 */
export interface FileInfo {
  path: string;
  name: string;
  extension: string;
  size: number;
  created: Date;
  modified: Date;
  isFile: boolean;
  isDirectory: boolean;
}

/**
 * Directory statistics
 */
export interface DirectoryStats {
  totalFiles: number;
  totalDirs: number;
  totalSize: number;
  filesByExtension: Record<string, number>;
  largestFile: string;
  largestSize: number;
  oldestFile: string;
  newestFile: string;
}

/**
 * File system utility helper for common file operations
 */
export class FileSystemHelper {
  /**
   * Creates a directory if it doesn't exist
   * @param dirPath - Directory path to create
   * @returns true if directory was created or already exists
   */
  static ensureDir(dirPath: string): boolean {
    try {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        Logger.info(`Directory created: ${dirPath}`);
        return true;
      }
      return true;
    } catch (error) {
      Logger.error(`Failed to create directory ${dirPath}: ${error}`);
      throw new Error(`Failed to create directory ${dirPath}: ${(error as Error).message}`);
    }
  }

  /**
   * Creates multiple directories at once
   * @param dirPaths - Array of directory paths
   * @returns Array of created directories
   */
  static ensureDirs(dirPaths: string[]): string[] {
    const created: string[] = [];
    for (const dirPath of dirPaths) {
      if (this.ensureDir(dirPath)) {
        created.push(dirPath);
      }
    }
    return created;
  }

  /**
   * Cleans a directory (removes all contents)
   * @param dirPath - Directory path to clean
   */
  static cleanDir(dirPath: string): void {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Removes a directory and all its contents
   * @param dirPath - Directory path to remove
   */
  static removeDir(dirPath: string): void {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  }

  /**
   * Checks if a file exists
   * @param filePath - File path to check
   * @returns true if file exists
   */
  static fileExists(filePath: string): boolean {
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  }

  /**
   * Checks if a directory exists
   * @param dirPath - Directory path to check
   * @returns true if directory exists
   */
  static dirExists(dirPath: string): boolean {
    return fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory();
  }

  /**
   * Gets file size in bytes
   * @param filePath - File path
   * @returns File size in bytes
   */
  static getFileSize(filePath: string): number {
    if (this.fileExists(filePath)) {
      return fs.statSync(filePath).size;
    }
    return 0;
  }

  /**
   * Copies a file from source to destination
   * @param sourcePath - Source file path
   * @param destPath - Destination file path
   */
  static copyFile(sourcePath: string, destPath: string): void {
    this.ensureDir(path.dirname(destPath));
    fs.copyFileSync(sourcePath, destPath);
  }

  /**
   * Moves a file from source to destination
   * @param sourcePath - Source file path
   * @param destPath - Destination file path
   */
  static moveFile(sourcePath: string, destPath: string): void {
    this.ensureDir(path.dirname(destPath));
    fs.renameSync(sourcePath, destPath);
  }

  /**
   * Reads a JSON file and returns parsed content
   * @param filePath - JSON file path
   * @returns Parsed JSON content
   */
  static readJsonFile<T>(filePath: string): T {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  }

  /**
   * Writes JSON content to a file
   * @param filePath - File path to write to
   * @param content - Content to write
   */
  static writeJsonFile(filePath: string, content: any): void {
    this.ensureDir(path.dirname(filePath));
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf-8');
  }

  /**
   * Appends content to a file
   * @param filePath - File path
   * @param content - Content to append
   */
  static appendToFile(filePath: string, content: string): void {
    this.ensureDir(path.dirname(filePath));
    fs.appendFileSync(filePath, content, 'utf-8');
  }

  /**
   * Reads file content
   * @param filePath - File path
   * @returns File content as string
   */
  static readFile(filePath: string): string {
    return fs.readFileSync(filePath, 'utf-8');
  }

  /**
   * Writes content to a file
   * @param filePath - File path
   * @param content - Content to write
   */
  static writeFile(filePath: string, content: string): void {
    this.ensureDir(path.dirname(filePath));
    fs.writeFileSync(filePath, content, 'utf-8');
  }

  /**
   * Lists all files in a directory
   * @param dirPath - Directory path
   * @param recursive - Whether to list recursively
   * @returns Array of file paths
   */
  static listFiles(dirPath: string, recursive: boolean = false): string[] {
    const files: string[] = [];
    
    if (!this.dirExists(dirPath)) {
      return files;
    }

    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const itemPath = path.join(dirPath, item);
      const stat = fs.statSync(itemPath);
      
      if (stat.isFile()) {
        files.push(itemPath);
      } else if (stat.isDirectory() && recursive) {
        files.push(...this.listFiles(itemPath, true));
      }
    }
    
    return files;
  }

  /**
   * Gets directory size in bytes
   * @param dirPath - Directory path
   * @returns Total size in bytes
   */
  static getDirSize(dirPath: string): number {
    let size = 0;
    const files = this.listFiles(dirPath, true);
    
    for (const file of files) {
      size += this.getFileSize(file);
    }
    
    return size;
  }

  /**
   * Gets file information
   * @param filePath - File path
   * @returns File information object
   */
  static getFileInfo(filePath: string): FileInfo | null {
    try {
      if (!fs.existsSync(filePath)) {
        return null;
      }

      const stats = fs.statSync(filePath);
      const parsedPath = path.parse(filePath);

      return {
        path: filePath,
        name: parsedPath.name,
        extension: parsedPath.ext,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory()
      };
    } catch (error) {
      Logger.error(`Failed to get file info: ${error}`);
      return null;
    }
  }

  /**
   * Lists files with filtering options
   * @param dirPath - Directory path
   * @param options - Filter options
   * @returns Array of filtered file paths
   */
  static listFilesWithFilter(dirPath: string, options: FileFilterOptions = {}): string[] {
    const allFiles = this.listFiles(dirPath, true);
    
    return allFiles.filter(filePath => {
      const stats = fs.statSync(filePath);
      const ext = path.extname(filePath);

      // Extension filter
      if (options.extensions && !options.extensions.includes(ext)) {
        return false;
      }

      // Pattern filter
      if (options.pattern && !options.pattern.test(filePath)) {
        return false;
      }

      // Exclude pattern
      if (options.excludePattern && options.excludePattern.test(filePath)) {
        return false;
      }

      // Size filter
      if (options.minSize !== undefined && stats.size < options.minSize) {
        return false;
      }
      if (options.maxSize !== undefined && stats.size > options.maxSize) {
        return false;
      }

      // Date filter
      if (options.modifiedAfter && stats.mtime < options.modifiedAfter) {
        return false;
      }
      if (options.modifiedBefore && stats.mtime > options.modifiedBefore) {
        return false;
      }

      return true;
    });
  }

  /**
   * Gets directory statistics
   * @param dirPath - Directory path
   * @returns Directory statistics
   */
  static getDirectoryStats(dirPath: string): DirectoryStats {
    const files = this.listFiles(dirPath, true);
    const stats: DirectoryStats = {
      totalFiles: 0,
      totalDirs: 0,
      totalSize: 0,
      filesByExtension: {},
      largestFile: '',
      largestSize: 0,
      oldestFile: '',
      newestFile: ''
    };

    let oldestTime = Date.now();
    let newestTime = 0;

    for (const file of files) {
      try {
        const fileStats = fs.statSync(file);
        
        if (fileStats.isFile()) {
          stats.totalFiles++;
          stats.totalSize += fileStats.size;

          // Track largest file
          if (fileStats.size > stats.largestSize) {
            stats.largestSize = fileStats.size;
            stats.largestFile = file;
          }

          // Track oldest/newest
          const mtime = fileStats.mtime.getTime();
          if (mtime < oldestTime) {
            oldestTime = mtime;
            stats.oldestFile = file;
          }
          if (mtime > newestTime) {
            newestTime = mtime;
            stats.newestFile = file;
          }

          // Count by extension
          const ext = path.extname(file) || 'no-extension';
          stats.filesByExtension[ext] = (stats.filesByExtension[ext] || 0) + 1;
        } else if (fileStats.isDirectory()) {
          stats.totalDirs++;
        }
      } catch (error) {
        // Skip files that can't be accessed
      }
    }

    return stats;
  }

  /**
   * Copies directory recursively
   * @param sourcePath - Source directory path
   * @param destPath - Destination directory path
   */
  static copyDir(sourcePath: string, destPath: string): void {
    try {
      this.ensureDir(destPath);

      const items = fs.readdirSync(sourcePath);

      for (const item of items) {
        const sourceItemPath = path.join(sourcePath, item);
        const destItemPath = path.join(destPath, item);
        const stats = fs.statSync(sourceItemPath);

        if (stats.isFile()) {
          fs.copyFileSync(sourceItemPath, destItemPath);
        } else if (stats.isDirectory()) {
          this.copyDir(sourceItemPath, destItemPath);
        }
      }

      Logger.info(`Directory copied: ${sourcePath} -> ${destPath}`);
    } catch (error) {
      Logger.error(`Failed to copy directory: ${error}`);
      throw error;
    }
  }

  /**
   * Moves directory
   * @param sourcePath - Source directory path
   * @param destPath - Destination directory path
   */
  static moveDir(sourcePath: string, destPath: string): void {
    try {
      this.copyDir(sourcePath, destPath);
      this.removeDir(sourcePath);
      Logger.info(`Directory moved: ${sourcePath} -> ${destPath}`);
    } catch (error) {
      Logger.error(`Failed to move directory: ${error}`);
      throw error;
    }
  }

  /**
   * Finds files matching pattern
   * @param dirPath - Directory path
   * @param pattern - Search pattern (glob-like)
   * @param recursive - Search recursively
   * @returns Array of matching file paths
   */
  static findFiles(dirPath: string, pattern: string | RegExp, recursive: boolean = true): string[] {
    const allFiles = this.listFiles(dirPath, recursive);
    const regex = typeof pattern === 'string' 
      ? new RegExp(pattern.replace(/\*/g, '.*').replace(/\?/g, '.'))
      : pattern;

    return allFiles.filter(file => regex.test(file));
  }

  /**
   * Archives directory to zip (requires archiver)
   * Note: This is a placeholder - implement with archiver package if needed
   * @param sourcePath - Source directory
   * @param archivePath - Archive output path
   */
  static async archiveDir(sourcePath: string, archivePath: string): Promise<void> {
    Logger.info(`Archive functionality requires 'archiver' package`);
    throw new Error('Archive functionality not implemented. Install and configure archiver package.');
  }

  /**
   * Cleans old files from directory
   * @param dirPath - Directory path
   * @param olderThanDays - Remove files older than this many days
   * @returns Number of files removed
   */
  static cleanOldFiles(dirPath: string, olderThanDays: number): number {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const files = this.listFiles(dirPath, true);
    let removedCount = 0;

    for (const file of files) {
      try {
        const stats = fs.statSync(file);
        if (stats.mtime < cutoffDate) {
          fs.unlinkSync(file);
          removedCount++;
        }
      } catch (error) {
        Logger.error(`Failed to remove file ${file}: ${error}`);
      }
    }

    Logger.info(`Cleaned ${removedCount} old files from ${dirPath}`);
    return removedCount;
  }

  /**
   * Formats file size to human-readable string
   * @param bytes - Size in bytes
   * @returns Formatted size string
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  /**
   * Gets relative path from base
   * @param fromPath - Base path
   * @param toPath - Target path
   * @returns Relative path
   */
  static getRelativePath(fromPath: string, toPath: string): string {
    return path.relative(fromPath, toPath);
  }

  /**
   * Normalizes path separators
   * @param filePath - File path
   * @returns Normalized path
   */
  static normalizePath(filePath: string): string {
    return path.normalize(filePath).replace(/\\/g, '/');
  }

  /**
   * Joins path segments
   * @param segments - Path segments
   * @returns Joined path
   */
  static joinPath(...segments: string[]): string {
    return path.join(...segments);
  }

  /**
   * Gets file extension
   * @param filePath - File path
   * @returns File extension (with dot)
   */
  static getExtension(filePath: string): string {
    return path.extname(filePath);
  }

  /**
   * Gets file name without extension
   * @param filePath - File path
   * @returns File name without extension
   */
  static getBaseName(filePath: string): string {
    return path.parse(filePath).name;
  }

  /**
   * Gets directory name from path
   * @param filePath - File path
   * @returns Directory name
   */
  static getDirName(filePath: string): string {
    return path.dirname(filePath);
  }

  /**
   * Checks if path is absolute
   * @param filePath - File path
   * @returns True if absolute path
   */
  static isAbsolutePath(filePath: string): boolean {
    return path.isAbsolute(filePath);
  }

  /**
   * Resolves path to absolute
   * @param filePath - File path
   * @returns Absolute path
   */
  static resolvePath(filePath: string): string {
    return path.resolve(filePath);
  }

  /**
   * Creates a temporary file
   * @param prefix - File prefix
   * @param extension - File extension
   * @returns Temporary file path
   */
  static createTempFile(prefix: string = 'temp', extension: string = '.tmp'): string {
    const tempDir = this.joinPath(process.cwd(), 'temp');
    this.ensureDir(tempDir);
    
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    const fileName = `${prefix}-${timestamp}-${random}${extension}`;
    const tempPath = this.joinPath(tempDir, fileName);

    fs.writeFileSync(tempPath, '', 'utf-8');
    Logger.info(`Temporary file created: ${tempPath}`);
    
    return tempPath;
  }

  /**
   * Creates a temporary directory
   * @param prefix - Directory prefix
   * @returns Temporary directory path
   */
  static createTempDir(prefix: string = 'temp'): string {
    const tempDir = this.joinPath(process.cwd(), 'temp');
    this.ensureDir(tempDir);
    
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    const dirName = `${prefix}-${timestamp}-${random}`;
    const tempPath = this.joinPath(tempDir, dirName);

    this.ensureDir(tempPath);
    Logger.info(`Temporary directory created: ${tempPath}`);
    
    return tempPath;
  }

  /**
   * Removes all temporary files and directories
   */
  static cleanTempFiles(): void {
    const tempDir = this.joinPath(process.cwd(), 'temp');
    if (this.dirExists(tempDir)) {
      this.removeDir(tempDir);
      Logger.info('Temporary files cleaned');
    }
  }

  /**
   * Reads file with encoding
   * @param filePath - File path
   * @param encoding - File encoding
   * @returns File content
   */
  static readFileWithEncoding(filePath: string, encoding: BufferEncoding = 'utf-8'): string {
    try {
      return fs.readFileSync(filePath, encoding);
    } catch (error) {
      Logger.error(`Failed to read file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Writes file with options
   * @param filePath - File path
   * @param content - Content to write
   * @param options - File system options
   */
  static writeFileWithOptions(
    filePath: string, 
    content: string, 
    options: FileSystemOptions = {}
  ): void {
    try {
      const { encoding = 'utf-8', overwrite = true, createDirs = true } = options;

      // Check if file exists and overwrite is false
      if (!overwrite && this.fileExists(filePath)) {
        throw new Error(`File already exists and overwrite is disabled: ${filePath}`);
      }

      // Create parent directories if needed
      if (createDirs) {
        this.ensureDir(path.dirname(filePath));
      }

      fs.writeFileSync(filePath, content, encoding);
      Logger.info(`File written: ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to write file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Appends content to file with options
   * @param filePath - File path
   * @param content - Content to append
   * @param options - File system options
   */
  static appendToFileWithOptions(
    filePath: string,
    content: string,
    options: FileSystemOptions = {}
  ): void {
    try {
      const { encoding = 'utf-8', createDirs = true } = options;

      if (createDirs) {
        this.ensureDir(path.dirname(filePath));
      }

      fs.appendFileSync(filePath, content, encoding);
    } catch (error) {
      Logger.error(`Failed to append to file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Reads JSON file with error handling
   * @param filePath - JSON file path
   * @param defaultValue - Default value if file doesn't exist or is invalid
   * @returns Parsed JSON content or default value
   */
  static readJsonFileSafe<T>(filePath: string, defaultValue?: T): T | null {
    try {
      if (!this.fileExists(filePath)) {
        return defaultValue !== undefined ? defaultValue : null;
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content) as T;
    } catch (error) {
      Logger.error(`Failed to read JSON file ${filePath}: ${error}`);
      return defaultValue !== undefined ? defaultValue : null;
    }
  }

  /**
   * Writes JSON file with formatting options
   * @param filePath - File path
   * @param content - Content to write
   * @param indent - Indentation spaces (default 2)
   */
  static writeJsonFileFormatted(filePath: string, content: any, indent: number = 2): void {
    try {
      this.ensureDir(path.dirname(filePath));
      fs.writeFileSync(filePath, JSON.stringify(content, null, indent), 'utf-8');
      Logger.info(`JSON file written: ${filePath}`);
    } catch (error) {
      Logger.error(`Failed to write JSON file ${filePath}: ${error}`);
      throw error;
    }
  }

  /**
   * Watches file for changes (basic implementation)
   * @param filePath - File path to watch
   * @param callback - Callback function on change
   * @returns FSWatcher instance
   */
  static watchFile(filePath: string, callback: (eventType: string, filename: string | null) => void): fs.FSWatcher {
    Logger.info(`Watching file: ${filePath}`);
    return fs.watch(filePath, callback);
  }

  /**
   * Watches directory for changes
   * @param dirPath - Directory path to watch
   * @param callback - Callback function on change
   * @returns FSWatcher instance
   */
  static watchDirectory(dirPath: string, callback: (eventType: string, filename: string | null) => void): fs.FSWatcher {
    Logger.info(`Watching directory: ${dirPath}`);
    return fs.watch(dirPath, { recursive: true }, callback);
  }
}
