/**
 * Demo script to showcase ReportManager capabilities
 * Run: npx ts-node src/examples/reportManagerDemo.ts
 */

import { ReportManager, TestStatus } from '../utils/reportManager';
import { ReportManagerHelper } from '../helpers/reportManagerHelper';
import * as path from 'path';

async function main() {
  console.log('\n' + '='.repeat(70));
  console.log(' '.repeat(20) + '🎭 REPORT MANAGER DEMO');
  console.log('='.repeat(70) + '\n');

  try {
    const reportPath = path.join(process.cwd(), 'reports', 'test-results.json');
    
    console.log('📄 Parsing Playwright report...');
    const report = ReportManager.parsePlaywrightReport(reportPath);

    if (!report) {
      console.error('❌ Failed to parse report. Make sure test-results.json exists.');
      return;
    }

    console.log('✅ Report parsed successfully!\n');

    // 1. Display summary
    console.log('📊 TEST SUMMARY');
    console.log('─'.repeat(70));
    console.log(ReportManager.getSummaryText(report));
    console.log('');

    // 2. Calculate statistics
    console.log('📈 DETAILED STATISTICS');
    console.log('─'.repeat(70));
    const stats = ReportManager.calculateStatistics(report);
    console.log(`Total Tests:      ${stats.totalTests}`);
    console.log(`Passed:           ${stats.passedTests} (${stats.passRate.toFixed(2)}%)`);
    console.log(`Failed:           ${stats.failedTests} (${stats.failRate.toFixed(2)}%)`);
    console.log(`Skipped:          ${stats.skippedTests}`);
    console.log(`Flaky:            ${stats.flakyTests}`);
    console.log(`Total Duration:   ${stats.totalDuration.toFixed(0)}ms`);
    console.log(`Average Duration: ${stats.avgDuration.toFixed(2)}ms`);
    
    if (stats.fastestTest) {
      console.log(`Fastest Test:     ${stats.fastestTest.name} (${stats.fastestTest.duration}ms)`);
    }
    
    if (stats.slowestTest) {
      console.log(`Slowest Test:     ${stats.slowestTest.name} (${stats.slowestTest.duration}ms)`);
    }
    console.log('');

    // 3. Analyze failures
    const failedTests = ReportManager.getFailedTests(report);
    if (failedTests.length > 0) {
      console.log('❌ FAILED TESTS');
      console.log('─'.repeat(70));
      failedTests.slice(0, 5).forEach((test, index) => {
        console.log(`${index + 1}. ${test.title}`);
        console.log(`   File: ${test.file}`);
        console.log(`   Duration: ${test.duration}ms`);
        if (test.error) {
          console.log(`   Error: ${test.error.message}`);
        }
      });
      console.log('');
    }

    // 4. Analyze flaky tests
    const flakyTests = ReportManager.getFlakyTests(report);
    if (flakyTests.length > 0) {
      console.log('⚠️  FLAKY TESTS');
      console.log('─'.repeat(70));
      flakyTests.slice(0, 5).forEach((test, index) => {
        console.log(`${index + 1}. ${test.title} (${test.retries} retries)`);
      });
      console.log('');
    }

    // 5. Analyze slow tests
    const slowTests = ReportManager.getSlowTests(report, 3000);
    if (slowTests.length > 0) {
      console.log('🐌 SLOW TESTS (> 3 seconds)');
      console.log('─'.repeat(70));
      slowTests.slice(0, 5).forEach((test, index) => {
        console.log(`${index + 1}. ${test.duration}ms - ${test.title}`);
      });
      console.log('');
    }

    // 6. Generate reports
    console.log('📝 GENERATING REPORTS');
    console.log('─'.repeat(70));
    
    const htmlPath = ReportManager.generateHtmlReport(
      report,
      path.join(process.cwd(), 'reports', 'demo-report.html')
    );
    console.log(`✅ HTML report: ${htmlPath}`);

    const mdPath = ReportManager.generateMarkdownReport(
      report,
      path.join(process.cwd(), 'reports', 'demo-report.md')
    );
    console.log(`✅ Markdown report: ${mdPath}`);

    const csvPath = ReportManager.generateCsvReport(
      report,
      path.join(process.cwd(), 'reports', 'demo-report.csv')
    );
    console.log(`✅ CSV report: ${csvPath}`);

    const jsonPath = ReportManager.saveReport(report, {
      reportName: 'demo-report.json'
    });
    console.log(`✅ JSON report: ${jsonPath}`);
    console.log('');

    // 7. Filter examples
    if (failedTests.length > 0) {
      console.log('🔍 GENERATING FILTERED REPORTS');
      console.log('─'.repeat(70));
      
      const failedReport = ReportManager.filterReport(report, {
        status: [TestStatus.FAILED]
      });
      
      const failedHtmlPath = ReportManager.generateHtmlReport(
        failedReport,
        path.join(process.cwd(), 'reports', 'failures-only.html')
      );
      console.log(`✅ Failures report: ${failedHtmlPath}`);
      console.log('');
    }

    // 8. Get all reports
    console.log('📚 ALL REPORTS IN DIRECTORY');
    console.log('─'.repeat(70));
    const allReports = ReportManager.getAllReports();
    console.log(`Found ${allReports.length} report files`);
    allReports.slice(0, 5).forEach(reportFile => {
      console.log(`  - ${path.basename(reportFile)}`);
    });
    console.log('');

    console.log('='.repeat(70));
    console.log(' '.repeat(25) + '✅ DEMO COMPLETED');
    console.log('='.repeat(70) + '\n');

  } catch (error) {
    console.error('❌ Error:', (error as Error).message);
    console.error((error as Error).stack);
  }
}

main();
