/**
 * Quick Test Script to Verify AppCortex Backend Setup
 * Run with: node test-setup.js
 */

const fs = require('fs');
const path = require('path');

console.log('🧪 AppCortex Backend - Setup Verification\n');
console.log('='.repeat(50));

// Test results
const results = {
  passed: 0,
  failed: 0,
  tests: []
};

function test(name, condition, details = '') {
  const passed = condition;
  results.tests.push({ name, passed, details });
  if (passed) {
    results.passed++;
    console.log(`✅ ${name}`);
  } else {
    results.failed++;
    console.log(`❌ ${name}`);
    if (details) console.log(`   ${details}`);
  }
}

// Check required files
console.log('\n📄 Checking Configuration Files...\n');

test(
  'package.json exists',
  fs.existsSync('package.json')
);

test(
  'tsconfig.json exists',
  fs.existsSync('tsconfig.json')
);

test(
  '.env.example exists',
  fs.existsSync('.env.example')
);

test(
  'Dockerfile exists',
  fs.existsSync('Dockerfile')
);

test(
  'docker-compose.yml exists',
  fs.existsSync('docker-compose.yml')
);

// Check source directories
console.log('\n📁 Checking Source Structure...\n');

const requiredDirs = [
  'src',
  'src/config',
  'src/database',
  'src/middleware',
  'src/routes',
  'src/scrapers',
  'src/utils',
  'src/workers'
];

requiredDirs.forEach(dir => {
  test(
    `Directory ${dir} exists`,
    fs.existsSync(dir)
  );
});

// Check key source files
console.log('\n📝 Checking Source Files...\n');

const keyFiles = [
  'src/index.ts',
  'src/config/index.ts',
  'src/database/schema.ts',
  'src/database/index.ts',
  'src/routes/health.routes.ts',
  'src/routes/apps.routes.ts',
  'src/routes/market.routes.ts',
  'src/routes/scraper.routes.ts',
  'src/scrapers/base.scraper.ts',
  'src/scrapers/google-play.scraper.ts',
  'src/scrapers/apple-store.scraper.ts',
  'src/middleware/error.middleware.ts',
  'src/workers/queue.ts',
  'src/workers/scraper.worker.ts',
  'src/utils/logger.ts'
];

keyFiles.forEach(file => {
  test(
    `File ${file} exists`,
    fs.existsSync(file)
  );
});

// Validate package.json structure
console.log('\n📦 Validating package.json...\n');

try {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  test('package.json is valid JSON', true);
  test('Has name field', !!pkg.name);
  test('Has version field', !!pkg.version);
  test('Has scripts', !!pkg.scripts);
  test('Has dev script', !!pkg.scripts.dev);
  test('Has build script', !!pkg.scripts.build);
  test('Has dependencies', !!pkg.dependencies);
  test('Has express dependency', !!pkg.dependencies.express);
  test('Has drizzle-orm dependency', !!pkg.dependencies['drizzle-orm']);
  test('Has typescript in devDependencies', !!pkg.devDependencies.typescript);
} catch (error) {
  test('package.json is valid JSON', false, error.message);
}

// Validate tsconfig.json
console.log('\n⚙️ Validating tsconfig.json...\n');

try {
  const tsconfig = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
  
  test('tsconfig.json is valid JSON', true);
  test('Has compilerOptions', !!tsconfig.compilerOptions);
  test('Has strict mode enabled', tsconfig.compilerOptions.strict === true);
  test('Has outDir configured', !!tsconfig.compilerOptions.outDir);
} catch (error) {
  test('tsconfig.json is valid JSON', false, error.message);
}

// Check documentation
console.log('\n📚 Checking Documentation...\n');

test('README.md exists', fs.existsSync('README.md'));
test('QUICKSTART.md exists', fs.existsSync('QUICKSTART.md'));
test('LICENSE exists', fs.existsSync('LICENSE'));

// Summary
console.log('\n' + '='.repeat(50));
console.log('\n📊 Test Summary:\n');
console.log(`✅ Passed: ${results.passed}`);
console.log(`❌ Failed: ${results.failed}`);
console.log(`📝 Total: ${results.passed + results.failed}`);

const percentage = ((results.passed / (results.passed + results.failed)) * 100).toFixed(1);
console.log(`\n🎯 Success Rate: ${percentage}%`);

if (results.failed === 0) {
  console.log('\n🎉 All tests passed! Project structure is valid.\n');
  console.log('Next steps:');
  console.log('  1. Run: npm install (to install dependencies)');
  console.log('  2. Run: npm run build (to compile TypeScript)');
  console.log('  3. Setup: Copy .env.example to .env and configure');
  console.log('  4. Start: npm run dev (or use docker-compose up -d)\n');
  process.exit(0);
} else {
  console.log('\n⚠️  Some tests failed. Please check the issues above.\n');
  process.exit(1);
}

