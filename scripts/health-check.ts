/**
 * Comprehensive Code Health Check
 * 
 * Checks all code files for:
 * - Compression issues
 * - Latency/delay issues
 * - Tolerance issues
 * - Future compatibility issues
 * - Code quality issues
 */

import fs from 'fs';
import path from 'path';
import { logger } from '../src/utils/logger';

interface HealthCheckResult {
  file: string;
  status: 'healthy' | 'warning' | 'error';
  issues: string[];
  metrics: {
    size: number;
    lines: number;
    complexity?: number;
  };
}

interface HealthCheckSummary {
  total: number;
  healthy: number;
  warnings: number;
  errors: number;
  results: HealthCheckResult[];
}

class CodeHealthChecker {
  private readonly MAX_FILE_SIZE = 500 * 1024; // 500KB
  private readonly MAX_LINES = 1000;
  private readonly MAX_COMPLEXITY = 50;
  private readonly MAX_IMPORTS = 20;
  private readonly MAX_DEPTH = 5;

  /**
   * Check all TypeScript files in src directory
   */
  async checkAllFiles(): Promise<HealthCheckSummary> {
    const srcDir = path.join(process.cwd(), 'src');
    const files = this.getAllTypeScriptFiles(srcDir);
    
    const results: HealthCheckResult[] = [];

    for (const file of files) {
      const result = await this.checkFile(file);
      results.push(result);
    }

    const summary: HealthCheckSummary = {
      total: results.length,
      healthy: results.filter(r => r.status === 'healthy').length,
      warnings: results.filter(r => r.status === 'warning').length,
      errors: results.filter(r => r.status === 'error').length,
      results,
    };

    return summary;
  }

  /**
   * Get all TypeScript files recursively
   */
  private getAllTypeScriptFiles(dir: string): string[] {
    const files: string[] = [];
    
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          files.push(...this.getAllTypeScriptFiles(fullPath));
        } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      logger.error(`Error reading directory ${dir}`, { error });
    }
    
    return files;
  }

  /**
   * Check a single file
   */
  private async checkFile(filePath: string): Promise<HealthCheckResult> {
    const relativePath = path.relative(process.cwd(), filePath);
    const content = fs.readFileSync(filePath, 'utf-8');
    const stats = fs.statSync(filePath);
    
    const issues: string[] = [];
    const lines = content.split('\n').length;
    const size = stats.size;

    // Check file size
    if (size > this.MAX_FILE_SIZE) {
      issues.push(`File size (${(size / 1024).toFixed(2)}KB) exceeds maximum (${this.MAX_FILE_SIZE / 1024}KB)`);
    }

    // Check line count
    if (lines > this.MAX_LINES) {
      issues.push(`Line count (${lines}) exceeds maximum (${this.MAX_LINES})`);
    }

    // Check for compression issues (large repeated strings)
    const compressionIssues = this.checkCompression(content);
    issues.push(...compressionIssues);

    // Check for latency issues (synchronous operations, blocking code)
    const latencyIssues = this.checkLatency(content);
    issues.push(...latencyIssues);

    // Check for tolerance issues (error handling, timeouts)
    const toleranceIssues = this.checkTolerance(content);
    issues.push(...toleranceIssues);

    // Check for future compatibility issues
    const compatibilityIssues = this.checkCompatibility(content);
    issues.push(...compatibilityIssues);

    // Check code quality
    const qualityIssues = this.checkCodeQuality(content);
    issues.push(...qualityIssues);

    // Determine status
    let status: 'healthy' | 'warning' | 'error' = 'healthy';
    if (issues.some(i => i.includes('CRITICAL') || i.includes('ERROR'))) {
      status = 'error';
    } else if (issues.length > 0) {
      status = 'warning';
    }

    return {
      file: relativePath,
      status,
      issues,
      metrics: {
        size,
        lines,
        complexity: this.calculateComplexity(content),
      },
    };
  }

  /**
   * Check for compression issues
   */
  private checkCompression(content: string): string[] {
    const issues: string[] = [];
    
    // Check for large repeated strings
    const lines = content.split('\n');
    const stringMap = new Map<string, number>();
    
    for (const line of lines) {
      const matches = line.match(/['"`](.{20,})['"`]/g);
      if (matches) {
        for (const match of matches) {
          const str = match.slice(1, -1);
          stringMap.set(str, (stringMap.get(str) || 0) + 1);
        }
      }
    }
    
    for (const [str, count] of stringMap.entries()) {
      if (count > 5 && str.length > 50) {
        issues.push(`Repeated large string found (${count} times): consider extracting to constant`);
      }
    }

    // Check for large inline data
    const largeDataMatches = content.match(/\[[\s\S]{500,}\]/g);
    if (largeDataMatches) {
      issues.push('Large inline data structures found: consider extracting to separate files');
    }

    return issues;
  }

  /**
   * Check for latency issues
   */
  private checkLatency(content: string): string[] {
    const issues: string[] = [];
    
    // Check for synchronous file operations
    if (content.includes('fs.readFileSync') || content.includes('fs.writeFileSync')) {
      issues.push('Synchronous file operations detected: may cause latency issues');
    }

    // Check for blocking operations
    if (content.includes('while(true)') || content.includes('for(;;)')) {
      issues.push('Infinite loops detected: may cause blocking');
    }

    // Check for missing await
    const asyncFunctionMatches = content.match(/async\s+function\s+\w+[^{]*\{[\s\S]*?\}/g);
    if (asyncFunctionMatches) {
      for (const match of asyncFunctionMatches) {
        if (match.includes('Promise') && !match.includes('await') && !match.includes('return')) {
          issues.push('Async function without await: potential unhandled promise');
        }
      }
    }

    // Check for setTimeout without clearTimeout
    const setTimeoutMatches = content.match(/setTimeout\([^)]+\)/g);
    if (setTimeoutMatches && !content.includes('clearTimeout')) {
      issues.push('setTimeout used without clearTimeout: potential memory leak');
    }

    return issues;
  }

  /**
   * Check for tolerance issues
   */
  private checkTolerance(content: string): string[] {
    const issues: string[] = [];
    
    // Check for missing error handling
    const tryBlocks = (content.match(/try\s*\{/g) || []).length;
    const catchBlocks = (content.match(/catch\s*\(/g) || []).length;
    if (tryBlocks > catchBlocks) {
      issues.push('Missing catch blocks: error tolerance issue');
    }

    // Check for missing timeouts
    const httpRequests = content.match(/axios\.(get|post|put|delete)\(/g);
    if (httpRequests && !content.includes('timeout')) {
      issues.push('HTTP requests without timeout: potential hanging requests');
    }

    // Check for missing retry logic
    const dbQueries = content.match(/db\.(select|insert|update|delete)\(/g);
    if (dbQueries && !content.includes('retry') && !content.includes('catch')) {
      issues.push('Database queries without retry logic: potential failure tolerance issue');
    }

    // Check for hardcoded delays
    const hardcodedDelays = content.match(/setTimeout\([^,]+,\s*(\d{4,})/g);
    if (hardcodedDelays) {
      issues.push('Hardcoded long delays found: consider using configurable timeouts');
    }

    return issues;
  }

  /**
   * Check for future compatibility issues
   */
  private checkCompatibility(content: string): string[] {
    const issues: string[] = [];
    
    // Check for deprecated APIs
    if (content.includes('process.nextTick') && !content.includes('setImmediate')) {
      issues.push('Using process.nextTick: consider setImmediate for better compatibility');
    }

    // Check for Node.js version specific code
    if (content.includes('require(') && content.includes('import ')) {
      issues.push('Mixed CommonJS and ES modules: may cause compatibility issues');
    }

    // Check for deprecated dependencies
    const deprecatedPatterns = [
      /request\(/g,
      /bluebird/g,
      /lodash\./g,
    ];
    
    for (const pattern of deprecatedPatterns) {
      if (pattern.test(content)) {
        issues.push('Deprecated dependency usage detected');
      }
    }

    return issues;
  }

  /**
   * Check code quality
   */
  private checkCodeQuality(content: string): string[] {
    const issues: string[] = [];
    
    // Check for too many imports
    const imports = (content.match(/^import\s+/gm) || []).length;
    if (imports > this.MAX_IMPORTS) {
      issues.push(`Too many imports (${imports}): consider splitting into smaller modules`);
    }

    // Check for deep nesting
    const maxDepth = this.calculateNestingDepth(content);
    if (maxDepth > this.MAX_DEPTH) {
      issues.push(`Deep nesting detected (depth: ${maxDepth}): consider refactoring`);
    }

    // Check for TODO/FIXME comments
    const todos = (content.match(/TODO|FIXME|XXX/g) || []).length;
    if (todos > 5) {
      issues.push(`Many TODO/FIXME comments (${todos}): consider addressing technical debt`);
    }

    // Check for console.log (should use logger)
    if (content.includes('console.log') || content.includes('console.error')) {
      issues.push('console.log/error found: use logger instead');
    }

    // Check for any types
    if (content.includes(': any') || content.includes('as any')) {
      issues.push('Usage of "any" type: reduces type safety');
    }

    return issues;
  }

  /**
   * Calculate code complexity
   */
  private calculateComplexity(content: string): number {
    let complexity = 1; // Base complexity
    
    // Count control flow statements
    const patterns = [
      /if\s*\(/g,
      /else\s*if\s*\(/g,
      /for\s*\(/g,
      /while\s*\(/g,
      /switch\s*\(/g,
      /catch\s*\(/g,
      /\?\s*.*\s*:/g, // Ternary operators
    ];
    
    for (const pattern of patterns) {
      const matches = content.match(pattern);
      if (matches) {
        complexity += matches.length;
      }
    }
    
    return complexity;
  }

  /**
   * Calculate nesting depth
   */
  private calculateNestingDepth(content: string): number {
    let maxDepth = 0;
    let currentDepth = 0;
    
    for (const char of content) {
      if (char === '{') {
        currentDepth++;
        maxDepth = Math.max(maxDepth, currentDepth);
      } else if (char === '}') {
        currentDepth--;
      }
    }
    
    return maxDepth;
  }

  /**
   * Generate health check report
   */
  generateReport(summary: HealthCheckSummary): string {
    let report = '\n';
    report += '═══════════════════════════════════════════════════════════\n';
    report += '           CODE HEALTH CHECK REPORT\n';
    report += '═══════════════════════════════════════════════════════════\n\n';
    
    report += `Total Files Checked: ${summary.total}\n`;
    report += `✅ Healthy: ${summary.healthy}\n`;
    report += `⚠️  Warnings: ${summary.warnings}\n`;
    report += `❌ Errors: ${summary.errors}\n\n`;
    
    if (summary.errors > 0 || summary.warnings > 0) {
      report += '═══════════════════════════════════════════════════════════\n';
      report += '                    ISSUES FOUND\n';
      report += '═══════════════════════════════════════════════════════════\n\n';
      
      for (const result of summary.results) {
        if (result.status !== 'healthy') {
          report += `📄 ${result.file}\n`;
          report += `   Status: ${result.status.toUpperCase()}\n`;
          report += `   Size: ${(result.metrics.size / 1024).toFixed(2)}KB | Lines: ${result.metrics.lines} | Complexity: ${result.metrics.complexity}\n`;
          
          if (result.issues.length > 0) {
            report += `   Issues:\n`;
            for (const issue of result.issues) {
              report += `     • ${issue}\n`;
            }
          }
          report += '\n';
        }
      }
    }
    
    report += '═══════════════════════════════════════════════════════════\n';
    report += '                    HEALTHY FILES\n';
    report += '═══════════════════════════════════════════════════════════\n\n';
    
    const healthyFiles = summary.results.filter(r => r.status === 'healthy');
    for (const result of healthyFiles) {
      report += `✅ ${result.file} (${result.metrics.lines} lines, ${(result.metrics.size / 1024).toFixed(2)}KB)\n`;
    }
    
    report += '\n═══════════════════════════════════════════════════════════\n';
    
    return report;
  }
}

// Run health check if executed directly
if (require.main === module) {
  const checker = new CodeHealthChecker();
  
  checker.checkAllFiles()
    .then(summary => {
      const report = checker.generateReport(summary);
      console.log(report);
      
      // Write report to file
      const reportPath = path.join(process.cwd(), 'logs', 'health-check-report.txt');
      fs.writeFileSync(reportPath, report);
      logger.info(`Health check report saved to ${reportPath}`);
      
      // Exit with error code if issues found
      process.exit(summary.errors > 0 ? 1 : 0);
    })
    .catch(error => {
      logger.error('Health check failed', { error });
      process.exit(1);
    });
}

export { CodeHealthChecker };

