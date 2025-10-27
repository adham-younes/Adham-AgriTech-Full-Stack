// Test New OpenAI API Key
async function testNewOpenAI() {
  console.log('🤖 Testing NEW OpenAI API Key...');
  
  const apiKey = 'sk-7WF7UxcGVf9AlVTsn980AxoY';
  
  console.log(`API Key: ${apiKey}`);
  console.log(`Key length: ${apiKey.length}`);
  
  try {
    // Test with models endpoint first
    console.log('\n📋 Testing Models Endpoint...');
    const modelsResponse = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    
    console.log(`Models status: ${modelsResponse.status}`);
    
    if (modelsResponse.ok) {
      const modelsData = await modelsResponse.json();
      console.log('✅ Models Endpoint: SUCCESS');
      console.log(`Available models: ${modelsData.data?.length || 0}`);
      
      // Test with chat completion
      console.log('\n💬 Testing Chat Completion...');
      const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Hello! Say "OpenAI is working!" in Arabic.' }],
          max_tokens: 50
        })
      });
      
      console.log(`Chat status: ${chatResponse.status}`);
      
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        console.log('✅ Chat Completion: SUCCESS');
        console.log(`Response: ${chatData.choices?.[0]?.message?.content}`);
      } else {
        const errorData = await chatResponse.text();
        console.log('❌ Chat Completion: FAILED');
        console.log('Error:', errorData);
      }
    } else {
      const errorData = await modelsResponse.text();
      console.log('❌ Models Endpoint: FAILED');
      console.log('Error:', errorData);
    }
  } catch (error) {
    console.log('❌ OpenAI API: ERROR');
    console.log(error.message);
  }
}

testNewOpenAI();
