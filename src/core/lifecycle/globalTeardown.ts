import { FullConfig } from '@playwright/test';
import { Logger } from '../../utils/logger';
import { FileSystemHelper } from '../../utils/fileSystemHelper';
import { getEnv, getEnvBoolean, getCurrentEnv } from '../../utils/envManager';
import path from 'path';
import fs from 'fs';

async function globalTeardown(config: FullConfig) {
  Logger.info('='.repeat(80));
  Logger.info('GLOBAL TEARDOWN STARTED');
  Logger.info('='.repeat(80));

  try {
    // 1. Generate test execution summary
    await generateTestSummary();

    // 2. Archive old test results (if enabled)
    if (getEnvBoolean('ARCHIVE_RESULTS')) {
      await archiveTestResults();
    }

    // 3. Clean up temporary files
    await cleanupTempFiles();

    // 4. Send notifications (if enabled)
    if (getEnvBoolean('SEND_NOTIFICATIONS')) {
      await sendNotifications();
    }

    // 5. Clean up authentication state (if needed)
    if (getEnvBoolean('CLEAN_AUTH')) {
      await cleanupAuthState();
    }

    // 6. Log final statistics
    logFinalStatistics();

    Logger.info('='.repeat(80));
    Logger.info('GLOBAL TEARDOWN COMPLETED SUCCESSFULLY');
    Logger.info('='.repeat(80));
    Logger.info('');

  } catch (error) {
    Logger.error(`Global teardown failed: ${(error as Error).message}`);
    // Don't throw - teardown failures shouldn't fail the test run
  }
}

// Generate test execution summary
async function generateTestSummary(): Promise<void> {
  Logger.info('Generating test execution summary...');

  try {
    const htmlReportPath = path.join(process.cwd(), 'reports', 'html', 'index.html');
    const jsonReportPath = path.join(process.cwd(), 'reports', 'test-results.json');

    const summaryData: any = {
      timestamp: new Date().toISOString(),
      environment: getCurrentEnv(),
      baseUrl: getEnv('BASE_URL'),
      browser: getEnv('BROWSER', 'chromium'),
      reports: {
        html: fs.existsSync(htmlReportPath),
        json: fs.existsSync(jsonReportPath)
      }
    };

    // Parse JSON report if available
    if (fs.existsSync(jsonReportPath)) {
      const jsonReport = JSON.parse(fs.readFileSync(jsonReportPath, 'utf-8'));
      summaryData.stats = {
        total: jsonReport.stats?.expected || 0,
        passed: jsonReport.stats?.expected || 0,
        failed: jsonReport.stats?.unexpected || 0,
        skipped: jsonReport.stats?.skipped || 0
      };
    }

    const summaryPath = path.join(process.cwd(), 'reports', 'summary.json');
    fs.writeFileSync(summaryPath, JSON.stringify(summaryData, null, 2));

    Logger.info(`✓ Test summary generated: ${summaryPath}`);

  } catch (error) {
    Logger.error(`Failed to generate test summary: ${(error as Error).message}`);
  }
}

// Archive old test results
async function archiveTestResults(): Promise<void> {
  Logger.info('Archiving test results...');

  try {
    const archiveDir = path.join(process.cwd(), 'archives');
    FileSystemHelper.ensureDir(archiveDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archiveName = `test-results-${timestamp}`;
    const archivePath = path.join(archiveDir, archiveName);

    // Copy reports to archive
    const reportsDir = path.join(process.cwd(), 'reports');
    if (fs.existsSync(reportsDir)) {
      fs.cpSync(reportsDir, archivePath, { recursive: true });
      Logger.info(`✓ Test results archived: ${archivePath}`);
    }

    // Clean up old archives (keep last 10)
    const archives = fs.readdirSync(archiveDir);
    if (archives.length > 10) {
      const sortedArchives = archives.sort().slice(0, archives.length - 10);
      for (const oldArchive of sortedArchives) {
        const oldArchivePath = path.join(archiveDir, oldArchive);
        fs.rmSync(oldArchivePath, { recursive: true, force: true });
      }
      Logger.info(`✓ Cleaned up ${sortedArchives.length} old archives`);
    }

  } catch (error) {
    Logger.error(`Failed to archive test results: ${(error as Error).message}`);
  }
}

// Clean up temporary files
async function cleanupTempFiles(): Promise<void> {
  Logger.info('Cleaning up temporary files...');

  try {
    const tempDirs = [
      'test-results',
      '.temp'
    ];

    let cleanedCount = 0;

    for (const dir of tempDirs) {
      const dirPath = path.join(process.cwd(), dir);
      if (fs.existsSync(dirPath)) {
        // Keep .auth directory
        const authPath = path.join(dirPath, '.auth');
        const hasAuth = fs.existsSync(authPath);
        
        if (hasAuth && process.env.CLEAN_AUTH !== 'true') {
          // Keep auth, clean other files
          const files = fs.readdirSync(dirPath);
          for (const file of files) {
            if (file !== '.auth') {
              const filePath = path.join(dirPath, file);
              fs.rmSync(filePath, { recursive: true, force: true });
              cleanedCount++;
            }
          }
        } else if (process.env.CLEAN_TEMP === 'true') {
          fs.rmSync(dirPath, { recursive: true, force: true });
          cleanedCount++;
        }
      }
    }

    if (cleanedCount > 0) {
      Logger.info(`✓ Cleaned ${cleanedCount} temporary directories`);
    }

  } catch (error) {
    Logger.error(`Failed to clean up temporary files: ${(error as Error).message}`);
  }
}

// Send test notifications
async function sendNotifications(): Promise<void> {
  Logger.info('Preparing notifications...');

  try {
    const summaryPath = path.join(process.cwd(), 'reports', 'summary.json');
    
    if (fs.existsSync(summaryPath)) {
      const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));
      
      Logger.info('Test Execution Summary:');
      Logger.info(`  Environment: ${summary.environment}`);
      Logger.info(`  Browser: ${summary.browser}`);
      
      if (summary.stats) {
        Logger.info(`  Total Tests: ${summary.stats.total}`);
        Logger.info(`  Passed: ${summary.stats.passed}`);
        Logger.info(`  Failed: ${summary.stats.failed}`);
        Logger.info(`  Skipped: ${summary.stats.skipped}`);
      }

      // Add your notification logic here (Slack, Email, etc.)
      Logger.info('✓ Notifications prepared (add integration for actual sending)');
    }

  } catch (error) {
    Logger.error(`Failed to send notifications: ${(error as Error).message}`);
  }
}

// Clean up authentication state
async function cleanupAuthState(): Promise<void> {
  Logger.info('Cleaning up authentication state...');

  try {
    const authPath = path.join(process.cwd(), 'test-results', '.auth');
    
    if (fs.existsSync(authPath)) {
      fs.rmSync(authPath, { recursive: true, force: true });
      Logger.info('✓ Authentication state cleaned');
    }

  } catch (error) {
    Logger.error(`Failed to clean auth state: ${(error as Error).message}`);
  }
}

// Log final statistics
function logFinalStatistics(): void {
  Logger.info('Final Statistics:');
  
  const reportsDir = path.join(process.cwd(), 'reports');
  
  if (fs.existsSync(reportsDir)) {
    const screenshotsDir = path.join(reportsDir, 'screenshots');
    const videosDir = path.join(reportsDir, 'videos');
    const tracesDir = path.join(reportsDir, 'traces');
    
    let screenshotCount = 0;
    let videoCount = 0;
    let traceCount = 0;
    
    if (fs.existsSync(screenshotsDir)) {
      screenshotCount = countFiles(screenshotsDir);
    }
    if (fs.existsSync(videosDir)) {
      videoCount = countFiles(videosDir);
    }
    if (fs.existsSync(tracesDir)) {
      traceCount = countFiles(tracesDir);
    }
    
    Logger.info(`  Screenshots captured: ${screenshotCount}`);
    Logger.info(`  Videos recorded: ${videoCount}`);
    Logger.info(`  Traces captured: ${traceCount}`);
  }
  
  Logger.info(`  Reports location: ${path.join(process.cwd(), 'reports')}`);
}

// Helper function to count files recursively
function countFiles(dir: string): number {
  let count = 0;
  
  try {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const item of items) {
      if (item.isFile()) {
        count++;
      } else if (item.isDirectory()) {
        count += countFiles(path.join(dir, item.name));
      }
    }
  } catch (error) {
    // Ignore errors
  }
  
  return count;
}

export default globalTeardown;

