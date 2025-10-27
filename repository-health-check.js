// 🔥 Repository Health Check for Adham AgriTech
// This script will verify all files and configurations

const fs = require('fs');
const path = require('path');

console.log('🔥 Adham AgriTech - Repository Health Check');
console.log('=' .repeat(60));

const requiredFiles = [
  // Core files
  'package.json',
  'next.config.mjs',
  'tsconfig.json',
  '.env.production',
  
  // Firebase integration
  'lib/firebase.js',
  'app/api/firebase/route.ts',
  'test-firebase-final.js',
  
  // API routes
  'app/api/ai-assistant/route.ts',
  'app/api/weather/route.ts',
  'app/api/satellite/route.ts',
  
  // GitHub Actions
  '.github/workflows/deploy.yml',
  '.github/workflows/deploy-updated.yml',
  
  // Documentation
  'README.md',
  'ADHAM_AGRITECH_FINAL_STATUS.md',
  'REPOSITORY_SYNC_STATUS.md'
];

const requiredDirectories = [
  'app',
  'lib',
  'components',
  'public',
  '.github/workflows',
  'app/api',
  'app/dashboard'
];

console.log('\n📁 Checking Required Files...');
let filesOk = 0;
let filesMissing = 0;

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
    filesOk++;
  } else {
    console.log(`❌ ${file} - MISSING`);
    filesMissing++;
  }
});

console.log('\n📂 Checking Required Directories...');
let dirsOk = 0;
let dirsMissing = 0;

requiredDirectories.forEach(dir => {
  if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
    console.log(`✅ ${dir}/`);
    dirsOk++;
  } else {
    console.log(`❌ ${dir}/ - MISSING`);
    dirsMissing++;
  }
});

console.log('\n🔍 Checking Environment Variables...');
try {
  const envContent = fs.readFileSync('.env.production', 'utf8');
  const requiredEnvVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'OPENWEATHER_API_KEY',
    'GROQ_API_KEY',
    'OPENAI_API_KEY',
    'NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN',
    'COPERNICUS_CLIENT_ID',
    'FIREBASE_PROJECT_ID'
  ];
  
  let envVarsOk = 0;
  requiredEnvVars.forEach(envVar => {
    if (envContent.includes(envVar + '=')) {
      console.log(`✅ ${envVar}`);
      envVarsOk++;
    } else {
      console.log(`❌ ${envVar} - MISSING`);
    }
  });
  
  console.log(`\n📊 Environment Variables: ${envVarsOk}/${requiredEnvVars.length} configured`);
} catch (error) {
  console.log('❌ Could not read .env.production');
}

console.log('\n📦 Checking Package Dependencies...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const requiredPackages = [
    'firebase',
    'firebase-admin',
    '@firebase/firestore',
    '@supabase/supabase-js',
    'next',
    'react',
    'typescript'
  ];
  
  let packagesOk = 0;
  requiredPackages.forEach(pkg => {
    if (packageJson.dependencies && packageJson.dependencies[pkg]) {
      console.log(`✅ ${pkg}@${packageJson.dependencies[pkg]}`);
      packagesOk++;
    } else {
      console.log(`❌ ${pkg} - MISSING`);
    }
  });
  
  console.log(`\n📊 Dependencies: ${packagesOk}/${requiredPackages.length} installed`);
} catch (error) {
  console.log('❌ Could not read package.json');
}

console.log('\n🚀 Checking GitHub Actions...');
try {
  const deployYml = fs.readFileSync('.github/workflows/deploy-updated.yml', 'utf8');
  const requiredActions = [
    'actions/checkout@v4',
    'actions/setup-node@v4',
    'amondnet/vercel-action@v25',
    'FirebaseExtended/action-hosting-deploy@v0'
  ];
  
  let actionsOk = 0;
  requiredActions.forEach(action => {
    if (deployYml.includes(action)) {
      console.log(`✅ ${action}`);
      actionsOk++;
    } else {
      console.log(`❌ ${action} - MISSING`);
    }
  });
  
  console.log(`\n📊 GitHub Actions: ${actionsOk}/${requiredActions.length} configured`);
} catch (error) {
  console.log('❌ Could not read GitHub Actions files');
}

console.log('\n🎯 SUMMARY');
console.log('=' .repeat(60));
console.log(`📁 Files: ${filesOk}/${requiredFiles.length} present`);
console.log(`📂 Directories: ${dirsOk}/${requiredDirectories.length} present`);
console.log(`📦 Dependencies: Checked`);
console.log(`🚀 GitHub Actions: Checked`);
console.log(`🔐 Environment Variables: Checked`);

const totalChecks = filesOk + dirsOk;
const totalRequired = requiredFiles.length + requiredDirectories.length;
const healthPercentage = Math.round((totalChecks / totalRequired) * 100);

console.log(`\n🏆 Repository Health: ${healthPercentage}%`);

if (healthPercentage >= 90) {
  console.log('🎉 EXCELLENT! Repository is ready for deployment!');
} else if (healthPercentage >= 70) {
  console.log('✅ GOOD! Repository mostly ready, minor issues to fix.');
} else {
  console.log('⚠️ NEEDS ATTENTION! Please fix missing files and configurations.');
}

console.log('\n🚀 Next Steps:');
console.log('1. Add GitHub Secrets (see github-secrets-setup.md)');
console.log('2. Update deploy.yml with the new version');
console.log('3. Commit and push to GitHub');
console.log('4. GitHub Actions will deploy automatically');

console.log('\n🔥 Your Adham AgriTech repository is almost ready!');
