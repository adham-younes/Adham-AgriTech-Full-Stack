#!/usr/bin/env node

const https = require('https');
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
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

function requireEnv(variable, { service, docs }) {
  const value = process.env[variable];
  if (!value || value.trim().length === 0) {
    log(`⚠️  ${service}: Missing ${variable}, skipping test`, 'yellow');
    if (docs) {
      log(`   See: ${docs}`, 'yellow');
    }
    return null;
  }
  return value;
}

async function testSupabase() {
  log('\n🔍 Testing Supabase...', 'blue');
  const supabaseKey = requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', {
    service: 'Supabase',
    docs: 'https://supabase.com/dashboard/project/_/settings/api'
  });

  if (!supabaseKey) {
    return { status: 'skipped' };
  }

  try {
    const response = await makeRequest('https://mxnkwudqxtgduhenrgvm.supabase.co/rest/v1/', {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`
      }
    });

    if (response.status === 200) {
      log('✅ Supabase: Working perfectly!', 'green');
      return { status: 'passed' };
    }

    log(`❌ Supabase: Error ${response.status}`, 'red');
    return { status: 'failed' };
  } catch (error) {
    log(`❌ Supabase: ${error.message}`, 'red');
    return { status: 'failed' };
  }
}

async function testOpenAI() {
  log('\n🤖 Testing OpenAI...', 'blue');
  const apiKey = requireEnv('OPENAI_API_KEY', {
    service: 'OpenAI',
    docs: 'https://platform.openai.com/account/api-keys'
  });

  if (!apiKey) {
    return { status: 'skipped' };
  }

  try {
    const response = await makeRequest('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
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
      return { status: 'passed' };
    }

    log(`❌ OpenAI: Error ${response.status}`, 'red');
    log(`   Response: ${JSON.stringify(response.data)}`, 'red');
    return { status: 'failed' };
  } catch (error) {
    log(`❌ OpenAI: ${error.message}`, 'red');
    return { status: 'failed' };
  }
}

async function testInfura() {
  try {
    log('\n⛓️  Testing Infura...', 'blue');
    const response = await makeRequest('https://sepolia.infura.io/v3/c39b028e09be4c268110c1dcc81b3ebc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_blockNumber',
        params: [],
        id: 1
      })
    });

    if (response.status === 200 && response.data.result) {
      log('✅ Infura: Working perfectly!', 'green');
      log(`   Latest block: ${parseInt(response.data.result, 16)}`, 'green');
      return { status: 'passed' };
    }

    log(`❌ Infura: Error ${response.status}`, 'red');
    return { status: 'failed' };
  } catch (error) {
    const rawMessage = error?.message || error;
    const message = typeof rawMessage === 'string' ? rawMessage : String(rawMessage);
    if (message.includes('AggregateError')) {
      log('⚠️  Infura: Network error occurred, skipping test', 'yellow');
      return { status: 'skipped', error: message };
    }

    log(`❌ Infura: ${message}`, 'red');
    return { status: 'failed', error: message };
  }
}

async function testEtherscan() {
  log('\n🔍 Testing Etherscan...', 'blue');
  const apiKey = requireEnv('NEXT_PUBLIC_ETHERSCAN_API_KEY', {
    service: 'Etherscan',
    docs: 'https://docs.etherscan.io/getting-started/viewing-api-usage-statistics'
  });

  if (!apiKey) {
    return { status: 'skipped' };
  }

  try {
    const response = await makeRequest(`https://api-sepolia.etherscan.io/api?module=account&action=balance&address=0xAff150d1F86D37c13b6b764f3F62569f4fE27c89&apikey=${apiKey}`);

    if (response.status === 200) {
      if (response.data.status === '1') {
        log('✅ Etherscan: Working perfectly!', 'green');
        log(`   Balance: ${response.data.result} wei`, 'green');
        return { status: 'passed' };
      }

      log(`⚠️  Etherscan: ${response.data.message}`, 'yellow');
      return { status: 'failed' };
    }

    log(`❌ Etherscan: Error ${response.status}`, 'red');
    return { status: 'failed' };
  } catch (error) {
    log(`❌ Etherscan: ${error.message}`, 'red');
    return { status: 'failed' };
  }
}

async function testOpenWeather() {
  log('\n🌤️  Testing OpenWeather...', 'blue');
  const apiKey = requireEnv('OPENWEATHER_API_KEY', {
    service: 'OpenWeather',
    docs: 'https://openweathermap.org/api'
  });

  if (!apiKey || apiKey === 'your-openweather-api-key-here') {
    log('⚠️  OpenWeather: API key not configured', 'yellow');
    log('   Please get your API key from: https://openweathermap.org/api', 'yellow');
    return { status: 'skipped' };
  }

  try {
    const response = await makeRequest(`https://api.openweathermap.org/data/2.5/weather?q=Luxor,EG&appid=${apiKey}&units=metric&lang=ar`);

    if (response.status === 200 && response.data.main) {
      log('✅ OpenWeather: Working perfectly!', 'green');
      log(`   Temperature: ${response.data.main.temp}°C`, 'green');
      return { status: 'passed' };
    }

    log(`❌ OpenWeather: Error ${response.status}`, 'red');
    return { status: 'failed' };
  } catch (error) {
    log(`❌ OpenWeather: ${error.message}`, 'red');
    return { status: 'failed' };
  }
}

async function main() {
  log('🚀 Adham AgriTech - API Status Checker', 'bold');
  log('=====================================', 'bold');
  
  const results = {
    supabase: await testSupabase(),
    openai: await testOpenAI(),
    infura: await testInfura(),
    etherscan: await testEtherscan(),
    openweather: await testOpenWeather()
  };

  const counters = Object.values(results).reduce(
    (acc, result) => {
      const status = result?.status ?? 'failed';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    { passed: 0, failed: 0, skipped: 0 }
  );

  const total = Object.keys(results).length;

  log('\n📊 Summary:', 'bold');
  log('==========', 'bold');
  log(`✅ Passed: ${counters.passed}`, counters.passed === total ? 'green' : 'yellow');
  if (counters.failed) {
    log(`❌ Failed: ${counters.failed}`, 'red');
  }
  if (counters.skipped) {
    log(`⏭️  Skipped: ${counters.skipped}`, 'yellow');
  }

  if (counters.failed || counters.skipped) {
    log('\n🔧 Next Steps:', 'yellow');
    if (results.openweather.status !== 'passed') {
      log('- Configure OpenWeather API key: https://openweathermap.org/api', 'yellow');
    }
    if (results.etherscan.status !== 'passed') {
      log('- Ensure Etherscan API key is set and valid (V2 API recommended)', 'yellow');
    }
    if (results.supabase.status === 'skipped') {
      log('- Add NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment', 'yellow');
    }
    if (results.openai.status === 'skipped') {
      log('- Add OPENAI_API_KEY to enable AI features', 'yellow');
    }
    if (results.infura.status !== 'passed') {
      log('- Check Infura project configuration and network connectivity', 'yellow');
    }
  }
  
  log('\n🎉 API testing complete!', 'green');
}

main().catch(console.error);
