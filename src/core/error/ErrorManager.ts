import fs from 'fs';
import path from 'path';
import { Logger } from '../../utils/logger';
import { FileSystemHelper } from '../../utils/fileSystemHelper';

export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum ErrorCategory {
  NETWORK = 'NETWORK',
  TIMEOUT = 'TIMEOUT',
  ASSERTION = 'ASSERTION',
  ELEMENT_NOT_FOUND = 'ELEMENT_NOT_FOUND',
  AUTHENTICATION = 'AUTHENTICATION',
  UNKNOWN = 'UNKNOWN'
}

export interface ErrorContext {
  testName?: string;
  testFile?: string;
  url?: string;
  screenshot?: string;
  timestamp?: Date;
  severity?: ErrorSeverity;
  category?: ErrorCategory;
  additionalInfo?: Record<string, any>;
}

export class CustomTestError extends Error {
  public readonly severity: ErrorSeverity;
  public readonly category: ErrorCategory;
  public readonly context: ErrorContext;

  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    category: ErrorCategory = ErrorCategory.UNKNOWN,
    context: ErrorContext = {}
  ) {
    super(message);
    this.name = 'CustomTestError';
    this.severity = severity;
    this.category = category;
    this.context = {
      ...context,
      timestamp: new Date(),
      severity,
      category
    };
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ErrorManager {
  private static errorLogPath = path.join(process.cwd(), 'reports', 'logs', 'error.log');
  private static errorContextDir = path.join(process.cwd(), 'reports', 'logs', 'context');

  static initialize(): void {
    const logsDir = path.dirname(this.errorLogPath);
    FileSystemHelper.ensureDir(logsDir);
    FileSystemHelper.ensureDir(this.errorContextDir);
  }

  static log(error: Error, context?: ErrorContext): void {
    this.initialize();

    const timestamp = new Date().toISOString();
    const errorMessage = this.formatError(error, context, timestamp);

    try {
      fs.appendFileSync(this.errorLogPath, errorMessage);
      Logger.error(`Error logged: ${error.message}`);

      // Save detailed context if provided
      if (context) {
        this.saveErrorContext(error, context, timestamp);
      }
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
  }

  static handle(error: Error, context?: ErrorContext): never {
    this.log(error, context);
    throw error;
  }

  static handleGracefully(error: Error, context?: ErrorContext, fallbackMessage?: string): void {
    this.log(error, context);
    Logger.error(fallbackMessage || `An error occurred: ${error.message}`);
  }

  static async handleAsync(
    promise: Promise<any>,
    context?: ErrorContext,
    fallbackValue?: any
  ): Promise<any> {
    try {
      return await promise;
    } catch (error) {
      this.log(error as Error, context);
      if (fallbackValue !== undefined) {
        Logger.error(`Error handled, returning fallback value`);
        return fallbackValue;
      }
      throw error;
    }
  }

  static wrap<T extends (...args: any[]) => any>(
    fn: T,
    context?: ErrorContext
  ): (...args: Parameters<T>) => ReturnType<T> {
    return (...args: Parameters<T>): ReturnType<T> => {
      try {
        return fn(...args);
      } catch (error) {
        this.log(error as Error, context);
        throw error;
      }
    };
  }

  static categorizeError(error: Error): ErrorCategory {
    const message = error.message.toLowerCase();
    const stack = error.stack?.toLowerCase() || '';

    if (message.includes('timeout') || message.includes('timed out')) {
      return ErrorCategory.TIMEOUT;
    }
    if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
      return ErrorCategory.NETWORK;
    }
    if (message.includes('expected') || message.includes('assertion') || stack.includes('expect')) {
      return ErrorCategory.ASSERTION;
    }
    if (message.includes('element') || message.includes('selector') || message.includes('not found')) {
      return ErrorCategory.ELEMENT_NOT_FOUND;
    }
    if (message.includes('auth') || message.includes('unauthorized') || message.includes('forbidden')) {
      return ErrorCategory.AUTHENTICATION;
    }
    return ErrorCategory.UNKNOWN;
  }

  static determineSeverity(error: Error, category?: ErrorCategory): ErrorSeverity {
    const errorCategory = category || this.categorizeError(error);

    switch (errorCategory) {
      case ErrorCategory.AUTHENTICATION:
      case ErrorCategory.NETWORK:
        return ErrorSeverity.HIGH;
      case ErrorCategory.TIMEOUT:
      case ErrorCategory.ELEMENT_NOT_FOUND:
        return ErrorSeverity.MEDIUM;
      case ErrorCategory.ASSERTION:
        return ErrorSeverity.CRITICAL;
      default:
        return ErrorSeverity.LOW;
    }
  }

  private static formatError(error: Error, context?: ErrorContext, timestamp?: string): string {
    const time = timestamp || new Date().toISOString();
    const category = context?.category || this.categorizeError(error);
    const severity = context?.severity || this.determineSeverity(error, category);

    let formattedMessage = `\n${'='.repeat(80)}\n`;
    formattedMessage += `[${time}] [${severity}] [${category}]\n`;
    formattedMessage += `Error: ${error.name} - ${error.message}\n`;

    if (context) {
      if (context.testName) formattedMessage += `Test: ${context.testName}\n`;
      if (context.testFile) formattedMessage += `File: ${context.testFile}\n`;
      if (context.url) formattedMessage += `URL: ${context.url}\n`;
      if (context.screenshot) formattedMessage += `Screenshot: ${context.screenshot}\n`;
      if (context.additionalInfo) {
        formattedMessage += `Additional Info: ${JSON.stringify(context.additionalInfo, null, 2)}\n`;
      }
    }

    if (error.stack) {
      formattedMessage += `\nStack Trace:\n${error.stack}\n`;
    }

    formattedMessage += `${'='.repeat(80)}\n`;

    return formattedMessage;
  }

  private static saveErrorContext(error: Error, context: ErrorContext, timestamp: string): void {
    const fileName = `error-${timestamp.replace(/[:.]/g, '-')}.json`;
    const filePath = path.join(this.errorContextDir, fileName);

    const errorData = {
      timestamp,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      context: {
        ...context,
        category: context.category || this.categorizeError(error),
        severity: context.severity || this.determineSeverity(error)
      }
    };

    try {
      fs.writeFileSync(filePath, JSON.stringify(errorData, null, 2));
    } catch (saveError) {
      console.error('Failed to save error context:', saveError);
    }
  }

  static getRecentErrors(count: number = 10): string[] {
    this.initialize();

    if (!fs.existsSync(this.errorLogPath)) {
      return [];
    }

    const content = fs.readFileSync(this.errorLogPath, 'utf-8');
    const errors = content.split('='.repeat(80)).filter(e => e.trim());
    return errors.slice(-count);
  }

  static clearLogs(): void {
    if (fs.existsSync(this.errorLogPath)) {
      fs.unlinkSync(this.errorLogPath);
      Logger.info('Error logs cleared');
    }
  }

  static createError(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    category: ErrorCategory = ErrorCategory.UNKNOWN,
    context?: ErrorContext
  ): CustomTestError {
    return new CustomTestError(message, severity, category, context);
  }
}

