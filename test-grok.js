// Test Groq API
const GROQ_API_KEY = 'gsk_your_key_here'; // Need actual Groq key

async function testGroq() {
  console.log('🤖 Testing Groq API...');
  
  try {
    const response = await fetch('https://api.groq.com/openai/v1/models', {
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📊 Status: ${response.status}`);
    
    if (response.ok) {
      const models = await response.json();
      console.log('✅ Groq: SUCCESS');
      console.log(`🤖 Available models: ${models.data?.length || 0}`);
      
      // Test chat completion
      console.log('\n💬 Testing chat completion...');
      const chatResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: 'You are a helpful agricultural assistant.' },
            { role: 'user', content: 'What are the best crops for Egyptian climate?' }
          ],
          max_tokens: 100,
          temperature: 0.7
        })
      });
      
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        console.log('✅ Chat: SUCCESS');
        console.log(`🤖 Response: ${chatData.choices?.[0]?.message?.content?.substring(0, 100)}...`);
      } else {
        console.log('❌ Chat: FAILED');
      }
    } else {
      console.log('❌ Groq: FAILED');
      console.log('Need valid Groq API key from https://console.groq.com/');
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testGroq();
