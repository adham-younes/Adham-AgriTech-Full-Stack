// 🔥 SECURE API Keys Test - Adham AgriTech
// This file uses environment variables instead of hardcoded keys

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.production' });

// Load keys from environment variables (SECURE)
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
const COPERNICUS_CLIENT_ID = process.env.COPERNICUS_CLIENT_ID;
const COPERNICUS_SECRET = process.env.COPERNICUS_CLIENT_SECRET;
const COPERNICUS_USERNAME = process.env.COPERNICUS_USERNAME;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;
const FIREBASE_CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL;
const FIREBASE_PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY;

// Validate required environment variables
const requiredVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'OPENWEATHER_API_KEY',
  'GROQ_API_KEY',
  'OPENAI_API_KEY',
  'NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN',
  'COPERNICUS_CLIENT_ID',
  'FIREBASE_PROJECT_ID'
];

console.log('🔥 SECURE API Keys Test - Adham AgriTech');
console.log('=' .repeat(50));

// Check environment variables
let missingVars = [];
requiredVars.forEach(varName => {
  if (!process.env[varName]) {
    missingVars.push(varName);
  }
});

if (missingVars.length > 0) {
  console.log('❌ Missing environment variables:');
  missingVars.forEach(varName => console.log(`   - ${varName}`));
  console.log('\n🔧 Please add these to your .env.production file');
  process.exit(1);
}

console.log('✅ All required environment variables found!\n');

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testAllKeys() {
  console.log('🔍 Testing All API Keys...\n');
  
  let results = {
    supabase: false,
    openweather: false,
    openai: false,
    groq: false,
    mapbox: false,
    copernicus: false,
    firebase: false
  };
  
  // Test Supabase
  try {
    const { data, error } = await supabase.from('farms').select('count').limit(1);
    if (!error) {
      results.supabase = true;
      console.log('✅ Supabase: Connected successfully');
    } else {
      console.log('❌ Supabase:', error.message);
    }
  } catch (error) {
    console.log('❌ Supabase:', error.message);
  }
  
  // Test OpenWeather
  try {
    const https = require('https');
    const response = await new Promise((resolve, reject) => {
      const req = https.get(`https://api.openweathermap.org/data/2.5/weather?q=Cairo&appid=${OPENWEATHER_API_KEY}`, (res) => {
        resolve(res.statusCode);
      });
      req.on('error', reject);
    });
    
    if (response === 200) {
      results.openweather = true;
      console.log('✅ OpenWeather: API key valid');
    } else {
      console.log('❌ OpenWeather: Invalid API key');
    }
  } catch (error) {
    console.log('❌ OpenWeather:', error.message);
  }
  
  // Test OpenAI
  try {
    const https = require('https');
    const postData = JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 5
    });
    
    const response = await new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'api.openai.com',
        path: '/v1/chat/completions',
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        }
      }, (res) => {
        resolve(res.statusCode);
      });
      req.on('error', reject);
      req.write(postData);
      req.end();
    });
    
    if (response === 200) {
      results.openai = true;
      console.log('✅ OpenAI: API key valid');
    } else {
      console.log('❌ OpenAI: Invalid API key');
    }
  } catch (error) {
    console.log('❌ OpenAI:', error.message);
  }
  
  // Test Groq
  try {
    const https = require('https');
    const postData = JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 5
    });
    
    const response = await new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'api.groq.com',
        path: '/openai/v1/chat/completions',
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        }
      }, (res) => {
        resolve(res.statusCode);
      });
      req.on('error', reject);
      req.write(postData);
      req.end();
    });
    
    if (response === 200) {
      results.groq = true;
      console.log('✅ Groq: API key valid');
    } else {
      console.log('❌ Groq: Invalid API key');
    }
  } catch (error) {
    console.log('❌ Groq:', error.message);
  }
  
  // Test Mapbox
  try {
    const https = require('https');
    const response = await new Promise((resolve, reject) => {
      const req = https.get(`https://api.mapbox.com/geocoding/v5/mapbox.places/Cairo.json?access_token=${MAPBOX_TOKEN}`, (res) => {
        resolve(res.statusCode);
      });
      req.on('error', reject);
    });
    
    if (response === 200) {
      results.mapbox = true;
      console.log('✅ Mapbox: Access token valid');
    } else {
      console.log('❌ Mapbox: Invalid access token');
    }
  } catch (error) {
    console.log('❌ Mapbox:', error.message);
  }
  
  // Test Copernicus
  try {
    const https = require('https');
    const postData = `grant_type=client_credentials&client_id=${COPERNICUS_CLIENT_ID}&client_secret=${COPERNICUS_SECRET}`;
    
    const response = await new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'services.sentinel-hub.com',
        path: '/oauth/v1/token',
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(postData)
        }
      }, (res) => {
        resolve(res.statusCode);
      });
      req.on('error', reject);
      req.write(postData);
      req.end();
    });
    
    if (response === 200) {
      results.copernicus = true;
      console.log('✅ Copernicus: Credentials valid');
    } else {
      console.log('❌ Copernicus: Invalid credentials');
    }
  } catch (error) {
    console.log('❌ Copernicus:', error.message);
  }
  
  // Test Firebase
  if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    results.firebase = true;
    console.log('✅ Firebase: Configuration complete');
  } else {
    console.log('❌ Firebase: Missing configuration');
  }
  
  // Summary
  const workingCount = Object.values(results).filter(r => r).length;
  const totalCount = Object.keys(results).length;
  
  console.log('\n📊 TEST RESULTS');
  console.log('=' .repeat(30));
  console.log(`✅ Working APIs: ${workingCount}/${totalCount}`);
  
  if (workingCount === totalCount) {
    console.log('🎉 ALL APIs ARE WORKING! Ready for deployment!');
  } else {
    console.log('⚠️ Some APIs need attention. Check the results above.');
  }
  
  return results;
}

testAllKeys().catch(console.error);
