// Test Copernicus with correct secret format
const COPERNICUS_CLIENT_ID = '74fafc7f-e08c-4683-8497-1e4ae9ed03e5';
const COPERNICUS_SECRET = 'dcf68544-20e4-453f-ash-79597e4c-b1bf-467b-98d6-0ccab5a6ac54';

async function testCopernicus() {
  console.log('🛰️ Testing Copernicus API...');
  console.log(`🔑 Client ID: ${COPERNICUS_CLIENT_ID}`);
  console.log(`🔐 Secret: ${COPERNICUS_SECRET.substring(0, 10)}...`);
  console.log(`📏 Secret length: ${COPERNICUS_SECRET.length}`);
  
  // Check if secret is valid UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(COPERNICUS_SECRET)) {
    console.log('❌ Secret is not in valid UUID format!');
    console.log('💡 UUID should be like: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx');
    console.log('🔧 Current secret contains "ash" which is invalid');
    return;
  }
  
  try {
    console.log('\n🔑 Getting access token...');
    const tokenResponse = await fetch('https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: `grant_type=client_credentials&client_id=${COPERNICUS_CLIENT_ID}&client_secret=${COPERNICUS_SECRET}`
    });
    
    console.log(`📊 Status: ${tokenResponse.status}`);
    
    if (tokenResponse.ok) {
      const tokenData = await tokenResponse.json();
      console.log('✅ Copernicus: SUCCESS');
      console.log('🔑 Access token received');
      console.log(`⏰ Expires in: ${tokenData.expires_in} seconds`);
      
      // Test data access
      console.log('\n📊 Testing data access...');
      const dataResponse = await fetch('https://catalogue.dataspace.copernicus.eu/odata/v1/Products?$top=5', {
        headers: {
          'Authorization': `Bearer ${tokenData.access_token}`
        }
      });
      
      if (dataResponse.ok) {
        const data = await dataResponse.json();
        console.log('✅ Data access: SUCCESS');
        console.log(`📋 Found ${data.value?.length || 0} products`);
      } else {
        console.log('❌ Data access: FAILED');
      }
    } else {
      const errorData = await tokenResponse.text();
      console.log('❌ Copernicus: FAILED');
      console.log('Error:', errorData);
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testCopernicus();
