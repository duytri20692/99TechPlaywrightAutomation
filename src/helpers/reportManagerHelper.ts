/**
 * Report Manager Helper - Demonstrates advanced usage of ReportManager
 * 
 * This helper provides examples and utilities for generating and managing
 * test reports in various formats.
 */

import {
  ReportManager,
  TestReport,
  TestStatus,
  ReportType,
  ReportFormat
} from '../utils/reportManager';
import { Logger } from '../utils/logger';
import * as path from 'path';

/**
 * Report Manager Helper
 */
export class ReportManagerHelper {
  private static reportsDir = path.join(process.cwd(), 'reports');

  /**
   * Generate comprehensive test report from Playwright output
   */
  static generateComprehensiveReport(): string | null {
    try {
      Logger.info('Generating comprehensive test report...');

      // Find latest Playwright JSON report
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      
      // Parse Playwright report
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);
      
      if (!report) {
        Logger.error('Failed to parse Playwright report');
        return null;
      }

      // Generate multiple report formats
      const jsonPath = ReportManager.saveReport(report, {
        reportName: 'comprehensive-report.json'
      });

      const htmlPath = ReportManager.generateHtmlReport(
        report,
        path.join(this.reportsDir, 'comprehensive-report.html')
      );

      const markdownPath = ReportManager.generateMarkdownReport(
        report,
        path.join(this.reportsDir, 'comprehensive-report.md')
      );

      const csvPath = ReportManager.generateCsvReport(
        report,
        path.join(this.reportsDir, 'comprehensive-report.csv')
      );

      Logger.info('✓ JSON report: ' + jsonPath);
      Logger.info('✓ HTML report: ' + htmlPath);
      Logger.info('✓ Markdown report: ' + markdownPath);
      Logger.info('✓ CSV report: ' + csvPath);

      // Print summary
      console.log('\n' + ReportManager.getSummaryText(report));

      return htmlPath;
    } catch (error) {
      Logger.error('Failed to generate comprehensive report', error as Error);
      return null;
    }
  }

  /**
   * Analyze test failures
   */
  static analyzeFailures(): void {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found for failure analysis');
        return;
      }

      const failedTests = ReportManager.getFailedTests(report);

      if (failedTests.length === 0) {
        Logger.info('🎉 No failures found!');
        return;
      }

      Logger.info(`\n❌ Found ${failedTests.length} failed tests:\n`);

      for (const test of failedTests) {
        console.log(`\n📍 ${test.title}`);
        console.log(`   File: ${test.file}`);
        console.log(`   Duration: ${test.duration}ms`);
        if (test.error) {
          console.log(`   Error: ${test.error.message}`);
        }
        if (test.retries) {
          console.log(`   Retries: ${test.retries}`);
        }
      }
    } catch (error) {
      Logger.error('Failed to analyze failures', error as Error);
    }
  }

  /**
   * Analyze flaky tests
   */
  static analyzeFlakyTests(): void {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found for flaky test analysis');
        return;
      }

      const flakyTests = ReportManager.getFlakyTests(report);

      if (flakyTests.length === 0) {
        Logger.info('✅ No flaky tests found!');
        return;
      }

      Logger.info(`\n⚠️ Found ${flakyTests.length} flaky tests:\n`);

      for (const test of flakyTests) {
        console.log(`\n🔄 ${test.title}`);
        console.log(`   File: ${test.file}`);
        console.log(`   Retries: ${test.retries || 0}`);
        console.log(`   Duration: ${test.duration}ms`);
      }
    } catch (error) {
      Logger.error('Failed to analyze flaky tests', error as Error);
    }
  }

  /**
   * Analyze slow tests
   */
  static analyzeSlowTests(threshold: number = 5000): void {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found for slow test analysis');
        return;
      }

      const slowTests = ReportManager.getSlowTests(report, threshold);

      if (slowTests.length === 0) {
        Logger.info(`✅ No tests slower than ${threshold}ms found!`);
        return;
      }

      Logger.info(`\n🐌 Found ${slowTests.length} tests slower than ${threshold}ms:\n`);

      for (const test of slowTests.slice(0, 10)) {
        console.log(`   ${test.duration}ms - ${test.title}`);
      }
    } catch (error) {
      Logger.error('Failed to analyze slow tests', error as Error);
    }
  }

  /**
   * Generate statistics report
   */
  static generateStatisticsReport(): void {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found for statistics');
        return;
      }

      const stats = ReportManager.calculateStatistics(report);

      console.log('\n📊 Test Statistics\n');
      console.log('='.repeat(50));
      console.log(`Total Tests:      ${stats.totalTests}`);
      console.log(`Passed:           ${stats.passedTests} (${stats.passRate.toFixed(2)}%)`);
      console.log(`Failed:           ${stats.failedTests} (${stats.failRate.toFixed(2)}%)`);
      console.log(`Skipped:          ${stats.skippedTests}`);
      console.log(`Flaky:            ${stats.flakyTests}`);
      console.log(`Total Duration:   ${stats.totalDuration}ms`);
      console.log(`Average Duration: ${stats.avgDuration.toFixed(2)}ms`);

      if (stats.fastestTest) {
        console.log(`Fastest Test:     ${stats.fastestTest.name} (${stats.fastestTest.duration}ms)`);
      }

      if (stats.slowestTest) {
        console.log(`Slowest Test:     ${stats.slowestTest.name} (${stats.slowestTest.duration}ms)`);
      }

      if (stats.topFailures && stats.topFailures.length > 0) {
        console.log('\nTop Failures:');
        stats.topFailures.forEach((failure, index) => {
          console.log(`  ${index + 1}. ${failure.name} (${failure.count} times)`);
        });
      }

      console.log('='.repeat(50));
    } catch (error) {
      Logger.error('Failed to generate statistics report', error as Error);
    }
  }

  /**
   * Compare with previous report
   */
  static compareWithPrevious(): void {
    try {
      const reports = ReportManager.getAllReports();
      
      if (reports.length < 2) {
        Logger.warn('Need at least 2 reports to compare');
        return;
      }

      // Sort by modification time
      const sortedReports = reports.sort((a, b) => {
        const fs = require('fs');
        return fs.statSync(b).mtime.getTime() - fs.statSync(a).mtime.getTime();
      });

      const currentReportPath = sortedReports[0];
      const previousReportPath = sortedReports[1];

      const currentReport = ReportManager.loadReport(currentReportPath);
      const previousReport = ReportManager.loadReport(previousReportPath);

      if (!currentReport || !previousReport) {
        Logger.error('Failed to load reports for comparison');
        return;
      }

      const comparison = ReportManager.compareReports(previousReport, currentReport);

      console.log('\n📈 Report Comparison\n');
      console.log('='.repeat(50));
      console.log(`Previous: ${path.basename(previousReportPath)}`);
      console.log(`Current:  ${path.basename(currentReportPath)}`);
      console.log('');
      console.log(`✅ Improved:  ${comparison.improved} tests`);
      console.log(`❌ Regressed: ${comparison.regressed} tests`);
      console.log(`➡️  Unchanged: ${comparison.unchanged} tests`);
      console.log(`🆕 New:       ${comparison.new} tests`);
      console.log(`🗑️  Removed:   ${comparison.removed} tests`);
      console.log('='.repeat(50));

      if (comparison.regressed > 0) {
        Logger.warn(`⚠️ Warning: ${comparison.regressed} tests regressed!`);
      } else if (comparison.improved > 0) {
        Logger.info(`🎉 Great! ${comparison.improved} tests improved!`);
      }
    } catch (error) {
      Logger.error('Failed to compare reports', error as Error);
    }
  }

  /**
   * Filter and generate custom report
   */
  static generateFilteredReport(criteria: {
    status?: TestStatus[];
    tags?: string[];
    minDuration?: number;
  }): void {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found');
        return;
      }

      Logger.info('Filtering report with criteria:', criteria);
      const filteredReport = ReportManager.filterReport(report, criteria);

      const outputPath = path.join(this.reportsDir, 'filtered-report.html');
      ReportManager.generateHtmlReport(filteredReport, outputPath);

      Logger.info(`Filtered report generated: ${outputPath}`);
      console.log(ReportManager.getSummaryText(filteredReport));
    } catch (error) {
      Logger.error('Failed to generate filtered report', error as Error);
    }
  }

  /**
   * Archive old reports
   */
  static archiveOldReports(olderThanDays: number = 30): string {
    try {
      Logger.info(`Archiving reports older than ${olderThanDays} days...`);
      const archivePath = ReportManager.archiveReports(olderThanDays);
      Logger.info(`✓ Reports archived to: ${archivePath}`);
      return archivePath;
    } catch (error) {
      Logger.error('Failed to archive reports', error as Error);
      throw error;
    }
  }

  /**
   * Clean old reports
   */
  static cleanOldReports(olderThanDays: number = 30): number {
    try {
      Logger.info(`Cleaning reports older than ${olderThanDays} days...`);
      const count = ReportManager.cleanOldReports(olderThanDays);
      Logger.info(`✓ Cleaned ${count} old report files`);
      return count;
    } catch (error) {
      Logger.error('Failed to clean reports', error as Error);
      return 0;
    }
  }

  /**
   * Get test trends (requires multiple reports)
   */
  static getTestTrends(testName: string, numberOfReports: number = 5): void {
    try {
      const reports = ReportManager.getAllReports()
        .sort((a, b) => {
          const fs = require('fs');
          return fs.statSync(b).mtime.getTime() - fs.statSync(a).mtime.getTime();
        })
        .slice(0, numberOfReports);

      if (reports.length === 0) {
        Logger.warn('No reports found');
        return;
      }

      console.log(`\n📊 Trends for: ${testName}\n`);
      console.log('='.repeat(70));

      for (const reportPath of reports) {
        const report = ReportManager.loadReport(reportPath);
        if (!report) continue;

        const test = report.suites
          .flatMap(s => s.tests)
          .find(t => t.title.includes(testName));

        if (test) {
          const date = new Date(report.metadata.generatedAt).toLocaleDateString();
          const statusIcon = test.status === TestStatus.PASSED ? '✅' : '❌';
          console.log(`${date} | ${statusIcon} ${test.status.padEnd(10)} | ${test.duration}ms`);
        }
      }

      console.log('='.repeat(70));
    } catch (error) {
      Logger.error('Failed to get test trends', error as Error);
    }
  }

  /**
   * Export failed tests for retesting
   */
  static exportFailedTestsForRetry(): string {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found');
        return '';
      }

      const failedTests = ReportManager.getFailedTests(report);
      
      if (failedTests.length === 0) {
        Logger.info('No failed tests to export');
        return '';
      }

      // Create grep pattern for Playwright
      const testPatterns = failedTests.map(t => t.title).join('|');
      const grepPattern = `--grep "${testPatterns}"`;

      const outputPath = path.join(this.reportsDir, 'failed-tests-retry.txt');
      require('fs').writeFileSync(outputPath, grepPattern, 'utf-8');

      Logger.info(`Failed tests pattern exported to: ${outputPath}`);
      Logger.info(`Run: npx playwright test ${grepPattern}`);

      return outputPath;
    } catch (error) {
      Logger.error('Failed to export failed tests', error as Error);
      return '';
    }
  }

  /**
   * Generate summary dashboard
   */
  static generateDashboard(): void {
    try {
      const playwrightReportPath = path.join(this.reportsDir, 'test-results.json');
      const report = ReportManager.parsePlaywrightReport(playwrightReportPath);

      if (!report) {
        Logger.warn('No report found');
        return;
      }

      console.log('\n' + '='.repeat(70));
      console.log(' '.repeat(20) + '🎭 TEST DASHBOARD');
      console.log('='.repeat(70));

      console.log(ReportManager.getSummaryText(report));

      const stats = ReportManager.calculateStatistics(report);
      
      console.log('\n📊 Performance Insights:');
      console.log(`   Average Duration: ${stats.avgDuration.toFixed(2)}ms`);
      if (stats.slowestTest) {
        console.log(`   Slowest Test: ${stats.slowestTest.name} (${stats.slowestTest.duration}ms)`);
      }

      const failedTests = ReportManager.getFailedTests(report);
      if (failedTests.length > 0) {
        console.log(`\n❌ Failed Tests (${failedTests.length}):`);
        failedTests.slice(0, 5).forEach(test => {
          console.log(`   • ${test.title}`);
          if (test.error) {
            console.log(`     ${test.error.message}`);
          }
        });
      }

      const flakyTests = ReportManager.getFlakyTests(report);
      if (flakyTests.length > 0) {
        console.log(`\n⚠️ Flaky Tests (${flakyTests.length}):`);
        flakyTests.slice(0, 5).forEach(test => {
          console.log(`   • ${test.title} (${test.retries} retries)`);
        });
      }

      console.log('\n' + '='.repeat(70));
    } catch (error) {
      Logger.error('Failed to generate dashboard', error as Error);
    }
  }
}

/**
 * Report Manager Examples
 */
export class ReportManagerExamples {
  /**
   * Example 1: Generate comprehensive reports
   */
  static example1_GenerateReports(): void {
    console.log('\n=== Example 1: Generate Comprehensive Reports ===\n');
    ReportManagerHelper.generateComprehensiveReport();
  }

  /**
   * Example 2: Analyze failures
   */
  static example2_AnalyzeFailures(): void {
    console.log('\n=== Example 2: Analyze Failures ===\n');
    ReportManagerHelper.analyzeFailures();
  }

  /**
   * Example 3: Analyze flaky tests
   */
  static example3_AnalyzeFlakyTests(): void {
    console.log('\n=== Example 3: Analyze Flaky Tests ===\n');
    ReportManagerHelper.analyzeFlakyTests();
  }

  /**
   * Example 4: Analyze slow tests
   */
  static example4_AnalyzeSlowTests(): void {
    console.log('\n=== Example 4: Analyze Slow Tests ===\n');
    ReportManagerHelper.analyzeSlowTests(3000); // Tests slower than 3 seconds
  }

  /**
   * Example 5: Generate statistics
   */
  static example5_GenerateStatistics(): void {
    console.log('\n=== Example 5: Generate Statistics ===\n');
    ReportManagerHelper.generateStatisticsReport();
  }

  /**
   * Example 6: Compare reports
   */
  static example6_CompareReports(): void {
    console.log('\n=== Example 6: Compare Reports ===\n');
    ReportManagerHelper.compareWithPrevious();
  }

  /**
   * Example 7: Filter reports
   */
  static example7_FilterReports(): void {
    console.log('\n=== Example 7: Filter Reports ===\n');
    ReportManagerHelper.generateFilteredReport({
      status: [TestStatus.FAILED],
      minDuration: 1000
    });
  }

  /**
   * Example 8: Dashboard
   */
  static example8_Dashboard(): void {
    console.log('\n=== Example 8: Test Dashboard ===\n');
    ReportManagerHelper.generateDashboard();
  }

  /**
   * Run all examples
   */
  static runAllExamples(): void {
    console.log('\n' + '='.repeat(70));
    console.log(' '.repeat(15) + 'REPORT MANAGER EXAMPLES');
    console.log('='.repeat(70));

    this.example1_GenerateReports();
    this.example2_AnalyzeFailures();
    this.example3_AnalyzeFlakyTests();
    this.example4_AnalyzeSlowTests();
    this.example5_GenerateStatistics();
    this.example8_Dashboard();

    console.log('\n' + '='.repeat(70));
    console.log(' '.repeat(20) + 'ALL EXAMPLES COMPLETED');
    console.log('='.repeat(70) + '\n');
  }
}

// Run examples if executed directly
if (require.main === module) {
  ReportManagerExamples.runAllExamples();
}
