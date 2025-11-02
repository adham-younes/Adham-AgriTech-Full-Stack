#!/usr/bin/env node

const https = require('https');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local when running locally
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const [key, ...valueParts] = trimmed.split('=');
    if (key && valueParts.length > 0) {
      process.env[key.trim()] = valueParts.join('=').trim();
    }
  });
}

const args = process.argv.slice(2);
let reportPath;
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--report') {
    reportPath = args[i + 1];
    if (!reportPath) {
      console.error('ERROR: --report flag requires a file path');
      process.exit(2);
    }
    i += 1;
  } else {
    console.warn(`WARN: Unknown argument '${arg}' ignored.`);
  }
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`ERROR: Missing required env var ${name}`);
    process.exit(2);
  }
  return value;
}

const CONFIG = {
  supabaseUrl: requiredEnv('SUPABASE_URL'),
  supabaseAnonKey: requiredEnv('SUPABASE_ANON_KEY'),
  openaiKey: requiredEnv('OPENAI_API_KEY'),
  infuraProjectId: requiredEnv('INFURA_PROJECT_ID'),
  etherscanApiKey: requiredEnv('ETHERSCAN_API_KEY'),
  openWeatherKey: requiredEnv('OPENWEATHER_API_KEY'),
};

const colors = {
  green: '\u001b[32m',
  red: '\u001b[31m',
  yellow: '\u001b[33m',
  blue: '\u001b[34m',
  reset: '\u001b[0m',
  bold: '\u001b[1m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function cleanBaseUrl(url) {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const request = https.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let body = data;
        try {
          body = data ? JSON.parse(data) : {};
        } catch (error) {
          // keep raw body when JSON parsing fails
        }
        resolve({ status: res.statusCode, body });
      });
    });

    request.on('error', (error) => reject(error));
    request.setTimeout(10000, () => {
      request.destroy(new Error('Request timeout after 10s'));
    });

    if (options.body) {
      request.write(options.body);
    }
    request.end();
  });
}

async function testSupabase() {
  const endpoint = `${cleanBaseUrl(CONFIG.supabaseUrl)}/rest/v1/`;
  const response = await makeRequest(endpoint, {
    headers: {
      apikey: CONFIG.supabaseAnonKey,
      Authorization: `Bearer ${CONFIG.supabaseAnonKey}`,
    },
  });

  if (response.status === 200 || response.status === 404) {
    return {
      statusCode: response.status,
      endpoint,
    };
  }
  const error = new Error(`Supabase responded with status ${response.status}`);
  error.details = response.body;
  throw error;
}

async function testOpenAI() {
  const response = await makeRequest('https://api.openai.com/v1/models', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${CONFIG.openaiKey}`,
    },
  });

  if (response.status >= 200 && response.status < 300) {
    const totalModels = Array.isArray(response.body?.data) ? response.body.data.length : 0;
    return {
      statusCode: response.status,
      models: totalModels,
    };
  }
  const message = response.body?.error?.message || JSON.stringify(response.body);
  const error = new Error(`OpenAI responded with status ${response.status}: ${message}`);
  error.details = response.body;
  throw error;
}

async function testInfura() {
  const endpoint = `https://sepolia.infura.io/v3/${CONFIG.infuraProjectId}`;
  const payload = JSON.stringify({
    jsonrpc: '2.0',
    method: 'eth_blockNumber',
    params: [],
    id: 1,
  });

  const response = await makeRequest(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
    },
    body: payload,
  });

  if (response.status >= 200 && response.status < 300 && response.body?.result) {
    return {
      statusCode: response.status,
      latestBlock: parseInt(response.body.result, 16),
    };
  }
  const error = new Error(`Infura responded with status ${response.status}`);
  error.details = response.body;
  throw error;
}

async function testEtherscan() {
  const url = `https://api-sepolia.etherscan.io/api?module=account&action=balance&address=0xAff150d1F86D37c13b6b764f3F62569f4fE27c89&apikey=${CONFIG.etherscanApiKey}`;
  const response = await makeRequest(url);

  if (response.status >= 200 && response.status < 300 && response.body?.status === '1') {
    return {
      statusCode: response.status,
      balanceWei: response.body.result,
    };
  }
  const message = response.body?.message || JSON.stringify(response.body);
  const error = new Error(`Etherscan responded with status ${response.status}: ${message}`);
  error.details = response.body;
  throw error;
}

async function testOpenWeather() {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=Luxor,EG&appid=${CONFIG.openWeatherKey}&units=metric`;
  const response = await makeRequest(url);

  if (response.status >= 200 && response.status < 300 && response.body?.main) {
    return {
      statusCode: response.status,
      temperatureC: response.body.main.temp,
    };
  }
  const error = new Error(`OpenWeather responded with status ${response.status}`);
  error.details = response.body;
  throw error;
}

async function runTest(label, emoji, testFn) {
  log(`\n${emoji}  Testing ${label}...`, 'blue');
  const startedAt = Date.now();

  try {
    const details = await testFn();
    log(`✅ ${label}: OK`, 'green');
    return {
      service: label,
      status: 'pass',
      durationMs: Date.now() - startedAt,
      details,
    };
  } catch (error) {
    log(`❌ ${label}: ${error.message}`, 'red');
    if (error.details) {
      log(`   Details: ${JSON.stringify(error.details)}`, 'yellow');
    }
    return {
      service: label,
      status: 'fail',
      durationMs: Date.now() - startedAt,
      error: error.message,
      details: error.details || null,
    };
  }
}

(async () => {
  log('🚀 Adham AgriTech - API Status Checker', 'bold');
  log('=====================================', 'bold');

  const results = [];
  results.push(await runTest('Supabase', '🔍', testSupabase));
  results.push(await runTest('OpenAI', '🤖', testOpenAI));
  results.push(await runTest('Infura', '⛓️', testInfura));
  results.push(await runTest('Etherscan', '🔍', testEtherscan));
  results.push(await runTest('OpenWeather', '🌤️', testOpenWeather));

  if (reportPath) {
    try {
      const report = {
        generatedAt: new Date().toISOString(),
        results,
      };
      fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
      log(`📝 Report written to ${reportPath}`, 'blue');
    } catch (error) {
      console.error(`ERROR: Failed to write report to ${reportPath}: ${error.message}`);
      process.exit(1);
    }
  }

  const failed = results.filter((result) => result.status === 'fail');
  log('\n📊 Summary:', 'bold');
  log('==========', 'bold');
  log(`✅ Passing: ${results.length - failed.length}/${results.length}`);

  if (failed.length) {
    failed.forEach((result, index) => {
      log(` ${index + 1}. ${result.service}: ${result.error}`, 'red');
    });
    process.exit(1);
  }

  log('\n🎉 All integration checks passed!', 'green');
  process.exit(0);
})();
