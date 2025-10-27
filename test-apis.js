// Test API Keys Connection
const https = require('https');

// Test Supabase Connection
async function testSupabase() {
  console.log('🔍 Testing Supabase Connection...');
  try {
    const response = await fetch('https://mxnkwudqxtgduhenrgvm.supabase.co/rest/v1/', {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc'
      }
    });
    
    if (response.ok) {
      console.log('✅ Supabase Connection: SUCCESS');
      console.log(`Status: ${response.status}`);
    } else {
      console.log('❌ Supabase Connection: FAILED');
      console.log(`Status: ${response.status}`);
    }
  } catch (error) {
    console.log('❌ Supabase Connection: ERROR');
    console.log(error.message);
  }
}

// Test OpenWeather API
async function testOpenWeather() {
  console.log('\n🌤️ Testing OpenWeather API...');
  try {
    const response = await fetch('https://api.openweathermap.org/data/2.5/weather?q=Cairo&appid=bf14cf140dd3f8ddfd62b4fd9f6f9795');
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ OpenWeather API: SUCCESS');
      console.log(`Weather in Cairo: ${data.main?.temp}K, ${data.weather?.[0]?.description}`);
    } else {
      console.log('❌ OpenWeather API: FAILED');
      console.log(`Status: ${response.status}`);
    }
  } catch (error) {
    console.log('❌ OpenWeather API: ERROR');
    console.log(error.message);
  }
}

// Test OpenAI API
async function testOpenAI() {
  console.log('\n🤖 Testing OpenAI API...');
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': 'Bearer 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'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ OpenAI API: SUCCESS');
      console.log(`Available models: ${data.data?.length || 0}`);
    } else {
      console.log('❌ OpenAI API: FAILED');
      console.log(`Status: ${response.status}`);
      const errorData = await response.text();
      console.log(errorData);
    }
  } catch (error) {
    console.log('❌ OpenAI API: ERROR');
    console.log(error.message);
  }
}

// Test Mapbox API
async function testMapbox() {
  console.log('\n🗺️ Testing Mapbox API...');
  try {
    const response = await fetch('https://api.mapbox.com/styles/v1/mapbox/streets-v11?access_token=sk.eyJ1IjoiYWRoYW15b3VuZXMiLCJhIjoiY21oNG9hazRhMXU3ZDJtcjQ3dHRuc294eCJ9.HxS1sq3AKWkeq4r_Yx73MA');
    
    if (response.ok) {
      console.log('✅ Mapbox API: SUCCESS');
      console.log('Mapbox styles accessible');
    } else {
      console.log('❌ Mapbox API: FAILED');
      console.log(`Status: ${response.status}`);
    }
  } catch (error) {
    console.log('❌ Mapbox API: ERROR');
    console.log(error.message);
  }
}

// Test Copernicus API
async function testCopernicus() {
  console.log('\n🛰️ Testing Copernicus API...');
  try {
    // Test authentication endpoint
    const authResponse = await fetch('https://identity.dataspace.copernicus.eu/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: `grant_type=client_credentials&client_id=74fafc7f-e08c-4683-8497-1e4ae9ed03e5&client_secret=dcf68544-20e4-453f-ash-79597e4c-b1bf-467b-98d6-0ccab5a6ac54`
    });
    
    if (authResponse.ok) {
      const authData = await authResponse.json();
      console.log('✅ Copernicus API: SUCCESS');
      console.log('Authentication successful');
    } else {
      console.log('❌ Copernicus API: FAILED');
      console.log(`Status: ${authResponse.status}`);
      const errorData = await authResponse.text();
      console.log(errorData);
    }
  } catch (error) {
    console.log('❌ Copernicus API: ERROR');
    console.log(error.message);
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Starting API Keys Testing...\n');
  
  await testSupabase();
  await testOpenWeather();
  await testOpenAI();
  await testMapbox();
  await testCopernicus();
  
  console.log('\n✨ Testing Complete!');
}

runAllTests().catch(console.error);
