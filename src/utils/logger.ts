import * as fs from 'fs';
import * as path from 'path';
import { getEnv, getEnvBoolean } from './envManager';

/**
 * Log levels
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

/**
 * Log level names
 */
const LogLevelNames: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR',
  [LogLevel.FATAL]: 'FATAL'
};

/**
 * Log level colors (for console)
 */
const LogLevelColors: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: '\x1b[36m', // Cyan
  [LogLevel.INFO]: '\x1b[32m',  // Green
  [LogLevel.WARN]: '\x1b[33m',  // Yellow
  [LogLevel.ERROR]: '\x1b[31m', // Red
  [LogLevel.FATAL]: '\x1b[35m'  // Magenta
};

const ResetColor = '\x1b[0m';

/**
 * Logger configuration
 */
export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  logFilePath?: string;
  enableColors: boolean;
  enableTimestamp: boolean;
  enableStackTrace: boolean;
  maxLogFileSize?: number; // in bytes
  maxLogFiles?: number;
}

/**
 * Log entry
 */
export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  category?: string;
  metadata?: any;
  stackTrace?: string;
}

/**
 * Advanced Logger class with multiple features
 */
export class Logger {
  private static config: LoggerConfig = {
    level: LogLevel.INFO,
    enableConsole: true,
    enableFile: false,
    enableColors: true,
    enableTimestamp: true,
    enableStackTrace: false,
    maxLogFileSize: 10 * 1024 * 1024, // 10MB
    maxLogFiles: 5
  };

  private static logBuffer: LogEntry[] = [];
  private static maxBufferSize = 100;
  private static flushInterval: NodeJS.Timeout | null = null;

  /**
   * Initialize logger with configuration
   */
  static initialize(config?: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };

    // Load configuration from environment
    const envLogLevel = getEnv('LOG_LEVEL', 'info').toLowerCase();
    const logLevelMap: Record<string, LogLevel> = {
      'debug': LogLevel.DEBUG,
      'info': LogLevel.INFO,
      'warn': LogLevel.WARN,
      'error': LogLevel.ERROR,
      'fatal': LogLevel.FATAL
    };
    
    if (envLogLevel in logLevelMap) {
      this.config.level = logLevelMap[envLogLevel];
    }

    // Set default log file path if file logging is enabled
    if (this.config.enableFile && !this.config.logFilePath) {
      this.config.logFilePath = path.join(process.cwd(), 'reports', 'logs', 'test.log');
    }

    // Create log directory if needed
    if (this.config.enableFile && this.config.logFilePath) {
      const logDir = path.dirname(this.config.logFilePath);
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
    }

    // Start auto-flush for file logging
    if (this.config.enableFile && !this.flushInterval) {
      this.flushInterval = setInterval(() => this.flush(), 5000);
    }
  }

  /**
   * Set log level
   */
  static setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  /**
   * Get current log level
   */
  static getLevel(): LogLevel {
    return this.config.level;
  }

  /**
   * Enable file logging
   */
  static enableFileLogging(logFilePath?: string): void {
    this.config.enableFile = true;
    if (logFilePath) {
      this.config.logFilePath = logFilePath;
    }
    this.initialize();
  }

  /**
   * Disable file logging
   */
  static disableFileLogging(): void {
    this.config.enableFile = false;
    this.flush();
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
  }

  /**
   * Debug log
   */
  static debug(message: string, metadata?: any): void {
    this.log(LogLevel.DEBUG, message, undefined, metadata);
  }

  /**
   * Info log (backward compatible)
   */
  static info(message: string, metadata?: any): void {
    this.log(LogLevel.INFO, message, undefined, metadata);
  }

  /**
   * Warning log
   */
  static warn(message: string, metadata?: any): void {
    this.log(LogLevel.WARN, message, undefined, metadata);
  }

  /**
   * Error log (backward compatible)
   */
  static error(message: string, error?: Error | any, metadata?: any): void {
    const errorMessage = error instanceof Error ? `${message}: ${error.message}` : message;
    const stackTrace = error instanceof Error ? error.stack : undefined;
    this.log(LogLevel.ERROR, errorMessage, undefined, metadata, stackTrace);
  }

  /**
   * Fatal log
   */
  static fatal(message: string, error?: Error | any, metadata?: any): void {
    const errorMessage = error instanceof Error ? `${message}: ${error.message}` : message;
    const stackTrace = error instanceof Error ? error.stack : undefined;
    this.log(LogLevel.FATAL, errorMessage, undefined, metadata, stackTrace);
  }

  /**
   * Log with category
   */
  static logWithCategory(level: LogLevel, category: string, message: string, metadata?: any): void {
    this.log(level, message, category, metadata);
  }

  /**
   * Group start
   */
  static group(label: string): void {
    if (this.config.enableConsole) {
      console.group(label);
    }
  }

  /**
   * Group end
   */
  static groupEnd(): void {
    if (this.config.enableConsole) {
      console.groupEnd();
    }
  }

  /**
   * Table log
   */
  static table(data: any): void {
    if (this.config.enableConsole && this.config.level <= LogLevel.INFO) {
      console.table(data);
    }
  }

  /**
   * Start timer
   */
  static time(label: string): void {
    if (this.config.enableConsole) {
      console.time(label);
    }
  }

  /**
   * End timer
   */
  static timeEnd(label: string): void {
    if (this.config.enableConsole) {
      console.timeEnd(label);
    }
  }

  /**
   * Assert
   */
  static assert(condition: boolean, message: string): void {
    if (!condition) {
      this.error(`Assertion failed: ${message}`);
    }
  }

  /**
   * Main log method
   */
  private static log(
    level: LogLevel,
    message: string,
    category?: string,
    metadata?: any,
    stackTrace?: string
  ): void {
    // Check if log level is enabled
    if (level < this.config.level) {
      return;
    }

    const timestamp = new Date().toISOString();
    const logEntry: LogEntry = {
      timestamp,
      level,
      message,
      category,
      metadata,
      stackTrace
    };

    // Console logging
    if (this.config.enableConsole) {
      this.logToConsole(logEntry);
    }

    // File logging
    if (this.config.enableFile) {
      this.logBuffer.push(logEntry);
      if (this.logBuffer.length >= this.maxBufferSize) {
        this.flush();
      }
    }
  }

  /**
   * Log to console
   */
  private static logToConsole(entry: LogEntry): void {
    const levelName = LogLevelNames[entry.level];
    const color = this.config.enableColors ? LogLevelColors[entry.level] : '';
    const reset = this.config.enableColors ? ResetColor : '';
    
    let logMessage = '';

    if (this.config.enableTimestamp) {
      logMessage += `[${entry.timestamp}] `;
    }

    logMessage += `${color}[${levelName}]${reset}`;

    if (entry.category) {
      logMessage += ` [${entry.category}]`;
    }

    logMessage += ` ${entry.message}`;

    // Choose console method based on level
    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(logMessage);
        break;
      case LogLevel.INFO:
        console.log(logMessage);
        break;
      case LogLevel.WARN:
        console.warn(logMessage);
        break;
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        console.error(logMessage);
        break;
    }

    // Log metadata if present
    if (entry.metadata) {
      console.log('Metadata:', entry.metadata);
    }

    // Log stack trace if present and enabled
    if (entry.stackTrace && this.config.enableStackTrace) {
      console.error('Stack trace:', entry.stackTrace);
    }
  }

  /**
   * Flush log buffer to file
   */
  static flush(): void {
    if (!this.config.enableFile || this.logBuffer.length === 0) {
      return;
    }

    try {
      const logFilePath = this.config.logFilePath!;

      // Check log file size and rotate if needed
      this.rotateLogFileIfNeeded(logFilePath);

      // Format log entries
      const logLines = this.logBuffer.map(entry => this.formatLogEntry(entry)).join('\n') + '\n';

      // Append to log file
      fs.appendFileSync(logFilePath, logLines, 'utf-8');

      // Clear buffer
      this.logBuffer = [];
    } catch (error) {
      console.error('Failed to flush logs to file:', error);
    }
  }

  /**
   * Format log entry for file
   */
  private static formatLogEntry(entry: LogEntry): string {
    const levelName = LogLevelNames[entry.level];
    let line = `[${entry.timestamp}] [${levelName}]`;

    if (entry.category) {
      line += ` [${entry.category}]`;
    }

    line += ` ${entry.message}`;

    if (entry.metadata) {
      line += ` | Metadata: ${JSON.stringify(entry.metadata)}`;
    }

    if (entry.stackTrace) {
      line += `\nStack: ${entry.stackTrace}`;
    }

    return line;
  }

  /**
   * Rotate log file if size exceeds limit
   */
  private static rotateLogFileIfNeeded(logFilePath: string): void {
    try {
      if (!fs.existsSync(logFilePath)) {
        return;
      }

      const stats = fs.statSync(logFilePath);
      const maxSize = this.config.maxLogFileSize || 10 * 1024 * 1024;

      if (stats.size >= maxSize) {
        // Rotate logs
        const maxFiles = this.config.maxLogFiles || 5;
        const logDir = path.dirname(logFilePath);
        const logBaseName = path.basename(logFilePath, path.extname(logFilePath));
        const logExt = path.extname(logFilePath);

        // Remove oldest log file if at limit
        const oldestLogPath = path.join(logDir, `${logBaseName}.${maxFiles - 1}${logExt}`);
        if (fs.existsSync(oldestLogPath)) {
          fs.unlinkSync(oldestLogPath);
        }

        // Rotate existing log files
        for (let i = maxFiles - 2; i >= 0; i--) {
          const currentPath = i === 0 
            ? logFilePath 
            : path.join(logDir, `${logBaseName}.${i}${logExt}`);
          
          const nextPath = path.join(logDir, `${logBaseName}.${i + 1}${logExt}`);

          if (fs.existsSync(currentPath)) {
            fs.renameSync(currentPath, nextPath);
          }
        }
      }
    } catch (error) {
      console.error('Failed to rotate log file:', error);
    }
  }

  /**
   * Get log file contents
   */
  static getLogFileContents(lines?: number): string | null {
    try {
      if (!this.config.logFilePath || !fs.existsSync(this.config.logFilePath)) {
        return null;
      }

      const content = fs.readFileSync(this.config.logFilePath, 'utf-8');

      if (lines) {
        const allLines = content.split('\n');
        return allLines.slice(-lines).join('\n');
      }

      return content;
    } catch (error) {
      console.error('Failed to read log file:', error);
      return null;
    }
  }

  /**
   * Clear log file
   */
  static clearLogFile(): void {
    try {
      if (this.config.logFilePath && fs.existsSync(this.config.logFilePath)) {
        fs.writeFileSync(this.config.logFilePath, '', 'utf-8');
        this.info('Log file cleared');
      }
    } catch (error) {
      console.error('Failed to clear log file:', error);
    }
  }

  /**
   * Get log statistics
   */
  static getStatistics(): { bufferSize: number; fileSize: number } {
    let fileSize = 0;

    try {
      if (this.config.logFilePath && fs.existsSync(this.config.logFilePath)) {
        fileSize = fs.statSync(this.config.logFilePath).size;
      }
    } catch (error) {
      // Ignore error
    }

    return {
      bufferSize: this.logBuffer.length,
      fileSize
    };
  }

  /**
   * Cleanup (call on exit)
   */
  static cleanup(): void {
    this.flush();
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
  }

  /**
   * Create child logger with category
   */
  static createLogger(category: string): CategoryLogger {
    return new CategoryLogger(category);
  }
}

/**
 * Category-specific logger
 */
export class CategoryLogger {
  constructor(private category: string) {}

  debug(message: string, metadata?: any): void {
    Logger.logWithCategory(LogLevel.DEBUG, this.category, message, metadata);
  }

  info(message: string, metadata?: any): void {
    Logger.logWithCategory(LogLevel.INFO, this.category, message, metadata);
  }

  warn(message: string, metadata?: any): void {
    Logger.logWithCategory(LogLevel.WARN, this.category, message, metadata);
  }

  error(message: string, error?: Error | any, metadata?: any): void {
    const errorMessage = error instanceof Error ? `${message}: ${error.message}` : message;
    Logger.logWithCategory(LogLevel.ERROR, this.category, errorMessage, metadata);
  }

  fatal(message: string, error?: Error | any, metadata?: any): void {
    const errorMessage = error instanceof Error ? `${message}: ${error.message}` : message;
    Logger.logWithCategory(LogLevel.FATAL, this.category, errorMessage, metadata);
  }
}

// Initialize logger with default settings
Logger.initialize();
