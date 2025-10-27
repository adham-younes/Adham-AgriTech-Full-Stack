// Test Copernicus API with correct endpoints
async function testCopernicus() {
  console.log('🛰️ Testing Copernicus API (Detailed)...');
  
  const clientId = '74fafc7f-e08c-4683-8497-1e4ae9ed03e5';
  const clientSecret = 'dcf68544-20e4-453f-ash-79597e4c-b1bf-467b-98d6-0ccab5a6ac54';
  
  console.log(`Client ID: ${clientId}`);
  console.log(`Client Secret length: ${clientSecret.length}`);
  
  try {
    // Try the correct Copernicus Dataspace endpoint
    const authResponse = await fetch('https://identity.dataspace.copernicus.eu/oauth/oidc/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`
    });
    
    console.log(`Auth response status: ${authResponse.status}`);
    
    if (authResponse.ok) {
      const authData = await authResponse.json();
      console.log('✅ Copernicus Authentication: SUCCESS');
      console.log(`Access token received: ${authData.access_token ? 'YES' : 'NO'}`);
      
      // Test a simple API call with the token
      if (authData.access_token) {
        const apiResponse = await fetch('https://catalogue.dataspace.copernicus.eu/odata/v1/Products?$top=1', {
          headers: {
            'Authorization': `Bearer ${authData.access_token}`
          }
        });
        
        console.log(`API response status: ${apiResponse.status}`);
        if (apiResponse.ok) {
          console.log('✅ Copernicus API: SUCCESS');
        } else {
          console.log('❌ Copernicus API call failed');
        }
      }
    } else {
      const errorData = await authResponse.text();
      console.log('❌ Copernicus Authentication: FAILED');
      console.log('Error details:', errorData);
    }
  } catch (error) {
    console.log('❌ Copernicus API: ERROR');
    console.log(error.message);
  }
}

testCopernicus();
