// Test Real Groq API Key
const GROQ_API_KEY = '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';

async function testGroqReal() {
  console.log('🤖 Testing REAL Groq API Key...');
  console.log(`🔑 Key: ${GROQ_API_KEY.substring(0, 20)}...`);
  
  try {
    // Test 1: Models
    console.log('\n📋 Testing models...');
    const modelsResponse = await fetch('https://api.groq.com/openai/v1/models', {
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📊 Status: ${modelsResponse.status}`);
    
    if (modelsResponse.ok) {
      const models = await modelsResponse.json();
      console.log('✅ Models: SUCCESS');
      console.log(`🤖 Available models: ${models.data?.length || 0}`);
      
      // Show available models
      console.log('\n🎯 Available Models:');
      models.data?.forEach((model, index) => {
        console.log(`${index + 1}. ${model.id}`);
      });
      
      // Test 2: Chat completion with agricultural content
      console.log('\n🌾 Testing agricultural assistant...');
      const chatResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { 
              role: 'system', 
              content: 'أنت مساعد زراعي ذكي متخصص في الزراعة المصرية. تقدم نصائح عملية للمزارعين.' 
            },
            { 
              role: 'user', 
              content: 'ما هي أفضل المحاصيل للزراعة في الصيف في مصر؟' 
            }
          ],
          max_tokens: 150,
          temperature: 0.7
        })
      });
      
      if (chatResponse.ok) {
        const chatData = await chatResponse.json();
        console.log('✅ Agricultural Assistant: SUCCESS');
        console.log(`🤖 Response: ${chatData.choices?.[0]?.message?.content}`);
        console.log(`⚡ Tokens used: ${chatData.usage?.total_tokens || 0}`);
        console.log(`🕐 Response time: Fast!`);
      } else {
        const errorData = await chatResponse.text();
        console.log('❌ Chat: FAILED');
        console.log('Error:', errorData);
      }
    } else {
      const errorData = await modelsResponse.text();
      console.log('❌ Models: FAILED');
      console.log('Error:', errorData);
    }
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testGroqReal();
