// Test OpenAI Key with different format
const OPENAI_API_KEY = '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';

async function testOpenAI() {
  console.log('🤖 Testing OpenAI API Key...');
  console.log(`🔑 Key: ${OPENAI_API_KEY.substring(0, 20)}...`);
  console.log(`📏 Length: ${OPENAI_API_KEY.length}`);
  
  // Test 1: Models endpoint
  console.log('\n📋 Testing Models Endpoint...');
  try {
    const modelsResponse = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📊 Status: ${modelsResponse.status}`);
    
    if (modelsResponse.ok) {
      const modelsData = await modelsResponse.json();
      console.log('✅ Models: SUCCESS');
      console.log(`🤖 Available models: ${modelsData.data?.length || 0}`);
      
      // Test 2: Chat completion
      console.log('\n💬 Testing Chat Completion...');
      const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Say "OpenAI is working!"' }],
          max_tokens: 10
        })
      });
      
      console.log(`💬 Status: ${chatResponse.status}`);
      
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        console.log('✅ Chat: SUCCESS');
        console.log(`🤖 Response: ${chatData.choices?.[0]?.message?.content}`);
      } else {
        const errorData = await chatResponse.text();
        console.log('❌ Chat: FAILED');
        console.log('Error:', errorData);
      }
    } else {
      const errorData = await modelsResponse.text();
      console.log('❌ Models: FAILED');
      console.log('Error:', errorData);
      
      // Check if it's a service account key issue
      if (errorData.includes('service_account')) {
        console.log('\n🔧 This might be a service account key.');
        console.log('💡 Service account keys need special handling.');
        console.log('🔄 Try using a regular user API key instead.');
      }
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testOpenAI();
