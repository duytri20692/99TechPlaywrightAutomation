import * as fs from 'fs';
import * as path from 'path';
import { Logger } from './logger';
import { FileSystemHelper } from './fileSystemHelper';
import { JsonReader } from './jsonReader';

/**
 * Report types
 */
export enum ReportType {
  HTML = 'html',
  JSON = 'json',
  JUNIT = 'junit',
  ALLURE = 'allure',
  CUSTOM = 'custom'
}

/**
 * Report format
 */
export enum ReportFormat {
  HTML = 'html',
  JSON = 'json',
  XML = 'xml',
  CSV = 'csv',
  PDF = 'pdf',
  MARKDOWN = 'md'
}

/**
 * Test status
 */
export enum TestStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  FLAKY = 'flaky',
  TIMEOUT = 'timeout',
  INTERRUPTED = 'interrupted'
}

/**
 * Report configuration
 */
export interface ReportConfig {
  outputDir: string;
  reportName?: string;
  timestamp?: boolean;
  includeScreenshots?: boolean;
  includeVideos?: boolean;
  includeTraces?: boolean;
  includeStdout?: boolean;
  includeStderr?: boolean;
  compress?: boolean;
}

/**
 * Test result summary
 */
export interface TestSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  duration: number;
  startTime: string;
  endTime: string;
  environment?: string;
  browser?: string;
}

/**
 * Test case result
 */
export interface TestResult {
  id: string;
  title: string;
  file: string;
  line?: number;
  status: TestStatus;
  duration: number;
  startTime: string;
  endTime: string;
  error?: {
    message: string;
    stack?: string;
  };
  retries?: number;
  attachments?: Array<{
    name: string;
    path: string;
    contentType: string;
  }>;
  steps?: Array<{
    title: string;
    duration: number;
    error?: string;
  }>;
  annotations?: Array<{
    type: string;
    description?: string;
  }>;
  tags?: string[];
  metadata?: Record<string, any>;
}

/**
 * Test suite
 */
export interface TestSuite {
  name: string;
  file: string;
  tests: TestResult[];
  duration: number;
  summary: {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  };
}

/**
 * Report metadata
 */
export interface ReportMetadata {
  generatedAt: string;
  framework: string;
  frameworkVersion?: string;
  environment?: string;
  browser?: string;
  os?: string;
  node?: string;
  workers?: number;
  shards?: number;
}

/**
 * Full test report
 */
export interface TestReport {
  metadata: ReportMetadata;
  summary: TestSummary;
  suites: TestSuite[];
  config?: any;
}

/**
 * Report statistics
 */
export interface ReportStatistics {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  flakyTests: number;
  passRate: number;
  failRate: number;
  avgDuration: number;
  totalDuration: number;
  fastestTest?: { name: string; duration: number };
  slowestTest?: { name: string; duration: number };
  topFailures?: Array<{ name: string; count: number }>;
}

/**
 * Advanced Report Manager with comprehensive reporting capabilities
 */
export class ReportManager {
  private static defaultConfig: ReportConfig = {
    outputDir: path.join(process.cwd(), 'reports'),
    timestamp: true,
    includeScreenshots: true,
    includeVideos: true,
    includeTraces: true,
    includeStdout: true,
    includeStderr: true,
    compress: false
  };

  private static currentReport: TestReport | null = null;
  private static reportCache: Map<string, TestReport> = new Map();

  /**
   * Initialize report manager (backward compatible)
   */
  static logStep(step: string): void {
    console.log(`[STEP] ${step}`);
    Logger.info(`Step: ${step}`);
  }

  /**
   * Set default configuration
   */
  static configure(config: Partial<ReportConfig>): void {
    this.defaultConfig = { ...this.defaultConfig, ...config };
    Logger.debug('ReportManager configured', this.defaultConfig);
  }

  /**
   * Get current configuration
   */
  static getConfig(): ReportConfig {
    return { ...this.defaultConfig };
  }

  /**
   * Create a new test report
   */
  static createReport(metadata: Partial<ReportMetadata> = {}): TestReport {
    const report: TestReport = {
      metadata: {
        generatedAt: new Date().toISOString(),
        framework: 'Playwright',
        frameworkVersion: '1.40.0',
        ...metadata
      },
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        flaky: 0,
        duration: 0,
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString()
      },
      suites: []
    };

    this.currentReport = report;
    return report;
  }

  /**
   * Load report from file
   */
  static loadReport(reportPath: string): TestReport | null {
    try {
      // Check cache first
      if (this.reportCache.has(reportPath)) {
        Logger.debug(`Loading report from cache: ${reportPath}`);
        return this.reportCache.get(reportPath)!;
      }

      Logger.info(`Loading report from: ${reportPath}`);
      const report = JsonReader.read<TestReport>(reportPath);

      if (report) {
        this.reportCache.set(reportPath, report);
        return report;
      }

      return null;
    } catch (error) {
      Logger.error('Failed to load report', error as Error);
      return null;
    }
  }

  /**
   * Save report to file
   */
  static saveReport(report: TestReport, config?: Partial<ReportConfig>): string {
    const cfg = { ...this.defaultConfig, ...config };
    const timestamp = cfg.timestamp ? `-${new Date().toISOString().replace(/[:.]/g, '-')}` : '';
    const reportName = cfg.reportName || `test-report${timestamp}.json`;
    const outputPath = path.join(cfg.outputDir, reportName);

    try {
      FileSystemHelper.ensureDir(cfg.outputDir);
      JsonReader.write(outputPath, report, { indent: 2 });
      Logger.info(`Report saved: ${outputPath}`);
      
      // Update cache
      this.reportCache.set(outputPath, report);
      
      return outputPath;
    } catch (error) {
      Logger.error('Failed to save report', error as Error);
      throw error;
    }
  }

  /**
   * Parse Playwright JSON report
   */
  static parsePlaywrightReport(reportPath: string): TestReport | null {
    try {
      const rawReport = JsonReader.read<any>(reportPath);
      if (!rawReport) return null;

      const suites: TestSuite[] = [];
      let totalDuration = 0;
      const summary: TestSummary = {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        flaky: 0,
        duration: 0,
        startTime: rawReport.stats?.startTime || new Date().toISOString(),
        endTime: rawReport.stats?.endTime || new Date().toISOString()
      };

      // Parse suites
      if (rawReport.suites) {
        for (const suite of rawReport.suites) {
          const tests: TestResult[] = [];

          if (suite.specs) {
            for (const spec of suite.specs) {
              for (const test of spec.tests || []) {
                const result = test.results?.[0];
                const status = this.mapStatus(test.status);

                const testResult: TestResult = {
                  id: test.testId || `${spec.title}-${test.title}`,
                  title: test.title,
                  file: spec.file || suite.file,
                  line: spec.line,
                  status,
                  duration: result?.duration || 0,
                  startTime: result?.startTime || new Date().toISOString(),
                  endTime: new Date(
                    new Date(result?.startTime || Date.now()).getTime() + (result?.duration || 0)
                  ).toISOString(),
                  retries: test.results?.length - 1 || 0,
                  tags: spec.tags || []
                };

                if (result?.error) {
                  testResult.error = {
                    message: result.error.message || 'Unknown error',
                    stack: result.error.stack
                  };
                }

                tests.push(testResult);
                totalDuration += testResult.duration;

                // Update summary
                summary.total++;
                if (status === TestStatus.PASSED) summary.passed++;
                else if (status === TestStatus.FAILED) summary.failed++;
                else if (status === TestStatus.SKIPPED) summary.skipped++;
                else if (status === TestStatus.FLAKY) summary.flaky++;
              }
            }
          }

          if (tests.length > 0) {
            suites.push({
              name: suite.title || path.basename(suite.file || 'unknown'),
              file: suite.file || 'unknown',
              tests,
              duration: tests.reduce((sum, t) => sum + t.duration, 0),
              summary: {
                total: tests.length,
                passed: tests.filter(t => t.status === TestStatus.PASSED).length,
                failed: tests.filter(t => t.status === TestStatus.FAILED).length,
                skipped: tests.filter(t => t.status === TestStatus.SKIPPED).length
              }
            });
          }
        }
      }

      summary.duration = totalDuration;

      const report: TestReport = {
        metadata: {
          generatedAt: new Date().toISOString(),
          framework: 'Playwright',
          frameworkVersion: rawReport.config?.version,
          environment: process.env.TEST_ENV || 'dev',
          workers: rawReport.config?.workers
        },
        summary,
        suites,
        config: rawReport.config
      };

      return report;
    } catch (error) {
      Logger.error('Failed to parse Playwright report', error as Error);
      return null;
    }
  }

  /**
   * Generate HTML report
   */
  static generateHtmlReport(report: TestReport, outputPath?: string): string {
    const output = outputPath || path.join(this.defaultConfig.outputDir, 'custom-report.html');

    const html = this.buildHtmlReport(report);
    
    FileSystemHelper.ensureDir(path.dirname(output));
    fs.writeFileSync(output, html, 'utf-8');
    
    Logger.info(`HTML report generated: ${output}`);
    return output;
  }

  /**
   * Generate Markdown report
   */
  static generateMarkdownReport(report: TestReport, outputPath?: string): string {
    const output = outputPath || path.join(this.defaultConfig.outputDir, 'test-report.md');

    const markdown = this.buildMarkdownReport(report);
    
    FileSystemHelper.ensureDir(path.dirname(output));
    fs.writeFileSync(output, markdown, 'utf-8');
    
    Logger.info(`Markdown report generated: ${output}`);
    return output;
  }

  /**
   * Generate CSV report
   */
  static generateCsvReport(report: TestReport, outputPath?: string): string {
    const output = outputPath || path.join(this.defaultConfig.outputDir, 'test-results.csv');

    const csv = this.buildCsvReport(report);
    
    FileSystemHelper.ensureDir(path.dirname(output));
    fs.writeFileSync(output, csv, 'utf-8');
    
    Logger.info(`CSV report generated: ${output}`);
    return output;
  }

  /**
   * Calculate report statistics
   */
  static calculateStatistics(report: TestReport): ReportStatistics {
    const allTests = report.suites.flatMap(suite => suite.tests);
    
    const stats: ReportStatistics = {
      totalTests: report.summary.total,
      passedTests: report.summary.passed,
      failedTests: report.summary.failed,
      skippedTests: report.summary.skipped,
      flakyTests: report.summary.flaky,
      passRate: report.summary.total > 0 
        ? (report.summary.passed / report.summary.total) * 100 
        : 0,
      failRate: report.summary.total > 0 
        ? (report.summary.failed / report.summary.total) * 100 
        : 0,
      avgDuration: report.summary.total > 0 
        ? report.summary.duration / report.summary.total 
        : 0,
      totalDuration: report.summary.duration
    };

    // Find fastest and slowest tests
    if (allTests.length > 0) {
      const sorted = [...allTests].sort((a, b) => a.duration - b.duration);
      stats.fastestTest = {
        name: sorted[0].title,
        duration: sorted[0].duration
      };
      stats.slowestTest = {
        name: sorted[sorted.length - 1].title,
        duration: sorted[sorted.length - 1].duration
      };
    }

    // Count failure frequencies
    const failureMap = new Map<string, number>();
    allTests
      .filter(t => t.status === TestStatus.FAILED)
      .forEach(t => {
        const count = failureMap.get(t.title) || 0;
        failureMap.set(t.title, count + 1);
      });

    stats.topFailures = Array.from(failureMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return stats;
  }

  /**
   * Compare two reports
   */
  static compareReports(report1: TestReport, report2: TestReport): {
    improved: number;
    regressed: number;
    unchanged: number;
    new: number;
    removed: number;
  } {
    const tests1 = new Map(
      report1.suites.flatMap(s => s.tests).map(t => [t.title, t])
    );
    const tests2 = new Map(
      report2.suites.flatMap(s => s.tests).map(t => [t.title, t])
    );

    let improved = 0;
    let regressed = 0;
    let unchanged = 0;
    let newTests = 0;
    let removed = 0;

    // Check tests in report2
    tests2.forEach((test2, title) => {
      const test1 = tests1.get(title);
      if (!test1) {
        newTests++;
      } else {
        if (test1.status === TestStatus.FAILED && test2.status === TestStatus.PASSED) {
          improved++;
        } else if (test1.status === TestStatus.PASSED && test2.status === TestStatus.FAILED) {
          regressed++;
        } else {
          unchanged++;
        }
      }
    });

    // Check for removed tests
    tests1.forEach((test1, title) => {
      if (!tests2.has(title)) {
        removed++;
      }
    });

    return { improved, regressed, unchanged, new: newTests, removed };
  }

  /**
   * Get failed tests
   */
  static getFailedTests(report: TestReport): TestResult[] {
    return report.suites
      .flatMap(suite => suite.tests)
      .filter(test => test.status === TestStatus.FAILED);
  }

  /**
   * Get flaky tests
   */
  static getFlakyTests(report: TestReport): TestResult[] {
    return report.suites
      .flatMap(suite => suite.tests)
      .filter(test => test.status === TestStatus.FLAKY || (test.retries && test.retries > 0));
  }

  /**
   * Get slow tests
   */
  static getSlowTests(report: TestReport, threshold: number = 5000): TestResult[] {
    return report.suites
      .flatMap(suite => suite.tests)
      .filter(test => test.duration > threshold)
      .sort((a, b) => b.duration - a.duration);
  }

  /**
   * Get tests by status
   */
  static getTestsByStatus(report: TestReport, status: TestStatus): TestResult[] {
    return report.suites
      .flatMap(suite => suite.tests)
      .filter(test => test.status === status);
  }

  /**
   * Get tests by tag
   */
  static getTestsByTag(report: TestReport, tag: string): TestResult[] {
    return report.suites
      .flatMap(suite => suite.tests)
      .filter(test => test.tags?.includes(tag));
  }

  /**
   * Filter report by criteria
   */
  static filterReport(
    report: TestReport,
    criteria: {
      status?: TestStatus[];
      tags?: string[];
      minDuration?: number;
      maxDuration?: number;
      hasErrors?: boolean;
    }
  ): TestReport {
    const filteredSuites = report.suites.map(suite => {
      const filteredTests = suite.tests.filter(test => {
        if (criteria.status && !criteria.status.includes(test.status)) return false;
        if (criteria.tags && !criteria.tags.some(tag => test.tags?.includes(tag))) return false;
        if (criteria.minDuration && test.duration < criteria.minDuration) return false;
        if (criteria.maxDuration && test.duration > criteria.maxDuration) return false;
        if (criteria.hasErrors !== undefined && !!test.error !== criteria.hasErrors) return false;
        return true;
      });

      return {
        ...suite,
        tests: filteredTests,
        summary: {
          total: filteredTests.length,
          passed: filteredTests.filter(t => t.status === TestStatus.PASSED).length,
          failed: filteredTests.filter(t => t.status === TestStatus.FAILED).length,
          skipped: filteredTests.filter(t => t.status === TestStatus.SKIPPED).length
        }
      };
    }).filter(suite => suite.tests.length > 0);

    const allFilteredTests = filteredSuites.flatMap(s => s.tests);

    return {
      ...report,
      suites: filteredSuites,
      summary: {
        ...report.summary,
        total: allFilteredTests.length,
        passed: allFilteredTests.filter(t => t.status === TestStatus.PASSED).length,
        failed: allFilteredTests.filter(t => t.status === TestStatus.FAILED).length,
        skipped: allFilteredTests.filter(t => t.status === TestStatus.SKIPPED).length,
        flaky: allFilteredTests.filter(t => t.status === TestStatus.FLAKY).length
      }
    };
  }

  /**
   * Merge multiple reports
   */
  static mergeReports(...reports: TestReport[]): TestReport {
    if (reports.length === 0) {
      throw new Error('No reports to merge');
    }

    const merged: TestReport = {
      metadata: {
        ...reports[0].metadata,
        generatedAt: new Date().toISOString()
      },
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        flaky: 0,
        duration: 0,
        startTime: reports[0].summary.startTime,
        endTime: reports[reports.length - 1].summary.endTime
      },
      suites: []
    };

    const suiteMap = new Map<string, TestSuite>();

    for (const report of reports) {
      for (const suite of report.suites) {
        const existing = suiteMap.get(suite.name);
        if (existing) {
          existing.tests.push(...suite.tests);
          existing.duration += suite.duration;
        } else {
          suiteMap.set(suite.name, { ...suite });
        }
      }

      merged.summary.total += report.summary.total;
      merged.summary.passed += report.summary.passed;
      merged.summary.failed += report.summary.failed;
      merged.summary.skipped += report.summary.skipped;
      merged.summary.flaky += report.summary.flaky;
      merged.summary.duration += report.summary.duration;
    }

    merged.suites = Array.from(suiteMap.values());

    return merged;
  }

  /**
   * Archive old reports
   */
  static archiveReports(olderThanDays: number = 30, archiveName?: string): string {
    const reportsDir = this.defaultConfig.outputDir;
    const archiveDir = path.join(process.cwd(), 'archives');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archivePath = path.join(
      archiveDir,
      archiveName || `reports-archive-${timestamp}`
    );

    FileSystemHelper.ensureDir(archivePath);

    const cutoffDate = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;
    let archivedCount = 0;

    const files = FileSystemHelper.listFiles(reportsDir, true);
    for (const file of files) {
      const stats = fs.statSync(file);
      if (stats.mtime.getTime() < cutoffDate) {
        const relativePath = path.relative(reportsDir, file);
        const destPath = path.join(archivePath, relativePath);
        FileSystemHelper.ensureDir(path.dirname(destPath));
        FileSystemHelper.copyFile(file, destPath);
        archivedCount++;
      }
    }

    Logger.info(`Archived ${archivedCount} report files to: ${archivePath}`);
    return archivePath;
  }

  /**
   * Clean old reports
   */
  static cleanOldReports(olderThanDays: number = 30): number {
    const reportsDir = this.defaultConfig.outputDir;
    const count = FileSystemHelper.cleanOldFiles(reportsDir, olderThanDays);
    Logger.info(`Cleaned ${count} old report files`);
    return count;
  }

  /**
   * Get report summary as string
   */
  static getSummaryText(report: TestReport): string {
    const { summary } = report;
    const passRate = summary.total > 0 ? (summary.passed / summary.total * 100).toFixed(2) : '0.00';
    
    return `
Test Execution Summary
======================
Total Tests: ${summary.total}
Passed: ${summary.passed} (${passRate}%)
Failed: ${summary.failed}
Skipped: ${summary.skipped}
Flaky: ${summary.flaky}
Duration: ${this.formatDuration(summary.duration)}
Start Time: ${new Date(summary.startTime).toLocaleString()}
End Time: ${new Date(summary.endTime).toLocaleString()}
`.trim();
  }

  /**
   * Clear report cache
   */
  static clearCache(): void {
    this.reportCache.clear();
    Logger.debug('Report cache cleared');
  }

  /**
   * Get all reports in directory
   */
  static getAllReports(directory?: string): string[] {
    const dir = directory || this.defaultConfig.outputDir;
    const allFiles = FileSystemHelper.listFiles(dir, true);
    // Filter for JSON files
    return allFiles.filter(file => file.endsWith('.json'));
  }

  /**
   * Get latest report
   */
  static getLatestReport(directory?: string): string | null {
    const reports = this.getAllReports(directory);
    if (reports.length === 0) return null;

    return reports.sort((a, b) => {
      const statsA = fs.statSync(a);
      const statsB = fs.statSync(b);
      return statsB.mtime.getTime() - statsA.mtime.getTime();
    })[0];
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private static mapStatus(status: string): TestStatus {
    switch (status?.toLowerCase()) {
      case 'passed':
      case 'expected':
        return TestStatus.PASSED;
      case 'failed':
      case 'unexpected':
        return TestStatus.FAILED;
      case 'skipped':
        return TestStatus.SKIPPED;
      case 'flaky':
        return TestStatus.FLAKY;
      case 'timedout':
        return TestStatus.TIMEOUT;
      case 'interrupted':
        return TestStatus.INTERRUPTED;
      default:
        return TestStatus.FAILED;
    }
  }

  private static formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(0);
    return `${minutes}m ${seconds}s`;
  }

  private static buildHtmlReport(report: TestReport): string {
    const stats = this.calculateStatistics(report);
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Test Report - ${new Date(report.metadata.generatedAt).toLocaleDateString()}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    h1 { color: #333; border-bottom: 3px solid #007bff; padding-bottom: 10px; }
    h2 { color: #555; margin-top: 30px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0; }
    .stat-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; }
    .stat-card h3 { margin: 0; font-size: 14px; opacity: 0.9; }
    .stat-card .value { font-size: 32px; font-weight: bold; margin: 10px 0; }
    .passed { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }
    .failed { background: linear-gradient(135deg, #ee0979 0%, #ff6a00 100%); }
    .skipped { background: linear-gradient(135deg, #bdc3c7 0%, #95a5a6 100%); }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f8f9fa; font-weight: 600; color: #333; }
    tr:hover { background: #f8f9fa; }
    .status { padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; display: inline-block; }
    .status.passed { background: #d4edda; color: #155724; }
    .status.failed { background: #f8d7da; color: #721c24; }
    .status.skipped { background: #d1ecf1; color: #0c5460; }
    .duration { color: #6c757d; font-size: 14px; }
    .metadata { background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 20px 0; }
    .metadata-item { display: inline-block; margin-right: 20px; }
    .metadata-label { font-weight: 600; color: #555; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎭 Test Execution Report</h1>
    
    <div class="metadata">
      <div class="metadata-item"><span class="metadata-label">Generated:</span> ${new Date(report.metadata.generatedAt).toLocaleString()}</div>
      <div class="metadata-item"><span class="metadata-label">Framework:</span> ${report.metadata.framework}</div>
      ${report.metadata.environment ? `<div class="metadata-item"><span class="metadata-label">Environment:</span> ${report.metadata.environment}</div>` : ''}
      ${report.metadata.browser ? `<div class="metadata-item"><span class="metadata-label">Browser:</span> ${report.metadata.browser}</div>` : ''}
    </div>

    <div class="summary">
      <div class="stat-card">
        <h3>Total Tests</h3>
        <div class="value">${stats.totalTests}</div>
      </div>
      <div class="stat-card passed">
        <h3>Passed</h3>
        <div class="value">${stats.passedTests}</div>
        <div>${stats.passRate.toFixed(1)}%</div>
      </div>
      <div class="stat-card failed">
        <h3>Failed</h3>
        <div class="value">${stats.failedTests}</div>
        <div>${stats.failRate.toFixed(1)}%</div>
      </div>
      <div class="stat-card skipped">
        <h3>Skipped</h3>
        <div class="value">${stats.skippedTests}</div>
      </div>
    </div>

    <h2>📊 Test Suites</h2>
    ${report.suites.map(suite => `
      <h3>${suite.name}</h3>
      <table>
        <thead>
          <tr>
            <th>Test Name</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Retries</th>
          </tr>
        </thead>
        <tbody>
          ${suite.tests.map(test => `
            <tr>
              <td>${test.title}</td>
              <td><span class="status ${test.status}">${test.status.toUpperCase()}</span></td>
              <td class="duration">${this.formatDuration(test.duration)}</td>
              <td>${test.retries || 0}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `).join('')}

    <h2>⏱️ Performance</h2>
    <table>
      <tr><td><strong>Total Duration:</strong></td><td>${this.formatDuration(stats.totalDuration)}</td></tr>
      <tr><td><strong>Average Duration:</strong></td><td>${this.formatDuration(stats.avgDuration)}</td></tr>
      ${stats.fastestTest ? `<tr><td><strong>Fastest Test:</strong></td><td>${stats.fastestTest.name} (${this.formatDuration(stats.fastestTest.duration)})</td></tr>` : ''}
      ${stats.slowestTest ? `<tr><td><strong>Slowest Test:</strong></td><td>${stats.slowestTest.name} (${this.formatDuration(stats.slowestTest.duration)})</td></tr>` : ''}
    </table>
  </div>
</body>
</html>
    `.trim();
  }

  private static buildMarkdownReport(report: TestReport): string {
    const stats = this.calculateStatistics(report);
    
    let md = `# 🎭 Test Execution Report\n\n`;
    md += `**Generated:** ${new Date(report.metadata.generatedAt).toLocaleString()}\n`;
    md += `**Framework:** ${report.metadata.framework}\n`;
    if (report.metadata.environment) md += `**Environment:** ${report.metadata.environment}\n`;
    if (report.metadata.browser) md += `**Browser:** ${report.metadata.browser}\n`;
    md += `\n---\n\n`;

    md += `## 📊 Summary\n\n`;
    md += `| Metric | Value |\n`;
    md += `|--------|-------|\n`;
    md += `| Total Tests | ${stats.totalTests} |\n`;
    md += `| Passed | ${stats.passedTests} (${stats.passRate.toFixed(1)}%) |\n`;
    md += `| Failed | ${stats.failedTests} (${stats.failRate.toFixed(1)}%) |\n`;
    md += `| Skipped | ${stats.skippedTests} |\n`;
    md += `| Total Duration | ${this.formatDuration(stats.totalDuration)} |\n`;
    md += `| Average Duration | ${this.formatDuration(stats.avgDuration)} |\n`;
    md += `\n`;

    md += `## 📝 Test Suites\n\n`;
    for (const suite of report.suites) {
      md += `### ${suite.name}\n\n`;
      md += `| Test | Status | Duration | Retries |\n`;
      md += `|------|--------|----------|----------|\n`;
      for (const test of suite.tests) {
        const status = test.status === TestStatus.PASSED ? '✅' : 
                      test.status === TestStatus.FAILED ? '❌' : '⏭️';
        md += `| ${test.title} | ${status} ${test.status} | ${this.formatDuration(test.duration)} | ${test.retries || 0} |\n`;
      }
      md += `\n`;
    }

    if (stats.topFailures && stats.topFailures.length > 0) {
      md += `## ❌ Top Failures\n\n`;
      md += `| Test | Failures |\n`;
      md += `|------|----------|\n`;
      for (const failure of stats.topFailures) {
        md += `| ${failure.name} | ${failure.count} |\n`;
      }
      md += `\n`;
    }

    return md;
  }

  private static buildCsvReport(report: TestReport): string {
    let csv = 'Suite,Test,Status,Duration (ms),Retries,Start Time,End Time,Error\n';
    
    for (const suite of report.suites) {
      for (const test of suite.tests) {
        const row = [
          suite.name,
          test.title,
          test.status,
          test.duration,
          test.retries || 0,
          test.startTime,
          test.endTime,
          test.error?.message || ''
        ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
        csv += row + '\n';
      }
    }
    
    return csv;
  }
}

// Export singleton instance for convenience
export const reportManager = ReportManager;
