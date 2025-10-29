#!/usr/bin/env node

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  });
}

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    
    const req = client.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: data, headers: res.headers });
        }
      });
    });
    
    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function testExternalAPIs() {
  log('\n🌐 Testing External APIs...', 'cyan');
  log('============================', 'cyan');

  const results = {};

  const isUnset = (value, tokens = []) => {
    if (!value || !value.trim()) return true;
    const normalized = value.trim().toLowerCase();
    return tokens.some(token => normalized.includes(token));
  };
  
  // Test Supabase
  try {
    log('\n🔍 Testing Supabase...', 'blue');
    const response = await makeRequest('https://mxnkwudqxtgduhenrgvm.supabase.co/rest/v1/', {
      headers: {
        'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
      }
    });
    
    if (response.status === 200) {
      log('✅ Supabase: Working perfectly!', 'green');
      results.supabase = true;
    } else {
      log(`❌ Supabase: Error ${response.status}`, 'red');
      results.supabase = false;
    }
  } catch (error) {
    log(`❌ Supabase: ${error.message}`, 'red');
    results.supabase = false;
  }

  // Test OpenAI
  try {
    log('\n🤖 Testing OpenAI...', 'blue');
    const response = await makeRequest('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: 'مرحباً' }],
        max_tokens: 50
      })
    });
    
    if (response.status === 200 && response.data.choices) {
      log('✅ OpenAI: Working perfectly!', 'green');
      log(`   Response: ${response.data.choices[0].message.content}`, 'green');
      results.openai = true;
    } else {
      log(`❌ OpenAI: Error ${response.status}`, 'red');
      results.openai = false;
    }
  } catch (error) {
    log(`❌ OpenAI: ${error.message}`, 'red');
    results.openai = false;
  }

  // Test Google Earth Engine configuration
  log('\n🛰️  Checking Google Earth Engine credentials...', 'blue');
  const geeAccount = process.env.GOOGLE_EARTHENGINE_SERVICE_ACCOUNT;
  const geeKey = process.env.GOOGLE_EARTHENGINE_PRIVATE_KEY;
  const geeMissing = [];
  if (isUnset(geeAccount, ['your_google_earth_engine_service_account'])) {
    geeMissing.push('service account email');
  }
  if (isUnset(geeKey, ['your_google_earth_engine_private_key'])) {
    geeMissing.push('private key');
  }
  if (geeMissing.length === 0) {
    log('✅ Google Earth Engine: credentials detected (skipped live call).', 'green');
    results.googleEarthEngine = true;
  } else {
    log(`⚠️  Google Earth Engine: missing ${geeMissing.join(' & ')}`, 'yellow');
    results.googleEarthEngine = false;
  }

  // Test Adham Pest Intelligence configuration
  log('\n🐛 Checking Adham Pest Intelligence key...', 'blue');
  if (!isUnset(process.env.AGRI_PEST_MODEL_API_KEY, ['your_pest_intelligence_api_key', 'pest-test-'])) {
    log('✅ Adham Pest Intelligence: API key detected.', 'green');
    results.pestIntelligence = true;
  } else {
    log('⚠️  Adham Pest Intelligence: API key missing.', 'yellow');
    results.pestIntelligence = false;
  }

  // Test OpenWeather
  try {
    log('\n🌤️  Testing OpenWeather...', 'blue');
    if (!process.env.OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY === 'your-openweather-api-key-here') {
      log('❌ OpenWeather: API key not configured', 'red');
      log('   Please get your API key from: https://openweathermap.org/api', 'yellow');
      results.openweather = false;
    } else {
      const response = await makeRequest(`https://api.openweathermap.org/data/2.5/weather?q=Luxor,EG&appid=${process.env.OPENWEATHER_API_KEY}&units=metric&lang=ar`);
      
      if (response.status === 200 && response.data.main) {
        log('✅ OpenWeather: Working perfectly!', 'green');
        log(`   Temperature: ${response.data.main.temp}°C`, 'green');
        results.openweather = true;
      } else {
        log(`❌ OpenWeather: Error ${response.status}`, 'red');
        results.openweather = false;
      }
    }
  } catch (error) {
    log(`❌ OpenWeather: ${error.message}`, 'red');
    results.openweather = false;
  }

  return results;
}

async function testLocalAPIs() {
  log('\n🏠 Testing Local APIs...', 'cyan');
  log('========================', 'cyan');
  
  const results = {};
  const baseUrl = 'http://localhost:3003';
  
  // Test Health API
  try {
    log('\n💚 Testing Health API...', 'blue');
    const response = await makeRequest(`${baseUrl}/api/health`);
    
    if (response.status === 200) {
      log('✅ Health API: Working perfectly!', 'green');
      log(`   Response: ${JSON.stringify(response.data)}`, 'green');
      results.health = true;
    } else {
      log(`❌ Health API: Error ${response.status}`, 'red');
      results.health = false;
    }
  } catch (error) {
    log(`❌ Health API: ${error.message}`, 'red');
    results.health = false;
  }

  // Test AI Assistant API
  try {
    log('\n🤖 Testing AI Assistant API...', 'blue');
    const response = await makeRequest(`${baseUrl}/api/ai-assistant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'مرحباً' }],
        language: 'ar'
      })
    });
    
    if (response.status === 200) {
      log('✅ AI Assistant API: Working perfectly!', 'green');
      results.aiAssistant = true;
    } else {
      log(`❌ AI Assistant API: Error ${response.status}`, 'red');
      results.aiAssistant = false;
    }
  } catch (error) {
    log(`❌ AI Assistant API: ${error.message}`, 'red');
    results.aiAssistant = false;
  }

  // Test Weather API
  try {
    log('\n🌤️  Testing Weather API...', 'blue');
    const response = await makeRequest(`${baseUrl}/api/weather?location=Luxor,EG&lang=ar`);
    
    if (response.status === 200) {
      log('✅ Weather API: Working perfectly!', 'green');
      log(`   Temperature: ${response.data.current?.main?.temp || 'N/A'}°C`, 'green');
      results.weather = true;
    } else {
      log(`❌ Weather API: Error ${response.status}`, 'red');
      log(`   Response: ${JSON.stringify(response.data)}`, 'red');
      results.weather = false;
    }
  } catch (error) {
    log(`❌ Weather API: ${error.message}`, 'red');
    results.weather = false;
  }

  // Test Soil Analysis API
  try {
    log('\n🌱 Testing Soil Analysis API...', 'blue');
    const response = await makeRequest(`${baseUrl}/api/soil-analysis/recommendations?location=Luxor,EG`);
    
    if (response.status === 200) {
      log('✅ Soil Analysis API: Working perfectly!', 'green');
      results.soilAnalysis = true;
    } else {
      log(`❌ Soil Analysis API: Error ${response.status}`, 'red');
      results.soilAnalysis = false;
    }
  } catch (error) {
    log(`❌ Soil Analysis API: ${error.message}`, 'red');
    results.soilAnalysis = false;
  }

  return results;
}

async function testProductionAPIs() {
  log('\n🌍 Testing Production APIs...', 'cyan');
  log('=============================', 'cyan');
  
  const results = {};
  const baseUrl = 'https://www.adham-agritech.com';
  
  // Test main page
  try {
    log('\n🏠 Testing Main Page...', 'blue');
    const response = await makeRequest(baseUrl);
    
    if (response.status === 200) {
      log('✅ Main Page: Working perfectly!', 'green');
      log(`   Status: ${response.status}`, 'green');
      results.mainPage = true;
    } else {
      log(`❌ Main Page: Error ${response.status}`, 'red');
      results.mainPage = false;
    }
  } catch (error) {
    log(`❌ Main Page: ${error.message}`, 'red');
    results.mainPage = false;
  }

  // Test dashboard
  try {
    log('\n📊 Testing Dashboard...', 'blue');
    const response = await makeRequest(`${baseUrl}/dashboard`);
    
    if (response.status === 200) {
      log('✅ Dashboard: Working perfectly!', 'green');
      log(`   Status: ${response.status}`, 'green');
      results.dashboard = true;
    } else {
      log(`❌ Dashboard: Error ${response.status}`, 'red');
      results.dashboard = false;
    }
  } catch (error) {
    log(`❌ Dashboard: ${error.message}`, 'red');
    results.dashboard = false;
  }

  return results;
}

async function main() {
  log('🚀 Adham AgriTech - Comprehensive API Testing', 'bold');
  log('============================================', 'bold');
  
  // Test external APIs
  const externalResults = await testExternalAPIs();
  
  // Test local APIs
  const localResults = await testLocalAPIs();
  
  // Test production APIs
  const productionResults = await testProductionAPIs();
  
  // Summary
  log('\n📊 Final Summary:', 'bold');
  log('================', 'bold');
  
  const allResults = { ...externalResults, ...localResults, ...productionResults };
  const working = Object.values(allResults).filter(Boolean).length;
  const total = Object.keys(allResults).length;
  
  log(`\n✅ Working: ${working}/${total} APIs`, working === total ? 'green' : 'yellow');
  
  log('\n📋 Detailed Results:', 'bold');
  log('===================', 'bold');
  
  // External APIs
  log('\n🌐 External APIs:', 'cyan');
  Object.entries(externalResults).forEach(([key, value]) => {
    log(`  ${value ? '✅' : '❌'} ${key}`, value ? 'green' : 'red');
  });
  
  // Local APIs
  log('\n🏠 Local APIs:', 'cyan');
  Object.entries(localResults).forEach(([key, value]) => {
    log(`  ${value ? '✅' : '❌'} ${key}`, value ? 'green' : 'red');
  });
  
  // Production APIs
  log('\n🌍 Production APIs:', 'cyan');
  Object.entries(productionResults).forEach(([key, value]) => {
    log(`  ${value ? '✅' : '❌'} ${key}`, value ? 'green' : 'red');
  });
  
  if (working < total) {
    log('\n🔧 Recommendations:', 'yellow');
    if (!externalResults.openweather) {
      log('1. Get OpenWeather API key: https://openweathermap.org/api', 'yellow');
    }
    if (!externalResults.googleEarthEngine) {
      log('2. Configure Google Earth Engine service account JSON', 'yellow');
    }
    if (!externalResults.pestIntelligence) {
      log('3. Provision Adham Pest Intelligence production API key', 'yellow');
    }
    if (!localResults.health) {
      log('4. Check if local server is running: pnpm run dev', 'yellow');
    }
  }
  
  log('\n🎉 Comprehensive API testing complete!', 'green');
}

main().catch(console.error);
