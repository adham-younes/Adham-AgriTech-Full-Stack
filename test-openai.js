// Test OpenAI API with different approach
async function testOpenAI() {
  console.log('🤖 Testing OpenAI API (Detailed)...');
  
  const apiKey = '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';
  
  console.log(`API Key length: ${apiKey.length}`);
  console.log(`API Key starts with: ${apiKey.substring(0, 10)}...`);
  console.log(`API Key ends with: ...${apiKey.substring(apiKey.length - 10)}`);
  
  try {
    // Test with a simple completion
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hello' }],
        max_tokens: 10
      })
    });
    
    console.log(`Response status: ${response.status}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ OpenAI API: SUCCESS');
      console.log(`Response: ${data.choices?.[0]?.message?.content}`);
    } else {
      const errorData = await response.text();
      console.log('❌ OpenAI API: FAILED');
      console.log('Error details:', errorData);
    }
  } catch (error) {
    console.log('❌ OpenAI API: ERROR');
    console.log(error.message);
  }
}

testOpenAI();
